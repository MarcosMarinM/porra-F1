#!/usr/bin/env node
/**
 * Sincroniza calendario, sesiones (con bloqueos automáticos `date_start`),
 * parrilla de pilotos (fotos + colores) y resultados oficiales desde OpenF1
 * hacia Cloud Firestore usando Firebase Admin SDK (100% gratis en GitHub Actions / local).
 *
 * Uso:
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
 *   F1_YEAR=2026 \
 *   SUPER_ADMIN_EMAILS=tu-correo@gmail.com \
 *   node scripts/sync-openf1.mjs
 */

import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const OPENF1_BASE = 'https://api.openf1.org/v1';
const YEAR = Number(process.env.F1_YEAR || 2026);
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
    throw new Error(
      `No se encontró el service account (${p}). Configura FIREBASE_SERVICE_ACCOUNT_PATH o FIREBASE_SERVICE_ACCOUNT_JSON.`
    );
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
  if (!resp.ok) {
    console.warn(`OpenF1 auth HTTP ${resp.status}, continuando sin token`);
    return null;
  }
  const json = await resp.json();
  return json.access_token || null;
}

async function fetchOpenF1(endpoint, params, token) {
  const url = new URL(`${OPENF1_BASE}${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  const headers = {
    Accept: 'application/json',
    'User-Agent': 'porra-f1/2.0 (+https://github.com/MarcosMarinM/porra-F1)',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const resp = await fetch(url.toString(), { headers });
    if (resp.ok) {
      const data = await resp.json();
      return Array.isArray(data) ? data : [];
    }
    if (resp.status === 429 || resp.status >= 500) {
      await new Promise((r) => setTimeout(r, attempt * 1500));
      continue;
    }
    console.warn(`OpenF1 ${endpoint} HTTP ${resp.status}`);
    return [];
  }
  return [];
}

async function main() {
  initializeApp({ credential: cert(loadServiceAccount()) });
  const db = getFirestore();

  // Inicializar config/app si hay superAdminEmails definidos
  if (SUPER_ADMIN_EMAILS.length > 0) {
    await db.doc('config/app').set(
      {
        activeYear: YEAR,
        superAdminEmails: SUPER_ADMIN_EMAILS,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    console.log(`config/app actualizado con superAdmins: ${SUPER_ADMIN_EMAILS.join(', ')}`);
  }

  const token = await getOpenF1Token();
  console.log(`Sincronizando temporada ${YEAR} desde OpenF1...`);

  const [meetings, rawSessions] = await Promise.all([
    fetchOpenF1('/meetings', { year: YEAR }, token),
    fetchOpenF1('/sessions', { year: YEAR }, token),
  ]);

  if (!rawSessions.length) {
    throw new Error(`OpenF1 no devolvió sesiones para ${YEAR}`);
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
    const id = `${YEAR}__${gpSlug}__${SESSION_SLUGS[sesion]}`;
    sessions.push({
      id,
      year: YEAR,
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

  // Leer documento existente para conservar overrides manuales del admin
  const seasonRef = db.doc(`seasons/${YEAR}`);
  const existingSnap = await seasonRef.get();
  const existingData = existingSnap.exists ? existingSnap.data() : {};
  const overrides = { ...(existingData.overrides || {}) };
  const results = { ...(existingData.results || {}) };

  if (YEAR === 2026) {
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

  // Pilotos recientes con fotos y colores
  const now = Date.now();
  const ended = sessions.filter((s) => Date.parse(s.dateEndUtc) <= now);
  const recentKeys = (ended.length > 0 ? ended : sessions).slice(-3).map((s) => s.sessionKey);
  const driverMap = new Map();
  for (const prev of existingData.drivers || []) {
    driverMap.set(prev.acronym, prev);
  }

  for (const sk of recentKeys) {
    const drvs = await fetchOpenF1('/drivers', { session_key: sk }, token);
    for (const d of drvs) {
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

  // Resultados de sesiones finalizadas
  let syncedCount = 0;
  for (const s of ended) {
    const key = `${s.gp}|${s.sesion}`;
    // Evitar volver a consultar sesiones antiguas ya cacheadas salvo las 4 más recientes o si falta resultado
    const isRecent = ended.indexOf(s) >= ended.length - 4;
    if (results[key]?.posiciones?.length >= 5 && !isRecent && !process.env.FORCE_FULL_SYNC) {
      // Aplicar override si cambió
      const ov = overrides[key];
      if (ov) {
        results[key] = {
          ...results[key],
          posiciones: ov.posiciones?.length ? ov.posiciones : results[key].posiciones,
          vueltaRapida: ov.vueltaRapida !== undefined ? ov.vueltaRapida : results[key].vueltaRapida,
          mazepin: ov.mazepin !== undefined ? ov.mazepin : results[key].mazepin,
          source: 'merged',
          overrideNote: ov.note || '',
        };
      }
      continue;
    }

    const [drvs, resRows] = await Promise.all([
      fetchOpenF1('/drivers', { session_key: s.sessionKey }, token),
      fetchOpenF1('/session_result', { session_key: s.sessionKey }, token),
    ]);
    await new Promise((r) => setTimeout(r, 450));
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
      const laps = await fetchOpenF1('/laps', { session_key: s.sessionKey }, token);
      const validLaps = laps.filter((l) => typeof l.lap_duration === 'number' && l.lap_duration > 0);
      if (validLaps.length > 0) {
        validLaps.sort((a, b) => a.lap_duration - b.lap_duration);
        vr = numToAcr.get(validLaps[0].driver_number) || null;
      }

      const dnfs = resRows
        .filter((r) => Boolean(r.dnf))
        .sort((a, b) => (a.number_of_laps ?? 999) - (b.number_of_laps ?? 999));
      if (dnfs.length > 0) {
        maz = numToAcr.get(dnfs[0].driver_number) || null;
      }
      if (!maz) {
        maz = classified[classified.length - 1] || null;
      }
    }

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
      year: YEAR,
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
    `OK! Temporada ${YEAR} guardada: ${calendar.length} GPs, ${sessions.length} sesiones, ${driverMap.size} pilotos, ${Object.keys(results).length} resultados (${syncedCount} nuevos).`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
