import { GLOBAL_BEST_GP_START_YEAR, SESSION_VALUES, getSimilarityCaps, makeResultKey } from './constants';
import type {
  AwardCardData,
  AwardPodiumEntry,
  GlobalLeagueStandingDoc,
  GlobalRankingRow,
  GpStandingEntry,
  HeadToHeadStats,
  LeagueMember,
  PredictionEntry,
  RankingRow,
  ScoreBreakdown,
  ScoredPrediction,
  SessionResult,
  SessionType,
  SimilarityLimit,
} from './types';

export function getExactAndPartialPoints(
  sesion: SessionType,
  year?: number
): {
  exact: number;
  partial: number;
} {
  switch (sesion) {
    case 'Carrera':
      // En 2023 el reglamento otorgaba 3 pts por semiacierto en Carrera (2 pts desde 2024)
      return { exact: 6, partial: year === 2023 ? 3 : 2 };
    case 'Clasificación':
      return { exact: 3, partial: 1 };
    case 'Esprint':
      return { exact: 3, partial: 1 };
    case 'Clasificación del esprint':
      return { exact: 1, partial: 0 };
    default:
      return { exact: 0, partial: 0 };
  }
}

export function calculateSessionScore(
  bet: Pick<
    PredictionEntry,
    'sesion' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'vueltaRapida' | 'mazepin' | 'adjustment'
  >,
  result: SessionResult,
  year?: number
): ScoreBreakdown {
  const { exact, partial } = getExactAndPartialPoints(bet.sesion, year);
  const userTop5 = [bet.p1, bet.p2, bet.p3, bet.p4, bet.p5];
  const realTop5 = (result.posiciones ?? []).slice(0, 5);
  const realTop5Set = new Set(realTop5.filter((d) => Boolean(d && d.trim())));

  const posPts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++) {
    const pick = (userTop5[i] ?? '').trim();
    const real = (realTop5[i] ?? '').trim();
    if (!pick) continue;
    if (real && pick === real) {
      posPts[i] = exact;
    } else if (realTop5Set.has(pick)) {
      posPts[i] = partial;
    }
  }

  let vr = 0;
  let maz = 0;
  if (bet.sesion === 'Carrera') {
    if (
      year !== 2023 &&
      bet.vueltaRapida &&
      result.vueltaRapida &&
      bet.vueltaRapida === result.vueltaRapida
    ) {
      vr = 1;
    }
    if (bet.mazepin && result.mazepin && bet.mazepin === result.mazepin) {
      maz = 3;
    }
  }

  const adj = typeof bet.adjustment === 'number' ? bet.adjustment : 0;
  const total = posPts[0] + posPts[1] + posPts[2] + posPts[3] + posPts[4] + vr + maz + adj;
  return {
    p1: posPts[0],
    p2: posPts[1],
    p3: posPts[2],
    p4: posPts[3],
    p5: posPts[4],
    vr,
    maz,
    adjustment: adj || undefined,
    total,
  };
}

export function scoreAllPredictions(
  bets: PredictionEntry[],
  resultsByKey: Record<string, SessionResult>,
  year?: number
): ScoredPrediction[] {
  return bets.map((bet) => {
    const key = makeResultKey(bet.gp, bet.sesion);
    const res = resultsByKey[key];
    if (!res || !res.posiciones || res.posiciones.length === 0) {
      return {
        ...bet,
        ptsP1: 0,
        ptsP2: 0,
        ptsP3: 0,
        ptsP4: 0,
        ptsP5: 0,
        ptsVr: 0,
        ptsMaz: 0,
        ptsAdj: bet.adjustment ?? 0,
        ptsTotal: 0,
        conResultado: false,
      };
    }
    const pts = calculateSessionScore(bet, res, year);
    return {
      ...bet,
      ptsP1: pts.p1,
      ptsP2: pts.p2,
      ptsP3: pts.p3,
      ptsP4: pts.p4,
      ptsP5: pts.p5,
      ptsVr: pts.vr,
      ptsMaz: pts.maz,
      ptsAdj: pts.adjustment ?? 0,
      ptsTotal: pts.total,
      conResultado: true,
    };
  });
}

/**
 * Discrete Anti-Copying Rule:
 *   - 0   (Off): no limit
 *   - 100 (No clones): max 4/5 in Quali/Sprint, 6/7 in Race (blocks identical 5/5 or 7/7)
 *   - 75  (Classic):   max 3/5 in Quali/Sprint, 5/7 in Race (blocks >=4/5 or >=6/7)
 *   - 60  (Strict):    max 2/5 in Quali/Sprint, 4/7 in Race (blocks >=3/5 or >=5/7)
 */
export function evaluateSimilarity(
  candidate: Pick<
    PredictionEntry,
    'uid' | 'sesion' | 'p1' | 'p2' | 'p3' | 'p4' | 'p5' | 'vueltaRapida' | 'mazepin'
  >,
  otherEntries: PredictionEntry[],
  members?: Record<string, LeagueMember>,
  limit: SimilarityLimit = 75
) {
  const caps = getSimilarityCaps(limit);
  if (!caps) {
    return {
      blocked: false,
      worst: null,
      conflicts: [],
      limit,
    };
  }
  const isRace = candidate.sesion === 'Carrera';
  const totalSlots = isRace ? 7 : 5;
  const maxAllowed = isRace ? caps.raceMax : caps.qualiMax;

  const conflicts = otherEntries
    .filter((o) => o.uid !== candidate.uid)
    .map((other) => {
      let matches = 0;
      if (candidate.p1 && other.p1 && candidate.p1 === other.p1) matches++;
      if (candidate.p2 && other.p2 && candidate.p2 === other.p2) matches++;
      if (candidate.p3 && other.p3 && candidate.p3 === other.p3) matches++;
      if (candidate.p4 && other.p4 && candidate.p4 === other.p4) matches++;
      if (candidate.p5 && other.p5 && candidate.p5 === other.p5) matches++;
      if (isRace) {
        if (
          candidate.vueltaRapida &&
          other.vueltaRapida &&
          candidate.vueltaRapida === other.vueltaRapida
        ) {
          matches++;
        }
        if (candidate.mazepin && other.mazepin && candidate.mazepin === other.mazepin) {
          matches++;
        }
      }
      const percent = Math.round((matches / totalSlots) * 100);
      return {
        againstUid: other.uid,
        againstCode: (members?.[other.uid]?.pilotCode ?? other.pilotCode).toUpperCase(),
        matches,
        totalSlots,
        maxAllowed,
        percent,
        blocked: matches > maxAllowed,
      };
    })
    .sort((a, b) => b.matches - a.matches);

  const worst = conflicts[0] ?? null;
  return {
    blocked: Boolean(worst?.blocked),
    worst,
    conflicts,
    limit,
  };
}

