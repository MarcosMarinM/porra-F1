import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  Flame,
  Lock,
  Share2,
  Swords,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  getGpFlag,
  makeSessionDocId,
  OFFICIAL_RULES_DOC_URL,
  SESSION_VALUES,
} from '../domain/constants';
import {
  computeAwards,
  computeEvolutionSeries,
  computeHeadToHead,
  computeHeatmapData,
} from '../domain/scoring';
import type {
  League,
  PredictionEntry,
  RankingRow,
  ScoredPrediction,
  SeasonData,
  SessionBetsDoc,
  SessionType,
  UserProfile,
} from '../domain/types';
import { shareOrDownloadElement } from '../utils/shareCapture';
import { CountdownGantry } from './CountdownGantry';
import { DriverBadge, PilotCodeBadge } from './DriverBadge';

/* ============================================================================
 * 1. EVOLUCIÓN DEL CAMPEONATO (3 MODOS: ACUMULADO · POSICIÓN · GAP AL LÍDER)
 * ========================================================================== */
export const EvolutionView: React.FC<{
  league: League | null;
  season: SeasonData;
  scored: ScoredPrediction[];
  t: (k: string) => string;
}> = ({ league, season, scored, t }) => {
  const [mode, setMode] = useState<'cumulative' | 'positions' | 'gap'>('cumulative');

  const evo = useMemo(
    () => computeEvolutionSeries(scored, season.calendar, league?.members),
    [scored, season.calendar, league?.members]
  );

  const chartData =
    mode === 'cumulative'
      ? evo.cumulative
      : mode === 'positions'
        ? evo.positions
        : evo.gapToLeader;

  return (
    <div className="f1-card rounded-2xl p-5 space-y-4">
      <div className="f1-card-header pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#e10600]" />
          <span>{t('evolution_title')}</span>
        </h3>
        <div className="inline-flex p-1 rounded-xl bg-black/60 border border-white/10 self-start">
          {[
            { id: 'cumulative' as const, label: 'Puntos' },
            { id: 'positions' as const, label: 'Posición' },
            { id: 'gap' as const, label: 'Gap líder' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                mode === m.id ? 'bg-[#e10600] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="py-16 text-center text-zinc-500 text-sm">{t('waiting_results')}</div>
      ) : (
        <div className="h-[420px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 12, right: 20, left: 0, bottom: 24 }}>
              <CartesianGrid stroke="#272732" strokeDasharray="3 3" />
              <XAxis
                dataKey="shortGp"
                stroke="#71717a"
                tick={{ fill: '#a1a1aa', fontSize: 11 }}
                angle={-25}
                textAnchor="end"
              />
              <YAxis
                stroke="#71717a"
                tick={{ fill: '#a1a1aa', fontSize: 11 }}
                reversed={mode === 'positions'}
                allowDecimals={false}
                domain={mode === 'positions' ? [1, Math.max(2, evo.pilots.length)] : ['auto', 'auto']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121218',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ paddingTop: '12px', fontSize: '12px' }} />
              {evo.pilots.map((p) => (
                <Line
                  key={p.uid}
                  type="monotone"
                  dataKey={p.code}
                  stroke={p.color}
                  strokeWidth={3}
                  dot={{ r: 4, strokeWidth: 2, fill: '#0a0a0d' }}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. CARA A CARA (HEAD-TO-HEAD TELEMETRY)
 * ========================================================================== */
export const HeadToHeadView: React.FC<{
  league: League | null;
  ranking: RankingRow[];
  scored: ScoredPrediction[];
  allBets: PredictionEntry[];
  translateSession: (s: SessionType) => string;
}> = ({ league, ranking, scored, allBets, translateSession }) => {
  const pilots = useMemo(() => {
    if (ranking.length >= 2) {
      return ranking.map((r) => ({ uid: r.uid, code: r.pilotCode }));
    }
    return Object.values(league?.members ?? {}).map((m) => ({
      uid: m.uid,
      code: m.pilotCode,
    }));
  }, [ranking, league?.members]);

  const [uidA, setUidA] = useState(pilots[0]?.uid ?? '');
  const [uidB, setUidB] = useState(pilots[1]?.uid ?? '');

  const stats = useMemo(() => {
    if (!uidA || !uidB || uidA === uidB) return null;
    return computeHeadToHead(scored, allBets, uidA, uidB, league?.members);
  }, [scored, allBets, uidA, uidB, league?.members]);

  if (pilots.length < 2) {
    return (
      <div className="f1-card rounded-2xl p-10 text-center text-zinc-500 text-sm">
        Se necesitan al menos 2 pilotos en la liga para activar el comparador Cara a Cara.
      </div>
    );
  }

  const MetricBar: React.FC<{ label: string; a: number; b: number; suffix?: string }> = ({
    label,
    a,
    b,
    suffix = '',
  }) => {
    const total = a + b || 1;
    const pctA = Math.round((a / total) * 100);
    const pctB = 100 - pctA;
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-mono-f1 font-bold">
          <span style={{ color: stats?.pilotA.color }}>
            {a}
            {suffix}
          </span>
          <span className="text-zinc-400 font-sans uppercase tracking-wider text-[11px]">
            {label}
          </span>
          <span style={{ color: stats?.pilotB.color }}>
            {b}
            {suffix}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-zinc-900 overflow-hidden flex gap-0.5">
          <div
            className="h-full transition-all"
            style={{ width: `${pctA}%`, backgroundColor: stats?.pilotA.color }}
          />
          <div
            className="h-full transition-all"
            style={{ width: `${pctB}%`, backgroundColor: stats?.pilotB.color }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="f1-card rounded-2xl p-5 space-y-6">
      <div className="f1-card-header pb-3 flex items-center justify-between">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
          <Swords className="w-4 h-4 text-[#e10600]" />
          <span>Cara a Cara · Telemetría de Compañeros</span>
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-3">
        <select
          value={uidA}
          onChange={(e) => setUidA(e.target.value)}
          className="bg-black/60 border border-white/15 rounded-xl px-4 py-2.5 font-mono-f1 font-bold text-white outline-none"
        >
          {pilots.map((p) => (
            <option key={p.uid} value={p.uid} className="bg-zinc-950">
              {p.code}
            </option>
          ))}
        </select>
        <div className="text-center font-black text-[#e10600] tracking-[0.3em] text-sm">VS</div>
        <select
          value={uidB}
          onChange={(e) => setUidB(e.target.value)}
          className="bg-black/60 border border-white/15 rounded-xl px-4 py-2.5 font-mono-f1 font-bold text-white outline-none"
        >
          {pilots.map((p) => (
            <option key={p.uid} value={p.uid} className="bg-zinc-950">
              {p.code}
            </option>
          ))}
        </select>
      </div>

      {!stats ? (
        <p className="text-center text-sm text-zinc-500 py-8">Elige dos pilotos distintos.</p>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between px-4 py-4 rounded-2xl bg-black/50 border border-white/10">
            <PilotCodeBadge code={stats.pilotA.code} accentColor={stats.pilotA.color} size="lg" />
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">
                Índice Borreguismo 🐑
              </div>
              <div className="font-mono-f1 text-xl font-black text-white">
                {stats.overlapRate}%
              </div>
              <div className="text-[10px] text-zinc-400">
                {stats.overlapMatches} picks iguales en {stats.sharedSessions} sesiones
              </div>
            </div>
            <PilotCodeBadge code={stats.pilotB.code} accentColor={stats.pilotB.color} size="lg" />
          </div>

          <div className="space-y-4">
            <MetricBar label="Puntos Totales" a={stats.totalPointsA} b={stats.totalPointsB} suffix=" pts" />
            <MetricBar label="Duelos de GP Ganados" a={stats.gpWinsA} b={stats.gpWinsB} />
            <MetricBar label="Duelos de Sesión Ganados" a={stats.sessionWinsA} b={stats.sessionWinsB} />
            <MetricBar label="Posiciones Exactas" a={stats.exactHitsA} b={stats.exactHitsB} />
            <MetricBar label="Aciertos P1" a={stats.p1HitsA} b={stats.p1HitsB} />
            <MetricBar label="🐢 Mazepin Acertados" a={stats.mazHitsA} b={stats.mazHitsB} />
            <MetricBar label="🚀 Vueltas Rápidas" a={stats.vrHitsA} b={stats.vrHitsB} />
          </div>

          <div className="pt-4 border-t border-white/10">
            <div className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-3">
              Puntos por tipo de sesión
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SESSION_VALUES.map((s) => (
                <div key={s} className="p-3 rounded-xl bg-black/45 border border-white/10 text-center">
                  <div className="text-[10px] text-zinc-400 font-bold truncate">
                    {translateSession(s)}
                  </div>
                  <div className="mt-1.5 font-mono-f1 text-sm font-black">
                    <span style={{ color: stats.pilotA.color }}>{stats.bySessionType[s].a}</span>
                    <span className="text-zinc-600 mx-1.5">-</span>
                    <span style={{ color: stats.pilotB.color }}>{stats.bySessionType[s].b}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 3. VITRINA DE LOS 12 PREMIOS DIVERTIDOS (CON PODIO TOP-3 DESPLEGABLE)
 * ========================================================================== */
export const AwardsView: React.FC<{
  league: League | null;
  season: SeasonData;
  ranking: RankingRow[];
  scored: ScoredPrediction[];
  allBets: PredictionEntry[];
  t: (k: string) => string;
  translateSession: (s: SessionType) => string;
}> = ({ league, season, ranking, scored, allBets, t, translateSession }) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const awards = useMemo(
    () =>
      computeAwards(scored, allBets, ranking, season.calendar, league?.members, translateSession, {
        picks: t('award_picks'),
        wins: t('award_gp_wins'),
        sessions: t('award_sessions_suffix'),
        pts: t('pts_suffix'),
      }),
    [scored, allBets, ranking, season.calendar, league?.members, translateSession, t]
  );

  return (
    <div ref={captureRef} className="f1-card rounded-2xl p-5 space-y-5">
      <div className="capture-only items-center justify-between pb-3 border-b-2 border-[#e10600]">
        <span className="font-black tracking-[0.2em] text-sm text-white">
          🏆 PREMIOS · LA CARRERA MÁS SURREALIST
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400">
          {league?.name} · {season.year}
        </span>
      </div>

      <div className="f1-card-header pb-3 flex items-center justify-between">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-[#e10600]" />
          <span>{t('awards_title')}</span>
        </h3>
        <button
          type="button"
          onClick={() => shareOrDownloadElement(captureRef.current, `premios-${league?.id || 'f1'}`)}
          className="capture-hide inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#e10600] text-zinc-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t('screenshot_btn')}</span>
        </button>
      </div>

      {awards.length === 0 ? (
        <div className="py-16 text-center text-zinc-500 text-sm">{t('no_awards_data')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {awards.map((a) => {
            const expanded = openId === a.id;
            return (
              <div
                key={a.id}
                onClick={() => setOpenId(expanded ? null : a.id)}
                className="group rounded-2xl p-4 bg-gradient-to-br from-zinc-900/95 to-black border border-white/10 hover:border-[#e10600]/65 transition-all cursor-pointer flex flex-col justify-between text-center"
              >
                <div>
                  <div className="text-4xl mb-2 transition-transform group-hover:scale-110">
                    {a.emoji}
                  </div>
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#e10600]">
                    {t(a.nameKey)}
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1 mb-3">{t(a.descKey)}</p>
                </div>

                <div>
                  <div className="px-3 py-2 rounded-xl bg-black/75 border-l-4 border-[#e10600] text-xs font-bold text-white">
                    {a.winner}
                  </div>

                  {expanded && a.podium.length > 1 && (
                    <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1 text-left">
                      {a.podium.map((p, idx) => (
                        <div
                          key={`${p.label}-${idx}`}
                          className="flex items-center justify-between text-[11px] font-mono-f1 px-2 py-1 rounded bg-white/[0.03]"
                        >
                          <span className="text-zinc-300 font-bold">
                            {idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} {p.label}
                          </span>
                          <span className="text-zinc-400">{p.detail}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 4. HEATMAP DE PREDICCIONES
 * ========================================================================== */
export const HeatmapView: React.FC<{
  league: League | null;
  allBets: PredictionEntry[];
  t: (k: string) => string;
  translateSession: (s: SessionType) => string;
}> = ({ league, allBets, t, translateSession }) => {
  const [filter, setFilter] = useState<'all' | SessionType>('all');
  const data = useMemo(
    () => computeHeatmapData(allBets, filter, league?.members),
    [allBets, filter, league?.members]
  );

  return (
    <div className="f1-card rounded-2xl p-5 space-y-4">
      <div className="f1-card-header pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
          <Flame className="w-4 h-4 text-[#e10600]" />
          <span>{t('heatmap_title')}</span>
        </h3>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as 'all' | SessionType)}
          className="bg-black/60 border border-white/15 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white outline-none"
        >
          <option value="all" className="bg-zinc-950">
            {t('all_sessions')}
          </option>
          {SESSION_VALUES.map((s) => (
            <option key={s} value={s} className="bg-zinc-950">
              {translateSession(s)}
            </option>
          ))}
        </select>
      </div>

      {data.pilots.length === 0 ? (
        <div className="py-14 text-center text-zinc-500 text-sm">{t('no_data')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse font-mono-f1 text-xs">
            <thead>
              <tr>
                <th className="p-2 text-left text-zinc-500 sticky left-0 bg-[#121218]">PILOTO</th>
                {data.drivers.map((drv) => (
                  <th key={drv} className="p-2 text-center text-zinc-300 font-bold">
                    {drv}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.pilots.map((pilot) => (
                <tr key={pilot} className="border-t border-white/5">
                  <td className="p-2 font-black text-white sticky left-0 bg-[#121218]">{pilot}</td>
                  {data.drivers.map((drv) => {
                    const count = data.matrix[pilot]?.[drv] ?? 0;
                    const intensity = data.maxCount > 0 ? count / data.maxCount : 0;
                    return (
                      <td key={drv} className="p-1 text-center">
                        <div
                          className="h-8 min-w-[36px] rounded-md flex items-center justify-center font-bold border border-white/5 transition-transform hover:scale-105"
                          style={{
                            backgroundColor:
                              count === 0
                                ? 'rgba(255,255,255,0.02)'
                                : `rgba(225, 6, 0, ${0.18 + intensity * 0.82})`,
                            color: count === 0 ? '#3f3f46' : '#ffffff',
                          }}
                          title={`${pilot} → ${drv}: ${count}`}
                        >
                          {count || '·'}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 5. HISTORIAL DE PREDICCIONES (RESPETA PARQUE CERRADO vs PORRAS ABIERTAS)
 * ========================================================================== */
export const HistoryView: React.FC<{
  user: UserProfile | null;
  league: League | null;
  season: SeasonData;
  sessionBets: SessionBetsDoc[];
  t: (k: string) => string;
  translateSession: (s: SessionType) => string;
}> = ({ user, league, season, sessionBets, t, translateSession }) => {
  const captureRef = useRef<HTMLDivElement>(null);

  const defaultGp = useMemo(() => {
    const latestDoc = sessionBets[sessionBets.length - 1];
    return latestDoc?.gp ?? season.calendar[0] ?? '';
  }, [sessionBets, season.calendar]);

  const [gp, setGp] = useState(defaultGp);
  const [sesion, setSesion] = useState<SessionType>('Carrera');

  const driversMap = useMemo(
    () => Object.fromEntries(season.drivers.map((d) => [d.acronym, d])),
    [season.drivers]
  );

  const sessionId = makeSessionDocId(season.year, gp, sesion);
  const betDoc = sessionBets.find((d) => d.sessionId === sessionId) ?? null;
  const calSes = season.sessions.find((s) => s.id === sessionId) ?? null;
  const lockAtUtc = calSes?.lockAtUtc ?? betDoc?.lockAtUtc ?? null;
  const sessionStarted = lockAtUtc ? Date.now() >= Date.parse(lockAtUtc) : true;
  const hideOthers = Boolean(league?.parcFerme && !sessionStarted);

  const entries = Object.values(betDoc?.entries ?? {});
  const isRace = sesion === 'Carrera';

  return (
    <div ref={captureRef} className="f1-card rounded-2xl p-5 space-y-5">
      <div className="capture-only items-center justify-between pb-3 border-b-2 border-[#e10600]">
        <span className="font-black tracking-[0.2em] text-sm text-white">
          📋 {gp.toUpperCase()} · {translateSession(sesion).toUpperCase()}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400">{league?.name}</span>
      </div>

      <div className="f1-card-header pb-3 flex items-center justify-between">
        <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-[#e10600]" />
          <span>{t('history_title')}</span>
        </h3>
        {!hideOthers && entries.length > 0 && (
          <button
            type="button"
            onClick={() => shareOrDownloadElement(captureRef.current, `historial-${gp}-${sesion}`)}
            className="capture-hide inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#e10600] text-zinc-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('screenshot_btn')}</span>
          </button>
        )}
      </div>

      <div className="capture-hide grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select
          value={gp}
          onChange={(e) => setGp(e.target.value)}
          className="bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-sm font-bold text-white outline-none"
        >
          {season.calendar.map((g) => (
            <option key={g} value={g} className="bg-zinc-950">
              {getGpFlag(g)} {g}
            </option>
          ))}
        </select>
        <select
          value={sesion}
          onChange={(e) => setSesion(e.target.value as SessionType)}
          className="bg-black/60 border border-white/15 rounded-xl px-3.5 py-2 text-sm font-bold text-white outline-none"
        >
          {SESSION_VALUES.map((s) => (
            <option key={s} value={s} className="bg-zinc-950">
              {translateSession(s)}
            </option>
          ))}
        </select>
      </div>

      {hideOthers ? (
        /* PARQUE CERRADO MODE BEFORE date_start */
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-100">
                <div className="font-black uppercase tracking-wider text-amber-300">
                  {t('parc_ferme_badge')}
                </div>
                <p className="mt-0.5 opacity-90">{t('parc_ferme_hidden')}</p>
              </div>
            </div>
            {lockAtUtc && <CountdownGantry lockAtUtc={lockAtUtc} compact />}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {Object.values(league?.members ?? {}).map((m) => {
              const hasBet = Boolean(betDoc?.entries?.[m.uid]);
              const isMe = user?.uid === m.uid;
              return (
                <div
                  key={m.uid}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    hasBet
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-black/40 border-white/10'
                  }`}
                >
                  <PilotCodeBadge
                    code={m.pilotCode}
                    accentColor={m.accentColor}
                    highlight={isMe}
                    size="sm"
                  />
                  {hasBet ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Lista
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
                      <Clock className="w-3.5 h-3.5" />
                      Falta
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Own prediction privately visible to author */}
          {user && betDoc?.entries?.[user.uid] && (
            <div className="p-4 rounded-xl bg-black/50 border border-[#e10600]/40 space-y-2">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#e10600]">
                Tu pronóstico guardado (solo visible para ti hasta el cierre)
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  betDoc.entries[user.uid].p1,
                  betDoc.entries[user.uid].p2,
                  betDoc.entries[user.uid].p3,
                  betDoc.entries[user.uid].p4,
                  betDoc.entries[user.uid].p5,
                ].map((d, i) => (
                  <DriverBadge key={i} acronym={d} driversMap={driversMap} />
                ))}
                {isRace && betDoc.entries[user.uid].vueltaRapida && (
                  <DriverBadge
                    acronym={betDoc.entries[user.uid].vueltaRapida}
                    driversMap={driversMap}
                    variant="vr"
                  />
                )}
                {isRace && betDoc.entries[user.uid].mazepin && (
                  <DriverBadge
                    acronym={betDoc.entries[user.uid].mazepin}
                    driversMap={driversMap}
                    variant="maz"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      ) : entries.length === 0 ? (
        <div className="py-12 text-center text-zinc-500 text-sm">{t('no_data')}</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-center text-xs">
            <thead>
              <tr className="text-[10px] font-black uppercase tracking-widest text-zinc-500 border-b border-white/10">
                <th className="py-2.5 text-left pl-2">{t('col_pilot')}</th>
                <th className="py-2.5">{t('pos_1')}</th>
                <th className="py-2.5">{t('pos_2')}</th>
                <th className="py-2.5">{t('pos_3')}</th>
                <th className="py-2.5">{t('pos_4')}</th>
                <th className="py-2.5">{t('pos_5')}</th>
                {isRace && (
                  <>
                    <th className="py-2.5 text-fuchsia-400">🚀 VR</th>
                    <th className="py-2.5 text-amber-400">🐢 MAZ</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {entries.map((row) => {
                const isMe = user?.uid === row.uid;
                const member = league?.members?.[row.uid];
                return (
                  <tr key={row.uid} className={isMe ? 'bg-[#e10600]/10' : 'hover:bg-white/[0.02]'}>
                    <td className="py-2.5 text-left pl-2">
                      <PilotCodeBadge
                        code={member?.pilotCode ?? row.pilotCode}
                        accentColor={member?.accentColor}
                        highlight={isMe}
                        size="sm"
                      />
                    </td>
                    <td className="py-2.5">
                      <DriverBadge acronym={row.p1} driversMap={driversMap} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <DriverBadge acronym={row.p2} driversMap={driversMap} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <DriverBadge acronym={row.p3} driversMap={driversMap} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <DriverBadge acronym={row.p4} driversMap={driversMap} size="sm" />
                    </td>
                    <td className="py-2.5">
                      <DriverBadge acronym={row.p5} driversMap={driversMap} size="sm" />
                    </td>
                    {isRace && (
                      <>
                        <td className="py-2.5">
                          <DriverBadge
                            acronym={row.vueltaRapida}
                            driversMap={driversMap}
                            variant="vr"
                            size="sm"
                          />
                        </td>
                        <td className="py-2.5">
                          <DriverBadge
                            acronym={row.mazepin}
                            driversMap={driversMap}
                            variant="maz"
                            size="sm"
                          />
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 6. REGLAMENTO
 * ========================================================================== */
export const RulesView: React.FC<{ t: (k: string) => string }> = ({ t }) => {
  return (
    <div className="f1-card rounded-2xl p-6 space-y-6">
      <div className="f1-card-header pb-3">
        <h3 className="text-base font-black uppercase tracking-widest text-white flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#e10600]" />
          <span>{t('scoring_title')}</span>
        </h3>
      </div>

      <p className="text-sm text-zinc-300 leading-relaxed">{t('scoring_intro')}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {[
          { label: t('session_race'), text: t('rule_race'), color: '#e10600' },
          { label: t('session_quali'), text: t('rule_quali'), color: '#00D7B6' },
          { label: t('session_sprint'), text: t('rule_sprint'), color: '#F47600' },
          { label: t('session_sprint_quali'), text: t('rule_sprint_quali'), color: '#4781D7' },
        ].map((item) => (
          <div
            key={item.label}
            className="p-4 rounded-xl bg-black/45 border border-white/10"
            style={{ borderLeftWidth: '4px', borderLeftColor: item.color }}
          >
            <div className="font-black text-white text-sm uppercase tracking-wider">
              {item.label}
            </div>
            <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-widest text-[#e10600]">
            Desempates Oficiales (orden estricto)
          </h4>
          <ol className="text-xs text-zinc-300 space-y-1 list-decimal list-inside">
            <li>Más plenos en Carrera (5 posiciones exactas)</li>
            <li>Más victorias de sesión en Carrera</li>
            <li>Más victorias en Clasificación</li>
            <li>Más victorias en Esprint</li>
            <li>Más victorias en Clasificación del Esprint</li>
            <li>Más aciertos en Premio Mazepin</li>
            <li>Más aciertos en Vuelta Rápida (si persiste → ex-aequo)</li>
          </ol>
        </div>

        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
          <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
            Cierre, Parque Cerrado y Anti-Copia
          </h4>
          <ul className="text-xs text-zinc-300 space-y-1.5">
            <li>
              <strong>Cierre automático (date_start):</strong> las porras se cierran exactamente al
              inicio oficial de cada sesión según OpenF1, bloqueado a nivel servidor en Firestore.
            </li>
            <li>
              <strong>Regla del 75 %:</strong> en ligas con anti-copia activo, máximo 5/7
              coincidencias en Carrera y 3/5 en el resto de sesiones.
            </li>
            <li>
              <strong>Parque Cerrado vs Porras Abiertas:</strong> el administrador de cada liga elige
              si ocultar los pronósticos rivales hasta el cierre de sesión.
            </li>
          </ul>
        </div>
      </div>

      <div className="text-center pt-2">
        <a
          href={OFFICIAL_RULES_DOC_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e10600] hover:bg-[#ff190f] text-white font-bold text-sm transition-colors"
        >
          <span>{t('read_full_rules')}</span>
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};
