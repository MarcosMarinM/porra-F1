import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  canLeagueUseSimilarityRule,
  generateInviteCode,
  getEffectiveSimilarityLimit,
  isValidPilotCode,
  makeResultKey,
  makeSessionDocId,
  MAX_LEAGUES_PER_USER,
  PILOT_ACCENT_PRESETS,
  SESSION_SLUGS,
  slugify,
} from '../domain/constants';
import { computeRanking, evaluateSimilarity, hasDuplicateTop5, scoreAllPredictions } from '../domain/scoring';
import { DEFAULT_TRANSLATIONS, translateKey, type TranslateFn } from '../domain/i18n';
import type {
  GlobalLeagueStandingDoc,
  League,
  LeagueMember,
  LeagueVisibility,
  PredictionEntry,
  RankingRow,
  ResultOverride,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  SimilarityLimit,
  TranslationsBundle,
  UserProfile,
} from '../domain/types';
import {
  buildDemoLeagues,
  buildDemoSeason,
  buildDemoSessionBets,
  DEMO_USERS,
} from './demoData';
import { auth, db, googleProvider, isEmailSuperAdmin, isFirebaseConfigured } from './firebase';

// --- LOCAL DEMO SANDBOX STATE (when Firebase .env is not yet configured) ---
const DEMO_STORAGE_KEY = 'porra_f1_demo_state_v2';

interface DemoState {
  currentAuth: AuthSession | null;
  users: Record<string, UserProfile>;
  leagues: League[];
  seasons: Record<number, SeasonData>;
  betsByLeague: Record<string, SessionBetsDoc[]>;
  customTranslations: Partial<TranslationsBundle> | null;
}

function loadDemoState(): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DemoState> & { currentUid?: string | null };
      if (parsed.currentAuth === undefined) {
        const legacy = parsed.currentUid ? parsed.users?.[parsed.currentUid] : null;
        parsed.currentAuth = legacy
          ? {
              uid: legacy.uid,
              email: legacy.email,
              displayName: legacy.displayName,
              photoURL: legacy.photoURL ?? null,
              emailVerified: true,
            }
          : null;
      }
      return parsed as DemoState;
    }
  } catch {
    // ignore corrupted local storage
  }
  const s2026 = buildDemoSeason(2026);
  const initial: DemoState = {
    currentAuth: null,
    users: { ...DEMO_USERS },
    leagues: buildDemoLeagues(),
    seasons: { 2026: s2026 },
    betsByLeague: buildDemoSessionBets(s2026),
    customTranslations: null,
  };
  saveDemoState(initial);
  return initial;
}

function saveDemoState(state: DemoState) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota
  }
}

const demoListeners = new Set<() => void>();
function notifyDemo() {
  for (const fn of demoListeners) fn();
}

export interface AuthSession {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
}

function deriveDisplayName(email?: string | null, displayName?: string | null): string {
  const trimmed = displayName?.trim();
  if (trimmed) return trimmed;
  const local = (email || '').split('@')[0]?.trim();
  if (local) {
    const pretty = local
      .replace(/[._+-]+/g, ' ')
      .trim()
      .split(/\s+/)
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' ')
      .slice(0, 40);
    if (pretty) return pretty;
  }
  return 'Piloto F1';
}

function applyAuthLanguage(lang?: string): void {
  if (!auth || !lang) return;
  const supported: Record<string, string> = {
    es: 'es',
    ca: 'ca',
    ext: 'es',
    en: 'en',
    it: 'it',
  };
  auth.languageCode = supported[lang] ?? 'es';
}

function mapFirebaseAuthError(err: unknown, t: TranslateFn): Error {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new Error(t('auth_err_invalid_credentials'));
    case 'auth/email-already-in-use':
      return new Error(t('auth_err_email_in_use'));
    case 'auth/invalid-email':
      return new Error(t('auth_err_invalid_email'));
    case 'auth/weak-password':
      return new Error(t('auth_err_weak_password'));
    case 'auth/too-many-requests':
      return new Error(t('auth_err_too_many_requests'));
    case 'auth/network-request-failed':
      return new Error(t('auth_err_network'));
    case 'auth/operation-not-allowed':
      return new Error(t('auth_err_not_enabled'));
    default:
      return new Error(t('auth_err_generic'));
  }
}

export function subscribeAuth(callback: (user: AuthSession | null) => void): () => void {
  if (isFirebaseConfigured && auth) {
    return onAuthStateChanged(auth, (fbUser: User | null) => {
      if (!fbUser) {
        callback(null);
      } else {
        callback({
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: deriveDisplayName(fbUser.email, fbUser.displayName),
          photoURL: fbUser.photoURL || null,
          emailVerified: Boolean(fbUser.emailVerified),
        });
      }
    });
  }

  // Demo mode
  const emit = () => {
    const st = loadDemoState();
    callback(st.currentAuth ?? null);
  };
  emit();
  demoListeners.add(emit);
  return () => {
    demoListeners.delete(emit);
  };
}

export async function signInWithGoogle(
  demoNewUser = false,
  t?: TranslateFn
): Promise<AuthSession | null> {
  if (isFirebaseConfigured && auth && googleProvider) {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return {
        uid: res.user.uid,
        email: res.user.email || '',
        displayName: deriveDisplayName(res.user.email, res.user.displayName),
        photoURL: res.user.photoURL || null,
        emailVerified: Boolean(res.user.emailVerified),
      };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return null;
      }
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw t ? mapFirebaseAuthError(err, t) : err;
    }
  }

  // Demo mode sign-in
  const st = loadDemoState();
  if (demoNewUser) {
    const session: AuthSession = {
      uid: `demo_new_${Date.now()}`,
      email: 'nuevo.piloto@gmail.com',
      displayName: 'Nuevo Piloto',
      photoURL: null,
      emailVerified: true,
    };
    st.currentAuth = session;
    saveDemoState(st);
    notifyDemo();
    return session;
  }
  const u = st.users.demo_mrm;
  const session: AuthSession = {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    photoURL: u.photoURL ?? null,
    emailVerified: true,
  };
  st.currentAuth = session;
  saveDemoState(st);
  notifyDemo();
  return session;
}

export async function signInWithEmail(
  rawEmail: string,
  password: string,
  t: TranslateFn
): Promise<AuthSession> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error(t('auth_err_invalid_email'));
  }
  if (!password) {
    throw new Error(t('auth_err_invalid_credentials'));
  }

  if (isFirebaseConfigured && auth) {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      return {
        uid: res.user.uid,
        email: res.user.email || email,
        displayName: deriveDisplayName(res.user.email || email, res.user.displayName),
        photoURL: res.user.photoURL || null,
        emailVerified: Boolean(res.user.emailVerified),
      };
    } catch (err: unknown) {
      throw mapFirebaseAuthError(err, t);
    }
  }

  // Demo mode email sign-in
  const st = loadDemoState();
  const matched = Object.values(st.users).find((u) => u.email.trim().toLowerCase() === email);
  if (!matched) {
    throw new Error(t('auth_err_invalid_credentials'));
  }
  const session: AuthSession = {
    uid: matched.uid,
    email: matched.email,
    displayName: matched.displayName,
    photoURL: matched.photoURL ?? null,
    emailVerified: true,
  };
  st.currentAuth = session;
  saveDemoState(st);
  notifyDemo();
  return session;
}

