import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  ClipboardList,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Globe,
  LogIn,
  LogOut,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { getAvailableYears, getCurrentRealYear, makeResultKey } from './domain/constants';
import {
  DEFAULT_TRANSLATIONS,
  mergeTranslations,
  translateKey,
  translateSession,
  type TranslateFn,
} from './domain/i18n';
import { computeRanking, scoreAllPredictions } from './domain/scoring';
import type {
  GlobalLeagueStandingDoc,
  League,
  LeagueVisibility,
  ResultOverride,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  SimilarityLimit,
  TranslationsBundle,
  UserProfile,
} from './domain/types';
import {
  createLeague,
  deleteLeague,
  findLeagueByInviteCode,
  getFutureSeasonGpCount,
  getUserProfile,
  importGoogleSheetCsv,
  isPilotCodeAvailable,
  joinLeague,
  leaveLeague,
  linkLegacySeatAdmin,
  listLeaguesForUser,
  loadCustomTranslations,
  publishLeagueGlobalStandings,
  removeLeagueMember,
  requestPasswordReset,
  saveCustomTranslations,
  saveResultOverride,
  saveSeasonData,
  saveUserProfile,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  submitPrediction,
  subscribeAuth,
  subscribeGlobalStandings,
  subscribeLeagueBets,
  subscribeSeason,
  updateLeagueSettings,
  type AuthSession,
} from './services/dataService';
import { DEFAULT_YEAR, isFirebaseConfigured } from './services/firebase';
import {
  fetchSeasonScheduleFromOpenF1,
  fetchSingleSessionResultFromOpenF1,
} from './services/openf1';
import { AdminRaceControl } from './components/AdminRaceControl';
import { AuthModal, AuthPanel } from './components/AuthPanel';
import {
  AwardsView,
  EvolutionView,
  HeadToHeadView,
  HeatmapView,
  HistoryView,
  RulesView,
} from './components/AnalyticsViews';
import { PilotCodeBadge } from './components/DriverBadge';
import { GlobalStandingsView } from './components/GlobalStandingsView';
import { LeaguesPanel } from './components/LeaguesPanel';
import { OnboardingModal } from './components/OnboardingModal';
import { PalmaresView } from './components/PalmaresView';
import { PredictionBuilder } from './components/PredictionBuilder';
import { PrivacyModal } from './components/PrivacyModal';
import { StandingsView } from './components/StandingsView';

type TabId =
  | 'submit'
  | 'standings'
  | 'global'
  | 'evolution'
  | 'h2h'
  | 'awards'
  | 'heatmap'
  | 'history'
  | 'palmares'
  | 'leagues'
  | 'rules'
  | 'admin';

