import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { BounceIn, FadeIn, SlideInRight, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { play } from '@/audio/sfx';
import { speak, stopSpeaking } from '@/audio/speak';
import { BigButton } from '@/components/BigButton';
import { Confetti } from '@/components/Confetti';
import { LetterHelper } from '@/components/LetterHelper';
import { Mascot } from '@/components/Mascot';
import { ProgressBar } from '@/components/ProgressBar';
import { SkyBackground } from '@/components/SkyBackground';
import { allUnits, allWords, getUnit, getWord, phonicsPairs } from '@/content';
import type { Word } from '@/content/schema';
import {
  buildLesson,
  buildMixLesson,
  buildReviewLesson,
  MIX_ID,
  REVIEW_ID,
  type GameKind,
  type LessonStep,
} from '@/engine/lessonBuilder';
import type { GameResult } from '@/engine/rewards';
import { dayKey, dueWords } from '@/engine/srs';
import { BalloonPop } from '@/games/BalloonPop';
import { MemoryMatch } from '@/games/MemoryMatch';
import { MissingLetter } from '@/games/MissingLetter';
import { OddOneOut } from '@/games/OddOneOut';
import { SayIt } from '@/games/SayIt';
import { SentenceBuilder } from '@/games/SentenceBuilder';
import { SoundDetective } from '@/games/SoundDetective';
import { SpeedRound } from '@/games/SpeedRound';
import { SpellIt } from '@/games/SpellIt';
import { StoryTime } from '@/games/StoryTime';
import { useActiveProfile, useGendered, useStore, type LessonSummary } from '@/store/useStore';
import { colors, fonts, radius, shadow } from '@/theme';

const GAME_INFO: Record<GameKind, { emoji: string; en: string; he: string; how: string }> = {
  balloon: { emoji: '🎈', en: 'Balloon Pop', he: 'פוצצו בלונים', how: '{הקשב|הקשיבי} למילה {ופוצץ|ופוצצי} את הבלון עם התמונה הנכונה' },
  memory: { emoji: '🃏', en: 'Memory Match', he: 'משחק זיכרון', how: '{הפוך|הפכי} שני קלפים בכל פעם {ומצא|ומצאי} זוגות: תמונה + מילה' },
  spell: { emoji: '✍️', en: 'Spell It', he: 'איות', how: '{לחץ|לחצי} על האותיות לפי הסדר כדי לאיית את המילה' },
  sentence: { emoji: '🧩', en: 'Sentence Builder', he: 'בונים משפטים', how: '{לחץ|לחצי} על המילים לפי הסדר כדי לבנות משפט' },
  speed: { emoji: '⚡', en: 'Speed Round', he: 'סיבוב מהיר', how: 'האם התמונה מתאימה למילה? {לחץ|לחצי} ✅ או ❌ – מהר!' },
  say: { emoji: '🎤', en: 'Say It!', he: 'מדברים אנגלית', how: '{הקשב|הקשיבי} למילה, ואז {אמור|אמרי} אותה בקול באנגלית' },
  sound: { emoji: '🕵️', en: 'Sound Detective', he: 'בלש הצלילים', how: 'שתי מילים שנשמעות כמעט אותו דבר. {הקשב|הקשיבי} לשתיהן, ואז {בחר|בחרי} את המילה שפיפ אומר' },
  story: { emoji: '📖', en: 'Story Time', he: 'שעת סיפור', how: '{הקשב|הקשיבי} לסיפור, ואז {ענה|עני} על כמה שאלות' },
  odd: { emoji: '🔍', en: 'Odd One Out', he: 'מה לא שייך?', how: 'שלוש תמונות שייכות לאותו נושא. {מצא|מצאי} את זו שלא שייכת' },
  missing: { emoji: '🔤', en: 'Missing Letter', he: 'האות החסרה', how: '{בחר|בחרי} את האות שחסרה במילה' },
};

function Game({ step, onComplete }: { step: LessonStep; onComplete: (r: GameResult) => void }) {
  switch (step.kind) {
    case 'balloon':
      return <BalloonPop step={step} onComplete={onComplete} />;
    case 'memory':
      return <MemoryMatch step={step} onComplete={onComplete} />;
    case 'spell':
      return <SpellIt step={step} onComplete={onComplete} />;
    case 'sentence':
      return <SentenceBuilder step={step} onComplete={onComplete} />;
    case 'speed':
      return <SpeedRound step={step} onComplete={onComplete} />;
    case 'say':
      return <SayIt step={step} onComplete={onComplete} />;
    case 'sound':
      return <SoundDetective step={step} onComplete={onComplete} />;
    case 'story':
      return <StoryTime step={step} onComplete={onComplete} />;
    case 'odd':
      return <OddOneOut step={step} onComplete={onComplete} />;
    case 'missing':
      return <MissingLetter step={step} onComplete={onComplete} />;
  }
}

function GameIntro({ kind, index, total, onDone }: { kind: GameKind; index: number; total: number; onDone: () => void }) {
  const info = GAME_INFO[kind];
  const g = useGendered();
  const finish = useEffectEvent(onDone);
  useEffect(() => {
    play('whoosh');
    speak(info.en);
    // Long enough to read the how-to line; a tap skips ahead.
    const t = setTimeout(() => finish(), 3800);
    return () => clearTimeout(t);
  }, [info]);
  return (
    <Pressable style={styles.intro} onPress={onDone}>
      <Animated.Text entering={BounceIn} style={styles.introEmoji}>
        {info.emoji}
      </Animated.Text>
      <Animated.Text entering={SlideInRight.delay(150)} style={styles.introTitle}>
        {info.en}
      </Animated.Text>
      <Animated.Text entering={FadeIn.delay(300)} style={styles.introHe}>
        {info.he}
      </Animated.Text>
      <Animated.Text entering={FadeIn.delay(500)} style={styles.introHow}>
        {g(info.how)}
      </Animated.Text>
      <Text style={styles.introCount}>
        {index + 1} / {total}
      </Text>
    </Pressable>
  );
}

function Results({ summary, onAgain }: { summary: LessonSummary; onAgain: () => void }) {
  const sticker = summary.sticker ? getWord(summary.sticker) : undefined;
  useEffect(() => {
    play('win');
    speak(
      (summary.lucky ? 'Lucky day! Double coins! ' : '') +
        (summary.stars === 3 ? 'Amazing! Three stars!' : summary.stars === 2 ? 'Great job!' : 'Good job! Keep practicing!'),
    );
    const t1 = setTimeout(() => play('coin'), 1400);
    const t2 = sticker ? setTimeout(() => play('pop'), 2300) : undefined;
    return () => {
      clearTimeout(t1);
      if (t2) clearTimeout(t2);
    };
  }, [summary, sticker]);
  const heLine = summary.stars === 3 ? 'מושלם! 🏆' : summary.stars === 2 ? 'עבודה מצוינת! 💪' : 'כל הכבוד על המאמץ! תרגול עושה מושלם 🌱';

  return (
    <View style={styles.results}>
      <Confetti />
      <Mascot mood="cheer" size={130} />
      <View style={styles.starRow}>
        {[1, 2, 3].map((n) => (
          <Animated.Text
            key={n}
            entering={ZoomIn.delay(300 + n * 350).springify().damping(8)}
            style={[styles.bigStar, n > summary.stars && styles.starOff, n === 2 && { marginTop: -24 }]}
          >
            ⭐
          </Animated.Text>
        ))}
      </View>
      <Animated.Text entering={FadeIn.delay(1300)} style={styles.resultHe}>
        {heLine}
      </Animated.Text>
      <Animated.View entering={BounceIn.delay(1500)} style={styles.rewardRow}>
        <View style={[styles.reward, summary.lucky && styles.lucky]}>
          <Text style={styles.rewardText}>
            {summary.lucky ? '🍀 x2 ' : ''}🪙 +{summary.coins}
          </Text>
        </View>
        <View style={styles.reward}>
          <Text style={styles.rewardText}>🔥 {summary.streak}</Text>
        </View>
      </Animated.View>
      {sticker && (
        <Animated.View entering={ZoomIn.delay(2300).springify().damping(7)} style={styles.sticker}>
          <Text style={styles.stickerEmoji}>{sticker.emoji}</Text>
          <Text style={styles.stickerText}>מדבקה חדשה! {sticker.en}</Text>
        </Animated.View>
      )}
      {summary.questsCompleted > 0 && (
        <Animated.View entering={BounceIn.delay(2600)}>
          <Pressable style={styles.questDone} onPress={() => router.push('/quests')}>
            <Text style={styles.questDoneText}>📜 משימה יומית הושלמה! לאסוף פרס ➜</Text>
          </Pressable>
        </Animated.View>
      )}
      {summary.streakIncreased && summary.streak > 1 && (
        <Animated.Text entering={FadeIn.delay(1800)} style={styles.streakText}>
          {summary.streak} ימים ברצף! 🔥
        </Animated.Text>
      )}
      <Animated.View entering={FadeIn.delay(2000)} style={styles.resultButtons}>
        <BigButton title="המפה 🗺️" color={colors.skyDeep} onPress={() => router.dismissTo('/map')} style={{ flex: 1 }} />
        <BigButton title="שוב! 🔁" color={colors.orange} onPress={onAgain} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  );
}

export default function LessonScreen() {
  const { unitId } = useLocalSearchParams<{ unitId: string }>();
  const isReview = unitId === REVIEW_ID;
  const isMix = unitId === MIX_ID;
  const unit = getUnit(unitId);
  const profile = useActiveProfile();
  const completeLesson = useStore((s) => s.completeLesson);
  const [attempt, setAttempt] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [summary, setSummary] = useState<LessonSummary | null>(null);
  const results = useRef<GameResult[]>([]);

  const lesson = useMemo(() => {
    if (!profile) return null;
    const due = dueWords(profile.words, dayKey())
      .map(getWord)
      .filter((w): w is Word => !!w);
    if (isReview) return buildReviewLesson(due, allWords);
    if (isMix) {
      const played = allUnits.filter((u) => profile.stars[u.id]);
      const maxGrade = Math.max(profile.grade, ...played.map((u) => u.grade));
      return buildMixLesson(played, allUnits.filter((u) => u.grade <= maxGrade));
    }
    if (!unit) return null;
    return buildLesson(unit, due, Math.random, {
      firstTime: !profile.stars[unit.id],
      phonics: phonicsPairs,
      otherUnits: allUnits.filter((u) => u.grade <= Math.max(unit.grade, profile.grade)),
    });
    // Rebuild only when starting a new attempt, not on every progress update.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId, attempt]);

  useEffect(() => () => void stopSpeaking(), []);

  if (!profile || !lesson) return <Redirect href="/map" />;

  const step = lesson.steps[stepIndex];

  const onGameComplete = (r: GameResult) => {
    results.current.push({ ...r, kind: step.kind });
    if (stepIndex + 1 < lesson.steps.length) {
      setStepIndex(stepIndex + 1);
      setShowIntro(true);
    } else {
      setSummary(completeLesson(lesson.unitId, results.current));
    }
  };

  const again = () => {
    results.current = [];
    setSummary(null);
    setStepIndex(0);
    setShowIntro(true);
    setAttempt((a) => a + 1);
  };

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground top="#B3E5FC" bottom="#FFF8E1" />
      <SafeAreaView style={{ flex: 1 }}>
        {summary ? (
          <Results summary={summary} onAgain={again} />
        ) : (
          <>
            <View style={styles.topBar}>
              <Pressable onPress={() => router.back()} hitSlop={12}>
                <Text style={styles.close}>✕</Text>
              </Pressable>
              <ProgressBar value={(stepIndex + (showIntro ? 0 : 0.5)) / lesson.steps.length} />
              <LetterHelper />
              <Text style={styles.unitEmoji}>{isReview ? '💎' : isMix ? '🎲' : unit?.emoji}</Text>
            </View>
            {showIntro ? (
              <GameIntro
                key={`${attempt}-${stepIndex}`}
                kind={step.kind}
                index={stepIndex}
                total={lesson.steps.length}
                onDone={() => setShowIntro(false)}
              />
            ) : (
              <Animated.View key={`${attempt}-${stepIndex}`} entering={SlideInRight} style={{ flex: 1 }}>
                <Game step={step} onComplete={onGameComplete} />
              </Animated.View>
            )}
          </>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  close: { fontFamily: fonts.bold, fontSize: 28, color: colors.inkSoft },
  unitEmoji: { fontSize: 28 },
  intro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  introEmoji: { fontSize: 120 },
  introTitle: { fontFamily: fonts.bold, fontSize: 44, color: colors.ink },
  introHe: { fontFamily: fonts.medium, fontSize: 26, color: colors.inkSoft },
  introHow: { fontFamily: fonts.bold, fontSize: 20, color: colors.ink, textAlign: 'center', paddingHorizontal: 28, marginTop: 14, lineHeight: 28 },
  introCount: { fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginTop: 20 },
  results: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  starRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  bigStar: { fontSize: 68 },
  starOff: { opacity: 0.2 },
  resultHe: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink, textAlign: 'center' },
  rewardRow: { flexDirection: 'row', gap: 12 },
  reward: { backgroundColor: colors.white, borderRadius: radius.round, paddingHorizontal: 20, paddingVertical: 8, ...shadow },
  lucky: { backgroundColor: '#C8E6C9', borderWidth: 3, borderColor: colors.grassDark },
  questDone: { backgroundColor: colors.purple, borderRadius: radius.round, paddingHorizontal: 16, paddingVertical: 8 },
  questDoneText: { fontFamily: fonts.bold, fontSize: 17, color: colors.white },
  rewardText: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  sticker: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#FFF9C4', borderRadius: radius.m, paddingHorizontal: 16, paddingVertical: 6, borderWidth: 3, borderColor: colors.sun, borderStyle: 'dashed' },
  stickerEmoji: { fontSize: 40 },
  stickerText: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  streakText: { fontFamily: fonts.medium, fontSize: 20, color: colors.orange },
  resultButtons: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', marginTop: 12 },
});
