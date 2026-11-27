export type Grade = 3 | 4 | 5 | 6;

export interface Word {
  /** Globally unique, e.g. "g3-animals-cat" */
  id: string;
  en: string;
  he: string;
  /** Picture shown for the word (emoji for v1; custom art later). */
  emoji: string;
}

export interface Sentence {
  id: string;
  en: string;
  he: string;
  /** Optional emoji to illustrate the sentence. */
  emoji?: string;
}

export interface StoryPage {
  en: string;
  he: string;
  emoji: string;
}

export interface StoryQuestion {
  q: string;
  qHe: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
}

export interface Story {
  title: string;
  titleHe: string;
  pages: StoryPage[];
  questions: StoryQuestion[];
}

export interface Unit {
  id: string;
  grade: Grade;
  title: string;
  titleHe: string;
  emoji: string;
  color: string;
  /** Short Hebrew tip from Pip about a typical difficulty in this unit. */
  tipHe?: string;
  words: Word[];
  sentences: Sentence[];
  story?: Story;
}

export interface Island {
  grade: Grade;
  name: string;
  nameHe: string;
  emoji: string;
  color: string;
  units: Unit[];
}

/** Two words that differ by one sound that is tricky for Hebrew speakers (ship/chip, pear/bear…). */
export interface PhonicsPair {
  id: string;
  focus: string;
  tipHe: string;
  a: { en: string; emoji: string };
  b: { en: string; emoji: string };
}
