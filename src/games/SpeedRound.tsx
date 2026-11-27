import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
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
import type { LessonStep } from '../engine/lessonBuilder';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'speed' }>;

/** Arcade round: does the picture match the word? Answer fast before time runs out! */
export function SpeedRound({ step, onComplete }: GameProps<Step>) {
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const answers = useRef<Record<string, boolean>>({});
  const finished = useRef(false);
  const time = useSharedValue(1);
  const shake = useSharedValue(0);
  const pip = usePip({ en: 'Speed Round!', he: 'התמונה מתאימה למילה? ענו מהר! ⚡' });

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    play('win');
    setTimeout(
      () => onComplete({ items: Object.entries(answers.current).map(([wordId, correct]) => ({ wordId, correct })) }),
      1200,
    );
  };

  useEffect(() => {
    if (!started) return;
    time.set(withTiming(0, { duration: step.seconds * 1000, easing: Easing.linear }));
    const t = setTimeout(() => {
      setI(step.items.length); // shows the "time's up" card
      finish();
    }, step.seconds * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  const item = step.items[i];
  useEffect(() => {
    if (started && item) speak(item.word.en, { rate: 1 });
  }, [started, item]);

  const answer = (saidMatch: boolean) => {
    if (!item || finished.current) return;
    const right = saidMatch === item.match;
    const prev = answers.current[item.word.id];
    answers.current[item.word.id] = (prev ?? true) && right;
    if (right) {
      play('coin');
      setScore((s) => s + 1);
      setCombo((c) => c + 1);
      if ((combo + 1) % 5 === 0) pip.say(`${combo + 1} in a row!`, 'ברצף! 🔥', 'cheer');
    } else {
      play('wrong');
      setCombo(0);
      shake.set(withSequence(withTiming(-14, { duration: 50 }), withTiming(14, { duration: 50 }), withSpring(0)));
    }
    if (i + 1 >= step.items.length) {
      setI(i + 1);
      finish();
    } else setI(i + 1);
  };

  const timeBar = useAnimatedStyle(() => ({
    width: `${time.value * 100}%`,
    backgroundColor: time.value > 0.3 ? colors.grass : colors.coral,
  }));
  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  if (!started) {
    return (
      <View style={styles.container}>
        <PipSays en={pip.line.en} he={pip.line.he} mood="cheer" pulse={pip.pulse} />
        <View style={styles.center}>
          <Text style={styles.big}>⚡</Text>
          <Text style={styles.rules}>✅ = מתאים   ❌ = לא מתאים</Text>
          <Pressable
            style={styles.go}
            onPress={() => {
              play('whoosh');
              setStarted(true);
            }}
          >
            <Text style={styles.goText}>GO!</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.hud}>
        <View style={styles.timeTrack}>
          <Animated.View style={[styles.timeFill, timeBar]} />
        </View>
        <Text style={styles.score}>⭐ {score}</Text>
        {combo >= 2 && <Text style={styles.combo}>🔥x{combo}</Text>}
      </View>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} size={64} />
      {item ? (
        <Animated.View key={i} entering={ZoomIn.duration(180)} style={[styles.card, cardStyle]}>
          <Text style={styles.emoji}>{item.shownEmoji}</Text>
          <Text style={styles.word}>{item.word.en}</Text>
        </Animated.View>
      ) : (
        <Animated.View entering={ZoomIn} style={[styles.card]}>
          <Text style={styles.emoji}>🏁</Text>
          <Text style={styles.word}>Score: {score}</Text>
        </Animated.View>
      )}
      <View style={styles.buttons}>
        <Pressable style={[styles.answer, { backgroundColor: colors.coral }]} onPress={() => answer(false)}>
          <Text style={styles.answerText}>❌</Text>
        </Pressable>
        <Pressable style={[styles.answer, { backgroundColor: colors.correct }]} onPress={() => answer(true)}>
          <Text style={styles.answerText}>✅</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  big: { fontSize: 110 },
  rules: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink },
  go: { backgroundColor: colors.orange, borderRadius: 80, width: 160, height: 160, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 8, borderBottomColor: 'rgba(0,0,0,0.2)', ...shadow },
  goText: { fontFamily: fonts.bold, fontSize: 52, color: colors.white },
  hud: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, marginBottom: 8 },
  timeTrack: { flex: 1, height: 18, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  timeFill: { height: '100%', borderRadius: 9 },
  score: { fontFamily: fonts.bold, fontSize: 22, color: colors.ink },
  combo: { fontFamily: fonts.bold, fontSize: 20, color: colors.orange },
  card: { alignSelf: 'center', marginTop: 20, width: 260, paddingVertical: 24, borderRadius: radius.l, backgroundColor: colors.white, alignItems: 'center', ...shadow },
  emoji: { fontSize: 110 },
  word: { fontFamily: fonts.bold, fontSize: 40, color: colors.ink },
  buttons: { flexDirection: 'row', justifyContent: 'space-evenly', marginTop: 'auto', marginBottom: 30 },
  answer: { width: 130, height: 110, borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 7, borderBottomColor: 'rgba(0,0,0,0.2)', ...shadow },
  answerText: { fontSize: 54 },
});
