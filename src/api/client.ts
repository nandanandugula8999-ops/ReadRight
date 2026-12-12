import type {
  PredictRequest,
  PredictResponse,
  ScreeningSummaryRequest,
  ScreeningSummaryResponse,
} from '../types';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() === 'true';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function mockPredict(letter: string): PredictResponse {
  // Realistic fake: letters commonly reversed get higher reversal chance.
  const commonlyReversed = ['b', 'd', 'p', 'q', 'n', 'u', 'm', 'w', 's', 'z'];
  const baseReversalChance = commonlyReversed.includes(letter.toLowerCase()) ? 0.35 : 0.12;
  const isReversal = Math.random() < baseReversalChance;
  const confidence = isReversal
    ? 0.62 + Math.random() * 0.33
    : 0.7 + Math.random() * 0.28;
  return {
    letter,
    prediction: isReversal ? 'reversal' : 'normal',
    confidence: Math.min(0.99, Number(confidence.toFixed(2))),
  };
}

export async function predictHandwriting(req: PredictRequest): Promise<PredictResponse> {
  if (USE_MOCK) {
    await delay(700 + Math.random() * 700);
    return mockPredict(req.targetLetter);
  }

  const form = new FormData();
  form.append('image', req.image, `${req.targetLetter || 'letter'}.png`);
  form.append('target_letter', req.targetLetter);

  const res = await fetch(`${BASE_URL}/predict`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Prediction failed (${res.status})`);
  }
  return (await res.json()) as PredictResponse;
}

export async function getScreeningSummary(req: ScreeningSummaryRequest): Promise<ScreeningSummaryResponse> {
  // Client-side computation is the source of truth for the summary.
  // We attempt the backend endpoint; if unavailable we compute locally.
  if (!USE_MOCK && BASE_URL) {
    try {
      const res = await fetch(`${BASE_URL}/screening/summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req),
      });
      if (res.ok) return (await res.json()) as ScreeningSummaryResponse;
    } catch {
      // fall back to local computation
    }
  }
  return computeSummaryLocal(req);
}

export function computeSummaryLocal(req: ScreeningSummaryRequest): ScreeningSummaryResponse {
  const total = req.results.length;
  const reversalItems = req.results.filter((r) => r.prediction === 'reversal');
  const reversal_count = reversalItems.length;

  // Weighted reversal ratio: sum(confidence for reversals) / sum(all confidences)
  const totalWeight = req.results.reduce((s, r) => s + (r.confidence || 0.5), 0) || 1;
  const reversalWeight = reversalItems.reduce((s, r) => s + (r.confidence || 0.5), 0);
  const reversalRatio = reversalWeight / totalWeight; // 0..1

  // Overall confidence = confidence that there IS a concern (higher = more concern)
  // Blend ratio and count proportion for stability on small samples.
  const countRatio = total > 0 ? reversal_count / total : 0;
  const overall_confidence = Math.min(1, Math.max(0, reversalRatio * 0.7 + countRatio * 0.3));

  let band: ScreeningSummaryResponse['band'] = 'low';
  if (overall_confidence >= 0.6 || countRatio >= 0.5) band = 'high';
  else if (overall_confidence >= 0.25 || countRatio >= 0.25) band = 'moderate';

  return {
    overall_confidence: Number(overall_confidence.toFixed(2)),
    band,
    reversal_count,
    total,
  };
}

export const apiConfig = { BASE_URL, USE_MOCK };
