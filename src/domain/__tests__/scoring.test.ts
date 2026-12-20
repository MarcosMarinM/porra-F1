import { describe, expect, it } from 'vitest';
import {
  calculateSessionScore,
  computeAwards,
  computeEvolutionSeries,
  computeGlobalRanking,
  computeHeadToHead,
  computeHeatmapData,
  computeRanking,
  evaluateSimilarity,
  hasDuplicateTop5,
  scoreAllPredictions,
} from '../scoring';
import {
  canLeagueUseSimilarityRule,
  getEffectiveSimilarityLimit,
  getRecommendedSimilarityConfig,
  isValidPilotCode,
  makeResultKey,
} from '../constants';
import { DEFAULT_TRANSLATIONS, translateKey } from '../i18n';
import type { GlobalLeagueStandingDoc, PredictionEntry, SessionResult } from '../types';

describe('calculateSessionScore — reglamento exacto', () => {
  it('carrera: exactos (6), semiaciertos (2), vuelta rápida (1) y Mazepin (3)', () => {
    const bet = {
      sesion: 'Carrera' as const,
      p1: 'VER',
      p2: 'NOR',
      p3: 'LEC',
      p4: 'HAM',
      p5: 'PIA',
      vueltaRapida: 'VER',
      mazepin: 'SAI',
    };
    const result: SessionResult = {
      posiciones: ['VER', 'NOR', 'PIA', 'LEC', 'HAM', 'RUS'],
      vueltaRapida: 'VER',
      mazepin: 'SAI',
    };
    const pts = calculateSessionScore(bet, result);
    expect(pts).toEqual({ p1: 6, p2: 6, p3: 2, p4: 2, p5: 2, vr: 1, maz: 3, total: 22 });
  });

  it('clasificación: 3 exacto y 1 semiacierto, sin extras', () => {
    const pts = calculateSessionScore(
      {
        sesion: 'Clasificación',
        p1: 'VER',
        p2: 'LEC',
        p3: 'XXX',
        p4: 'HAM',
        p5: 'PIA',
        vueltaRapida: 'VER',
        mazepin: 'STR',
      },
      {
        posiciones: ['VER', 'NOR', 'PIA', 'LEC', 'HAM'],
        vueltaRapida: 'VER',
        mazepin: 'STR',
      }
    );
    expect(pts).toEqual({ p1: 3, p2: 1, p3: 0, p4: 1, p5: 1, vr: 0, maz: 0, total: 6 });
  });

  it('clasificación del esprint: 1 exacto y 0 semiaciertos', () => {
    const pts = calculateSessionScore(
      {
        sesion: 'Clasificación del esprint',
        p1: 'VER',
        p2: 'PIA',
        p3: 'LEC',
        p4: 'HAM',
        p5: 'RUS',
      },
      { posiciones: ['VER', 'NOR', 'PIA', 'LEC', 'HAM'] }
    );
    expect(pts).toEqual({ p1: 1, p2: 0, p3: 0, p4: 0, p5: 0, vr: 0, maz: 0, total: 1 });
  });

  it('esprint: 3 exacto y 1 semiacierto', () => {
    const pts = calculateSessionScore(
      {
        sesion: 'Esprint',
        p1: 'NOR',
        p2: 'VER',
        p3: 'LEC',
        p4: 'PIA',
        p5: 'RUS',
      },
      { posiciones: ['NOR', 'PIA', 'LEC', 'VER', 'HAM'] }
    );
    expect(pts.total).toBe(3 + 1 + 3 + 1 + 0);
  });

  it('reglamento histórico 2023: semiacierto en Carrera vale 3 pts, sin VR y respeta adjustment', () => {
    const pts = calculateSessionScore(
      {
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'ALO',
        p3: 'LEC',
        p4: 'SAI',
        p5: 'HAM',
        vueltaRapida: 'VER',
        mazepin: 'DEV',
        adjustment: -2,
      },
      {
        posiciones: ['VER', 'PER', 'ALO', 'SAI', 'HAM'],
        vueltaRapida: 'VER',
        mazepin: 'DEV',
      },
      2023
    );
    // p1=6, p2(ALO)=3, p3(LEC)=0, p4(SAI)=6, p5(HAM)=6, vr=0 (2023!), maz=3, adj=-2 => 22
    expect(pts.p2).toBe(3);
    expect(pts.vr).toBe(0);
    expect(pts.maz).toBe(3);
    expect(pts.total).toBe(22);
  });
});

