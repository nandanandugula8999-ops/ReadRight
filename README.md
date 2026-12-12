# ReadRight – Dyslexia Handwriting Screening (Frontend)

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

## Setup & run

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (usually `http://localhost:5173`).

Other commands:

```bash
npm run build    # production build
npm run preview  # preview the production build
```

## Environment variables

Copy `.env.example` to `.env` and adjust as needed:

```env
# Use the built-in mock predictions (no backend required)
VITE_USE_MOCK=true

# Real backend base URL (used when VITE_USE_MOCK=false)
VITE_API_BASE_URL=http://localhost:8000
```

- `VITE_USE_MOCK=true` (default): the app returns realistic fake predictions with a short delay. **This lets you demo the full flow without any backend.**
- `VITE_USE_MOCK=false`: the app calls the real backend endpoints.

## Switching from mock to the real backend

1. Set `VITE_USE_MOCK=false` in `.env`.
2. Set `VITE_API_BASE_URL` to your backend URL (e.g. `https://your-api.example.com`).
3. Restart the dev server.

The frontend calls:

### `POST /predict` (multipart form-data)
- `image` – PNG/JPEG file (the cropped letter image)
- `target_letter` – string (the letter the child was asked to write)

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

- `DEFAULT_TARGET_LETTERS` – the default set used by the whiteboard flow.
- `LETTER_PRESETS` – the named presets shown in the setup screen.

You can also type a custom letter list in the UI before starting a whiteboard session.

## Project structure

```
src/
  api/
    client.ts          # API config + predict/summary calls + mock mode
  components/
    Disclaimer.tsx      # Reusable screening disclaimer
    Layout.tsx          # App shell (nav/footer/theme)
    ResultCard.tsx      # Per-letter result card
    ScoreGauge.tsx      # Circular overall score gauge
    UploadDropzone.tsx  # Drag/drop + camera upload
    Whiteboard.tsx      # Pen/touch canvas (Pointer Events, pressure, export)
  context/
    AppContext.tsx      # Settings, draft child, history state
  pages/
    Home.tsx
    ChildDetails.tsx    # Child details + session setup
    Consent.tsx         # Consent + privacy note
    WhiteboardMode.tsx  # Guided draw-one-letter-at-a-time flow
    UploadMode.tsx      # Multi-photo upload + crop/rotate
    Results.tsx         # Report + PDF export
    History.tsx         # Local saved screenings
    About.tsx           # Help/FAQ
    Settings.tsx        # Font/theme/privacy/data deletion
  utils/
    image.ts            # Canvas export, crop, rotate helpers
    letters.ts          # Letter presets and helpers
    storage.ts          # localStorage helpers
  types.ts              # Shared types (API + app)
  App.tsx               # Routes
  main.tsx              # Entry
  index.css             # Tailwind + theme/design tokens
```

## Privacy & data

- The child's name is **never sent** to the prediction API (only the image + target letter).
- Profiles/history are stored only in `localStorage`.
- A **"Delete all data"** button is available in Settings.

## Notes

- The whiteboard exports a **cropped, centered, square PNG** (white background, black strokes, padded) with guide lines removed for clean model input.
- Raw stroke data (points + timestamps + pressure) is kept in state during the whiteboard session for possible future use.
- The UI uses dyslexia-friendly defaults (Lexend font, large type, generous spacing, soft contrast) and includes a font/theme switcher.
