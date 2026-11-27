import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  BounceIn,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import { sentenceTokens, type LessonStep } from '../engine/lessonBuilder';
import { shuffle } from '../engine/random';
import { useGendered } from '../store/useStore';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'sentence' }>;

const BLOCK_COLORS = ['#FF8A65', '#4FC3F7', '#AED581', '#FFD54F', '#BA68C8', '#4DB6AC', '#F06292'];

function Block({ text, color, shakeKey, onPress }: { text: string; color: string; shakeKey: number; onPress: () => void }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (shakeKey > 0)
      x.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(0, { duration: 50 }));
  }, [shakeKey, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View layout={LinearTransition.springify()} entering={ZoomIn}>
      <Pressable onPress={onPress}>
        <Animated.View style={[styles.block, { backgroundColor: color }, style]}>
          <Text style={styles.blockText}>{text}</Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

/** Build the English sentence from shuffled word blocks. */
export function SentenceBuilder({ step, onComplete }: GameProps<Step>) {
  const [index, setIndex] = useState(0);
  const sentence = step.sentences[index];
  const tokens = useMemo(() => sentenceTokens(sentence.en), [sentence]);
  const bank = useMemo(() => {
    const items = tokens.map((t, i) => ({ id: `${index}-${i}`, t, color: BLOCK_COLORS[i % BLOCK_COLORS.length] }));
    let s = shuffle(items);
    // Never present the blocks already in the right order.
    for (let tries = 0; tries < 5 && s.every((b, i) => b.t === tokens[i]); tries++) s = shuffle(items);
    return s;
  }, [tokens, index]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [shake, setShake] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);
  const mistakes = useRef(0);
  const results = useRef<{ correct: boolean }[]>([]);
  const pip = usePip({ en: 'Build the sentence!', he: 'סדרו את המילים למשפט באנגלית 🧩' });
  const g = useGendered();

  const advance = () => {
    if (index + 1 >= step.sentences.length) {
      onComplete({ items: results.current });
      return;
    }
    setPlaced([]);
    setDone(false);
    mistakes.current = 0;
    setIndex(index + 1);
    pip.say('Build the sentence!');
  };

  const tap = (b: { id: string; t: string }) => {
    if (done) return;
    if (b.t === tokens[placed.length]) {
      play('pop');
      speak(b.t);
      const next = [...placed, b.id];
      setPlaced(next);
      if (next.length === tokens.length) {
        setDone(true);
        pip.correct();
        setTimeout(() => speak(sentence.en), 500);
        results.current.push({ correct: mistakes.current === 0 });
        setTimeout(advance, 2600);
      }
    } else {
      mistakes.current += 1;
      setShake((s) => ({ ...s, [b.id]: (s[b.id] ?? 0) + 1 }));
      pip.wrong();
      if (mistakes.current === 2) setTimeout(() => pip.say(`Next: "${tokens[placed.length]}"`, 'רמז מ-Pip 💡', 'talk'), 600);
    }
  };

  const placedBlocks = placed.map((id) => bank.find((b) => b.id === id)!);

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={index} entering={BounceIn} style={styles.card}>
        <Text style={styles.emoji}>{sentence.emoji ?? '💬'}</Text>
        <Text style={styles.he}>{g(sentence.he)}</Text>
        <SpeakButton text={sentence.en} size={48} />
      </Animated.View>

      <View style={[styles.answer, done && styles.answerDone]}>
        {placedBlocks.map((b) => (
          <Animated.View key={b.id} entering={ZoomIn.springify()} layout={LinearTransition}>
            <View style={[styles.block, { backgroundColor: b.color }]}>
              <Text style={styles.blockText}>{b.t}</Text>
            </View>
          </Animated.View>
        ))}
        {!done && <View style={styles.cursor} />}
      </View>

      <View style={styles.bank}>
        {bank
          .filter((b) => !placed.includes(b.id))
          .map((b) => (
            <Block key={b.id} text={b.t} color={b.color} shakeKey={shake[b.id] ?? 0} onPress={() => tap(b)} />
          ))}
      </View>
      <Text style={styles.counter}>
        {index + 1} / {step.sentences.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  card: {
    margin: 16,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: radius.l,
    alignItems: 'center',
    gap: 6,
    ...shadow,
  },
  emoji: { fontSize: 64 },
  he: { fontFamily: fonts.medium, fontSize: 24, color: colors.ink, writingDirection: 'rtl', textAlign: 'center' },
  answer: {
    minHeight: 80,
    marginHorizontal: 16,
    padding: 10,
    borderRadius: radius.m,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.skyDeep,
    backgroundColor: 'rgba(255,255,255,0.5)',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  answerDone: { borderColor: colors.correct, borderStyle: 'solid', backgroundColor: '#E8F5E9' },
  cursor: { width: 4, height: 36, borderRadius: 2, backgroundColor: colors.orange },
  bank: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 16, marginTop: 'auto' },
  block: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.s, borderBottomWidth: 4, borderBottomColor: 'rgba(0,0,0,0.2)', ...shadow },
  blockText: { fontFamily: fonts.bold, fontSize: 26, color: colors.white },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
