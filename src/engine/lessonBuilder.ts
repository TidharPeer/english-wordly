import type { PhonicsPair, Sentence, Story, Unit, Word } from '../content/schema';
import { sharesTheme } from '../content/themes';
import { sample, shuffle, type Rng } from './random';

export interface ChoiceRound {
  target: Word;
  options: Word[];
}

export interface SpeedItem {
  word: Word;
  /** Picture shown next to the word – sometimes it belongs to another word. */
  shownEmoji: string;
  match: boolean;
}

export interface SayItem {
  id: string;
  text: string;
  emoji: string;
  he: string;
  wordId?: string;
}

export interface SoundRound {
  pair: PhonicsPair;
  target: 'a' | 'b';
}

export interface OddRound {
  /** Three pictures that belong together plus the odd one, shuffled. */
  options: Word[];
  odd: Word;
  groupTitle: string;
  groupTitleHe: string;
}

export interface MissingRound {
  word: Word;
  /** Index of the hidden letter. */
  index: number;
  options: string[];
}

export type LessonStep =
  | { kind: 'balloon'; rounds: ChoiceRound[] }
  | { kind: 'memory'; pairs: Word[] }
  | { kind: 'spell'; words: Word[] }
  | { kind: 'sentence'; sentences: Sentence[] }
  | { kind: 'speed'; items: SpeedItem[]; seconds: number }
  | { kind: 'say'; items: SayItem[] }
  | { kind: 'sound'; rounds: SoundRound[] }
  | { kind: 'story'; story: Story }
  | { kind: 'odd'; rounds: OddRound[] }
  | { kind: 'missing'; rounds: MissingRound[] };

export type GameKind = LessonStep['kind'];

export interface Lesson {
  unitId: string;
  steps: LessonStep[];
}

export const LESSON_SIZES = {
  balloonRounds: 6,
  memoryPairs: 6,
  spellWords: 3,
  sentences: 2,
  options: 4,
  maxReview: 2,
  speedItems: 16,
  speedSeconds: 40,
  sayItems: 3,
  soundRounds: 5,
  oddRounds: 5,
  missingRounds: 4,
};

/** Spell It works best with short single words. */
export const isSpellable = (w: Word) => /^[a-z]{2,7}$/i.test(w.en);

export function makeChoiceRounds(targets: Word[], pool: Word[], nOptions: number, rng: Rng): ChoiceRound[] {
  return targets.map((target) => {
    const distractors: Word[] = [];
    for (const w of shuffle(pool, rng)) {
      if (distractors.length >= nOptions - 1) break;
      const clash = [target, ...distractors].some((d) => d.id === w.id || d.emoji === w.emoji || d.en === w.en);
      if (!clash) distractors.push(w);
    }
    return { target, options: shuffle([target, ...distractors], rng) };
  });
}

export function makeSpeedItems(words: Word[], n: number, rng: Rng): SpeedItem[] {
  const items: SpeedItem[] = [];
  for (let i = 0; i < n; i++) {
    const word = words[Math.floor(rng() * words.length)];
    const others = words.filter((w) => w.emoji !== word.emoji);
    const match = others.length === 0 || rng() < 0.5;
    const shownEmoji = match ? word.emoji : others[Math.floor(rng() * others.length)].emoji;
    items.push({ word, shownEmoji, match });
  }
  return items;
}

export function makeSoundRounds(pairs: PhonicsPair[], n: number, rng: Rng): SoundRound[] {
  return sample(pairs, n, rng).map((pair) => ({ pair, target: rng() < 0.5 ? 'a' : 'b' }));
}

function makeSayItems(unit: Unit, rng: Rng): SayItem[] {
  const words = sample(unit.words, unit.grade >= 5 ? 2 : LESSON_SIZES.sayItems, rng).map<SayItem>((w) => ({
    id: w.id,
    text: w.en,
    emoji: w.emoji,
    he: w.he,
    wordId: w.id,
  }));
  if (unit.grade < 5 || unit.sentences.length === 0) return words;
  const s = sample(unit.sentences, 1, rng)[0];
  return [...words, { id: s.id, text: s.en, emoji: s.emoji ?? '💬', he: s.he }];
}

export interface BuildOptions {
  /** First time playing this unit: favor learning games and always include the story. */
  firstTime?: boolean;
  phonics?: PhonicsPair[];
  /** Other units to borrow "odd" pictures from in Odd One Out. */
  otherUnits?: Unit[];
}

/**
 * Builds one lesson for a unit. The first game is always Balloon Pop (with review words mixed in);
 * the rest is a random mix so every replay feels different.
 */
