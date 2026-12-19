import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  Clock,
  Lock,
  Medal,
  Share2,
  Trophy,
} from 'lucide-react';
import { getGpFlag, makeResultKey, SESSION_VALUES } from '../domain/constants';
import { getExactAndPartialPoints } from '../domain/scoring';
import type {
  League,
  RankingRow,
  ScoredPrediction,
  SeasonData,
  SessionType,
  UserProfile,
} from '../domain/types';
import { shareOrDownloadElement } from '../utils/shareCapture';
import { DriverBadge, PilotCodeBadge } from './DriverBadge';

interface StandingsViewProps {
  user: UserProfile | null;
  league: League | null;
  season: SeasonData;
  ranking: RankingRow[];
  scored: ScoredPrediction[];
  t: (key: string) => string;
  translateSession: (s: SessionType) => string;
}

export const StandingsView: React.FC<StandingsViewProps> = ({
  user,
  league,
  season,
  ranking,
  scored,
  t,
  translateSession,
}) => {
  const leaderboardRef = useRef<HTMLDivElement>(null);
  const breakdownRef = useRef<HTMLDivElement>(null);

  const defaultGp = useMemo(() => {
    const withResults = scored.filter((s) => s.conResultado).map((s) => s.gp);
    for (let i = season.calendar.length - 1; i >= 0; i--) {
      if (withResults.includes(season.calendar[i])) return season.calendar[i];
    }
    return season.calendar[0] ?? '';
  }, [scored, season.calendar]);

  const [selectedGp, setSelectedGp] = useState(defaultGp);
  const [scope, setScope] = useState<'me' | 'all'>(user ? 'me' : 'all');
  const [expandedUid, setExpandedUid] = useState<string | null>(null);

  const driversMap = useMemo(
    () => Object.fromEntries(season.drivers.map((d) => [d.acronym, d])),
    [season.drivers]
  );

  const gpRows = useMemo(() => {
    const filtered = scored.filter((s) => s.gp === selectedGp);
    const scoped = scope === 'me' && user ? filtered.filter((s) => s.uid === user.uid) : filtered;

    // Respect Parc Fermé for sessions whose date_start hasn't arrived yet!
    const now = Date.now();
    return scoped
      .filter((row) => {
        if (!league?.parcFerme) return true;
        if (user && row.uid === user.uid) return true;
        const calSes = season.sessions.find((s) => s.gp === row.gp && s.sesion === row.sesion);
        if (!calSes) return true;
        return now >= Date.parse(calSes.lockAtUtc || calSes.dateStartUtc);
      })
      .sort((a, b) => {
        const sDiff = SESSION_VALUES.indexOf(a.sesion) - SESSION_VALUES.indexOf(b.sesion);
        if (sDiff !== 0) return sDiff;
        return b.ptsTotal - a.ptsTotal;
      });
  }, [scored, selectedGp, scope, user, league?.parcFerme, season.sessions]);

  const getHitState = (
    pick: string,
    idx: number,
    realTop5: string[],
    sesion: SessionType
  ): 'exact' | 'partial' | 'miss' => {
    const { partial } = getExactAndPartialPoints(sesion);
    if (realTop5[idx] && pick === realTop5[idx]) return 'exact';
    if (partial > 0 && realTop5.includes(pick)) return 'partial';
    return 'miss';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left: Mundial F1 Timing Tower */}
      <div className="lg:col-span-5">
        <div ref={leaderboardRef} className="f1-card rounded-2xl overflow-hidden">
          {/* Branded header only visible on PNG Share */}
          <div className="capture-only items-center justify-between pb-3 mb-3 border-b-2 border-[#e10600]">
            <span className="font-black tracking-[0.2em] text-sm text-white">
              🏁 LA CARRERA MÁS SURREALIST
            </span>
            <span className="font-mono-f1 text-xs text-zinc-400">
              {league?.name} · {season.year}
            </span>
          </div>

          <div className="f1-card-header px-5 py-4 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#e10600]" />
              <span>{t('world_title')}</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  leaderboardRef.current,
                  `clasificacion-${league?.id || 'f1'}`
                )
              }
              className="capture-hide inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#e10600] text-zinc-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          </div>

          {ranking.length === 0 ? (
            <div className="p-10 text-center text-zinc-500 text-sm space-y-2">
              <Clock className="w-8 h-8 mx-auto opacity-60" />
              <p>{t('waiting_results')}</p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {/* Header row */}
              <div className="grid grid-cols-12 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-black/35">
                <div className="col-span-2">{t('col_rank')}</div>
                <div className="col-span-5">{t('col_pilot')}</div>
                <div className="col-span-2 text-right">GAP</div>
                <div className="col-span-3 text-right">{t('col_pts')}</div>
              </div>

              {ranking.map((row) => {
                const isMe = user?.uid === row.uid;
                const expanded = expandedUid === row.uid;
                return (
                  <div
                    key={row.uid}
                    className={`transition-colors ${
                      isMe ? 'bg-[#e10600]/10' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedUid(expanded ? null : row.uid)}
                      className="w-full grid grid-cols-12 items-center px-4 py-3 text-left cursor-pointer"
                    >
                      <div className="col-span-2 flex items-center gap-1.5 font-mono-f1 font-black">
                        {row.rank === 1 ? (
                          <Medal className="w-5 h-5 text-amber-400" />
                        ) : row.rank === 2 ? (
                          <Medal className="w-5 h-5 text-zinc-300" />
                        ) : row.rank === 3 ? (
                          <Medal className="w-5 h-5 text-amber-700" />
                        ) : (
                          <span className="text-zinc-400 pl-1">{row.rank}</span>
                        )}
                        {row.rankDelta !== undefined && row.rankDelta !== 0 && (
                          <span
                            className={`text-[10px] ${
                              row.rankDelta > 0 ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {row.rankDelta > 0 ? `▲${row.rankDelta}` : `▼${Math.abs(row.rankDelta)}`}
                          </span>
                        )}
                      </div>

                      <div className="col-span-5 flex items-center gap-2 min-w-0">
                        <PilotCodeBadge
                          code={row.pilotCode}
                          accentColor={row.accentColor}
                          photoURL={row.photoURL}
                          highlight={isMe}
                          size="sm"
                        />
                        {row.displayName && (
                          <span className="text-xs text-zinc-400 truncate hidden sm:inline">
                            {row.displayName.split(' ')[0]}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 text-right font-mono-f1 text-xs text-zinc-400">
                        {row.gapToLeader === 0 ? (
                          <span className="text-emerald-400 font-bold">LDR</span>
                        ) : (
                          `-${row.gapToLeader}`
                        )}
                      </div>

                      <div className="col-span-3 flex items-center justify-end gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#e10600] text-white font-mono-f1 text-xs font-black">
                          {row.total}
                        </span>
                        <span className="capture-hide text-zinc-500">
                          {expanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    </button>

                    {/* Expandable 7-criteria tie-breaker telemetry */}
                    {expanded && (
                      <div className="px-4 pb-3 pt-1 bg-black/40 text-[11px] grid grid-cols-4 gap-2 font-mono-f1">
                        <div className="p-2 rounded bg-white/[0.03] text-center">
                          <div className="text-zinc-500 text-[9px]">PLENOS</div>
                          <div className="font-bold text-white">{row.tbPlenos}</div>
                        </div>
                        <div className="p-2 rounded bg-white/[0.03] text-center">
                          <div className="text-zinc-500 text-[9px]">VIC. CAR</div>
                          <div className="font-bold text-white">{row.tbWinsRace}</div>
                        </div>
                        <div className="p-2 rounded bg-white/[0.03] text-center">
                          <div className="text-zinc-500 text-[9px]">VIC. Q/S</div>
                          <div className="font-bold text-white">
                            {row.tbWinsQuali}/{row.tbWinsSprint}
                          </div>
                        </div>
                        <div className="p-2 rounded bg-white/[0.03] text-center">
                          <div className="text-zinc-500 text-[9px]">MAZ / VR</div>
                          <div className="font-bold text-amber-300">
                            {row.tbMaz} / <span className="text-fuchsia-300">{row.tbVr}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: GP Breakdown */}
      <div className="lg:col-span-7">
        <div ref={breakdownRef} className="f1-card rounded-2xl overflow-hidden">
          <div className="capture-only items-center justify-between pb-3 mb-3 border-b-2 border-[#e10600]">
            <span className="font-black tracking-[0.2em] text-sm text-white">
              🏁 ANÁLISIS · {selectedGp.toUpperCase()}
            </span>
            <span className="font-mono-f1 text-xs text-zinc-400">{league?.name}</span>
          </div>

          <div className="f1-card-header px-5 py-4 flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#e10600]" />
              <span>{t('analysis_title')}</span>
            </h3>
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(breakdownRef.current, `analisis-${selectedGp}`)
              }
              className="capture-hide inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-[#e10600] text-zinc-300 hover:text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          </div>

          <div className="p-5 space-y-4">
            <div className="capture-hide flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <select
                value={selectedGp}
                onChange={(e) => setSelectedGp(e.target.value)}
                className="flex-1 bg-black/60 border border-white/15 focus:border-[#e10600] rounded-xl px-3.5 py-2 text-sm font-bold text-white outline-none cursor-pointer"
              >
                {season.calendar.map((gp) => (
                  <option key={gp} value={gp} className="bg-zinc-950">
                    {getGpFlag(gp)} {gp}
                  </option>
                ))}
              </select>

              {user && (
                <div className="inline-flex p-1 rounded-xl bg-black/60 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setScope('me')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      scope === 'me' ? 'bg-[#e10600] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('scope_me')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      scope === 'all' ? 'bg-[#e10600] text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t('scope_all')}
                  </button>
                </div>
              )}
            </div>

            {gpRows.length === 0 ? (
              <div className="py-12 text-center text-zinc-500 text-sm">
                {league?.parcFerme ? (
                  <div className="space-y-2">
                    <Lock className="w-7 h-7 mx-auto text-amber-400/70" />
                    <p>{t('no_data')}</p>
                  </div>
                ) : (
                  t('no_data')
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {gpRows.map((row) => {
                  const resKey = makeResultKey(row.gp, row.sesion);
                  const real = season.results[resKey];
                  const member = league?.members?.[row.uid];
                  const code = (member?.pilotCode ?? row.pilotCode).toUpperCase();
                  const isMe = user?.uid === row.uid;
                  const picksArr = [row.p1, row.p2, row.p3, row.p4, row.p5];

                  return (
                    <div
                      key={`${row.gp}-${row.sesion}-${row.uid}`}
                      className="p-4 rounded-xl bg-black/45 border border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          {scope === 'all' && (
                            <PilotCodeBadge
                              code={code}
                              accentColor={member?.accentColor}
                              highlight={isMe}
                              size="sm"
                            />
                          )}
                          <span className="text-sm font-black text-[#e10600]">
                            🏁 {translateSession(row.sesion)}
                          </span>
                        </div>
                        <span className="font-mono-f1 text-xs font-black px-2.5 py-1 rounded-full bg-white/5 text-white">
                          {row.conResultado ? `${row.ptsTotal} ${t('pts_suffix')}` : 'Pendiente'}
                        </span>
                      </div>

                      {real ? (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3 rounded-lg bg-white/[0.025] border border-white/5">
                              <div className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-2">
                                {t('result_label')}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {real.posiciones.slice(0, 5).map((d, i) => (
                                  <DriverBadge key={i} acronym={d} driversMap={driversMap} size="sm" />
                                ))}
                              </div>
                            </div>
                            <div className="p-3 rounded-lg bg-white/[0.04] border border-white/10">
                              <div className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-2">
                                {t('porra_label')} ·{' '}
                                <span className="text-emerald-400">● exacto</span>{' '}
                                <span className="text-amber-400">◐ semi</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {picksArr.map((p, i) => (
                                  <DriverBadge
                                    key={i}
                                    acronym={p}
                                    driversMap={driversMap}
                                    hitState={getHitState(p, i, real.posiciones.slice(0, 5), row.sesion)}
                                    size="sm"
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {row.sesion === 'Carrera' && (
                            <div className="flex flex-wrap gap-4 pt-1 text-xs">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono-f1 font-black text-fuchsia-400">VR:</span>
                                <span className="text-zinc-500">Real</span>
                                <DriverBadge
                                  acronym={real.vueltaRapida}
                                  driversMap={driversMap}
                                  variant="vr"
                                  size="sm"
                                />
                                <span className="text-zinc-500">Apu</span>
                                <DriverBadge
                                  acronym={row.vueltaRapida}
                                  driversMap={driversMap}
                                  variant="vr"
                                  hitState={row.ptsVr > 0 ? 'exact' : 'miss'}
                                  size="sm"
                                />
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono-f1 font-black text-amber-400">MAZ:</span>
                                <span className="text-zinc-500">Real</span>
                                <DriverBadge
                                  acronym={real.mazepin}
                                  driversMap={driversMap}
                                  variant="maz"
                                  size="sm"
                                />
                                <span className="text-zinc-500">Apu</span>
                                <DriverBadge
                                  acronym={row.mazepin}
                                  driversMap={driversMap}
                                  variant="maz"
                                  hitState={row.ptsMaz > 0 ? 'exact' : 'miss'}
                                  size="sm"
                                />
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {picksArr.map((p, i) => (
                              <DriverBadge key={i} acronym={p} driversMap={driversMap} size="sm" />
                            ))}
                          </div>
                          <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {t('waiting_results')}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
