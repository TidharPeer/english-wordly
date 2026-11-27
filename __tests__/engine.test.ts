import { grade3Units } from '../src/content/grade3';
import { allWords, islands, phonicsPairs } from '../src/content';
import { isSpeechMatch, similarity } from '../src/audio/match';
import { buildLesson, buildReviewLesson, makeSpeedItems, sentenceTokens, spellTiles } from '../src/engine/lessonBuilder';
import { isIslandUnlocked, isUnitUnlocked, nextUnitId } from '../src/engine/progress';
import { seeded } from '../src/engine/random';
import { accuracy, coinsFor, displayStreak, newStreak, starsFor, updateStreak } from '../src/engine/rewards';
import { addDays, daysBetween, dueWords, updateWord } from '../src/engine/srs';

describe('srs', () => {
  it('moves words up a box on success and back to box 1 on a mistake', () => {
    let p = updateWord(undefined, true, '2026-01-01');
    expect(p.box).toBe(1);
    expect(p.due).toBe('2026-01-02');
    p = updateWord(p, true, '2026-01-02');
    expect(p.box).toBe(2);
    expect(p.due).toBe('2026-01-04');
    p = updateWord(p, false, '2026-01-04');
    expect(p.box).toBe(1);
    expect(p).toMatchObject({ correct: 2, wrong: 1 });
  });

  it('lists due words weakest first', () => {
    const words = {
      a: { box: 3, due: '2026-01-01', correct: 3, wrong: 0 },
      b: { box: 1, due: '2026-01-01', correct: 0, wrong: 2 },
      c: { box: 1, due: '2026-02-01', correct: 0, wrong: 1 },
    };
    expect(dueWords(words, '2026-01-05')).toEqual(['b', 'a']);
  });

  it('handles month boundaries', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(daysBetween('2026-02-27', '2026-03-01')).toBe(2);
  });
});

describe('rewards', () => {
  it('gives stars by accuracy, never zero', () => {
    expect(starsFor(1)).toBe(3);
    expect(starsFor(0.75)).toBe(2);
    expect(starsFor(0)).toBe(1);
  });

  it('computes accuracy across games', () => {
    expect(accuracy([{ items: [{ correct: true }, { correct: false }] }, { items: [{ correct: true }, { correct: true }] }])).toBe(0.75);
    expect(accuracy([])).toBe(1);
  });

  it('gives a first-clear bonus and an improvement bonus', () => {
    expect(coinsFor(2, 0)).toBe(10 + 10 + 20);
    expect(coinsFor(3, 2)).toBe(10 + 15 + 10);
    expect(coinsFor(1, 3)).toBe(15);
  });

  it('counts streaks, uses a freeze for one missed day, and resets after longer gaps', () => {
    let { streak } = updateStreak(newStreak(), '2026-03-01');
    expect(streak.count).toBe(1);
    ({ streak } = updateStreak(streak, '2026-03-01'));
    expect(streak.count).toBe(1);
    ({ streak } = updateStreak(streak, '2026-03-02'));
    expect(streak.count).toBe(2);

    const r = updateStreak(streak, '2026-03-04'); // missed one day
    expect(r.usedFreeze).toBe(true);
    expect(r.streak.count).toBe(3);

    const reset = updateStreak({ ...r.streak, freezes: 0 }, '2026-03-08');
    expect(reset.streak.count).toBe(1);
  });

  it('displays 0 when the streak is broken', () => {
    const s = { count: 5, lastDay: '2026-03-01', freezes: 0, lastFreezeGrant: '2026-03-01' };
    expect(displayStreak(s, '2026-03-02')).toBe(5);
    expect(displayStreak(s, '2026-03-05')).toBe(0);
  });
});

