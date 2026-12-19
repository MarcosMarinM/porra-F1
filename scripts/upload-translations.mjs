#!/usr/bin/env node
/**
 * Sube tu fichero privado `translations.json` (ignorado en .gitignore) a Firestore
 * en `config/translations`, de modo que las traducciones funcionen en la web sin
 * exponerse nunca en el repositorio público de GitHub.
 *
 * Uso:
 *   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
 *   node scripts/upload-translations.mjs [ruta/a/translations.json]
 */

import fs from 'node:fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const filePath = process.argv[2] || './translations.json';

if (!fs.existsSync(filePath)) {
  console.error(`No se encontró ${filePath}. Crea o indica la ruta a tu translations.json privado.`);
  process.exit(1);
}

const saPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
if (!fs.existsSync(saPath) && !process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  console.error(`No se encontró el Service Account (${saPath}).`);
  process.exit(1);
}

const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  : JSON.parse(fs.readFileSync(saPath, 'utf8'));

const bundle = JSON.parse(fs.readFileSync(filePath, 'utf8'));

initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

await db.doc('config/translations').set({
  bundle,
  updatedAt: new Date().toISOString(),
});

console.log(`Traducciones privadas subidas a Firestore (config/translations) desde ${filePath}.`);
