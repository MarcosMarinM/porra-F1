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

  const gpRows = useMemo(() => {
    const filtered = scored.filter((s) => s.gp === selectedGp);
    const scoped = scope === 'me' && user ? filtered.filter((s) => s.uid === user.uid) : filtered;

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
                  `clasificacion-${league?.id || 'f1'}`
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
                          photoURL={row.photoURL}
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

      {/* Right: GP Breakdown */}
      <div className="lg:col-span-7">
        <div ref={breakdownRef} className="f1-panel overflow-hidden">
          <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
            <span className="font-bold tracking-wider text-sm text-white leading-snug">
              {t('analysis_capture_prefix')} · {selectedGp.toUpperCase()}
            </span>
            <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
              {league?.name}
            </span>
          </div>

          <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('analysis_title')}
            </h3>
            <button
              type="button"
              onClick={() => shareOrDownloadElement(breakdownRef.current, `analisis-${selectedGp}`)}
              className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          </div>

          <div className="capture-hide px-5 py-3.5 border-b border-white/[0.06] flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[#0e0e13]">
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

          {gpRows.length === 0 ? (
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
            <div className="divide-y divide-white/[0.06]">
              {gpRows.map((row) => {
                const resKey = makeResultKey(row.gp, row.sesion);
                const real = season.results[resKey];
                const member = league?.members?.[row.uid];
                const code = (member?.pilotCode ?? row.pilotCode).toUpperCase();
                const isMe = user?.uid === row.uid;
                const picksArr = [row.p1, row.p2, row.p3, row.p4, row.p5];

                return (
                  <div key={`${row.gp}-${row.sesion}-${row.uid}`} className="px-5 py-4 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2.5">
                        {scope === 'all' && (
                          <PilotCodeBadge
                            code={code}
                            accentColor={member?.accentColor}
                            highlight={isMe}
                            size="sm"
                          />
                        )}
                        <span className="text-sm font-bold text-white">
                          {translateSession(row.sesion)}
                        </span>
                      </div>
                      <span className="font-mono-f1 text-xs font-bold text-zinc-200">
                        {row.conResultado
                          ? `${row.ptsTotal} ${t('pts_suffix')}`
                          : t('status_pending')}
                      </span>
                    </div>

                    {real ? (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                              {t('result_label')}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {real.posiciones.slice(0, 5).map((d, i) => (
                                <DriverBadge key={i} acronym={d} driversMap={driversMap} size="sm" />
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mb-1.5">
                              {t('porra_label')} ·{' '}
                              <span className="text-emerald-400">● {t('hit_exact_legend')}</span>{' '}
                              <span className="text-amber-400">◐ {t('hit_partial_legend')}</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {picksArr.map((p, i) => (
                                <DriverBadge
                                  key={i}
                                  acronym={p}
                                  driversMap={driversMap}
                                  hitState={getHitState(
                                    p,
                                    i,
                                    real.posiciones.slice(0, 5),
                                    row.sesion
                                  )}
                                  size="sm"
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        {row.sesion === 'Carrera' && (
                          <div className="flex flex-wrap gap-5 pt-1 text-xs text-zinc-400">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-f1 font-bold text-fuchsia-400">VR</span>
                              <span>{t('real_abbr')}</span>
                              <DriverBadge
                                acronym={real.vueltaRapida}
                                driversMap={driversMap}
                                variant="vr"
                                size="sm"
                              />
                              <span>{t('pick_abbr')}</span>
                              <DriverBadge
                                acronym={row.vueltaRapida}
                                driversMap={driversMap}
                                variant="vr"
                                hitState={row.ptsVr > 0 ? 'exact' : 'miss'}
                                size="sm"
                              />
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono-f1 font-bold text-amber-400">MAZ</span>
                              <span>{t('real_abbr')}</span>
                              <DriverBadge
                                acronym={real.mazepin}
                                driversMap={driversMap}
                                variant="maz"
                                size="sm"
                              />
                              <span>{t('pick_abbr')}</span>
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
                        <p className="text-xs text-zinc-500">{t('waiting_results')}</p>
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
  );
};
