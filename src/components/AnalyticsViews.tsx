import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, ExternalLink, Lock, Share2 } from 'lucide-react';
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
import type { TranslateFn } from '../domain/i18n';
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
 * 1. EVOLUCIÓN DEL CAMPEONATO
 * ========================================================================== */
export const EvolutionView: React.FC<{
  league: League | null;
  season: SeasonData;
  scored: ScoredPrediction[];
  t: TranslateFn;
}> = ({ league, season, scored, t }) => {
  const captureRef = useRef<HTMLDivElement>(null);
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

  const modeLabel =
    mode === 'cumulative'
      ? t('evo_points')
      : mode === 'positions'
        ? t('evo_position')
        : t('evo_gap');

  return (
    <div ref={captureRef} className="f1-panel overflow-hidden">
      <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
        <span className="font-bold tracking-wider text-sm text-white leading-snug">
          {t('evolution_title').toUpperCase()} · {modeLabel.toUpperCase()}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
          {league?.name} · {season.year}
        </span>
      </div>

      <div className="f1-panel-header px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('evolution_title')}
        </h3>
        <div className="capture-hide flex items-center gap-3 flex-wrap">
          <div className="f1-segmented self-start">
            {[
              { id: 'cumulative' as const, label: t('evo_points') },
              { id: 'positions' as const, label: t('evo_position') },
              { id: 'gap' as const, label: t('evo_gap') },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                  mode === m.id ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          {chartData.length > 0 && (
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  captureRef.current,
                  `evolucion-${league?.id || 'f1'}-${season.year}-${mode}`,
                  t('app_title')
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        {chartData.length === 0 ? (
          <div className="py-16 text-center text-zinc-500 text-sm">{t('waiting_results')}</div>
        ) : (
          <div className="h-[420px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 12, right: 20, left: 0, bottom: 24 }}>
                <CartesianGrid stroke="#22222b" strokeDasharray="3 3" />
                <XAxis
                  dataKey="shortGp"
                  stroke="#52525b"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  angle={-25}
                  textAnchor="end"
                />
                <YAxis
                  stroke="#52525b"
                  tick={{ fill: '#a1a1aa', fontSize: 11 }}
                  reversed={mode === 'positions'}
                  allowDecimals={false}
                  domain={
                    mode === 'positions' ? [1, Math.max(2, evo.pilots.length)] : ['auto', 'auto']
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121217',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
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
                    strokeWidth={2.5}
                    dot={{ r: 3.5, strokeWidth: 2, fill: '#0b0b0e' }}
                    activeDot={{ r: 5 }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. CARA A CARA (HEAD-TO-HEAD)
 * ========================================================================== */
export const HeadToHeadView: React.FC<{
  league: League | null;
  year: number;
  ranking: RankingRow[];
  scored: ScoredPrediction[];
  allBets: PredictionEntry[];
  t: TranslateFn;
  translateSession: (s: SessionType) => string;
}> = ({ league, year, ranking, scored, allBets, t, translateSession }) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const pilots = useMemo(() => {
    if (ranking.length >= 2) {
      return ranking.map((r) => ({ uid: r.uid, code: r.pilotCode }));
    }
    return [...Object.values(league?.members ?? {})]
      .sort((a, b) => a.pilotCode.localeCompare(b.pilotCode))
      .map((m) => ({
        uid: m.uid,
        code: m.pilotCode,
      }));
  }, [ranking, league?.members]);

  const [uidA, setUidA] = useState(pilots[0]?.uid ?? '');
  const [uidB, setUidB] = useState(pilots[1]?.uid ?? '');

  useEffect(() => {
    if (pilots.length >= 2) {
      if (!pilots.some((p) => p.uid === uidA)) setUidA(pilots[0].uid);
      if (!pilots.some((p) => p.uid === uidB)) setUidB(pilots[1].uid);
    }
  }, [pilots, uidA, uidB]);

  const stats = useMemo(() => {
    if (!uidA || !uidB || uidA === uidB) return null;
    return computeHeadToHead(scored, allBets, uidA, uidB, league?.members);
  }, [scored, allBets, uidA, uidB, league?.members]);

  if (pilots.length < 2) {
    return (
      <div className="f1-panel py-14 px-6 text-center text-zinc-500 text-sm">
        {t('h2h_need_two')}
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
        <div className="flex items-center justify-between text-xs font-mono-f1">
          <span className="font-bold text-white">
            {a}
            {suffix}
          </span>
          <span className="text-zinc-400 font-sans">{label}</span>
          <span className="font-bold text-white">
            {b}
            {suffix}
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden flex gap-0.5">
          <div style={{ width: `${pctA}%`, backgroundColor: stats?.pilotA.color }} />
          <div style={{ width: `${pctB}%`, backgroundColor: stats?.pilotB.color }} />
        </div>
      </div>
    );
  };

  return (
    <div ref={captureRef} className="f1-panel overflow-hidden">
      <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
        <span className="font-bold tracking-wider text-sm text-white leading-snug">
          {t('tab_h2h').toUpperCase()}
          {stats ? ` · ${stats.pilotA.code} VS ${stats.pilotB.code}` : ''}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
          {league?.name} · {year}
        </span>
      </div>

      <div className="f1-panel-header px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('tab_h2h')}
        </h3>
        <div className="capture-hide flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <select
              value={uidA}
              onChange={(e) => setUidA(e.target.value)}
              className="bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-1 font-mono-f1 text-xs font-bold text-white outline-none"
            >
              {pilots.map((p) => (
                <option key={p.uid} value={p.uid} className="bg-[#121217]">
                  {p.code}
                </option>
              ))}
            </select>
            <span className="text-xs font-bold text-zinc-500">vs</span>
            <select
              value={uidB}
              onChange={(e) => setUidB(e.target.value)}
              className="bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-1 font-mono-f1 text-xs font-bold text-white outline-none"
            >
              {pilots.map((p) => (
                <option key={p.uid} value={p.uid} className="bg-[#121217]">
                  {p.code}
                </option>
              ))}
            </select>
          </div>
          {stats && (
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  captureRef.current,
                  `cara-a-cara-${stats.pilotA.code}-vs-${stats.pilotB.code}-${year}`,
                  t('app_title')
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {!stats ? (
          <p className="text-center text-sm text-zinc-500 py-8">{t('h2h_choose_distinct')}</p>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-5 border-b border-white/[0.06]">
              <PilotCodeBadge code={stats.pilotA.code} accentColor={stats.pilotA.color} size="lg" />
              <div className="text-center">
                <div className="text-[11px] text-zinc-500">{t('h2h_overlap')}</div>
                <div className="font-mono-f1 text-lg font-bold text-white">
                  {stats.overlapRate}%
                </div>
              </div>
              <PilotCodeBadge code={stats.pilotB.code} accentColor={stats.pilotB.color} size="lg" />
            </div>

            <div className="space-y-4">
              <MetricBar
                label={t('h2h_total_pts')}
                a={stats.totalPointsA}
                b={stats.totalPointsB}
                suffix={` ${t('pts_suffix')}`}
              />
              <MetricBar label={t('h2h_gp_duels')} a={stats.gpWinsA} b={stats.gpWinsB} />
              <MetricBar
                label={t('h2h_session_duels')}
                a={stats.sessionWinsA}
                b={stats.sessionWinsB}
              />
              <MetricBar label={t('h2h_exact_hits')} a={stats.exactHitsA} b={stats.exactHitsB} />
              <MetricBar label={t('h2h_p1_hits')} a={stats.p1HitsA} b={stats.p1HitsB} />
              <MetricBar label={t('h2h_maz_hits')} a={stats.mazHitsA} b={stats.mazHitsB} />
              <MetricBar label={t('h2h_vr_hits')} a={stats.vrHitsA} b={stats.vrHitsB} />
            </div>

            <div className="pt-5 border-t border-white/[0.06]">
              <div className="text-xs font-semibold text-zinc-400 mb-3">
                {t('h2h_pts_by_session')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-white/[0.06] border border-white/[0.06] rounded-md overflow-hidden">
                {SESSION_VALUES.map((s) => (
                  <div key={s} className="p-3 bg-[#121217] text-center">
                    <div className="text-[11px] text-zinc-400 truncate">{translateSession(s)}</div>
                    <div className="mt-1 font-mono-f1 text-sm font-bold">
                      <span style={{ color: stats.pilotA.color }}>{stats.bySessionType[s].a}</span>
                      <span className="text-zinc-600 mx-1.5">–</span>
                      <span style={{ color: stats.pilotB.color }}>{stats.bySessionType[s].b}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. PREMIOS DIVERTIDOS
 * ========================================================================== */
export const AwardsView: React.FC<{
  league: League | null;
  season: SeasonData;
  ranking: RankingRow[];
  scored: ScoredPrediction[];
  allBets: PredictionEntry[];
  t: TranslateFn;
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
    <div ref={captureRef} className="f1-panel overflow-hidden">
      <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
        <span className="font-bold tracking-wider text-sm text-white leading-snug">
          {t('awards_capture_prefix')} · {t('app_title')}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
          {league?.name} · {season.year}
        </span>
      </div>

      <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('awards_title')}
        </h3>
        <button
          type="button"
          onClick={() => shareOrDownloadElement(captureRef.current, `premios-${league?.id || 'f1'}`)}
          className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{t('screenshot_btn')}</span>
        </button>
      </div>

      {awards.length === 0 ? (
        <div className="py-16 text-center text-zinc-500 text-sm">{t('no_awards_data')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-white/[0.06]">
          {awards.map((a) => {
            const expanded = openId === a.id;
            return (
              <div
                key={a.id}
                onClick={() => setOpenId(expanded ? null : a.id)}
                className="p-5 bg-[#121217] hover:bg-[#17171f] transition-colors cursor-pointer flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{a.emoji}</span>
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-white">
                      {t(a.nameKey)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{t(a.descKey)}</p>
                </div>

                <div>
                  <div className="text-sm font-mono-f1 font-bold text-[#e10600]">{a.winner}</div>

                  {expanded && a.podium.length > 1 && (
                    <div className="mt-3 pt-2.5 border-t border-white/[0.06] space-y-1">
                      {a.podium.map((p, idx) => (
                        <div
                          key={`${p.label}-${idx}`}
                          className="flex items-center justify-between text-xs font-mono-f1"
                        >
                          <span className="text-zinc-300">
                            {idx + 1}. {p.label}
                          </span>
                          <span className="text-zinc-500">{p.detail}</span>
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
  year: number;
  allBets: PredictionEntry[];
  t: TranslateFn;
  translateSession: (s: SessionType) => string;
}> = ({ league, year, allBets, t, translateSession }) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<'all' | SessionType>('all');
  const data = useMemo(
    () => computeHeatmapData(allBets, filter, league?.members),
    [allBets, filter, league?.members]
  );

  const filterLabel = filter === 'all' ? t('all_sessions') : translateSession(filter);

  return (
    <div ref={captureRef} className="f1-panel overflow-hidden">
      <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
        <span className="font-bold tracking-wider text-sm text-white leading-snug">
          {t('heatmap_title').toUpperCase()} · {filterLabel.toUpperCase()}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
          {league?.name} · {year}
        </span>
      </div>

      <div className="f1-panel-header px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('heatmap_title')}
        </h3>
        <div className="capture-hide flex items-center gap-3 flex-wrap">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as 'all' | SessionType)}
            className="bg-[#0b0b0e] border border-white/12 rounded-md px-3 py-1 text-xs font-medium text-white outline-none"
          >
            <option value="all" className="bg-[#121217]">
              {t('all_sessions')}
            </option>
            {SESSION_VALUES.map((s) => (
              <option key={s} value={s} className="bg-[#121217]">
                {translateSession(s)}
              </option>
            ))}
          </select>
          {data.pilots.length > 0 && (
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  captureRef.current,
                  `heatmap-${league?.id || 'f1'}-${year}`,
                  t('app_title')
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        {data.pilots.length === 0 ? (
          <div className="py-14 text-center text-zinc-500 text-sm">{t('no_data')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono-f1 text-xs">
              <thead>
                <tr>
                  <th className="p-2 text-left text-zinc-500 sticky left-0 bg-[#121217]">
                    {t('col_pilot')}
                  </th>
                  {data.drivers.map((drv) => (
                    <th key={drv} className="p-2 text-center text-zinc-400 font-semibold">
                      {drv}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.pilots.map((pilot) => (
                  <tr key={pilot} className="border-t border-white/[0.05]">
                    <td className="p-2 font-bold text-white sticky left-0 bg-[#121217]">{pilot}</td>
                    {data.drivers.map((drv) => {
                      const count = data.matrix[pilot]?.[drv] ?? 0;
                      const intensity = data.maxCount > 0 ? count / data.maxCount : 0;
                      return (
                        <td key={drv} className="p-0.5 text-center">
                          <div
                            className="h-7 min-w-[34px] rounded-[3px] flex items-center justify-center font-semibold"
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
    </div>
  );
};

/* ============================================================================
 * 5. HISTORIAL DE PREDICCIONES (PARQUE CERRADO vs PORRAS ABIERTAS)
 * ========================================================================== */
export const HistoryView: React.FC<{
  user: UserProfile | null;
  league: League | null;
  season: SeasonData;
  sessionBets: SessionBetsDoc[];
  t: TranslateFn;
  lang: string;
  translateSession: (s: SessionType) => string;
}> = ({ user, league, season, sessionBets, t, lang, translateSession }) => {
  const captureRef = useRef<HTMLDivElement>(null);

  const defaultGp = useMemo(() => {
    const latestDoc = sessionBets[sessionBets.length - 1];
    return latestDoc?.gp ?? season.calendar[0] ?? '';
  }, [sessionBets, season.calendar]);

  const [gp, setGp] = useState(defaultGp);
  const [sesion, setSesion] = useState<SessionType>('Carrera');

  useEffect(() => {
    setGp(defaultGp);
  }, [season.year, defaultGp]);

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
    <div ref={captureRef} className="f1-panel overflow-hidden">
      <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
        <span className="font-bold tracking-wider text-sm text-white leading-snug">
          {gp.toUpperCase()} · {translateSession(sesion).toUpperCase()}
        </span>
        <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
          {league?.name}
        </span>
      </div>

      <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('history_title')}
        </h3>
        {!hideOthers && entries.length > 0 && (
          <button
            type="button"
            onClick={() => shareOrDownloadElement(captureRef.current, `historial-${gp}-${sesion}`)}
            className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('screenshot_btn')}</span>
          </button>
        )}
      </div>

      <div className="capture-hide px-5 py-3.5 border-b border-white/[0.06] grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#0e0e13]">
        <select
          value={gp}
          onChange={(e) => setGp(e.target.value)}
          className="bg-[#121217] border border-white/12 rounded-md px-3 py-1.5 text-sm font-semibold text-white outline-none"
        >
          {season.calendar.map((g) => (
            <option key={g} value={g} className="bg-[#121217]">
              {getGpFlag(g)} {g}
            </option>
          ))}
        </select>
        <select
          value={sesion}
          onChange={(e) => setSesion(e.target.value as SessionType)}
          className="bg-[#121217] border border-white/12 rounded-md px-3 py-1.5 text-sm font-semibold text-white outline-none"
        >
          {SESSION_VALUES.map((s) => (
            <option key={s} value={s} className="bg-[#121217]">
              {translateSession(s)}
            </option>
          ))}
        </select>
      </div>

      {hideOthers ? (
        <div className="p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-300">
                <strong className="text-white">{t('parc_ferme_badge')}:</strong>{' '}
                {t('parc_ferme_hidden')}
              </div>
            </div>
            {lockAtUtc && <CountdownGantry lockAtUtc={lockAtUtc} compact t={t} lang={lang} />}
          </div>

          <div className="divide-y divide-white/[0.06] border border-white/[0.06] rounded-md">
            {[...Object.values(league?.members ?? {})]
              .sort((a, b) => a.pilotCode.localeCompare(b.pilotCode))
              .map((m) => {
              const hasBet = Boolean(betDoc?.entries?.[m.uid]);
              const isMe = user?.uid === m.uid;
              return (
                <div key={m.uid} className="px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <PilotCodeBadge
                      code={m.pilotCode}
                      accentColor={m.accentColor}
                      highlight={isMe}
                      size="sm"
                    />
                    <span className="text-xs text-zinc-400">{m.displayName}</span>
                  </div>
                  {hasBet ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                      <Check className="w-3.5 h-3.5" />
                      {t('status_submitted')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-500">
                      <Clock className="w-3.5 h-3.5" />
                      {t('status_pending')}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {user && betDoc?.entries?.[user.uid] && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-zinc-400">
                {t('your_saved_hidden_bet')}
              </div>
              <div className="flex flex-wrap gap-1.5">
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
              <tr className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 border-b border-white/[0.06] bg-[#0e0e13]">
                <th className="py-2.5 text-left pl-5">{t('col_pilot')}</th>
                <th className="py-2.5">{t('pos_1')}</th>
                <th className="py-2.5">{t('pos_2')}</th>
                <th className="py-2.5">{t('pos_3')}</th>
                <th className="py-2.5">{t('pos_4')}</th>
                <th className="py-2.5">{t('pos_5')}</th>
                {isRace && (
                  <>
                    <th className="py-2.5 text-fuchsia-400">VR</th>
                    <th className="py-2.5 text-amber-400">MAZ</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {entries.map((row) => {
                const isMe = user?.uid === row.uid;
                const member = league?.members?.[row.uid];
                return (
                  <tr key={row.uid} className={isMe ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'}>
                    <td className="py-2.5 text-left pl-5">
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
export const RulesView: React.FC<{ t: TranslateFn }> = ({ t }) => {
  return (
    <div className="f1-panel p-6 space-y-6 max-w-4xl">
      <div className="pb-4 border-b border-white/[0.07] flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-base font-bold text-white">{t('scoring_title')}</h3>
        <a
          href={OFFICIAL_RULES_DOC_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#e10600] hover:underline"
        >
          <span>{t('read_full_rules')}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <p className="text-sm text-zinc-300 leading-relaxed">{t('scoring_intro')}</p>

      <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
        {[
          { label: t('session_race'), text: t('rule_race') },
          { label: t('session_quali'), text: t('rule_quali') },
          { label: t('session_sprint'), text: t('rule_sprint') },
          { label: t('session_sprint_quali'), text: t('rule_sprint_quali') },
        ].map((item) => (
          <div
            key={item.label}
            className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6"
          >
            <div className="w-48 shrink-0 text-sm font-bold text-white">{item.label}</div>
            <div className="text-xs text-zinc-400 leading-relaxed">{item.text}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('rules_tiebreakers_title')}
          </h4>
          <ol className="text-xs text-zinc-300 space-y-1.5 list-decimal list-inside">
            <li>{t('rules_tb_1')}</li>
            <li>{t('rules_tb_2')}</li>
            <li>{t('rules_tb_3')}</li>
            <li>{t('rules_tb_4')}</li>
            <li>{t('rules_tb_5')}</li>
            <li>{t('rules_tb_6')}</li>
            <li>{t('rules_tb_7')}</li>
          </ol>
        </div>

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('rules_lock_visibility_title')}
          </h4>
          <ul className="text-xs text-zinc-300 space-y-2 leading-relaxed">
            <li>
              <strong className="text-white">{t('rules_auto_lock_label')}</strong>{' '}
              {t('rules_auto_lock_desc')}
            </li>
            <li>
              <strong className="text-white">{t('rules_anticopy_label')}</strong>{' '}
              {t('rules_anticopy_desc')}
            </li>
            <li>
              <strong className="text-white">{t('rules_parc_ferme_label')}</strong>{' '}
              {t('rules_parc_ferme_desc')}
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
