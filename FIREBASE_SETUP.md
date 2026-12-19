# Guía Paso a Paso: Puesta en Marcha en Firebase (100 % Tier Gratuito Spark · 0 €)

Todo el código de la nueva plataforma ya está implementado en la rama `feat/firebase-v2` (tu app original de R Shiny sigue intacta en `main` y archivada en `legacy-shiny/`).

Esta arquitectura está diseñada para funcionar **100 % en el Plan Spark gratuito de Firebase (sin tarjeta bancaria)** — prescindiendo de Cloud Functions gracias a *Firestore Security Rules* + *GitHub Actions* gratuito.

---

## Paso 1 — Crear el proyecto en Firebase Console (Plan Spark)

1. Entra en [Firebase Console](https://console.firebase.google.com/) iniciando sesión con el correo asociado al proyecto.
2. Pulsa **«Crear un proyecto de Firebase»** (o *Add project*).
3. Ponle un nombre (por ejemplo: `porra-f1-surrealist`).
4. En el paso de Google Analytics puedes **desactivarlo** (no hace falta y simplifica el proyecto).
5. Pulsa **Crear proyecto** y espera unos segundos.
6. Verifica en la esquina inferior izquierda que pone **Spark (Gratis)**. **No hace falta pasar a Blaze ni añadir tarjeta.**

---

## Paso 2 — Activar Login con Google (Firebase Authentication)

1. En el menú izquierdo ve a **Compilación (Build) → Authentication**.
2. Pulsa **Comenzar (Get started)**.
3. En la pestaña **Método de inicio de sesión (Sign-in method)**, haz clic en **Google**.
4. Activa el interruptor **Habilitar**.
5. Selecciona tu correo en *Correo electrónico de asistencia del proyecto* y pulsa **Guardar**.
6. Ve a la pestaña **Configuración (Settings) → Dominios autorizados** y comprueba que figuran `localhost`, `<tu-project-id>.web.app` y `<tu-project-id>.firebaseapp.com` (suelen añadirse solos).

---

## Paso 3 — Crear la base de datos Cloud Firestore

1. En el menú izquierdo ve a **Compilación (Build) → Firestore Database**.
2. Pulsa **Crear base de datos**.
3. **Ubicación:** elige **`europe-southwest1` (Madrid)** o **`eur3` (europe-west)** para latencia mínima en España.
4. En reglas de seguridad selecciona **Comenzar en modo de producción** y pulsa **Crear**. *(En el Paso 6 subiremos nuestras reglas personalizadas de `firestore.rules`.)*

---

## Paso 4 — Registrar la App Web y crear tu `.env`

1. En el menú izquierdo pulsa el icono de engranaje **⚙ → Configuración del proyecto (Project settings)**.
2. Baja hasta **Tus apps** y pulsa el icono **`</>` (Web)**.
3. Pon el apodo `porra-f1-web` (puedes marcar también **Configurar Firebase Hosting**) y pulsa **Registrar app**.
4. Firebase te mostrará un bloque `firebaseConfig`. Crea un archivo llamado `.env` en la raíz de `/Users/marcosmarinm/Documents/porra-f1/` copiando `.env.example` y rellenando tus valores:

```env
VITE_FIREBASE_API_KEY="AIzaSy..."
VITE_FIREBASE_AUTH_DOMAIN="tu-project-id.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="tu-project-id"
VITE_FIREBASE_STORAGE_BUCKET="tu-project-id.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="1234567890"
VITE_FIREBASE_APP_ID="1:1234567890:web:abcdef..."

# Tu correo de Google (te habilita la pestaña Dirección FIA / Super-Admin)
VITE_SUPER_ADMIN_EMAILS="tu-correo-del-proyecto@gmail.com"
VITE_DEFAULT_YEAR="2026"
```

> **Seguridad:** `.env` está en `.gitignore`. Nunca se subirá a GitHub.

---

## Paso 5 — Descargar la clave privada de Service Account (solo para sync/scripts)

1. En **Configuración del proyecto → pestaña Cuentas de servicio (Service accounts)**.
2. En **SDK de Admin de Firebase**, pulsa **Generar nueva clave privada → Generar clave**.
3. Guarda el JSON descargado en la raíz del repositorio con el nombre exacto:
   `firebase-service-account.json`
   *(También está en `.gitignore` y nunca se subirá a GitHub).*

---

## Paso 6 — Desplegar Reglas, Sincronizar OpenF1 y Publicar la Web

Abre una terminal en la raíz del proyecto (`/Users/marcosmarinm/Documents/porra-f1`) y ejecuta:

### 6.1 Conectar Firebase CLI con tu proyecto
```bash
cp .firebaserc.example .firebaserc
# Edita .firebaserc y sustituye TU-PROJECT-ID-DE-FIREBASE por tu Project ID real

npx firebase-tools login
```

### 6.2 Subir las Reglas de Seguridad e Índices de Firestore
Esto activa en servidor:
- Validación estricta de códigos de piloto de 3 letras mayúsculas (`/^[A-Z]{3}$/`)
- Límites de plazas en ligas privadas y acceso infinito en públicas
- Cierre automático criptográfico en `date_start` (`request.time < sessionLocks[sessionId]`)
- Aislamiento total de apuestas (nadie puede tocar la porra de otro)

```bash
npx firebase-tools deploy --only firestore
```

### 6.3 Primera sincronización de OpenF1 + alta de tu correo como Super-Admin
```bash
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
SUPER_ADMIN_EMAILS="tu-correo-del-proyecto@gmail.com" \
F1_YEAR=2026 \
npm run sync:openf1
```
*(Si ya quieres preparar también la temporada 2027, vuelve a ejecutarlo con `F1_YEAR=2027`.)*

### 6.4 Subir tu `translations.json` privado (sin exponerlo en GitHub)
Si tienes tu `translations.json` local privado:
```bash
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
npm run upload:translations ./translations.json
```
*(También puedes subirlo en cualquier momento desde la propia web en la pestaña **Dirección FIA → Subir translations.json privado**.)*

### 6.5 Compilar y publicar en Firebase Hosting
```bash
npm run build
npx firebase-tools deploy --only hosting
```

¡Listo! Tu plataforma quedará publicada con HTTPS automático en:
`https://<tu-project-id>.web.app`

---

## Paso 7 — Migrar tus datos históricos de 2026 desde Google Sheets

1. Abre tu Google Sheet actual → **Archivo → Descargar → Valores separados por comas (.csv)**.
2. Inicia sesión en tu nueva web con Google, crea tu código de 3 letras y crea tu liga (ej. *La Carrera Más Surrealist*).
3. **Opción visual (1 clic):** entra en la pestaña **Dirección FIA → Importar histórico CSV de Google Sheets** y selecciona el archivo `.csv`.
4. **Opción terminal:**
   ```bash
   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
   LEAGUE_ID="el-id-de-tu-liga" \
   F1_YEAR=2026 \
   npm run migrate:sheets ./tu-sheet-2026.csv
   ```

---

## Paso 8 — Sincronización Automática Gratuita con GitHub Actions (Opcional pero Muy Recomendado)

Para que los resultados, horarios `date_start`, fotos de pilotos y clasificaciones se actualicen solos cada fin de semana de GP **sin pagar Cloud Functions**:

1. En GitHub ve a `MarcosMarinM/porra-F1` → **Settings → Secrets and variables → Actions → New repository secret**.
2. Añade estos secretos:
   - `FIREBASE_SERVICE_ACCOUNT_JSON`: pega el contenido completo de `firebase-service-account.json`.
   - `SUPER_ADMIN_EMAILS`: tu correo de Google.
   - *(Opcional, para lecturas durante sesión en directo)* `OPENF1_USERNAME` y `OPENF1_PASSWORD`.
   - *(Opcional, para autodespliegue de la web al hacer push)* `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`.
3. En la pestaña **Actions** de GitHub verás el workflow **«Sync OpenF1 to Firestore»**, que se ejecuta automáticamente viernes/sábado/domingo y también puedes lanzar a mano con el botón **Run workflow**.
