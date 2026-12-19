import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Flag,
  Lock,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  getGpFlag,
  makeSessionDocId,
  SESSION_VALUES,
} from '../domain/constants';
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
  season: SeasonData;
  sessionBets: SessionBetsDoc[];
  t: (key: string) => string;
  translateSession: (s: SessionType) => string;
  onSubmit: (params: {
    gp: string;
    sesion: SessionType;
    lockAtUtc: string;
    picks: [string, string, string, string, string];
    vueltaRapida?: string | null;
    mazepin?: string | null;
  }) => Promise<{ updated: boolean }>;
  onRequestSignIn: () => void;
  onJoinLeague: () => void;
}

export const PredictionBuilder: React.FC<PredictionBuilderProps> = ({
  user,
  league,
  season,
  sessionBets,
  t,
  translateSession,
  onSubmit,
  onRequestSignIn,
  onJoinLeague,
}) => {
  const now = Date.now();

  // Find next upcoming session automatically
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

  const [picks, setPicks] = useState<[string, string, string, string, string]>([
    '',
    '',
    '',
    '',
    '',
  ]);
  const [vr, setVr] = useState<string>('');
  const [maz, setMaz] = useState<string>('');
  const [activeSlot, setActiveSlot] = useState<number>(0); // 0..4 for P1..P5, 5 for VR, 6 for MAZ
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

  // Ensure selectedSession exists for chosen GP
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

  // Auto-load existing bet when switching GP/Session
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

  // Live 75% Similarity Radar
  const similarityStatus = useMemo(() => {
    if (!league || !league.similarityRuleEnabled || !user || !currentBetDoc) return null;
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
      league.members
    );
  }, [league, user, currentBetDoc, selectedSession, picks, isRace, vr, maz]);

  const handleDriverTap = (acronym: string) => {
    if (isLocked || !isMember) return;
    setToast(null);

    // Extra slots (VR = 5, MAZ = 6) allow any driver even if in Top 5
    if (activeSlot === 5 && isRace) {
      setVr(acronym);
      setActiveSlot(6);
      return;
    }
    if (activeSlot === 6 && isRace) {
      setMaz(acronym);
      return;
    }

    // Top-5 slot: if already in Top-5, ignore duplicate
    const existingIdx = picks.indexOf(acronym);
    if (existingIdx !== -1) {
      // Clicking an already picked driver removes it if it's in the active slot, else focuses it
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

    // Advance focus to next empty slot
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
  const canSubmit =
    isMember &&
    !isLocked &&
    allTop5Filled &&
    !hasDuplicateTop5(picks) &&
    !similarityStatus?.blocked &&
    !submitting;

  const handleSubmit = async () => {
    if (!activeCalSession || !canSubmit) return;
    setSubmitting(true);
    setToast(null);
    try {
      const res = await onSubmit({
        gp: selectedGp,
        sesion: selectedSession,
        lockAtUtc: activeCalSession.lockAtUtc || activeCalSession.dateStartUtc,
        picks,
        vueltaRapida: isRace ? vr || null : null,
        mazepin: isRace ? maz || null : null,
      });
      setToast({
        type: 'ok',
        text: res.updated ? `${t('notify_updated')} ✓` : `${t('notify_submitted')} ✓`,
      });
    } catch (err: unknown) {
      setToast({ type: 'err', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="f1-card rounded-2xl p-10 text-center space-y-4">
        <Eye className="w-12 h-12 text-zinc-500 mx-auto" />
        <h3 className="text-xl font-black text-white">Modo Espectador</h3>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">{t('guest_notice')}</p>
        <button
          type="button"
          onClick={onRequestSignIn}
          className="px-6 py-3 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black text-sm uppercase tracking-wider cursor-pointer"
        >
          {t('login_google')}
        </button>
      </div>
    );
  }

  if (!league || !isMember) {
    return (
      <div className="f1-card rounded-2xl p-10 text-center space-y-4">
        <Flag className="w-12 h-12 text-[#e10600] mx-auto" />
        <h3 className="text-xl font-black text-white">
          {league ? `No estás inscrito en "${league.name}"` : 'Selecciona o crea una liga'}
        </h3>
        <p className="text-sm text-zinc-400 max-w-md mx-auto">
          Para enviar pronósticos necesitas formar parte de la liga activa.
        </p>
        <button
          type="button"
          onClick={onJoinLeague}
          className="px-6 py-3 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-black text-sm uppercase tracking-wider cursor-pointer"
        >
          Ir a Ligas
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Race Hub: GP selector + Session pills + 5-Light Countdown */}
      <div className="f1-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{getGpFlag(selectedGp)}</span>
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#e10600]">
                {t('new_porra')} · {league.name}
              </div>
              <select
                value={selectedGp}
                onChange={(e) => setSelectedGp(e.target.value)}
                className="mt-0.5 bg-black/60 border border-white/15 focus:border-[#e10600] rounded-lg px-3 py-1.5 text-base font-black text-white outline-none cursor-pointer"
              >
                {season.calendar.map((gp) => (
                  <option key={gp} value={gp} className="bg-zinc-950">
                    {getGpFlag(gp)} {gp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Weekend session tabs with personal status */}
          <div className="flex flex-wrap gap-2">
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
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[#e10600] border-[#e10600] text-white shadow-[0_0_20px_-6px_#e10600]'
                      : 'bg-black/50 border-white/10 text-zinc-300 hover:border-white/30'
                  }`}
                >
                  {submitted ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
                  ) : locked ? (
                    <Lock className="w-3.5 h-3.5 text-zinc-400" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                  )}
                  <span>{translateSession(s.sesion)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 5-Light F1 Gantry Countdown to date_start */}
        {activeCalSession && (
          <CountdownGantry
            lockAtUtc={activeCalSession.lockAtUtc || activeCalSession.dateStartUtc}
            label={`${translateSession(selectedSession)} · Cierre al inicio oficial`}
          />
        )}
      </div>

      {/* Main Builder Grid: Selected Starting Grid (left) + Driver Picker (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Top-5 Slots + Extras + Similarity Radar + Submit */}
        <div className="lg:col-span-5 space-y-4">
          <div className="f1-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
                <span className="w-1.5 h-4 rounded bg-[#e10600]" />
                <span>Tu parrilla {t('top5_label')}</span>
              </h3>
              {!isLocked && picks.some(Boolean) && (
                <button
                  type="button"
                  onClick={() => {
                    setPicks(['', '', '', '', '']);
                    setActiveSlot(0);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {picks.map((acronym, idx) => {
                const drv = acronym ? driversMap[acronym] : null;
                const focused = activeSlot === idx && !isLocked;
                return (
                  <div
                    key={idx}
                    onClick={() => !isLocked && setActiveSlot(idx)}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-all ${
                      isLocked ? 'cursor-default opacity-90' : 'cursor-pointer'
                    } ${
                      focused
                        ? 'bg-[#e10600]/12 border-[#e10600]'
                        : 'bg-black/45 border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg font-mono-f1 text-xs font-black flex items-center justify-center shrink-0 ${
                          idx === 0
                            ? 'bg-amber-400 text-black'
                            : idx === 1
                              ? 'bg-zinc-300 text-black'
                              : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'bg-zinc-800 text-zinc-300'
                        }`}
                      >
                        P{idx + 1}
                      </span>
                      {drv ? (
                        <div className="flex items-center gap-2.5 min-w-0">
                          <DriverBadge acronym={drv.acronym} driversMap={driversMap} />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{drv.fullName}</div>
                            <div className="text-[10px] text-zinc-400 truncate">{drv.teamName}</div>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-zinc-500 italic">
                          {focused ? 'Toca un piloto de la parrilla →' : `Vacío (${t(`pos_${idx + 1}`)})`}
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
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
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
                          className="p-1 rounded bg-white/5 hover:bg-white/15 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearSlot(idx);
                          }}
                          className="p-1 rounded text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Extras for Race */}
            {isRace && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="text-[11px] font-black uppercase tracking-widest text-zinc-400">
                  {t('extras_label')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => setActiveSlot(5)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      activeSlot === 5 && !isLocked
                        ? 'bg-fuchsia-500/15 border-fuchsia-400'
                        : 'bg-black/45 border-white/10 hover:border-fuchsia-500/40'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase tracking-wider text-fuchsia-300 flex items-center gap-1">
                      <Zap className="w-3 h-3" />
                      <span>Vuelta rápida (+1)</span>
                    </div>
                    <div className="mt-1.5">
                      {vr ? (
                        <DriverBadge acronym={vr} driversMap={driversMap} variant="vr" />
                      ) : (
                        <span className="text-xs text-zinc-500">Elegir piloto</span>
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => setActiveSlot(6)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      activeSlot === 6 && !isLocked
                        ? 'bg-amber-500/15 border-amber-400'
                        : 'bg-black/45 border-white/10 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                      🐢 Mazepin (+3)
                    </div>
                    <div className="mt-1.5">
                      {maz ? (
                        <DriverBadge acronym={maz} driversMap={driversMap} variant="maz" />
                      ) : (
                        <span className="text-xs text-zinc-500">Elegir piloto</span>
                      )}
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* Live 75% Similarity Anti-Copy Radar */}
            {similarityStatus?.worst && !isLocked && (
              <div
                className={`p-3 rounded-xl border text-xs ${
                  similarityStatus.blocked
                    ? 'bg-red-500/15 border-red-500/50 text-red-200'
                    : similarityStatus.worst.matches === similarityStatus.worst.maxAllowed
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    {similarityStatus.blocked ? (
                      <ShieldAlert className="w-4 h-4 text-red-400" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                    )}
                    Radar Anti-Copia 75 %
                  </span>
                  <span className="font-mono-f1">
                    {similarityStatus.worst.matches}/{similarityStatus.worst.totalSlots} (máx.{' '}
                    {similarityStatus.worst.maxAllowed})
                  </span>
                </div>
                <div className="w-full h-1.5 bg-black/50 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      similarityStatus.blocked
                        ? 'bg-red-500'
                        : similarityStatus.worst.matches === similarityStatus.worst.maxAllowed
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.min(100, similarityStatus.worst.percent)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] opacity-90">
                  {similarityStatus.blocked
                    ? `Bloqueada: demasiadas coincidencias con ${
                        league.parcFerme ? 'otro piloto (Parque Cerrado)' : similarityStatus.worst.againstCode
                      }. Cambia al menos una elección.`
                    : `Similitud legal${
                        league.parcFerme ? ' (Parque Cerrado activo)' : ` · máx. con ${similarityStatus.worst.againstCode}`
                      }.`}
                </p>
              </div>
            )}

            {toast && (
              <div
                className={`p-3 rounded-xl text-xs font-bold border ${
                  toast.type === 'ok'
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-red-500/15 border-red-500/40 text-red-200'
                }`}
              >
                {toast.text}
              </div>
            )}

            {/* Submit button */}
            {isLocked ? (
              <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 text-center text-xs text-zinc-400 font-bold flex items-center justify-center gap-2">
                <Lock className="w-4 h-4 text-[#e10600]" />
                <span>
                  {mySavedEntry
                    ? 'Sesión cerrada · Tu porra quedó registrada a tiempo'
                    : t('session_locked')}
                </span>
              </div>
            ) : (
              <button
                type="button"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="w-full py-3.5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] disabled:opacity-35 text-white font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-[0_10px_25px_-8px_rgba(225,6,0,0.65)]"
              >
                <Send className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Enviando...'
                    : mySavedEntry
                      ? t('update_btn')
                      : t('submit_btn')}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Visual F1 Driver Grid */}
        <div className="lg:col-span-7">
          <div className="f1-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-black uppercase tracking-widest text-white">
                  Parrilla Oficial {season.year}
                </h3>
                <p className="text-xs text-zinc-400">
                  {isLocked
                    ? 'Sesión bloqueada al inicio oficial (date_start).'
                    : activeSlot === 5
                      ? 'Seleccionando piloto para 🚀 Vuelta Rápida'
                      : activeSlot === 6
                        ? 'Seleccionando piloto para 🐢 Premio Mazepin'
                        : `Toca un piloto para asignarlo a P${Math.min(5, activeSlot + 1)}`}
                </p>
              </div>
              {hasDuplicateTop5(picks) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-red-400">
                  <AlertTriangle className="w-4 h-4" />
                  {t('err_duplicate')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {season.drivers.map((drv: DriverInfo) => {
                const top5Idx = picks.indexOf(drv.acronym);
                const isSelectedTop5 = top5Idx !== -1;
                const isVr = isRace && vr === drv.acronym;
                const isMaz = isRace && maz === drv.acronym;
                const disabledForTop5 = activeSlot < 5 && isSelectedTop5;

                return (
                  <button
                    key={drv.acronym}
                    type="button"
                    disabled={isLocked}
                    onClick={() => handleDriverTap(drv.acronym)}
                    className={`group relative text-left rounded-xl p-2.5 border transition-all overflow-hidden ${
                      isLocked ? 'opacity-60 cursor-default' : 'cursor-pointer'
                    } ${
                      disabledForTop5
                        ? 'bg-zinc-900/90 border-[#e10600]/60 ring-1 ring-[#e10600]/40'
                        : 'bg-black/45 border-white/10 hover:border-white/30 hover:bg-zinc-900/80'
                    }`}
                    style={{ borderLeftWidth: '4px', borderLeftColor: drv.teamColour }}
                  >
                    <div className="flex items-center gap-2">
                      {drv.headshotUrl ? (
                        <img
                          src={drv.headshotUrl}
                          alt={drv.acronym}
                          className="w-9 h-9 rounded-lg object-cover bg-zinc-900 shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center font-mono-f1 text-xs font-black shrink-0"
                          style={{
                            backgroundColor: `${drv.teamColour}25`,
                            color: drv.teamColour,
                          }}
                        >
                          #{drv.number || 'F1'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-mono-f1 text-sm font-black text-white leading-tight">
                          {drv.acronym}
                        </div>
                        <div className="text-[10px] text-zinc-400 truncate">
                          {drv.fullName.split(' ').slice(-1)[0]}
                        </div>
                      </div>
                    </div>

                    {/* Assigned position / extra pills */}
                    {(isSelectedTop5 || isVr || isMaz) && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {isSelectedTop5 && (
                          <span className="px-1.5 py-0.5 rounded bg-[#e10600] text-white font-mono-f1 text-[10px] font-black">
                            P{top5Idx + 1}
                          </span>
                        )}
                        {isVr && (
                          <span className="px-1.5 py-0.5 rounded bg-fuchsia-600 text-white font-mono-f1 text-[10px] font-black">
                            VR
                          </span>
                        )}
                        {isMaz && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black font-mono-f1 text-[10px] font-black">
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
    </div>
  );
};
