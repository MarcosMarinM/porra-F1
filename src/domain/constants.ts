import type { DriverInfo, SessionType, SimilarityLimit } from './types';

export const SESSION_VALUES: SessionType[] = [
  'Clasificación del esprint',
  'Esprint',
  'Clasificación',
  'Carrera',
];

export const SESSION_SLUGS: Record<SessionType, string> = {
  'Clasificación del esprint': 'sprint-quali',
  Esprint: 'sprint',
  Clasificación: 'quali',
  Carrera: 'race',
};

export const SESSION_API_NAMES: Record<SessionType, string[]> = {
  Carrera: ['Race'],
  Clasificación: ['Qualifying'],
  Esprint: ['Sprint'],
  'Clasificación del esprint': ['Sprint Qualifying', 'Sprint Shootout'],
};

export const FALLBACK_CALENDAR_2026: string[] = [
  'Australian Grand Prix',
  'Chinese Grand Prix',
  'Japanese Grand Prix',
  'Bahrain Grand Prix',
  'Saudi Arabian Grand Prix',
  'Miami Grand Prix',
  'Canadian Grand Prix',
  'Monaco Grand Prix',
  'Barcelona Grand Prix',
  'Austrian Grand Prix',
  'British Grand Prix',
  'Belgian Grand Prix',
  'Hungarian Grand Prix',
  'Dutch Grand Prix',
  'Italian Grand Prix',
  'Spanish Grand Prix',
  'Azerbaijan Grand Prix',
  'Singapore Grand Prix',
  'United States Grand Prix',
  'Mexico City Grand Prix',
  'São Paulo Grand Prix',
  'Las Vegas Grand Prix',
  'Qatar Grand Prix',
  'Abu Dhabi Grand Prix',
];

export const FIRST_SEASON_YEAR = 2023;

export function getCurrentRealYear(): number {
  return new Date().getFullYear();
}

export function getAvailableYears(extraYears: number[] = []): number[] {
  const maxYear = Math.max(2027, getCurrentRealYear() + 1, ...extraYears);
  const set = new Set<number>();
  for (let yr = FIRST_SEASON_YEAR; yr <= maxYear; yr++) {
    set.add(yr);
  }
  for (const yr of extraYears) {
    if (yr >= FIRST_SEASON_YEAR) set.add(yr);
  }
  return Array.from(set).sort((a, b) => b - a);
}

export const AVAILABLE_YEARS: number[] = getAvailableYears();

export const GP_FLAGS: Record<string, string> = {
  'Australian Grand Prix': '🇦🇺',
  'Chinese Grand Prix': '🇨🇳',
  'Japanese Grand Prix': '🇯🇵',
  'Bahrain Grand Prix': '🇧🇭',
  'Saudi Arabian Grand Prix': '🇸🇦',
  'Miami Grand Prix': '🇺🇸',
  'Emilia Romagna Grand Prix': '🇮🇹',
  'Canadian Grand Prix': '🇨🇦',
  'Monaco Grand Prix': '🇲🇨',
  'Barcelona Grand Prix': '🇪🇸',
  'Portuguese Grand Prix': '🇵🇹',
  'Austrian Grand Prix': '🇦🇹',
  'British Grand Prix': '🇬🇧',
  'Belgian Grand Prix': '🇧🇪',
  'Hungarian Grand Prix': '🇭🇺',
  'Dutch Grand Prix': '🇳🇱',
  'Italian Grand Prix': '🇮🇹',
  'Spanish Grand Prix': '🇪🇸',
  'Azerbaijan Grand Prix': '🇦🇿',
  'Turkish Grand Prix': '🇹🇷',
  'Singapore Grand Prix': '🇸🇬',
  'United States Grand Prix': '🇺🇸',
  'Mexico City Grand Prix': '🇲🇽',
  'Mexican Grand Prix': '🇲🇽',
  'São Paulo Grand Prix': '🇧🇷',
  'Las Vegas Grand Prix': '🇺🇸',
  'Qatar Grand Prix': '🇶🇦',
  'Abu Dhabi Grand Prix': '🇦🇪',
};

