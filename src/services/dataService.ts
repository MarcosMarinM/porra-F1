import {
  onAuthStateChanged,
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
  generateInviteCode,
  isValidPilotCode,
  makeResultKey,
  makeSessionDocId,
  PILOT_ACCENT_PRESETS,
  SESSION_SLUGS,
  slugify,
} from '../domain/constants';
import { evaluateSimilarity, hasDuplicateTop5 } from '../domain/scoring';
import type {
  League,
  LeagueMember,
  LeagueVisibility,
  PredictionEntry,
  ResultOverride,
  SeasonData,
  SessionBetsDoc,
  SessionType,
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
          displayName: fbUser.displayName || 'Piloto F1',
          photoURL: fbUser.photoURL || null,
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

export async function signInWithGoogle(demoNewUser = false): Promise<AuthSession | null> {
  if (isFirebaseConfigured && auth && googleProvider) {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return {
        uid: res.user.uid,
        email: res.user.email || '',
        displayName: res.user.displayName || 'Piloto F1',
        photoURL: res.user.photoURL || null,
      };
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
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
  };
  st.currentAuth = session;
  saveDemoState(st);
  notifyDemo();
  return session;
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

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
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
        isSuperAdmin: Boolean(data.isSuperAdmin) || isEmailSuperAdmin(data.email),
      };
    } catch (err) {
      console.warn('getUserProfile error:', err);
      return null;
    }
  }
  const st = loadDemoState();
  return st.users[uid] ?? null;
}

