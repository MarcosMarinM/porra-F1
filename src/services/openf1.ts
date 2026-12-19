import {
  FALLBACK_CALENDAR_2026,
  FALLBACK_DRIVERS_2026,
  MAZEPIN_OVERRIDES_2026,
  SESSION_API_NAMES,
  makeResultKey,
  makeSessionDocId,
  slugify,
} from '../domain/constants';
import type {
  CalendarSession,
  DriverInfo,
  ResultOverride,
  SeasonData,
  SessionResult,
  SessionType,
} from '../domain/types';

const OPENF1_BASE = 'https://api.openf1.org/v1';

interface OpenF1Meeting {
  meeting_key: number;
  meeting_name: string;
  country_name?: string;
  country_code?: string;
  circuit_short_name?: string;
  is_cancelled?: boolean;
}

interface OpenF1Session {
  session_key: number;
  meeting_key: number;
  session_name: string;
  date_start: string;
  date_end: string;
  year: number;
}

interface OpenF1Driver {
  driver_number: number;
  name_acronym: string;
  full_name?: string;
  broadcast_name?: string;
  team_name?: string;
  team_colour?: string;
  headshot_url?: string;
  session_key?: number;
}

interface OpenF1SessionResult {
  driver_number: number;
  position: number | null;
  dnf?: boolean;
  dns?: boolean;
  dsq?: boolean;
  number_of_laps?: number;
  session_key?: number;
}

interface OpenF1Lap {
  driver_number: number;
  lap_duration: number | null;
  session_key?: number;
}

function mapApiSessionName(apiName: string): SessionType | null {
  for (const [spanish, names] of Object.entries(SESSION_API_NAMES)) {
    if (names.includes(apiName)) return spanish as SessionType;
  }
  return null;
}

