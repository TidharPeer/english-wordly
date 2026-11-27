import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import type { Word } from '../content/schema';
import type { LessonStep } from '../engine/lessonBuilder';
import { colors, fonts } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'balloon' }>;

const BALLOON_COLORS = ['#FF6B6B', '#4FC3F7', '#FFD54F', '#7ED957', '#BA68C8', '#FF9800'];

function Balloon({ word, color, index, state, onPress }: {
  word: Word;
  color: string;
  index: number;
  state: 'idle' | 'wrong' | 'popped' | 'fade';
  onPress: () => void;
}) {
  const bob = useSharedValue(0);
  const shake = useSharedValue(0);
  const pop = useSharedValue(0);

  useEffect(() => {
    bob.value = withDelay(
      index * 200,
      withRepeat(withTiming(1, { duration: 1300 + index * 170, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [bob, index]);

  useEffect(() => {
    if (state === 'wrong') {
      shake.value = withSequence(
        withTiming(-12, { duration: 60 }),
        withTiming(12, { duration: 60 }),
        withTiming(-8, { duration: 60 }),
        withTiming(0, { duration: 60 }),
      );
    }
    if (state === 'popped') pop.value = withTiming(1, { duration: 250 });
    if (state === 'fade') pop.value = withTiming(0.5, { duration: 300 });
  }, [state, shake, pop]);

  const style = useAnimatedStyle(() => ({
    opacity: 1 - pop.value,
    transform: [
      { translateY: -14 * bob.value },
      { translateX: shake.value },
      { scale: state === 'popped' ? 1 + pop.value * 0.6 : 1 },
    ],
  }));

  return (
    <Pressable onPress={onPress} disabled={state === 'popped' || state === 'fade'} style={styles.balloonSlot}>
      <Animated.View style={[styles.balloon, style]}>
        <Svg width={130} height={170} viewBox="0 0 130 170" style={StyleSheet.absoluteFill}>
          <Path d="M65 140 Q55 152 68 160 Q78 166 64 172" stroke="#78909C" strokeWidth={2} fill="none" />
          <Path d="M58 136 L72 136 L65 128 Z" fill={color} />
          <Ellipse cx="65" cy="68" rx="58" ry="64" fill={color} />
          <Ellipse cx="42" cy="38" rx="12" ry="20" fill="#fff" opacity={0.35} />
        </Svg>
        <Text style={styles.emoji}>{word.emoji}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Hear a word → pop the balloon with its picture. */
export function BalloonPop({ step, onComplete }: GameProps<Step>) {
  const [round, setRound] = useState(0);
  const [states, setStates] = useState<Record<string, 'wrong' | 'popped' | 'fade'>>({});
  const missed = useRef(false);
  const results = useRef<{ wordId: string; correct: boolean }[]>([]);
  const locked = useRef(false);
  const current = step.rounds[round];
  const pip = usePip({ en: `Pop the ${current.target.en}!`, he: 'הקשיבו ופוצצו את הבלון הנכון 🎈' });

  useEffect(() => {
    const t = setTimeout(() => speak(current.target.en), 350);
    return () => clearTimeout(t);
  }, [current.target.en]);

  const advance = () => {
    if (round + 1 >= step.rounds.length) {
      onComplete({ items: results.current });
      return;
    }
    missed.current = false;
    locked.current = false;
    setStates({});
    setRound(round + 1);
    pip.say(`Pop the ${step.rounds[round + 1].target.en}!`);
  };

  const choose = (w: Word) => {
    if (locked.current) return;
    if (w.id === current.target.id) {
      locked.current = true;
      play('pop');
      pip.correct();
      speak(w.en);
      results.current.push({ wordId: current.target.id, correct: !missed.current });
      setStates((s) => {
        const next: typeof s = { ...s, [w.id]: 'popped' };
        current.options.forEach((o) => o.id !== w.id && (next[o.id] = 'fade'));
        return next;
      });
      setTimeout(advance, 1100);
    } else {
      missed.current = true;
      pip.wrong();
      setTimeout(() => speak(current.target.en), 500);
      setStates((s) => ({ ...s, [w.id]: 'wrong' }));
      setTimeout(
        () =>
          setStates((s) => {
            const next = { ...s };
            delete next[w.id];
            return next;
          }),
        300,
      );
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={round} entering={FadeIn} style={styles.prompt}>
        <SpeakButton text={current.target.en} size={64} />
        <Text style={styles.word}>{current.target.en}</Text>
        <SpeakButton text={current.target.en} size={44} slow />
      </Animated.View>
      <View style={styles.grid} key={`g${round}`}>
        {current.options.map((w, i) => (
          <Balloon
            key={w.id}
            word={w}
            index={i}
            color={BALLOON_COLORS[(i + round) % BALLOON_COLORS.length]}
            state={states[w.id] ?? 'idle'}
            onPress={() => choose(w)}
          />
        ))}
      </View>
      <Text style={styles.counter}>
        {round + 1} / {step.rounds.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  prompt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14, marginVertical: 14 },
  word: { fontFamily: fonts.bold, fontSize: 40, color: colors.ink },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', alignContent: 'center' },
  balloonSlot: { width: '48%', alignItems: 'center', marginVertical: 6 },
  balloon: { width: 130, height: 170, alignItems: 'center', paddingTop: 34 },
  emoji: { fontSize: 62 },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
