import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { BounceIn, FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { BigButton } from '../components/BigButton';
import { PipSays } from '../components/PipSays';
import type { LessonStep } from '../engine/lessonBuilder';
import { useGendered } from '../store/useStore';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'story' }>;

function Illustration({ emoji }: { emoji: string }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.set(withRepeat(withSequence(withTiming(-10, { duration: 700 }), withTiming(0, { duration: 700 })), -1));
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.Text style={[styles.illustration, style]}>{emoji}</Animated.Text>;
}

function Option({ text, state, onPress }: { text: string; state: 'idle' | 'right' | 'wrong'; onPress: () => void }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (state === 'wrong') x.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withSpring(0)));
  }, [state, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Pressable onPress={onPress}>
      <Animated.View style={[styles.option, state === 'right' && styles.optionRight, state === 'wrong' && styles.optionWrong, style]}>
        <Text style={styles.optionText}>{text}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Read-along picture story, then a few comprehension questions. */
export function StoryTime({ step, onComplete }: GameProps<Step>) {
  const { story } = step;
  const g = useGendered();
  const [page, setPage] = useState(0);
  const [showHe, setShowHe] = useState(false);
  const [q, setQ] = useState<number | null>(null);
  const [marks, setMarks] = useState<Record<number, 'right' | 'wrong'>>({});
  const missed = useRef(false);
  const locked = useRef(false);
  const results = useRef<{ correct: boolean }[]>([]);
  const pip = usePip({ en: story.title, he: `סיפור: ${story.titleHe} 📖` });

  const current = q === null ? story.pages[page] : null;
  const question = q !== null ? story.questions[q] : null;

  useEffect(() => {
    if (current) {
      const t = setTimeout(() => speak(current.en), 500);
      return () => clearTimeout(t);
    }
  }, [current]);

  useEffect(() => {
    if (question) {
      const t = setTimeout(() => speak(question.q), 400);
      return () => clearTimeout(t);
    }
  }, [question]);

  const nextPage = () => {
    play('flip');
    setShowHe(false);
    if (page + 1 < story.pages.length) setPage(page + 1);
    else {
      setQ(0);
      pip.say('Questions time!', 'עכשיו שאלות על הסיפור 🤔', 'talk');
    }
  };

  const answer = (i: number) => {
    if (!question || q === null || locked.current) return;
    if (i === question.answer) {
      locked.current = true;
      pip.correct();
      speak(question.options[i]);
      setMarks({ [i]: 'right' });
      results.current.push({ correct: !missed.current });
      setTimeout(() => {
        if (q + 1 >= story.questions.length) {
          onComplete({ items: results.current });
          return;
        }
        missed.current = false;
        locked.current = false;
        setMarks({});
        setQ(q + 1);
      }, 1200);
    } else {
      missed.current = true;
      pip.wrong();
      setMarks((m) => ({ ...m, [i]: 'wrong' }));
    }
  };

  if (question && q !== null) {
    return (
      <View style={styles.container}>
        <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
        <Animated.View key={q} entering={BounceIn} style={styles.qCard}>
          <Text style={styles.qText}>{question.q}</Text>
          <Text style={styles.qHe}>{g(question.qHe)}</Text>
          <Pressable onPress={() => speak(question.q)} hitSlop={8}>
            <Text style={{ fontSize: 30 }}>🔊</Text>
          </Pressable>
        </Animated.View>
        <View style={styles.options}>
          {question.options.map((o, i) => (
            <Animated.View key={`${q}-${i}`} entering={FadeInDown.delay(150 + i * 100)}>
              <Option text={o} state={marks[i] ?? 'idle'} onPress={() => answer(i)} />
            </Animated.View>
          ))}
        </View>
        <Text style={styles.counter}>
          ❓ {q + 1} / {story.questions.length}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📖 {story.title}</Text>
      <ScrollView contentContainerStyle={styles.pageWrap}>
        <Animated.View key={page} entering={FadeIn.duration(400)} style={styles.page}>
          <Illustration emoji={current!.emoji} />
          <View style={styles.words}>
            {current!.en.split(' ').map((w, i) => (
              <Pressable key={i} onPress={() => speak(w.replace(/[^a-zA-Z']/g, ''))}>
                <Text style={styles.storyWord}>{w}</Text>
              </Pressable>
            ))}
          </View>
          {showHe && (
            <Animated.Text entering={FadeIn} style={styles.storyHe}>
              {g(current!.he)}
            </Animated.Text>
          )}
        </Animated.View>
      </ScrollView>
      <View style={styles.controls}>
        <Pressable style={styles.round} onPress={() => speak(current!.en)}>
          <Text style={styles.roundIcon}>🔊</Text>
        </Pressable>
        <Pressable style={styles.round} onPress={() => setShowHe((s) => !s)}>
          <Text style={styles.roundLabel}>עב</Text>
        </Pressable>
        <BigButton title={page + 1 < story.pages.length ? '➜' : '✓'} onPress={nextPage} style={{ flex: 1 }} />
      </View>
      <View style={styles.dots}>
        {story.pages.map((_, i) => (
          <View key={i} style={[styles.dot, i <= page && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  title: { fontFamily: fonts.bold, fontSize: 26, color: colors.ink, textAlign: 'center' },
  pageWrap: { flexGrow: 1, justifyContent: 'center', padding: 16 },
  page: { backgroundColor: '#FFFDF5', borderRadius: radius.l, padding: 20, alignItems: 'center', borderWidth: 4, borderColor: '#FFE0A3', ...shadow },
  illustration: { fontSize: 120, marginBottom: 12 },
  words: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  storyWord: { fontFamily: fonts.medium, fontSize: 28, color: colors.ink },
  storyHe: { fontFamily: fonts.regular, fontSize: 20, color: colors.inkSoft, marginTop: 14, writingDirection: 'rtl', textAlign: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  round: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.sun, alignItems: 'center', justifyContent: 'center', ...shadow },
  roundIcon: { fontSize: 28 },
  roundLabel: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 12 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.7)' },
  dotOn: { backgroundColor: colors.orange },
  qCard: { margin: 16, padding: 18, borderRadius: radius.l, backgroundColor: colors.white, alignItems: 'center', gap: 6, ...shadow },
  qText: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink, textAlign: 'center' },
  qHe: { fontFamily: fonts.regular, fontSize: 18, color: colors.inkSoft },
  options: { gap: 12, paddingHorizontal: 24, marginTop: 8 },
  option: { paddingVertical: 16, borderRadius: radius.m, backgroundColor: colors.white, alignItems: 'center', borderWidth: 4, borderColor: '#E3F2FD', borderBottomWidth: 6, ...shadow },
  optionRight: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  optionWrong: { borderColor: colors.wrong },
  optionText: { fontFamily: fonts.bold, fontSize: 24, color: colors.skyDeep },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginTop: 'auto', marginBottom: 10 },
});