export async function signUpWithEmail(
  rawEmail: string,
  password: string,
  lang: string,
  t: TranslateFn
): Promise<AuthSession> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(t('auth_err_invalid_email'));
  }
  if (password.length < 6) {
    throw new Error(t('auth_err_weak_password'));
  }

  if (isFirebaseConfigured && auth) {
    try {
      applyAuthLanguage(lang);
      const res = await createUserWithEmailAndPassword(auth, email, password);
      // Best-effort non-blocking verification email (does not block onboarding or play)
      sendEmailVerification(res.user).catch(() => {});
      return {
        uid: res.user.uid,
        email: res.user.email || email,
        displayName: deriveDisplayName(res.user.email || email, res.user.displayName),
        photoURL: res.user.photoURL || null,
        emailVerified: Boolean(res.user.emailVerified),
      };
    } catch (err: unknown) {
      throw mapFirebaseAuthError(err, t);
    }
  }

  // Demo mode email sign-up
  const st = loadDemoState();
  const exists = Object.values(st.users).some((u) => u.email.trim().toLowerCase() === email);
  if (exists) {
    throw new Error(t('auth_err_email_in_use'));
  }
  const session: AuthSession = {
    uid: `demo_email_${Date.now()}`,
    email,
    displayName: deriveDisplayName(email, null),
    photoURL: null,
    emailVerified: false,
  };
  st.currentAuth = session;
  saveDemoState(st);
  notifyDemo();
  return session;
}

export async function requestPasswordReset(
  rawEmail: string,
  lang: string,
  t: TranslateFn
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(t('auth_err_invalid_email'));
  }

  if (isFirebaseConfigured && auth) {
    try {
      applyAuthLanguage(lang);
      await sendPasswordResetEmail(auth, email);
      return;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      // Mirror Firebase email-enumeration protection cleanly
      if (code === 'auth/user-not-found') return;
      throw mapFirebaseAuthError(err, t);
    }
  }
}

export async function signOutUser(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
    return;
  }
  const st = loadDemoState();
  st.currentAuth = null;
  saveDemoState(st);
  notifyDemo();
}

export async function getUserProfile(
  uid: string,
  emailVerified = true
): Promise<UserProfile | null> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return null;
      const data = snap.data() as Partial<UserProfile>;
      // If a legacy user doc exists from an older schema without a valid 3-letter pilotCode,
      // treat as incomplete so the FIA Superlicencia onboarding modal upgrades it cleanly.
      if (!data.pilotCode || !isValidPilotCode(String(data.pilotCode).toUpperCase())) {
        return null;
      }
      return {
        uid,
        email: data.email || '',
        displayName: data.displayName || data.pilotCode,
        photoURL: data.photoURL ?? null,
        pilotCode: String(data.pilotCode).toUpperCase(),
        accentColor: data.accentColor || PILOT_ACCENT_PRESETS[0],
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
        isSuperAdmin:
          emailVerified &&
          (Boolean(data.isSuperAdmin) || isEmailSuperAdmin(data.email)),
      };
    } catch (err) {
      console.warn('getUserProfile error:', err);
      return null;
    }
  }
  const st = loadDemoState();
  return st.users[uid] ?? null;
}

export async function isPilotCodeAvailable(rawCode: string, currentUid?: string): Promise<boolean> {
  const code = rawCode.trim().toUpperCase();
  if (!isValidPilotCode(code)) return false;
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'pilot_codes', code));
      if (!snap.exists()) return true;
      const owner = (snap.data() as { uid?: string })?.uid;
      return Boolean(currentUid && owner === currentUid);
    } catch {
      return true;
    }
  }
  const st = loadDemoState();
  return !Object.values(st.users).some(
    (u) => u.pilotCode.toUpperCase() === code && u.uid !== currentUid
  );
}

export async function saveUserProfile(
  profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & { createdAt?: string },
  t: TranslateFn = (k, v) => translateKey(DEFAULT_TRANSLATIONS, k, 'es', v)
): Promise<UserProfile> {
  const code = profile.pilotCode.trim().toUpperCase();
  if (!isValidPilotCode(code)) {
    throw new Error(t('profile_code_invalid'));
  }
  const now = new Date().toISOString();
  const verifiedForAdmin = isFirebaseConfigured ? Boolean(auth?.currentUser?.emailVerified) : true;
  const full: UserProfile = {
    ...profile,
    pilotCode: code,
    photoURL: null,
    accentColor: profile.accentColor || PILOT_ACCENT_PRESETS[0],
    createdAt: profile.createdAt || now,
    updatedAt: now,
    isSuperAdmin: verifiedForAdmin && (isEmailSuperAdmin(profile.email) || Boolean(profile.isSuperAdmin)),
  };

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const userRef = doc(firestore, 'users', full.uid);
    const newCodeRef = doc(firestore, 'pilot_codes', code);

    await runTransaction(firestore, async (tx) => {
      const [userSnap, newCodeSnap] = await Promise.all([tx.get(userRef), tx.get(newCodeRef)]);
      if (newCodeSnap.exists()) {
        const ownerUid = (newCodeSnap.data() as { uid?: string })?.uid;
        if (ownerUid && ownerUid !== full.uid) {
          throw new Error(t('err_pilot_code_taken', { code }));
        }
      }

      const prevCode = userSnap.exists()
        ? String((userSnap.data() as Partial<UserProfile>).pilotCode || '').toUpperCase()
        : '';

      let shouldDeleteOldCode = false;
      const oldCodeRef =
        prevCode && prevCode !== code && isValidPilotCode(prevCode)
          ? doc(firestore, 'pilot_codes', prevCode)
          : null;
      if (oldCodeRef) {
        const oldCodeSnap = await tx.get(oldCodeRef);
        if (oldCodeSnap.exists() && (oldCodeSnap.data() as { uid?: string })?.uid === full.uid) {
          shouldDeleteOldCode = true;
        }
      }

      // All reads done — now perform atomic writes
      tx.set(newCodeRef, { uid: full.uid, updatedAt: now });
      if (shouldDeleteOldCode && oldCodeRef) {
        tx.delete(oldCodeRef);
      }
      tx.set(userRef, full, { merge: true });
    });

    // Propagate pilotCode & accentColor to leagues where user is a member
    const q = query(collection(db, 'leagues'), where('memberIds', 'array-contains', full.uid));
    const snaps = await getDocs(q);
    for (const d of snaps.docs) {
      const league = d.data() as League;
      const existingMember = league.members?.[full.uid];
      if (existingMember) {
        await updateDoc(d.ref, {
          [`members.${full.uid}`]: {
            ...existingMember,
            pilotCode: full.pilotCode,
            displayName: full.displayName,
            photoURL: null,
            accentColor: full.accentColor,
          },
          updatedAt: now,
        });
      }
    }
    return full;
  }

  const st = loadDemoState();
  const conflict = Object.values(st.users).find(
    (u) => u.pilotCode.toUpperCase() === code && u.uid !== full.uid
  );
  if (conflict) {
    throw new Error(t('err_pilot_code_taken', { code }));
  }
  st.users[full.uid] = full;
  for (const l of st.leagues) {
    if (l.members[full.uid]) {
      l.members[full.uid] = {
        ...l.members[full.uid],
        pilotCode: full.pilotCode,
        displayName: full.displayName,
        accentColor: full.accentColor,
      };
    }
  }
  saveDemoState(st);
  notifyDemo();
  return full;
}