describe('evaluateSimilarity — regla del 75 %', () => {
  const existingRace: PredictionEntry = {
    uid: 'u1',
    pilotCode: 'LUI',
    gp: 'Monaco Grand Prix',
    sesion: 'Carrera',
    p1: 'LEC',
    p2: 'NOR',
    p3: 'PIA',
    p4: 'VER',
    p5: 'HAM',
    vueltaRapida: 'NOR',
    mazepin: 'STR',
    submittedAt: '2026-05-24T10:00:00Z',
  };

  it('carrera: permite hasta 5/7 coincidencias y bloquea con 6/7', () => {
    const ok5 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Carrera',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'VER',
        p5: 'HAM',
        vueltaRapida: 'LEC',
        mazepin: 'ALB',
      },
      [existingRace]
    );
    expect(ok5.blocked).toBe(false);
    expect(ok5.worst?.matches).toBe(5);
    expect(ok5.worst?.maxAllowed).toBe(5);

    const blocked6 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Carrera',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'VER',
        p5: 'HAM',
        vueltaRapida: 'NOR',
        mazepin: 'ALB',
      },
      [existingRace]
    );
    expect(blocked6.blocked).toBe(true);
    expect(blocked6.worst?.matches).toBe(6);
  });

  it('clasificación: permite 3/5 y bloquea con 4/5', () => {
    const existingQuali: PredictionEntry = {
      ...existingRace,
      sesion: 'Clasificación',
      vueltaRapida: null,
      mazepin: null,
    };

    const ok3 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Clasificación',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'RUS',
        p5: 'ALO',
      },
      [existingQuali]
    );
    expect(ok3.blocked).toBe(false);

    const blocked4 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Clasificación',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'VER',
        p5: 'ALO',
      },
      [existingQuali]
    );
    expect(blocked4.blocked).toBe(true);
    expect(blocked4.worst?.matches).toBe(4);
    expect(blocked4.worst?.maxAllowed).toBe(3);
  });
});

describe('computeRanking — 7 criterios de desempate y ex-aequo', () => {
  it('desempata por plenos, victorias y bonus, y mantiene ex-aequo si todo coincide', () => {
    const bets: PredictionEntry[] = [
      // ANA: pleno en Carrera (30 pts)
      {
        uid: 'ana',
        pilotCode: 'ANA',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'LEC',
        p4: 'HAM',
        p5: 'PIA',
        vueltaRapida: 'RUS',
        mazepin: 'ALB',
        submittedAt: '2026-03-01T10:00:00Z',
      },
      // LUIS: 30 pts sumando GP1 (18) + GP2 (12) pero 0 plenos
      {
        uid: 'luis',
        pilotCode: 'LUI',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'LEC',
        p5: 'HAM',
        vueltaRapida: 'RUS',
        mazepin: 'ALB',
        submittedAt: '2026-03-01T10:00:00Z',
      },
      {
        uid: 'luis',
        pilotCode: 'LUI',
        gp: 'GP2',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'XXX',
        p4: 'YYY',
        p5: 'ZZZ',
        vueltaRapida: 'RUS',
        mazepin: 'ALB',
        submittedAt: '2026-03-08T10:00:00Z',
      },
      // CARLOS: idéntico a ANA -> ex-aequo #1
      {
        uid: 'carlos',
        pilotCode: 'CAR',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'LEC',
        p4: 'HAM',
        p5: 'PIA',
        vueltaRapida: 'RUS',
        mazepin: 'ALB',
        submittedAt: '2026-03-01T10:00:00Z',
      },
    ];

    const results: Record<string, SessionResult> = {
      [makeResultKey('GP1', 'Carrera')]: {
        posiciones: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'],
        vueltaRapida: 'VER',
        mazepin: 'STR',
      },
      [makeResultKey('GP2', 'Carrera')]: {
        posiciones: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'],
        vueltaRapida: 'VER',
        mazepin: 'STR',
      },
    };

    const scored = scoreAllPredictions(bets, results);
    const ranking = computeRanking(scored, undefined, ['GP1', 'GP2']);

    expect(ranking.map((r) => [r.pilotCode, r.total, r.rank])).toEqual([
      ['ANA', 30, 1],
      ['CAR', 30, 1],
      ['LUI', 30, 3],
    ]);
    expect(ranking[0].tbPlenos).toBe(1);
    expect(ranking[2].tbPlenos).toBe(0);
  });

  it('ignora sesiones sin resultado oficial', () => {
    const bets: PredictionEntry[] = [
      {
        uid: 'ana',
        pilotCode: 'ANA',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'LEC',
        p4: 'HAM',
        p5: 'PIA',
        vueltaRapida: 'VER',
        mazepin: 'STR',
        submittedAt: '2026-03-01T10:00:00Z',
      },
      {
        uid: 'ana',
        pilotCode: 'ANA',
        gp: 'GP2',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'LEC',
        p4: 'HAM',
        p5: 'PIA',
        submittedAt: '2026-03-08T10:00:00Z',
      },
    ];
    const results: Record<string, SessionResult> = {
      [makeResultKey('GP1', 'Carrera')]: {
        posiciones: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'],
        vueltaRapida: 'VER',
        mazepin: 'STR',
      },
    };
    const scored = scoreAllPredictions(bets, results);
    expect(scored[0].ptsTotal).toBe(34);
    expect(scored[1].conResultado).toBe(false);
    const ranking = computeRanking(scored);
    expect(ranking[0].total).toBe(34);
  });
});

