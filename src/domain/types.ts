export type SessionType =
  | 'Clasificación del esprint'
  | 'Esprint'
  | 'Clasificación'
  | 'Carrera';

export type LeagueVisibility = 'private' | 'public';

export type SimilarityLimit = 0 | 60 | 75 | 100;

export interface DriverInfo {
  acronym: string;
  fullName: string;
  number: number;
  teamName: string;
  teamColour: string; // #RRGGBB
  headshotUrl?: string;
}

export interface CalendarSession {
  id: string; // `${year}__${gpSlug}__${sessionSlug}`
  year: number;
  gp: string;
  gpSlug: string;
  sesion: SessionType;
  sessionKey?: number;
  meetingKey?: number;
  dateStartUtc: string; // ISO string (this is also default lockAt!)
  dateEndUtc: string;   // ISO string
  lockAtUtc: string;    // ISO string (equals dateStartUtc unless admin extends)
  circuitShortName?: string;
  countryName?: string;
  countryCode?: string;
}

export interface SessionResult {
  posiciones: string[]; // ordered classified driver acronyms (top 5+ used)
  vueltaRapida?: string | null;
  mazepin?: string | null;
  syncedAt?: string;
  source?: 'openf1' | 'override' | 'merged';
  overrideNote?: string;
}

export interface ResultOverride {
  posiciones?: string[];
  vueltaRapida?: string | null;
  mazepin?: string | null;
  note?: string;
  updatedAt: string;
  updatedBy: string;
}

export interface SeasonData {
  year: number;
  calendar: string[]; // ordered GP names
  sessions: CalendarSession[];
  drivers: DriverInfo[];
  results: Record<string, SessionResult>; // keyed by sessionId (`${gp}|${sesion}`)
  overrides: Record<string, ResultOverride>; // keyed by `${gp}|${sesion}`
  updatedAt?: string;
  isFallback?: boolean; // true when Firestore does not yet have a synced doc for this year
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string | null;
  pilotCode: string; // 3 uppercase letters /^[A-ZÑ]{3}$/
  accentColor: string; // #RRGGBB
  createdAt: string;
  updatedAt: string;
  isSuperAdmin?: boolean;
}

export interface LeagueMember {
  uid: string;
  pilotCode: string;
  displayName: string;
  photoURL?: string | null;
  accentColor: string;
  joinedAt: string;
  role: 'admin' | 'member';
  isLegacy?: boolean;
  reservedEmail?: string;
}

export interface League {
  id: string;
  name: string;
  description: string;
  visibility: LeagueVisibility;
  maxPlayers: number | null; // null = infinite (public), number = cap (default 10 private)
  parcFerme: boolean;        // true = hide others' picks until date_start; false = open
  similarityRuleEnabled: boolean; // true when similarityLimit > 0 (kept for backwards compatibility)
  similarityLimit?: SimilarityLimit; // 0 = off, 100 = no clones, 75 = classic, 60 = strict
  allowGuestSpectators: boolean;
  inviteCode: string;        // e.g. "SUR-84K"
  adminUid: string;
  seasonYear: number;
  memberIds: string[];       // for fast Firestore `array-contains` query
  members: Record<string, LeagueMember>;
  memberCount: number;
  legacyAliases?: Record<string, string>; // maps legacyUid -> claimed Google uid
  createdAt: string;
  updatedAt: string;
}

export interface PredictionEntry {
  uid: string;
  pilotCode: string; // 3-letter pilot code snapshot
  gp: string;
  sesion: SessionType;
  p1: string;
  p2: string;
  p3: string;
  p4: string;
  p5: string;
  vueltaRapida?: string | null;
  mazepin?: string | null;
  submittedAt: string;
  adjustment?: number;
  adjustmentNote?: string;
}

export interface SessionBetsDoc {
  sessionId: string; // `${year}__${gpSlug}__${sessionSlug}`
  leagueId: string;
  year: number;
  gp: string;
  sesion: SessionType;
  lockAtUtc: string;
  entries: Record<string, PredictionEntry>;
  updatedAt: string;
}

export interface ScoreBreakdown {
  p1: number;
  p2: number;
  p3: number;
  p4: number;
  p5: number;
  vr: number;
  maz: number;
  adjustment?: number;
  total: number;
}

export interface ScoredPrediction extends PredictionEntry {
  ptsP1: number;
  ptsP2: number;
  ptsP3: number;
  ptsP4: number;
  ptsP5: number;
  ptsVr: number;
  ptsMaz: number;
  ptsAdj?: number;
  ptsTotal: number;
  conResultado: boolean;
}

export interface GpStandingEntry {
  total: number;
  tbPlenos: number;
  tbWinsRace: number;
  tbWinsQuali: number;
  tbWinsSprint: number;
  tbWinsSq: number;
  tbMaz: number;
  tbVr: number;
}

export interface RankingRow {
  rank: number;
  uid: string;
  pilotCode: string;
  displayName?: string;
  accentColor?: string;
  photoURL?: string | null;
  total: number;
  gapToLeader: number;
  gapToAhead: number;
  tbPlenos: number;
  tbWinsRace: number;
  tbWinsQuali: number;
  tbWinsSprint: number;
  tbWinsSq: number;
  tbMaz: number;
  tbVr: number;
  gpStats?: Record<string, GpStandingEntry>;
  rankDelta?: number; // vs previous GP (+2 means gained 2 places)
}

export interface GlobalLeagueStandingDoc {
  docId: string; // `${year}__${leagueId}`
  year: number;
  leagueId: string;
  leagueName: string;
  visibility: LeagueVisibility;
  rows: RankingRow[];
  updatedAt: string;
}

export interface GlobalRankingRow extends RankingRow {
  bestLeagueId: string;
  bestLeagueName: string;
  bestLeagueVisibility: LeagueVisibility;
  leaguesCount: number;
  gpsCount?: number;
}

export interface SimilarityConflict {
  againstUid: string;
  againstCode: string;
  matches: number;
  totalSlots: number;
  maxAllowed: number;
  percent: number;
  blocked: boolean;
}

export interface AwardPodiumEntry {
  label: string;
  detail: string;
  value: number;
  uid?: string;
}

export interface AwardCardData {
  id: string;
  emoji: string;
  nameKey: string;
  descKey: string;
  winner: string;
  podium: AwardPodiumEntry[];
}

export interface HeadToHeadStats {
  pilotA: { uid: string; code: string; color: string };
  pilotB: { uid: string; code: string; color: string };
  totalPointsA: number;
  totalPointsB: number;
  gpWinsA: number;
  gpWinsB: number;
  gpTies: number;
  sessionWinsA: number;
  sessionWinsB: number;
  sessionTies: number;
  exactHitsA: number;
  exactHitsB: number;
  p1HitsA: number;
  p1HitsB: number;
  mazHitsA: number;
  mazHitsB: number;
  vrHitsA: number;
  vrHitsB: number;
  bySessionType: Record<SessionType, { a: number; b: number }>;
  sharedSessions: number;
  overlapMatches: number;
  overlapRate: number; // 0..100
}

export interface LanguageMeta {
  label: string;
  flag: string;
}

export interface TranslationsBundle {
  _config: {
    default: string;
    languages: Record<string, LanguageMeta>;
  };
  [key: string]: Record<string, string> | TranslationsBundle['_config'];
}