// --- TRANSLATIONS (private in Firestore config/translations) ---
export async function loadCustomTranslations(): Promise<Partial<TranslationsBundle> | null> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'config', 'translations'));
    if (!snap.exists()) return null;
    const data = snap.data() as { bundle?: Partial<TranslationsBundle> };
    return data.bundle ?? null;
  }
  return loadDemoState().customTranslations;
}

export async function saveCustomTranslations(bundle: Partial<TranslationsBundle>): Promise<void> {
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'config', 'translations'), {
      bundle,
      updatedAt: new Date().toISOString(),
    });
    return;
  }
  const st = loadDemoState();
  st.customTranslations = bundle;
  saveDemoState(st);
  notifyDemo();
}

// --- SEASONS ---
export function subscribeSeason(
  year: number,
  callback: (season: SeasonData) => void
): () => void {
  if (isFirebaseConfigured && db) {
    return onSnapshot(
      doc(db, 'seasons', String(year)),
      (snap) => {
        const fallback = buildDemoSeason(year);
        if (snap.exists()) {
          const d = snap.data() as Partial<SeasonData>;
          const hasCalendar = Array.isArray(d.calendar) && d.calendar.length > 0;
          const hasSessions = Array.isArray(d.sessions) && d.sessions.length > 0;
          callback({
            year: typeof d.year === 'number' ? d.year : year,
            calendar: hasCalendar ? d.calendar! : fallback.calendar,
            sessions: hasSessions ? d.sessions! : fallback.sessions,
            drivers: Array.isArray(d.drivers) && d.drivers.length > 0 ? d.drivers : fallback.drivers,
            results: d.results && typeof d.results === 'object' ? d.results : {},
            overrides: d.overrides && typeof d.overrides === 'object' ? d.overrides : {},
            updatedAt: d.updatedAt,
            isFallback: !hasSessions,
          });
        } else {
          // No season doc synced yet -> provide clean empty-results calendar + drivers and flag for OpenF1 auto-load
          callback({
            ...fallback,
            results: {},
            isFallback: true,
          });
        }
      },
      () => {
        const fallback = buildDemoSeason(year);
        callback({ ...fallback, results: {}, isFallback: true });
      }
    );
  }

  const emit = () => {
    const st = loadDemoState();
    if (!st.seasons[year]) {
      st.seasons[year] = buildDemoSeason(year);
      saveDemoState(st);
    }
    callback(st.seasons[year]);
  };
  emit();
  demoListeners.add(emit);
  return () => {
    demoListeners.delete(emit);
  };
}

export async function loadSeason(year: number): Promise<SeasonData> {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'seasons', String(year)));
    if (snap.exists()) {
      const d = snap.data() as SeasonData;
      return {
        year: d.year ?? year,
        calendar: d.calendar ?? [],
        sessions: d.sessions ?? [],
        drivers: d.drivers ?? [],
        results: d.results ?? {},
        overrides: d.overrides ?? {},
        updatedAt: d.updatedAt,
      };
    }
    return buildDemoSeason(year);
  }
  const st = loadDemoState();
  if (!st.seasons[year]) {
    st.seasons[year] = buildDemoSeason(year);
    saveDemoState(st);
  }
  return st.seasons[year];
}

export async function getFutureSeasonGpCount(year: number): Promise<number> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'seasons', String(year)));
      if (!snap.exists()) return 0;
      const d = snap.data() as Partial<SeasonData>;
      if (Array.isArray(d.calendar) && d.calendar.length > 0 && Array.isArray(d.sessions) && d.sessions.length > 0) {
        return d.calendar.length;
      }
      return 0;
    } catch {
      return 0;
    }
  }
  const st = loadDemoState();
  const s = st.seasons[year];
  return s && !s.isFallback && s.calendar.length > 0 ? s.calendar.length : 0;
}

