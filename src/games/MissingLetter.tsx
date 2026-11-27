import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { BounceIn, FadeIn, useAnimatedStyle, useSharedValue, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import type { LessonStep } from '../engine/lessonBuilder';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'missing' }>;

function LetterButton({ letter, state, onPress }: { letter: string; state: 'idle' | 'wrong' | 'right'; onPress: () => void }) {
  const x = useSharedValue(0);
  useEffect(() => {
    if (state === 'wrong')
      x.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(0, { duration: 50 })));
  }, [state, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Pressable onPress={onPress} disabled={state !== 'idle'}>
      <Animated.View style={[styles.letterBtn, state === 'wrong' && styles.letterWrong, state === 'right' && styles.letterRight, style]}>
        <Text style={[styles.letterText, state === 'wrong' && { color: colors.white }]}>{letter}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** A word with one hidden letter – pick the letter that fills the gap. */
export function MissingLetter({ step, onComplete }: GameProps<Step>) {
  const [round, setRound] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const results = useRef<{ wordId: string; correct: boolean }[]>([]);
  const current = step.rounds[round];
  const letters = current.word.en.toLowerCase().split('');
  const pip = usePip({ en: 'Find the missing letter!', he: 'איזו אות חסרה? 🔤' });

  useEffect(() => {
    const t = setTimeout(() => speak(current.word.en), 400);
    return () => clearTimeout(t);
  }, [current.word.en]);

  const advance = () => {
    if (round + 1 >= step.rounds.length) {
      onComplete({ items: results.current });
      return;
    }
    setWrong([]);
    setSolved(false);
    setRound(round + 1);
    pip.say('Find the missing letter!', step.rounds[round + 1].word.he);
  };

  const choose = (l: string) => {
    if (solved) return;
    if (l === letters[current.index]) {
      setSolved(true);
      play('pop');
      pip.correct();
      speak(current.word.en);
      results.current.push({ wordId: current.word.id, correct: wrong.length === 0 });
      setTimeout(advance, 1500);
    } else {
      setWrong((w) => [...w, l]);
      pip.wrong();
      speak(l);
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={round} entering={BounceIn} style={styles.pictureRow}>
        <Text style={styles.picture}>{current.word.emoji}</Text>
        <View style={{ gap: 10 }}>
          <SpeakButton text={current.word.en} />
          <SpeakButton text={current.word.en} slow size={44} />
        </View>
      </Animated.View>
      <Text style={styles.he}>{current.word.he}</Text>

      <View style={styles.wordRow}>
        {letters.map((ch, i) =>
          i === current.index ? (
            <View key={`${round}-${i}`} style={[styles.box, styles.gap, solved && styles.gapSolved]}>
              {solved ? (
                <Animated.Text entering={ZoomIn.springify()} style={[styles.boxText, { color: colors.correct }]}>
                  {ch}
                </Animated.Text>
              ) : (
                <Text style={[styles.boxText, { color: colors.orange }]}>?</Text>
              )}
            </View>
          ) : (
            <View key={`${round}-${i}`} style={styles.box}>
              <Text style={styles.boxText}>{ch}</Text>
            </View>
          ),
        )}
      </View>

      <Animated.View key={`o${round}`} entering={FadeIn.delay(250)} style={styles.options}>
        {current.options.map((l) => (
          <LetterButton
            key={l}
            letter={l}
            state={solved && l === letters[current.index] ? 'right' : wrong.includes(l) ? 'wrong' : 'idle'}
            onPress={() => choose(l)}
          />
        ))}
      </Animated.View>
      <Text style={styles.counter}>
        {round + 1} / {step.rounds.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  pictureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 16 },
  picture: { fontSize: 110 },
  he: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 22, color: colors.inkSoft, marginBottom: 12 },
  wordRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, flexWrap: 'wrap', marginVertical: 10 },
  box: { width: 46, height: 58, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', ...shadow },
  gap: { backgroundColor: '#FFF3E0', borderWidth: 3, borderColor: colors.orange, borderStyle: 'dashed' },
  gapSolved: { backgroundColor: '#E8F5E9', borderColor: colors.correct, borderStyle: 'solid' },
  boxText: { fontFamily: fonts.bold, fontSize: 34, color: colors.ink },
  options: { flexDirection: 'row', justifyContent: 'center', gap: 18, marginTop: 'auto', padding: 24 },
  letterBtn: {
    width: 86,
    height: 86,
    borderRadius: radius.l,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
    borderBottomColor: '#CFD8DC',
    ...shadow,
  },
  letterWrong: { backgroundColor: colors.wrong, borderBottomColor: '#B71C1C', opacity: 0.6 },
  letterRight: { backgroundColor: '#C8E6C9', borderBottomColor: colors.correct },
  letterText: { fontFamily: fonts.bold, fontSize: 44, color: colors.skyDeep },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
