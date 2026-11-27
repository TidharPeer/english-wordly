import type { GameKind } from './lessonBuilder';
import { seeded, shuffle, type Rng } from './random';

export type QuestKind = 'lessons' | 'stars3' | 'newWords' | 'story' | 'speak' | 'speed' | 'perfectGame' | 'sound';

export interface QuestDef {
  kind: QuestKind;
  target: number;
  emoji: string;
  /** Hebrew text; may contain {boy|girl} markers. */
  he: string;
  reward: number;
}

export const QUEST_POOL: QuestDef[] = [
  { kind: 'lessons', target: 2, emoji: '🎯', he: '{סיים|סיימי} 2 שיעורים', reward: 25 },
  { kind: 'stars3', target: 1, emoji: '⭐', he: '{קבל|קבלי} 3 כוכבים בשיעור', reward: 30 },
  { kind: 'newWords', target: 8, emoji: '🆕', he: '{תרגל|תרגלי} 8 מילים חדשות', reward: 25 },
  { kind: 'story', target: 1, emoji: '📖', he: '{קרא|קראי} סיפור עד הסוף', reward: 25 },
  { kind: 'speak', target: 3, emoji: '🎤', he: '{אמור|אמרי} 3 מילים בקול באנגלית', reward: 25 },
  { kind: 'speed', target: 1, emoji: '⚡', he: '{שחק|שחקי} בסיבוב המהיר', reward: 20 },
  { kind: 'perfectGame', target: 2, emoji: '💯', he: '{סיים|סיימי} 2 משחקים בלי אף טעות', reward: 30 },
  { kind: 'sound', target: 1, emoji: '🕵️', he: '{פתור|פתרי} את בלש הצלילים', reward: 20 },
];

export interface Quest {
  kind: QuestKind;
  target: number;
  progress: number;
  claimed: boolean;
}

export interface DailyQuests {
  day: string;
  quests: Quest[];
  chestClaimed: boolean;
}

export const QUESTS_PER_DAY = 3;
export const getQuestDef = (kind: QuestKind) => QUEST_POOL.find((q) => q.kind === kind)!;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Three quests for the day, the same for the whole day; "finish lessons" is always one of them. */
export function questsForDay(day: string, seedKey: string): DailyQuests {
  const rng = seeded(hash(`${day}:${seedKey}`));
  const others = shuffle(
    QUEST_POOL.filter((q) => q.kind !== 'lessons'),
    rng,
  ).slice(0, QUESTS_PER_DAY - 1);
  const defs = [getQuestDef('lessons'), ...others];
  return { day, chestClaimed: false, quests: defs.map((d) => ({ kind: d.kind, target: d.target, progress: 0, claimed: false })) };
}

export const ensureToday = (dq: DailyQuests | undefined, today: string, seedKey: string) =>
  dq && dq.day === today ? dq : questsForDay(today, seedKey);

export interface LessonEvent {
  stars: number;
  kinds: GameKind[];
  perfectGames: number;
  newWords: number;
  spoken: number;
}

const gain = (kind: QuestKind, e: LessonEvent): number => {
  switch (kind) {
    case 'lessons':
      return 1;
    case 'stars3':
      return e.stars === 3 ? 1 : 0;
    case 'newWords':
      return e.newWords;
    case 'story':
      return e.kinds.includes('story') ? 1 : 0;
    case 'speak':
      return e.spoken;
    case 'speed':
      return e.kinds.includes('speed') ? 1 : 0;
    case 'perfectGame':
      return e.perfectGames;
    case 'sound':
      return e.kinds.includes('sound') ? 1 : 0;
  }
};

export function applyLesson(dq: DailyQuests, e: LessonEvent): DailyQuests {
  return {
    ...dq,
    quests: dq.quests.map((q) => ({ ...q, progress: Math.min(q.target, q.progress + gain(q.kind, e)) })),
  };
}

export const isDone = (q: Quest) => q.progress >= q.target;
export const claimableCount = (dq: DailyQuests) => dq.quests.filter((q) => isDone(q) && !q.claimed).length;
export const chestReady = (dq: DailyQuests) => !dq.chestClaimed && dq.quests.every((q) => q.claimed);

export type ChestReward = { kind: 'coins'; amount: number } | { kind: 'sticker' } | { kind: 'jackpot'; amount: number };

/** Surprise inside the daily chest. */
export function rollChest(rng: Rng = Math.random): ChestReward {
  const r = rng();
  if (r < 0.08) return { kind: 'jackpot', amount: 200 };
  if (r < 0.45) return { kind: 'sticker' };
  return { kind: 'coins', amount: 30 + Math.floor(rng() * 6) * 10 };
}

/** Chance that a finished lesson pays double coins. */
export const LUCKY_CHANCE = 0.12;
