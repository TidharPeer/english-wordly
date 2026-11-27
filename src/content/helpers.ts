import type { Grade, Sentence, Story, Unit, Word } from './schema';

type WordTuple = [en: string, he: string, emoji: string];
type SentenceTuple = [en: string, he: string, emoji?: string];

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

/** Compact way to author a unit; ids are derived from the unit id. */
export function unit(def: {
  id: string;
  grade: Grade;
  title: string;
  titleHe: string;
  emoji: string;
  color: string;
  tipHe?: string;
  words: WordTuple[];
  sentences: SentenceTuple[];
  story?: Story;
}): Unit {
  const fullId = `g${def.grade}-${def.id}`;
  const words: Word[] = def.words.map(([en, he, emoji]) => ({
    id: `${fullId}-${slug(en)}`,
    en,
    he,
    emoji,
  }));
  const sentences: Sentence[] = def.sentences.map(([en, he, emoji], i) => ({
    id: `${fullId}-s${i + 1}`,
    en,
    he,
    emoji,
  }));
  return { ...def, id: fullId, words, sentences };
}

/** Story helper: pages as [en, he, emoji]; questions as [q, qHe, options, answerIndex]. */
export function story(
  title: string,
  titleHe: string,
  pages: [string, string, string][],
  questions: [string, string, string[], number][],
): Story {
  return {
    title,
    titleHe,
    pages: pages.map(([en, he, emoji]) => ({ en, he, emoji })),
    questions: questions.map(([q, qHe, options, answer]) => ({ q, qHe, options, answer })),
  };
}
