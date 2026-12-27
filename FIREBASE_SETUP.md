# Firebase Setup Guide (Free Spark Plan)

This guide explains how to deploy your own instance of the application on the **Firebase Spark plan (free tier, no billing card required)**. Because Cloud Functions are not available on Spark, server-side rules and scheduled synchronisation are handled by **Firestore Security Rules** and **GitHub Actions**.

---

## Step 1 — Create a Firebase project (Spark plan)

1. Open the [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Select **Create a project** (or **Add project**) and choose a project name.
3. Disable Google Analytics if you do not need it, then select **Create project**.
4. Confirm in the bottom-left corner that the project is on the **Spark (free)** plan. Upgrading to Blaze is not required.

---

## Step 2 — Enable Authentication providers (Google & Email/Password)

1. In the left navigation menu, go to **Build → Authentication** and select **Get started**.
2. Under **Sign-in method**, enable **Google** (pick a project support email address and select **Save**).
3. Under **Sign-in method**, select **Add new provider → Email/Password**, toggle **Enable** (leave Email link disabled), and select **Save**.
4. Under **Settings → Authorised domains**, verify that `localhost`, `<your-project-id>.web.app`, and `<your-project-id>.firebaseapp.com` (plus any custom Hosting site or domain you configure) are listed.

---

## Step 3 — Create the Cloud Firestore database

1. Go to **Build → Firestore Database** and select **Create database**.
2. **Location:** choose the region closest to your players (for example `europe-southwest1` or `eur3`).
3. Start in **production mode** and create the database. Custom rules from [`firestore.rules`](./firestore.rules) will be deployed in Step 6.

---

## Step 4 — Register the web app and create `.env`

1. Go to **Project settings** (gear icon) → **Your apps** → select the **Web (`</>`)** icon.
2. Register the app (for example `porra-f1-web`) and copy the values from the `firebaseConfig` snippet.
3. Copy `.env.example` to `.env` in the repository root and fill in your credentials:

```env
VITE_FIREBASE_API_KEY="AIzaSy..."
VITE_FIREBASE_AUTH_DOMAIN="your-project-id.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project-id.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="1234567890"
VITE_FIREBASE_APP_ID="1:1234567890:web:abcdef..."

# Comma-separated Google emails granted Super-Admin (Race Control) access
VITE_SUPER_ADMIN_EMAILS="you@gmail.com"
```

> **Note:** The active season defaults automatically to the current real calendar year (`new Date().getFullYear()`), so no hardcoded year environment variable is required. `.env` is listed in `.gitignore` and must never be committed.

---

## Step 5 — Download a Service Account key (for sync scripts & GitHub Actions)

1. Go to **Project settings → Service accounts**.
2. Under **Firebase Admin SDK**, select **Generate new private key → Generate key**.
3. Save the downloaded JSON file in the repository root as `firebase-service-account.json` (already excluded by `.gitignore`).

---

## Step 6 — Deploy rules, sync OpenF1, and publish Hosting

From the repository root, run:

### 6.1 Configure Firebase CLI
```bash
cp .firebaserc.example .firebaserc
# Edit .firebaserc and replace the placeholder with your real Firebase Project ID

npx firebase-tools login
```

*(If you use a named Hosting site—such as `porraf1.web.app`—set `"site": "<your-site-id>"` in `firebase.json`.)*

### 6.2 Deploy Firestore Security Rules & indexes
This activates server-side enforcement for:
- Globally unique 3-letter uppercase pilot codes (`^[A-ZÑ]{3}$`) reserved atomically in `pilot_codes/{code}`
- Private league seat caps, unlimited public leagues, and the ≤10-player cap for the 75% anti-copying rule
- Cryptographic server-clock session locks at OpenF1 `date_start` (`request.time < sessionLocks[sessionId]`)
- Per-user prediction isolation and public read-only global standings (`global_standings/{year}__{leagueId}`)

```bash
npx firebase-tools deploy --only firestore
```

### 6.3 Initial OpenF1 synchronisation & Super-Admin registration
```bash
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
SUPER_ADMIN_EMAILS="you@gmail.com" \
npm run sync:openf1
```

By default, `sync-openf1.mjs` synchronises **the current calendar year and the following year** automatically (and refreshes `global_standings` for all leagues). To backfill historical seasons as well, pass `F1_YEARS="2023,2024,2025,2026,2027"`.

### 6.4 Upload optional private translations
To override or extend translations privately in Firestore (`config/translations`) without committing private copy to Git:

```bash
FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
npm run upload:translations ./translations.json
```

*(You can also upload `translations.json` directly from the web app under **Race Control → Private translations**.)*

### 6.5 Build and deploy to Firebase Hosting
```bash
npm run build
npx firebase-tools deploy --only hosting
```

Your site will be live over HTTPS at `https://<your-site-or-project-id>.web.app`.

---

## Step 7 — Optional: import historical predictions from Google Sheets

1. Export your spreadsheet as CSV (**File → Download → Comma-separated values (.csv)**).
2. Sign in to the web app with Google, claim your 3-letter code, and create your league.
3. Import via the UI (**Race Control → Import Google Sheets CSV**) or from the terminal:
   ```bash
   FIREBASE_SERVICE_ACCOUNT_PATH=./firebase-service-account.json \
   LEAGUE_ID="your-league-id" \
   F1_YEAR=2026 \
   npm run migrate:sheets ./predictions.csv
   ```

---

## Step 8 — Automated sync & CI/CD with GitHub Actions

To keep OpenF1 results, session locks, and global standings synchronised automatically throughout race weekends—and optionally deploy to Firebase Hosting on every push to `main`—add the following repository secrets under **GitHub → Settings → Secrets and variables → Actions → New repository secret** *(paste raw values without surrounding quotation marks)*:

### Required for scheduled OpenF1 synchronisation ([`sync-openf1.yml`](./.github/workflows/sync-openf1.yml))
- `FIREBASE_SERVICE_ACCOUNT_JSON` — the full JSON content of your Service Account key (`{ ... }`)
- `SUPER_ADMIN_EMAILS` — comma-separated list of Super-Admin Google emails
- *(Optional)* `OPENF1_USERNAME` and `OPENF1_PASSWORD` — only needed if you use an authenticated OpenF1 account

### Optional for automatic Hosting deployment on push to `main` ([`deploy-hosting.yml`](./.github/workflows/deploy-hosting.yml))
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

*(The deploy workflow automatically reuses `SUPER_ADMIN_EMAILS` as `VITE_SUPER_ADMIN_EMAILS` during the Vite build. Note that GitHub pauses scheduled workflows after 60 days without commits; re-enable them from the **Actions** tab before a new season starts if needed.)*