async function fetchJson<T>(endpoint: string, params: Record<string, string | number>): Promise<T[]> {
  const url = new URL(`${OPENF1_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const resp = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!resp.ok) {
    throw new Error(`OpenF1 ${endpoint} HTTP ${resp.status}`);
  }
  const data = await resp.json();
  return Array.isArray(data) ? (data as T[]) : [];
}

/**
 * Syncs season calendar, drivers (with official headshots + team colours),
 * and ended session results directly from OpenF1 public API (used by Admin "Sync Now" button).
 */
export async function syncSeasonFromOpenF1Browser(
  year: number,
  existingOverrides: Record<string, ResultOverride> = {},
  onProgress?: (msg: string) => void
): Promise<SeasonData> {
  onProgress?.(`Descargando calendario y sesiones ${year} desde OpenF1...`);
  const [meetings, rawSessions] = await Promise.all([
    fetchJson<OpenF1Meeting>('/meetings', { year }),
    fetchJson<OpenF1Session>('/sessions', { year }),
  ]);

  const meetingByKey = new Map(meetings.map((m) => [m.meeting_key, m]));
  const sessions: CalendarSession[] = [];
  const calendarSet: string[] = [];

  const sortedRaw = [...rawSessions].sort((a, b) =>
    String(a.date_start).localeCompare(String(b.date_start))
  );

  for (const s of sortedRaw) {
    const m = meetingByKey.get(s.meeting_key);
    if (!m || m.is_cancelled) continue;
    if (/testing/i.test(m.meeting_name)) continue;

    if (!calendarSet.includes(m.meeting_name)) {
      calendarSet.push(m.meeting_name);
    }

    const sesion = mapApiSessionName(s.session_name);
    if (!sesion) continue;

    const gpSlug = slugify(m.meeting_name);
    sessions.push({
      id: makeSessionDocId(year, m.meeting_name, sesion),
      year,
      gp: m.meeting_name,
      gpSlug,
      sesion,
      sessionKey: s.session_key,
      meetingKey: s.meeting_key,
      dateStartUtc: s.date_start,
      dateEndUtc: s.date_end,
      lockAtUtc: s.date_start, // Automatic lock at date_start!
      circuitShortName: m.circuit_short_name,
      countryName: m.country_name,
      countryCode: m.country_code,
    });
  }

  // Recent drivers with headshots & team colours
  const now = Date.now();
  const endedSessions = sessions.filter((s) => Date.parse(s.dateEndUtc) <= now);
  const driverMap = new Map<string, DriverInfo>(
    (year === 2026 ? FALLBACK_DRIVERS_2026 : []).map((d) => [d.acronym, d])
  );

  const recentKeys = (endedSessions.length > 0 ? endedSessions : sessions)
    .slice(-3)
    .map((s) => s.sessionKey)
    .filter((k): k is number => typeof k === 'number');

  onProgress?.('Actualizando parrilla de pilotos y fotos oficiales...');
  for (const sk of recentKeys) {
    try {
      const drvs = await fetchJson<OpenF1Driver>('/drivers', { session_key: sk });
      for (const d of drvs) {
        if (!d.name_acronym) continue;
        const prev = driverMap.get(d.name_acronym);
        driverMap.set(d.name_acronym, {
          acronym: d.name_acronym,
          fullName: d.full_name || d.broadcast_name || prev?.fullName || d.name_acronym,
          number: d.driver_number ?? prev?.number ?? 0,
          teamName: d.team_name || prev?.teamName || 'F1 Team',
          teamColour: d.team_colour ? `#${d.team_colour.replace(/^#/, '')}` : prev?.teamColour || '#E10600',
          headshotUrl: d.headshot_url || prev?.headshotUrl,
        });
      }
    } catch {
      // ignore transient single-session driver fetch failure
    }
  }

  // Fetch ended session results
  const results: Record<string, SessionResult> = {};
  const mergedOverrides: Record<string, ResultOverride> = { ...existingOverrides };

  if (year === 2026) {
    for (const [k, maz] of Object.entries(MAZEPIN_OVERRIDES_2026)) {
      if (!mergedOverrides[k]) {
        mergedOverrides[k] = {
          mazepin: maz,
          note: 'Override histórico 2026 (R/config.R)',
          updatedAt: new Date().toISOString(),
          updatedBy: 'system-2026',
        };
      }
    }
  }

  for (let i = 0; i < endedSessions.length; i++) {
    const s = endedSessions[i];
    if (!s.sessionKey) continue;
    onProgress?.(`Resultados (${i + 1}/${endedSessions.length}): ${s.gp} · ${s.sesion}`);
    try {
      const [drvs, resRows] = await Promise.all([
        fetchJson<OpenF1Driver>('/drivers', { session_key: s.sessionKey }),
        fetchJson<OpenF1SessionResult>('/session_result', { session_key: s.sessionKey }),
      ]);
      const numToAcr = new Map(drvs.map((d) => [d.driver_number, d.name_acronym]));
      const classified = resRows
        .filter((r) => typeof r.position === 'number' && !Number.isNaN(r.position))
        .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
        .map((r) => numToAcr.get(r.driver_number))
        .filter((a): a is string => Boolean(a));

      if (classified.length === 0) continue;

      let vr: string | null = null;
      let maz: string | null = null;

      if (s.sesion === 'Carrera') {
        try {
          const laps = await fetchJson<OpenF1Lap>('/laps', { session_key: s.sessionKey });
          const validLaps = laps.filter(
            (l) => typeof l.lap_duration === 'number' && l.lap_duration > 0
          );
          if (validLaps.length > 0) {
            validLaps.sort((a, b) => (a.lap_duration ?? 9999) - (b.lap_duration ?? 9999));
            vr = numToAcr.get(validLaps[0].driver_number) ?? null;
          }
        } catch {
          // ignore laps fetch failure
        }

        const dnfs = resRows
          .filter((r) => Boolean(r.dnf))
          .sort((a, b) => (a.number_of_laps ?? 999) - (b.number_of_laps ?? 999));
        if (dnfs.length > 0) {
          maz = numToAcr.get(dnfs[0].driver_number) ?? null;
        }
        if (!maz) {
          maz = classified[classified.length - 1] ?? null;
        }
      }

      const key = makeResultKey(s.gp, s.sesion);
      const ov = mergedOverrides[key];
      results[key] = {
        posiciones: ov?.posiciones?.length ? ov.posiciones : classified,
        vueltaRapida: ov?.vueltaRapida !== undefined ? ov.vueltaRapida : vr,
        mazepin: ov?.mazepin !== undefined ? ov.mazepin : maz,
        syncedAt: new Date().toISOString(),
        source: ov ? 'merged' : 'openf1',
        overrideNote: ov?.note,
      };
    } catch {
      // keep going if one session rate-limits
    }
  }

  return {
    year,
    calendar: calendarSet.length > 0 ? calendarSet : FALLBACK_CALENDAR_2026,
    sessions,
    drivers: Array.from(driverMap.values()).sort((a, b) => a.acronym.localeCompare(b.acronym)),
    results,
    overrides: mergedOverrides,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Lightweight browser auto-loader for future seasons (e.g., 2028+) not yet stored in Firestore.
 * Fetches only /meetings, /sessions, and optionally recent /drivers (2-3 fast CORS calls).
 * Returns null if OpenF1 has not published that year's calendar yet.
 */
export async function fetchSeasonScheduleFromOpenF1(
  year: number,
  fallbackDrivers: DriverInfo[] = FALLBACK_DRIVERS_2026
): Promise<SeasonData | null> {
  try {
    const [meetings, rawSessions] = await Promise.all([
      fetchJson<OpenF1Meeting>('/meetings', { year }),
      fetchJson<OpenF1Session>('/sessions', { year }),
    ]);

    if (!rawSessions.length) return null;

    const meetingByKey = new Map(meetings.map((m) => [m.meeting_key, m]));
    const sessions: CalendarSession[] = [];
    const calendar: string[] = [];

    const sortedRaw = [...rawSessions].sort((a, b) =>
      String(a.date_start).localeCompare(String(b.date_start))
    );

    for (const s of sortedRaw) {
      const m = meetingByKey.get(s.meeting_key);
      if (!m || m.is_cancelled) continue;
      if (/testing/i.test(m.meeting_name)) continue;

      if (!calendar.includes(m.meeting_name)) {
        calendar.push(m.meeting_name);
      }

      const sesion = mapApiSessionName(s.session_name);
      if (!sesion) continue;

      sessions.push({
        id: makeSessionDocId(year, m.meeting_name, sesion),
        year,
        gp: m.meeting_name,
        gpSlug: slugify(m.meeting_name),
        sesion,
        sessionKey: s.session_key,
        meetingKey: s.meeting_key,
        dateStartUtc: s.date_start,
        dateEndUtc: s.date_end,
        lockAtUtc: s.date_start,
        circuitShortName: m.circuit_short_name,
        countryName: m.country_name,
        countryCode: m.country_code,
      });
    }

    if (sessions.length === 0) return null;

    const driverMap = new Map<string, DriverInfo>();
    const now = Date.now();
    const ended = sessions.filter((s) => Date.parse(s.dateEndUtc) <= now);
    const sampleSession = (ended.length > 0 ? ended[ended.length - 1] : sessions[0])?.sessionKey;
    if (sampleSession) {
      try {
        const drvs = await fetchJson<OpenF1Driver>('/drivers', { session_key: sampleSession });
        for (const d of drvs) {
          if (!d.name_acronym) continue;
          driverMap.set(d.name_acronym, {
            acronym: d.name_acronym,
            fullName: d.full_name || d.broadcast_name || d.name_acronym,
            number: d.driver_number ?? 0,
            teamName: d.team_name || 'F1 Team',
            teamColour: d.team_colour ? `#${d.team_colour.replace(/^#/, '')}` : '#E10600',
            headshotUrl: d.headshot_url,
          });
        }
      } catch {
        // OpenF1 has no drivers yet for this future year -> fall back to previous known roster
      }
    }

    const drivers =
      driverMap.size > 0
        ? Array.from(driverMap.values()).sort((a, b) => a.acronym.localeCompare(b.acronym))
        : fallbackDrivers;

    return {
      year,
      calendar,
      sessions,
      drivers,
      results: {},
      overrides: {},
      updatedAt: new Date().toISOString(),
      isFallback: false,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches a single ended session's official result directly from OpenF1 (CORS-enabled!)
 * right after the chequered flag, so players get instant points without waiting for cron.
 */
export async function fetchSingleSessionResultFromOpenF1(
  session: CalendarSession,
  override?: ResultOverride
): Promise<SessionResult | null> {
  if (!session.sessionKey) return null;
  if (Date.now() < Date.parse(session.dateEndUtc)) return null;

  try {
    const [drvs, resRows] = await Promise.all([
      fetchJson<OpenF1Driver>('/drivers', { session_key: session.sessionKey }),
      fetchJson<OpenF1SessionResult>('/session_result', { session_key: session.sessionKey }),
    ]);

    const numToAcr = new Map(drvs.map((d) => [d.driver_number, d.name_acronym]));
    const classified = resRows
      .filter((r) => typeof r.position === 'number' && !Number.isNaN(r.position))
      .sort((a, b) => (a.position ?? 99) - (b.position ?? 99))
      .map((r) => numToAcr.get(r.driver_number))
      .filter((a): a is string => Boolean(a));

    if (classified.length === 0) return null;

    let vr: string | null = null;
    let maz: string | null = null;

    if (session.sesion === 'Carrera') {
      try {
        const laps = await fetchJson<OpenF1Lap>('/laps', { session_key: session.sessionKey });
        const validLaps = laps.filter(
          (l) => typeof l.lap_duration === 'number' && l.lap_duration > 0
        );
        if (validLaps.length > 0) {
          validLaps.sort((a, b) => (a.lap_duration ?? 9999) - (b.lap_duration ?? 9999));
          vr = numToAcr.get(validLaps[0].driver_number) ?? null;
        }
      } catch {
        // ignore transient laps error
      }

      const dnfs = resRows
        .filter((r) => Boolean(r.dnf))
        .sort((a, b) => (a.number_of_laps ?? 999) - (b.number_of_laps ?? 999));
      if (dnfs.length > 0) {
        maz = numToAcr.get(dnfs[0].driver_number) ?? null;
      }
      if (!maz) {
        maz = classified[classified.length - 1] ?? null;
      }
    }

    return {
      posiciones: override?.posiciones?.length ? override.posiciones : classified,
      vueltaRapida: override?.vueltaRapida !== undefined ? override.vueltaRapida : vr,
      mazepin: override?.mazepin !== undefined ? override.mazepin : maz,
      syncedAt: new Date().toISOString(),
      source: override ? 'merged' : 'openf1',
      overrideNote: override?.note,
    };
  } catch {
    return null;
  }
}