export default function App() {
  const [authUser, setAuthUser] = useState<AuthSession | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileChecked, setProfileChecked] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [guestMode, setGuestMode] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [translations, setTranslations] = useState<TranslationsBundle>(DEFAULT_TRANSLATIONS);
  const [lang, setLang] = useState<string>(
    () => localStorage.getItem('porra_f1_lang') || DEFAULT_TRANSLATIONS._config.default
  );

  const [year, setYear] = useState<number>(DEFAULT_YEAR);
  const currentRealYear = getCurrentRealYear();
  const nextUpcomingYear = currentRealYear + 1;
  const [nextSeasonGpCount, setNextSeasonGpCount] = useState<number>(0);
  const [season, setSeason] = useState<SeasonData | null>(null);
  const [autoLoadedSeason, setAutoLoadedSeason] = useState<SeasonData | null>(null);
  const [liveResultsPatch, setLiveResultsPatch] = useState<SeasonData['results']>({});
  const [globalStandingsDocs, setGlobalStandingsDocs] = useState<GlobalLeagueStandingDoc[]>([]);
  const [myLeagues, setMyLeagues] = useState<League[]>([]);
  const [allLeagues, setAllLeagues] = useState<League[]>([]);
  const [showPrivacy, setShowPrivacy] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = window.location.hash.toLowerCase();
    return params.get('privacy') === '1' || hash === '#privacy' || hash === '#privacidad';
  });
  const [myActiveLeagueId, setMyActiveLeagueId] = useState<string | null>(
    () => localStorage.getItem('porra_f1_my_league') || localStorage.getItem('porra_f1_league') || null
  );
  const [inspectedLeagueId, setInspectedLeagueId] = useState<string | null>(null);
  const [leaguesLoadedFor, setLeaguesLoadedFor] = useState<string | null>(null);
  const [joiningInspected, setJoiningInspected] = useState(false);
  const initialLandingDoneRef = useRef(false);
  const currentLeagueOwnerKey = profile?.uid ?? '__guest__';
  const [sessionBetsState, setSessionBetsState] = useState<{
    leagueId: string;
    year: number;
    docs: SessionBetsDoc[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('standings');
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('join')?.trim().toUpperCase();
    if (fromUrl) {
      try {
        sessionStorage.setItem('porra_f1_pending_join', fromUrl);
      } catch {
        // ignore storage restrictions
      }
      return fromUrl;
    }
    try {
      return sessionStorage.getItem('porra_f1_pending_join') || null;
    } catch {
      return null;
    }
  });
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const availableYears = useMemo(() => getAvailableYears([year]), [year]);

  const t = useCallback<TranslateFn>(
    (key, vars) => translateKey(translations, key, lang, vars),
    [translations, lang]
  );
  const trSession = useCallback(
    (s: SessionType) => translateSession(translations, s, lang),
    [translations, lang]
  );

  // Load private translations from Firestore if configured
  useEffect(() => {
    loadCustomTranslations()
      .then((custom) => {
        if (custom) setTranslations(mergeTranslations(DEFAULT_TRANSLATIONS, custom));
      })
      .catch(() => {});
  }, []);

  // Auth listener
  useEffect(() => {
    return subscribeAuth(async (u) => {
      setAuthUser(u);
      setAuthLoaded(true);
      if (u) {
        setGuestMode(false);
        setShowAuthModal(false);
        setProfileChecked(false);
        try {
          const prof = await getUserProfile(u.uid, u.emailVerified);
          setProfile(prof);
        } catch {
          setProfile(null);
        } finally {
          setProfileChecked(true);
        }
      } else {
        setProfile(null);
        setProfileChecked(true);
      }
    });
  }, []);

  // Check once if next season (currentRealYear + 1) already has an official calendar loaded.
  // Automatically stops showing on Jan 1 when currentRealYear advances.
  useEffect(() => {
    let cancelled = false;
    getFutureSeasonGpCount(nextUpcomingYear)
      .then((count) => {
        if (!cancelled) setNextSeasonGpCount(count);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [nextUpcomingYear]);

  // Subscribe to season data in real time
  useEffect(() => {
    setLiveResultsPatch({});
    setAutoLoadedSeason(null);
    return subscribeSeason(year, setSeason);
  }, [year]);

  // Auto-load future seasons (e.g. 2028+) directly from OpenF1 if Firestore does not have them yet
  useEffect(() => {
    if (!season || !season.isFallback || season.year !== year) return;
    let cancelled = false;
    fetchSeasonScheduleFromOpenF1(year, season.drivers).then((live) => {
      if (cancelled || !live) return;
      setAutoLoadedSeason(live);
      if (profile?.isSuperAdmin) {
        saveSeasonData(live).catch(() => {});
      }
    });
    return () => {
      cancelled = true;
    };
  }, [season?.year, season?.isFallback, year, profile?.isSuperAdmin]);

  // Base season (prefer Firestore real doc, then auto-loaded OpenF1 schedule, then fallback)
  const baseSeason = useMemo<SeasonData | null>(() => {
    if (!season) return null;
    if (season.isFallback && autoLoadedSeason && autoLoadedSeason.year === season.year) {
      return autoLoadedSeason;
    }
    return season;
  }, [season, autoLoadedSeason]);

  // Instant OpenF1 browser auto-fetch for any newly ended session not yet persisted in Firestore
  useEffect(() => {
    if (!baseSeason) return;
    const now = Date.now();
    const missingEnded = baseSeason.sessions.filter((s) => {
      if (!s.sessionKey) return false;
      const endMs = Date.parse(s.dateEndUtc);
      if (Number.isNaN(endMs) || endMs > now) return false;
      const key = makeResultKey(s.gp, s.sesion);
      return !baseSeason.results[key] && !liveResultsPatch[key];
    });
    if (missingEnded.length === 0) return;

    let cancelled = false;
    const targets = missingEnded.slice(-3);
    Promise.all(
      targets.map(async (s) => {
        const key = makeResultKey(s.gp, s.sesion);
        const res = await fetchSingleSessionResultFromOpenF1(s, baseSeason.overrides[key]);
        return res ? ([key, res] as const) : null;
      })
    ).then((fetched) => {
      if (cancelled) return;
      const entries = fetched.filter(
        (x): x is readonly [string, NonNullable<typeof x>[1]] => x !== null
      );
      if (entries.length === 0) return;

      const patch = Object.fromEntries(entries);
      setLiveResultsPatch((prev) => ({ ...prev, ...patch }));

      if (profile?.isSuperAdmin) {
        saveSeasonData({
          ...baseSeason,
          results: { ...baseSeason.results, ...patch },
        }).catch(() => {});
      }
    });

    return () => {
      cancelled = true;
    };
  }, [baseSeason, profile?.isSuperAdmin]);

  // Effective season merging Firestore/auto-loaded schedule + instant live browser OpenF1 patch
  const effectiveSeason = useMemo<SeasonData | null>(() => {
    if (!baseSeason) return null;
    if (Object.keys(liveResultsPatch).length === 0) return baseSeason;
    return {
      ...baseSeason,
      results: { ...liveResultsPatch, ...baseSeason.results },
    };
  }, [baseSeason, liveResultsPatch]);

  // Subscribe to Global Standings across ALL leagues for the selected year
  useEffect(() => {
    return subscribeGlobalStandings(year, setGlobalStandingsDocs);
  }, [year]);

  // Refresh leagues (strictly separating member leagues from read-only external directory)
  const refreshLeagues = useCallback(async () => {
    const ownerKey = profile?.uid ?? '__guest__';
    const { myLeagues: mine, allLeagues: all } = await listLeaguesForUser(
      profile?.uid ?? null,
      Boolean(profile?.isSuperAdmin)
    );
    setMyLeagues(mine);
    setAllLeagues(all);

    setMyActiveLeagueId((prev) => {
      if (prev && mine.some((l) => l.id === prev)) return prev;
      return mine[0]?.id ?? null;
    });
    setInspectedLeagueId((prev) => {
      if (!prev) return null;
      if (mine.some((l) => l.id === prev)) return null;
      return all.some((l) => l.id === prev) ? prev : null;
    });
    setLeaguesLoadedFor(ownerKey);
  }, [profile?.uid, profile?.isSuperAdmin]);

  useEffect(() => {
    if (authLoaded && profileChecked) {
      refreshLeagues();
    }
  }, [authLoaded, profileChecked, refreshLeagues]);

  // If a signed-in user (or guest) has no leagues on first load (and no invite pending), land on Leagues tab
  useEffect(() => {
    if (
      !authLoaded ||
      !profileChecked ||
      leaguesLoadedFor !== currentLeagueOwnerKey ||
      initialLandingDoneRef.current
    ) {
      return;
    }
    if (!guestMode && !profile) return;
    initialLandingDoneRef.current = true;
    if (myLeagues.length === 0 && !inspectedLeagueId && !pendingJoinCode) {
      setActiveTab('leagues');
    }
  }, [
    authLoaded,
    profileChecked,
    leaguesLoadedFor,
    currentLeagueOwnerKey,
    guestMode,
    profile,
    myLeagues.length,
    inspectedLeagueId,
    pendingJoinCode,
  ]);

  // Handle ?join=CODE invite link automatically once user has a profile
  useEffect(() => {
    if (!pendingJoinCode || !profile) return;
    const code = pendingJoinCode;
    setPendingJoinCode(null);
    try {
      sessionStorage.removeItem('porra_f1_pending_join');
    } catch {
      // ignore
    }
    window.history.replaceState({}, '', window.location.pathname);

    findLeagueByInviteCode(code)
      .then(async (league) => {
        if (!league) {
          setBannerMsg(t('invite_not_found', { code }));
          return;
        }
        if (league.memberIds.includes(profile.uid)) {
          setInspectedLeagueId(null);
          setMyActiveLeagueId(league.id);
          setBannerMsg(t('league_already_member', { name: league.name }));
          return;
        }
        const joined = await joinLeague(league.id, profile, t, code);
        await refreshLeagues();
        setInspectedLeagueId(null);
        setMyActiveLeagueId(joined.id);
        setActiveTab('submit');
        setBannerMsg(t('joined_league_banner', { name: joined.name }));
      })
      .catch((err: unknown) => setBannerMsg((err as Error).message));
  }, [pendingJoinCode, profile, refreshLeagues, t]);

  // Own active league (strictly member-only) vs temporary read-only inspected league
  const myActiveLeague = useMemo(
    () => myLeagues.find((l) => l.id === myActiveLeagueId) ?? myLeagues[0] ?? null,
    [myLeagues, myActiveLeagueId]
  );

  const inspectedLeague = useMemo(() => {
    if (!inspectedLeagueId) return null;
    if (myLeagues.some((l) => l.id === inspectedLeagueId)) return null;
    return allLeagues.find((l) => l.id === inspectedLeagueId) ?? null;
  }, [inspectedLeagueId, myLeagues, allLeagues]);

  const activeLeague = inspectedLeague ?? myActiveLeague;
  const isInspectingExternal = Boolean(inspectedLeague);

  // Persist ONLY the user's own active league in localStorage (never external read-only leagues)
  useEffect(() => {
    if (leaguesLoadedFor !== currentLeagueOwnerKey) return;
    if (myActiveLeague?.id) {
      localStorage.setItem('porra_f1_my_league', myActiveLeague.id);
    } else if (profile) {
      localStorage.removeItem('porra_f1_my_league');
      localStorage.removeItem('porra_f1_league');
    }
  }, [myActiveLeague?.id, leaguesLoadedFor, currentLeagueOwnerKey, profile]);

  // Subscribe to session bets for active league (strictly tagged by leagueId+year to avoid stale cross-league bleed)
  useEffect(() => {
    setSessionBetsState(null);
    if (!activeLeague) {
      return;
    }
    let cancelled = false;
    const targetLeagueId = activeLeague.id;
    const targetYear = year;
    const unsub = subscribeLeagueBets(targetLeagueId, targetYear, (docs) => {
      if (cancelled) return;
      setSessionBetsState({ leagueId: targetLeagueId, year: targetYear, docs });
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [activeLeague?.id, year]);

  const sessionBetsLoadedForActive = Boolean(
    activeLeague &&
      sessionBetsState &&
      sessionBetsState.leagueId === activeLeague.id &&
      sessionBetsState.year === year
  );

  const sessionBets = useMemo<SessionBetsDoc[]>(() => {
    if (!sessionBetsLoadedForActive || !sessionBetsState || !activeLeague) return [];
    return sessionBetsState.docs.filter(
      (d) => d.leagueId === activeLeague.id && d.year === year
    );
  }, [sessionBetsLoadedForActive, sessionBetsState, activeLeague?.id, year]);

  // Normalize legacy imported UIDs through league.legacyAliases
  const normalizedSessionBets = useMemo<SessionBetsDoc[]>(() => {
    const aliases = activeLeague?.legacyAliases ?? {};
    const aliasKeys = Object.keys(aliases);
    if (aliasKeys.length === 0) return sessionBets;
    return sessionBets.map((docObj) => {
      const nextEntries: SessionBetsDoc['entries'] = {};
      for (const [k, entry] of Object.entries(docObj.entries ?? {})) {
        const mappedUid = aliases[entry.uid] ?? aliases[k] ?? entry.uid;
        const member = activeLeague?.members?.[mappedUid];
        nextEntries[mappedUid] =
          mappedUid !== entry.uid
            ? {
                ...entry,
                uid: mappedUid,
                pilotCode: member?.pilotCode ?? entry.pilotCode,
              }
            : entry;
      }
      return { ...docObj, entries: nextEntries };
    });
  }, [sessionBets, activeLeague?.legacyAliases, activeLeague?.members]);

  // Flatten all bets + compute scores & ranking
  const allBets = useMemo(
    () => normalizedSessionBets.flatMap((doc) => Object.values(doc.entries ?? {})),
    [normalizedSessionBets]
  );

  // Respect Parc Fermé for Heatmap/Analytics of open sessions
  const visibleBetsForStats = useMemo(() => {
    if (!activeLeague?.parcFerme || !effectiveSeason) return allBets;
    const now = Date.now();
    return allBets.filter((b) => {
      if (profile && b.uid === profile.uid) return true;
      const calSes = effectiveSeason.sessions.find((s) => s.gp === b.gp && s.sesion === b.sesion);
      if (!calSes) return true;
      return now >= Date.parse(calSes.lockAtUtc || calSes.dateStartUtc);
    });
  }, [allBets, activeLeague?.parcFerme, effectiveSeason, profile]);

  const scored = useMemo(() => {
    if (!effectiveSeason) return [];
    return scoreAllPredictions(allBets, effectiveSeason.results, effectiveSeason.year);
  }, [allBets, effectiveSeason]);

  const ranking = useMemo(() => {
    if (!effectiveSeason) return [];
    return computeRanking(scored, activeLeague?.members, effectiveSeason.calendar);
  }, [scored, activeLeague?.members, effectiveSeason]);

  // Auto-publish active league scored standings into `global_standings` ONLY when bets belong to activeLeague+year
  useEffect(() => {
    if (
      !activeLeague ||
      !effectiveSeason ||
      !sessionBetsLoadedForActive ||
      ranking.length === 0 ||
      !profile
    ) {
      return;
    }
    if (effectiveSeason.year !== year) return;
    const canPublish =
      Boolean(profile.isSuperAdmin) || activeLeague.memberIds.includes(profile.uid);
    if (!canPublish) return;
    publishLeagueGlobalStandings(activeLeague, effectiveSeason.year, ranking).catch(() => {});
  }, [activeLeague, effectiveSeason?.year, year, sessionBetsLoadedForActive, ranking, profile]);

  // Merge Firestore global docs with live active league ranking in memory for instant feedback
  const mergedGlobalStandings = useMemo<GlobalLeagueStandingDoc[]>(() => {
    if (
      !activeLeague ||
      !effectiveSeason ||
      !sessionBetsLoadedForActive ||
      effectiveSeason.year !== year ||
      ranking.length === 0
    ) {
      return globalStandingsDocs;
    }
    const liveDoc: GlobalLeagueStandingDoc = {
      docId: `${effectiveSeason.year}__${activeLeague.id}`,
      year: effectiveSeason.year,
      leagueId: activeLeague.id,
      leagueName: activeLeague.name,
      visibility: activeLeague.visibility,
      rows: ranking,
      updatedAt: new Date().toISOString(),
    };
    const filtered = globalStandingsDocs.filter((d) => d.leagueId !== activeLeague.id);
    return [...filtered, liveDoc];
  }, [globalStandingsDocs, activeLeague, effectiveSeason, year, sessionBetsLoadedForActive, ranking]);

  const handleLangChange = (code: string) => {
    setLang(code);
    localStorage.setItem('porra_f1_lang', code);
  };

  const handleGoogleLogin = async (demoNewUser = false): Promise<boolean> => {
    const session = await signInWithGoogle(demoNewUser, t);
    return Boolean(session);
  };

  const handleEmailLogin = async (email: string, password: string) => {
    await signInWithEmail(email, password, t);
  };

  const handleEmailSignup = async (email: string, password: string) => {
    await signUpWithEmail(email, password, lang, t);
  };

  const handlePasswordReset = async (email: string) => {
    await requestPasswordReset(email, lang, t);
  };

  const handleSaveProfile = async (data: {
    pilotCode: string;
    accentColor: string;
    displayName: string;
  }) => {
    if (!authUser) return;
    const saved = await saveUserProfile(
      {
        uid: authUser.uid,
        email: authUser.email,
        displayName: data.displayName,
        photoURL: null,
        pilotCode: data.pilotCode,
        accentColor: data.accentColor,
        createdAt: profile?.createdAt,
        isSuperAdmin: profile?.isSuperAdmin,
      },
      t
    );
    setProfile(saved);
    setEditingProfile(false);
    await refreshLeagues();
  };

  // --- INITIAL LOADING SPLASH ---
  if (!authLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg"
            alt="F1"
            className="h-8 mx-auto animate-pulse"
          />
          <p className="text-xs font-mono-f1 uppercase tracking-[0.25em] text-zinc-400">
            {t('connecting_paddock')}
          </p>
        </div>
      </div>
    );
  }

  // --- LANDING / LOGIN GATE ---
  if (authLoaded && !authUser && !guestMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 border-t-2 border-[#e10600]">
        <div className="f1-panel max-w-md w-full overflow-hidden">
          <div className="p-8 pb-6 border-b border-white/[0.07]">
            <div className="flex items-center justify-between mb-5">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg"
                alt="F1"
                className="h-6"
              />
              <span className="font-mono-f1 text-xs font-semibold text-zinc-500">
                {t('season_upper', { year })}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {t('app_title')}
            </h1>
            <p className="text-sm text-zinc-400 mt-1.5">{t('app_tagline')}</p>
          </div>

          <div className="p-7 space-y-3.5">
            {!isFirebaseConfigured && (
              <div className="px-3.5 py-2.5 rounded-md bg-white/[0.04] border border-amber-400/25 text-xs text-zinc-300">
                {t('demo_mode_notice')}
              </div>
            )}

            {pendingJoinCode && (
              <div className="px-3.5 py-2.5 rounded-md bg-white/[0.04] border border-emerald-400/25 text-xs text-zinc-200">
                {t('invite_detected', { code: pendingJoinCode })}
              </div>
            )}

            {bannerMsg && (
              <div className="px-3.5 py-2.5 rounded-md bg-red-500/10 border border-red-500/25 text-xs text-red-200">
                {bannerMsg}
              </div>
            )}

            <AuthPanel
              t={t}
              onSignInEmail={handleEmailLogin}
              onSignUpEmail={handleEmailSignup}
              onResetPassword={handlePasswordReset}
              onSignInGoogle={handleGoogleLogin}
              isDemoMode={!isFirebaseConfigured}
            />

            <button
              type="button"
              onClick={() => {
                setGuestMode(true);
                setActiveTab('leagues');
              }}
              className="w-full py-2.5 px-4 rounded-md border border-white/10 hover:border-white/25 text-zinc-300 hover:text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>{t('enter_guest')}</span>
            </button>

            <div className="pt-4 mt-2 border-t border-white/[0.06] space-y-3">
              <div className="flex items-center justify-center gap-2">
                {Object.entries(translations._config.languages).map(([code, meta]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleLangChange(code)}
                    className={`p-1 rounded transition-opacity cursor-pointer ${
                      lang === code
                        ? 'ring-1 ring-white/40 opacity-100'
                        : 'opacity-40 hover:opacity-80'
                    }`}
                    title={meta.label}
                  >
                    <img src={meta.flag} alt={meta.label} className="h-4 w-6 object-cover rounded-[2px]" />
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-zinc-500 text-center">
                {t('privacy_login_note')}{' '}
                <button
                  type="button"
                  onClick={() => setShowPrivacy(true)}
                  className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  {t('privacy_link')}
                </button>
                .
              </p>
            </div>
          </div>
        </div>
        {showPrivacy && <PrivacyModal t={t} onClose={() => setShowPrivacy(false)} />}
      </div>
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'submit', label: t('tab_submit'), icon: <Flag className="w-4 h-4" /> },
    { id: 'standings', label: t('tab_standings'), icon: <Trophy className="w-4 h-4" /> },
    { id: 'global', label: t('tab_global'), icon: <Globe className="w-4 h-4" /> },
    { id: 'evolution', label: t('tab_evolution'), icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'h2h', label: t('tab_h2h'), icon: <Swords className="w-4 h-4" /> },
    { id: 'awards', label: t('tab_awards'), icon: <Award className="w-4 h-4" /> },
    { id: 'heatmap', label: t('tab_heatmap'), icon: <Flame className="w-4 h-4" /> },
    { id: 'history', label: t('tab_history'), icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'palmares', label: t('tab_palmares'), icon: <Crown className="w-4 h-4" /> },
    { id: 'leagues', label: t('tab_leagues'), icon: <Users className="w-4 h-4" /> },
    { id: 'rules', label: t('tab_rules'), icon: <BookOpen className="w-4 h-4" /> },
    ...(profile?.isSuperAdmin
      ? [{ id: 'admin' as TabId, label: t('tab_admin'), icon: <Shield className="w-4 h-4" /> }]
      : []),
  ];

  const isLeagueScopedTab =
    activeTab === 'submit' ||
    activeTab === 'standings' ||
    activeTab === 'evolution' ||
    activeTab === 'h2h' ||
    activeTab === 'awards' ||
    activeTab === 'heatmap' ||
    activeTab === 'history' ||
    activeTab === 'palmares';

  const openLeagueById = (leagueId: string, goStandings = true) => {
    if (myLeagues.some((m) => m.id === leagueId)) {
      setInspectedLeagueId(null);
      setMyActiveLeagueId(leagueId);
    } else {
      setInspectedLeagueId(leagueId);
    }
    if (goStandings) setActiveTab('standings');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {showAuthModal && !authUser && (
        <AuthModal
          t={t}
          onSignInEmail={handleEmailLogin}
          onSignUpEmail={handleEmailSignup}
          onResetPassword={handlePasswordReset}
          onSignInGoogle={handleGoogleLogin}
          isDemoMode={!isFirebaseConfigured}
          onClose={() => setShowAuthModal(false)}
          onOpenPrivacy={() => setShowPrivacy(true)}
        />
      )}
      {showPrivacy && <PrivacyModal t={t} onClose={() => setShowPrivacy(false)} />}
      {/* First-time Onboarding OR Edit Profile Modal */}
      {authUser && profileChecked && (!profile || editingProfile) && (
        <OnboardingModal
          email={authUser.email}
          displayName={profile?.displayName ?? authUser.displayName}
          initialCode={profile?.pilotCode}
          initialColor={profile?.accentColor}
          isEdit={Boolean(profile)}
          t={t}
          checkCodeAvailable={(code) => isPilotCodeAvailable(code, authUser.uid)}
          onCancel={profile ? () => setEditingProfile(false) : undefined}
          onSignOut={!profile ? () => signOutUser() : undefined}
          onSave={handleSaveProfile}
        />
      )}

      {/* Demo mode slim ribbon */}
      {!isFirebaseConfigured && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-center text-[11px] text-amber-200 flex items-center justify-center gap-2 flex-wrap">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>
            <strong>{t('demo_ribbon_title')}</strong> · {t('demo_ribbon_text')}
          </span>
        </div>
      )}

      {/* Top Broadcast Header */}
      <header className="sticky top-0 z-30 bg-[#0b0b0e]/95 backdrop-blur-md border-t-2 border-[#e10600] border-b border-white/[0.08]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg"
              alt="F1"
              className="h-5 sm:h-6"
            />
            <span className="h-4 w-px bg-white/15 hidden sm:inline-block" />
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-sm sm:text-base font-bold tracking-wide text-white leading-none">
                {t('app_title')}
              </h1>
              {isInspectingExternal && inspectedLeague ? (
                <div className="inline-flex items-center gap-1.5 bg-[#121217] border border-amber-400/35 rounded-md pl-2 pr-1 py-0.5 text-xs">
                  <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 shrink-0">
                    {t('header_consulting_badge')}
                  </span>
                  <span className="text-zinc-100 font-medium truncate max-w-[160px]">
                    {inspectedLeague.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedLeagueId(null)}
                    className="p-0.5 rounded text-zinc-400 hover:text-white cursor-pointer"
                    title={myActiveLeague ? t('back_to_my_league') : t('exit_inspection_btn')}
                    aria-label={myActiveLeague ? t('back_to_my_league') : t('exit_inspection_btn')}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : myLeagues.length > 0 ? (
                <select
                  value={myActiveLeague?.id ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__explore__') {
                      setActiveTab('leagues');
                      return;
                    }
                    setInspectedLeagueId(null);
                    setMyActiveLeagueId(val);
                  }}
                  aria-label={t('header_my_leagues_group')}
                  className="bg-[#121217] border border-white/12 rounded-md px-2 py-0.5 text-xs font-medium text-zinc-200 outline-none cursor-pointer max-w-[210px]"
                >
                  <optgroup label={t('header_my_leagues_group')} className="bg-[#121217] text-zinc-400">
                    {myLeagues.map((l) => (
                      <option key={l.id} value={l.id} className="bg-[#121217] text-zinc-100">
                        {l.name}
                      </option>
                    ))}
                  </optgroup>
                  <option value="__explore__" className="bg-[#121217] text-zinc-400">
                    {t('header_explore_other_leagues')}
                  </option>
                </select>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('leagues')}
                  className="inline-flex items-center gap-1.5 bg-[#121217] border border-white/12 hover:border-white/25 rounded-md px-2.5 py-0.5 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>{t('header_no_league')}</span>
                </button>
              )}
              <select
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                aria-label={t('season_label')}
                className="bg-[#121217] border border-white/12 rounded-md px-2 py-0.5 font-mono-f1 text-xs font-semibold text-white outline-none cursor-pointer"
              >
                {availableYears.map((yr) => (
                  <option key={yr} value={yr} className="bg-[#121217]">
                    {yr}
                  </option>
                ))}
              </select>
              {activeLeague && (
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-zinc-500">
                  {activeLeague.parcFerme ? (
                    <EyeOff className="w-3 h-3" />
                  ) : (
                    <Eye className="w-3 h-3" />
                  )}
                  {activeLeague.parcFerme ? t('parc_ferme_badge') : t('open_bets_badge')}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-1">
              {Object.entries(translations._config.languages).map(([code, meta]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLangChange(code)}
                  className={`p-1 rounded transition-opacity cursor-pointer ${
                    lang === code ? 'opacity-100 ring-1 ring-white/30' : 'opacity-35 hover:opacity-75'
                  }`}
                  title={meta.label}
                >
                  <img src={meta.flag} alt={meta.label} className="h-3.5 w-5 object-cover rounded-[2px]" />
                </button>
              ))}
            </div>

            {profile ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="flex items-center gap-1.5 group cursor-pointer"
                  title={t('edit_pilot_code_title')}
                >
                  <PilotCodeBadge
                    code={profile.pilotCode}
                    accentColor={profile.accentColor}
                    photoURL={profile.photoURL}
                    size="sm"
                  />
                  <Edit3 className="w-3.5 h-3.5 text-zinc-500 group-hover:text-white transition-colors" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await signOutUser();
                    setInspectedLeagueId(null);
                    setMyActiveLeagueId(null);
                    initialLandingDoneRef.current = false;
                    setGuestMode(false);
                  }}
                  className="p-1.5 rounded text-zinc-500 hover:text-white transition-colors cursor-pointer"
                  title={t('logout')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="px-3 py-1.5 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('sign_in_btn')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Underline Navigation Strip */}
        <nav className="border-t border-white/[0.06]">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#e10600] text-white'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 space-y-5">
        {bannerMsg && (
          <div className="px-4 py-3 rounded-md bg-[#e10600]/12 border border-[#e10600]/30 text-sm text-white flex items-center justify-between gap-2">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              {t('close_btn')}
            </button>
          </div>
        )}

        {isInspectingExternal && inspectedLeague && isLeagueScopedTab && (
          <div className="f1-panel px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-zinc-300 min-w-0">
              <Eye className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="leading-snug">
                {t('inspecting_banner_text', { name: inspectedLeague.name })}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {inspectedLeague.visibility === 'public' ? (
                <button
                  type="button"
                  disabled={joiningInspected}
                  onClick={async () => {
                    if (!profile) {
                      setShowAuthModal(true);
                      return;
                    }
                    setJoiningInspected(true);
                    try {
                      const joined = await joinLeague(inspectedLeague.id, profile, t);
                      await refreshLeagues();
                      setInspectedLeagueId(null);
                      setMyActiveLeagueId(joined.id);
                      setBannerMsg(t('joined_league_banner', { name: joined.name }));
                    } catch (err: unknown) {
                      setBannerMsg((err as Error).message);
                    } finally {
                      setJoiningInspected(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-md bg-white hover:bg-zinc-200 disabled:opacity-40 text-black font-semibold text-xs cursor-pointer"
                >
                  {t('join_this_league_btn')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveTab('leagues')}
                  className="px-3 py-1.5 rounded-md border border-white/15 hover:border-white/30 text-xs font-medium text-zinc-200 hover:text-white cursor-pointer"
                >
                  {t('inspecting_have_code_btn')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectedLeagueId(null)}
                className="px-3 py-1.5 rounded-md border border-white/12 hover:border-white/25 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
              >
                {myActiveLeague ? t('back_to_my_league') : t('exit_inspection_btn')}
              </button>
            </div>
          </div>
        )}

        {nextSeasonGpCount > 0 &&
          year < nextUpcomingYear &&
          (isLeagueScopedTab || activeTab === 'global') && (
            <div className="f1-panel px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-[#e10600] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-white">
                    {t('palmares_next_open_title', {
                      year: nextUpcomingYear,
                      count: nextSeasonGpCount,
                    })}
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5">{t('palmares_next_open_desc')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setYear(nextUpcomingYear);
                  if (myActiveLeague && !isInspectingExternal) {
                    setActiveTab('submit');
                  }
                }}
                className="shrink-0 px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
              >
                <span>{t('palmares_go_year', { year: nextUpcomingYear })}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

        {!effectiveSeason ? (
          <div className="py-20 text-center text-zinc-500 text-sm">{t('loading_telemetry')}</div>
        ) : (
          <>
            {activeTab === 'submit' && (
              <PredictionBuilder
                user={profile}
                league={activeLeague}
                myLeagues={myLeagues}
                season={effectiveSeason}
                sessionBets={normalizedSessionBets}
                t={t}
                lang={lang}
                translateSession={trSession}
                onRequestSignIn={() => setShowAuthModal(true)}
                onJoinLeague={() => setActiveTab('leagues')}
                onBackToMyLeague={
                  isInspectingExternal && myActiveLeague
                    ? () => setInspectedLeagueId(null)
                    : undefined
                }
                onSubmit={async ({ targetLeagueIds, ...params }) => {
                  if (!profile || !activeLeague) throw new Error(t('err_signin_league_first'));
                  const targetLeagues = myLeagues.filter((l) => targetLeagueIds.includes(l.id));
                  if (targetLeagues.length === 0) targetLeagues.push(activeLeague);

                  let succeeded = 0;
                  let anyUpdated = false;
                  const failed: Array<{ leagueName: string; reason: string }> = [];

                  for (const target of targetLeagues) {
                    try {
                      const res = await submitPrediction({
                        league: target,
                        user: profile,
                        year: effectiveSeason.year,
                        t,
                        ...params,
                      });
                      succeeded++;
                      if (res.updated) anyUpdated = true;
                    } catch (err: unknown) {
                      failed.push({
                        leagueName: target.name,
                        reason: (err as Error).message,
                      });
                    }
                  }
                  return { succeeded, updated: anyUpdated, failed };
                }}
              />
            )}

            {!activeLeague &&
              isLeagueScopedTab &&
              activeTab !== 'submit' && (
                <div className="f1-panel py-14 px-6 text-center space-y-4">
                  <Users className="w-8 h-8 text-zinc-500 mx-auto" />
                  <div className="space-y-1.5">
                    <h3 className="text-base font-bold text-white">
                      {profile ? t('no_active_league_title') : t('no_active_league_guest_title')}
                    </h3>
                    <p className="text-sm text-zinc-400 max-w-md mx-auto">
                      {profile ? t('no_active_league_desc') : t('no_active_league_guest_desc')}
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab('leagues')}
                      className="px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs cursor-pointer"
                    >
                      {t('go_to_leagues')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('global')}
                      className="px-4 py-2 rounded-md border border-white/12 hover:border-white/25 text-zinc-200 hover:text-white font-semibold text-xs cursor-pointer"
                    >
                      {t('go_to_global_btn')}
                    </button>
                  </div>
                </div>
              )}

            {activeTab === 'standings' && activeLeague && (
              <StandingsView
                user={profile}
                league={activeLeague}
                season={effectiveSeason}
                ranking={ranking}
                scored={scored}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'global' && (
              <GlobalStandingsView
                user={profile}
                year={effectiveSeason.year}
                leagueStandings={mergedGlobalStandings}
                t={t}
                onInspectLeague={(id) => openLeagueById(id, true)}
              />
            )}

            {activeTab === 'evolution' && activeLeague && (
              <EvolutionView league={activeLeague} season={effectiveSeason} scored={scored} t={t} />
            )}

            {activeTab === 'h2h' && activeLeague && (
              <HeadToHeadView
                league={activeLeague}
                year={effectiveSeason.year}
                ranking={ranking}
                scored={scored}
                allBets={visibleBetsForStats}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'awards' && activeLeague && (
              <AwardsView
                league={activeLeague}
                season={effectiveSeason}
                ranking={ranking}
                scored={scored}
                allBets={visibleBetsForStats}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'heatmap' && activeLeague && (
              <HeatmapView
                league={activeLeague}
                year={effectiveSeason.year}
                allBets={visibleBetsForStats}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'history' && activeLeague && (
              <HistoryView
                user={profile}
                league={activeLeague}
                season={effectiveSeason}
                sessionBets={normalizedSessionBets}
                t={t}
                lang={lang}
                translateSession={trSession}
              />
            )}

            {activeTab === 'palmares' && activeLeague && (
              <PalmaresView
                league={activeLeague}
                activeYear={year}
                t={t}
                onSelectYear={(yr, goTab) => {
                  setYear(yr);
                  if (goTab) setActiveTab(goTab);
                }}
              />
            )}

            {activeTab === 'leagues' && (
              <LeaguesPanel
                user={profile}
                myLeagues={myLeagues}
                allLeagues={allLeagues}
                activeLeagueId={myActiveLeague?.id ?? null}
                inspectedLeagueId={inspectedLeague?.id ?? null}
                activeYear={year}
                t={t}
                onRequestSignIn={() => setShowAuthModal(true)}
                onSelectLeague={(id) => {
                  setInspectedLeagueId(null);
                  setMyActiveLeagueId(id);
                }}
                onInspectLeague={(id) => openLeagueById(id, true)}
                onCreateLeague={async (input: {
                  name: string;
                  description: string;
                  visibility: LeagueVisibility;
                  maxPlayers: number | null;
                  parcFerme: boolean;
                  similarityRuleEnabled: boolean;
                  similarityLimit: SimilarityLimit;
                  allowGuestSpectators: boolean;
                  seasonYear: number;
                }) => {
                  if (!profile) return;
                  const created = await createLeague(profile, input, t);
                  await refreshLeagues();
                  setInspectedLeagueId(null);
                  setMyActiveLeagueId(created.id);
                }}
                onJoinByCode={async (code) => {
                  if (!profile) return { name: '', alreadyMember: false };
                  const target = await findLeagueByInviteCode(code);
                  if (!target) throw new Error(t('err_no_league_with_code', { code }));
                  if (target.memberIds.includes(profile.uid)) {
                    setInspectedLeagueId(null);
                    setMyActiveLeagueId(target.id);
                    return { name: target.name, alreadyMember: true };
                  }
                  const joined = await joinLeague(target.id, profile, t, code);
                  await refreshLeagues();
                  setInspectedLeagueId(null);
                  setMyActiveLeagueId(joined.id);
                  return { name: joined.name, alreadyMember: false };
                }}
                onJoinPublic={async (leagueId) => {
                  if (!profile) return;
                  const joined = await joinLeague(leagueId, profile, t);
                  await refreshLeagues();
                  setInspectedLeagueId(null);
                  setMyActiveLeagueId(joined.id);
                }}
                onUpdateLeague={async (leagueId, patch) => {
                  await updateLeagueSettings(leagueId, patch);
                  await refreshLeagues();
                }}
                onKickMember={async (leagueId, uid) => {
                  await removeLeagueMember(leagueId, uid);
                  await refreshLeagues();
                }}
                onLinkLegacySeat={async (leagueId, legacyUid, targetUid) => {
                  await linkLegacySeatAdmin(leagueId, legacyUid, targetUid);
                  await refreshLeagues();
                }}
                onLeaveLeague={async (leagueId) => {
                  if (!profile) return;
                  await leaveLeague(leagueId, profile.uid);
                  await refreshLeagues();
                }}
                onDeleteLeague={async (leagueId) => {
                  await deleteLeague(leagueId);
                  await refreshLeagues();
                }}
              />
            )}

            {activeTab === 'rules' && <RulesView t={t} />}

            {activeTab === 'admin' && profile?.isSuperAdmin && (
              <AdminRaceControl
                user={profile}
                league={activeLeague}
                season={effectiveSeason}
                sessionBets={sessionBets}
                t={t}
                translateSession={trSession}
                onChangeYear={(yr) => setYear(yr)}
                onSeasonUpdated={async (updated) => {
                  await saveSeasonData(updated);
                  setSeason(updated);
                }}
                onSaveOverride={async (gp, sesion, ov: ResultOverride) => {
                  const updated = await saveResultOverride(effectiveSeason, gp, sesion, ov);
                  setSeason(updated);
                }}
                onUploadTranslations={async (bundle) => {
                  await saveCustomTranslations(bundle);
                  setTranslations(mergeTranslations(DEFAULT_TRANSLATIONS, bundle));
                }}
                onImportCsv={async (csvText) => {
                  if (!activeLeague) throw new Error(t('err_select_league_first'));
                  const res = await importGoogleSheetCsv(activeLeague, effectiveSeason.year, csvText, t);
                  await refreshLeagues();
                  return res;
                }}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 px-4 text-center text-[11px] text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1">
            <span>
              🏁 {t('app_title')} · {t('season_year', { year })} · {t('data_source')}
            </span>
            <button
              type="button"
              onClick={() => setShowPrivacy(true)}
              className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              {t('privacy_link')}
            </button>
          </div>
          <div className="flex items-center gap-3 md:hidden">
            {Object.entries(translations._config.languages).map(([code, meta]) => (
              <button
                key={code}
                type="button"
                onClick={() => handleLangChange(code)}
                className={`text-xs ${lang === code ? 'text-[#e10600] font-bold' : 'text-zinc-500'}`}
              >
                {meta.label}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
