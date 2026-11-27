import { grade3Units } from './grade3';
import { grade4Units } from './grade4';
import { grade5Units } from './grade5';
import { grade6Units } from './grade6';
import type { Grade, Island, Unit, Word } from './schema';

export const islands: Island[] = [
  { grade: 3, name: 'Sunny Island', nameHe: 'אי השמש', emoji: '🏝️', color: '#FFE082', units: grade3Units },
  { grade: 4, name: 'Jungle Island', nameHe: 'אי הג׳ונגל', emoji: '🌴', color: '#A5D6A7', units: grade4Units },
  { grade: 5, name: 'Volcano Island', nameHe: 'אי הר הגעש', emoji: '🌋', color: '#FFAB91', units: grade5Units },
  { grade: 6, name: 'Space Island', nameHe: 'אי החלל', emoji: '🚀', color: '#B39DDB', units: grade6Units },
];

export const allUnits: Unit[] = islands.flatMap((i) => i.units);
export const allWords: Word[] = allUnits.flatMap((u) => u.words);

const unitById = new Map(allUnits.map((u) => [u.id, u]));
const wordById = new Map<string, Word>(allWords.map((w) => [w.id, w] as const));
const unitOfWord = new Map<string, Unit>(allUnits.flatMap((u) => u.words.map((w) => [w.id, u] as const)));

export const getUnit = (id: string) => unitById.get(id);
export const getWord = (id: string) => wordById.get(id);
export const getUnitOfWord = (wordId: string) => unitOfWord.get(wordId);
export const getIsland = (grade: Grade) => islands.find((i) => i.grade === grade)!;

export { phonicsPairs } from './phonics';
export type { Grade, Island, PhonicsPair, Sentence, Story, Unit, Word } from './schema';