export function buildLesson(unit: Unit, reviewWords: Word[] = [], rng: Rng = Math.random, opts: BuildOptions = {}): Lesson {
  const S = LESSON_SIZES;
  const review = sample(
    reviewWords.filter((w) => !unit.words.some((u) => u.id === w.id)),
    S.maxReview,
    rng,
  );
  const unitTargets = sample(unit.words, S.balloonRounds - review.length, rng);
  const balloonTargets = shuffle([...unitTargets, ...review], rng);
  const pool = [...unit.words, ...review];

  const steps: LessonStep[] = [{ kind: 'balloon', rounds: makeChoiceRounds(balloonTargets, pool, S.options, rng) }];

  // 2. Memory, Speed Round or Odd One Out
  const odd = opts.otherUnits?.length ? makeOddRounds([unit], opts.otherUnits, S.oddRounds, rng) : [];
  const r2 = rng();
  if (opts.firstTime || r2 < 0.35) steps.push({ kind: 'memory', pairs: sample(unit.words, S.memoryPairs, rng) });
  else if (r2 < 0.7 || odd.length < 3) steps.push({ kind: 'speed', items: makeSpeedItems(unit.words, S.speedItems, rng), seconds: S.speedSeconds });
  else steps.push({ kind: 'odd', rounds: odd });

  // 3. Spell It, Missing Letter or Say It
  const spellWords = sample(unit.words.filter(isSpellable), S.spellWords, rng);
  const r3 = rng();
  if (spellWords.length >= 2 && r3 < 0.4) steps.push({ kind: 'spell', words: spellWords });
  else if (r3 < 0.65 && unit.words.filter(isSpellable).length >= 3)
    steps.push({ kind: 'missing', rounds: makeMissingRounds(unit.words, S.missingRounds, rng) });
  else steps.push({ kind: 'say', items: makeSayItems(unit, rng) });

  // 4. Sentence Builder or Sound Detective
  const sentences = sample(unit.sentences, S.sentences, rng);
  const phonics = opts.phonics ?? [];
  if (sentences.length > 0 && (phonics.length < 2 || rng() < 0.65)) steps.push({ kind: 'sentence', sentences });
  else if (phonics.length >= 2) steps.push({ kind: 'sound', rounds: makeSoundRounds(phonics, S.soundRounds, rng) });

  // 5. Story Time
  if (unit.story && (opts.firstTime || rng() < 0.5)) steps.push({ kind: 'story', story: unit.story });

  return { unitId: unit.id, steps };
}

export const REVIEW_ID = 'review';
export const MIN_REVIEW_WORDS = 4;

/** Treasure-chest review: only words the child found hard / are due. */
export function buildReviewLesson(words: Word[], extraPool: Word[], rng: Rng = Math.random): Lesson {
  const S = LESSON_SIZES;
  const targets = sample(words, S.balloonRounds, rng);
  const pool = [...words, ...sample(extraPool, 12, rng)];
  const steps: LessonStep[] = [{ kind: 'balloon', rounds: makeChoiceRounds(targets, pool, S.options, rng) }];
  const spell = sample(words.filter(isSpellable), S.spellWords, rng);
  if (spell.length >= 2) steps.push({ kind: 'spell', words: spell });
  steps.push({ kind: 'speed', items: makeSpeedItems(pool, S.speedItems, rng), seconds: 30 });
  if (words.length >= S.memoryPairs) steps.push({ kind: 'memory', pairs: sample(words, S.memoryPairs, rng) });
  return { unitId: REVIEW_ID, steps };
}

/**
 * Odd One Out: three words from one of `groupUnits` plus one from a unit with no shared theme.
 */
export function makeOddRounds(groupUnits: Unit[], otherUnits: Unit[], n: number, rng: Rng): OddRound[] {
  const rounds: OddRound[] = [];
  const usedOdd = new Set<string>();
  for (let i = 0; i < n * 3 && rounds.length < n; i++) {
    const group = groupUnits[Math.floor(rng() * groupUnits.length)];
    const candidates = otherUnits.filter((u) => u.id !== group.id && !sharesTheme(u.id, group.id));
    if (candidates.length === 0 || group.words.length < 3) continue;
    const from = candidates[Math.floor(rng() * candidates.length)];
    const clash = (w: Word) => group.words.some((g) => g.en === w.en || g.emoji === w.emoji);
    const odd = shuffle(from.words, rng).find((w) => !clash(w) && !usedOdd.has(w.id));
    if (!odd) continue;
    usedOdd.add(odd.id);
    const three = sample(group.words, 3, rng);
    rounds.push({ odd, options: shuffle([...three, odd], rng), groupTitle: group.title, groupTitleHe: group.titleHe });
  }
  return rounds;
}

