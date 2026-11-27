import type { Grade, Island } from '../content/schema';

export interface ProgressView {
  grade: Grade;
  stars: Record<string, number>;
}

export function isIslandUnlocked(islands: Island[], island: Island, p: ProgressView): boolean {
  if (island.units.length === 0) return false;
  if (island.grade <= p.grade) return true;
  const prev = islands.find((i) => i.grade === island.grade - 1);
  return !!prev && prev.units.length > 0 && prev.units.every((u) => (p.stars[u.id] ?? 0) > 0) && isIslandUnlocked(islands, prev, p);
}

export function isUnitUnlocked(islands: Island[], island: Island, index: number, p: ProgressView): boolean {
  if (!isIslandUnlocked(islands, island, p)) return false;
  // Islands below the child's grade are fully open for warm-up practice.
  if (island.grade < p.grade || index === 0) return true;
  return (p.stars[island.units[index - 1].id] ?? 0) > 0;
}

/** The unit the child should play next: first unlocked unit without stars, on the highest open island. */
export function nextUnitId(islands: Island[], p: ProgressView): string | null {
  const open = islands.filter((i) => isIslandUnlocked(islands, i, p) && i.grade >= p.grade);
  for (const island of open) {
    for (let i = 0; i < island.units.length; i++) {
      if (isUnitUnlocked(islands, island, i, p) && !p.stars[island.units[i].id]) return island.units[i].id;
    }
  }
  return null;
}
