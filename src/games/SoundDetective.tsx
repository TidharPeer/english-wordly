import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { BounceIn, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import type { LessonStep } from '../engine/lessonBuilder';
import { useGendered } from '../store/useStore';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'sound' }>;

function Choice({ emoji, en, state, lit, disabled, onPress }: {
  emoji: string;
  en: string;
  state: 'idle' | 'right' | 'wrong';
  lit: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const x = useSharedValue(0);
  const s = useSharedValue(1);
  useEffect(() => {
    if (state === 'wrong') x.set(withSequence(withTiming(-12, { duration: 50 }), withTiming(12, { duration: 50 }), withSpring(0)));
    if (state === 'right') s.set(withSequence(withSpring(1.15, { damping: 5 }), withSpring(1)));
  }, [state, x, s]);
  useEffect(() => {
    if (lit) s.set(withSequence(withSpring(1.1, { damping: 6 }), withSpring(1)));
  }, [lit, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { scale: s.value }] }));
  return (
    <Pressable onPress={onPress} disabled={disabled} style={{ flex: 1 }}>
      <Animated.View
        style={[styles.choice, lit && styles.lit, state === 'right' && styles.right, state === 'wrong' && styles.wrong, style]}
      >
        {lit && <Text style={styles.litEar}>👂</Text>}
        <Text style={styles.emoji}>{emoji}</Text>
        <Text style={styles.word}>{en}</Text>
      </Animated.View>
    </Pressable>
  );
}

type Phase = 'demo-a' | 'demo-b' | 'ask';

/**
 * Phonics: two words that sound almost the same (ship / chip).
 * Each round first plays BOTH words (lighting up each card), then says just one – the child picks it.
 */
export function SoundDetective({ step, onComplete }: GameProps<Step>) {
  const g = useGendered();
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('demo-a');
  const [marks, setMarks] = useState<Record<string, 'right' | 'wrong'>>({});
  const missed = useRef(false);
  const locked = useRef(false);
  const results = useRef<{ correct: boolean }[]>([]);
  const { pair, target } = step.rounds[round];
  const word = pair[target];
  const pip = usePip({ en: 'Listen to both words', he: g('{הקשב|הקשיבי} לשתי המילים – הן נשמעות כמעט אותו דבר! 👂') });

  const ask = useEffectEvent(() => {
    setPhase('ask');
    pip.say('Which one did I say?', g('עכשיו אגיד רק אחת מהן. {לחץ|לחצי} על המילה {ששמעת|ששמעת} 🕵️'));
    setTimeout(() => speak(word.en, { rate: 0.75 }), 500);
  });

  // Demo: say word A, then word B, then ask for one of them.
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      setPhase('demo-a');
      speak(pair.a.en, {
        rate: 0.75,
        onDone: () =>
          !cancelled &&
          setTimeout(() => {
            if (cancelled) return;
            setPhase('demo-b');
            speak(pair.b.en, { rate: 0.75, onDone: () => !cancelled && setTimeout(() => !cancelled && ask(), 600) });
          }, 400),
      });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [round, pair.a.en, pair.b.en]);

  const choose = (side: 'a' | 'b') => {
    if (locked.current || phase !== 'ask') return;
    if (side === target) {
      locked.current = true;
      pip.correct();
      setMarks((m) => ({ ...m, [side]: 'right' }));
      results.current.push({ correct: !missed.current });
      setTimeout(() => {
        if (round + 1 >= step.rounds.length) {
          onComplete({ items: results.current });
          return;
        }
        missed.current = false;
        locked.current = false;
        setMarks({});
        setPhase('demo-a');
        setRound(round + 1);
        pip.say('Listen to both words', g('{הקשב|הקשיבי} לשתי המילים 👂'));
      }, 1200);
    } else {
      play('wrong');
      missed.current = true;
      setMarks((m) => ({ ...m, [side]: 'wrong' }));
      pip.say(`${pair.a.en} … ${pair.b.en}`, pair.tipHe, 'oops');
      // Contrast both words slowly, then repeat the target.
      speak(pair[side].en, { rate: 0.6, onDone: () => setTimeout(() => speak(word.en, { rate: 0.6 }), 300) });
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={round} entering={BounceIn} style={styles.ear}>
        <Text style={styles.focus}>{pair.focus}</Text>
        {phase === 'ask' ? (
          <View style={styles.speakRow}>
            <SpeakButton text={word.en} size={84} />
            <SpeakButton text={word.en} size={56} slow />
          </View>
        ) : (
          <Text style={styles.listening}>👂 Listen…</Text>
        )}
        {phase === 'ask' && <Text style={styles.hint}>{g('{שמעת|שמעת}? {לחץ|לחצי} על המילה הנכונה 👇')}</Text>}
      </Animated.View>
      <View style={styles.row} key={`r${round}`}>
        <Choice
          emoji={pair.a.emoji}
          en={pair.a.en}
          state={marks.a ?? 'idle'}
          lit={phase === 'demo-a'}
          disabled={phase !== 'ask'}
          onPress={() => choose('a')}
        />
        <Choice
          emoji={pair.b.emoji}
          en={pair.b.en}
          state={marks.b ?? 'idle'}
          lit={phase === 'demo-b'}
          disabled={phase !== 'ask'}
          onPress={() => choose('b')}
        />
      </View>
      <Text style={styles.counter}>
        {round + 1} / {step.rounds.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  ear: { alignItems: 'center', marginVertical: 20, gap: 10 },
  focus: { fontFamily: fonts.bold, fontSize: 20, color: colors.purple, backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 4, borderRadius: radius.round, overflow: 'hidden' },
  speakRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  row: { flexDirection: 'row', gap: 14, paddingHorizontal: 16, marginTop: 'auto', marginBottom: 20 },
  choice: { height: 210, borderRadius: radius.l, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: 'transparent', ...shadow },
  lit: { borderColor: colors.sun, backgroundColor: '#FFFDE7' },
  litEar: { position: 'absolute', top: 8, right: 10, fontSize: 28 },
  listening: { fontFamily: fonts.bold, fontSize: 30, color: colors.inkSoft, height: 84, textAlignVertical: 'center' },
  hint: { fontFamily: fonts.bold, fontSize: 19, color: colors.ink, textAlign: 'center' },
  right: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  wrong: { borderColor: colors.wrong },
  emoji: { fontSize: 84 },
  word: { fontFamily: fonts.bold, fontSize: 30, color: colors.ink, marginTop: 6 },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