export const FALLBACK_DRIVERS_2026: DriverInfo[] = [
  { acronym: 'NOR', fullName: 'Lando Norris', number: 1, teamName: 'McLaren', teamColour: '#F47600' },
  { acronym: 'PIA', fullName: 'Oscar Piastri', number: 81, teamName: 'McLaren', teamColour: '#F47600' },
  { acronym: 'LEC', fullName: 'Charles Leclerc', number: 16, teamName: 'Ferrari', teamColour: '#ED1131' },
  { acronym: 'HAM', fullName: 'Lewis Hamilton', number: 44, teamName: 'Ferrari', teamColour: '#ED1131' },
  { acronym: 'VER', fullName: 'Max Verstappen', number: 3, teamName: 'Red Bull Racing', teamColour: '#4781D7' },
  { acronym: 'HAD', fullName: 'Isack Hadjar', number: 6, teamName: 'Red Bull Racing', teamColour: '#4781D7' },
  { acronym: 'RUS', fullName: 'George Russell', number: 63, teamName: 'Mercedes', teamColour: '#00D7B6' },
  { acronym: 'ANT', fullName: 'Kimi Antonelli', number: 12, teamName: 'Mercedes', teamColour: '#00D7B6' },
  { acronym: 'ALO', fullName: 'Fernando Alonso', number: 14, teamName: 'Aston Martin', teamColour: '#229971' },
  { acronym: 'STR', fullName: 'Lance Stroll', number: 18, teamName: 'Aston Martin', teamColour: '#229971' },
  { acronym: 'SAI', fullName: 'Carlos Sainz', number: 55, teamName: 'Williams', teamColour: '#1868DB' },
  { acronym: 'ALB', fullName: 'Alexander Albon', number: 23, teamName: 'Williams', teamColour: '#1868DB' },
  { acronym: 'LAW', fullName: 'Liam Lawson', number: 30, teamName: 'Racing Bulls', teamColour: '#6C98FF' },
  { acronym: 'LIN', fullName: 'Arvid Lindblad', number: 41, teamName: 'Racing Bulls', teamColour: '#6C98FF' },
  { acronym: 'OCO', fullName: 'Esteban Ocon', number: 31, teamName: 'Haas F1 Team', teamColour: '#9C9FA2' },
  { acronym: 'BEA', fullName: 'Oliver Bearman', number: 87, teamName: 'Haas F1 Team', teamColour: '#9C9FA2' },
  { acronym: 'HUL', fullName: 'Nico Hülkenberg', number: 27, teamName: 'Audi', teamColour: '#F50537' },
  { acronym: 'BOR', fullName: 'Gabriel Bortoleto', number: 5, teamName: 'Audi', teamColour: '#F50537' },
  { acronym: 'GAS', fullName: 'Pierre Gasly', number: 10, teamName: 'Alpine', teamColour: '#00A1E8' },
  { acronym: 'COL', fullName: 'Franco Colapinto', number: 43, teamName: 'Alpine', teamColour: '#00A1E8' },
  { acronym: 'PER', fullName: 'Sergio Pérez', number: 11, teamName: 'Cadillac', teamColour: '#909090' },
  { acronym: 'BOT', fullName: 'Valtteri Bottas', number: 77, teamName: 'Cadillac', teamColour: '#909090' },
];

export const TEAM_COLOURS_2026: Record<string, string> = {
  ...Object.fromEntries(FALLBACK_DRIVERS_2026.map((d) => [d.acronym, d.teamColour])),
  // Historical 2023-2025 & 2027 driver fallback colours
  CAM: '#9C9FA2',
  TSU: '#6C98FF',
  RIC: '#6C98FF',
  DEV: '#6C98FF',
  DOO: '#00A1E8',
  SAR: '#1868DB',
  MAG: '#9C9FA2',
  ZHO: '#52E252',
};

// Overrides históricos exactos heredados de R/config.R
export const MAZEPIN_OVERRIDES_2026: Record<string, string> = {
  'Australian Grand Prix|Carrera': 'HAD',
  'Chinese Grand Prix|Carrera': 'STR',
  'Japanese Grand Prix|Carrera': 'BEA',
  'Miami Grand Prix|Carrera': 'GAS',
  'Canadian Grand Prix|Carrera': 'ALB',
  'Monaco Grand Prix|Carrera': 'VER',
  'Barcelona Grand Prix|Carrera': 'STR',
  'Austrian Grand Prix|Carrera': 'BOT',
  'British Grand Prix|Carrera': 'ALB',
  'Belgian Grand Prix|Carrera': 'RUS',
  'Hungarian Grand Prix|Carrera': 'BOT',
  'Dutch Grand Prix|Carrera': 'VER',
  'Italian Grand Prix|Carrera': 'LEC',
  'Spanish Grand Prix|Carrera': 'HAM',
  'Azerbaijan Grand Prix|Carrera': 'STR',
  'Bahrain Grand Prix|Carrera': 'BOT',
  'Singapore Grand Prix|Carrera': 'BOR',
  'United States Grand Prix|Carrera': 'BEA',
  'Mexico City Grand Prix|Carrera': 'STR',
  'São Paulo Grand Prix|Carrera': 'STR',
};