describe('lessonBuilder', () => {
  const unit = grade3Units[0];

  it('always starts with Balloon Pop and has 4–5 varied steps', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const lesson = buildLesson(unit, [], seeded(seed), { phonics: phonicsPairs });
      expect(lesson.steps[0].kind).toBe('balloon');
      expect(lesson.steps.length).toBeGreaterThanOrEqual(4);
      expect(lesson.steps.length).toBeLessThanOrEqual(5);
      expect(new Set(lesson.steps.map((s) => s.kind)).size).toBe(lesson.steps.length);
    }
  });

  it('produces different game mixes across replays', () => {
    const mixes = new Set(
      Array.from({ length: 30 }, (_, i) => buildLesson(unit, [], seeded(i + 1), { phonics: phonicsPairs }).steps.map((s) => s.kind).join()),
    );
    expect(mixes.size).toBeGreaterThan(3);
  });

  it('on first play uses Memory Match and always tells the story', () => {
    const lesson = buildLesson(unit, [], seeded(5), { firstTime: true, phonics: phonicsPairs });
    expect(lesson.steps[1].kind).toBe('memory');
    expect(lesson.steps.at(-1)?.kind).toBe('story');
  });

  it('builds balloon rounds with 4 distinct pictures and one correct answer', () => {
    const lesson = buildLesson(unit, [], seeded(1));
    const balloon = lesson.steps[0];
    if (balloon.kind !== 'balloon') throw new Error();
    for (const r of balloon.rounds) {
      expect(r.options).toHaveLength(4);
      expect(r.options.filter((o) => o.id === r.target.id)).toHaveLength(1);
      expect(new Set(r.options.map((o) => o.emoji)).size).toBe(4);
    }
  });

  it('mixes in review words from other units', () => {
    const review = grade3Units[2].words.slice(0, 5);
    const lesson = buildLesson(unit, review, seeded(2));
    const balloon = lesson.steps[0];
    if (balloon.kind !== 'balloon') throw new Error();
    const reviewTargets = balloon.rounds.filter((r) => review.some((w) => w.id === r.target.id));
    expect(reviewTargets).toHaveLength(2);
  });

  it('speed items: matches show the right picture, non-matches a different one', () => {
    for (const item of makeSpeedItems(unit.words, 50, seeded(9))) {
      expect(item.shownEmoji === item.word.emoji).toBe(item.match);
    }
  });

  it('builds a review lesson from due words', () => {
    const words = allWords.slice(0, 6);
    const lesson = buildReviewLesson(words, allWords, seeded(4));
    expect(lesson.unitId).toBe('review');
    const balloon = lesson.steps[0];
    if (balloon.kind !== 'balloon') throw new Error();
    for (const r of balloon.rounds) expect(words.some((w) => w.id === r.target.id)).toBe(true);
  });

  it('makes spell tiles containing every letter of the word', () => {
    const tiles = spellTiles('rabbit', seeded(3));
    expect(tiles).toHaveLength(8);
    for (const ch of 'rabbit') expect(tiles.filter((t) => t === ch).length).toBeGreaterThanOrEqual('rabbit'.split(ch).length - 1);
  });

  it('tokenizes sentences without punctuation', () => {
    expect(sentenceTokens('I like pizza!')).toEqual(['I', 'like', 'pizza']);
  });
});

describe('progress', () => {
  const [g3, g4, g5] = islands;

  it('opens the child grade island and lower islands fully', () => {
    const p = { grade: 4 as const, stars: {} };
    expect(isIslandUnlocked(islands, g4, p)).toBe(true);
    expect(isUnitUnlocked(islands, g3, 3, p)).toBe(true);
    expect(isUnitUnlocked(islands, g4, 0, p)).toBe(true);
    expect(isUnitUnlocked(islands, g4, 1, p)).toBe(false);
    expect(isIslandUnlocked(islands, g5, p)).toBe(false);
  });

  it('unlocks the next unit after earning stars', () => {
    const p = { grade: 3 as const, stars: { [g3.units[0].id]: 1 } };
    expect(isUnitUnlocked(islands, g3, 1, p)).toBe(true);
    expect(nextUnitId(islands, p)).toBe(g3.units[1].id);
  });

  it('unlocks the next island after finishing the current one', () => {
    const stars = Object.fromEntries(g3.units.map((u) => [u.id, 2]));
    expect(isIslandUnlocked(islands, g4, { grade: 3, stars })).toBe(true);
    expect(nextUnitId(islands, { grade: 3, stars })).toBe(g4.units[0].id);
  });
});

describe('speech matching', () => {
  it('accepts exact and near matches', () => {
    expect(isSpeechMatch(['Cat'], 'cat')).toBe(true);
    expect(isSpeechMatch(['a cat'], 'cat')).toBe(true);
    expect(isSpeechMatch(['elefant'], 'elephant')).toBe(true);
    expect(isSpeechMatch(['I like pizza.'], 'I like pizza')).toBe(true);
    expect(isSpeechMatch(['dog', 'cat'], 'cat')).toBe(true);
  });

  it('rejects different words', () => {
    expect(isSpeechMatch(['dog'], 'cat')).toBe(false);
    expect(isSpeechMatch(['chip'], 'ship')).toBe(false);
    expect(isSpeechMatch([''], 'cat')).toBe(false);
    expect(isSpeechMatch(['I like cake'], 'I like pizza')).toBe(false);
  });

  it('similarity is 1 for identical text', () => {
    expect(similarity('Hello!', 'hello')).toBe(1);
  });
});