export async function saveSeasonData(season: SeasonData): Promise<void> {
  const { isFallback: _ignore, ...cleanSeason } = season;
  if (isFirebaseConfigured && db) {
    const sessionLocks: Record<string, Timestamp> = {};
    for (const s of cleanSeason.sessions) {
      const ms = Date.parse(s.lockAtUtc || s.dateStartUtc);
      if (!Number.isNaN(ms)) {
        sessionLocks[s.id] = Timestamp.fromMillis(ms);
      }
    }
    await setDoc(
      doc(db, 'seasons', String(cleanSeason.year)),
      {
        ...cleanSeason,
        sessionLocks,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return;
  }
  const st = loadDemoState();
  st.seasons[cleanSeason.year] = { ...cleanSeason, isFallback: false, updatedAt: new Date().toISOString() };
  saveDemoState(st);
  notifyDemo();
}

export async function saveResultOverride(
  season: SeasonData,
  gp: string,
  sesion: SessionType,
  override: ResultOverride
): Promise<SeasonData> {
  const key = makeResultKey(gp, sesion);
  const prevRes = season.results[key];
  const updatedSeason: SeasonData = {
    ...season,
    overrides: {
      ...season.overrides,
      [key]: override,
    },
    results: {
      ...season.results,
      [key]: {
        posiciones: override.posiciones?.length
          ? override.posiciones
          : prevRes?.posiciones ?? [],
        vueltaRapida:
          override.vueltaRapida !== undefined ? override.vueltaRapida : prevRes?.vueltaRapida ?? null,
        mazepin: override.mazepin !== undefined ? override.mazepin : prevRes?.mazepin ?? null,
        syncedAt: new Date().toISOString(),
        source: prevRes ? 'merged' : 'override',
        overrideNote: override.note,
      },
    },
    updatedAt: new Date().toISOString(),
  };
  await saveSeasonData(updatedSeason);
  return updatedSeason;
}

function sanitizeLeague(raw: Partial<League>, id: string): League {
  const memberIds = Array.isArray(raw.memberIds) ? raw.memberIds : [];
  const members = raw.members && typeof raw.members === 'object' ? raw.members : {};
  const visibility: LeagueVisibility = raw.visibility === 'public' ? 'public' : 'private';
  const maxPlayers = raw.maxPlayers === undefined ? 10 : raw.maxPlayers;
  const memberCount = typeof raw.memberCount === 'number' ? raw.memberCount : memberIds.length;
  const similarityLimit = getEffectiveSimilarityLimit({
    visibility,
    maxPlayers,
    memberCount,
    similarityRuleEnabled: raw.similarityRuleEnabled,
    similarityLimit: raw.similarityLimit,
  });
  return {
    id,
    name: raw.name || 'Liga F1',
    description: raw.description || '',
    visibility,
    maxPlayers,
    parcFerme: Boolean(raw.parcFerme),
    similarityRuleEnabled: similarityLimit > 0,
    similarityLimit,
    allowGuestSpectators: true,
    inviteCode: raw.inviteCode || '',
    adminUid: raw.adminUid || '',
    seasonYear: typeof raw.seasonYear === 'number' ? raw.seasonYear : 2026,
    memberIds,
    members,
    memberCount,
    legacyAliases:
      raw.legacyAliases && typeof raw.legacyAliases === 'object' ? raw.legacyAliases : {},
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

// --- LEAGUES ---
export async function listLeaguesForUser(
  uid?: string | null,
  isSuperAdmin = false
): Promise<{
  myLeagues: League[];
  allLeagues: League[];
  publicLeagues: League[];
}> {
  if (isFirebaseConfigured && db) {
    try {
      const allSnaps = await getDocs(collection(db, 'leagues'));
      const rawLeagues = allSnaps.docs.map((d) => sanitizeLeague(d.data() as Partial<League>, d.id));

      // Attach secret inviteCode ONLY for leagues where the user is a member (or Super-Admin)
      const enriched = await Promise.all(
        rawLeagues.map(async (l) => {
          const canSeeCode = Boolean((uid && l.memberIds.includes(uid)) || isSuperAdmin);
          if (!canSeeCode) {
            return { ...l, inviteCode: '' };
          }
          try {
            const invSnap = await getDoc(doc(db!, 'leagues', l.id, 'private', 'invite'));
            if (invSnap.exists()) {
              const invCode = (invSnap.data() as { inviteCode?: string })?.inviteCode;
              if (invCode) return { ...l, inviteCode: invCode };
            }
          } catch {
            // fallback to legacy field if present
          }
          return l;
        })
      );

      const allLeagues = [...enriched].sort((a, b) => {
        if (b.memberCount !== a.memberCount) return b.memberCount - a.memberCount;
        if (a.visibility !== b.visibility) return a.visibility === 'public' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
      const publicLeagues = allLeagues.filter((l) => l.visibility === 'public');
      const myLeagues = uid
        ? enriched
            .filter((l) => l.memberIds.includes(uid))
            .sort((a, b) => a.name.localeCompare(b.name))
        : [];
      return { myLeagues, allLeagues, publicLeagues };
    } catch (err) {
      console.warn('listLeaguesForUser error:', err);
      return { myLeagues: [], allLeagues: [], publicLeagues: [] };
    }
  }

  const st = loadDemoState();
  const allLeagues = st.leagues
    .map((l) => ({
      ...l,
      inviteCode: uid && l.memberIds.includes(uid) ? l.inviteCode : '',
    }))
    .sort((a, b) => b.memberCount - a.memberCount);
  const publicLeagues = allLeagues.filter((l) => l.visibility === 'public');
  const myLeagues = uid
    ? st.leagues.filter((l) => l.memberIds.includes(uid)).sort((a, b) => a.name.localeCompare(b.name))
    : [];
  return { myLeagues, allLeagues, publicLeagues };
}

export async function findLeagueByInviteCode(rawCode: string): Promise<League | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;

  if (isFirebaseConfigured && db) {
    // 1. Primary secure lookup via unenumerable `league_invites/{code}`
    try {
      const invSnap = await getDoc(doc(db, 'league_invites', code));
      if (invSnap.exists()) {
        const leagueId = (invSnap.data() as { leagueId?: string })?.leagueId;
        if (leagueId) {
          const lSnap = await getDoc(doc(db, 'leagues', leagueId));
          if (lSnap.exists()) {
            return {
              ...sanitizeLeague(lSnap.data() as Partial<League>, lSnap.id),
              inviteCode: code,
            };
          }
        }
      }
    } catch {
      // fall through to legacy lookup
    }

    // 2. Fallback for any unmigrated legacy league doc
    const q = query(collection(db, 'leagues'), where('inviteCode', '==', code));
    const snaps = await getDocs(q);
    if (snaps.empty) return null;
    const d = snaps.docs[0];
    return sanitizeLeague(d.data() as Partial<League>, d.id);
  }

  const st = loadDemoState();
  return st.leagues.find((l) => l.inviteCode.toUpperCase() === code) ?? null;
}

async function getUserLeagueIds(uid: string): Promise<string[]> {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'leagues'), where('memberIds', 'array-contains', uid));
    const snaps = await getDocs(q);
    return snaps.docs.map((d) => d.id);
  }
  const st = loadDemoState();
  return st.leagues.filter((l) => l.memberIds.includes(uid)).map((l) => l.id);
}

export async function createLeague(
  creator: UserProfile,
  input: {
    name: string;
    description: string;
    visibility: LeagueVisibility;
    maxPlayers: number | null;
    parcFerme: boolean;
    similarityRuleEnabled: boolean;
    similarityLimit?: SimilarityLimit;
    allowGuestSpectators: boolean;
    seasonYear: number;
  },
  t: TranslateFn = (k, v) => translateKey(DEFAULT_TRANSLATIONS, k, 'es', v)
): Promise<League> {
  const existingIds = await getUserLeagueIds(creator.uid);
  if (existingIds.length >= MAX_LEAGUES_PER_USER) {
    throw new Error(t('err_max_leagues_reached', { max: MAX_LEAGUES_PER_USER }));
  }
  const now = new Date().toISOString();
  const id = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
  const adminMember: LeagueMember = {
    uid: creator.uid,
    pilotCode: creator.pilotCode,
    displayName: creator.displayName,
    photoURL: null,
    accentColor: creator.accentColor,
    joinedAt: now,
    role: 'admin',
  };

  const finalMaxPlayers =
    input.visibility === 'public' ? null : Math.max(2, input.maxPlayers ?? 10);
  const requestedLimit: SimilarityLimit =
    input.similarityLimit !== undefined
      ? input.similarityLimit
      : input.similarityRuleEnabled
        ? 75
        : 0;
  const finalSimLimit = getEffectiveSimilarityLimit({
    visibility: input.visibility,
    maxPlayers: finalMaxPlayers,
    memberCount: 1,
    similarityRuleEnabled: requestedLimit > 0,
    similarityLimit: requestedLimit,
  });

  const inviteCode = generateInviteCode();
  const league: League = {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    visibility: input.visibility,
    maxPlayers: finalMaxPlayers,
    parcFerme: input.parcFerme,
    similarityRuleEnabled: finalSimLimit > 0,
    similarityLimit: finalSimLimit,
    allowGuestSpectators: true,
    inviteCode,
    adminUid: creator.uid,
    seasonYear: input.seasonYear,
    memberIds: [creator.uid],
    members: { [creator.uid]: adminMember },
    memberCount: 1,
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    // Store public league doc WITHOUT exposing `inviteCode`; keep secret code in
    // `leagues/{id}/private/invite` (members-only) + `league_invites/{code}` (unenumerable exact lookup).
    const { inviteCode: _secret, ...publicLeagueDoc } = league;
    const batch = writeBatch(db);
    batch.set(doc(db, 'leagues', league.id), publicLeagueDoc);
    batch.set(doc(db, 'leagues', league.id, 'private', 'invite'), {
      inviteCode,
      updatedAt: now,
    });
    batch.set(doc(db, 'league_invites', inviteCode), {
      code: inviteCode,
      leagueId: league.id,
      updatedAt: now,
    });
    await batch.commit();
    return league;
  }

  const st = loadDemoState();
  st.leagues.unshift(league);
  st.betsByLeague[league.id] = [];
  saveDemoState(st);
  notifyDemo();
  return league;
}

function findClaimableLegacyMember(
  members: Record<string, LeagueMember>,
  user: UserProfile
): LeagueMember | null {
  const emailLower = (user.email || '').trim().toLowerCase();
  const codeUpper = user.pilotCode.trim().toUpperCase();
  const list = Object.values(members).filter((m) => m.isLegacy || m.uid.startsWith('legacy_'));
  if (emailLower) {
    const byEmail = list.find(
      (m) => m.reservedEmail && m.reservedEmail.trim().toLowerCase() === emailLower
    );
    if (byEmail) return byEmail;
  }
  return list.find((m) => m.pilotCode.trim().toUpperCase() === codeUpper) ?? null;
}

export async function joinLeague(
  leagueId: string,
  user: UserProfile,
  t: TranslateFn = (k, v) => translateKey(DEFAULT_TRANSLATIONS, k, 'es', v),
  inviteCode?: string
): Promise<League> {
  const existingIds = await getUserLeagueIds(user.uid);
  if (!existingIds.includes(leagueId) && existingIds.length >= MAX_LEAGUES_PER_USER) {
    throw new Error(t('err_max_leagues_reached', { max: MAX_LEAGUES_PER_USER }));
  }
  const now = new Date().toISOString();
  const normalizedCode = (inviteCode || '').trim().toUpperCase();
  const newMember: LeagueMember = {
    uid: user.uid,
    pilotCode: user.pilotCode,
    displayName: user.displayName,
    photoURL: null,
    accentColor: user.accentColor,
    joinedAt: now,
    role: 'member',
  };

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const ref = doc(firestore, 'leagues', leagueId);
    const claimRef = doc(firestore, 'leagues', leagueId, 'join_claims', user.uid);
    return await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error(t('err_league_not_found'));
      const cur = sanitizeLeague(snap.data() as Partial<League>, snap.id);
      if (cur.memberIds.includes(user.uid)) return cur;

      if (cur.visibility === 'private') {
        if (!normalizedCode) {
          throw new Error(t('err_no_league_with_code', { code: '' }));
        }
        tx.set(claimRef, {
          uid: user.uid,
          code: normalizedCode,
          updatedAt: now,
        });
      }

      const claimable = findClaimableLegacyMember(cur.members, user);

      if (claimable) {
        const nextMemberIds = cur.memberIds
          .filter((id) => id !== claimable.uid)
          .concat(user.uid);
        const nextMembers: Record<string, LeagueMember> = { ...cur.members };
        delete nextMembers[claimable.uid];
        nextMembers[user.uid] = newMember;
        const nextAliases = { ...(cur.legacyAliases ?? {}), [claimable.uid]: user.uid };

        tx.update(ref, {
          memberIds: nextMemberIds,
          [`members.${claimable.uid}`]: deleteField(),
          [`members.${user.uid}`]: newMember,
          [`legacyAliases.${claimable.uid}`]: user.uid,
          updatedAt: now,
        });
        return {
          ...cur,
          memberIds: nextMemberIds,
          members: nextMembers,
          legacyAliases: nextAliases,
          updatedAt: now,
        };
      }

      if (cur.maxPlayers !== null && cur.memberCount >= cur.maxPlayers) {
        throw new Error(t('err_league_full', { count: cur.memberCount, max: cur.maxPlayers }));
      }
      const nextMemberIds = [...cur.memberIds, user.uid];
      const nextMembers = { ...cur.members, [user.uid]: newMember };
      const nextCount = cur.memberCount + 1;
      tx.update(ref, {
        memberIds: nextMemberIds,
        members: nextMembers,
        memberCount: nextCount,
        updatedAt: now,
      });
      return {
        ...cur,
        memberIds: nextMemberIds,
        members: nextMembers,
        memberCount: nextCount,
        updatedAt: now,
      };
    });
  }

  const st = loadDemoState();
  const league = st.leagues.find((l) => l.id === leagueId);
  if (!league) throw new Error(t('err_league_not_found'));
  if (!league.memberIds.includes(user.uid)) {
    const claimable = findClaimableLegacyMember(league.members, user);
    if (claimable) {
      league.memberIds = league.memberIds.filter((id) => id !== claimable.uid).concat(user.uid);
      delete league.members[claimable.uid];
      league.members[user.uid] = newMember;
      league.legacyAliases = { ...(league.legacyAliases ?? {}), [claimable.uid]: user.uid };
      league.updatedAt = now;
      saveDemoState(st);
      notifyDemo();
      return { ...league };
    }
    if (league.maxPlayers !== null && league.memberCount >= league.maxPlayers) {
      throw new Error(t('err_league_full', { count: league.memberCount, max: league.maxPlayers }));
    }
    league.memberIds.push(user.uid);
    league.members[user.uid] = newMember;
    league.memberCount = league.memberIds.length;
    league.updatedAt = now;
    saveDemoState(st);
    notifyDemo();
  }
  return { ...league };
}