export function hasDuplicateTop5(picks: string[]): boolean {
  const clean = picks.map((p) => p.trim()).filter(Boolean);
  return new Set(clean).size !== clean.length;
}

/**
 * Championship ranking with all 7 official tie-breakers + ex-aequo support
 * Exact port of compute_ranking() from R/scoring.R:
 *   1. Total points
 *   2. Plenos in Carrera (all 5 positions exact = 6 pts each)
 *   3. Session wins in Carrera
 *   4. Session wins in Clasificación
 *   5. Session wins in Esprint
 *   6. Session wins in Clasificación del esprint
 *   7. Mazepin hits
 *   8. Vuelta rápida hits
 */
export function computeRanking(
  scored: ScoredPrediction[],
  members?: Record<string, LeagueMember>,
  calendar?: string[]
): RankingRow[] {
  const valid = scored.filter((s) => s.conResultado);
  if (valid.length === 0) return [];

  const coreRank = computeRankingCore(valid, members);

  // Compute rankDelta compared to standings before the latest scored GP
  if (calendar && calendar.length > 0) {
    const scoredGps = new Set(valid.map((v) => v.gp));
    const orderedScoredGps = calendar.filter((gp) => scoredGps.has(gp));
    if (orderedScoredGps.length >= 2) {
      const latestGp = orderedScoredGps[orderedScoredGps.length - 1];
      const prevScored = valid.filter((v) => v.gp !== latestGp);
      const prevRank = computeRankingCore(prevScored, members);
      const prevMap = new Map(prevRank.map((r) => [r.uid, r.rank]));
      for (const row of coreRank) {
        const oldRank = prevMap.get(row.uid);
        if (oldRank !== undefined) {
          row.rankDelta = oldRank - row.rank; // positive = moved UP
        }
      }
    }
  }

  return coreRank;
}

function computeRankingCore(
  valid: ScoredPrediction[],
  members?: Record<string, LeagueMember>
): RankingRow[] {
  const byUser = new Map<
    string,
    {
      uid: string;
      pilotCode: string;
      total: number;
      tbPlenos: number;
      tbWinsRace: number;
      tbWinsQuali: number;
      tbWinsSprint: number;
      tbWinsSq: number;
      tbMaz: number;
      tbVr: number;
      gpStats: Record<string, GpStandingEntry>;
    }
  >();

  const ensureUser = (uid: string, fallbackCode: string) => {
    let entry = byUser.get(uid);
    if (!entry) {
      entry = {
        uid,
        pilotCode: (members?.[uid]?.pilotCode ?? fallbackCode).toUpperCase(),
        total: 0,
        tbPlenos: 0,
        tbWinsRace: 0,
        tbWinsQuali: 0,
        tbWinsSprint: 0,
        tbWinsSq: 0,
        tbMaz: 0,
        tbVr: 0,
        gpStats: {},
      };
      byUser.set(uid, entry);
    }
    return entry;
  };

  const ensureGp = (u: { gpStats: Record<string, GpStandingEntry> }, gp: string): GpStandingEntry => {
    let g = u.gpStats[gp];
    if (!g) {
      g = {
        total: 0,
        tbPlenos: 0,
        tbWinsRace: 0,
        tbWinsQuali: 0,
        tbWinsSprint: 0,
        tbWinsSq: 0,
        tbMaz: 0,
        tbVr: 0,
      };
      u.gpStats[gp] = g;
    }
    return g;
  };

  // Group by (gp, sesion) to compute session winners
  const byEvent = new Map<string, ScoredPrediction[]>();

  for (const row of valid) {
    const u = ensureUser(row.uid, row.pilotCode);
    const g = ensureGp(u, row.gp);
    u.total += row.ptsTotal;
    g.total += row.ptsTotal;

    if (
      row.sesion === 'Carrera' &&
      row.ptsP1 === 6 &&
      row.ptsP2 === 6 &&
      row.ptsP3 === 6 &&
      row.ptsP4 === 6 &&
      row.ptsP5 === 6
    ) {
      u.tbPlenos += 1;
      g.tbPlenos += 1;
    }
    if (row.ptsMaz > 0) {
      u.tbMaz += 1;
      g.tbMaz += 1;
    }
    if (row.ptsVr > 0) {
      u.tbVr += 1;
      g.tbVr += 1;
    }

    const evKey = `${row.gp}||${row.sesion}`;
    const list = byEvent.get(evKey);
    if (list) list.push(row);
    else byEvent.set(evKey, [row]);
  }

  // Session winners (ties in max pts > 0 all count as session win, matching R/scoring.R)
  for (const rows of byEvent.values()) {
    const maxPts = Math.max(...rows.map((r) => r.ptsTotal));
    if (maxPts <= 0) continue;
    for (const r of rows) {
      if (r.ptsTotal === maxPts) {
        const u = ensureUser(r.uid, r.pilotCode);
        const g = ensureGp(u, r.gp);
        if (r.sesion === 'Carrera') {
          u.tbWinsRace += 1;
          g.tbWinsRace += 1;
        } else if (r.sesion === 'Clasificación') {
          u.tbWinsQuali += 1;
          g.tbWinsQuali += 1;
        } else if (r.sesion === 'Esprint') {
          u.tbWinsSprint += 1;
          g.tbWinsSprint += 1;
        } else if (r.sesion === 'Clasificación del esprint') {
          u.tbWinsSq += 1;
          g.tbWinsSq += 1;
        }
      }
    }
  }

  const sorted = Array.from(byUser.values()).sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    if (b.tbPlenos !== a.tbPlenos) return b.tbPlenos - a.tbPlenos;
    if (b.tbWinsRace !== a.tbWinsRace) return b.tbWinsRace - a.tbWinsRace;
    if (b.tbWinsQuali !== a.tbWinsQuali) return b.tbWinsQuali - a.tbWinsQuali;
    if (b.tbWinsSprint !== a.tbWinsSprint) return b.tbWinsSprint - a.tbWinsSprint;
    if (b.tbWinsSq !== a.tbWinsSq) return b.tbWinsSq - a.tbWinsSq;
    if (b.tbMaz !== a.tbMaz) return b.tbMaz - a.tbMaz;
    if (b.tbVr !== a.tbVr) return b.tbVr - a.tbVr;
    return a.pilotCode.localeCompare(b.pilotCode);
  });

  const leaderTotal = sorted[0]?.total ?? 0;
  const rows: RankingRow[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i];
    let rank = i + 1;
    if (i > 0) {
      const prev = sorted[i - 1];
      const exactTie =
        cur.total === prev.total &&
        cur.tbPlenos === prev.tbPlenos &&
        cur.tbWinsRace === prev.tbWinsRace &&
        cur.tbWinsQuali === prev.tbWinsQuali &&
        cur.tbWinsSprint === prev.tbWinsSprint &&
        cur.tbWinsSq === prev.tbWinsSq &&
        cur.tbMaz === prev.tbMaz &&
        cur.tbVr === prev.tbVr;
      if (exactTie) {
        rank = rows[i - 1].rank;
      }
    }
    const prevTotal = i > 0 ? sorted[i - 1].total : cur.total;
    const member = members?.[cur.uid];
    rows.push({
      rank,
      uid: cur.uid,
      pilotCode: cur.pilotCode,
      displayName: member?.displayName,
      accentColor: member?.accentColor,
      photoURL: member?.photoURL,
      total: cur.total,
      gapToLeader: leaderTotal - cur.total,
      gapToAhead: prevTotal - cur.total,
      tbPlenos: cur.tbPlenos,
      tbWinsRace: cur.tbWinsRace,
      tbWinsQuali: cur.tbWinsQuali,
      tbWinsSprint: cur.tbWinsSprint,
      tbWinsSq: cur.tbWinsSq,
      tbMaz: cur.tbMaz,
      tbVr: cur.tbVr,
      gpStats: cur.gpStats,
    });
  }

  return rows;
}

