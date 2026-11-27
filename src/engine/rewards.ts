import type { GameKind } from './lessonBuilder';
import { daysBetween } from './srs';

export interface GameResult {
  /** Per-item outcome; an item counts as correct only if solved on the first try. */
  items: { wordId?: string; correct: boolean }[];
  /** Which game produced this result (set by the lesson runner). */
  kind?: GameKind;
}

export function accuracy(results: GameResult[]): number {
  const all = results.flatMap((r) => r.items);
  if (all.length === 0) return 1;
  return all.filter((i) => i.correct).length / all.length;
}

/** 1–3 stars. Finishing always gives at least one star — no failing. */
export function starsFor(acc: number): 1 | 2 | 3 {
  if (acc >= 0.9) return 3;
  if (acc >= 0.7) return 2;
  return 1;
}

export function coinsFor(stars: number, prevBestStars: number): number {
  const base = 10 + stars * 5;
  const firstClear = prevBestStars === 0 ? 20 : 0;
  const improved = stars > prevBestStars && prevBestStars > 0 ? 10 : 0;
  return base + firstClear + improved;
}

export interface Streak {
  count: number;
  /** Day key of the last day a lesson was finished. */
  lastDay: string | null;
  /** Freezes save the streak if exactly one day was missed. One is granted each week. */
  freezes: number;
  lastFreezeGrant: string | null;
}

export const newStreak = (): Streak => ({ count: 0, lastDay: null, freezes: 1, lastFreezeGrant: null });

export function updateStreak(s: Streak, today: string): { streak: Streak; usedFreeze: boolean; increased: boolean } {
  let freezes = s.freezes;
  let lastFreezeGrant = s.lastFreezeGrant;
  if (!lastFreezeGrant || daysBetween(lastFreezeGrant, today) >= 7) {
    freezes = Math.min(freezes + 1, 2);
    lastFreezeGrant = today;
  }

  if (s.lastDay === today) {
    return { streak: { ...s, freezes, lastFreezeGrant }, usedFreeze: false, increased: false };
  }
  const gap = s.lastDay ? daysBetween(s.lastDay, today) : Infinity;
  let count: number;
  let usedFreeze = false;
  if (gap === 1) count = s.count + 1;
  else if (gap === 2 && freezes > 0) {
    count = s.count + 1;
    freezes -= 1;
    usedFreeze = true;
  } else count = 1;

  return { streak: { count, lastDay: today, freezes, lastFreezeGrant }, usedFreeze, increased: true };
}

/** Streak as displayed: 0 if the child missed more days than a freeze can cover. */
export function displayStreak(s: Streak, today: string): number {
  if (!s.lastDay) return 0;
  const gap = daysBetween(s.lastDay, today);
  if (gap <= 1) return s.count;
  if (gap === 2 && s.freezes > 0) return s.count;
  return 0;
}