export async function linkLegacySeatAdmin(
  leagueId: string,
  legacyUid: string,
  targetUid: string
): Promise<void> {
  const now = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', leagueId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const cur = sanitizeLeague(snap.data() as Partial<League>, snap.id);
      if (!cur.members[legacyUid] || !cur.members[targetUid]) return;
      const nextIds = cur.memberIds.filter((id) => id !== legacyUid);
      tx.update(ref, {
        memberIds: nextIds,
        memberCount: nextIds.length,
        [`members.${legacyUid}`]: deleteField(),
        [`legacyAliases.${legacyUid}`]: targetUid,
        updatedAt: now,
      });
    });
    return;
  }
  const st = loadDemoState();
  const l = st.leagues.find((x) => x.id === leagueId);
  if (l && l.members[legacyUid] && l.members[targetUid]) {
    l.memberIds = l.memberIds.filter((id) => id !== legacyUid);
    delete l.members[legacyUid];
    l.memberCount = l.memberIds.length;
    l.legacyAliases = { ...(l.legacyAliases ?? {}), [legacyUid]: targetUid };
    saveDemoState(st);
    notifyDemo();
  }
}

export async function updateLeagueSettings(
  leagueId: string,
  patch: Partial<
    Pick<
      League,
      | 'name'
      | 'description'
      | 'visibility'
      | 'maxPlayers'
      | 'parcFerme'
      | 'similarityRuleEnabled'
      | 'similarityLimit'
      | 'allowGuestSpectators'
      | 'inviteCode'
      | 'seasonYear'
    >
  >
): Promise<void> {
  const now = new Date().toISOString();
  const safePatch = { ...patch };
  if (safePatch.similarityLimit !== undefined) {
    safePatch.similarityRuleEnabled = safePatch.similarityLimit > 0;
  } else if (safePatch.similarityRuleEnabled === false) {
    safePatch.similarityLimit = 0;
  } else if (safePatch.similarityRuleEnabled === true) {
    safePatch.similarityLimit = 75;
  }
  if (
    safePatch.visibility === 'public' ||
    safePatch.maxPlayers === null ||
    (typeof safePatch.maxPlayers === 'number' && safePatch.maxPlayers > 10)
  ) {
    safePatch.similarityRuleEnabled = false;
    safePatch.similarityLimit = 0;
  }

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', leagueId);
    const nextInviteCode = safePatch.inviteCode?.trim().toUpperCase();
    delete safePatch.inviteCode;

    if (safePatch.similarityRuleEnabled === true || (safePatch.similarityLimit ?? 0) > 0) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const cur = sanitizeLeague(snap.data() as Partial<League>, snap.id);
        const nextVis = safePatch.visibility ?? cur.visibility;
        const nextMax = safePatch.maxPlayers !== undefined ? safePatch.maxPlayers : cur.maxPlayers;
        if (
          !canLeagueUseSimilarityRule({
            visibility: nextVis,
            maxPlayers: nextMax,
            memberCount: cur.memberCount,
          })
        ) {
          safePatch.similarityRuleEnabled = false;
          safePatch.similarityLimit = 0;
        }
      }
    }

    if (nextInviteCode) {
      let oldCode: string | null = null;
      try {
        const prevInv = await getDoc(doc(db, 'leagues', leagueId, 'private', 'invite'));
        if (prevInv.exists()) {
          oldCode = (prevInv.data() as { inviteCode?: string })?.inviteCode ?? null;
        }
      } catch {
        // ignore
      }
      const batch = writeBatch(db);
      batch.set(doc(db, 'leagues', leagueId, 'private', 'invite'), {
        inviteCode: nextInviteCode,
        updatedAt: now,
      });
      batch.set(doc(db, 'league_invites', nextInviteCode), {
        code: nextInviteCode,
        leagueId,
        updatedAt: now,
      });
      if (oldCode && oldCode !== nextInviteCode) {
        batch.delete(doc(db, 'league_invites', oldCode));
      }
      batch.update(ref, { ...safePatch, inviteCode: deleteField(), updatedAt: now });
      await batch.commit();
      return;
    }

    await updateDoc(ref, { ...safePatch, updatedAt: now });
    return;
  }
  const st = loadDemoState();
  const idx = st.leagues.findIndex((l) => l.id === leagueId);
  if (idx !== -1) {
    const cur = st.leagues[idx];
    const nextVis = safePatch.visibility ?? cur.visibility;
    const nextMax = safePatch.maxPlayers !== undefined ? safePatch.maxPlayers : cur.maxPlayers;
    if (
      (safePatch.similarityRuleEnabled === true || (safePatch.similarityLimit ?? 0) > 0) &&
      !canLeagueUseSimilarityRule({
        visibility: nextVis,
        maxPlayers: nextMax,
        memberCount: cur.memberCount,
      })
    ) {
      safePatch.similarityRuleEnabled = false;
      safePatch.similarityLimit = 0;
    }
    st.leagues[idx] = { ...cur, ...safePatch, updatedAt: now };
    saveDemoState(st);
    notifyDemo();
  }
}

