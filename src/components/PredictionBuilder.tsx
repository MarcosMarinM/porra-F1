import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  Lock,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  getEffectiveSimilarityLimit,
  getGpFlag,
  makeSessionDocId,
  SESSION_VALUES,
} from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
import { evaluateSimilarity, hasDuplicateTop5 } from '../domain/scoring';
import type {
  CalendarSession,
  DriverInfo,
  League,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  UserProfile,
} from '../domain/types';
import { CountdownGantry } from './CountdownGantry';
import { DriverBadge } from './DriverBadge';

interface PredictionBuilderProps {
  user: UserProfile | null;
  league: League | null;
  myLeagues: League[];
  season: SeasonData;
  sessionBets: SessionBetsDoc[];
  t: TranslateFn;
  lang: string;
  translateSession: (s: SessionType) => string;
  onSubmit: (params: {
    targetLeagueIds: string[];
    gp: string;
    sesion: SessionType;
    lockAtUtc: string;
    picks: [string, string, string, string, string];
    vueltaRapida?: string | null;
    mazepin?: string | null;
  }) => Promise<{
    succeeded: number;
    updated: boolean;
    failed: Array<{ leagueName: string; reason: string }>;
  }>;
  onRequestSignIn: () => void;
  onJoinLeague: () => void;
  onBackToMyLeague?: () => void;
}

