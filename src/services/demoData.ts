import {
  FALLBACK_CALENDAR_2026,
  FALLBACK_DRIVERS_2026,
  MAZEPIN_OVERRIDES_2026,
  makeResultKey,
  makeSessionDocId,
  slugify,
} from '../domain/constants';
import type {
  CalendarSession,
  League,
  SeasonData,
  SessionBetsDoc,
  SessionResult,
  UserProfile,
} from '../domain/types';

export function buildDemoSeason(year = 2026): SeasonData {
  const now = Date.now();
  const hour = 3600 * 1000;
  const day = 24 * hour;

  // 4 completed GPs + 1 live weekend GP (Quali in +5h, Race in +29h) + upcoming GPs
  const sessions: CalendarSession[] = [];
  const sprintGps = new Set([
    'Chinese Grand Prix',
    'Miami Grand Prix',
    'Canadian Grand Prix',
    'British Grand Prix',
    'Dutch Grand Prix',
    'Singapore Grand Prix',
  ]);

  FALLBACK_CALENDAR_2026.forEach((gp, idx) => {
    const gpSlug = slugify(gp);
    // idx 0..3 in the past, idx 4 is THIS weekend (Quali in +5h, Race in +29h), idx 5+ future
    const baseOffset =
      idx < 4
        ? -(4 - idx) * 14 * day
        : idx === 4
          ? 5 * hour
          : (idx - 4) * 14 * day;

    const addSes = (sesion: CalendarSession['sesion'], startMs: number, durHours: number) => {
      const startIso = new Date(startMs).toISOString();
      const endIso = new Date(startMs + durHours * hour).toISOString();
      sessions.push({
        id: makeSessionDocId(year, gp, sesion),
        year,
        gp,
        gpSlug,
        sesion,
        dateStartUtc: startIso,
        dateEndUtc: endIso,
        lockAtUtc: startIso,
      });
    };

    if (sprintGps.has(gp)) {
      addSes('Clasificación del esprint', now + baseOffset - 22 * hour, 1);
      addSes('Esprint', now + baseOffset - 4 * hour, 1);
    }
    addSes('Clasificación', now + baseOffset, 1);
    addSes('Carrera', now + baseOffset + 24 * hour, 2);
  });

  const results: Record<string, SessionResult> = {
    [makeResultKey('Australian Grand Prix', 'Clasificación')]: {
      posiciones: ['NOR', 'PIA', 'VER', 'RUS', 'LEC'],
      source: 'openf1',
    },
    [makeResultKey('Australian Grand Prix', 'Carrera')]: {
      posiciones: ['NOR', 'VER', 'RUS', 'ANT', 'ALB'],
      vueltaRapida: 'NOR',
      mazepin: MAZEPIN_OVERRIDES_2026['Australian Grand Prix|Carrera'],
      source: 'merged',
      overrideNote: 'Override histórico 2026 (HAD abandono vuelta 1)',
    },
    [makeResultKey('Chinese Grand Prix', 'Clasificación del esprint')]: {
      posiciones: ['HAM', 'VER', 'PIA', 'LEC', 'RUS'],
      source: 'openf1',
    },
    [makeResultKey('Chinese Grand Prix', 'Esprint')]: {
      posiciones: ['HAM', 'PIA', 'VER', 'RUS', 'LEC'],
      source: 'openf1',
    },
    [makeResultKey('Chinese Grand Prix', 'Clasificación')]: {
      posiciones: ['PIA', 'RUS', 'NOR', 'VER', 'HAM'],
      source: 'openf1',
    },
    [makeResultKey('Chinese Grand Prix', 'Carrera')]: {
      posiciones: ['PIA', 'NOR', 'RUS', 'VER', 'LEC'],
      vueltaRapida: 'NOR',
      mazepin: MAZEPIN_OVERRIDES_2026['Chinese Grand Prix|Carrera'],
      source: 'merged',
    },
    [makeResultKey('Japanese Grand Prix', 'Clasificación')]: {
      posiciones: ['VER', 'NOR', 'PIA', 'LEC', 'RUS'],
      source: 'openf1',
    },
    [makeResultKey('Japanese Grand Prix', 'Carrera')]: {
      posiciones: ['VER', 'NOR', 'PIA', 'LEC', 'RUS'],
      vueltaRapida: 'ANT',
      mazepin: MAZEPIN_OVERRIDES_2026['Japanese Grand Prix|Carrera'],
      source: 'merged',
    },
    [makeResultKey('Bahrain Grand Prix', 'Clasificación')]: {
      posiciones: ['PIA', 'RUS', 'LEC', 'ANT', 'GAS'],
      source: 'openf1',
    },
    [makeResultKey('Bahrain Grand Prix', 'Carrera')]: {
      posiciones: ['PIA', 'RUS', 'NOR', 'LEC', 'HAM'],
      vueltaRapida: 'PIA',
      mazepin: MAZEPIN_OVERRIDES_2026['Bahrain Grand Prix|Carrera'],
      source: 'merged',
    },
  };

  return {
    year,
    calendar: FALLBACK_CALENDAR_2026,
    sessions,
    drivers: FALLBACK_DRIVERS_2026,
    results,
    overrides: Object.fromEntries(
      Object.entries(MAZEPIN_OVERRIDES_2026).map(([k, maz]) => [
        k,
        {
          mazepin: maz,
          note: 'Override histórico 2026 (R/config.R)',
          updatedAt: new Date().toISOString(),
          updatedBy: 'MRM',
        },
      ])
    ),
    updatedAt: new Date().toISOString(),
  };
}

