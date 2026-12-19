#!/usr/bin/env node
/**
 * Importa un CSV exportado desde Google Sheets hacia una liga en Firestore.
 * - Detecta automáticamente usuarios ya registrados con Google por `pilotCode` (ej. MMM, ROS)
 *   y vincula sus apuestas directamente a su UID real de Google!
 * - Para jugadores que todavía no se han registrado (ej. EVA), crea un asiento histórico
 *   `legacy_<codigo>` con `isLegacy: true` (y `reservedEmail` si existía), que se reclamará
 *   automáticamente en cuanto hagan login con Google y entren a la liga.
 *
 * Uso:
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./porra-f1-8b4f8-firebase-adminsdk-*.json \
 *   LEAGUE_ID=la-carrera-mas-surrealist-2026 \
 *   LEAGUE_NAME="La carrera más surrealist" \
 *   ADMIN_CODE=MMM \
 *   F1_YEAR=2026 \
 *   node scripts/migrate-from-sheets.mjs "/ruta/al/csv.csv"
 */

import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const csvPath = process.argv[2];
const leagueId = process.env.LEAGUE_ID || 'la-carrera-mas-surrealist-2026';
const leagueName = process.env.LEAGUE_NAME || 'La carrera más surrealist';
const adminCode = (process.env.ADMIN_CODE || 'MMM').toUpperCase();
const year = Number(process.env.F1_YEAR || 2026);

if (!csvPath) {
  console.error('Uso: node scripts/migrate-from-sheets.mjs "/ruta/a/porras.csv"');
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

function generateInviteCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return `${out.slice(0, 3)}-${out.slice(3)}`;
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
const auth = getAuth();

// 1. Discover real Google Auth users + Firestore user docs to auto-match codes (MMM, ROS, etc.)
const authUsersRes = await auth.listUsers(100);
const realAuthUids = new Set(authUsersRes.users.map((u) => u.uid));
const userSnaps = await db.collection('users').get();

const realUserByCode = new Map();
const legacyEmailByCode = new Map();

for (const d of userSnaps.docs) {
  const data = d.data();
  const code = (data.pilotCode || data.displayName || '').trim().toUpperCase();
  if (!code) continue;
  if (realAuthUids.has(d.id) && data.pilotCode) {
    realUserByCode.set(code, { uid: d.id, ...data });
  } else if (data.email) {
    legacyEmailByCode.set(code, data.email);
  }
}

console.log(
  'Usuarios Google detectados:',
  Array.from(realUserByCode.entries()).map(([c, u]) => `${c} -> ${u.uid} (${u.email})`)
);

// 2. Parse CSV
const raw = fs.readFileSync(csvPath, 'utf8').split(/\r?\n/).filter((l) => l.trim().length > 0);
const header = parseCsvLine(raw[0]).map((h) => h.toLowerCase());
const idx = (name) => header.indexOf(name);

const bySession = new Map();
const leagueMembers = new Map();
const palette = ['#E10600', '#00D7B6', '#F47600', '#4781D7', '#F5C518', '#BF00FF', '#229971'];
let rowCount = 0;

for (let i = 1; i < raw.length; i++) {
  const row = parseCsvLine(raw[i]);
  const usuario = row[idx('usuario') !== -1 ? idx('usuario') : 0];
  const gp = row[idx('gp')];
  const sesion = row[idx('sesion')];
  if (!usuario || !gp || !sesion || !SESSION_SLUGS[sesion]) continue;

  const pilotCode = toThreeLetterCode(usuario);
  const realUser = realUserByCode.get(pilotCode);
  const uid = realUser ? realUser.uid : `legacy_${slugify(pilotCode)}`;

  if (!leagueMembers.has(uid)) {
    const isAdmin = pilotCode === adminCode;
    if (realUser) {
      leagueMembers.set(uid, {
        uid,
        pilotCode: realUser.pilotCode || pilotCode,
        displayName: realUser.displayName || usuario,
        photoURL: realUser.photoURL ?? null,
        accentColor: realUser.accentColor || palette[leagueMembers.size % palette.length],
        joinedAt: new Date().toISOString(),
        role: isAdmin ? 'admin' : 'member',
      });
    } else {
      const reservedEmail = legacyEmailByCode.get(pilotCode);
      leagueMembers.set(uid, {
        uid,
        pilotCode,
        displayName: usuario,
        photoURL: null,
        accentColor: palette[leagueMembers.size % palette.length],
        joinedAt: new Date().toISOString(),
        role: isAdmin ? 'admin' : 'member',
        isLegacy: true,
        ...(reservedEmail ? { reservedEmail } : {}),
      });
    }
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

  const docObj = bySession.get(sessionId);
  docObj.entries[uid] = {
    uid,
    pilotCode,
    gp,
    sesion,
    p1: (row[idx('p1')] || '').toUpperCase(),
    p2: (row[idx('p2')] || '').toUpperCase(),
    p3: (row[idx('p3')] || '').toUpperCase(),
    p4: (row[idx('p4')] || '').toUpperCase(),
    p5: (row[idx('p5')] || '').toUpperCase(),
    vueltaRapida:
      sesion === 'Carrera' ? (row[idx('vuelta_rapida')] || '').toUpperCase() || null : null,
    mazepin: sesion === 'Carrera' ? (row[idx('mazepin')] || '').toUpperCase() || null : null,
    submittedAt: row[idx('timestamp')] || new Date().toISOString(),
  };
  rowCount++;
}

// 3. Create or update the private league
const adminMember =
  Array.from(leagueMembers.values()).find((m) => m.pilotCode === adminCode) ||
  Array.from(leagueMembers.values())[0];

const leagueRef = db.doc(`leagues/${leagueId}`);
const existingLeague = await leagueRef.get();
const now = new Date().toISOString();

const memberIds = Array.from(leagueMembers.keys());
const membersObj = Object.fromEntries(leagueMembers.entries());
const inviteCode = existingLeague.exists
  ? existingLeague.data().inviteCode || generateInviteCode()
  : generateInviteCode();

const leaguePayload = {
  id: leagueId,
  name: leagueName,
  description: 'Liga privada oficial de la temporada 2026.',
  visibility: 'private',
  maxPlayers: 10,
  parcFerme: true,
  similarityRuleEnabled: true,
  allowGuestSpectators: true,
  inviteCode,
  adminUid: adminMember.uid,
  seasonYear: year,
  memberIds,
  members: membersObj,
  memberCount: memberIds.length,
  legacyAliases: existingLeague.exists ? existingLeague.data().legacyAliases || {} : {},
  createdAt: existingLeague.exists ? existingLeague.data().createdAt || now : now,
  updatedAt: now,
};

const batch = db.batch();
batch.set(leagueRef, leaguePayload, { merge: true });

for (const [sessionId, docObj] of bySession.entries()) {
  batch.set(db.doc(`leagues/${leagueId}/session_bets/${sessionId}`), docObj, { merge: true });
}

await batch.commit();

console.log(`Liga "${leagueName}" (${leagueId}) creada/actualizada!`);
console.log(`Código de invitación: ${inviteCode}`);
console.log(`Enlace de invitación: https://porraf1.web.app/?join=${inviteCode}`);
console.log(`Miembros (${memberIds.length}):`, Array.from(leagueMembers.values()).map((m) => `${m.pilotCode} (${m.isLegacy ? 'legacy reclamable' : 'Google vinculado'})`));
console.log(`Pronósticos importados: ${rowCount} filas en ${bySession.size} sesiones.`);
