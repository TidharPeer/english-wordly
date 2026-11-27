import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import type { Word } from '../content/schema';
import type { LessonStep } from '../engine/lessonBuilder';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'odd' }>;
type CardState = 'idle' | 'wrong' | 'odd' | 'group';

function Card({ word, index, state, onPress }: { word: Word; index: number; state: CardState; onPress: () => void }) {
  const x = useSharedValue(0);
  const scale = useSharedValue(1);
  useEffect(() => {
    if (state === 'wrong')
      x.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(0, { duration: 50 })));
    if (state === 'odd') scale.set(withSequence(withSpring(1.15, { damping: 6 }), withSpring(1.05)));
    if (state === 'group') scale.set(withTiming(0.92));
  }, [state, x, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: scale.value }] }));

  return (
    <Pressable onPress={onPress} style={styles.slot} disabled={state === 'odd' || state === 'group'}>
      <Animated.View
        entering={ZoomIn.delay(index * 90).springify().damping(12)}
        style={[styles.card, state === 'odd' && styles.cardOdd, state === 'group' && styles.cardGroup, style]}
      >
        <Text style={styles.emoji}>{word.emoji}</Text>
        <Text style={styles.word} numberOfLines={1} adjustsFontSizeToFit>
          {word.en}
        </Text>
        {state === 'odd' && <Text style={styles.badge}>❌</Text>}
        {state === 'group' && <Text style={styles.badge}>✅</Text>}
      </Animated.View>
    </Pressable>
  );
}

/** Four pictures – three share a topic. Find the one that doesn't belong. */
export function OddOneOut({ step, onComplete }: GameProps<Step>) {
  const [round, setRound] = useState(0);
  const [states, setStates] = useState<Record<string, CardState>>({});
  const missed = useRef(false);
  const locked = useRef(false);
  const results = useRef<{ correct: boolean }[]>([]);
  const current = step.rounds[round];
  const pip = usePip({ en: 'Which one does not belong?', he: 'מה לא שייך לשאר? 🔍' });

  useEffect(() => {
    const t = setTimeout(() => speak('Which one does not belong?'), 300);
    return () => clearTimeout(t);
  }, [round]);

  const advance = () => {
    if (round + 1 >= step.rounds.length) {
      onComplete({ items: results.current });
      return;
    }
    missed.current = false;
    locked.current = false;
    setStates({});
    setRound(round + 1);
    pip.say('Which one does not belong?', 'מה לא שייך לשאר? 🔍');
  };

  const choose = (w: Word) => {
    if (locked.current) return;
    speak(w.en);
    if (w.id === current.odd.id) {
      locked.current = true;
      play('correct');
      results.current.push({ correct: !missed.current });
      const next: Record<string, CardState> = {};
      current.options.forEach((o) => (next[o.id] = o.id === w.id ? 'odd' : 'group'));
      setStates(next);
      pip.say(`Yes! The others are: ${current.groupTitle}`, `נכון! כל השאר שייכים ל: ${current.groupTitleHe}`, 'happy');
      setTimeout(advance, 2200);
    } else {
      missed.current = true;
      pip.wrong();
      setStates((s) => ({ ...s, [w.id]: 'wrong' }));
      setTimeout(() => setStates((s) => ({ ...s, [w.id]: 'idle' })), 300);
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.Text key={`q${round}`} entering={FadeIn} style={styles.question}>
        🔍 Odd one out
      </Animated.Text>
      <View key={round} style={styles.grid}>
        {current.options.map((w, i) => (
          <Card key={w.id} word={w} index={i} state={states[w.id] ?? 'idle'} onPress={() => choose(w)} />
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
  question: { textAlign: 'center', fontFamily: fonts.bold, fontSize: 30, color: colors.ink, marginTop: 10 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', alignContent: 'center', paddingHorizontal: 8 },
  slot: { width: '46%', aspectRatio: 1, padding: 6 },
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.l,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#CFD8DC',
    ...shadow,
  },
  cardOdd: { backgroundColor: '#FFF3E0', borderBottomColor: colors.orange },
  cardGroup: { backgroundColor: '#E8F5E9', borderBottomColor: colors.correct },
  emoji: { fontSize: 66 },
  word: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink, marginTop: 4, paddingHorizontal: 8 },
  badge: { position: 'absolute', top: 8, right: 10, fontSize: 24 },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
