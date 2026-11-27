/**
 * Leitner-box spaced repetition. Each word sits in a box 0..5.
 * Correct answer → next box (longer wait); mistake → back to box 1 (review tomorrow).
 */
export interface WordProgress {
  box: number;
  /** Day key (YYYY-MM-DD) when the word should be reviewed. */
  due: string;
  correct: number;
  wrong: number;
}

export const BOX_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14];
export const MASTERED_BOX = 4;

export function dayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + days));
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function updateWord(prev: WordProgress | undefined, correct: boolean, today: string): WordProgress {
  const p = prev ?? { box: 0, due: today, correct: 0, wrong: 0 };
  const box = correct ? Math.min(p.box + 1, BOX_INTERVAL_DAYS.length - 1) : 1;
  return {
    box,
    due: addDays(today, BOX_INTERVAL_DAYS[box]),
    correct: p.correct + (correct ? 1 : 0),
    wrong: p.wrong + (correct ? 0 : 1),
  };
}

/** Word ids that are due for review today, weakest first. */
export function dueWords(words: Record<string, WordProgress>, today: string): string[] {
  return Object.entries(words)
    .filter(([, p]) => p.due <= today)
    .sort(([, a], [, b]) => a.box - b.box || b.wrong - a.wrong)
    .map(([id]) => id);
}

export const isMastered = (p?: WordProgress) => !!p && p.box >= MASTERED_BOX;