export const DEMO_USERS: Record<string, UserProfile> = {
  demo_mrm: {
    uid: 'demo_mrm',
    email: 'marcos@porra-f1.demo',
    displayName: 'Marcos Marín',
    photoURL: null,
    pilotCode: 'MRM',
    accentColor: '#E10600',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
    isSuperAdmin: true,
  },
  demo_ana: {
    uid: 'demo_ana',
    email: 'ana@porra-f1.demo',
    displayName: 'Ana Torres',
    photoURL: null,
    pilotCode: 'ANA',
    accentColor: '#00D7B6',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  },
  demo_lui: {
    uid: 'demo_lui',
    email: 'luis@porra-f1.demo',
    displayName: 'Luis Vega',
    photoURL: null,
    pilotCode: 'LUI',
    accentColor: '#F47600',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  },
  demo_car: {
    uid: 'demo_car',
    email: 'carlos@porra-f1.demo',
    displayName: 'Carlos Ruiz',
    photoURL: null,
    pilotCode: 'CAR',
    accentColor: '#4781D7',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  },
  demo_pau: {
    uid: 'demo_pau',
    email: 'paula@porra-f1.demo',
    displayName: 'Paula Gil',
    photoURL: null,
    pilotCode: 'PAU',
    accentColor: '#BF00FF',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  },
};