export const PILOT_ACCENT_PRESETS: string[] = [
  '#E10600', // F1 Red
  '#F47600', // Papaya
  '#00D7B6', // Petronas Teal
  '#4781D7', // Racing Blue
  '#229971', // British Racing Green
  '#BF00FF', // Purple Sector
  '#F5C518', // Podium Gold
  '#FF4D8D', // Neon Pink
  '#00A1E8', // Alpine Cyan
  '#A3E635', // Lime Telemetry
];

export const OFFICIAL_RULES_DOC_URL =
  'https://docs.google.com/document/d/1XuNS9K2AooqyzmXaK2OU8NinwDEwGaaYydkBTyCNrm4/edit?usp=sharing';

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeSessionDocId(year: number, gp: string, sesion: SessionType): string {
  return `${year}__${slugify(gp)}__${SESSION_SLUGS[sesion]}`;
}

export function makeResultKey(gp: string, sesion: SessionType): string {
  return `${gp.trim()}|${sesion.trim()}`;
}

export function getGpFlag(gp: string): string {
  return GP_FLAGS[gp] ?? '🏁';
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${out.slice(0, 3)}-${out.slice(3)}`;
}

export const MAX_PLAYERS_FOR_SIMILARITY_RULE = 10;

export const MAX_LEAGUES_PER_USER = 5;

export const GLOBAL_BEST_GP_START_YEAR = 2027;

export const SIMILARITY_LEVELS: SimilarityLimit[] = [0, 100, 75, 60];

export function canLeagueUseSimilarityRule(league: {
  visibility: 'private' | 'public';
  maxPlayers: number | null;
  memberCount?: number;
}): boolean {
  if (league.visibility !== 'private') return false;
  if (league.maxPlayers === null || league.maxPlayers > MAX_PLAYERS_FOR_SIMILARITY_RULE) {
    return false;
  }
  if (
    typeof league.memberCount === 'number' &&
    league.memberCount > MAX_PLAYERS_FOR_SIMILARITY_RULE
  ) {
    return false;
  }
  return true;
}

export function getSimilarityCaps(
  limit: SimilarityLimit
): { qualiMax: number; raceMax: number } | null {
  switch (limit) {
    case 100:
      return { qualiMax: 4, raceMax: 6 };
    case 75:
      return { qualiMax: 3, raceMax: 5 };
    case 60:
      return { qualiMax: 2, raceMax: 4 };
    default:
      return null;
  }
}

export function getEffectiveSimilarityLimit(league: {
  visibility: 'private' | 'public';
  maxPlayers: number | null;
  memberCount?: number;
  similarityRuleEnabled?: boolean;
  similarityLimit?: number | null;
}): SimilarityLimit {
  if (!canLeagueUseSimilarityRule(league)) return 0;
  if (
    league.similarityLimit === 0 ||
    league.similarityLimit === 60 ||
    league.similarityLimit === 75 ||
    league.similarityLimit === 100
  ) {
    return league.similarityLimit;
  }
  return league.similarityRuleEnabled === false ? 0 : 75;
}

export type SimilarityRecommendationTier =
  | 'public'
  | 'over_cap'
  | 'small_2_3'
  | 'medium_4_5'
  | 'large_6_10';

export function getRecommendedSimilarityConfig(input: {
  visibility: 'private' | 'public';
  memberCount: number;
  maxPlayers: number | null;
}): { limit: SimilarityLimit; tier: SimilarityRecommendationTier } {
  if (input.visibility === 'public') {
    return { limit: 0, tier: 'public' };
  }
  if (
    input.memberCount > MAX_PLAYERS_FOR_SIMILARITY_RULE ||
    (input.maxPlayers !== null && input.maxPlayers > MAX_PLAYERS_FOR_SIMILARITY_RULE)
  ) {
    return { limit: 0, tier: 'over_cap' };
  }
  if (input.memberCount >= 6) {
    return { limit: 100, tier: 'large_6_10' };
  }
  if (input.memberCount >= 4) {
    return { limit: 75, tier: 'medium_4_5' };
  }
  return { limit: 75, tier: 'small_2_3' };
}

export function isValidPilotCode(code: string): boolean {
  return /^[A-ZÑ]{3}$/.test(code);
}