/**
 * Compares two RankingRow-like records using the official 7-level championship tie-breaker.
 * Negative return means `a` is better than `b`.
 */
export function compareRankingRows(
  a: Pick<
    RankingRow,
    | 'total'
    | 'tbPlenos'
    | 'tbWinsRace'
    | 'tbWinsQuali'
    | 'tbWinsSprint'
    | 'tbWinsSq'
    | 'tbMaz'
    | 'tbVr'
    | 'pilotCode'
  >,
  b: Pick<
    RankingRow,
    | 'total'
    | 'tbPlenos'
    | 'tbWinsRace'
    | 'tbWinsQuali'
    | 'tbWinsSprint'
    | 'tbWinsSq'
    | 'tbMaz'
    | 'tbVr'
    | 'pilotCode'
  >
): number {
  if (b.total !== a.total) return b.total - a.total;
  if (b.tbPlenos !== a.tbPlenos) return b.tbPlenos - a.tbPlenos;
  if (b.tbWinsRace !== a.tbWinsRace) return b.tbWinsRace - a.tbWinsRace;
  if (b.tbWinsQuali !== a.tbWinsQuali) return b.tbWinsQuali - a.tbWinsQuali;
  if (b.tbWinsSprint !== a.tbWinsSprint) return b.tbWinsSprint - a.tbWinsSprint;
  if (b.tbWinsSq !== a.tbWinsSq) return b.tbWinsSq - a.tbWinsSq;
  if (b.tbMaz !== a.tbMaz) return b.tbMaz - a.tbMaz;
  if (b.tbVr !== a.tbVr) return b.tbVr - a.tbVr;
  return a.pilotCode.localeCompare(b.pilotCode);
}

/**
 * Unified Global Leaderboard across ALL leagues for a season.
 * If the same user (`uid`) competes in multiple leagues, ALWAYS keeps their single BEST result
 * (determined by total points and the 7 official tie-breakers), and ranks all unique players
 * globally with ex-aequo support.
 */
function compareGpStats(a: GpStandingEntry, b: GpStandingEntry): number {
  if (b.total !== a.total) return b.total - a.total;
  if (b.tbPlenos !== a.tbPlenos) return b.tbPlenos - a.tbPlenos;
  if (b.tbWinsRace !== a.tbWinsRace) return b.tbWinsRace - a.tbWinsRace;
  if (b.tbWinsQuali !== a.tbWinsQuali) return b.tbWinsQuali - a.tbWinsQuali;
  if (b.tbWinsSprint !== a.tbWinsSprint) return b.tbWinsSprint - a.tbWinsSprint;
  if (b.tbWinsSq !== a.tbWinsSq) return b.tbWinsSq - a.tbWinsSq;
  if (b.tbMaz !== a.tbMaz) return b.tbMaz - a.tbMaz;
  if (b.tbVr !== a.tbVr) return b.tbVr - a.tbVr;
  return 0;
}

