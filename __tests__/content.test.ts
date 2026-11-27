import { allUnits, islands, phonicsPairs } from '../src/content';
import { alphabet } from '../src/content/alphabet';
import { isSpellable } from '../src/engine/lessonBuilder';

const hebrew = /[֐-׿]/;

describe('content', () => {
  it('has globally unique ids', () => {
    const ids = allUnits.flatMap((u) => [u.id, ...u.words.map((w) => w.id), ...u.sentences.map((s) => s.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(allUnits.map((u) => [u.id, u] as const))('%s is complete and playable', (_id, unit) => {
    // Enough material for every game in a lesson.
    expect(unit.words.length).toBeGreaterThanOrEqual(8);
    expect(unit.sentences.length).toBeGreaterThanOrEqual(2);
    expect(unit.words.filter(isSpellable).length).toBeGreaterThanOrEqual(3);
    expect(hebrew.test(unit.titleHe)).toBe(true);

    for (const w of unit.words) {
      expect(w.en.trim()).toBe(w.en);
      expect(w.en).toMatch(/^[a-z][a-z ]*$/i);
      expect(hebrew.test(w.he)).toBe(true);
      expect(w.emoji.length).toBeGreaterThan(0);
    }
    // Pictures must be distinct inside a unit so picture games are unambiguous.
    expect(new Set(unit.words.map((w) => w.emoji)).size).toBe(unit.words.length);

    for (const s of unit.sentences) {
      expect(s.en).toMatch(/^[A-Z]/);
      expect(s.en.split(' ').length).toBeLessThanOrEqual(8);
      expect(hebrew.test(s.he)).toBe(true);
    }
  });

  it('has rich content on every island', () => {
    for (const island of islands) expect(island.units.length).toBeGreaterThanOrEqual(6);
    expect(allUnits.flatMap((u) => u.words).length).toBeGreaterThanOrEqual(300);
  });

  it.each(allUnits.filter((u) => u.story).map((u) => [u.id, u.story!] as const))('story of %s is valid', (_id, story) => {
    expect(story.pages.length).toBeGreaterThanOrEqual(3);
    expect(story.questions.length).toBeGreaterThanOrEqual(2);
    for (const p of story.pages) expect(hebrew.test(p.he)).toBe(true);
    for (const q of story.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(q.options.length);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(hebrew.test(q.qHe)).toBe(true);
    }
  });

  it('phonics pairs are unique and distinguishable', () => {
    expect(new Set(phonicsPairs.map((p) => p.id)).size).toBe(phonicsPairs.length);
    for (const p of phonicsPairs) {
      expect(p.a.en).not.toBe(p.b.en);
      expect(p.a.emoji).not.toBe(p.b.emoji);
    }
  });

  it('uses only emoji that older Android phones can show (Unicode 13 or earlier)', () => {
    const tooNew: [number, number][] = [
      [0x1faa9, 0x1faaf], [0x1fab7, 0x1fabf], [0x1fac3, 0x1facf], [0x1fad7, 0x1fadf],
      [0x1fae0, 0x1faff], [0x1f6dd, 0x1f6df], [0x1f7f0, 0x1f7f0], [0x1fa7b, 0x1fa7f], [0x1fa87, 0x1fa8f],
    ];
    const emojis = [
      ...allUnits.flatMap((u) => [u.emoji, ...u.words.map((w) => w.emoji), ...u.sentences.map((x) => x.emoji ?? '')]),
      ...allUnits.flatMap((u) => u.story?.pages.map((pg) => pg.emoji) ?? []),
      ...phonicsPairs.flatMap((pp) => [pp.a.emoji, pp.b.emoji]),
      ...alphabet.map((l) => l.emoji),
    ];
    const bad = emojis.filter((e) => [...e].some((ch) => tooNew.some(([a, b]) => ch.codePointAt(0)! >= a && ch.codePointAt(0)! <= b)));
    expect(bad).toEqual([]);
  });

  it('letter helper covers a–z with a fitting example word', () => {
    expect(alphabet.map((l) => l.letter).join('')).toBe('abcdefghijklmnopqrstuvwxyz');
    for (const l of alphabet) {
      expect(l.word.includes(l.letter)).toBe(true);
      expect(hebrew.test(l.he)).toBe(true);
    }
  });

  it('every island grade is consistent with its units', () => {
    for (const island of islands) for (const u of island.units) expect(u.grade).toBe(island.grade);
  });
});