export function buildDemoLeagues(): League[] {
  const memberObj = (u: UserProfile, role: 'admin' | 'member') => ({
    uid: u.uid,
    pilotCode: u.pilotCode,
    displayName: u.displayName,
    photoURL: u.photoURL ?? null,
    accentColor: u.accentColor,
    joinedAt: u.createdAt,
    role,
  });

  return [
    {
      id: 'surrealist-2026',
      name: 'La Carrera Más Surrealist',
      description: 'Liga privada oficial de colegas. Parque Cerrado y regla del 75 % activos.',
      visibility: 'private',
      maxPlayers: 10,
      parcFerme: true,
      similarityRuleEnabled: true,
      allowGuestSpectators: true,
      inviteCode: 'SUR-26F',
      adminUid: 'demo_mrm',
      seasonYear: 2026,
      memberIds: ['demo_mrm', 'demo_ana', 'demo_lui', 'demo_car', 'demo_pau'],
      members: {
        demo_mrm: memberObj(DEMO_USERS.demo_mrm, 'admin'),
        demo_ana: memberObj(DEMO_USERS.demo_ana, 'member'),
        demo_lui: memberObj(DEMO_USERS.demo_lui, 'member'),
        demo_car: memberObj(DEMO_USERS.demo_car, 'member'),
        demo_pau: memberObj(DEMO_USERS.demo_pau, 'member'),
      },
      memberCount: 5,
      createdAt: '2026-03-01T10:00:00Z',
      updatedAt: '2026-03-01T10:00:00Z',
    },
    {
      id: 'paddock-mundial',
      name: 'Paddock Mundial Abierto',
      description: 'Liga pública global sin límite de pilotos. Porras abiertas a todo el mundo.',
      visibility: 'public',
      maxPlayers: null,
      parcFerme: false,
      similarityRuleEnabled: false,
      allowGuestSpectators: true,
      inviteCode: 'PUB-F1W',
      adminUid: 'demo_mrm',
      seasonYear: 2026,
      memberIds: ['demo_mrm', 'demo_ana', 'demo_lui'],
      members: {
        demo_mrm: memberObj(DEMO_USERS.demo_mrm, 'admin'),
        demo_ana: memberObj(DEMO_USERS.demo_ana, 'member'),
        demo_lui: memberObj(DEMO_USERS.demo_lui, 'member'),
      },
      memberCount: 3,
      createdAt: '2026-03-01T10:00:00Z',
      updatedAt: '2026-03-01T10:00:00Z',
    },
  ];
}