export const PredictionBuilder: React.FC<PredictionBuilderProps> = ({
  user,
  league,
  myLeagues,
  season,
  sessionBets,
  t,
  lang,
  translateSession,
  onSubmit,
  onRequestSignIn,
  onJoinLeague,
  onBackToMyLeague,
}) => {
  const now = Date.now();

  const nextUpcomingSession = useMemo(() => {
    return (
      season.sessions.find((s) => Date.parse(s.lockAtUtc || s.dateStartUtc) > now) ??
      season.sessions[season.sessions.length - 1] ??
      null
    );
  }, [season.sessions, now]);

  const [selectedGp, setSelectedGp] = useState<string>(
    nextUpcomingSession?.gp ?? season.calendar[0] ?? ''
  );
  const [selectedSession, setSelectedSession] = useState<SessionType>(
    nextUpcomingSession?.sesion ?? 'Clasificación'
  );

  // Reset GP/session cleanly whenever the user switches season
  useEffect(() => {
    const nextSes =
      season.sessions.find((s) => Date.parse(s.lockAtUtc || s.dateStartUtc) > Date.now()) ??
      season.sessions[season.sessions.length - 1] ??
      null;
    setSelectedGp(nextSes?.gp ?? season.calendar[0] ?? '');
    setSelectedSession(nextSes?.sesion ?? 'Clasificación');
  }, [season.year]);

  const [picks, setPicks] = useState<[string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    '',
  ]);
  const [vr, setVr] = useState<string>('');
  const [maz, setMaz] = useState<string>('');
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const gpSessions = useMemo<CalendarSession[]>(() => {
    const list = season.sessions.filter((s) => s.gp === selectedGp);
    if (list.length > 0) return list;
    return SESSION_VALUES.map((sesion) => ({
      id: makeSessionDocId(season.year, selectedGp, sesion),
      year: season.year,
      gp: selectedGp,
      gpSlug: selectedGp,
      sesion,
      dateStartUtc: new Date(Date.now() + 86400000).toISOString(),
      dateEndUtc: new Date(Date.now() + 90000000).toISOString(),
      lockAtUtc: new Date(Date.now() + 86400000).toISOString(),
    }));
  }, [season.sessions, season.year, selectedGp]);

  useEffect(() => {
    if (gpSessions.length > 0 && !gpSessions.some((s) => s.sesion === selectedSession)) {
      setSelectedSession(gpSessions[0].sesion);
    }
  }, [gpSessions, selectedSession]);

  const activeCalSession = useMemo(
    () => gpSessions.find((s) => s.sesion === selectedSession) ?? gpSessions[0] ?? null,
    [gpSessions, selectedSession]
  );

  const isLocked = useMemo(() => {
    if (!activeCalSession) return false;
    return Date.now() >= Date.parse(activeCalSession.lockAtUtc || activeCalSession.dateStartUtc);
  }, [activeCalSession]);

  const currentSessionId = makeSessionDocId(season.year, selectedGp, selectedSession);
  const currentBetDoc = useMemo(
    () => sessionBets.find((d) => d.sessionId === currentSessionId) ?? null,
    [sessionBets, currentSessionId]
  );

  const mySavedEntry = user && currentBetDoc ? currentBetDoc.entries[user.uid] ?? null : null;

  useEffect(() => {
    if (mySavedEntry) {
      setPicks([
        mySavedEntry.p1,
        mySavedEntry.p2,
        mySavedEntry.p3,
        mySavedEntry.p4,
        mySavedEntry.p5,
      ]);
      setVr(mySavedEntry.vueltaRapida ?? '');
      setMaz(mySavedEntry.mazepin ?? '');
    } else {
      setPicks(['', '', '', '', '']);
      setVr('');
      setMaz('');
      setActiveSlot(0);
    }
    setToast(null);
  }, [currentSessionId, mySavedEntry?.submittedAt]);

  const driversMap = useMemo(
    () => Object.fromEntries(season.drivers.map((d) => [d.acronym, d])),
    [season.drivers]
  );

  const isRace = selectedSession === 'Carrera';
  const isMember = Boolean(user && league && league.memberIds.includes(user.uid));
  const memberLeagues = useMemo(
    () => (user ? myLeagues.filter((l) => l.memberIds.includes(user.uid)) : []),
    [myLeagues, user]
  );
  const [targetLeagueIds, setTargetLeagueIds] = useState<string[]>(() =>
    league ? [league.id] : []
  );

  // Keep selected targets synchronized when active league or membership changes
  useEffect(() => {
    const validIds = new Set(memberLeagues.map((l) => l.id));
    setTargetLeagueIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (league && validIds.has(league.id)) {
        return kept.length > 0 && kept.includes(league.id) ? kept : [league.id];
      }
      return kept;
    });
  }, [league?.id, memberLeagues]);

  const toggleTargetLeague = (id: string) => {
    setTargetLeagueIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const effectiveSimLimit = league ? getEffectiveSimilarityLimit(league) : 0;

  const similarityStatus = useMemo(() => {
    if (!league || effectiveSimLimit === 0 || !user || !currentBetDoc) {
      return null;
    }
    const others = Object.values(currentBetDoc.entries).filter((e) => e.uid !== user.uid);
    if (others.length === 0) return null;
    return evaluateSimilarity(
      {
        uid: user.uid,
        sesion: selectedSession,
        p1: picks[0],
        p2: picks[1],
        p3: picks[2],
        p4: picks[3],
        p5: picks[4],
        vueltaRapida: isRace ? vr : null,
        mazepin: isRace ? maz : null,
      },
      others,
      league.members,
      effectiveSimLimit
    );
  }, [league, effectiveSimLimit, user, currentBetDoc, selectedSession, picks, isRace, vr, maz]);

  const handleDriverTap = (acronym: string) => {
    if (isLocked || !isMember) return;
    setToast(null);

    if (activeSlot === 5 && isRace) {
      setVr(acronym);
      setActiveSlot(6);
      return;
    }
    if (activeSlot === 6 && isRace) {
      setMaz(acronym);
      return;
    }

    const existingIdx = picks.indexOf(acronym);
    if (existingIdx !== -1) {
      if (existingIdx === activeSlot) {
        const next = [...picks] as [string, string, string, string, string];
        next[existingIdx] = '';
        setPicks(next);
      } else {
        setActiveSlot(existingIdx);
      }
      return;
    }

    const next = [...picks] as [string, string, string, string, string];
    const targetIdx = activeSlot >= 0 && activeSlot < 5 ? activeSlot : next.findIndex((p) => !p);
    if (targetIdx === -1) return;
    next[targetIdx] = acronym;
    setPicks(next);

    const nextEmpty = next.findIndex((p) => !p);
    if (nextEmpty !== -1) {
      setActiveSlot(nextEmpty);
    } else if (isRace && !vr) {
      setActiveSlot(5);
    } else if (isRace && !maz) {
      setActiveSlot(6);
    }
  };

  const moveSlot = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target > 4) return;
    const next = [...picks] as [string, string, string, string, string];
    [next[idx], next[target]] = [next[target], next[idx]];
    setPicks(next);
  };

  const clearSlot = (idx: number) => {
    const next = [...picks] as [string, string, string, string, string];
    next[idx] = '';
    setPicks(next);
    setActiveSlot(idx);
  };

  const allTop5Filled = picks.every((p) => p.trim().length > 0);
  const effectiveTargets = useMemo(() => {
    if (memberLeagues.length > 1) return targetLeagueIds;
    return league ? [league.id] : [];
  }, [memberLeagues.length, targetLeagueIds, league]);

  const blockedOnlyActive =
    Boolean(similarityStatus?.blocked) &&
    effectiveTargets.length === 1 &&
    effectiveTargets[0] === league?.id;

  const canSubmit =
    isMember &&
    !isLocked &&
    allTop5Filled &&
    !hasDuplicateTop5(picks) &&
    effectiveTargets.length > 0 &&
    !blockedOnlyActive &&
    !submitting;

  const handleSubmit = async () => {
    if (!activeCalSession || !canSubmit) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await onSubmit({
        targetLeagueIds: effectiveTargets,
        gp: selectedGp,
        sesion: selectedSession,
        lockAtUtc: activeCalSession.lockAtUtc || activeCalSession.dateStartUtc,
        picks,
        vueltaRapida: isRace ? vr || null : null,
        mazepin: isRace ? maz || null : null,
      });
      if (res.failed.length > 0) {
        const errDetails = res.failed.map((f) => `${f.leagueName}: ${f.reason}`).join(' · ');
        if (res.succeeded === 0) {
          setToast({ type: 'err', text: errDetails });
        } else {
          setToast({
            type: 'err',
            text: t('notify_multi_partial', {
              ok: res.succeeded,
              total: effectiveTargets.length,
              errors: errDetails,
            }),
          });
        }
      } else if (effectiveTargets.length > 1) {
        setToast({
          type: 'ok',
          text: t('notify_multi_all_ok', { count: res.succeeded }),
        });
      } else {
        setToast({
          type: 'ok',
          text: res.updated ? t('notify_updated') : t('notify_submitted'),
        });
      }
    } catch (err: unknown) {
      setToast({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="f1-panel py-14 px-6 text-center space-y-4">
        <Eye className="w-8 h-8 text-zinc-500 mx-auto" />
        <p className="text-sm text-zinc-400 max-w-md mx-auto">{t('guest_notice')}</p>
        <button
          type="button"
          onClick={onRequestSignIn}
          className="px-5 py-2.5 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs uppercase tracking-wider cursor-pointer"
        >
          {t('login_google')}
        </button>
      </div>
    );
  }

  if (!league || !isMember) {
    return (
      <div className="f1-panel py-14 px-6 text-center space-y-4">
        <h3 className="text-base font-bold text-white">
          {league ? t('not_member_title', { name: league.name }) : t('select_or_create_league')}
        </h3>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          {league && onBackToMyLeague ? t('inspecting_submit_hint') : t('join_or_create_hint')}
        </p>
        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          {onBackToMyLeague && (
            <button
              type="button"
              onClick={onBackToMyLeague}
              className="px-5 py-2.5 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white font-semibold text-xs uppercase tracking-wider cursor-pointer"
            >
              {t('back_to_my_league')}
            </button>
          )}
          <button
            type="button"
            onClick={onJoinLeague}
            className={`px-5 py-2.5 rounded-md font-semibold text-xs uppercase tracking-wider cursor-pointer ${
              onBackToMyLeague
                ? 'border border-white/12 hover:border-white/25 text-zinc-200 hover:text-white'
                : 'bg-[#e10600] hover:bg-[#c90500] text-white'
            }`}
          >
            {t('go_to_leagues')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Clean GP & Session selector bar */}
      <div className="f1-panel p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{getGpFlag(selectedGp)}</span>
            <select
              value={selectedGp}
              onChange={(e) => setSelectedGp(e.target.value)}
              className="bg-[#0b0b0e] border border-white/12 focus:border-white/35 rounded-md px-3 py-1.5 text-base font-bold text-white outline-none cursor-pointer"
            >
              {season.calendar.map((gp) => (
                <option key={gp} value={gp} className="bg-[#121217]">
                  {getGpFlag(gp)} {gp}
                </option>
              ))}
            </select>
          </div>

          <div className="f1-segmented flex-wrap">
            {gpSessions.map((s) => {
              const sId = makeSessionDocId(season.year, s.gp, s.sesion);
              const betDoc = sessionBets.find((d) => d.sessionId === sId);
              const submitted = Boolean(betDoc?.entries?.[user.uid]);
              const locked = Date.now() >= Date.parse(s.lockAtUtc || s.dateStartUtc);
              const active = s.sesion === selectedSession;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSession(s.sesion)}
                  className={`px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                    active ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {submitted ? (
                    <Check className={`w-3.5 h-3.5 ${active ? 'text-emerald-700' : 'text-emerald-400'}`} />
                  ) : locked ? (
                    <Lock className="w-3 h-3 opacity-60" />
                  ) : null}
                  <span>{translateSession(s.sesion)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {activeCalSession && (
          <CountdownGantry
            lockAtUtc={activeCalSession.lockAtUtc || activeCalSession.dateStartUtc}
            label={t('lock_at_official_start', { session: translateSession(selectedSession) })}
            t={t}
            lang={lang}
          />
        )}
      </div>

      {/* Main Split: Top-5 Timing Tower (left) + Driver Grid (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Selected Picks */}
        <div className="lg:col-span-5 f1-panel overflow-hidden">
          <div className="px-5 py-3.5 f1-panel-header flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('your_prediction_top5', { top5: t('top5_label') })}
            </h3>
            {!isLocked && (picks.some(Boolean) || vr || maz) && (
              <button
                type="button"
                onClick={() => {
                  setPicks(['', '', '', '', '']);
                  setVr('');
                  setMaz('');
                  setActiveSlot(0);
                }}
                className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t('clear_btn')}</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-white/[0.06]">
            {picks.map((acronym, idx) => {
              const drv = acronym ? driversMap[acronym] : null;
              const focused = activeSlot === idx && !isLocked;
              return (
                <div
                  key={idx}
                  onClick={() => !isLocked && setActiveSlot(idx)}
                  className={`px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                    isLocked ? 'cursor-default' : 'cursor-pointer'
                  } ${focused ? 'bg-white/[0.06]' : 'hover:bg-white/[0.02]'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 font-mono-f1 text-xs font-bold ${
                        focused ? 'text-[#e10600]' : 'text-zinc-400'
                      }`}
                    >
                      P{idx + 1}
                    </span>
                    {drv ? (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DriverBadge acronym={drv.acronym} driversMap={driversMap} />
                        <span className="text-sm text-zinc-200 truncate">{drv.fullName}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        {focused
                          ? t('select_driver_grid_hint')
                          : t('empty_slot', { pos: t(`pos_${idx + 1}`) })}
                      </span>
                    )}
                  </div>

                  {!isLocked && acronym && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlot(idx, -1);
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 4}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveSlot(idx, 1);
                        }}
                        className="p-1 rounded text-zinc-400 hover:text-white disabled:opacity-20 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearSlot(idx);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Extras for Race — left-aligned identically to P1..P5 */}
            {isRace && (
              <>
                <div
                  onClick={() => !isLocked && setActiveSlot(5)}
                  className={`px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                    isLocked ? 'cursor-default' : 'cursor-pointer'
                  } ${activeSlot === 5 && !isLocked ? 'bg-white/[0.06]' : 'hover:bg-white/[0.02]'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 font-mono-f1 text-xs font-bold text-fuchsia-400">
                      VR
                    </span>
                    {vr ? (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DriverBadge acronym={vr} driversMap={driversMap} variant="vr" />
                        <span className="text-sm text-zinc-200 truncate">
                          {driversMap[vr]?.fullName ?? vr}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        {activeSlot === 5 && !isLocked
                          ? t('select_driver_grid_hint')
                          : t('fast_lap_pts')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-f1 text-[11px] text-fuchsia-300/80">+1</span>
                    {!isLocked && vr && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVr('');
                          setActiveSlot(5);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div
                  onClick={() => !isLocked && setActiveSlot(6)}
                  className={`px-4 py-3 flex items-center justify-between gap-2 transition-colors ${
                    isLocked ? 'cursor-default' : 'cursor-pointer'
                  } ${activeSlot === 6 && !isLocked ? 'bg-white/[0.06]' : 'hover:bg-white/[0.02]'}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 font-mono-f1 text-xs font-bold text-amber-400">
                      MAZ
                    </span>
                    {maz ? (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DriverBadge acronym={maz} driversMap={driversMap} variant="maz" />
                        <span className="text-sm text-zinc-200 truncate">
                          {driversMap[maz]?.fullName ?? maz}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        {activeSlot === 6 && !isLocked
                          ? t('select_driver_grid_hint')
                          : t('mazepin_pts')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-f1 text-[11px] text-amber-300/80">+3</span>
                    {!isLocked && maz && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMaz('');
                          setActiveSlot(6);
                        }}
                        className="p-1 rounded text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="p-4 border-t border-white/[0.07] space-y-3 bg-[#0e0e13]">
            {similarityStatus?.worst && !isLocked && (
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">
                    {t('max_similarity')}{' '}
                    {!league.parcFerme && (
                      <span className="font-mono-f1 text-zinc-300">
                        ({similarityStatus.worst.againstCode})
                      </span>
                    )}
                  </span>
                  <span
                    className={`font-mono-f1 font-bold ${
                      similarityStatus.blocked ? 'text-red-400' : 'text-zinc-300'
                    }`}
                  >
                    {similarityStatus.worst.matches}/{similarityStatus.worst.totalSlots} (
                    {t('max_abbr')} {similarityStatus.worst.maxAllowed})
                  </span>
                </div>
                <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      similarityStatus.blocked
                        ? 'bg-red-500'
                        : similarityStatus.worst.matches === similarityStatus.worst.maxAllowed
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, similarityStatus.worst.percent)}%` }}
                  />
                </div>
                {similarityStatus.blocked && (
                  <p className="text-[11px] text-red-400">
                    {effectiveSimLimit === 100
                      ? t('similarity_exceeded_clone_hint')
                      : t('similarity_exceeded_hint', { limit: effectiveSimLimit })}
                  </p>
                )}
              </div>
            )}

            {toast && (
              <div
                className={`px-3 py-2 rounded-md text-xs border ${
                  toast.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
                    : 'bg-red-500/10 border-red-500/25 text-red-200'
                }`}
              >
                {toast.text}
              </div>
            )}

            {/* Multi-league target selector (only visible when player belongs to 2+ leagues) */}
            {!isLocked && memberLeagues.length > 1 && (
              <div className="space-y-2 pb-2 border-b border-white/[0.06]">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-zinc-400 font-semibold">
                    {t('multi_league_target_label', {
                      selected: targetLeagueIds.length,
                      total: memberLeagues.length,
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setTargetLeagueIds(memberLeagues.map((l) => l.id))}
                      className="text-zinc-300 hover:text-white font-semibold cursor-pointer"
                    >
                      {t('multi_league_all_btn')}
                    </button>
                    <span className="text-zinc-700">·</span>
                    <button
                      type="button"
                      onClick={() => league && setTargetLeagueIds([league.id])}
                      className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
                    >
                      {t('multi_league_only_active_btn')}
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {memberLeagues.map((l) => {
                    const checked = targetLeagueIds.includes(l.id);
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => toggleTargetLeague(l.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-white/[0.08] border-white/25 text-white'
                            : 'bg-transparent border-white/[0.08] text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3 text-[#e10600]" />}
                        <span className="truncate max-w-[160px]">{l.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {isLocked ? (
              <div className="py-2 text-center text-xs text-zinc-400 flex items-center justify-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {mySavedEntry ? t('session_closed_saved') : t('session_locked')}
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="w-full py-2.5 rounded-md bg-[#e10600] hover:bg-[#c90500] disabled:opacity-35 text-white font-semibold uppercase tracking-wider text-xs transition-colors cursor-pointer"
              >
                {submitting
                  ? t('submitting_btn')
                  : effectiveTargets.length > 1
                    ? t('submit_btn_multi', { count: effectiveTargets.length })
                    : mySavedEntry
                      ? t('update_btn')
                      : t('submit_btn')}
              </button>
            )}
          </div>
        </div>

        {/* Right: Clean Flat Driver Grid */}
        <div className="lg:col-span-7 f1-panel overflow-hidden">
          <div className="px-5 py-3.5 f1-panel-header flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('grid_year', { year: season.year })}
            </h3>
            <span className="text-xs text-zinc-400">
              {isLocked
                ? t('session_closed_short')
                : activeSlot === 5
                  ? t('picking_vr')
                  : activeSlot === 6
                    ? t('picking_maz')
                    : t('assigning_pos', { pos: Math.min(5, activeSlot + 1) })}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-px bg-white/[0.06]">
            {season.drivers.map((drv: DriverInfo) => {
              const top5Idx = picks.indexOf(drv.acronym);
              const isSelectedTop5 = top5Idx !== -1;
              const isVr = isRace && vr === drv.acronym;
              const isMaz = isRace && maz === drv.acronym;

              return (
                <button
                  key={drv.acronym}
                  type="button"
                  disabled={isLocked}
                  onClick={() => handleDriverTap(drv.acronym)}
                  className={`relative flex flex-col justify-start items-stretch text-left p-3 transition-colors ${
                    isLocked ? 'opacity-60 cursor-default' : 'cursor-pointer'
                  } ${
                    isSelectedTop5
                      ? 'bg-[#1a1a22]'
                      : 'bg-[#121217] hover:bg-[#191921]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-1 h-9 rounded-full shrink-0"
                      style={{ backgroundColor: drv.teamColour }}
                    />
                    {drv.headshotUrl ? (
                      <img
                        src={drv.headshotUrl}
                        alt={drv.acronym}
                        className="w-9 h-9 rounded object-cover object-top bg-zinc-900 shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <span className="w-9 h-9 rounded bg-zinc-900/90 flex items-center justify-center font-mono-f1 text-xs font-bold text-zinc-400 shrink-0">
                        {drv.number || '—'}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-f1 text-sm font-bold text-white leading-tight">
                        {drv.acronym}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate">
                        {drv.fullName.split(' ').slice(-1)[0]}
                      </div>
                    </div>
                  </div>

                  {(isSelectedTop5 || isVr || isMaz) && (
                    <div className="flex gap-1 mt-2 pl-3.5">
                      {isSelectedTop5 && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#e10600] text-white font-mono-f1 text-[10px] font-bold">
                          P{top5Idx + 1}
                        </span>
                      )}
                      {isVr && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-fuchsia-600/80 text-white font-mono-f1 text-[10px] font-bold">
                          VR
                        </span>
                      )}
                      {isMaz && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-amber-500/85 text-black font-mono-f1 text-[10px] font-bold">
                          MAZ
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
