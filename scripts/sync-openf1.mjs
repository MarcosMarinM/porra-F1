#!/usr/bin/env node
/**
 * Sincroniza calendario, sesiones (con bloqueos automáticos `date_start`),
 * parrilla de pilotos (fotos + colores) y resultados oficiales desde OpenF1
 * hacia Cloud Firestore usando peticiones por lotes (rápido y respetuoso con OpenF1).
 *
 * Uso:
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./porra-f1-8b4f8-firebase-adminsdk-*.json \
 *   F1_YEAR=2027 \
 *   node scripts/sync-openf1.mjs
 *   (También admite varios años: F1_YEARS="2023,2024,2025,2027")
 */

import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const OPENF1_BASE = 'https://api.openf1.org/v1';
const YEARS = (process.env.F1_YEARS || process.env.F1_YEAR || '2026')
  .split(',')
  .map((s) => Number(s.trim()))
  .filter((n) => !Number.isNaN(n) && n >= 2023);

const SUPER_ADMIN_EMAILS = (process.env.SUPER_ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const SESSION_API_MAP = {
  Race: 'Carrera',
  Qualifying: 'Clasificación',
  Sprint: 'Esprint',
  'Sprint Qualifying': 'Clasificación del esprint',
  'Sprint Shootout': 'Clasificación del esprint',
};

const SESSION_SLUGS = {
  'Clasificación del esprint': 'sprint-quali',
  Esprint: 'sprint',
  Clasificación: 'quali',
  Carrera: 'race',
};

const MAZEPIN_OVERRIDES_2026 = {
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

// Provisional 2027 F1 grid (used until OpenF1 publishes 2027 /drivers in testing/R1)
const PROVISIONAL_DRIVERS_2027 = [
  { acronym: 'NOR', fullName: 'Lando Norris', number: 4, teamName: 'McLaren', teamColour: '#F47600' },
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
  { acronym: 'BEA', fullName: 'Oliver Bearman', number: 87, teamName: 'Haas F1 Team', teamColour: '#9C9FA2' },
  { acronym: 'CAM', fullName: 'Rafa Câmara', number: 25, teamName: 'Haas F1 Team', teamColour: '#9C9FA2' },
  { acronym: 'HUL', fullName: 'Nico Hülkenberg', number: 27, teamName: 'Audi', teamColour: '#F50537' },
  { acronym: 'BOR', fullName: 'Gabriel Bortoleto', number: 5, teamName: 'Audi', teamColour: '#F50537' },
  { acronym: 'GAS', fullName: 'Pierre Gasly', number: 10, teamName: 'Alpine', teamColour: '#00A1E8' },
  { acronym: 'COL', fullName: 'Franco Colapinto', number: 43, teamName: 'Alpine', teamColour: '#00A1E8' },
  { acronym: 'PER', fullName: 'Sergio Pérez', number: 11, teamName: 'Cadillac', teamColour: '#909090' },
  { acronym: 'BOT', fullName: 'Valtteri Bottas', number: 77, teamName: 'Cadillac', teamColour: '#909090' },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function slugify(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function loadServiceAccount() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  }
  const p = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
  if (!fs.existsSync(p)) {
    throw new Error(`No se encontró el service account (${p}).`);
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

async function getOpenF1Token() {
  if (process.env.OPENF1_TOKEN) return process.env.OPENF1_TOKEN;
  const username = process.env.OPENF1_USERNAME;
  const password = process.env.OPENF1_PASSWORD;
  if (!username || !password) return null;

  const body = new URLSearchParams({ username, password });
  const resp = await fetch('https://api.openf1.org/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!resp.ok) return null;
  const json = await resp.json();
  return json.access_token || null;
}

async function fetchOpenF1(endpoint, params, token) {
  const url = new URL(`${OPENF1_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) {
      for (const item of v) url.searchParams.append(k, String(item));
    } else {
      url.searchParams.set(k, String(v));
    }
  }
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'porra-f1/2.0 (+https://github.com/MarcosMarinM/porra-F1)',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  for (let attempt = 1; attempt <= 4; attempt++) {
    const resp = await fetch(url.toString(), { headers });
    if (resp.ok) {
      const data = await resp.json();
      return Array.isArray(data) ? data : [];
    }
    if (resp.status === 404) return [];
    if (resp.status === 429 || resp.status >= 500) {
      await sleep(attempt * 2000);
      continue;
    }
    console.warn(`OpenF1 ${endpoint} HTTP ${resp.status}`);
    return [];
  }
  return [];
}

async function syncYear(db, year, token) {
  console.log(`\n=== Sincronizando temporada ${year} desde OpenF1 ===`);
  const meetings = await fetchOpenF1('/meetings', { year }, token);
  await sleep(450);
  const rawSessions = await fetchOpenF1('/sessions', { year }, token);
  await sleep(450);

  if (!rawSessions.length) {
    console.warn(`OpenF1 no devolvió sesiones para ${year}`);
    return;
  }

  const meetingByKey = new Map(meetings.map((m) => [m.meeting_key, m]));
  const sortedRaw = [...rawSessions].sort((a, b) =>
    String(a.date_start).localeCompare(String(b.date_start))
  );

  const calendar = [];
  const sessions = [];
  const sessionLocks = {};

  for (const s of sortedRaw) {
    const m = meetingByKey.get(s.meeting_key);
    if (!m || m.is_cancelled) continue;
    if (/testing/i.test(m.meeting_name)) continue;

    if (!calendar.includes(m.meeting_name)) calendar.push(m.meeting_name);

    const sesion = SESSION_API_MAP[s.session_name];
    if (!sesion) continue;

    const gpSlug = slugify(m.meeting_name);
    const id = `${year}__${gpSlug}__${SESSION_SLUGS[sesion]}`;
    sessions.push({
      id,
      year,
      gp: m.meeting_name,
      gpSlug,
      sesion,
      sessionKey: s.session_key,
      meetingKey: s.meeting_key,
      dateStartUtc: s.date_start,
      dateEndUtc: s.date_end,
      lockAtUtc: s.date_start,
      circuitShortName: m.circuit_short_name || '',
      countryName: m.country_name || '',
      countryCode: m.country_code || '',
    });

    const startMs = Date.parse(s.date_start);
    if (!Number.isNaN(startMs)) {
      sessionLocks[id] = Timestamp.fromMillis(startMs);
    }
  }

  const seasonRef = db.doc(`seasons/${year}`);
  const existingSnap = await seasonRef.get();
  const existingData = existingSnap.exists ? existingSnap.data() : {};
  const overrides = { ...(existingData.overrides || {}) };
  const results = { ...(existingData.results || {}) };

  if (year === 2026) {
    for (const [k, maz] of Object.entries(MAZEPIN_OVERRIDES_2026)) {
      if (!overrides[k]) {
        overrides[k] = {
          mazepin: maz,
          note: 'Override histórico 2026 (R/config.R)',
          updatedAt: new Date().toISOString(),
          updatedBy: 'sync-script',
        };
      }
    }
  }

  const now = Date.now();
  const ended = sessions.filter((s) => Date.parse(s.dateEndUtc) <= now);
  const toFetch = ended.filter((s) => {
    const key = `${s.gp}|${s.sesion}`;
    const isRecent = ended.indexOf(s) >= ended.length - 4;
    return !results[key]?.posiciones?.length || isRecent || Boolean(process.env.FORCE_FULL_SYNC);
  });

  // Batch fetch drivers & session_result for needed ended sessions (8 keys/batch)
  const driversBySk = new Map();
  const resBySk = new Map();
  const lapsBySk = new Map();

  const keysToFetch = Array.from(new Set(toFetch.map((s) => s.sessionKey).filter(Boolean)));
  for (const batchKeys of chunk(keysToFetch, 8)) {
    const drvs = await fetchOpenF1('/drivers', { session_key: batchKeys }, token);
    for (const d of drvs) {
      const list = driversBySk.get(d.session_key) || [];
      list.push(d);
      driversBySk.set(d.session_key, list);
    }
    await sleep(450);

    const resRows = await fetchOpenF1('/session_result', { session_key: batchKeys }, token);
    for (const r of resRows) {
      const list = resBySk.get(r.session_key) || [];
      list.push(r);
      resBySk.set(r.session_key, list);
    }
    await sleep(450);
  }

  // Batch fetch /laps only for ended Race sessions (2024+ where Fastest Lap scores; or all races)
  const raceKeys = Array.from(
    new Set(toFetch.filter((s) => s.sesion === 'Carrera').map((s) => s.sessionKey).filter(Boolean))
  );
  for (const batchKeys of chunk(raceKeys, 3)) {
    const laps = await fetchOpenF1('/laps', { session_key: batchKeys }, token);
    for (const l of laps) {
      if (typeof l.lap_duration !== 'number' || l.lap_duration <= 0) continue;
      const prev = lapsBySk.get(l.session_key);
      if (!prev || l.lap_duration < prev.lap_duration) {
        lapsBySk.set(l.session_key, l);
      }
    }
    await sleep(450);
  }

  // Build overall season driver roster (for colours & headshots)
  const driverMap = new Map();
  for (const prev of existingData.drivers || []) {
    driverMap.set(prev.acronym, prev);
  }
  for (const list of driversBySk.values()) {
    for (const d of list) {
      if (!d.name_acronym) continue;
      const prev = driverMap.get(d.name_acronym);
      driverMap.set(d.name_acronym, {
        acronym: d.name_acronym,
        fullName: d.full_name || d.broadcast_name || prev?.fullName || d.name_acronym,
        number: d.driver_number ?? prev?.number ?? 0,
        teamName: d.team_name || prev?.teamName || 'F1 Team',
        teamColour: d.team_colour
          ? `#${String(d.team_colour).replace(/^#/, '')}`
          : prev?.teamColour || '#E10600',
        headshotUrl: d.headshot_url || prev?.headshotUrl || null,
      });
    }
  }

  // For future 2027 (before OpenF1 publishes /drivers), seed official 2027 lineup reusing 2026 headshots
  if (year === 2027 && driverMap.size === 0) {
    const s2026Snap = await db.doc('seasons/2026').get();
    const s2026Drivers = s2026Snap.exists ? s2026Snap.data().drivers || [] : [];
    const headshotByAcr = new Map(s2026Drivers.map((d) => [d.acronym, d.headshotUrl || null]));
    for (const d of PROVISIONAL_DRIVERS_2027) {
      driverMap.set(d.acronym, {
        ...d,
        headshotUrl: headshotByAcr.get(d.acronym) || null,
      });
    }
  }

  let syncedCount = 0;
  for (const s of toFetch) {
    const drvs = driversBySk.get(s.sessionKey) || [];
    const resRows = resBySk.get(s.sessionKey) || [];
    if (!drvs.length || !resRows.length) continue;

    const numToAcr = new Map(drvs.map((d) => [d.driver_number, d.name_acronym]));
    const classified = resRows
      .filter((r) => typeof r.position === 'number' && !Number.isNaN(r.position))
      .sort((a, b) => a.position - b.position)
      .map((r) => numToAcr.get(r.driver_number))
      .filter(Boolean);

    if (!classified.length) continue;

    let vr = null;
    let maz = null;

    if (s.sesion === 'Carrera') {
      const fastest = lapsBySk.get(s.sessionKey);
      if (fastest) vr = numToAcr.get(fastest.driver_number) || null;

      const dnfs = resRows
        .filter((r) => Boolean(r.dnf))
        .sort((a, b) => (a.number_of_laps ?? 999) - (b.number_of_laps ?? 999));
      if (dnfs.length > 0) maz = numToAcr.get(dnfs[0].driver_number) || null;
      if (!maz) maz = classified[classified.length - 1] || null;
    }

    const key = `${s.gp}|${s.sesion}`;
    const ov = overrides[key];
    results[key] = {
      posiciones: ov?.posiciones?.length ? ov.posiciones : classified,
      vueltaRapida: ov?.vueltaRapida !== undefined ? ov.vueltaRapida : vr,
      mazepin: ov?.mazepin !== undefined ? ov.mazepin : maz,
      syncedAt: new Date().toISOString(),
      source: ov ? 'merged' : 'openf1',
      overrideNote: ov?.note || '',
    };
    syncedCount++;
  }

  await seasonRef.set(
    {
      year,
      calendar,
      sessions,
      sessionLocks,
      drivers: Array.from(driverMap.values()).sort((a, b) => a.acronym.localeCompare(b.acronym)),
      results,
      overrides,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log(
    `OK ${year}: ${calendar.length} GPs, ${sessions.length} sesiones, ${driverMap.size} pilotos, ${Object.keys(results).length} resultados (${syncedCount} nuevos).`
  );
}

async function main() {
  initializeApp({ credential: cert(loadServiceAccount()) });
  const db = getFirestore();

  if (SUPER_ADMIN_EMAILS.length > 0) {
    await db.doc('config/app').set(
      {
        superAdminEmails: SUPER_ADMIN_EMAILS,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }

  const token = await getOpenF1Token();
  for (const y of YEARS) {
    await syncYear(db, y, token);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
