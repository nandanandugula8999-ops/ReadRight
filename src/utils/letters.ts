export const DEFAULT_TARGET_LETTERS = ['b', 'd', 'p', 'q', 'n', 'u', 'm', 'w', 's', 'z'];

export const LETTER_PRESETS: { label: string; letters: string[] }[] = [
  { label: 'Commonly reversed (recommended)', letters: ['b', 'd', 'p', 'q', 'n', 'u', 'm', 'w', 's', 'z'] },
  { label: 'b / d / p / q focus', letters: ['b', 'd', 'p', 'q', 'b', 'd', 'p', 'q'] },
  { label: 'Mirror pairs mix', letters: ['m', 'w', 'n', 'u', 's', 'z', 'b', 'd'] },
];

export function normalizeLetterInput(input: string): string[] {
  // Accept comma/space separated, keep single chars, dedupe by position not value (repeats allowed? no, but allow)
  return input
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s) => s.length === 1 && /[a-zA-Z]/.test(s))
    .map((s) => s.toLowerCase());
}

export function pickLetters(letters: string[], count: number): string[] {
  if (letters.length === 0) return DEFAULT_TARGET_LETTERS.slice(0, count);
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(letters[i % letters.length]);
  return out;
}
