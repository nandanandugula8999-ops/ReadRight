export type PredictionLabel = 'normal' | 'reversal';

export type RiskBand = 'low' | 'moderate' | 'high';

export interface PredictRequest {
  image: Blob;
  targetLetter: string;
}

export interface PredictResponse {
  letter: string;
  prediction: PredictionLabel;
  confidence: number; // 0..1
}

export interface ScreeningSummaryRequestItem {
  letter: string;
  prediction: PredictionLabel;
  confidence: number;
}

export interface ScreeningSummaryRequest {
  results: ScreeningSummaryRequestItem[];
}

export interface ScreeningSummaryResponse {
  overall_confidence: number; // 0..1
  band: RiskBand;
  reversal_count: number;
  total: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  age: number;
  grade: string;
  dominantHand: 'right' | 'left' | 'mixed' | 'unsure';
  language: string;
  conductedBy: 'parent' | 'teacher' | 'other';
  createdAt: string;
}

export interface LetterResult {
  id: string;
  targetLetter: string;
  prediction: PredictionLabel;
  confidence: number; // 0..1
  imageDataUrl: string; // PNG data URL (drawing or photo)
  source: 'whiteboard' | 'upload';
}

export interface ScreeningRecord {
  id: string;
  child: ChildProfile;
  date: string;
  mode: 'whiteboard' | 'upload';
  letters: LetterResult[];
  summary: ScreeningSummaryResponse;
}

export interface ScreeningDraft {
  child: ChildProfile | null;
  consentGiven: boolean;
  mode: 'whiteboard' | 'upload' | null;
  targetLetters: string[];
  letters: LetterResult[];
}

export type ThemeName = 'light' | 'cream' | 'dark';
export type FontChoice = 'lexend' | 'opendyslexic';

export interface AppSettings {
  theme: ThemeName;
  font: FontChoice;
  writingPadConfirmed: boolean | null; // null = not asked
}
