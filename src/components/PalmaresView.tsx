import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Calendar, Medal, Share2, Trophy } from 'lucide-react';
import { getAvailableYears, getCurrentRealYear } from '../domain/constants';
import type { TranslateFn } from '../domain/i18n';
import { computeRanking, scoreAllPredictions } from '../domain/scoring';
import type { League, RankingRow, SeasonData, SessionBetsDoc } from '../domain/types';
import { loadAllLeagueBets, loadSeason } from '../services/dataService';
import { shareOrDownloadElement } from '../utils/shareCapture';
import { PilotCodeBadge } from './DriverBadge';

interface PalmaresViewProps {
  league: League | null;
  activeYear: number;
  t: TranslateFn;
  onSelectYear: (year: number, goToTab?: 'standings' | 'submit') => void;
}

interface SeasonSummary {
  year: number;
  ranking: RankingRow[];
  totalSessions: number;
  gpCount: number;
  isFuture: boolean;
}

export const PalmaresView: React.FC<PalmaresViewProps> = ({
  league,
  activeYear,
  t,
  onSelectYear,
}) => {
  const captureRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [allBetsDocs, setAllBetsDocs] = useState<SessionBetsDoc[]>([]);
  const [seasonsMap, setSeasonsMap] = useState<Record<number, SeasonData>>({});

  const years = useMemo(() => getAvailableYears([activeYear]), [activeYear]);

  useEffect(() => {
    if (!league) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([
      loadAllLeagueBets(league.id),
      Promise.all(years.map((y) => loadSeason(y).then((s) => [y, s] as const))),
    ])
      .then(([docs, seasonPairs]) => {
        if (cancelled) return;
        setAllBetsDocs(docs);
        setSeasonsMap(Object.fromEntries(seasonPairs));
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [league?.id, years]);

  const { seasonSummaries, allTimeTable } = useMemo(() => {
    const aliases = league?.legacyAliases ?? {};
    const normalizeEntries = (docs: SessionBetsDoc[]) =>
      docs.flatMap((doc) =>
        Object.entries(doc.entries ?? {}).map(([k, entry]) => {
          const mappedUid = aliases[entry.uid] ?? aliases[k] ?? entry.uid;
          const member = league?.members?.[mappedUid];
          return mappedUid !== entry.uid
            ? { ...entry, uid: mappedUid, pilotCode: member?.pilotCode ?? entry.pilotCode }
            : entry;
        })
      );

    const summaries: SeasonSummary[] = [];
    const allTime = new Map<
      string,
      {
        uid: string;
        pilotCode: string;
        displayName?: string;
        accentColor?: string;
        photoURL?: string | null;
        titles: number;
        podiums: number;
        totalPoints: number;
        seasonsPlayed: number;
        bestSeasonPts: number;
        bestSeasonYear: number;
        raceWins: number;
        mazepins: number;
      }
    >();

    const currentRealYear = getCurrentRealYear();

    for (const yr of years) {
      const season = seasonsMap[yr];
      const yrDocs = allBetsDocs.filter((d) => d.year === yr);
      const yrBets = normalizeEntries(yrDocs);
      const scored = season ? scoreAllPredictions(yrBets, season.results, yr) : [];
      const ranking = season ? computeRanking(scored, league?.members, season.calendar) : [];
      const hasResults = season ? Object.keys(season.results || {}).length > 0 : false;
      const isFuture = !hasResults && yr > currentRealYear;

      summaries.push({
        year: yr,
        ranking,
        totalSessions: yrDocs.length,
        gpCount: season?.calendar.length ?? 0,
        isFuture,
      });

      if (ranking.length > 0) {
        for (const r of ranking) {
          const cur = allTime.get(r.uid) ?? {
            uid: r.uid,
            pilotCode: r.pilotCode,
            displayName: r.displayName,
            accentColor: r.accentColor,
            photoURL: r.photoURL,
            titles: 0,
            podiums: 0,
            totalPoints: 0,
            seasonsPlayed: 0,
            bestSeasonPts: 0,
            bestSeasonYear: yr,
            raceWins: 0,
            mazepins: 0,
          };
          if (r.rank === 1) cur.titles += 1;
          if (r.rank <= 3) cur.podiums += 1;
          cur.totalPoints += r.total;
          cur.seasonsPlayed += 1;
          cur.raceWins += r.tbWinsRace;
          cur.mazepins += r.tbMaz;
          if (r.total > cur.bestSeasonPts) {
            cur.bestSeasonPts = r.total;
            cur.bestSeasonYear = yr;
          }
          allTime.set(r.uid, cur);
        }
      }
    }

    const sortedAllTime = Array.from(allTime.values()).sort((a, b) => {
      if (b.titles !== a.titles) return b.titles - a.titles;
      return b.totalPoints - a.totalPoints;
    });

    return { seasonSummaries: summaries, allTimeTable: sortedAllTime };
  }, [allBetsDocs, seasonsMap, league, years]);

  if (!league) {
    return (
      <div className="f1-panel py-14 px-6 text-center text-sm text-zinc-500">
        {t('palmares_select_league')}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="f1-panel py-14 px-6 text-center text-sm text-zinc-400">
        {t('palmares_loading')}
      </div>
    );
  }

  const nextUpcoming = seasonSummaries.find((s) => s.isFuture && s.gpCount > 0);
  const completedSeasons = seasonSummaries.filter((s) => s.ranking.length > 0);

  return (
    <div className="space-y-8">
      {/* Upcoming Season Open Callout (dynamic for currentYear + 1) */}
      {nextUpcoming && (
        <div className="f1-panel px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-2 border-l-[#e10600]">
          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-[#e10600] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-white">
                {t('palmares_next_open_title', {
                  year: nextUpcoming.year,
                  count: nextUpcoming.gpCount,
                })}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">{t('palmares_next_open_desc')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectYear(nextUpcoming.year, 'submit')}
            className="shrink-0 px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
          >
            <span>{t('palmares_go_year', { year: nextUpcoming.year })}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Shareable Hall of Fame + Season-by-Season Palmares */}
      <div ref={captureRef} className="space-y-8">
        <div className="capture-only items-center justify-between gap-6 pb-3.5 border-b border-[#e10600]">
          <span className="font-bold tracking-wider text-sm text-white leading-snug">
            {t('tab_palmares').toUpperCase()} · {t('app_title')}
          </span>
          <span className="font-mono-f1 text-xs text-zinc-400 shrink-0 whitespace-nowrap">
            {league.name}
          </span>
        </div>

        {/* All-Time Hall of Fame Table */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
              {t('palmares_alltime_title', { league: league.name })}
            </h3>
            {allTimeTable.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  shareOrDownloadElement(
                    captureRef.current,
                    `palmares-${league.id}`,
                    t('app_title')
                  )
                }
                className="capture-hide inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{t('screenshot_btn')}</span>
              </button>
            )}
          </div>

        {allTimeTable.length === 0 ? (
          <div className="f1-panel py-12 px-6 text-center text-sm text-zinc-500">
            {t('palmares_empty')}
          </div>
        ) : (
          <div className="f1-panel overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 border-b border-white/[0.06] bg-[#0e0e13]">
                  <th className="py-2.5 pl-5 text-left">{t('col_rank')}</th>
                  <th className="py-2.5 text-left">{t('col_pilot')}</th>
                  <th className="py-2.5 text-center">{t('palmares_col_titles')}</th>
                  <th className="py-2.5 text-right">{t('palmares_col_total_pts')}</th>
                  <th className="py-2.5 text-right">{t('palmares_col_best_year')}</th>
                  <th className="py-2.5 text-right">{t('palmares_col_race_wins')}</th>
                  <th className="py-2.5 pr-5 text-right">{t('palmares_col_mazepins')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {allTimeTable.map((row, idx) => (
                  <tr key={row.uid} className="hover:bg-white/[0.02]">
                    <td className="py-3 pl-5 font-mono-f1 font-bold text-zinc-400">{idx + 1}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <PilotCodeBadge
                          code={row.pilotCode}
                          accentColor={row.accentColor}
                          photoURL={row.photoURL}
                          size="sm"
                        />
                        {row.displayName && (
                          <span className="text-zinc-400 hidden sm:inline">{row.displayName}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-center font-mono-f1 font-bold">
                      {row.titles > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Trophy className="w-3.5 h-3.5" />
                          {row.titles}
                        </span>
                      ) : (
                        <span className="text-zinc-600">0</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-mono-f1 text-sm font-bold text-white">
                      {row.totalPoints}
                    </td>
                    <td className="py-3 text-right font-mono-f1 text-zinc-300">
                      {row.bestSeasonPts}{' '}
                      <span className="text-zinc-500">({row.bestSeasonYear})</span>
                    </td>
                    <td className="py-3 text-right font-mono-f1 text-zinc-300">{row.raceWins}</td>
                    <td className="py-3 pr-5 text-right font-mono-f1 text-amber-300">
                      {row.mazepins}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Season-by-Season Champions List */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          {t('palmares_by_season', { count: completedSeasons.length })}
        </h3>

        <div className="f1-panel divide-y divide-white/[0.06]">
          {completedSeasons.map((s) => (
            <div
              key={s.year}
              className={`px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                s.year === activeYear ? 'bg-white/[0.03]' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <span className="font-mono-f1 text-xl font-bold text-white w-14">{s.year}</span>
                <div className="flex flex-wrap items-center gap-4">
                  {s.ranking.slice(0, 3).map((r) => (
                    <div key={r.uid} className="flex items-center gap-2">
                      <Medal
                        className={`w-4 h-4 ${
                          r.rank === 1
                            ? 'text-amber-400'
                            : r.rank === 2
                              ? 'text-zinc-300'
                              : 'text-amber-700'
                        }`}
                      />
                      <PilotCodeBadge
                        code={r.pilotCode}
                        accentColor={r.accentColor}
                        size="sm"
                      />
                      <span className="font-mono-f1 text-xs font-bold text-zinc-300">
                        {r.total} {t('pts_suffix')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectYear(s.year, 'standings')}
                className="capture-hide inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white self-start md:self-center cursor-pointer"
              >
                <span>{t('palmares_explore_year', { year: s.year })}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
      </div>
    </div>
  );
};
