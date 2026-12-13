# ReadRight - Dyslexia Handwriting Screening (Frontend)

A friendly, production-quality frontend for a **dyslexia screening aid** based on children's handwriting. It is designed for **parents and teachers** (adults) to run a short screening with a child. The writing experience is child-friendly; the rest of the app is calm, clear, and trustworthy for adults.

> **Important:** This is a screening aid, not a medical diagnosis. Only a qualified professional (educational psychologist, paediatrician, or specialist) can diagnose dyslexia.

## Live demo

**https://nandanandugula8999-ops.github.io/ReadRight/**

Sign in with the demo account:

```text
Email:    demo@clinic.com
Password: Demo@1234
```

The hosted build uses mock predictions and mock local accounts (`VITE_USE_MOCK=true`, `VITE_USE_MOCK_AUTH=true`), so the complete screening flow works without a server. To use the real FastAPI model, run the backend locally and start the app with `VITE_USE_MOCK=false`.

## What it does

- **Two input modes**
  - **Interactive whiteboard:** the child draws target letters (commonly reversed set like `b, d, p, q, n, u, m, w, s, z`) on a stylus/touch-friendly canvas.
  - **Photo upload:** an adult uploads/captures a photo of a handwritten letter (with crop/rotate).
- **Per-letter results:** normal vs possible reversal, with confidence.
- **Overall screening summary:** overall confidence gauge + band (Low / Moderate / High), counts, and a simple bar chart.
- **Downloadable PDF report** (client-side).
- **History** stored in `localStorage` (demo/API accounts) or Firestore (Firebase accounts), with a "Delete all data" option.
- **Clinician accounts:** sign in, sign up, password reset, protected routes, inactivity auto-logout and a local audit trail.
- **Mock API mode** so the whole app works without a backend.

## Tech stack

- React + Vite + TypeScript
- Tailwind CSS (custom design system)
- React Router
- Framer Motion (gentle animations)
- jsPDF + html2canvas (client-side PDF export)

## Run it

### Option 1: Open directly (no server)
After building, you can open the app by double-clicking:

`dist/index.html`

This works directly from disk (`file://`) and does not need `npm run dev`.

> Note: `dist/` is not committed to git. On a fresh clone/machine, build it once first (see below).

### Option 2: Developer mode (hot reload)
```bash
npm install
npm run dev
```
Then open the URL printed by Vite (usually `http://localhost:5173`).

## Build (creates the direct-open version)

```bash
npm install
npm run build
```

This generates static files in `dist/`. Open `dist/index.html` in your browser.

After any code change, run `npm run build` again to refresh `dist/`.

## Deployment (GitHub Pages)

The hosted demo is served from the `gh-pages` branch at **https://nandanandugula8999-ops.github.io/ReadRight/**. Because the build uses `base: './'` and `HashRouter`, it works from a project sub-path without any server rewrites.

To publish a new build:

```bash
npm run build
# copy dist/ to a gh-pages branch and push it
git subtree push --prefix dist origin gh-pages
```

The deployed build sets `VITE_USE_MOCK=true` and `VITE_USE_MOCK_AUTH=true`, so it is fully self-contained. Real predictions require a publicly hosted FastAPI backend; set `VITE_API_BASE_URL` to its URL and rebuild with `VITE_USE_MOCK=false`.

## Environment variables

Copy `.env.example` to `.env` and adjust as needed:

```env
# Use the built-in mock predictions (no backend required)
VITE_USE_MOCK=true

# Real backend base URL (used when VITE_USE_MOCK=false)
VITE_API_BASE_URL=http://localhost:8000

# Firebase (optional - enables sign in and cloud-saved history)
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

- `VITE_USE_MOCK=true` (default): returns realistic fake predictions with a short delay. **Lets you demo the full flow without any backend.**
- `VITE_USE_MOCK=false`: calls the real backend endpoints.
- `VITE_USE_MOCK_AUTH=true` (default in `.env`): demo-only localStorage accounts (see below).
- `VITE_USE_MOCK_AUTH=false`: Firebase Auth when the `VITE_FIREBASE_*` keys are present, otherwise the REST auth API at `VITE_API_BASE_URL`.

## Authentication

### How it works

- **Public routes:** `/login`, `/signup`, `/forgot-password`, `/terms`, `/privacy`.
- **Protected routes:** every clinical screen (home/dashboard, child details, consent, whiteboard, upload, results, history, settings, help) is wrapped by `ProtectedRoute`. Signed-out visitors are sent to `/login` and returned to the page they originally requested after signing in.
- Signed-in visits to `/login` or `/signup` redirect to the dashboard.
- A full-page loader is shown while the session is checked on first load.
- "Remember me" stores the session in `localStorage`; without it the session lives in `sessionStorage` and ends when the tab closes.
- Inactivity auto-logout happens after **20 minutes**. A warning modal appears **60 seconds** before the end with "Stay signed in" / "Log out" and a countdown. Mouse, keyboard, touch and pointer/pen activity all count, so drawing on the whiteboard keeps the session alive.
- If an automatic sign-out happens during an unfinished whiteboard or upload screening, progress is saved to `localStorage` and restored when the clinician signs back in.
- After **5 failed sign-ins**, the form locks for **30 seconds** with a visible countdown (persisted across reloads).
- Login, failed login, logout, auto logout, signup and password-reset events are written to a local audit log (`drs_audit_log_v1`) shown under **Settings → Account & security**.

### Demo account (mock mode)

`VITE_USE_MOCK_AUTH=true` shows a dismissible demo hint on the sign-in page:

```text
Email:    demo@clinic.com
Password: Demo@1234
```

The mock stores users in `localStorage`. Passwords are **never stored in plain text** — each user gets a random salt and a SHA-256 hash (Web Crypto API, with a pure-JS fallback for `file://`). This is still a demo: browser-side hashing and localStorage are not production security.

