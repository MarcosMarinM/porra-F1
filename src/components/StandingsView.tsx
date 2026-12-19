import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  Lock,
  Medal,
  Share2,
} from 'lucide-react';
import { getGpFlag, makeResultKey, SESSION_VALUES } from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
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
  t: TranslateFn;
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

  useEffect(() => {
    setSelectedGp(defaultGp);
  }, [season.year, defaultGp]);

  const driversMap = useMemo(
    () => Object.fromEntries(season.drivers.map((d) => [d.acronym, d])),
    [season.drivers]
  );

  // Stable pilot ordering matching the Championship table (falls back to alphabetical code)
  const pilotOrderIndex = useMemo(() => {
    const map = new Map<string, number>();
    ranking.forEach((r, idx) => map.set(r.uid, idx));
    return map;
  }, [ranking]);

  // Visible rows for the selected GP (respecting Parc Fermé)
  const visibleGpRows = useMemo(() => {
    const filtered = scored.filter((s) => s.gp === selectedGp);
    const scoped = scope === 'me' && user ? filtered.filter((s) => s.uid === user.uid) : filtered;
    const now = Date.now();
    return scoped.filter((row) => {
      if (!league?.parcFerme) return true;
      if (user && row.uid === user.uid) return true;
      const calSes = season.sessions.find((s) => s.gp === row.gp && s.sesion === row.sesion);
      if (!calSes) return true;
      return now >= Date.parse(calSes.lockAtUtc || calSes.dateStartUtc);
    });
  }, [scored, selectedGp, scope, user, league?.parcFerme, season.sessions]);

  // Weekend totals per pilot (shown once at the top in "Everyone" mode)
  const gpTotalsSummary = useMemo(() => {
    const map = new Map<
      string,
      { uid: string; code: string; accentColor?: string; total: number; scored: boolean }
    >();
    for (const row of visibleGpRows) {
      const member = league?.members?.[row.uid];
      const cur = map.get(row.uid) ?? {
        uid: row.uid,
        code: (member?.pilotCode ?? row.pilotCode).toUpperCase(),
        accentColor: member?.accentColor,
        total: 0,
        scored: false,
      };
      if (row.conResultado) {
        cur.total += row.ptsTotal;
        cur.scored = true;
      }
      map.set(row.uid, cur);
    }
    return Array.from(map.values())
      .filter((x) => x.scored)
      .sort((a, b) => {
        if (b.total !== a.total) return b.total - a.total;
        return (pilotOrderIndex.get(a.uid) ?? 999) - (pilotOrderIndex.get(b.uid) ?? 999);
      });
  }, [visibleGpRows, league?.members, pilotOrderIndex]);

  // Group rows cleanly by session (official result displayed ONCE per session, consistent pilot order!)
  const sessionGroups = useMemo(() => {
    const groups: Array<{
      sesion: SessionType;
      rows: ScoredPrediction[];
      maxPts: number;
    }> = [];

    for (const sesion of SESSION_VALUES) {
      const rows = visibleGpRows
        .filter((r) => r.sesion === sesion)
        .sort((a, b) => {
          const ia = pilotOrderIndex.get(a.uid) ?? 999;
          const ib = pilotOrderIndex.get(b.uid) ?? 999;
          if (ia !== ib) return ia - ib;
          return a.pilotCode.localeCompare(b.pilotCode);
        });
      if (rows.length === 0) continue;
      const scoredPts = rows.filter((r) => r.conResultado).map((r) => r.ptsTotal);
      const maxPts = scoredPts.length > 0 ? Math.max(...scoredPts) : 0;
      groups.push({ sesion, rows, maxPts });
    }
    return groups;
  }, [visibleGpRows, pilotOrderIndex]);

  const getHitState = (
    pick: string,
    idx: number,
    realTop5: string[],
    sesion: SessionType
  ): 'exact' | 'partial' | 'miss' => {
    const { partial } = getExactAndPartialPoints(sesion, season.year);
    if (realTop5[idx] && pick === realTop5[idx]) return 'exact';
    if (partial > 0 && realTop5.includes(pick)) return 'partial';
    return 'miss';
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: F1 Timing Tower Mundial */}
      <div className="lg:col-span-5">
        <div ref={leaderboardRef} className="f1-panel overflow-hidden">
          <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
            <span className="font-bold tracking-wider text-sm text-white leading-snug">
              {t('app_title')}
            </span>
            <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
              {league?.name} · {season.year}
            </span>
          </div>

          <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('world_title')}
            </h3>
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  leaderboardRef.current,
                  `clasificacion-${league?.id || 'f1'}`,
                  t('app_title')
                )
              }
              className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          </div>

          {ranking.length === 0 ? (
            <div className="p-10 text-center text-zinc-500 text-sm space-y-2">
              <Clock className="w-6 h-6 mx-auto opacity-50" />
              <p>{t('waiting_results')}</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              <div className="grid grid-cols-12 px-5 py-2 text-[10px] font-bold uppercase tracking-widest text-zinc-500 bg-[#0e0e13]">
                <div className="col-span-2">{t('col_rank')}</div>
                <div className="col-span-5">{t('col_pilot')}</div>
                <div className="col-span-2 text-right">{t('col_gap')}</div>
                <div className="col-span-3 text-right">{t('col_pts')}</div>
              </div>

              {ranking.map((row) => {
                const isMe = user?.uid === row.uid;
                const expanded = expandedUid === row.uid;
                return (
                  <div
                    key={row.uid}
                    className={isMe ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'}
                    style={isMe ? { boxShadow: 'inset 2px 0 0 #e10600' } : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedUid(expanded ? null : row.uid)}
                      className="w-full grid grid-cols-12 items-center px-5 py-3 text-left cursor-pointer"
                    >
                      <div className="col-span-2 flex items-center gap-1.5 font-mono-f1 text-xs font-bold">
                        {row.rank === 1 ? (
                          <Medal className="w-4 h-4 text-amber-400" />
                        ) : row.rank === 2 ? (
                          <Medal className="w-4 h-4 text-zinc-300" />
                        ) : row.rank === 3 ? (
                          <Medal className="w-4 h-4 text-amber-700" />
                        ) : (
                          <span className="text-zinc-400 pl-0.5">{row.rank}</span>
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
                          highlight={isMe}
                          size="sm"
                        />
                        {row.displayName && (
                          <span className="text-xs text-zinc-500 truncate hidden sm:inline">
                            {row.displayName.split(' ')[0]}
                          </span>
                        )}
                      </div>

                      <div className="col-span-2 text-right font-mono-f1 text-xs text-zinc-500">
                        {row.gapToLeader === 0 ? (
                          <span className="text-zinc-300">{t('leader_abbr')}</span>
                        ) : (
                          `-${row.gapToLeader}`
                        )}
                      </div>

                      <div className="col-span-3 flex items-center justify-end gap-1.5">
                        <span
                          className={`font-mono-f1 text-sm font-bold ${
                            row.rank === 1 ? 'text-[#e10600]' : 'text-white'
                          }`}
                        >
                          {row.total}
                        </span>
                        <span className="capture-hide text-zinc-600">
                          {expanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </span>
                      </div>
                    </button>

                    {expanded && (
                      <div className="px-5 py-2.5 bg-[#0b0b0e] border-t border-white/[0.05] text-[11px] flex flex-wrap gap-x-5 gap-y-1 font-mono-f1 text-zinc-400">
                        <span>
                          {t('tb_plenos')}: <strong className="text-white">{row.tbPlenos}</strong>
                        </span>
                        <span>
                          {t('tb_wins_race')}:{' '}
                          <strong className="text-white">{row.tbWinsRace}</strong>
                        </span>
                        <span>
                          {t('tb_wins_qs')}:{' '}
                          <strong className="text-white">
                            {row.tbWinsQuali}/{row.tbWinsSprint}
                          </strong>
                        </span>
                        <span>
                          MAZ: <strong className="text-amber-300">{row.tbMaz}</strong>
                        </span>
                        <span>
                          VR: <strong className="text-fuchsia-300">{row.tbVr}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right: Clean Session-Grouped GP Breakdown */}
      <div className="lg:col-span-7">
        <div ref={breakdownRef} className="f1-panel overflow-hidden">
          <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
            <span className="font-bold tracking-wider text-sm text-white leading-snug">
              {t('analysis_capture_prefix')} · {selectedGp.toUpperCase()}
            </span>
            <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
              {league?.name} · {season.year}
            </span>
          </div>

          <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
                {t('analysis_title')}
              </h3>
              <span className="text-[11px] text-zinc-500 flex items-center gap-2">
                <span className="text-emerald-400">● {t('hit_exact_legend')}</span>
                <span className="text-amber-400">◐ {t('hit_partial_legend')}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                shareOrDownloadElement(
                  breakdownRef.current,
                  `analisis-${selectedGp}`,
                  t('app_title')
                )
              }
              className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          </div>

          {/* GP selector + Scope toggle */}
          <div className="capture-hide px-5 py-3 border-b border-white/[0.06] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[#0e0e13]">
            <select
              value={selectedGp}
              onChange={(e) => setSelectedGp(e.target.value)}
              className="flex-1 bg-[#121217] border border-white/12 focus:border-white/30 rounded-md px-3 py-1.5 text-sm font-semibold text-white outline-none cursor-pointer"
            >
              {season.calendar.map((gp) => (
                <option key={gp} value={gp} className="bg-[#121217]">
                  {getGpFlag(gp)} {gp}
                </option>
              ))}
            </select>

            {user && (
              <div className="f1-segmented self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => setScope('me')}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    scope === 'me' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('scope_me')}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    scope === 'all' ? 'bg-white text-black' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('scope_all')}
                </button>
              </div>
            )}
          </div>

          {/* Compact Weekend Totals Strip (only in Everyone mode with scored results) */}
          {scope === 'all' && gpTotalsSummary.length > 1 && (
            <div className="px-5 py-2.5 border-b border-white/[0.06] bg-[#0b0b0e] flex items-center justify-between gap-3 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                {t('gp_total_label')}
              </span>
              <div className="flex items-center gap-4 flex-wrap">
                {gpTotalsSummary.map((item, idx) => (
                  <div key={item.uid} className="inline-flex items-center gap-1.5 text-xs">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: item.accentColor || '#e10600' }}
                    />
                    <span className="font-mono-f1 font-bold text-zinc-200">{item.code}</span>
                    <span
                      className={`font-mono-f1 font-bold ${
                        idx === 0 ? 'text-[#e10600]' : 'text-zinc-400'
                      }`}
                    >
                      {item.total}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {sessionGroups.length === 0 ? (
            <div className="py-14 px-6 text-center text-zinc-500 text-sm">
              {league?.parcFerme ? (
                <div className="space-y-2">
                  <Lock className="w-5 h-5 mx-auto opacity-60" />
                  <p>{t('no_data')}</p>
                </div>
              ) : (
                t('no_data')
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.1]">
              {sessionGroups.map(({ sesion, rows, maxPts }) => {
                const resKey = makeResultKey(selectedGp, sesion);
                const real = season.results[resKey];
                const isRace = sesion === 'Carrera';
                const realTop5 = real?.posiciones?.slice(0, 5) ?? [];

                return (
                  <section key={sesion} className="overflow-x-auto">
                    {/* Session Header Strip */}
                    <div className="px-5 py-2.5 bg-[#0e0e13] border-b border-white/[0.06] flex items-center justify-between gap-3">
                      <span className="text-xs font-bold uppercase tracking-[0.12em] text-white">
                        {translateSession(sesion)}
                      </span>
                      {!real && (
                        <span className="text-[11px] text-zinc-500">{t('waiting_results')}</span>
                      )}
                    </div>

                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 border-b border-white/[0.05]">
                          <th className="py-2 pl-5 pr-2 text-left w-20">{t('col_pilot')}</th>
                          <th className="py-2 px-1 text-center">{t('pos_1')}</th>
                          <th className="py-2 px-1 text-center">{t('pos_2')}</th>
                          <th className="py-2 px-1 text-center">{t('pos_3')}</th>
                          <th className="py-2 px-1 text-center">{t('pos_4')}</th>
                          <th className="py-2 px-1 text-center">{t('pos_5')}</th>
                          {isRace && (
                            <>
                              <th className="py-2 px-1 text-center text-fuchsia-400">VR</th>
                              <th className="py-2 px-1 text-center text-amber-400">MAZ</th>
                            </>
                          )}
                          <th className="py-2 pl-2 pr-5 text-right w-16">{t('col_pts')}</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-white/[0.05]">
                        {/* Official Result Row — shown ONCE per session, aligned directly above every player's picks! */}
                        {real && (
                          <tr className="bg-white/[0.03]">
                            <td className="py-2.5 pl-5 pr-2 text-left">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                                {t('result_label')}
                              </span>
                            </td>
                            {[0, 1, 2, 3, 4].map((idx) => (
                              <td key={idx} className="py-2.5 px-1 text-center">
                                <DriverBadge
                                  acronym={realTop5[idx]}
                                  driversMap={driversMap}
                                  size="sm"
                                />
                              </td>
                            ))}
                            {isRace && (
                              <>
                                <td className="py-2.5 px-1 text-center">
                                  <DriverBadge
                                    acronym={real.vueltaRapida}
                                    driversMap={driversMap}
                                    variant="vr"
                                    size="sm"
                                  />
                                </td>
                                <td className="py-2.5 px-1 text-center">
                                  <DriverBadge
                                    acronym={real.mazepin}
                                    driversMap={driversMap}
                                    variant="maz"
                                    size="sm"
                                  />
                                </td>
                              </>
                            )}
                            <td className="py-2.5 pl-2 pr-5 text-right font-mono-f1 text-[11px] text-zinc-600">
                              —
                            </td>
                          </tr>
                        )}

                        {/* Player Rows — consistent Championship order across every session */}
                        {rows.map((row) => {
                          const member = league?.members?.[row.uid];
                          const code = (member?.pilotCode ?? row.pilotCode).toUpperCase();
                          const isMe = user?.uid === row.uid;
                          const isSessionTop =
                            scope === 'all' &&
                            rows.length > 1 &&
                            row.conResultado &&
                            maxPts > 0 &&
                            row.ptsTotal === maxPts;
                          const picksArr = [row.p1, row.p2, row.p3, row.p4, row.p5];

                          return (
                            <tr
                              key={`${row.gp}-${row.sesion}-${row.uid}`}
                              className={isMe ? 'bg-white/[0.025]' : 'hover:bg-white/[0.015]'}
                            >
                              <td className="py-2.5 pl-5 pr-2 text-left">
                                <PilotCodeBadge
                                  code={code}
                                  accentColor={member?.accentColor}
                                  highlight={isMe}
                                  size="sm"
                                />
                              </td>

                              {picksArr.map((p, idx) => (
                                <td key={idx} className="py-2.5 px-1 text-center">
                                  <DriverBadge
                                    acronym={p}
                                    driversMap={driversMap}
                                    hitState={
                                      real ? getHitState(p, idx, realTop5, row.sesion) : 'neutral'
                                    }
                                    size="sm"
                                  />
                                </td>
                              ))}

                              {isRace && (
                                <>
                                  <td className="py-2.5 px-1 text-center">
                                    <DriverBadge
                                      acronym={row.vueltaRapida}
                                      driversMap={driversMap}
                                      variant="vr"
                                      hitState={
                                        real ? (row.ptsVr > 0 ? 'exact' : 'miss') : 'neutral'
                                      }
                                      size="sm"
                                    />
                                  </td>
                                  <td className="py-2.5 px-1 text-center">
                                    <DriverBadge
                                      acronym={row.mazepin}
                                      driversMap={driversMap}
                                      variant="maz"
                                      hitState={
                                        real ? (row.ptsMaz > 0 ? 'exact' : 'miss') : 'neutral'
                                      }
                                      size="sm"
                                    />
                                  </td>
                                </>
                              )}

                              <td className="py-2.5 pl-2 pr-5 text-right font-mono-f1 font-bold whitespace-nowrap">
                                {row.conResultado ? (
                                  <span
                                    className={isSessionTop ? 'text-[#e10600]' : 'text-zinc-200'}
                                  >
                                    {row.ptsTotal}
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-normal text-zinc-500">
                                    {t('status_pending')}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