export function buildDemoSessionBets(season: SeasonData): Record<string, SessionBetsDoc[]> {
  const mk = (
    leagueId: string,
    gp: string,
    sesion: SessionBetsDoc['sesion'],
    entriesList: Array<{
      uid: string;
      p: [string, string, string, string, string];
      vr?: string;
      maz?: string;
    }>
  ): SessionBetsDoc => {
    const sessionId = makeSessionDocId(season.year, gp, sesion);
    const calSes = season.sessions.find((s) => s.id === sessionId);
    const entries: SessionBetsDoc['entries'] = {};
    for (const item of entriesList) {
      const u = DEMO_USERS[item.uid];
      entries[item.uid] = {
        uid: item.uid,
        pilotCode: u?.pilotCode ?? item.uid.slice(0, 3).toUpperCase(),
        gp,
        sesion,
        p1: item.p[0],
        p2: item.p[1],
        p3: item.p[2],
        p4: item.p[3],
        p5: item.p[4],
        vueltaRapida: sesion === 'Carrera' ? item.vr ?? null : null,
        mazepin: sesion === 'Carrera' ? item.maz ?? null : null,
        submittedAt: '2026-03-14T11:00:00Z',
      };
    }
    return {
      sessionId,
      leagueId,
      year: season.year,
      gp,
      sesion,
      lockAtUtc: calSes?.lockAtUtc ?? new Date().toISOString(),
      entries,
      updatedAt: new Date().toISOString(),
    };
  };

  const surrealistBets: SessionBetsDoc[] = [
    mk('surrealist-2026', 'Australian Grand Prix', 'Clasificación', [
      { uid: 'demo_mrm', p: ['NOR', 'PIA', 'VER', 'LEC', 'RUS'] },
      { uid: 'demo_ana', p: ['NOR', 'VER', 'PIA', 'RUS', 'HAM'] },
      { uid: 'demo_lui', p: ['VER', 'NOR', 'LEC', 'PIA', 'HAM'] },
      { uid: 'demo_car', p: ['LEC', 'NOR', 'HAM', 'VER', 'PIA'] },
      { uid: 'demo_pau', p: ['PIA', 'NOR', 'RUS', 'VER', 'ALO'] },
    ]),
    mk('surrealist-2026', 'Australian Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['NOR', 'VER', 'RUS', 'PIA', 'LEC'], vr: 'NOR', maz: 'HAD' },
      { uid: 'demo_ana', p: ['NOR', 'PIA', 'VER', 'RUS', 'ANT'], vr: 'VER', maz: 'STR' },
      { uid: 'demo_lui', p: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'], vr: 'NOR', maz: 'HAD' },
      { uid: 'demo_car', p: ['LEC', 'HAM', 'NOR', 'VER', 'RUS'], vr: 'LEC', maz: 'BOR' },
      { uid: 'demo_pau', p: ['PIA', 'NOR', 'VER', 'ANT', 'RUS'], vr: 'PIA', maz: 'BOT' },
    ]),
    mk('surrealist-2026', 'Chinese Grand Prix', 'Esprint', [
      { uid: 'demo_mrm', p: ['HAM', 'VER', 'PIA', 'NOR', 'LEC'] },
      { uid: 'demo_ana', p: ['PIA', 'HAM', 'VER', 'RUS', 'NOR'] },
      { uid: 'demo_lui', p: ['VER', 'NOR', 'PIA', 'HAM', 'LEC'] },
      { uid: 'demo_car', p: ['HAM', 'LEC', 'VER', 'NOR', 'RUS'] },
      { uid: 'demo_pau', p: ['NOR', 'PIA', 'HAM', 'RUS', 'VER'] },
    ]),
    mk('surrealist-2026', 'Chinese Grand Prix', 'Clasificación', [
      { uid: 'demo_mrm', p: ['PIA', 'NOR', 'RUS', 'VER', 'LEC'] },
      { uid: 'demo_ana', p: ['NOR', 'PIA', 'VER', 'RUS', 'HAM'] },
      { uid: 'demo_lui', p: ['VER', 'PIA', 'NOR', 'LEC', 'HAM'] },
      { uid: 'demo_car', p: ['HAM', 'LEC', 'NOR', 'PIA', 'VER'] },
      { uid: 'demo_pau', p: ['RUS', 'PIA', 'NOR', 'VER', 'ANT'] },
    ]),
    mk('surrealist-2026', 'Chinese Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['PIA', 'NOR', 'VER', 'RUS', 'LEC'], vr: 'NOR', maz: 'STR' },
      { uid: 'demo_ana', p: ['PIA', 'NOR', 'RUS', 'VER', 'HAM'], vr: 'PIA', maz: 'STR' },
      { uid: 'demo_lui', p: ['NOR', 'PIA', 'VER', 'LEC', 'HAM'], vr: 'NOR', maz: 'LAW' },
      { uid: 'demo_car', p: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'], vr: 'VER', maz: 'STR' },
      { uid: 'demo_pau', p: ['ALO', 'SAI', 'ALB', 'GAS', 'OCO'], vr: 'ALO', maz: 'BOT' },
    ]),
    mk('surrealist-2026', 'Japanese Grand Prix', 'Clasificación', [
      { uid: 'demo_mrm', p: ['VER', 'NOR', 'PIA', 'RUS', 'LEC'] },
      { uid: 'demo_ana', p: ['VER', 'PIA', 'NOR', 'LEC', 'RUS'] },
      { uid: 'demo_lui', p: ['NOR', 'VER', 'PIA', 'LEC', 'HAM'] },
      { uid: 'demo_car', p: ['LEC', 'VER', 'NOR', 'PIA', 'HAM'] },
      { uid: 'demo_pau', p: ['PIA', 'VER', 'NOR', 'RUS', 'ANT'] },
    ]),
    mk('surrealist-2026', 'Japanese Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['VER', 'NOR', 'PIA', 'LEC', 'RUS'], vr: 'VER', maz: 'BEA' },
      { uid: 'demo_ana', p: ['NOR', 'VER', 'PIA', 'RUS', 'LEC'], vr: 'ANT', maz: 'STR' },
      { uid: 'demo_lui', p: ['VER', 'PIA', 'NOR', 'LEC', 'HAM'], vr: 'NOR', maz: 'BEA' },
      { uid: 'demo_car', p: ['PIA', 'NOR', 'VER', 'HAM', 'LEC'], vr: 'PIA', maz: 'COL' },
      { uid: 'demo_pau', p: ['VER', 'RUS', 'NOR', 'PIA', 'ANT'], vr: 'ANT', maz: 'BOT' },
    ]),
    mk('surrealist-2026', 'Bahrain Grand Prix', 'Clasificación', [
      { uid: 'demo_mrm', p: ['PIA', 'NOR', 'RUS', 'LEC', 'VER'] },
      { uid: 'demo_ana', p: ['PIA', 'RUS', 'LEC', 'NOR', 'ANT'] },
      { uid: 'demo_lui', p: ['NOR', 'PIA', 'VER', 'LEC', 'RUS'] },
      { uid: 'demo_car', p: ['LEC', 'HAM', 'PIA', 'RUS', 'NOR'] },
      { uid: 'demo_pau', p: ['RUS', 'PIA', 'ANT', 'LEC', 'GAS'] },
    ]),
    mk('surrealist-2026', 'Bahrain Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['PIA', 'NOR', 'RUS', 'LEC', 'VER'], vr: 'PIA', maz: 'BOT' },
      { uid: 'demo_ana', p: ['PIA', 'RUS', 'NOR', 'LEC', 'HAM'], vr: 'PIA', maz: 'STR' },
      { uid: 'demo_lui', p: ['NOR', 'PIA', 'LEC', 'RUS', 'HAM'], vr: 'NOR', maz: 'BOT' },
      { uid: 'demo_car', p: ['HAM', 'LEC', 'PIA', 'NOR', 'RUS'], vr: 'LEC', maz: 'BOR' },
      { uid: 'demo_pau', p: ['RUS', 'PIA', 'ANT', 'NOR', 'LEC'], vr: 'RUS', maz: 'BOT' },
    ]),
    // Upcoming GP (Saudi Arabian Grand Prix) - ANA & LUI already submitted (Parc Fermé test!)
    mk('surrealist-2026', 'Saudi Arabian Grand Prix', 'Clasificación', [
      { uid: 'demo_ana', p: ['VER', 'PIA', 'NOR', 'LEC', 'RUS'] },
      { uid: 'demo_lui', p: ['PIA', 'VER', 'NOR', 'RUS', 'HAM'] },
    ]),
  ];

  const publicBets: SessionBetsDoc[] = [
    mk('paddock-mundial', 'Australian Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['NOR', 'VER', 'RUS', 'PIA', 'LEC'], vr: 'NOR', maz: 'HAD' },
      { uid: 'demo_ana', p: ['NOR', 'PIA', 'VER', 'RUS', 'ANT'], vr: 'VER', maz: 'STR' },
      { uid: 'demo_lui', p: ['VER', 'NOR', 'LEC', 'HAM', 'PIA'], vr: 'NOR', maz: 'HAD' },
    ]),
    mk('paddock-mundial', 'Bahrain Grand Prix', 'Carrera', [
      { uid: 'demo_mrm', p: ['PIA', 'RUS', 'NOR', 'LEC', 'HAM'], vr: 'PIA', maz: 'BOT' },
      { uid: 'demo_ana', p: ['PIA', 'NOR', 'RUS', 'LEC', 'VER'], vr: 'NOR', maz: 'STR' },
      { uid: 'demo_lui', p: ['NOR', 'PIA', 'VER', 'RUS', 'LEC'], vr: 'PIA', maz: 'BOT' },
    ]),
  ];

  return {
    'surrealist-2026': surrealistBets,
    'paddock-mundial': publicBets,
  };
}