export async function leaveLeague(leagueId: string, uid: string): Promise<void> {
  const now = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', leagueId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const cur = snap.data() as League;
      if (!cur.memberIds.includes(uid) || cur.adminUid === uid) return;
      const nextIds = cur.memberIds.filter((id) => id !== uid);
      tx.update(ref, {
        memberIds: nextIds,
        [`members.${uid}`]: deleteField(),
        memberCount: nextIds.length,
        updatedAt: now,
      });
    });
    return;
  }
  const st = loadDemoState();
  const l = st.leagues.find((x) => x.id === leagueId);
  if (l && l.adminUid !== uid && l.memberIds.includes(uid)) {
    l.memberIds = l.memberIds.filter((id) => id !== uid);
    delete l.members[uid];
    l.memberCount = l.memberIds.length;
    l.updatedAt = now;
    saveDemoState(st);
    notifyDemo();
  }
}

export async function removeLeagueMember(leagueId: string, targetUid: string): Promise<void> {
  const now = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', leagueId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) return;
      const cur = snap.data() as League;
      if (!cur.memberIds.includes(targetUid) || cur.adminUid === targetUid) return;
      const nextIds = cur.memberIds.filter((id) => id !== targetUid);
      tx.update(ref, {
        memberIds: nextIds,
        [`members.${targetUid}`]: deleteField(),
        memberCount: nextIds.length,
        updatedAt: now,
      });
    });
    return;
  }

  const st = loadDemoState();
  const l = st.leagues.find((x) => x.id === leagueId);
  if (l && l.adminUid !== targetUid) {
    l.memberIds = l.memberIds.filter((id) => id !== targetUid);
    delete l.members[targetUid];
    l.memberCount = l.memberIds.length;
    l.updatedAt = now;
    saveDemoState(st);
    notifyDemo();
  }
}

export async function deleteLeague(leagueId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    // 1. Delete secret invite docs & join_claims FIRST while isLeagueAdmin(leagueId) still resolves
    try {
      const invRef = doc(db, 'leagues', leagueId, 'private', 'invite');
      const invSnap = await getDoc(invRef);
      if (invSnap.exists()) {
        const code = (invSnap.data() as { inviteCode?: string })?.inviteCode;
        if (code) {
          await deleteDoc(doc(db, 'league_invites', code)).catch(() => {});
        }
        await deleteDoc(invRef).catch(() => {});
      }
      const claimsSnaps = await getDocs(collection(db, 'leagues', leagueId, 'join_claims'));
      for (const cDoc of claimsSnaps.docs) {
        await deleteDoc(cDoc.ref).catch(() => {});
      }
    } catch (err) {
      console.warn('deleteLeague invite cleanup warning:', err);
    }

    // 2. Delete associated global_standings docs while isLeagueAdmin(leagueId) still resolves
    try {
      const gsQ = query(collection(db, 'global_standings'), where('leagueId', '==', leagueId));
      const gsSnaps = await getDocs(gsQ);
      for (const gsDoc of gsSnaps.docs) {
        await deleteDoc(gsDoc.ref);
      }
    } catch (err) {
      console.warn('deleteLeague global_standings cleanup warning:', err);
    }

    // 3. Delete all session_bets subcollection docs in batches
    try {
      const betsSnaps = await getDocs(collection(db, 'leagues', leagueId, 'session_bets'));
      for (let i = 0; i < betsSnaps.docs.length; i += 400) {
        const batch = writeBatch(db);
        for (const bDoc of betsSnaps.docs.slice(i, i + 400)) {
          batch.delete(bDoc.ref);
        }
        await batch.commit();
      }
    } catch (err) {
      console.warn('deleteLeague session_bets cleanup warning:', err);
    }

    // 4. Delete league document last
    await deleteDoc(doc(db, 'leagues', leagueId));
    return;
  }
  const st = loadDemoState();
  st.leagues = st.leagues.filter((l) => l.id !== leagueId);
  delete st.betsByLeague[leagueId];
  saveDemoState(st);
  notifyDemo();
}