export function computeGlobalRanking(
  leagueStandings: GlobalLeagueStandingDoc[],
  year?: number
): GlobalRankingRow[] {
  const effectiveYear = year ?? leagueStandings[0]?.year ?? 0;
  const useBestPerGp = effectiveYear >= GLOBAL_BEST_GP_START_YEAR;

  type BestGpRecord = {
    stats: GpStandingEntry;
    leagueId: string;
    leagueName: string;
    leagueVisibility: GlobalLeagueStandingDoc['visibility'];
  };

  type Bucket = {
    row: RankingRow;
    bestLeagueId: string;
    bestLeagueName: string;
    bestLeagueVisibility: GlobalLeagueStandingDoc['visibility'];
    leagueIds: Set<string>;
    bestByGp: Map<string, BestGpRecord>;
  };

  const buckets: Bucket[] = [];
  const byUid = new Map<string, Bucket>();
  const byCode = new Map<string, Bucket>();

  for (const doc of leagueStandings) {
    for (const row of doc.rows ?? []) {
      if (!row || !row.uid) continue;
      const codeKey = (row.pilotCode || '').trim().toUpperCase();
      let bucket = byUid.get(row.uid) ?? (codeKey ? byCode.get(codeKey) : undefined);

      if (!bucket) {
        bucket = {
          row,
          bestLeagueId: doc.leagueId,
          bestLeagueName: doc.leagueName,
          bestLeagueVisibility: doc.visibility,
          leagueIds: new Set([doc.leagueId]),
          bestByGp: new Map(),
        };
        buckets.push(bucket);
        byUid.set(row.uid, bucket);
        if (codeKey) byCode.set(codeKey, bucket);
      } else {
        bucket.leagueIds.add(doc.leagueId);
        byUid.set(row.uid, bucket);
        if (codeKey) byCode.set(codeKey, bucket);

        const cmp = compareRankingRows(row, bucket.row);
        const existingIsLegacy = bucket.row.uid.startsWith('legacy_');
        const rowIsLegacy = row.uid.startsWith('legacy_');

        if (cmp < 0) {
          bucket.row =
            rowIsLegacy && !existingIsLegacy
              ? {
                  ...row,
                  uid: bucket.row.uid,
                  displayName: bucket.row.displayName,
                  accentColor: bucket.row.accentColor,
                }
              : row;
          bucket.bestLeagueId = doc.leagueId;
          bucket.bestLeagueName = doc.leagueName;
          bucket.bestLeagueVisibility = doc.visibility;
        } else if (existingIsLegacy && !rowIsLegacy) {
          bucket.row = {
            ...bucket.row,
            uid: row.uid,
            displayName: row.displayName,
            accentColor: row.accentColor,
          };
          if (cmp === 0) {
            bucket.bestLeagueId = doc.leagueId;
            bucket.bestLeagueName = doc.leagueName;
            bucket.bestLeagueVisibility = doc.visibility;
          }
        }
      }

      if (useBestPerGp && row.gpStats) {
        for (const [gp, stats] of Object.entries(row.gpStats)) {
          if (!stats) continue;
          const prev = bucket.bestByGp.get(gp);
          if (!prev || compareGpStats(stats, prev.stats) < 0) {
            bucket.bestByGp.set(gp, {
              stats,
              leagueId: doc.leagueId,
              leagueName: doc.leagueName,
              leagueVisibility: doc.visibility,
            });
          }
        }
      }
    }
  }

  // From 2027 onwards, sum each pilot's best GP result across their leagues
  if (useBestPerGp) {
    for (const bucket of buckets) {
      if (bucket.bestByGp.size === 0) continue;
      let total = 0;
      let tbPlenos = 0;
      let tbWinsRace = 0;
      let tbWinsQuali = 0;
      let tbWinsSprint = 0;
      let tbWinsSq = 0;
      let tbMaz = 0;
      let tbVr = 0;

      const contribByLeague = new Map<
        string,
        { pts: number; gps: number; name: string; visibility: GlobalLeagueStandingDoc['visibility'] }
      >();

      for (const rec of bucket.bestByGp.values()) {
        total += rec.stats.total;
        tbPlenos += rec.stats.tbPlenos;
        tbWinsRace += rec.stats.tbWinsRace;
        tbWinsQuali += rec.stats.tbWinsQuali;
        tbWinsSprint += rec.stats.tbWinsSprint;
        tbWinsSq += rec.stats.tbWinsSq;
        tbMaz += rec.stats.tbMaz;
        tbVr += rec.stats.tbVr;

        const c = contribByLeague.get(rec.leagueId);
        if (c) {
          c.pts += rec.stats.total;
          c.gps += 1;
        } else {
          contribByLeague.set(rec.leagueId, {
            pts: rec.stats.total,
            gps: 1,
            name: rec.leagueName,
            visibility: rec.leagueVisibility,
          });
        }
      }

      const topContrib = Array.from(contribByLeague.entries()).sort((a, b) => {
        if (b[1].pts !== a[1].pts) return b[1].pts - a[1].pts;
        if (b[1].gps !== a[1].gps) return b[1].gps - a[1].gps;
        return a[1].name.localeCompare(b[1].name);
      })[0];

      bucket.row = {
        ...bucket.row,
        total,
        tbPlenos,
        tbWinsRace,
        tbWinsQuali,
        tbWinsSprint,
        tbWinsSq,
        tbMaz,
        tbVr,
      };
      if (topContrib) {
        bucket.bestLeagueId = topContrib[0];
        bucket.bestLeagueName = topContrib[1].name;
        bucket.bestLeagueVisibility = topContrib[1].visibility;
      }
    }
  }

  const sorted = buckets.sort((a, b) => compareRankingRows(a.row, b.row));
  const leaderTotal = sorted[0]?.row.total ?? 0;
  const result: GlobalRankingRow[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    const cur = item.row;
    let rank = i + 1;
    if (i > 0) {
      const prev = sorted[i - 1].row;
      const exactTie =
        cur.total === prev.total &&
        cur.tbPlenos === prev.tbPlenos &&
        cur.tbWinsRace === prev.tbWinsRace &&
        cur.tbWinsQuali === prev.tbWinsQuali &&
        cur.tbWinsSprint === prev.tbWinsSprint &&
        cur.tbWinsSq === prev.tbWinsSq &&
        cur.tbMaz === prev.tbMaz &&
        cur.tbVr === prev.tbVr;
      if (exactTie) {
        rank = result[i - 1].rank;
      }
    }
    const prevTotal = i > 0 ? sorted[i - 1].row.total : cur.total;
    result.push({
      ...cur,
      rank,
      gapToLeader: leaderTotal - cur.total,
      gapToAhead: prevTotal - cur.total,
      bestLeagueId: item.bestLeagueId,
      bestLeagueName: item.bestLeagueName,
      bestLeagueVisibility: item.bestLeagueVisibility,
      leaguesCount: item.leagueIds.size,
      ...(item.bestByGp.size > 0 ? { gpsCount: item.bestByGp.size } : {}),
    });
  }

  return result;
}

export interface EvolutionPoint {
  gp: string;
  shortGp: string;
  [pilotCode: string]: number | string;
}

export function shortenGpName(gp: string): string {
  return gp
    .replace(/\s*Grand Prix$/i, '')
    .replace('United States', 'USA')
    .replace('Saudi Arabian', 'Saudi')
    .replace('Mexico City', 'Mexico');
}

