import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  ClipboardList,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Flame,
  LogIn,
  LogOut,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import { makeResultKey } from './domain/constants';
import { DEFAULT_TRANSLATIONS, mergeTranslations, translateKey, translateSession } from './domain/i18n';
import { computeRanking, scoreAllPredictions } from './domain/scoring';
import type {
  League,
  LeagueVisibility,
  ResultOverride,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  TranslationsBundle,
  UserProfile,
} from './domain/types';
import {
  createLeague,
  deleteLeague,
  findLeagueByInviteCode,
  getUserProfile,
  importGoogleSheetCsv,
  joinLeague,
  listLeaguesForUser,
  loadCustomTranslations,
  removeLeagueMember,
  saveCustomTranslations,
  saveResultOverride,
  saveSeasonData,
  saveUserProfile,
  signInWithGoogle,
  signOutUser,
  submitPrediction,
  subscribeAuth,
  subscribeLeagueBets,
  subscribeSeason,
  updateLeagueSettings,
  type AuthSession,
} from './services/dataService';
import { DEFAULT_YEAR, isFirebaseConfigured } from './services/firebase';
import { fetchSingleSessionResultFromOpenF1 } from './services/openf1';
import { AdminRaceControl } from './components/AdminRaceControl';
import {
  AwardsView,
  EvolutionView,
  HeadToHeadView,
  HeatmapView,
  HistoryView,
  RulesView,
} from './components/AnalyticsViews';
import { PilotCodeBadge } from './components/DriverBadge';
import { LeaguesPanel } from './components/LeaguesPanel';
import { OnboardingModal } from './components/OnboardingModal';
import { PredictionBuilder } from './components/PredictionBuilder';
import { StandingsView } from './components/StandingsView';

