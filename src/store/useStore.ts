import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { allUnits, getUnit } from '../content';
import { gendered, type Gender } from '../content/gender';
import type { Grade } from '../content/schema';
import { EGG_PRICE, getShopItem } from '../content/shop';
import { MIX_ID, REVIEW_ID } from '../engine/lessonBuilder';
import {
  applyLesson,
  chestReady,
  ensureToday,
  getQuestDef,
  isDone,
  LUCKY_CHANCE,
  rollChest,
  type ChestReward,
  type DailyQuests,
} from '../engine/quests';
import { accuracy, coinsFor, newStreak, starsFor, updateStreak, type GameResult, type Streak } from '../engine/rewards';
import { dayKey, updateWord, type WordProgress } from '../engine/srs';

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  grade: Grade;
  /** Used for Hebrew grammatical gender when addressing the child. */
  gender?: Gender;
  coins: number;
  /** Best stars (1–3) per unit id. */
  stars: Record<string, number>;
  words: Record<string, WordProgress>;
  streak: Streak;
  lessonsPlayed: number;
  createdAt: number;
  /** Sticker album: word ids whose picture was collected. */
  stickers: string[];
  /** Shop item ids owned. */
  owned: string[];
  /** Equipped shop item id for Pip. */
  hat: string | null;
  /** Lessons finished per day (YYYY-MM-DD) – for the parent screen. */
  history: Record<string, number>;
  daily?: DailyQuests;
}

export interface LessonSummary {
  stars: 1 | 2 | 3;
  coins: number;
  accuracy: number;
  streak: number;
  streakIncreased: boolean;
  usedFreeze: boolean;
  newBest: boolean;
  /** Word id of a newly won sticker. */
  sticker?: string;
  /** Lucky lesson: coins were doubled. */
  lucky: boolean;
  /** Number of daily quests that just became complete. */
  questsCompleted: number;
}

export interface Settings {
  soundOn: boolean;
  speechRate: number;
  parentPin: string | null;
}

interface State {
  profiles: Profile[];
  activeId: string | null;
  settings: Settings;
  addProfile: (p: Pick<Profile, 'name' | 'avatar' | 'grade' | 'gender'>) => string;
  removeProfile: (id: string) => void;
  updateProfile: (id: string, patch: Partial<Pick<Profile, 'name' | 'avatar' | 'grade' | 'gender'>>) => void;
  setActive: (id: string | null) => void;
  completeLesson: (unitId: string, results: GameResult[]) => LessonSummary;
  buyItem: (itemId: string) => boolean;
  equipItem: (itemId: string | null) => void;
  /** Spends coins on a mystery egg; returns the won sticker word id, or null. */
  openEgg: () => string | null;
  claimQuest: (index: number) => number;
  openChest: () => (ChestReward & { sticker?: string }) | null;
  setSettings: (s: Partial<Settings>) => void;
}

const mapProfile = (profiles: Profile[], id: string, fn: (p: Profile) => Profile) =>
  profiles.map((p) => (p.id === id ? fn(p) : p));

const pickRandom = <T>(arr: T[]): T | undefined => arr[Math.floor(Math.random() * arr.length)];

/** A sticker the child doesn't have yet: from units they played, else from open grades. */
function randomMissingSticker(p: Profile): string | undefined {
  const missing = (unitIds: string[]) =>
    allUnits.filter((u) => unitIds.includes(u.id)).flatMap((u) => u.words.filter((w) => !p.stickers.includes(w.id)));
  const played = missing(Object.keys(p.stars));
  const pool = played.length ? played : missing(allUnits.filter((u) => u.grade <= p.grade).map((u) => u.id));
  return pickRandom(pool)?.id;
}