describe('validaciones de piloto, premios, evolución, H2H y heatmap', () => {
  it('valida códigos de piloto de 3 letras mayúsculas (incluida Ñ) y detecta duplicados', () => {
    expect(isValidPilotCode('MRM')).toBe(true);
    expect(isValidPilotCode('AÑA')).toBe(true);
    expect(isValidPilotCode('ÑÑO')).toBe(true);
    expect(isValidPilotCode('mrm')).toBe(false);
    expect(isValidPilotCode('aÑa')).toBe(false);
    expect(isValidPilotCode('MR')).toBe(false);
    expect(isValidPilotCode('MR1')).toBe(false);
    expect(hasDuplicateTop5(['VER', 'NOR', 'LEC', 'VER', 'HAM'])).toBe(true);
    expect(hasDuplicateTop5(['VER', 'NOR', 'LEC', 'PIA', 'HAM'])).toBe(false);
  });

  it('calcula premios, evolución, cara a cara y heatmap sin errores', () => {
    const bets: PredictionEntry[] = [
      {
        uid: 'u1',
        pilotCode: 'MRM',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'NOR',
        p2: 'VER',
        p3: 'LEC',
        p4: 'PIA',
        p5: 'HAM',
        vueltaRapida: 'NOR',
        mazepin: 'STR',
        submittedAt: '2026-03-01T10:00:00Z',
      },
      {
        uid: 'u2',
        pilotCode: 'LUI',
        gp: 'GP1',
        sesion: 'Carrera',
        p1: 'VER',
        p2: 'NOR',
        p3: 'HAM',
        p4: 'LEC',
        p5: 'RUS',
        vueltaRapida: 'VER',
        mazepin: 'BOT',
        submittedAt: '2026-03-01T10:00:00Z',
      },
      {
        uid: 'u1',
        pilotCode: 'MRM',
        gp: 'GP2',
        sesion: 'Carrera',
        p1: 'NOR',
        p2: 'PIA',
        p3: 'LEC',
        p4: 'VER',
        p5: 'HAM',
        vueltaRapida: 'NOR',
        mazepin: 'STR',
        submittedAt: '2026-03-08T10:00:00Z',
      },
      {
        uid: 'u2',
        pilotCode: 'LUI',
        gp: 'GP2',
        sesion: 'Carrera',
        p1: 'ALO',
        p2: 'SAI',
        p3: 'ALB',
        p4: 'GAS',
        p5: 'OCO',
        vueltaRapida: 'ALO',
        mazepin: 'BOT',
        submittedAt: '2026-03-08T10:00:00Z',
      },
    ];
    const results: Record<string, SessionResult> = {
      [makeResultKey('GP1', 'Carrera')]: {
        posiciones: ['NOR', 'VER', 'LEC', 'PIA', 'HAM'],
        vueltaRapida: 'NOR',
        mazepin: 'STR',
      },
      [makeResultKey('GP2', 'Carrera')]: {
        posiciones: ['NOR', 'PIA', 'LEC', 'VER', 'HAM'],
        vueltaRapida: 'NOR',
        mazepin: 'STR',
      },
    };
    const scored = scoreAllPredictions(bets, results);
    const ranking = computeRanking(scored, undefined, ['GP1', 'GP2']);
    const awards = computeAwards(
      scored,
      bets,
      ranking,
      ['GP1', 'GP2'],
      undefined,
      (s) => s,
      { picks: 'apuestas', wins: 'victorias', sessions: 'sesiones', pts: 'pts' }
    );
    expect(awards.length).toBe(12);
    expect(awards.find((a) => a.id === 'hot_streak')?.winner).toContain('MRM');
    expect(awards.find((a) => a.id === 'bigmouth')?.winner).toContain('LUI');

    const evo = computeEvolutionSeries(scored, ['GP1', 'GP2']);
    expect(evo.cumulative).toHaveLength(2);
    expect(evo.cumulative[1].MRM).toBe(68);
    expect(evo.positions[1].MRM).toBe(1);

    const h2h = computeHeadToHead(scored, bets, 'u1', 'u2');
    expect(h2h.gpWinsA).toBe(2);
    expect(h2h.mazHitsA).toBe(2);

    const heat = computeHeatmapData(bets, 'all');
    expect(heat.pilots).toEqual(['LUI', 'MRM']);
    expect(heat.drivers.length).toBeGreaterThan(0);
  });

  it('computeGlobalRanking: deduplica usuarios en múltiples ligas y conserva siempre su mejor resultado', () => {
    const docs: GlobalLeagueStandingDoc[] = [
      {
        docId: '2026__liga-a',
        year: 2026,
        leagueId: 'liga-a',
        leagueName: 'Liga Privada A',
        visibility: 'private',
        updatedAt: '2026-06-01T00:00:00Z',
        rows: [
          {
            rank: 1,
            uid: 'uid_eva',
            pilotCode: 'EVA',
            total: 120,
            gapToLeader: 0,
            gapToAhead: 0,
            tbPlenos: 0,
            tbWinsRace: 1,
            tbWinsQuali: 0,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 1,
            tbVr: 0,
          },
          {
            rank: 2,
            uid: 'uid_mmm',
            pilotCode: 'MMM',
            total: 150,
            gapToLeader: 0,
            gapToAhead: 0,
            tbPlenos: 1,
            tbWinsRace: 2,
            tbWinsQuali: 1,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 1,
            tbVr: 1,
          },
        ],
      },
      {
        docId: '2026__liga-b',
        year: 2026,
        leagueId: 'liga-b',
        leagueName: 'Liga Pública Mundial',
        visibility: 'public',
        updatedAt: '2026-06-01T00:00:00Z',
        rows: [
          {
            rank: 1,
            uid: 'uid_eva',
            pilotCode: 'EVA',
            total: 185,
            gapToLeader: 0,
            gapToAhead: 0,
            tbPlenos: 2,
            tbWinsRace: 3,
            tbWinsQuali: 1,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 2,
            tbVr: 1,
          },
          {
            rank: 2,
            uid: 'uid_mmm',
            pilotCode: 'MMM',
            total: 150,
            gapToLeader: 35,
            gapToAhead: 35,
            tbPlenos: 2, // misma puntuación que en Liga A pero más plenos -> debe ganar Liga B!
            tbWinsRace: 1,
            tbWinsQuali: 0,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 0,
            tbVr: 0,
          },
          {
            rank: 3,
            uid: 'uid_ros',
            pilotCode: 'ROS',
            total: 185,
            gapToLeader: 0,
            gapToAhead: 0,
            tbPlenos: 2,
            tbWinsRace: 3,
            tbWinsQuali: 1,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 2,
            tbVr: 1,
          },
        ],
      },
    ];

    const globalRank = computeGlobalRanking(docs);
    expect(globalRank).toHaveLength(3);
    // EVA and ROS tie completely at 185 -> ex-aequo #1
    expect(globalRank.map((r) => [r.pilotCode, r.rank, r.total, r.bestLeagueId, r.leaguesCount])).toEqual([
      ['EVA', 1, 185, 'liga-b', 2],
      ['ROS', 1, 185, 'liga-b', 1],
      ['MMM', 3, 150, 'liga-b', 2],
    ]);
    expect(globalRank[2].tbPlenos).toBe(2);
    expect(globalRank[2].gapToLeader).toBe(35);

    // Also deduplicates legacy seat + real UID sharing the same globally unique pilotCode
    const mergedLegacy = computeGlobalRanking([
      ...docs,
      {
        docId: '2026__liga-c',
        year: 2026,
        leagueId: 'liga-c',
        leagueName: 'Liga C',
        visibility: 'public',
        updatedAt: '2026-04-02T00:00:00Z',
        rows: [
          {
            rank: 1,
            uid: 'legacy_eva',
            pilotCode: 'EVA',
            displayName: 'EVA',
            accentColor: '#e10600',
            total: 185,
            gapToLeader: 0,
            gapToAhead: 0,
            tbPlenos: 1,
            tbWinsRace: 2,
            tbWinsQuali: 0,
            tbWinsSprint: 0,
            tbWinsSq: 0,
            tbMaz: 1,
            tbVr: 1,
          },
        ],
      },
    ]);
    expect(mergedLegacy).toHaveLength(3);
    const evaRow = mergedLegacy.find((r) => r.pilotCode === 'EVA')!;
    expect(evaRow.uid).toBe('uid_eva');
    expect(evaRow.total).toBe(185);
    expect(evaRow.leaguesCount).toBe(3);
  });

  it('computeGlobalRanking (2027+): suma el mejor resultado en cada GP entre ligas (incluidos cambios de liga)', () => {
    const emptyTb = {
      tbPlenos: 0,
      tbWinsRace: 0,
      tbWinsQuali: 0,
      tbWinsSprint: 0,
      tbWinsSq: 0,
      tbMaz: 0,
      tbVr: 0,
    };
    const docs2027: GlobalLeagueStandingDoc[] = [
      {
        docId: '2027__liga-a',
        year: 2027,
        leagueId: 'liga-a',
        leagueName: 'Liga A',
        visibility: 'private',
        updatedAt: '2027-05-01T00:00:00Z',
        rows: [
          {
            rank: 1,
            uid: 'u_mmm',
            pilotCode: 'MMM',
            total: 40,
            gapToLeader: 0,
            gapToAhead: 0,
            ...emptyTb,
            tbPlenos: 1,
            gpStats: {
              'Australian Grand Prix': { ...emptyTb, total: 18 },
              'Chinese Grand Prix': { ...emptyTb, total: 22, tbPlenos: 1 },
            },
          },
          {
            rank: 2,
            uid: 'u_eva',
            pilotCode: 'EVA',
            total: 39,
            gapToLeader: 1,
            gapToAhead: 1,
            ...emptyTb,
            gpStats: {
              'Australian Grand Prix': { ...emptyTb, total: 15 },
              'Chinese Grand Prix': { ...emptyTb, total: 24 },
            },
          },
        ],
      },
      {
        docId: '2027__liga-b',
        year: 2027,
        leagueId: 'liga-b',
        leagueName: 'Liga B',
        visibility: 'public',
        updatedAt: '2027-05-01T00:00:00Z',
        rows: [
          // MMM se unió en la carrera 3: en Liga B solo tiene GP 3 y GP 4 (55 pts), pero en el global suma GP 1+2+3+4 = 95 pts
          {
            rank: 1,
            uid: 'u_mmm',
            pilotCode: 'MMM',
            total: 55,
            gapToLeader: 0,
            gapToAhead: 0,
            ...emptyTb,
            tbWinsRace: 1,
            gpStats: {
              'Japanese Grand Prix': { ...emptyTb, total: 30, tbWinsRace: 1 },
              'Bahrain Grand Prix': { ...emptyTb, total: 25 },
            },
          },
          // EVA jugó GP 1 y GP 2 en ambas ligas: en el global coge el mejor de cada GP (28 en Aus de Liga B + 24 en China de Liga A = 52 pts)
          {
            rank: 2,
            uid: 'u_eva',
            pilotCode: 'EVA',
            total: 38,
            gapToLeader: 17,
            gapToAhead: 17,
            ...emptyTb,
            gpStats: {
              'Australian Grand Prix': { ...emptyTb, total: 28 },
              'Chinese Grand Prix': { ...emptyTb, total: 10 },
            },
          },
        ],
      },
    ];

    const global2027 = computeGlobalRanking(docs2027, 2027);
    expect(global2027).toHaveLength(2);
    expect(global2027[0].pilotCode).toBe('MMM');
    expect(global2027[0].total).toBe(95);
    expect(global2027[0].tbPlenos).toBe(1);
    expect(global2027[0].tbWinsRace).toBe(1);
    expect(global2027[0].gpsCount).toBe(4);
    expect(global2027[0].leaguesCount).toBe(2);
    expect(global2027[0].bestLeagueId).toBe('liga-b');

    expect(global2027[1].pilotCode).toBe('EVA');
    expect(global2027[1].total).toBe(52);
    expect(global2027[1].gpsCount).toBe(2);
    expect(global2027[1].leaguesCount).toBe(2);

    // En <= 2026 sigue usando el modo clásico (mejor liga entera)
    const global2026 = computeGlobalRanking(docs2027, 2026);
    expect(global2026[0].pilotCode).toBe('MMM');
    expect(global2026[0].total).toBe(55);
    expect(global2026[1].total).toBe(39);
  });

  it('i18n: todas las claves tienen traducción en es, ca, ext, en e it con mismos placeholders, sin rayas y con comillas angulares', () => {
    const keys = Object.keys(DEFAULT_TRANSLATIONS).filter((k) => k !== '_config');
    expect(keys.length).toBeGreaterThan(200);

    for (const key of keys) {
      const entry = DEFAULT_TRANSLATIONS[key] as Record<string, string>;
      for (const langCode of ['es', 'ca', 'ext', 'en', 'it'] as const) {
        expect(entry[langCode]?.trim().length, `missing ${langCode} for ${key}`).toBeGreaterThan(0);
        expect(entry[langCode].includes('—'), `em-dash found in ${langCode}.${key}`).toBe(false);
      }
      for (const romance of ['es', 'ca', 'ext', 'it'] as const) {
        expect(entry[romance].includes('"'), `straight double quote in ${romance}.${key}`).toBe(false);
      }

      const placeholders = (s: string) =>
        Array.from(s.matchAll(/\{[a-zA-Z0-9_]+\}/g), (m) => m[0]).sort();
      expect(placeholders(entry.ca), `placeholder mismatch in ca for ${key}`).toEqual(
        placeholders(entry.es)
      );
      expect(placeholders(entry.ext), `placeholder mismatch in ext for ${key}`).toEqual(
        placeholders(entry.es)
      );
      expect(placeholders(entry.en), `placeholder mismatch in en for ${key}`).toEqual(
        placeholders(entry.es)
      );
      expect(placeholders(entry.it), `placeholder mismatch in it for ${key}`).toEqual(
        placeholders(entry.es)
      );
    }

    expect(translateKey(DEFAULT_TRANSLATIONS, 'global_title', 'ca', { year: 2028 })).toBe(
      'Classificació global · 2028'
    );
    expect(translateKey(DEFAULT_TRANSLATIONS, 'global_title', 'ext', { year: 2028 })).toBe(
      'Clasificación global · 2028'
    );
    expect(translateKey(DEFAULT_TRANSLATIONS, 'global_title', 'en', { year: 2028 })).toBe(
      'Global standings · 2028'
    );
    expect(translateKey(DEFAULT_TRANSLATIONS, 'global_title', 'it', { year: 2028 })).toBe(
      'Classifica globale · 2028'
    );
  });

  it('niveles discretos 100 % (sin clones), 60 % (estricto) y 0 (off)', () => {
    const existingRace: PredictionEntry = {
      uid: 'u1',
      pilotCode: 'LUI',
      gp: 'Monaco Grand Prix',
      sesion: 'Carrera',
      p1: 'LEC',
      p2: 'NOR',
      p3: 'PIA',
      p4: 'VER',
      p5: 'HAM',
      vueltaRapida: 'NOR',
      mazepin: 'STR',
      submittedAt: '2026-05-24T10:00:00Z',
    };
    const existingQuali: PredictionEntry = {
      ...existingRace,
      sesion: 'Clasificación',
      vueltaRapida: null,
      mazepin: null,
    };

    // 100 % (sin clones): permite 4/5 en clasificación y bloquea 5/5; permite 6/7 en carrera y bloquea 7/7
    const clone4of5 = evaluateSimilarity(
      { uid: 'u2', sesion: 'Clasificación', p1: 'LEC', p2: 'NOR', p3: 'PIA', p4: 'VER', p5: 'ALO' },
      [existingQuali],
      undefined,
      100
    );
    expect(clone4of5.blocked).toBe(false);
    expect(clone4of5.worst?.maxAllowed).toBe(4);

    const clone5of5 = evaluateSimilarity(
      { uid: 'u2', sesion: 'Clasificación', p1: 'LEC', p2: 'NOR', p3: 'PIA', p4: 'VER', p5: 'HAM' },
      [existingQuali],
      undefined,
      100
    );
    expect(clone5of5.blocked).toBe(true);

    const clone6of7 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Carrera',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'VER',
        p5: 'HAM',
        vueltaRapida: 'NOR',
        mazepin: 'ALB',
      },
      [existingRace],
      undefined,
      100
    );
    expect(clone6of7.blocked).toBe(false);
    expect(clone6of7.worst?.maxAllowed).toBe(6);

    const clone7of7 = evaluateSimilarity(
      { ...existingRace, uid: 'u2' },
      [existingRace],
      undefined,
      100
    );
    expect(clone7of7.blocked).toBe(true);

    // 60 % (estricto): permite 2/5 y bloquea 3/5 en clasificación; permite 4/7 y bloquea 5/7 en carrera
    const strict3of5 = evaluateSimilarity(
      { uid: 'u2', sesion: 'Clasificación', p1: 'LEC', p2: 'NOR', p3: 'PIA', p4: 'RUS', p5: 'ALO' },
      [existingQuali],
      undefined,
      60
    );
    expect(strict3of5.blocked).toBe(true);
    expect(strict3of5.worst?.maxAllowed).toBe(2);

    const strict5of7 = evaluateSimilarity(
      {
        uid: 'u2',
        sesion: 'Carrera',
        p1: 'LEC',
        p2: 'NOR',
        p3: 'PIA',
        p4: 'VER',
        p5: 'HAM',
        vueltaRapida: 'LEC',
        mazepin: 'ALB',
      },
      [existingRace],
      undefined,
      60
    );
    expect(strict5of7.blocked).toBe(true);
    expect(strict5of7.worst?.maxAllowed).toBe(4);

    // 0 (off): nunca bloquea incluso si es idéntica 7/7
    const off7of7 = evaluateSimilarity(
      { ...existingRace, uid: 'u2' },
      [existingRace],
      undefined,
      0
    );
    expect(off7of7.blocked).toBe(false);
    expect(off7of7.worst).toBeNull();
  });

  it('canLeagueUseSimilarityRule y recomendaciones dinámicas por participantes actuales', () => {
    expect(canLeagueUseSimilarityRule({ visibility: 'private', maxPlayers: 10, memberCount: 3 })).toBe(true);
    expect(canLeagueUseSimilarityRule({ visibility: 'private', maxPlayers: 10, memberCount: 10 })).toBe(true);
    expect(canLeagueUseSimilarityRule({ visibility: 'private', maxPlayers: 11, memberCount: 3 })).toBe(false);
    expect(canLeagueUseSimilarityRule({ visibility: 'private', maxPlayers: 10, memberCount: 11 })).toBe(false);
    expect(canLeagueUseSimilarityRule({ visibility: 'public', maxPlayers: null, memberCount: 3 })).toBe(false);

    // Backwards compatibility with legacy similarityRuleEnabled boolean
    expect(
      getEffectiveSimilarityLimit({ visibility: 'private', maxPlayers: 10, memberCount: 3, similarityRuleEnabled: true })
    ).toBe(75);
    expect(
      getEffectiveSimilarityLimit({ visibility: 'private', maxPlayers: 10, memberCount: 3, similarityRuleEnabled: false })
    ).toBe(0);
    expect(
      getEffectiveSimilarityLimit({ visibility: 'public', maxPlayers: null, memberCount: 3, similarityLimit: 75 })
    ).toBe(0);

    // Recommendations based on CURRENT members (not maxPlayers)
    expect(getRecommendedSimilarityConfig({ visibility: 'private', memberCount: 3, maxPlayers: 10 })).toEqual({
      limit: 75,
      tier: 'small_2_3',
    });
    expect(getRecommendedSimilarityConfig({ visibility: 'private', memberCount: 5, maxPlayers: 10 })).toEqual({
      limit: 75,
      tier: 'medium_4_5',
    });
    expect(getRecommendedSimilarityConfig({ visibility: 'private', memberCount: 7, maxPlayers: 10 })).toEqual({
      limit: 100,
      tier: 'large_6_10',
    });
    expect(getRecommendedSimilarityConfig({ visibility: 'public', memberCount: 3, maxPlayers: null })).toEqual({
      limit: 0,
      tier: 'public',
    });
  });
});
