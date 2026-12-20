import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Globe, Lock, Medal, Share2, Trophy } from 'lucide-react';
import { GLOBAL_BEST_GP_START_YEAR, MAX_LEAGUES_PER_USER } from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
import { computeGlobalRanking } from '../domain/scoring';
import type { GlobalLeagueStandingDoc, UserProfile } from '../domain/types';
import { shareOrDownloadElement } from '../utils/shareCapture';
import { PilotCodeBadge } from './DriverBadge';

interface GlobalStandingsViewProps {
  user: UserProfile | null;
  year: number;
  leagueStandings: GlobalLeagueStandingDoc[];
  t: TranslateFn;
  onInspectLeague?: (leagueId: string) => void;
}

export const GlobalStandingsView: React.FC<GlobalStandingsViewProps> = ({
  user,
  year,
  leagueStandings,
  t,
  onInspectLeague,
}) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const [expandedUid, setExpandedUid] = useState<string | null>(null);

  const globalRanking = useMemo(
    () => computeGlobalRanking(leagueStandings, year),
    [leagueStandings, year]
  );
  const usesBestPerGp = year >= GLOBAL_BEST_GP_START_YEAR;
  const leaguesCount = useMemo(
    () => leagueStandings.filter((d) => (d.rows?.length ?? 0) > 0).length,
    [leagueStandings]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <Globe className="w-6 h-6 text-[#e10600]" />
            <span>{t('global_title', { year })}</span>
          </h2>
          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
            {usesBestPerGp
              ? t('global_subtitle_gp', { max: MAX_LEAGUES_PER_USER })
              : t('global_subtitle')}
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-f1 text-zinc-400 shrink-0">
          <span>{t('global_summary_pilots', { count: globalRanking.length })}</span>
          <span className="text-zinc-700">·</span>
          <span>{t('global_summary_leagues', { count: leaguesCount })}</span>
        </div>
      </div>

      <div ref={captureRef} className="f1-panel overflow-hidden">
        <div className="capture-only items-center justify-between gap-6 pb-3.5 mb-3 border-b border-[#e10600]">
          <span className="font-bold tracking-wider text-sm text-white leading-snug">
            {t('global_capture_title', { year })}
          </span>
          <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
            {t('app_title')}
          </span>
        </div>

        <div className="f1-panel-header px-5 py-3.5 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
            {t('world_title')} · {year}
          </h3>
          {globalRanking.length > 0 && (
            <button
              type="button"
              onClick={() => shareOrDownloadElement(captureRef.current, `global-f1-${year}`)}
              className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{t('screenshot_btn')}</span>
            </button>
          )}
        </div>

        {globalRanking.length === 0 ? (
          <div className="py-14 px-6 text-center text-zinc-500 text-sm space-y-2">
            <Trophy className="w-6 h-6 mx-auto opacity-40" />
            <p>{t('global_empty', { year })}</p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            <div className="grid grid-cols-12 px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-zinc-500 bg-[#0e0e13]">
              <div className="col-span-2 sm:col-span-1">{t('col_rank')}</div>
              <div className="col-span-5 sm:col-span-4">{t('col_pilot')}</div>
              <div className="hidden sm:block sm:col-span-4">{t('global_col_best_league')}</div>
              <div className="col-span-2 sm:col-span-1 text-right">{t('col_gap')}</div>
              <div className="col-span-3 sm:col-span-2 text-right">{t('col_pts')}</div>
            </div>

            {globalRanking.map((row) => {
              const isMe = user?.uid === row.uid;
              const expanded = expandedUid === row.uid;
              return (
                <div
                  key={row.uid}
                  className={isMe ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedUid(expanded ? null : row.uid)}
                    className="w-full grid grid-cols-12 items-center px-5 py-3 text-left cursor-pointer gap-y-1"
                  >
                    <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 font-mono-f1 text-xs font-bold">
                      {row.rank === 1 ? (
                        <Medal className="w-4 h-4 text-amber-400" />
                      ) : row.rank === 2 ? (
                        <Medal className="w-4 h-4 text-zinc-300" />
                      ) : row.rank === 3 ? (
                        <Medal className="w-4 h-4 text-amber-700" />
                      ) : (
                        <span className="text-zinc-400 pl-0.5">{row.rank}</span>
                      )}
                    </div>

                    <div className="col-span-5 sm:col-span-4 flex items-center gap-2 min-w-0">
                      <PilotCodeBadge
                        code={row.pilotCode}
                        accentColor={row.accentColor}
                        photoURL={row.photoURL}
                        highlight={isMe}
                        size="sm"
                      />
                      {row.displayName && (
                        <span className="text-xs text-zinc-400 truncate hidden md:inline">
                          {row.displayName.split(' ')[0]}
                        </span>
                      )}
                    </div>

                    <div className="hidden sm:flex sm:col-span-4 items-center gap-2 min-w-0 pr-2">
                      {row.bestLeagueVisibility === 'public' ? (
                        <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      )}
                      {onInspectLeague ? (
                        <span
                          role="link"
                          tabIndex={0}
                          onClick={(e) => {
                            e.stopPropagation();
                            onInspectLeague(row.bestLeagueId);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.stopPropagation();
                              onInspectLeague(row.bestLeagueId);
                            }
                          }}
                          className="text-xs text-zinc-300 hover:text-white hover:underline truncate cursor-pointer"
                        >
                          {row.bestLeagueName}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-300 truncate">{row.bestLeagueName}</span>
                      )}
                      {row.leaguesCount > 1 && (
                        <span className="shrink-0 text-[10px] font-mono-f1 text-zinc-500 border border-white/10 rounded px-1.5 py-0.5">
                          {t('global_leagues_badge', { count: row.leaguesCount })}
                        </span>
                      )}
                    </div>

                    <div className="col-span-2 sm:col-span-1 text-right font-mono-f1 text-xs text-zinc-500">
                      {row.gapToLeader === 0 ? (
                        <span className="text-zinc-300">{t('leader_abbr')}</span>
                      ) : (
                        `-${row.gapToLeader}`
                      )}
                    </div>

                    <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1.5">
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
                    <div className="px-5 py-2.5 bg-[#0b0b0e] border-t border-white/[0.05] text-[11px] space-y-1.5">
                      <div className="sm:hidden text-zinc-400 flex items-center gap-1.5">
                        <span>{t('global_best_mark_note')}:</span>
                        <strong className="text-zinc-200">{row.bestLeagueName}</strong>
                        {row.leaguesCount > 1 && (
                          <span className="text-zinc-500">
                            ({t('global_leagues_badge', { count: row.leaguesCount })})
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono-f1 text-zinc-400">
                        {typeof row.gpsCount === 'number' && row.gpsCount > 0 && (
                          <span>
                            <strong className="text-zinc-200">
                              {t('global_gps_scored', { count: row.gpsCount })}
                            </strong>
                          </span>
                        )}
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
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