type TabId =
  | 'submit'
  | 'standings'
  | 'evolution'
  | 'h2h'
  | 'awards'
  | 'heatmap'
  | 'history'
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

  const [translations, setTranslations] = useState<TranslationsBundle>(DEFAULT_TRANSLATIONS);
  const [lang, setLang] = useState<string>(
    () => localStorage.getItem('porra_f1_lang') || DEFAULT_TRANSLATIONS._config.default
  );

  const [year, setYear] = useState<number>(DEFAULT_YEAR);
  const [season, setSeason] = useState<SeasonData | null>(null);
  const [liveResultsPatch, setLiveResultsPatch] = useState<SeasonData['results']>({});
  const [myLeagues, setMyLeagues] = useState<League[]>([]);
  const [publicLeagues, setPublicLeagues] = useState<League[]>([]);
  const [activeLeagueId, setActiveLeagueId] = useState<string | null>(
    () => localStorage.getItem('porra_f1_league') || null
  );
  const [sessionBets, setSessionBets] = useState<SessionBetsDoc[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>('standings');
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('join')?.trim().toUpperCase() || null;
  });
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const t = useCallback((key: string) => translateKey(translations, key, lang), [translations, lang]);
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
        try {
          const prof = await getUserProfile(u.uid);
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

  // Subscribe to season data in real time (instant updates when results or FIA overrides change!)
  useEffect(() => {
    setLiveResultsPatch({});
    return subscribeSeason(year, setSeason);
  }, [year]);

  // Instant OpenF1 browser auto-fetch for any newly ended session not yet persisted in Firestore
  useEffect(() => {
    if (!season) return;
    const now = Date.now();
    const missingEnded = season.sessions.filter((s) => {
      if (!s.sessionKey) return false;
      const endMs = Date.parse(s.dateEndUtc);
      if (Number.isNaN(endMs) || endMs > now) return false;
      const key = makeResultKey(s.gp, s.sesion);
      return !season.results[key] && !liveResultsPatch[key];
    });
    if (missingEnded.length === 0) return;

    let cancelled = false;
    // Fetch up to 3 most recently ended missing sessions right away from OpenF1 (CORS-enabled!)
    const targets = missingEnded.slice(-3);
    Promise.all(
      targets.map(async (s) => {
        const key = makeResultKey(s.gp, s.sesion);
        const res = await fetchSingleSessionResultFromOpenF1(s, season.overrides[key]);
        return res ? ([key, res] as const) : null;
      })
    ).then((fetched) => {
      if (cancelled) return;
      const entries = fetched.filter((x): x is readonly [string, NonNullable<typeof x>[1]] => x !== null);
      if (entries.length === 0) return;

      const patch = Object.fromEntries(entries);
      setLiveResultsPatch((prev) => ({ ...prev, ...patch }));

      // If current user is Super-Admin, persist automatically to Firestore for everyone!
      if (profile?.isSuperAdmin) {
        saveSeasonData({
          ...season,
          results: { ...season.results, ...patch },
        }).catch(() => {});
      }
    });

    return () => {
      cancelled = true;
    };
  }, [season, profile?.isSuperAdmin]);

  // Effective season merging Firestore results + instant live browser OpenF1 patch
  const effectiveSeason = useMemo<SeasonData | null>(() => {
    if (!season) return null;
    if (Object.keys(liveResultsPatch).length === 0) return season;
    return {
      ...season,
      results: { ...liveResultsPatch, ...season.results },
    };
  }, [season, liveResultsPatch]);

  // Refresh leagues
  const refreshLeagues = useCallback(async () => {
    const { myLeagues: mine, publicLeagues: pub } = await listLeaguesForUser(profile?.uid ?? null);
    setMyLeagues(mine);
    setPublicLeagues(pub);

    const all = [...mine, ...pub];
    if (all.length > 0) {
      setActiveLeagueId((prev) => {
        if (prev && all.some((l) => l.id === prev)) return prev;
        return mine[0]?.id ?? pub[0]?.id ?? null;
      });
    }
  }, [profile?.uid]);

  useEffect(() => {
    if (authLoaded) {
      refreshLeagues();
    }
  }, [authLoaded, refreshLeagues]);

  // Handle ?join=CODE invite link automatically once user has a profile
  useEffect(() => {
    if (!pendingJoinCode || !profile) return;
    const code = pendingJoinCode;
    setPendingJoinCode(null);
    window.history.replaceState({}, '', window.location.pathname);

    findLeagueByInviteCode(code)
      .then(async (league) => {
        if (!league) {
          setBannerMsg(`Código de invitación "${code}" no encontrado.`);
          return;
        }
        const joined = await joinLeague(league.id, profile);
        await refreshLeagues();
        setActiveLeagueId(joined.id);
        setActiveTab('submit');
        setBannerMsg(`🏁 ¡Te has unido a "${joined.name}"!`);
      })
      .catch((err: unknown) => setBannerMsg((err as Error).message));
  }, [pendingJoinCode, profile, refreshLeagues]);

  // Active league object
  const activeLeague = useMemo(() => {
    return (
      myLeagues.find((l) => l.id === activeLeagueId) ??
      publicLeagues.find((l) => l.id === activeLeagueId) ??
      myLeagues[0] ??
      publicLeagues[0] ??
      null
    );
  }, [myLeagues, publicLeagues, activeLeagueId]);

  // Keep activeLeagueId in localStorage
  useEffect(() => {
    if (activeLeague?.id) {
      localStorage.setItem('porra_f1_league', activeLeague.id);
    }
  }, [activeLeague?.id]);

  // Subscribe to session bets for active league
  useEffect(() => {
    if (!activeLeague) {
      setSessionBets([]);
      return;
    }
    return subscribeLeagueBets(activeLeague.id, year, setSessionBets);
  }, [activeLeague?.id, year]);

  // Flatten all bets + compute scores & ranking (all memoized!)
  const allBets = useMemo(
    () => sessionBets.flatMap((doc) => Object.values(doc.entries ?? {})),
    [sessionBets]
  );

  // Respect Parc Fermé for Heatmap/Analytics of open sessions
  const visibleBetsForStats = useMemo(() => {
    if (!activeLeague?.parcFerme || !season) return allBets;
    const now = Date.now();
    return allBets.filter((b) => {
      if (profile && b.uid === profile.uid) return true;
      const calSes = season.sessions.find((s) => s.gp === b.gp && s.sesion === b.sesion);
      if (!calSes) return true;
      return now >= Date.parse(calSes.lockAtUtc || calSes.dateStartUtc);
    });
  }, [allBets, activeLeague?.parcFerme, season, profile]);

  const scored = useMemo(() => {
    if (!effectiveSeason) return [];
    return scoreAllPredictions(allBets, effectiveSeason.results);
  }, [allBets, effectiveSeason]);

  const ranking = useMemo(() => {
    if (!effectiveSeason) return [];
    return computeRanking(scored, activeLeague?.members, effectiveSeason.calendar);
  }, [scored, activeLeague?.members, effectiveSeason]);

  const handleLangChange = (code: string) => {
    setLang(code);
    localStorage.setItem('porra_f1_lang', code);
  };

  const handleGoogleLogin = async (demoNewUser = false) => {
    try {
      await signInWithGoogle(demoNewUser);
    } catch (err: unknown) {
      setBannerMsg((err as Error).message || 'Error al iniciar sesión con Google.');
    }
  };

  const handleSaveProfile = async (data: {
    pilotCode: string;
    accentColor: string;
    displayName: string;
  }) => {
    if (!authUser) return;
    const saved = await saveUserProfile({
      uid: authUser.uid,
      email: authUser.email,
      displayName: data.displayName,
      photoURL: authUser.photoURL,
      pilotCode: data.pilotCode,
      accentColor: data.accentColor,
      createdAt: profile?.createdAt,
      isSuperAdmin: profile?.isSuperAdmin,
    });
    setProfile(saved);
    setEditingProfile(false);
    await refreshLeagues();
  };

  // --- INITIAL LOADING SPLASH (prevents 0.1s flash before Firebase Auth resolves) ---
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
            Conectando con el paddock...
          </p>
        </div>
      </div>
    );
  }

  // --- LANDING / LOGIN GATE (if not signed in and not in guest mode) ---
  if (authLoaded && !authUser && !guestMode) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="f1-card rounded-3xl max-w-lg w-full overflow-hidden border border-white/10">
          <div className="f1-stripes p-8 text-center border-b-2 border-[#e10600]">
            <div className="flex items-center justify-center gap-3 mb-3">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg"
                alt="F1"
                className="h-8"
              />
              <span className="font-mono-f1 text-xs font-extrabold tracking-[0.25em] text-[#e10600] uppercase">
                Season {year}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {t('app_title')}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2">
              Porra de Fórmula 1 · Ligas públicas y privadas · Parque Cerrado · Telemetría en vivo
            </p>
          </div>

          <div className="p-7 space-y-4">
            {!isFirebaseConfigured && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-100">
                <strong className="text-amber-300">Modo Demo Interactivo activo:</strong> aún no
                has añadido tu <code className="font-mono-f1">.env</code> de Firebase. Puedes probar
                toda la plataforma ahora mismo y luego conectarla a tu proyecto Firebase Spark en 3
                minutos.
              </div>
            )}

            {pendingJoinCode && (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-100 text-center">
                🏁 Tienes una invitación a la liga{' '}
                <strong className="font-mono-f1 text-white">{pendingJoinCode}</strong>. Inicia
                sesión con Google para unirte.
              </div>
            )}

            {bannerMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/45 text-xs text-red-100">
                {bannerMsg}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleGoogleLogin(false)}
              className="w-full py-3.5 px-5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2.5 shadow-[0_12px_30px_-10px_rgba(225,6,0,0.8)] transition-all cursor-pointer"
            >
              <LogIn className="w-5 h-5" />
              <span>{t('login_google')}</span>
            </button>

            {!isFirebaseConfigured && (
              <button
                type="button"
                onClick={() => handleGoogleLogin(true)}
                className="w-full py-3 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-zinc-100 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <UserPlus className="w-4 h-4 text-[#e10600]" />
                <span>Simular registro nuevo (elegir código 3 letras)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGuestMode(true)}
              className="w-full py-3 px-5 rounded-xl bg-black/50 hover:bg-white/5 border border-white/15 text-zinc-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>{t('enter_guest')}</span>
            </button>

            {/* Language switcher */}
            <div className="pt-3 flex items-center justify-center gap-2">
              {Object.entries(translations._config.languages).map(([code, meta]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLangChange(code)}
                  className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                    lang === code
                      ? 'border-[#e10600] opacity-100 scale-105'
                      : 'border-transparent opacity-50 hover:opacity-80'
                  }`}
                  title={meta.label}
                >
                  <img src={meta.flag} alt={meta.label} className="h-5 w-7 object-cover rounded-sm" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'submit', label: t('tab_submit'), icon: <Flag className="w-4 h-4" /> },
    { id: 'standings', label: t('tab_standings'), icon: <Trophy className="w-4 h-4" /> },
    { id: 'evolution', label: t('tab_evolution'), icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'h2h', label: t('tab_h2h'), icon: <Swords className="w-4 h-4" /> },
    { id: 'awards', label: t('tab_awards'), icon: <Award className="w-4 h-4" /> },
    { id: 'heatmap', label: t('tab_heatmap'), icon: <Flame className="w-4 h-4" /> },
    { id: 'history', label: t('tab_history'), icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'leagues', label: t('tab_leagues'), icon: <Users className="w-4 h-4" /> },
    { id: 'rules', label: t('tab_rules'), icon: <BookOpen className="w-4 h-4" /> },
    ...(profile?.isSuperAdmin
      ? [{ id: 'admin' as TabId, label: t('tab_admin'), icon: <Shield className="w-4 h-4" /> }]
      : []),
  ];

  const allAccessibleLeagues = [
    ...myLeagues,
    ...publicLeagues.filter((p) => !myLeagues.some((m) => m.id === p.id)),
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* First-time Google Onboarding OR Edit Profile Modal (3-letter uppercase cosmetic code!) */}
      {authUser && profileChecked && (!profile || editingProfile) && (
        <OnboardingModal
          email={authUser.email}
          displayName={profile?.displayName ?? authUser.displayName}
          photoURL={authUser.photoURL}
          initialCode={profile?.pilotCode}
          initialColor={profile?.accentColor}
          isEdit={Boolean(profile)}
          onCancel={profile ? () => setEditingProfile(false) : undefined}
          onSave={handleSaveProfile}
        />
      )}

      {/* Demo mode slim ribbon */}
      {!isFirebaseConfigured && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-1.5 text-center text-[11px] text-amber-200 flex items-center justify-center gap-2 flex-wrap">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>
            <strong>Modo Demo Local</strong> · Todo funciona en tu navegador. Añade tu{' '}
            <code className="font-mono-f1">.env</code> de Firebase Spark para activar producción.
          </span>
        </div>
      )}

      {/* Top Broadcast Header */}
      <header className="sticky top-0 z-30 bg-[#0a0a0d]/90 backdrop-blur-lg border-b-2 border-[#e10600]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <img
              src="https://upload.wikimedia.org/wikipedia/commons/3/33/F1.svg"
              alt="F1"
              className="h-6 sm:h-7"
            />
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wide text-white leading-none">
                {t('app_title')}
              </h1>
              <div className="flex items-center gap-2 mt-1">
                {allAccessibleLeagues.length > 0 && (
                  <select
                    value={activeLeague?.id ?? ''}
                    onChange={(e) => setActiveLeagueId(e.target.value)}
                    className="bg-zinc-900 border border-white/15 rounded-md px-2 py-0.5 text-[11px] font-bold text-zinc-200 outline-none cursor-pointer max-w-[200px]"
                  >
                    {allAccessibleLeagues.map((l) => (
                      <option key={l.id} value={l.id} className="bg-zinc-950">
                        {l.visibility === 'public' ? '🌍' : '🔒'} {l.name}
                      </option>
                    ))}
                  </select>
                )}
                {activeLeague && (
                  <span
                    className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      activeLeague.parcFerme
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'bg-sky-500/15 text-sky-300'
                    }`}
                  >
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
          </div>

          {/* Right controls: Languages + User Superlicencia / Login */}
          <div className="flex items-center gap-2.5">
            {/* Flags */}
            <div className="hidden md:flex items-center gap-1 bg-black/50 p-1 rounded-lg border border-white/10">
              {Object.entries(translations._config.languages).map(([code, meta]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleLangChange(code)}
                  className={`p-1 rounded transition-all cursor-pointer ${
                    lang === code ? 'ring-1 ring-[#e10600] opacity-100' : 'opacity-45 hover:opacity-80'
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
                  title="Editar código cosmético de 3 letras"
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
                    setGuestMode(false);
                  }}
                  className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 transition-colors cursor-pointer"
                  title={t('logout')}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => handleGoogleLogin(false)}
                className="px-3.5 py-2 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Google</span>
              </button>
            )}
          </div>
        </div>

        {/* Navigation Strip */}
        <nav className="border-t border-white/5 bg-black/45">
          <div className="max-w-7xl mx-auto px-3 flex items-center gap-1 overflow-x-auto py-1.5">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#e10600] text-white shadow-[0_0_16px_-4px_#e10600]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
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
          <div className="p-3.5 rounded-xl bg-[#e10600]/15 border border-[#e10600]/40 text-sm text-white flex items-center justify-between gap-2">
            <span>{bannerMsg}</span>
            <button
              type="button"
              onClick={() => setBannerMsg(null)}
              className="text-xs font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        )}

        {!effectiveSeason ? (
          <div className="py-20 text-center text-zinc-500 text-sm">Cargando telemetría F1...</div>
        ) : (
          <>
            {activeTab === 'submit' && (
              <PredictionBuilder
                user={profile}
                league={activeLeague}
                season={effectiveSeason}
                sessionBets={sessionBets}
                t={t}
                translateSession={trSession}
                onRequestSignIn={() => handleGoogleLogin(false)}
                onJoinLeague={() => setActiveTab('leagues')}
                onSubmit={async (params) => {
                  if (!profile || !activeLeague) throw new Error('Inicia sesión y elige una liga.');
                  return await submitPrediction({
                    league: activeLeague,
                    user: profile,
                    year: effectiveSeason.year,
                    ...params,
                  });
                }}
              />
            )}

            {activeTab === 'standings' && (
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

            {activeTab === 'evolution' && (
              <EvolutionView league={activeLeague} season={effectiveSeason} scored={scored} t={t} />
            )}

            {activeTab === 'h2h' && (
              <HeadToHeadView
                league={activeLeague}
                ranking={ranking}
                scored={scored}
                allBets={visibleBetsForStats}
                translateSession={trSession}
              />
            )}

            {activeTab === 'awards' && (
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

            {activeTab === 'heatmap' && (
              <HeatmapView
                league={activeLeague}
                allBets={visibleBetsForStats}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'history' && (
              <HistoryView
                user={profile}
                league={activeLeague}
                season={effectiveSeason}
                sessionBets={sessionBets}
                t={t}
                translateSession={trSession}
              />
            )}

            {activeTab === 'leagues' && (
              <LeaguesPanel
                user={profile}
                myLeagues={myLeagues}
                publicLeagues={publicLeagues}
                activeLeagueId={activeLeague?.id ?? null}
                activeYear={year}
                onRequestSignIn={() => handleGoogleLogin(false)}
                onSelectLeague={(id) => {
                  setActiveLeagueId(id);
                }}
                onCreateLeague={async (input: {
                  name: string;
                  description: string;
                  visibility: LeagueVisibility;
                  maxPlayers: number | null;
                  parcFerme: boolean;
                  similarityRuleEnabled: boolean;
                  allowGuestSpectators: boolean;
                  seasonYear: number;
                }) => {
                  if (!profile) return;
                  const created = await createLeague(profile, input);
                  await refreshLeagues();
                  setActiveLeagueId(created.id);
                }}
                onJoinByCode={async (code) => {
                  if (!profile) return;
                  const target = await findLeagueByInviteCode(code);
                  if (!target) throw new Error(`No existe ninguna liga con el código "${code}".`);
                  const joined = await joinLeague(target.id, profile);
                  await refreshLeagues();
                  setActiveLeagueId(joined.id);
                }}
                onJoinPublic={async (leagueId) => {
                  if (!profile) return;
                  const joined = await joinLeague(leagueId, profile);
                  await refreshLeagues();
                  setActiveLeagueId(joined.id);
                }}
                onUpdateLeague={async (leagueId, patch) => {
                  await updateLeagueSettings(leagueId, patch);
                  await refreshLeagues();
                }}
                onKickMember={async (leagueId, uid) => {
                  await removeLeagueMember(leagueId, uid);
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
                  if (!activeLeague) throw new Error('Selecciona una liga primero.');
                  const res = await importGoogleSheetCsv(activeLeague, effectiveSeason.year, csvText);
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
          <span>
            🏁 {t('app_title')} · Temporada {year} · {t('data_source')}
          </span>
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
