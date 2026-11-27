import { allUnits } from '../src/content';
import { sharesTheme, UNIT_THEMES } from '../src/content/themes';
import {
  buildLesson,
  buildMixLesson,
  makeMissingRounds,
  makeOddRounds,
  MIX_ID,
  spreadPairs,
} from '../src/engine/lessonBuilder';
import { seeded } from '../src/engine/random';

describe('themes', () => {
  it('every unit has themes', () => {
    for (const u of allUnits) expect(UNIT_THEMES[u.id]?.length ?? 0).toBeGreaterThan(0);
    expect(Object.keys(UNIT_THEMES).every((id) => allUnits.some((u) => u.id === id))).toBe(true);
  });

  it('every unit has partners for Odd One Out', () => {
    for (const u of allUnits) expect(allUnits.filter((o) => !sharesTheme(o.id, u.id)).length).toBeGreaterThanOrEqual(5);
  });
});

describe('odd one out', () => {
  it('makes unambiguous rounds for every unit', () => {
    for (const unit of allUnits) {
      const rounds = makeOddRounds([unit], allUnits, 5, seeded(unit.id.length * 31));
      expect(rounds.length).toBe(5);
      for (const r of rounds) {
        expect(r.options).toHaveLength(4);
        expect(r.options.filter((o) => o.id === r.odd.id)).toHaveLength(1);
        const group = r.options.filter((o) => o.id !== r.odd.id);
        expect(group.every((g) => unit.words.includes(g))).toBe(true);
        expect(unit.words.some((w) => w.en === r.odd.en || w.emoji === r.odd.emoji)).toBe(false);
      }
      expect(new Set(rounds.map((r) => r.odd.id)).size).toBe(rounds.length);
    }
  });
});

describe('missing letter', () => {
  it('hides one letter and always offers it among 3 distinct choices', () => {
    const rng = seeded(7);
    for (const unit of allUnits) {
      for (const r of makeMissingRounds(unit.words, 4, rng)) {
        const answer = r.word.en.toLowerCase()[r.index];
        expect(r.options).toHaveLength(3);
        expect(new Set(r.options).size).toBe(3);
        expect(r.options).toContain(answer);
      }
    }
  });
});

describe('surprise mix lesson', () => {
  it('mixes words from the played units into several games', () => {
    const played = allUnits.filter((u) => u.grade === 3).slice(0, 3);
    for (let seed = 1; seed < 20; seed++) {
      const lesson = buildMixLesson(played, allUnits, seeded(seed));
      expect(lesson.unitId).toBe(MIX_ID);
      expect(lesson.steps[0].kind).toBe('balloon');
      expect(lesson.steps.length).toBeGreaterThanOrEqual(4);
      expect(new Set(lesson.steps.map((s) => s.kind)).size).toBe(lesson.steps.length);
      const playedWords = new Set(played.flatMap((u) => u.words.map((w) => w.id)));
      const first = lesson.steps[0];
      if (first.kind === 'balloon') {
        for (const r of first.rounds) {
          expect(playedWords.has(r.target.id)).toBe(true);
          expect(new Set(r.options.map((o) => o.emoji)).size).toBe(r.options.length);
        }
      }
    }
  });

  it('regular lessons can include the new games', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed < 80; seed++) {
      const lesson = buildLesson(allUnits[0], [], seeded(seed), { otherUnits: allUnits });
      lesson.steps.forEach((s) => kinds.add(s.kind));
    }
    expect(kinds.has('odd')).toBe(true);
    expect(kinds.has('missing')).toBe(true);
  });
});

describe('memory layout', () => {
  it('never puts a card right next to (or above) its partner', () => {
    const cards = ['a', 'b', 'c', 'd', 'e', 'f'].flatMap((id) => [`${id}-p`, `${id}-w`]);
    for (let seed = 1; seed < 50; seed++) {
      const order = spreadPairs(cards, (c) => c[0], 3, seeded(seed));
      expect([...order].sort()).toEqual([...cards].sort());
      for (let i = 0; i < order.length; i++) {
        const right = i % 3 < 2 ? order[i + 1] : undefined;
        const below = order[i + 3];
        expect(right?.[0]).not.toBe(order[i][0]);
        expect(below?.[0]).not.toBe(order[i][0]);
      }
    }
  });
});