/** Missing Letter: a spellable word with one hidden letter and three letters to choose from. */
export function makeMissingRounds(words: Word[], n: number, rng: Rng): MissingRound[] {
  const pool = words.filter((w) => isSpellable(w) && w.en.length >= 3);
  return sample(pool, n, rng).map((word) => {
    const letters = word.en.toLowerCase();
    // Prefer hiding a vowel – the hardest part for Hebrew speakers, whose writing skips vowels.
    const vowels = [...letters].map((c, i) => ('aeiou'.includes(c) ? i : -1)).filter((i) => i >= 0);
    const index = vowels.length && rng() < 0.65 ? vowels[Math.floor(rng() * vowels.length)] : Math.floor(rng() * letters.length);
    const answer = letters[index];
    const isVowel = 'aeiou'.includes(answer);
    const decoyPool = (isVowel ? 'aeiouy' : 'bcdfghklmnprstvwz').split('').filter((c) => c !== answer);
    return { word, index, options: shuffle([answer, ...sample(decoyPool, 2, rng)], rng) };
  });
}

export const MIX_ID = 'mix';
export const MIN_MIX_UNITS = 2;

/** Drops words whose picture or spelling repeats, so mixed games stay unambiguous. */
function uniqueWords(words: Word[]): Word[] {
  const seen = new Set<string>();
  return words.filter((w) => {
    const keys = [`e:${w.emoji}`, `w:${w.en.toLowerCase()}`];
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}

/**
 * Surprise lesson: random words from every unit the child has played, in a random set of games.
 */
export function buildMixLesson(units: Unit[], allUnitsPool: Unit[], rng: Rng = Math.random): Lesson {
  const S = LESSON_SIZES;
  const words = uniqueWords(shuffle(units.flatMap((u) => u.words), rng));
  const targets = sample(words, S.balloonRounds, rng);
  const first: LessonStep = { kind: 'balloon', rounds: makeChoiceRounds(targets, words, S.options, rng) };

  const rest: LessonStep[] = [];
  const odd = makeOddRounds(units, allUnitsPool, S.oddRounds, rng);
  if (odd.length >= 3) rest.push({ kind: 'odd', rounds: odd });
  if (rng() < 0.5) rest.push({ kind: 'missing', rounds: makeMissingRounds(words, S.missingRounds, rng) });
  else rest.push({ kind: 'spell', words: sample(words.filter(isSpellable), S.spellWords, rng) });
  if (rng() < 0.5) rest.push({ kind: 'speed', items: makeSpeedItems(words, S.speedItems, rng), seconds: S.speedSeconds });
  else rest.push({ kind: 'memory', pairs: sample(words, S.memoryPairs, rng) });
  const sentences = sample(units.flatMap((u) => u.sentences), S.sentences, rng);
  if (sentences.length > 0) rest.push({ kind: 'sentence', sentences });

  return { unitId: MIX_ID, steps: [first, ...shuffle(rest, rng)] };
}

/** Columns of the Memory Match grid. */
export const MEMORY_COLUMNS = 3;

/**
 * Shuffles memory cards so no card sits right next to (or right above/below) its partner –
 * otherwise the game is too easy.
 */
export function spreadPairs<T>(cards: T[], pairOf: (c: T) => string, cols: number, rng: Rng = Math.random): T[] {
  const touching = (a: number, b: number) => {
    const [ra, ca, rb, cb] = [Math.floor(a / cols), a % cols, Math.floor(b / cols), b % cols];
    return (ra === rb && Math.abs(ca - cb) === 1) || (ca === cb && Math.abs(ra - rb) === 1);
  };
  let best = shuffle(cards, rng);
  let bestScore = Infinity;
  for (let attempt = 0; attempt < 300 && bestScore > 0; attempt++) {
    const order = attempt === 0 ? best : shuffle(cards, rng);
    let score = 0;
    for (let i = 0; i < order.length; i++)
      for (let j = i + 1; j < order.length; j++) if (pairOf(order[i]) === pairOf(order[j]) && touching(i, j)) score++;
    if (score < bestScore) [best, bestScore] = [order, score];
  }
  return best;
}

/** Letter tiles for Spell It: the word's letters plus a few decoys, shuffled. */
export function spellTiles(word: string, rng: Rng = Math.random, decoys = 2): string[] {
  const letters = word.toLowerCase().split('');
  const alphabet = 'abcdefghijklmnopqrstuvwxyz'.split('').filter((c) => !letters.includes(c));
  return shuffle([...letters, ...sample(alphabet, decoys, rng)], rng);
}

/** Word blocks for Sentence Builder (punctuation stripped, original casing kept). */
export function sentenceTokens(sentence: string): string[] {
  return sentence.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean);
}
