import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Calendar, Medal, Trophy } from 'lucide-react';
import { AVAILABLE_YEARS } from '../domain/constants';
import { computeRanking, scoreAllPredictions } from '../domain/scoring';
import type { League, RankingRow, SeasonData, SessionBetsDoc } from '../domain/types';
import { loadAllLeagueBets, loadSeason } from '../services/dataService';
import { PilotCodeBadge } from './DriverBadge';

interface PalmaresViewProps {
  league: League | null;
  activeYear: number;
  onSelectYear: (year: number, goToTab?: 'standings' | 'submit') => void;
}

interface SeasonSummary {
  year: number;
  ranking: RankingRow[];
  totalSessions: number;
  isFuture: boolean;
}

export const PalmaresView: React.FC<PalmaresViewProps> = ({
  league,
  activeYear,
  onSelectYear,
}) => {
  const [loading, setLoading] = useState(true);
  const [allBetsDocs, setAllBetsDocs] = useState<SessionBetsDoc[]>([]);
  const [seasonsMap, setSeasonsMap] = useState<Record<number, SeasonData>>({});

  useEffect(() => {
    if (!league) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    Promise.all([
      loadAllLeagueBets(league.id),
      Promise.all(AVAILABLE_YEARS.map((y) => loadSeason(y).then((s) => [y, s] as const))),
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
  }, [league?.id]);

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

    for (const yr of AVAILABLE_YEARS) {
      const season = seasonsMap[yr];
      const yrDocs = allBetsDocs.filter((d) => d.year === yr);
      const yrBets = normalizeEntries(yrDocs);
      const scored = season ? scoreAllPredictions(yrBets, season.results, yr) : [];
      const ranking = season ? computeRanking(scored, league?.members, season.calendar) : [];
      const hasResults = season ? Object.keys(season.results || {}).length > 0 : false;
      const isFuture = !hasResults && yr >= 2027;

      summaries.push({
        year: yr,
        ranking,
        totalSessions: yrDocs.length,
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
  }, [allBetsDocs, seasonsMap, league]);

  if (!league) {
    return (
      <div className="f1-panel py-14 px-6 text-center text-sm text-zinc-500">
        Selecciona una liga para ver su palmarés histórico.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="f1-panel py-14 px-6 text-center text-sm text-zinc-400">
        Cargando historial completo de temporadas...
      </div>
    );
  }

  const future2027 = seasonSummaries.find((s) => s.year === 2027);
  const completedSeasons = seasonSummaries.filter((s) => s.ranking.length > 0);

  return (
    <div className="space-y-8">
      {/* 2027 Ready Banner */}
      {future2027 && (
        <div className="f1-panel px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-2 border-l-[#e10600]">
          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 text-[#e10600] shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-white">
                Temporada 2027 abierta · 24 Grandes Premios disponibles
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Calendario oficial de OpenF1 cargado (incluye Portugal, Turquía y 10 fines de semana
                al esprint). Ya puedes enviar tus pronósticos anticipados.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectYear(2027, 'submit')}
            className="shrink-0 px-4 py-2 rounded-md bg-[#e10600] hover:bg-[#c90500] text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-center cursor-pointer"
          >
            <span>Ir a 2027</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* All-Time Hall of Fame Table */}
      <section className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-400">
          Clasificación histórica acumulada · {league.name}
        </h3>

        {allTimeTable.length === 0 ? (
          <div className="f1-panel py-12 px-6 text-center text-sm text-zinc-500">
            Aún no hay temporadas puntuadas en esta liga.
          </div>
        ) : (
          <div className="f1-panel overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 border-b border-white/[0.06] bg-[#0e0e13]">
                  <th className="py-2.5 pl-5 text-left">#</th>
                  <th className="py-2.5 text-left">Piloto</th>
                  <th className="py-2.5 text-center">Títulos</th>
                  <th className="py-2.5 text-right">Pts totales</th>
                  <th className="py-2.5 text-right">Mejor año</th>
                  <th className="py-2.5 text-right">Vic. carrera</th>
                  <th className="py-2.5 pr-5 text-right">Mazepins</th>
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
          Palmarés por temporada ({completedSeasons.length})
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
                        {r.total} pts
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectYear(s.year, 'standings')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-300 hover:text-white self-start md:self-center cursor-pointer"
              >
                <span>Explorar {s.year}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