export async function saveUserProfile(
  profile: Omit<UserProfile, 'createdAt' | 'updatedAt'> & { createdAt?: string }
): Promise<UserProfile> {
  const code = profile.pilotCode.trim().toUpperCase();
  if (!isValidPilotCode(code)) {
    throw new Error('El código de piloto debe tener exactamente 3 letras mayúsculas (ej. MRM).');
  }
  const now = new Date().toISOString();
  const full: UserProfile = {
    ...profile,
    pilotCode: code,
    accentColor: profile.accentColor || PILOT_ACCENT_PRESETS[0],
    createdAt: profile.createdAt || now,
    updatedAt: now,
    isSuperAdmin: isEmailSuperAdmin(profile.email) || Boolean(profile.isSuperAdmin),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'users', full.uid), full, { merge: true });
    // Propagate cosmetic pilotCode & accentColor to leagues where user is a member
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
            photoURL: full.photoURL ?? null,
            accentColor: full.accentColor,
          },
          updatedAt: now,
        });
      }
    }
    return full;
  }

  const st = loadDemoState();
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
          callback({
            year: typeof d.year === 'number' ? d.year : year,
            calendar: Array.isArray(d.calendar) && d.calendar.length > 0 ? d.calendar : fallback.calendar,
            sessions: Array.isArray(d.sessions) && d.sessions.length > 0 ? d.sessions : fallback.sessions,
            drivers: Array.isArray(d.drivers) && d.drivers.length > 0 ? d.drivers : fallback.drivers,
            results: d.results && typeof d.results === 'object' ? d.results : {},
            overrides: d.overrides && typeof d.overrides === 'object' ? d.overrides : {},
            updatedAt: d.updatedAt,
          });
        } else {
          // No season doc synced yet -> provide clean empty-results calendar + drivers
          callback({
            ...fallback,
            results: {},
          });
        }
      },
      () => {
        const fallback = buildDemoSeason(year);
        callback({ ...fallback, results: {} });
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

export async function saveSeasonData(season: SeasonData): Promise<void> {
  if (isFirebaseConfigured && db) {
    const sessionLocks: Record<string, Timestamp> = {};
    for (const s of season.sessions) {
      const ms = Date.parse(s.lockAtUtc || s.dateStartUtc);
      if (!Number.isNaN(ms)) {
        sessionLocks[s.id] = Timestamp.fromMillis(ms);
      }
    }
    await setDoc(
      doc(db, 'seasons', String(season.year)),
      {
        ...season,
        sessionLocks,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return;
  }
  const st = loadDemoState();
  st.seasons[season.year] = { ...season, updatedAt: new Date().toISOString() };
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
  return {
    id,
    name: raw.name || 'Liga F1',
    description: raw.description || '',
    visibility: raw.visibility === 'public' ? 'public' : 'private',
    maxPlayers: raw.maxPlayers === undefined ? 10 : raw.maxPlayers,
    parcFerme: Boolean(raw.parcFerme),
    similarityRuleEnabled: raw.similarityRuleEnabled !== false,
    allowGuestSpectators: raw.allowGuestSpectators !== false,
    inviteCode: raw.inviteCode || 'F1-000',
    adminUid: raw.adminUid || '',
    seasonYear: typeof raw.seasonYear === 'number' ? raw.seasonYear : 2026,
    memberIds,
    members,
    memberCount: typeof raw.memberCount === 'number' ? raw.memberCount : memberIds.length,
    legacyAliases:
      raw.legacyAliases && typeof raw.legacyAliases === 'object' ? raw.legacyAliases : {},
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

// --- LEAGUES ---
export async function listLeaguesForUser(uid?: string | null): Promise<{
  myLeagues: League[];
  publicLeagues: League[];
}> {
  if (isFirebaseConfigured && db) {
    try {
      const pubQ = query(collection(db, 'leagues'), where('visibility', '==', 'public'));
      const pubSnaps = await getDocs(pubQ);
      const publicLeagues = pubSnaps.docs
        .map((d) => sanitizeLeague(d.data() as Partial<League>, d.id))
        .sort((a, b) => b.memberCount - a.memberCount);

      let myLeagues: League[] = [];
      if (uid) {
        const myQ = query(collection(db, 'leagues'), where('memberIds', 'array-contains', uid));
        const mySnaps = await getDocs(myQ);
        myLeagues = mySnaps.docs
          .map((d) => sanitizeLeague(d.data() as Partial<League>, d.id))
          .sort((a, b) => a.name.localeCompare(b.name));
      }
      return { myLeagues, publicLeagues };
    } catch (err) {
      console.warn('listLeaguesForUser error:', err);
      return { myLeagues: [], publicLeagues: [] };
    }
  }

  const st = loadDemoState();
  const publicLeagues = st.leagues
    .filter((l) => l.visibility === 'public')
    .sort((a, b) => b.memberCount - a.memberCount);
  const myLeagues = uid
    ? st.leagues.filter((l) => l.memberIds.includes(uid))
    : st.leagues.filter((l) => l.allowGuestSpectators);
  return { myLeagues, publicLeagues };
}

export async function findLeagueByInviteCode(rawCode: string): Promise<League | null> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return null;

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'leagues'), where('inviteCode', '==', code));
    const snaps = await getDocs(q);
    if (snaps.empty) return null;
    const d = snaps.docs[0];
    return { ...(d.data() as League), id: d.id };
  }

  const st = loadDemoState();
  return st.leagues.find((l) => l.inviteCode.toUpperCase() === code) ?? null;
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
    allowGuestSpectators: boolean;
    seasonYear: number;
  }
): Promise<League> {
  const now = new Date().toISOString();
  const id = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 6)}`;
  const adminMember: LeagueMember = {
    uid: creator.uid,
    pilotCode: creator.pilotCode,
    displayName: creator.displayName,
    photoURL: creator.photoURL ?? null,
    accentColor: creator.accentColor,
    joinedAt: now,
    role: 'admin',
  };

  const league: League = {
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    visibility: input.visibility,
    maxPlayers: input.visibility === 'public' ? input.maxPlayers : Math.max(2, input.maxPlayers ?? 10),
    parcFerme: input.parcFerme,
    similarityRuleEnabled: input.similarityRuleEnabled,
    allowGuestSpectators: input.allowGuestSpectators,
    inviteCode: generateInviteCode(),
    adminUid: creator.uid,
    seasonYear: input.seasonYear,
    memberIds: [creator.uid],
    members: { [creator.uid]: adminMember },
    memberCount: 1,
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'leagues', league.id), league);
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

export async function joinLeague(leagueId: string, user: UserProfile): Promise<League> {
  const now = new Date().toISOString();
  const newMember: LeagueMember = {
    uid: user.uid,
    pilotCode: user.pilotCode,
    displayName: user.displayName,
    photoURL: user.photoURL ?? null,
    accentColor: user.accentColor,
    joinedAt: now,
    role: 'member',
  };

  if (isFirebaseConfigured && db) {
    const ref = doc(db, 'leagues', leagueId);
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Liga no encontrada.');
      const cur = sanitizeLeague(snap.data() as Partial<League>, snap.id);
      if (cur.memberIds.includes(user.uid)) return cur;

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
        throw new Error(`Esta liga está completa (${cur.memberCount}/${cur.maxPlayers} pilotos).`);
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
  if (!league) throw new Error('Liga no encontrada.');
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
      throw new Error(`Esta liga está completa (${league.memberCount}/${league.maxPlayers} pilotos).`);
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
      | 'allowGuestSpectators'
      | 'inviteCode'
      | 'seasonYear'
    >
  >
): Promise<void> {
  const now = new Date().toISOString();
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'leagues', leagueId), { ...patch, updatedAt: now });
    return;
  }
  const st = loadDemoState();
  const idx = st.leagues.findIndex((l) => l.id === leagueId);
  if (idx !== -1) {
    st.leagues[idx] = { ...st.leagues[idx], ...patch, updatedAt: now };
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
    await deleteDoc(doc(db, 'leagues', leagueId));
    return;
  }
  const st = loadDemoState();
  st.leagues = st.leagues.filter((l) => l.id !== leagueId);
  delete st.betsByLeague[leagueId];
  saveDemoState(st);
  notifyDemo();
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
}): Promise<{ updated: boolean }> {
  const { league, user, year, gp, sesion, lockAtUtc, picks, vueltaRapida, mazepin } = params;

  if (Date.now() >= Date.parse(lockAtUtc)) {
    throw new Error('Semáforo apagado: esta sesión ya comenzó y las porras están cerradas.');
  }
  if (picks.some((p) => !p.trim())) {
    throw new Error('Completa los 5 pilotos del Top-5 antes de enviar.');
  }
  if (hasDuplicateTop5(picks)) {
    throw new Error('Error: No puedes repetir pilotos en el Top-5.');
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

      if (league.similarityRuleEnabled && otherEntries.length > 0) {
        const sim = evaluateSimilarity(entry, otherEntries, league.members);
        if (sim.blocked && sim.worst) {
          const targetLabel = league.parcFerme ? 'otro piloto' : sim.worst.againstCode;
          throw new Error(
            `PORRA BLOQUEADA: Tu porra tiene ${sim.worst.matches} coincidencias con la de ${targetLabel} (máximo permitido: ${sim.worst.maxAllowed}). El reglamento prohíbe un 75 % o más de similitud.`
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
  if (league.similarityRuleEnabled && otherEntries.length > 0) {
    const sim = evaluateSimilarity(entry, otherEntries, league.members);
    if (sim.blocked && sim.worst) {
      const targetLabel = league.parcFerme ? 'otro piloto' : sim.worst.againstCode;
      throw new Error(
        `PORRA BLOQUEADA: Tu porra tiene ${sim.worst.matches} coincidencias con la de ${targetLabel} (máximo permitido: ${sim.worst.maxAllowed}). El reglamento prohíbe un 75 % o más de similitud.`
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
  csvText: string
): Promise<{ sessionsImported: number; rowsImported: number }> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) throw new Error('El archivo CSV está vacío.');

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
    }
    saveDemoState(st);
    notifyDemo();
  }

  return { sessionsImported: bySession.size, rowsImported };
}
