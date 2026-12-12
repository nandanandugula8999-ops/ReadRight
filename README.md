# ReadRight â€“ Dyslexia Handwriting Screening (Frontend)

A friendly, production-quality frontend for a **dyslexia screening aid** based on children's handwriting. It is designed for **parents and teachers** (adults) to run a short screening with a child. The writing experience is child-friendly; the rest of the app is calm, clear, and trustworthy for adults.

> **Important:** This is a screening aid, not a medical diagnosis. Only a qualified professional (educational psychologist, paediatrician, or specialist) can diagnose dyslexia.

## What it does

- **Two input modes**
  - **Interactive whiteboard:** the child draws target letters (commonly reversed set like `b, d, p, q, n, u, m, w, s, z`) on a stylus/touch-friendly canvas.
  - **Photo upload:** an adult uploads/captures a photo of a handwritten letter (with crop/rotate).
- **Per-letter results:** normal vs possible reversal, with confidence.
- **Overall screening summary:** overall confidence gauge + band (Low / Moderate / High), counts, and a simple bar chart.
- **Downloadable PDF report** (client-side).
- **Local history** stored in `localStorage` with a "Delete all data" option.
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

## Firebase sign-in & cloud storage (optional)

The app works without Firebase (screenings are saved locally in the browser). To enable accounts and cloud-saved history:

1. Create a Firebase project at https://console.firebase.google.com
2. Enable **Authentication > Sign-in method > Email/Password**.
3. Create a **Cloud Firestore** database.
4. Copy your web app config values into `.env` (see `.env.example`).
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
  api/client.ts            # API config + predict/summary calls + mock mode
  components/              # UI components (Whiteboard, ResultCard, ScoreGauge, etc.)
  context/AppContext.tsx   # Settings, draft child, history state
  pages/                   # App screens (Home, Whiteboard, Upload, Results, etc.)
  utils/                   # image export/crop, letter presets, localStorage helpers
  types.ts                 # Shared types (API + app)
  App.tsx                  # Routes
  main.tsx                 # Entry
  index.css                # Tailwind + theme/design tokens
```

## Privacy & data

- The child's name is **never sent** to the prediction API (only the image + target letter).
- Profiles/history are stored only in `localStorage`.
- A **"Delete all data"** button is available in Settings.

## Notes

- The whiteboard exports a **cropped, centered, square PNG** (white background, black strokes, padded) with guide lines removed for clean model input.
- Raw stroke data (points + timestamps + pressure) is kept in state during the whiteboard session for possible future use.
- The UI uses dyslexia-friendly defaults (Lexend font, large type, generous spacing, soft contrast) and includes a font/theme switcher.
- The source `index.html` (project root) is the Vite/dev entry. For direct opening, use the built `dist/index.html`.