export function computeEvolutionSeries(
  scored: ScoredPrediction[],
  calendar: string[],
  members?: Record<string, LeagueMember>
): {
  pilots: { uid: string; code: string; color: string }[];
  cumulative: EvolutionPoint[];
  gapToLeader: EvolutionPoint[];
  positions: EvolutionPoint[];
} {
  const valid = scored.filter((s) => s.conResultado);
  if (valid.length === 0) {
    return { pilots: [], cumulative: [], gapToLeader: [], positions: [] };
  }

  const gpsPresent = new Set(valid.map((v) => v.gp));
  const orderedGps = calendar.filter((gp) => gpsPresent.has(gp));
  if (orderedGps.length === 0) {
    return { pilots: [], cumulative: [], gapToLeader: [], positions: [] };
  }

  const uidSet = Array.from(new Set(valid.map((v) => v.uid)));
  const palette = [
    '#E10600', '#00D7B6', '#F47600', '#4781D7', '#F5C518',
    '#BF00FF', '#229971', '#FF4D8D', '#00A1E8', '#A3E635',
  ];

  const pilots = uidSet.map((uid, idx) => {
    const sample = valid.find((v) => v.uid === uid)!;
    const member = members?.[uid];
    return {
      uid,
      code: (member?.pilotCode ?? sample.pilotCode).toUpperCase(),
      color: member?.accentColor ?? palette[idx % palette.length],
    };
  });

  const runningTotals = new Map<string, number>(pilots.map((p) => [p.uid, 0]));
  const cumulative: EvolutionPoint[] = [];
  const gapToLeader: EvolutionPoint[] = [];
  const positions: EvolutionPoint[] = [];

  for (let gi = 0; gi < orderedGps.length; gi++) {
    const gp = orderedGps[gi];
    const shortGp = shortenGpName(gp);
    for (const p of pilots) {
      const gpPts = valid
        .filter((v) => v.gp === gp && v.uid === p.uid)
        .reduce((acc, r) => acc + r.ptsTotal, 0);
      runningTotals.set(p.uid, (runningTotals.get(p.uid) ?? 0) + gpPts);
    }

    const cumPoint: EvolutionPoint = { gp, shortGp };
    const gapPoint: EvolutionPoint = { gp, shortGp };
    const posPoint: EvolutionPoint = { gp, shortGp };

    const maxTotal = Math.max(...pilots.map((p) => runningTotals.get(p.uid) ?? 0));

    // Compute exact ranking up to this GP for position bump chart
    const allowedGps = new Set(orderedGps.slice(0, gi + 1));
    const rankSoFar = computeRankingCore(
      valid.filter((v) => allowedGps.has(v.gp)),
      members
    );
    const rankMap = new Map(rankSoFar.map((r) => [r.uid, r.rank]));

    for (const p of pilots) {
      const tot = runningTotals.get(p.uid) ?? 0;
      cumPoint[p.code] = tot;
      gapPoint[p.code] = tot - maxTotal; // 0 for leader, negative for chasers
      posPoint[p.code] = rankMap.get(p.uid) ?? pilots.length;
    }

    cumulative.push(cumPoint);
    gapToLeader.push(gapPoint);
    positions.push(posPoint);
  }

  return { pilots, cumulative, gapToLeader, positions };
}

function sampleStdDev(values: number[]): number {
  if (values.length < 2) return Number.POSITIVE_INFINITY;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const sumSq = values.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  return Math.sqrt(sumSq / (values.length - 1));
}

/**
 * All 12 Fun Awards (exact port of R/server.R lines 670-901) + Top-3 podium per award
 */
