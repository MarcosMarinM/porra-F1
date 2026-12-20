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
const CURRENT_UTC_YEAR = new Date().getUTCFullYear();
const RAW_YEARS = (process.env.F1_YEARS || process.env.F1_YEAR || '').trim();
const YEARS = RAW_YEARS
  ? RAW_YEARS.split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => !Number.isNaN(n) && n >= 2023)
  : [CURRENT_UTC_YEAR, CURRENT_UTC_YEAR + 1];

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

  // For future seasons (e.g. 2027, 2028+) before OpenF1 publishes /drivers,
  // inherit the latest known lineup from the previous season (or 2027 provisional lineup)
  if (year >= 2027 && driverMap.size === 0) {
    const prevSnap = await db.doc(`seasons/${year - 1}`).get();
    const prevDrivers = prevSnap.exists ? prevSnap.data().drivers || [] : [];
    if (year === 2027) {
      const headshotByAcr = new Map(prevDrivers.map((d) => [d.acronym, d.headshotUrl || null]));
      for (const d of PROVISIONAL_DRIVERS_2027) {
        driverMap.set(d.acronym, {
          ...d,
          headshotUrl: headshotByAcr.get(d.acronym) || null,
        });
      }
    } else {
      for (const d of prevDrivers) {
        if (d?.acronym) driverMap.set(d.acronym, d);
      }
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

  if (Object.keys(results).length > 0) {
    await refreshGlobalStandingsForYear(db, year, results);
  }
}

function scoreEntryForGlobal(bet, result, year) {
  let exact = 0;
  let partial = 0;
  if (bet.sesion === 'Carrera') {
    exact = 6;
    partial = year === 2023 ? 3 : 2;
  } else if (bet.sesion === 'Clasificación' || bet.sesion === 'Esprint') {
    exact = 3;
    partial = 1;
  } else if (bet.sesion === 'Clasificación del esprint') {
    exact = 1;
    partial = 0;
  }

  const realTop5 = (result.posiciones || []).slice(0, 5);
  const realSet = new Set(realTop5.filter(Boolean));
  const picks = [bet.p1, bet.p2, bet.p3, bet.p4, bet.p5];
  const posPts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++) {
    const p = (picks[i] || '').trim();
    if (!p) continue;
    if (realTop5[i] && p === realTop5[i]) posPts[i] = exact;
    else if (realSet.has(p)) posPts[i] = partial;
  }
  let vr = 0;
  let maz = 0;
  if (bet.sesion === 'Carrera') {
    if (year !== 2023 && bet.vueltaRapida && result.vueltaRapida && bet.vueltaRapida === result.vueltaRapida) {
      vr = 1;
    }
    if (bet.mazepin && result.mazepin && bet.mazepin === result.mazepin) {
      maz = 3;
    }
  }
  const adj = typeof bet.adjustment === 'number' ? bet.adjustment : 0;
  return {
    ptsP1: posPts[0],
    ptsP2: posPts[1],
    ptsP3: posPts[2],
    ptsP4: posPts[3],
    ptsP5: posPts[4],
    ptsVr: vr,
    ptsMaz: maz,
    ptsTotal: posPts[0] + posPts[1] + posPts[2] + posPts[3] + posPts[4] + vr + maz + adj,
  };
}

async function refreshGlobalStandingsForYear(db, year, results) {
  const leaguesSnap = await db.collection('leagues').get();
  let updatedLeagues = 0;

  for (const lDoc of leaguesSnap.docs) {
    const league = lDoc.data();
    const leagueId = lDoc.id;
    const aliases = league.legacyAliases || {};
    const members = league.members || {};

    const betsSnap = await db
      .collection(`leagues/${leagueId}/session_bets`)
      .where('year', '==', year)
      .get();

    const byUser = new Map();
    const byEvent = new Map();

    const ensureUser = (uid, fallbackCode) => {
      let u = byUser.get(uid);
      if (!u) {
        const m = members[uid];
        u = {
          uid,
          pilotCode: String(m?.pilotCode || fallbackCode || '???').toUpperCase(),
          displayName: m?.displayName || fallbackCode || 'Piloto',
          accentColor: m?.accentColor || '#E10600',
          photoURL: null,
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
        byUser.set(uid, u);
      }
      return u;
    };

    const ensureGp = (u, gp) => {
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

    for (const bDoc of betsSnap.docs) {
      const data = bDoc.data();
      const entries = data.entries || {};
      for (const [k, rawEntry] of Object.entries(entries)) {
        const uid = aliases[rawEntry.uid] || aliases[k] || rawEntry.uid;
        const gpName = String(rawEntry.gp || data.gp).trim();
        const sesionName = String(rawEntry.sesion || data.sesion).trim();
        const resKey = `${gpName}|${sesionName}`;
        const res = results[resKey];
        if (!res || !Array.isArray(res.posiciones) || res.posiciones.length === 0) continue;

        const pts = scoreEntryForGlobal(rawEntry, res, year);
        const u = ensureUser(uid, rawEntry.pilotCode);
        const g = ensureGp(u, gpName);
        u.total += pts.ptsTotal;
        g.total += pts.ptsTotal;
        if (
          sesionName === 'Carrera' &&
          pts.ptsP1 === 6 &&
          pts.ptsP2 === 6 &&
          pts.ptsP3 === 6 &&
          pts.ptsP4 === 6 &&
          pts.ptsP5 === 6
        ) {
          u.tbPlenos += 1;
          g.tbPlenos += 1;
        }
        if (pts.ptsMaz > 0) {
          u.tbMaz += 1;
          g.tbMaz += 1;
        }
        if (pts.ptsVr > 0) {
          u.tbVr += 1;
          g.tbVr += 1;
        }

        const evKey = `${gpName}||${sesionName}`;
        const list = byEvent.get(evKey) || [];
        list.push({ uid, pilotCode: u.pilotCode, gp: gpName, sesion: sesionName, ptsTotal: pts.ptsTotal });
        byEvent.set(evKey, list);
      }
    }

    if (byUser.size === 0) continue;

    for (const rows of byEvent.values()) {
      const maxPts = Math.max(...rows.map((r) => r.ptsTotal));
      if (maxPts <= 0) continue;
      for (const r of rows) {
        if (r.ptsTotal === maxPts) {
          const u = byUser.get(r.uid);
          if (!u) continue;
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
    const rows = [];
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
        if (exactTie) rank = rows[i - 1].rank;
      }
      const prevTotal = i > 0 ? sorted[i - 1].total : cur.total;
      rows.push({
        rank,
        uid: cur.uid,
        pilotCode: cur.pilotCode,
        displayName: cur.displayName,
        accentColor: cur.accentColor,
        photoURL: cur.photoURL,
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
        ...(Object.keys(cur.gpStats).length > 0 ? { gpStats: cur.gpStats } : {}),
      });
    }

    const docId = `${year}__${leagueId}`;
    await db.doc(`global_standings/${docId}`).set({
      docId,
      year,
      leagueId,
      leagueName: String(league.name || 'Liga F1').slice(0, 60),
      visibility: league.visibility === 'public' ? 'public' : 'private',
      rows: rows.slice(0, 100),
      updatedAt: new Date().toISOString(),
    });
    updatedLeagues++;
  }

  console.log(`Global standings ${year}: ${updatedLeagues} liga(s) publicadas.`);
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
