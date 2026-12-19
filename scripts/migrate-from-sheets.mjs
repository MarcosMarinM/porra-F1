#!/usr/bin/env node
/**
 * Importa un CSV exportado desde tu Google Sheet actual de 2026 hacia una liga
 * concreta en Firestore (`leagues/{leagueId}/session_bets/...`).
 *
 * Columnas esperadas del CSV (las mismas del Google Sheet actual):
 *   usuario,gp,sesion,p1,p2,p3,p4,p5,vuelta_rapida,mazepin,timestamp
 *
 * Uso:
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
 *   LEAGUE_ID=id-de-tu-liga \
 *   F1_YEAR=2026 \
 *   node scripts/migrate-from-sheets.mjs ./porras-2026.csv
 */

import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const csvPath = process.argv[2];
const leagueId = process.env.LEAGUE_ID;
const year = Number(process.env.F1_YEAR || 2026);

if (!csvPath || !leagueId) {
  console.error(
    'Uso: LEAGUE_ID=<id> F1_YEAR=2026 node scripts/migrate-from-sheets.mjs ./porras-2026.csv'
  );
  process.exit(1);
}

const SESSION_SLUGS = {
  'Clasificación del esprint': 'sprint-quali',
  Esprint: 'sprint',
  Clasificación: 'quali',
  Carrera: 'race',
};

function slugify(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toThreeLetterCode(name) {
  const letters = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase();
  return (letters + 'XXX').slice(0, 3);
}

function parseCsvLine(line) {
  const cols = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

const saPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  : JSON.parse(fs.readFileSync(saPath, 'utf8'));

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

const raw = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter(Boolean);
const header = parseCsvLine(raw[0]).map((h) => h.toLowerCase());
const idx = (name) => header.indexOf(name);

const bySession = new Map();
const legacyMembers = new Map();
const colors = [
  '#E10600', '#00D7B6', '#F47600', '#4781D7', '#F5C518',
  '#BF00FF', '#229971', '#FF4D8D', '#00A1E8', '#A3E635',
];

for (let i = 1; i < raw.length; i++) {
  const row = parseCsvLine(raw[i]);
  const usuario = row[idx('usuario') !== -1 ? idx('usuario') : 0];
  const gp = row[idx('gp')];
  const sesion = row[idx('sesion')];
  if (!usuario || !gp || !sesion || !SESSION_SLUGS[sesion]) continue;

  const uid = `legacy_${slugify(usuario)}`;
  const pilotCode = toThreeLetterCode(usuario);
  if (!legacyMembers.has(uid)) {
    legacyMembers.set(uid, {
      uid,
      pilotCode,
      displayName: usuario,
      photoURL: null,
      accentColor: colors[legacyMembers.size % colors.length],
      joinedAt: new Date().toISOString(),
      role: 'member',
    });
  }

  const sessionId = `${year}__${slugify(gp)}__${SESSION_SLUGS[sesion]}`;
  if (!bySession.has(sessionId)) {
    bySession.set(sessionId, {
      sessionId,
      leagueId,
      year,
      gp,
      sesion,
      lockAtUtc: new Date(0).toISOString(),
      entries: {},
      updatedAt: new Date().toISOString(),
    });
  }

  const doc = bySession.get(sessionId);
  doc.entries[uid] = {
    uid,
    pilotCode,
    gp,
    sesion,
    p1: (row[idx('p1')] || '').toUpperCase(),
    p2: (row[idx('p2')] || '').toUpperCase(),
    p3: (row[idx('p3')] || '').toUpperCase(),
    p4: (row[idx('p4')] || '').toUpperCase(),
    p5: (row[idx('p5')] || '').toUpperCase(),
    vueltaRapida: sesion === 'Carrera' ? (row[idx('vuelta_rapida')] || '').toUpperCase() || null : null,
    mazepin: sesion === 'Carrera' ? (row[idx('mazepin')] || '').toUpperCase() || null : null,
    submittedAt: row[idx('timestamp')] || new Date().toISOString(),
  };
}

const batch = db.batch();
for (const [sessionId, doc] of bySession.entries()) {
  const ref = db.doc(`leagues/${leagueId}/session_bets/${sessionId}`);
  batch.set(ref, doc, { merge: true });
}

// Añadir miembros legacy a la liga
const leagueRef = db.doc(`leagues/${leagueId}`);
const leagueSnap = await leagueRef.get();
if (leagueSnap.exists) {
  const data = leagueSnap.data();
  const members = { ...(data.members || {}) };
  const memberIds = new Set(data.memberIds || []);
  for (const [uid, info] of legacyMembers.entries()) {
    if (!members[uid]) members[uid] = info;
    memberIds.add(uid);
  }
  batch.update(leagueRef, {
    members,
    memberIds: Array.from(memberIds),
    memberCount: memberIds.size,
    updatedAt: new Date().toISOString(),
  });
}

await batch.commit();
console.log(
  `Importación completa: ${bySession.size} sesiones y ${legacyMembers.size} pilotos históricos volcados a la liga ${leagueId}.`
);