To use your real Firebase account instead, set `VITE_USE_MOCK_AUTH=false` in `.env` and rebuild. To try the REST provider, set `VITE_USE_MOCK_AUTH=false`, leave the Firebase keys blank, and set `VITE_API_BASE_URL`.

### What must be replaced before production

The mock/provider switch is deliberately isolated in `src/api/auth.js`. Before real clinical use:

1. Replace the mock provider with a server-side account system.
2. Hash passwords with **bcrypt or argon2** (never a browser-side hash).
3. Serve over **HTTPS** only and protect sessions with secure, httpOnly, SameSite cookies or short-lived tokens.
4. Rate-limit sign-in server-side and verify email ownership.
5. Move the audit trail and screening records to access-controlled server storage with retention rules.
6. Add role-based permissions, password-reset expiry, and a reviewed privacy/DPA agreement.

### REST auth endpoints (stubs)

When `VITE_USE_MOCK_AUTH=false` and Firebase is not configured, the frontend expects:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/auth/signup` | Create an account |
| `POST` | `/auth/login` | Sign in |
| `POST` | `/auth/logout` | End the session |
| `GET` | `/auth/me` | Restore the current session |
| `POST` | `/auth/password-reset` | Request a reset email |

Requests use `credentials: 'include'` so cookie-based sessions can work.

## Firebase sign-in & cloud storage (optional)

The app works without Firebase (screenings are saved locally in the browser). To enable real accounts and cloud-saved history:

1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication > Sign-in method > Email/Password**.
3. Create a **Cloud Firestore** database.
4. Copy your web app config values into `.env` (see `.env.example`) and set `VITE_USE_MOCK_AUTH=false`.
5. Set Firestore rules to allow each signed-in user to read/write only their own data:

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

6. Restart the dev server / rebuild.

When signed in, screenings are saved to Firestore (`users/{uid}/screenings`) and also kept as a local backup. When signed out, history uses local browser storage.

## Switching from mock to the real backend

1. Set `VITE_USE_MOCK=false` in `.env`.
2. Set `VITE_API_BASE_URL` to your backend URL (e.g. `https://your-api.example.com`).
3. Restart the dev server (or rebuild for the direct-open version).

The frontend calls:

### `POST /predict` (multipart form-data)
- `image` - PNG/JPEG file (the cropped letter image)
- `target_letter` - string (the letter the child was asked to write)

Response JSON:
```json
{ "letter": "b", "prediction": "reversal", "confidence": 0.87 }
```
- `prediction`: `"normal"` | `"reversal"`
- `confidence`: number from `0.0` to `1.0`

### `POST /screening/summary` (JSON)
Body:
```json
{ "results": [{ "letter": "b", "prediction": "reversal", "confidence": 0.87 }] }
```
Response JSON:
```json
{ "overall_confidence": 0.42, "band": "moderate", "reversal_count": 2, "total": 10 }
```
- `band`: `"low" | "moderate" | "high"`

If the summary endpoint is unavailable, the frontend computes the summary locally from per-letter results (confidence-weighted reversal ratio).

## Changing the target letter list

Edit `src/utils/letters.ts`:

- `DEFAULT_TARGET_LETTERS` - the default set used by the whiteboard flow.
- `LETTER_PRESETS` - the named presets shown in the setup screen.

You can also type a custom letter list in the UI before starting a whiteboard session.

## Project structure

```text
src/
  api/auth.js              # Mock/Firebase/REST auth providers (demo warning at top)
  api/auth.d.ts            # Types for the auth layer
  api/client.ts            # API config + predict/summary calls + mock mode
  components/              # UI components (Whiteboard, ResultCard, AuthShell, etc.)
  context/AuthContext.tsx  # Session, inactivity timer, audit-aware auth actions
  context/AppContext.tsx   # Settings, draft child, consent, history state
  pages/                   # Screens (Login, Signup, Home, Whiteboard, Upload, ...)
  utils/audit.ts           # Local authentication audit log
  utils/progress.ts        # Resume snapshot for unfinished screenings
  utils/                   # image export/crop, letter presets, localStorage helpers
  types.ts                 # Shared types (API + app)
  App.tsx                  # Public + protected routes
  main.tsx                 # Entry
  index.css                # Tailwind + theme/design tokens
```

## Privacy & data

- The child's name is **never sent** to the prediction API (only the image + target letter).
- Demo and API accounts keep profiles/history in `localStorage`; Firebase accounts save screenings to Firestore with a local backup.
- Session storage is `localStorage` with "Remember me" or `sessionStorage` without it. Signing out clears the session.
- A **"Delete all data"** button is available in Settings (local data only).
- The local audit log records authentication events only; it never contains passwords or handwriting images.

## Notes

- The whiteboard exports a **cropped, centered, square PNG** (white background, black strokes, padded) with guide lines removed for clean model input.
- Raw stroke data (points + timestamps + pressure) is kept in state during the whiteboard session for possible future use.
- The UI uses dyslexia-friendly defaults (Lexend font, large type, generous spacing, soft contrast) and includes a font/theme switcher.
- The source `index.html` (project root) is the Vite/dev entry. For direct opening, use the built `dist/index.html`.