function emptyProfile(fields: Pick<Profile, 'id' | 'name' | 'avatar' | 'grade' | 'gender'>): Profile {
  return {
    ...fields,
    coins: 0,
    stars: {},
    words: {},
    streak: newStreak(),
    lessonsPlayed: 0,
    createdAt: Date.now(),
    stickers: [],
    owned: [],
    hat: null,
    history: {},
  };
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const active = () => {
        const { activeId, profiles } = get();
        return profiles.find((p) => p.id === activeId);
      };
      const patchActive = (fn: (p: Profile) => Profile) => {
        const p = active();
        if (p) set((s) => ({ profiles: mapProfile(s.profiles, p.id, fn) }));
      };

      return {
        profiles: [],
        activeId: null,
        settings: { soundOn: true, speechRate: 0.85, parentPin: null },

        addProfile: ({ name, avatar, grade, gender }) => {
          const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
          set((s) => ({ profiles: [...s.profiles, emptyProfile({ id, name, avatar, grade, gender })], activeId: id }));
          return id;
        },

        removeProfile: (id) =>
          set((s) => ({
            profiles: s.profiles.filter((p) => p.id !== id),
            activeId: s.activeId === id ? null : s.activeId,
          })),

        updateProfile: (id, patch) => set((s) => ({ profiles: mapProfile(s.profiles, id, (p) => ({ ...p, ...patch })) })),

        setActive: (id) => set({ activeId: id }),

        completeLesson: (unitId, results) => {
          const profile = active();
          if (!profile) throw new Error('No active profile');

          const today = dayKey();
          // Review and surprise lessons aren't units: no best-stars, a flat bonus instead.
          const isReview = unitId === REVIEW_ID || unitId === MIX_ID;
          const acc = accuracy(results);
          const stars = starsFor(acc);
          const prevBest = isReview ? 1 : (profile.stars[unitId] ?? 0);
          const lucky = Math.random() < LUCKY_CHANCE;
          const coins = (coinsFor(stars, prevBest) + (isReview ? 15 : 0)) * (lucky ? 2 : 1);
          const { streak, usedFreeze, increased } = updateStreak(profile.streak, today);

          const allItems = results.flatMap((r) => r.items);
          const newWords = new Set(allItems.map((i) => i.wordId).filter((id): id is string => !!id && !profile.words[id])).size;
          const daily0 = ensureToday(profile.daily, today, profile.id);
          const daily = applyLesson(daily0, {
            stars,
            kinds: results.map((r) => r.kind).filter((k) => !!k),
            perfectGames: results.filter((r) => r.items.length > 0 && r.items.every((i) => i.correct)).length,
            newWords,
            spoken: results.filter((r) => r.kind === 'say').reduce((n, r) => n + r.items.filter((i) => i.correct).length, 0),
          });
          const questsCompleted = daily.quests.filter((q, i) => isDone(q) && !isDone(daily0.quests[i])).length;

          const words = { ...profile.words };
          for (const item of results.flatMap((r) => r.items)) {
            if (item.wordId) words[item.wordId] = updateWord(words[item.wordId], item.correct, today);
          }

          // Win a sticker from this unit that isn't in the album yet.
          const unit = getUnit(unitId);
          const sticker = unit
            ? pickRandom(unit.words.filter((w) => !profile.stickers.includes(w.id)))?.id
            : unitId === MIX_ID
              ? randomMissingSticker(profile)
              : undefined;

          patchActive((p) => ({
            ...p,
            coins: p.coins + coins,
            stars: isReview ? p.stars : { ...p.stars, [unitId]: Math.max(prevBest, stars) },
            words,
            streak,
            lessonsPlayed: p.lessonsPlayed + 1,
            stickers: sticker ? [...p.stickers, sticker] : p.stickers,
            history: { ...p.history, [today]: (p.history[today] ?? 0) + 1 },
            daily,
          }));

          return {
            stars,
            coins,
            accuracy: acc,
            streak: streak.count,
            streakIncreased: increased,
            usedFreeze,
            newBest: !isReview && stars > prevBest,
            sticker,
            lucky,
            questsCompleted,
          };
        },

        buyItem: (itemId) => {
          const p = active();
          const item = getShopItem(itemId);
          if (!p || !item || p.owned.includes(itemId) || p.coins < item.price) return false;
          patchActive((x) => ({ ...x, coins: x.coins - item.price, owned: [...x.owned, itemId], hat: itemId }));
          return true;
        },

        equipItem: (itemId) => patchActive((p) => ({ ...p, hat: itemId })),

        openEgg: () => {
          const p = active();
          if (!p || p.coins < EGG_PRICE) return null;
          const won = randomMissingSticker(p);
          if (!won) return null;
          patchActive((x) => ({ ...x, coins: x.coins - EGG_PRICE, stickers: [...x.stickers, won] }));
          return won;
        },

        claimQuest: (index) => {
          const p = active();
          const dq = p ? ensureToday(p.daily, dayKey(), p.id) : null;
          const q = dq?.quests[index];
          if (!p || !dq || !q || !isDone(q) || q.claimed) return 0;
          const reward = getQuestDef(q.kind).reward;
          patchActive((x) => ({
            ...x,
            coins: x.coins + reward,
            daily: { ...dq, quests: dq.quests.map((qq, i) => (i === index ? { ...qq, claimed: true } : qq)) },
          }));
          return reward;
        },

        openChest: () => {
          const p = active();
          const dq = p ? ensureToday(p.daily, dayKey(), p.id) : null;
          if (!p || !dq || !chestReady(dq)) return null;
          let reward: ChestReward = rollChest();
          const sticker = reward.kind === 'sticker' ? randomMissingSticker(p) : undefined;
          if (reward.kind === 'sticker' && !sticker) reward = { kind: 'coins', amount: 50 };
          const coins = reward.kind === 'sticker' ? 0 : reward.amount;
          patchActive((x) => ({
            ...x,
            coins: x.coins + coins,
            stickers: sticker ? [...x.stickers, sticker] : x.stickers,
            daily: { ...dq, chestClaimed: true },
          }));
          return { ...reward, sticker };
        },

        setSettings: (settings) => set((s) => ({ settings: { ...s.settings, ...settings } })),
      };
    },
    {
      name: 'wordy-island',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => {
        const state = persisted as Partial<State>;
        if (version < 2) {
          state.profiles = (state.profiles ?? []).map((p) => ({
            ...emptyProfile(p),
            ...p,
            stickers: p.stickers ?? [],
            owned: p.owned ?? [],
            hat: p.hat ?? null,
            history: p.history ?? {},
          }));
          state.settings = { soundOn: true, speechRate: 0.85, parentPin: null, ...state.settings };
        }
        return state as State;
      },
    },
  ),
);

export const useActiveProfile = () => useStore((s) => s.profiles.find((p) => p.id === s.activeId));

/** Returns a function that resolves `{boy|girl}` Hebrew markers for the active child. */
export const useGendered = () => {
  const gender = useStore((s) => s.profiles.find((p) => p.id === s.activeId)?.gender);
  return useCallback((text: string) => gendered(text, gender), [gender]);
};