export function computeAwards(
  scored: ScoredPrediction[],
  allBets: PredictionEntry[],
  ranking: RankingRow[],
  calendar: string[],
  members: Record<string, LeagueMember> | undefined,
  translateSession: (s: SessionType) => string,
  labels: { picks: string; wins: string; sessions: string; pts: string }
): AwardCardData[] {
  const sc = scored.filter((s) => s.conResultado);
  if (sc.length === 0 || ranking.length === 0) return [];

  const rankByUid = new Map(ranking.map((r) => [r.uid, r.rank]));
  const fallbackCodeByUid = new Map<string, string>();
  for (const b of allBets) {
    if (!fallbackCodeByUid.has(b.uid) && b.pilotCode) fallbackCodeByUid.set(b.uid, b.pilotCode);
  }
  for (const s of sc) {
    if (!fallbackCodeByUid.has(s.uid) && s.pilotCode) fallbackCodeByUid.set(s.uid, s.pilotCode);
  }
  const codeOf = (uid: string, fallback?: string) =>
    (members?.[uid]?.pilotCode ?? fallback ?? fallbackCodeByUid.get(uid) ?? uid).toUpperCase();

  const sortWithRankTiebreak = <T extends { uid: string; value: number }>(
    items: T[],
    mode: 'max' | 'min',
    negativeAward = false
  ): T[] => {
    return [...items].sort((a, b) => {
      if (a.value !== b.value) {
        return mode === 'max' ? b.value - a.value : a.value - b.value;
      }
      const ra = rankByUid.get(a.uid) ?? 999;
      const rb = rankByUid.get(b.uid) ?? 999;
      // Positive award: higher championship rank (lower rank number) wins tie
      // Negative award: worse championship rank (higher rank number) "wins" tie
      return negativeAward ? rb - ra : ra - rb;
    });
  };

  const awards: AwardCardData[] = [];

  // Aggregate by (uid, gp)
  const byGpMap = new Map<string, { uid: string; code: string; gp: string; pts: number }>();
  for (const r of sc) {
    const k = `${r.uid}||${r.gp}`;
    const existing = byGpMap.get(k);
    if (existing) existing.pts += r.ptsTotal;
    else byGpMap.set(k, { uid: r.uid, code: codeOf(r.uid, r.pilotCode), gp: r.gp, pts: r.ptsTotal });
  }
  const byGp = Array.from(byGpMap.values());

  // 1. Oráculo — Best score in a single GP
  const oracleSorted = sortWithRankTiebreak(
    byGp.map((x) => ({ ...x, value: x.pts })),
    'max'
  );
  if (oracleSorted.length > 0) {
    const top = oracleSorted[0];
    awards.push({
      id: 'oracle',
      emoji: '🔮',
      nameKey: 'award_oracle',
      descKey: 'award_oracle_desc',
      winner: `${top.code} · ${top.gp} (${top.pts} ${labels.pts})`,
      podium: oracleSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${shortenGpName(x.gp)} · ${x.pts} ${labels.pts}`,
        value: x.pts,
      })),
    });
  }

  // 2. Francotirador — Most exact positions hit
  const exactMap = new Map<string, { uid: string; code: string; value: number }>();
  for (const r of sc) {
    const { exact } = getExactAndPartialPoints(r.sesion);
    let hits = 0;
    if (exact > 0) {
      if (r.ptsP1 === exact) hits++;
      if (r.ptsP2 === exact) hits++;
      if (r.ptsP3 === exact) hits++;
      if (r.ptsP4 === exact) hits++;
      if (r.ptsP5 === exact) hits++;
    }
    const prev = exactMap.get(r.uid);
    if (prev) prev.value += hits;
    else exactMap.set(r.uid, { uid: r.uid, code: codeOf(r.uid, r.pilotCode), value: hits });
  }
  const sniperSorted = sortWithRankTiebreak(Array.from(exactMap.values()), 'max');
  if (sniperSorted.length > 0) {
    const top = sniperSorted[0];
    awards.push({
      id: 'sniper',
      emoji: '🎯',
      nameKey: 'award_sniper',
      descKey: 'award_sniper_desc',
      winner: `${top.code} (${top.value})`,
      podium: sniperSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${x.value}`,
        value: x.value,
      })),
    });
  }

  // 3. Sesión estelar — Best single session score
  const starSorted = sortWithRankTiebreak(
    sc.map((r) => ({
      uid: r.uid,
      code: codeOf(r.uid, r.pilotCode),
      gp: r.gp,
      sesion: r.sesion,
      value: r.ptsTotal,
    })),
    'max'
  );
  if (starSorted.length > 0) {
    const top = starSorted[0];
    awards.push({
      id: 'star_session',
      emoji: '⭐',
      nameKey: 'award_star_session',
      descKey: 'award_star_session_desc',
      winner: `${top.code} · ${translateSession(top.sesion)} (${top.gp}, ${top.value} ${labels.pts})`,
      podium: starSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${translateSession(x.sesion)} · ${shortenGpName(x.gp)} (${x.value})`,
        value: x.value,
      })),
    });
  }

  // 4. GP para olvidar — Worst score in a GP (negative tie-break)
  const forgettableSorted = sortWithRankTiebreak(
    byGp.map((x) => ({ ...x, value: x.pts })),
    'min',
    true
  );
  if (forgettableSorted.length > 0) {
    const top = forgettableSorted[0];
    awards.push({
      id: 'forgettable',
      emoji: '💀',
      nameKey: 'award_forgettable',
      descKey: 'award_forgettable_desc',
      winner: `${top.code} · ${top.gp} (${top.pts} ${labels.pts})`,
      podium: forgettableSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${shortenGpName(x.gp)} · ${x.pts} ${labels.pts}`,
        value: x.pts,
      })),
    });
  }

  // 5. Rey Mazepin — Most Mazepin hits
  const mazMap = new Map<string, { uid: string; code: string; value: number }>();
  for (const r of sc) {
    const prev = mazMap.get(r.uid);
    const hit = r.ptsMaz > 0 ? 1 : 0;
    if (prev) prev.value += hit;
    else mazMap.set(r.uid, { uid: r.uid, code: codeOf(r.uid, r.pilotCode), value: hit });
  }
  const mazSorted = sortWithRankTiebreak(Array.from(mazMap.values()), 'max');
  if (mazSorted.length > 0) {
    const top = mazSorted[0];
    awards.push({
      id: 'mazepin_king',
      emoji: '🐢',
      nameKey: 'award_mazepin_king',
      descKey: 'award_mazepin_king_desc',
      winner: `${top.code} (${top.value})`,
      podium: mazSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${x.value}`,
        value: x.value,
      })),
    });
  }

  // 6. Piloto del pueblo — Most picked F1 driver across all bets
  const driverCounts = new Map<string, number>();
  for (const b of allBets) {
    for (const d of [b.p1, b.p2, b.p3, b.p4, b.p5]) {
      if (d && d.trim()) {
        driverCounts.set(d, (driverCounts.get(d) ?? 0) + 1);
      }
    }
  }
  const driversSorted = Array.from(driverCounts.entries()).sort((a, b) => b[1] - a[1]);
  if (driversSorted.length > 0) {
    const [topDriver, topCount] = driversSorted[0];
    awards.push({
      id: 'peoples_driver',
      emoji: '🏎️',
      nameKey: 'award_peoples_driver',
      descKey: 'award_peoples_driver_desc',
      winner: `${topDriver} (${topCount} ${labels.picks})`,
      podium: driversSorted.slice(0, 3).map(([drv, count]) => ({
        label: drv,
        detail: `${count} ${labels.picks}`,
        value: count,
      })),
    });
  }

  // 7. Bola de cristal — Most times getting ptsP1 > 0
  const p1Map = new Map<string, { uid: string; code: string; value: number }>();
  for (const r of sc) {
    if (r.ptsP1 > 0) {
      const prev = p1Map.get(r.uid);
      if (prev) prev.value += 1;
      else p1Map.set(r.uid, { uid: r.uid, code: codeOf(r.uid, r.pilotCode), value: 1 });
    }
  }
  const p1Sorted = sortWithRankTiebreak(Array.from(p1Map.values()), 'max');
  if (p1Sorted.length > 0) {
    const top = p1Sorted[0];
    awards.push({
      id: 'crystal_ball',
      emoji: '🎱',
      nameKey: 'award_crystal_ball',
      descKey: 'award_crystal_ball_desc',
      winner: `${top.code} (${top.value})`,
      podium: p1Sorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${x.value}`,
        value: x.value,
      })),
    });
  }

  // 8. Bocachancla — Most sessions with 0 points (negative tie-break)
  const zeroMap = new Map<string, { uid: string; code: string; value: number }>();
  for (const r of sc) {
    if (r.ptsTotal === 0) {
      const prev = zeroMap.get(r.uid);
      if (prev) prev.value += 1;
      else zeroMap.set(r.uid, { uid: r.uid, code: codeOf(r.uid, r.pilotCode), value: 1 });
    }
  }
  const zeroSorted = sortWithRankTiebreak(Array.from(zeroMap.values()), 'max', true);
  if (zeroSorted.length > 0) {
    const top = zeroSorted[0];
    awards.push({
      id: 'bigmouth',
      emoji: '🤫',
      nameKey: 'award_bigmouth',
      descKey: 'award_bigmouth_desc',
      winner: `${top.code} (${top.value})`,
      podium: zeroSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${x.value}`,
        value: x.value,
      })),
    });
  }

  // 9. Mr. Consistente — Lowest standard deviation of points per GP (requires >= 2 GPs)
  const uniqueGps = new Set(byGp.map((x) => x.gp));
  if (uniqueGps.size >= 2) {
    const ptsPerUser = new Map<string, { uid: string; code: string; pts: number[] }>();
    for (const x of byGp) {
      const prev = ptsPerUser.get(x.uid);
      if (prev) prev.pts.push(x.pts);
      else ptsPerUser.set(x.uid, { uid: x.uid, code: x.code, pts: [x.pts] });
    }
    const sdItems = Array.from(ptsPerUser.values())
      .filter((x) => x.pts.length >= 2)
      .map((x) => ({
        uid: x.uid,
        code: x.code,
        value: sampleStdDev(x.pts),
      }));
    const consistentSorted = sortWithRankTiebreak(sdItems, 'min');
    if (consistentSorted.length > 0) {
      const top = consistentSorted[0];
      awards.push({
        id: 'consistent',
        emoji: '🧘',
        nameKey: 'award_consistent',
        descKey: 'award_consistent_desc',
        winner: `${top.code} (σ = ${top.value.toFixed(1)})`,
        podium: consistentSorted.slice(0, 3).map((x) => ({
          uid: x.uid,
          label: x.code,
          detail: `σ = ${x.value.toFixed(1)}`,
          value: Number(x.value.toFixed(1)),
        })),
      });
    }
  }

  // 10. Borreguismo — Pair with most identical Top-5 predictions
  const uniqueUids = Array.from(new Set(allBets.map((b) => b.uid))).sort();
  if (uniqueUids.length >= 2) {
    const byUserEvent = new Map<string, Map<string, PredictionEntry>>();
    for (const b of allBets) {
      let map = byUserEvent.get(b.uid);
      if (!map) {
        map = new Map();
        byUserEvent.set(b.uid, map);
      }
      map.set(`${b.gp}||${b.sesion}`, b);
    }

    const pairs: { label: string; value: number }[] = [];
    for (let i = 0; i < uniqueUids.length; i++) {
      for (let j = i + 1; j < uniqueUids.length; j++) {
        const uidA = uniqueUids[i];
        const uidB = uniqueUids[j];
        const mapA = byUserEvent.get(uidA);
        const mapB = byUserEvent.get(uidB);
        if (!mapA || !mapB) continue;
        let coincidences = 0;
        let shared = 0;
        for (const [evKey, betA] of mapA.entries()) {
          const betB = mapB.get(evKey);
          if (!betB) continue;
          shared++;
          if (betA.p1 && betA.p1 === betB.p1) coincidences++;
          if (betA.p2 && betA.p2 === betB.p2) coincidences++;
          if (betA.p3 && betA.p3 === betB.p3) coincidences++;
          if (betA.p4 && betA.p4 === betB.p4) coincidences++;
          if (betA.p5 && betA.p5 === betB.p5) coincidences++;
        }
        if (shared > 0) {
          pairs.push({
            label: `${codeOf(uidA)} & ${codeOf(uidB)}`,
            value: coincidences,
          });
        }
      }
    }
    pairs.sort((a, b) => b.value - a.value);
    if (pairs.length > 0) {
      const top = pairs[0];
      awards.push({
        id: 'copycat',
        emoji: '🐑',
        nameKey: 'award_copycat',
        descKey: 'award_copycat_desc',
        winner: `${top.label} (${top.value})`,
        podium: pairs.slice(0, 3).map((x) => ({
          label: x.label,
          detail: `${x.value}`,
          value: x.value,
        })),
      });
    }
  }

  // 11. Rey del GP — Most GP victories (GP winner broken by championship rank)
  const gpWinCounts = new Map<string, { uid: string; code: string; value: number }>();
  const gpsGroup = new Map<string, { uid: string; code: string; value: number }[]>();
  for (const x of byGp) {
    const arr = gpsGroup.get(x.gp) ?? [];
    arr.push({ uid: x.uid, code: x.code, value: x.pts });
    gpsGroup.set(x.gp, arr);
  }
  for (const list of gpsGroup.values()) {
    const winner = sortWithRankTiebreak(list, 'max')[0];
    if (winner) {
      const prev = gpWinCounts.get(winner.uid);
      if (prev) prev.value += 1;
      else gpWinCounts.set(winner.uid, { uid: winner.uid, code: winner.code, value: 1 });
    }
  }
  const gpKingSorted = sortWithRankTiebreak(Array.from(gpWinCounts.values()), 'max');
  if (gpKingSorted.length > 0) {
    const top = gpKingSorted[0];
    awards.push({
      id: 'gp_king',
      emoji: '👑',
      nameKey: 'award_gp_king',
      descKey: 'award_gp_king_desc',
      winner: `${top.code} (${top.value} ${labels.wins})`,
      podium: gpKingSorted.slice(0, 3).map((x) => ({
        uid: x.uid,
        label: x.code,
        detail: `${x.value} ${labels.wins}`,
        value: x.value,
      })),
    });
  }

  // 12. Racha imparable — Longest consecutive session win streak (>= 2)
  const gpIndex = new Map(calendar.map((g, i) => [g, i]));
  const sesIndex = new Map(SESSION_VALUES.map((s, i) => [s, i]));
  const eventMap = new Map<string, { gp: string; sesion: SessionType; rows: ScoredPrediction[] }>();
  for (const r of sc) {
    const k = `${r.gp}||${r.sesion}`;
    const existing = eventMap.get(k);
    if (existing) existing.rows.push(r);
    else eventMap.set(k, { gp: r.gp, sesion: r.sesion, rows: [r] });
  }
  const orderedEvents = Array.from(eventMap.values()).sort((a, b) => {
    const ga = gpIndex.get(a.gp) ?? 999;
    const gb = gpIndex.get(b.gp) ?? 999;
    if (ga !== gb) return ga - gb;
    return (sesIndex.get(a.sesion) ?? 99) - (sesIndex.get(b.sesion) ?? 99);
  });

  const sessionWinners = orderedEvents.map((ev) => {
    const winner = sortWithRankTiebreak(
      ev.rows.map((r) => ({ uid: r.uid, value: r.ptsTotal })),
      'max'
    )[0];
    return winner.uid;
  });

  const allScoredUids = Array.from(new Set(sc.map((r) => r.uid)));
  const streakEntries = allScoredUids.map((uid) => {
    let cur = 0;
    let best = 0;
    for (const w of sessionWinners) {
      if (w === uid) {
        cur++;
        if (cur > best) best = cur;
      } else {
        cur = 0;
      }
    }
    return { uid, code: codeOf(uid), value: best };
  });
  const streakSorted = sortWithRankTiebreak(streakEntries, 'max').filter((x) => x.value >= 2);
  if (streakSorted.length > 0) {
    const top = streakSorted[0];
    const podium: AwardPodiumEntry[] = streakSorted.slice(0, 3).map((x) => ({
      uid: x.uid,
      label: x.code,
      detail: `${x.value} ${labels.sessions}`,
      value: x.value,
    }));
    awards.push({
      id: 'hot_streak',
      emoji: '🔥',
      nameKey: 'award_hot_streak',
      descKey: 'award_hot_streak_desc',
      winner: `${top.code} (${top.value} ${labels.sessions})`,
      podium,
    });
  }

  return awards;
}

export function computeHeadToHead(
  scored: ScoredPrediction[],
  allBets: PredictionEntry[],
  uidA: string,
  uidB: string,
  members?: Record<string, LeagueMember>
): HeadToHeadStats {
  const valid = scored.filter((s) => s.conResultado);
  const rowsA = valid.filter((r) => r.uid === uidA);
  const rowsB = valid.filter((r) => r.uid === uidB);

  const codeA = (members?.[uidA]?.pilotCode ?? rowsA[0]?.pilotCode ?? uidA).toUpperCase();
  const codeB = (members?.[uidB]?.pilotCode ?? rowsB[0]?.pilotCode ?? uidB).toUpperCase();
  const colorA = members?.[uidA]?.accentColor ?? '#E10600';
  const colorB = members?.[uidB]?.accentColor ?? '#00D7B6';

  const bySessionType: Record<SessionType, { a: number; b: number }> = {
    'Clasificación del esprint': { a: 0, b: 0 },
    Esprint: { a: 0, b: 0 },
    Clasificación: { a: 0, b: 0 },
    Carrera: { a: 0, b: 0 },
  };

  let totalPointsA = 0;
  let totalPointsB = 0;
  let exactHitsA = 0;
  let exactHitsB = 0;
  let p1HitsA = 0;
  let p1HitsB = 0;
  let mazHitsA = 0;
  let mazHitsB = 0;
  let vrHitsA = 0;
  let vrHitsB = 0;

  const gpPtsA = new Map<string, number>();
  const gpPtsB = new Map<string, number>();
  const sesPtsA = new Map<string, number>();
  const sesPtsB = new Map<string, number>();

  for (const r of rowsA) {
    totalPointsA += r.ptsTotal;
    bySessionType[r.sesion].a += r.ptsTotal;
    const { exact } = getExactAndPartialPoints(r.sesion);
    if (exact > 0) {
      for (const p of [r.ptsP1, r.ptsP2, r.ptsP3, r.ptsP4, r.ptsP5]) {
        if (p === exact) exactHitsA++;
      }
    }
    if (r.ptsP1 > 0) p1HitsA++;
    if (r.ptsMaz > 0) mazHitsA++;
    if (r.ptsVr > 0) vrHitsA++;
    gpPtsA.set(r.gp, (gpPtsA.get(r.gp) ?? 0) + r.ptsTotal);
    sesPtsA.set(`${r.gp}||${r.sesion}`, r.ptsTotal);
  }

  for (const r of rowsB) {
    totalPointsB += r.ptsTotal;
    bySessionType[r.sesion].b += r.ptsTotal;
    const { exact } = getExactAndPartialPoints(r.sesion);
    if (exact > 0) {
      for (const p of [r.ptsP1, r.ptsP2, r.ptsP3, r.ptsP4, r.ptsP5]) {
        if (p === exact) exactHitsB++;
      }
    }
    if (r.ptsP1 > 0) p1HitsB++;
    if (r.ptsMaz > 0) mazHitsB++;
    if (r.ptsVr > 0) vrHitsB++;
    gpPtsB.set(r.gp, (gpPtsB.get(r.gp) ?? 0) + r.ptsTotal);
    sesPtsB.set(`${r.gp}||${r.sesion}`, r.ptsTotal);
  }

  const allGps = new Set([...gpPtsA.keys(), ...gpPtsB.keys()]);
  let gpWinsA = 0;
  let gpWinsB = 0;
  let gpTies = 0;
  for (const gp of allGps) {
    const a = gpPtsA.get(gp) ?? 0;
    const b = gpPtsB.get(gp) ?? 0;
    if (a > b) gpWinsA++;
    else if (b > a) gpWinsB++;
    else gpTies++;
  }

  const allEvents = new Set([...sesPtsA.keys(), ...sesPtsB.keys()]);
  let sessionWinsA = 0;
  let sessionWinsB = 0;
  let sessionTies = 0;
  for (const ev of allEvents) {
    const a = sesPtsA.get(ev) ?? 0;
    const b = sesPtsB.get(ev) ?? 0;
    if (a > b) sessionWinsA++;
    else if (b > a) sessionWinsB++;
    else sessionTies++;
  }

  // Prediction overlap ("Borreguismo") across all shared sessions
  const betMapA = new Map<string, PredictionEntry>();
  const betMapB = new Map<string, PredictionEntry>();
  for (const b of allBets) {
    if (b.uid === uidA) betMapA.set(`${b.gp}||${b.sesion}`, b);
    if (b.uid === uidB) betMapB.set(`${b.gp}||${b.sesion}`, b);
  }
  let sharedSessions = 0;
  let overlapMatches = 0;
  for (const [evKey, betA] of betMapA.entries()) {
    const betB = betMapB.get(evKey);
    if (!betB) continue;
    sharedSessions++;
    if (betA.p1 && betA.p1 === betB.p1) overlapMatches++;
    if (betA.p2 && betA.p2 === betB.p2) overlapMatches++;
    if (betA.p3 && betA.p3 === betB.p3) overlapMatches++;
    if (betA.p4 && betA.p4 === betB.p4) overlapMatches++;
    if (betA.p5 && betA.p5 === betB.p5) overlapMatches++;
  }
  const overlapRate =
    sharedSessions > 0 ? Math.round((overlapMatches / (sharedSessions * 5)) * 100) : 0;

  return {
    pilotA: { uid: uidA, code: codeA, color: colorA },
    pilotB: { uid: uidB, code: codeB, color: colorB },
    totalPointsA,
    totalPointsB,
    gpWinsA,
    gpWinsB,
    gpTies,
    sessionWinsA,
    sessionWinsB,
    sessionTies,
    exactHitsA,
    exactHitsB,
    p1HitsA,
    p1HitsB,
    mazHitsA,
    mazHitsB,
    vrHitsA,
    vrHitsB,
    bySessionType,
    sharedSessions,
    overlapMatches,
    overlapRate,
  };
}

export function computeHeatmapData(
  bets: PredictionEntry[],
  sessionFilter: 'all' | SessionType,
  members?: Record<string, LeagueMember>
): {
  pilots: string[];
  drivers: string[];
  matrix: Record<string, Record<string, number>>;
  maxCount: number;
} {
  const filtered =
    sessionFilter === 'all' ? bets : bets.filter((b) => b.sesion === sessionFilter);

  const driverTotals = new Map<string, number>();
  const pilotSet = new Set<string>();
  const matrix: Record<string, Record<string, number>> = {};
  let maxCount = 0;

  for (const b of filtered) {
    const code = (members?.[b.uid]?.pilotCode ?? b.pilotCode).toUpperCase();
    pilotSet.add(code);
    if (!matrix[code]) matrix[code] = {};
    for (const d of [b.p1, b.p2, b.p3, b.p4, b.p5]) {
      if (!d || !d.trim()) continue;
      matrix[code][d] = (matrix[code][d] ?? 0) + 1;
      if (matrix[code][d] > maxCount) maxCount = matrix[code][d];
      driverTotals.set(d, (driverTotals.get(d) ?? 0) + 1);
    }
  }

  const drivers = Array.from(driverTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([drv]) => drv);

  const pilots = Array.from(pilotSet).sort();
  return { pilots, drivers, matrix, maxCount };
}
