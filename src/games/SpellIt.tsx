import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  BounceIn,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import { spellTiles, type LessonStep } from '../engine/lessonBuilder';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'spell' }>;

function Tile({ letter, hint, shakeKey, onPress }: { letter: string; hint: boolean; shakeKey: number; onPress: () => void }) {
  const x = useSharedValue(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (shakeKey > 0)
      x.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(0, { duration: 50 }));
  }, [shakeKey, x]);
  useEffect(() => {
    glow.value = hint ? withRepeat(withTiming(1, { duration: 500 }), -1, true) : withTiming(0);
  }, [hint, glow]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { scale: 1 + glow.value * 0.12 }],
  }));
  return (
    <Pressable onPress={onPress}>
      <Animated.View style={[styles.tile, hint && styles.tileHint, style]}>
        <Text style={styles.tileText}>{letter}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Spell the pictured word by tapping letter tiles in order. */
export function SpellIt({ step, onComplete }: GameProps<Step>) {
  const [index, setIndex] = useState(0);
  const word = step.words[index];
  const target = word.en.toLowerCase();
  const tiles = useMemo(() => spellTiles(target).map((l, i) => ({ id: `${index}-${i}`, l })), [target, index]);
  const [used, setUsed] = useState<string[]>([]);
  const [shake, setShake] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const results = useRef<{ wordId: string; correct: boolean }[]>([]);
  const pip = usePip({ en: 'Spell the word!', he: 'הקישו על האותיות לפי הסדר ✍️' });

  const typed = used.length;
  const nextLetter = target[typed];

  useEffect(() => {
    const t = setTimeout(() => speak(word.en), 400);
    return () => clearTimeout(t);
  }, [word.en]);

  const advance = () => {
    if (index + 1 >= step.words.length) {
      onComplete({ items: results.current });
      return;
    }
    setUsed([]);
    setDone(false);
    setMistakes(0);
    setIndex(index + 1);
    pip.say('Spell the word!', step.words[index + 1].he);
  };

  const tap = (tile: { id: string; l: string }) => {
    if (done || used.includes(tile.id)) return;
    if (tile.l === nextLetter) {
      play('pop');
      const next = [...used, tile.id];
      setUsed(next);
      if (next.length === target.length) {
        setDone(true);
        pip.correct();
        speak(word.en);
        results.current.push({ wordId: word.id, correct: mistakes <= 1 });
        setTimeout(advance, 1400);
      }
    } else {
      setMistakes((m) => m + 1);
      setShake((s) => ({ ...s, [tile.id]: (s[tile.id] ?? 0) + 1 }));
      pip.wrong();
    }
  };

  // After two mistakes, gently highlight the right tile.
  const hintId = mistakes >= 2 ? tiles.find((t) => t.l === nextLetter && !used.includes(t.id))?.id : undefined;

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={index} entering={BounceIn} style={styles.pictureRow}>
        <Text style={styles.picture}>{word.emoji}</Text>
        <View style={{ gap: 10 }}>
          <SpeakButton text={word.en} />
          <SpeakButton text={word.en} slow size={44} />
        </View>
      </Animated.View>
      <Text style={styles.he}>{word.he}</Text>

      <View style={styles.slots}>
        {target.split('').map((ch, i) => (
          <View key={i} style={[styles.slot, i === typed && !done && styles.slotActive, done && styles.slotDone]}>
            {i < typed && (
              <Animated.Text entering={ZoomIn.springify()} style={styles.slotText}>
                {ch}
              </Animated.Text>
            )}
          </View>
        ))}
      </View>

      <Animated.View key={`t${index}`} entering={FadeIn.delay(200)} style={styles.tiles}>
        {tiles.map((t) =>
          used.includes(t.id) ? (
            <View key={t.id} style={[styles.tile, styles.tileUsed]} />
          ) : (
            <Tile key={t.id} letter={t.l} hint={t.id === hintId} shakeKey={shake[t.id] ?? 0} onPress={() => tap(t)} />
          ),
        )}
      </Animated.View>
      <Text style={styles.counter}>
        {index + 1} / {step.words.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  pictureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 16 },
  picture: { fontSize: 110 },
  he: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 22, color: colors.inkSoft, marginBottom: 12 },
  slots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 10, flexWrap: 'wrap' },
  slot: {
    width: 44,
    height: 54,
    borderBottomWidth: 5,
    borderColor: colors.inkSoft,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 8,
  },
  slotActive: { borderColor: colors.orange, backgroundColor: '#FFF3E0' },
  slotDone: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  slotText: { fontFamily: fonts.bold, fontSize: 34, color: colors.ink },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, padding: 16, marginTop: 'auto' },
  tile: {
    width: 58,
    height: 58,
    borderRadius: radius.s,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 5,
    borderBottomColor: '#CFD8DC',
    ...shadow,
  },
  tileHint: { backgroundColor: '#FFF59D' },
  tileUsed: { backgroundColor: 'rgba(255,255,255,0.3)', borderBottomColor: 'transparent', elevation: 0, shadowOpacity: 0 },
  tileText: { fontFamily: fonts.bold, fontSize: 32, color: colors.skyDeep },
  counter: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft, marginBottom: 8 },
});