// --- GLOBAL STANDINGS (1 lightweight doc per league/year, safe for private leagues & Spark tier) ---
function sanitizeRankingRowForFirestore(r: RankingRow): RankingRow {
  const cleanGpStats: RankingRow['gpStats'] = {};
  if (r.gpStats && typeof r.gpStats === 'object') {
    for (const [gp, st] of Object.entries(r.gpStats)) {
      if (!st) continue;
      cleanGpStats[gp] = {
        total: Number(st.total) || 0,
        tbPlenos: Number(st.tbPlenos) || 0,
        tbWinsRace: Number(st.tbWinsRace) || 0,
        tbWinsQuali: Number(st.tbWinsQuali) || 0,
        tbWinsSprint: Number(st.tbWinsSprint) || 0,
        tbWinsSq: Number(st.tbWinsSq) || 0,
        tbMaz: Number(st.tbMaz) || 0,
        tbVr: Number(st.tbVr) || 0,
      };
    }
  }
  return {
    rank: r.rank,
    uid: r.uid,
    pilotCode: r.pilotCode,
    displayName: r.displayName || r.pilotCode,
    accentColor: r.accentColor || PILOT_ACCENT_PRESETS[0],
    photoURL: null,
    total: r.total,
    gapToLeader: r.gapToLeader,
    gapToAhead: r.gapToAhead,
    tbPlenos: r.tbPlenos,
    tbWinsRace: r.tbWinsRace,
    tbWinsQuali: r.tbWinsQuali,
    tbWinsSprint: r.tbWinsSprint,
    tbWinsSq: r.tbWinsSq,
    tbMaz: r.tbMaz,
    tbVr: r.tbVr,
    ...(Object.keys(cleanGpStats).length > 0 ? { gpStats: cleanGpStats } : {}),
  };
}

const lastPublishedSignature = new Map<string, string>();

export async function publishLeagueGlobalStandings(
  league: League,
  year: number,
  rows: RankingRow[]
): Promise<void> {
  if (!league?.id || rows.length === 0) return;
  const docId = `${year}__${league.id}`;
  const cleanRows = rows.slice(0, 100).map(sanitizeRankingRowForFirestore);
  const sig = JSON.stringify({
    n: league.name,
    v: league.visibility,
    r: cleanRows.map((x) => [
      x.uid,
      x.pilotCode,
      x.total,
      x.tbPlenos,
      x.tbWinsRace,
      x.tbWinsQuali,
      x.tbWinsSprint,
      x.tbWinsSq,
      x.tbMaz,
      x.tbVr,
      x.gpStats ?? null,
    ]),
  });

  if (lastPublishedSignature.get(docId) === sig) return;
  lastPublishedSignature.set(docId, sig);

  if (isFirebaseConfigured && db) {
    const payload: GlobalLeagueStandingDoc = {
      docId,
      year,
      leagueId: league.id,
      leagueName: league.name.slice(0, 60),
      visibility: league.visibility,
      rows: cleanRows,
      updatedAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, 'global_standings', docId), payload);
    } catch (err) {
      // Allow retry if transient failure
      lastPublishedSignature.delete(docId);
      console.warn('publishLeagueGlobalStandings error:', err);
    }
  }
}

export function subscribeGlobalStandings(
  year: number,
  callback: (docs: GlobalLeagueStandingDoc[]) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'global_standings'), where('year', '==', year));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as GlobalLeagueStandingDoc);
        callback(list);
      },
      (err) => {
        console.warn('subscribeGlobalStandings error:', err);
        callback([]);
      }
    );
  }

  // Demo mode: compute live standings across ALL leagues in DemoState
  const emit = () => {
    const st = loadDemoState();
    const season = st.seasons[year] ?? buildDemoSeason(year);
    const docs: GlobalLeagueStandingDoc[] = [];
    for (const league of st.leagues) {
      const yrDocs = (st.betsByLeague[league.id] ?? []).filter((d) => d.year === year);
      const aliases = league.legacyAliases ?? {};
      const bets = yrDocs.flatMap((d) =>
        Object.entries(d.entries ?? {}).map(([k, entry]) => {
          const mappedUid = aliases[entry.uid] ?? aliases[k] ?? entry.uid;
          const member = league.members?.[mappedUid];
          return mappedUid !== entry.uid
            ? { ...entry, uid: mappedUid, pilotCode: member?.pilotCode ?? entry.pilotCode }
            : entry;
        })
      );
      const scored = scoreAllPredictions(bets, season.results, year);
      const rows = computeRanking(scored, league.members, season.calendar);
      if (rows.length > 0) {
        docs.push({
          docId: `${year}__${league.id}`,
          year,
          leagueId: league.id,
          leagueName: league.name,
          visibility: league.visibility,
          rows,
          updatedAt: new Date().toISOString(),
        });
      }
    }
    callback(docs);
  };
  emit();
  demoListeners.add(emit);
  return () => {
    demoListeners.delete(emit);
  };
}

export async function loadAllLeagueBets(leagueId: string): Promise<SessionBetsDoc[]> {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'leagues', leagueId, 'session_bets'));
      return snap.docs.map((d) => d.data() as SessionBetsDoc);
    } catch (err) {
      console.warn('loadAllLeagueBets error:', err);
      return [];
    }
  }
  const st = loadDemoState();
  return st.betsByLeague[leagueId] ?? [];
}

// --- SESSION BETS (realtime subscription + atomic transaction submit) ---
export function subscribeLeagueBets(
  leagueId: string,
  year: number,
  callback: (docs: SessionBetsDoc[]) => void
): () => void {
  if (isFirebaseConfigured && db) {
    const q = query(
      collection(db, 'leagues', leagueId, 'session_bets'),
      where('year', '==', year)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as SessionBetsDoc);
        callback(list);
      },
      (err) => {
        console.warn('Firestore session_bets snapshot error:', err);
        callback([]);
      }
    );
  }

  const emit = () => {
    const st = loadDemoState();
    const list = (st.betsByLeague[leagueId] ?? []).filter((d) => d.year === year);
    callback(list);
  };
  emit();
  demoListeners.add(emit);
  return () => {
    demoListeners.delete(emit);
  };
}

