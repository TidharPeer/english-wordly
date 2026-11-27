import { allUnits } from '../src/content';
import { gendered, hasGenderMarkers } from '../src/content/gender';
import { applyLesson, chestReady, claimableCount, ensureToday, questsForDay, rollChest } from '../src/engine/quests';
import { seeded } from '../src/engine/random';

const event = { stars: 2, kinds: ['balloon', 'memory', 'story'] as const, perfectGames: 1, newWords: 5, spoken: 0 };

describe('daily quests', () => {
  it('gives 3 distinct quests, always including finishing lessons, stable for the day', () => {
    const a = questsForDay('2026-11-27', 'kid1');
    expect(a.quests).toHaveLength(3);
    expect(a.quests[0].kind).toBe('lessons');
    expect(new Set(a.quests.map((q) => q.kind)).size).toBe(3);
    expect(questsForDay('2026-11-27', 'kid1')).toEqual(a);
  });

  it('varies from day to day', () => {
    const days = Array.from({ length: 10 }, (_, i) => questsForDay(`2026-12-${String(i + 1).padStart(2, '0')}`, 'kid1'));
    expect(new Set(days.map((d) => d.quests.map((q) => q.kind).join())).size).toBeGreaterThan(2);
  });

  it('resets on a new day', () => {
    const old = { ...questsForDay('2026-11-26', 'k'), chestClaimed: true };
    expect(ensureToday(old, '2026-11-27', 'k').chestClaimed).toBe(false);
    expect(ensureToday(old, '2026-11-26', 'k')).toBe(old);
  });

  it('tracks progress, caps at target, and unlocks the chest after claiming all', () => {
    let dq = questsForDay('2026-11-27', 'kid1');
    dq = { ...dq, quests: [
      { kind: 'lessons', target: 2, progress: 0, claimed: false },
      { kind: 'story', target: 1, progress: 0, claimed: false },
      { kind: 'newWords', target: 8, progress: 0, claimed: false },
    ] };
    dq = applyLesson(dq, { ...event, kinds: [...event.kinds] });
    expect(dq.quests.map((q) => q.progress)).toEqual([1, 1, 5]);
    dq = applyLesson(dq, { ...event, kinds: [...event.kinds] });
    expect(dq.quests.map((q) => q.progress)).toEqual([2, 1, 8]);
    expect(claimableCount(dq)).toBe(3);
    expect(chestReady(dq)).toBe(false);
    dq = { ...dq, quests: dq.quests.map((q) => ({ ...q, claimed: true })) };
    expect(chestReady(dq)).toBe(true);
  });

  it('chest gives coins, stickers and rare jackpots', () => {
    const rng = seeded(11);
    const kinds = new Set(Array.from({ length: 300 }, () => rollChest(rng).kind));
    expect(kinds).toEqual(new Set(['coins', 'sticker', 'jackpot']));
  });
});

describe('gendered Hebrew', () => {
  it('picks boy/girl forms and defaults to boy', () => {
    expect(gendered('אני {אוהב|אוהבת} פיצה', 'girl')).toBe('אני אוהבת פיצה');
    expect(gendered('אני {אוהב|אוהבת} פיצה', 'boy')).toBe('אני אוהב פיצה');
    expect(gendered('אני {אוהב|אוהבת} פיצה')).toBe('אני אוהב פיצה');
    expect(gendered('בלי סימון')).toBe('בלי סימון');
  });

  it('all content markers are well-formed', () => {
    const texts = allUnits.flatMap((u) => [
      u.tipHe ?? '',
      ...u.sentences.map((s) => s.he),
      ...(u.story?.pages.map((p) => p.he) ?? []),
    ]);
    expect(texts.some(hasGenderMarkers)).toBe(true);
    for (const t of texts) for (const g of ['boy', 'girl'] as const) expect(gendered(t, g)).not.toMatch(/[{}|]/);
  });
});