export async function submitPrediction(params: {
  league: League;
  user: UserProfile;
  year: number;
  gp: string;
  sesion: SessionType;
  lockAtUtc: string;
  picks: [string, string, string, string, string];
  vueltaRapida?: string | null;
  mazepin?: string | null;
  t?: TranslateFn;
}): Promise<{ updated: boolean }> {
  const { league, user, year, gp, sesion, lockAtUtc, picks, vueltaRapida, mazepin } = params;
  const t: TranslateFn = params.t ?? ((k, v) => translateKey(DEFAULT_TRANSLATIONS, k, 'es', v));

  if (Date.now() >= Date.parse(lockAtUtc)) {
    throw new Error(t('err_session_locked_submit'));
  }
  if (picks.some((p) => !p.trim())) {
    throw new Error(t('err_complete_top5'));
  }
  if (hasDuplicateTop5(picks)) {
    throw new Error(t('err_duplicate_top5'));
  }

  const sessionId = makeSessionDocId(year, gp, sesion);
  const now = new Date().toISOString();
  const entry: PredictionEntry = {
    uid: user.uid,
    pilotCode: user.pilotCode,
    gp,
    sesion,
    p1: picks[0],
    p2: picks[1],
    p3: picks[2],
    p4: picks[3],
    p5: picks[4],
    vueltaRapida: sesion === 'Carrera' ? vueltaRapida || null : null,
    mazepin: sesion === 'Carrera' ? mazepin || null : null,
    submittedAt: now,
  };

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', league.id, 'session_bets', sessionId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const existing = snap.exists() ? (snap.data() as SessionBetsDoc) : null;
      const otherEntries = Object.values(existing?.entries ?? {}).filter((e) => e.uid !== user.uid);

      const simLimit = getEffectiveSimilarityLimit(league);
      if (simLimit > 0 && otherEntries.length > 0) {
        const sim = evaluateSimilarity(entry, otherEntries, league.members, simLimit);
        if (sim.blocked && sim.worst) {
          const targetLabel = league.parcFerme ? t('other_pilot') : sim.worst.againstCode;
          const suffix =
            simLimit === 100
              ? t('err_similarity_suffix_clone')
              : t('err_similarity_suffix_pct', { limit: simLimit });
          throw new Error(
            `${t('err_similarity_prefix')}${sim.worst.matches}${t('err_similarity_mid')}${targetLabel}${t('err_similarity_max')}${sim.worst.maxAllowed}${suffix}`
          );
        }
      }

      const wasUpdate = Boolean(existing?.entries?.[user.uid]);
      if (!existing) {
        const payload: SessionBetsDoc = {
          sessionId,
          leagueId: league.id,
          year,
          gp,
          sesion,
          lockAtUtc,
          entries: { [user.uid]: entry },
          updatedAt: now,
        };
        tx.set(ref, payload);
      } else {
        tx.update(ref, {
          [`entries.${user.uid}`]: entry,
          updatedAt: now,
        });
      }
      return { updated: wasUpdate };
    });
  }

  // Demo mode transaction
  const st = loadDemoState();
  const list = st.betsByLeague[league.id] ?? [];
  let docObj = list.find((d) => d.sessionId === sessionId);
  const otherEntries = Object.values(docObj?.entries ?? {}).filter((e) => e.uid !== user.uid);
  const simLimitDemo = getEffectiveSimilarityLimit(league);
  if (simLimitDemo > 0 && otherEntries.length > 0) {
    const sim = evaluateSimilarity(entry, otherEntries, league.members, simLimitDemo);
    if (sim.blocked && sim.worst) {
      const targetLabel = league.parcFerme ? t('other_pilot') : sim.worst.againstCode;
      const suffix =
        simLimitDemo === 100
          ? t('err_similarity_suffix_clone')
          : t('err_similarity_suffix_pct', { limit: simLimitDemo });
      throw new Error(
        `${t('err_similarity_prefix')}${sim.worst.matches}${t('err_similarity_mid')}${targetLabel}${t('err_similarity_max')}${sim.worst.maxAllowed}${suffix}`
      );
    }
  }
  const wasUpdate = Boolean(docObj?.entries?.[user.uid]);
  if (!docObj) {
    docObj = {
      sessionId,
      leagueId: league.id,
      year,
      gp,
      sesion,
      lockAtUtc,
      entries: { [user.uid]: entry },
      updatedAt: now,
    };
    list.push(docObj);
    st.betsByLeague[league.id] = list;
  } else {
    docObj.entries[user.uid] = entry;
    docObj.updatedAt = now;
  }
  saveDemoState(st);
  notifyDemo();
  return { updated: wasUpdate };
}

// --- IN-BROWSER CSV IMPORT (from Google Sheets export) ---
function parseCsvLine(line: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

export async function importGoogleSheetCsv(
  league: League,
  year: number,
  csvText: string,
  t: TranslateFn = (k, v) => translateKey(DEFAULT_TRANSLATIONS, k, 'es', v)
): Promise<{ sessionsImported: number; rowsImported: number }> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error(t('err_csv_empty'));

  const header = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => header.indexOf(name);

  const bySession = new Map<string, SessionBetsDoc>();
  const newMembers: Record<string, LeagueMember> = { ...league.members };
  const memberIds = new Set(league.memberIds);
  let rowsImported = 0;

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    const usuario = row[idx('usuario') !== -1 ? idx('usuario') : 0];
    const gp = row[idx('gp')];
    const sesion = row[idx('sesion')] as SessionType;
    if (!usuario || !gp || !sesion || !(sesion in SESSION_SLUGS)) continue;

    const uid = `legacy_${slugify(usuario)}`;
    const code = (
      usuario
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z]/g, '')
        .toUpperCase() + 'XXX'
    ).slice(0, 3);

    if (!newMembers[uid]) {
      newMembers[uid] = {
        uid,
        pilotCode: code,
        displayName: usuario,
        photoURL: null,
        accentColor: PILOT_ACCENT_PRESETS[Object.keys(newMembers).length % PILOT_ACCENT_PRESETS.length],
        joinedAt: new Date().toISOString(),
        role: 'member',
      };
      memberIds.add(uid);
    }

    const sessionId = makeSessionDocId(year, gp, sesion);
    if (!bySession.has(sessionId)) {
      bySession.set(sessionId, {
        sessionId,
        leagueId: league.id,
        year,
        gp,
        sesion,
        lockAtUtc: new Date(0).toISOString(),
        entries: {},
        updatedAt: new Date().toISOString(),
      });
    }
    const docObj = bySession.get(sessionId)!;
    docObj.entries[uid] = {
      uid,
      pilotCode: newMembers[uid].pilotCode,
      gp,
      sesion,
      p1: (row[idx('p1')] || '').toUpperCase(),
      p2: (row[idx('p2')] || '').toUpperCase(),
      p3: (row[idx('p3')] || '').toUpperCase(),
      p4: (row[idx('p4')] || '').toUpperCase(),
      p5: (row[idx('p5')] || '').toUpperCase(),
      vueltaRapida:
        sesion === 'Carrera' ? (row[idx('vuelta_rapida')] || '').toUpperCase() || null : null,
      mazepin: sesion === 'Carrera' ? (row[idx('mazepin')] || '').toUpperCase() || null : null,
      submittedAt: row[idx('timestamp')] || new Date().toISOString(),
    };
    rowsImported++;
  }

  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const [sessionId, docObj] of bySession.entries()) {
      batch.set(doc(db, 'leagues', league.id, 'session_bets', sessionId), docObj, { merge: true });
    }
    batch.update(doc(db, 'leagues', league.id), {
      members: newMembers,
      memberIds: Array.from(memberIds),
      memberCount: memberIds.size,
      ...(memberIds.size > 10 ? { similarityRuleEnabled: false, similarityLimit: 0 } : {}),
      updatedAt: new Date().toISOString(),
    });
    await batch.commit();
  } else {
    const st = loadDemoState();
    const list = st.betsByLeague[league.id] ?? [];
    for (const docObj of bySession.values()) {
      const existing = list.find((d) => d.sessionId === docObj.sessionId);
      if (existing) {
        existing.entries = { ...existing.entries, ...docObj.entries };
      } else {
        list.push(docObj);
      }
    }
    st.betsByLeague[league.id] = list;
    const l = st.leagues.find((x) => x.id === league.id);
    if (l) {
      l.members = newMembers;
      l.memberIds = Array.from(memberIds);
      l.memberCount = memberIds.size;
      if (memberIds.size > 10) {
        l.similarityRuleEnabled = false;
        l.similarityLimit = 0;
      }
    }
    saveDemoState(st);
    notifyDemo();
  }

  return { sessionsImported: bySession.size, rowsImported };
}
