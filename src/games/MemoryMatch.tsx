import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { play } from '../audio/sfx';
import { speak } from '../audio/speak';
import { PipSays } from '../components/PipSays';
import { MEMORY_COLUMNS, spreadPairs, type LessonStep } from '../engine/lessonBuilder';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'memory' }>;

interface Card {
  key: string;
  wordId: string;
  face: 'picture' | 'word';
  label: string;
  en: string;
}

function MemoryCard({ card, open, matched, onPress }: { card: Card; open: boolean; matched: boolean; onPress: () => void }) {
  const flip = useSharedValue(0);
  const bump = useSharedValue(1);

  useEffect(() => {
    flip.value = withTiming(open || matched ? 1 : 0, { duration: 260 });
  }, [open, matched, flip]);
  useEffect(() => {
    if (matched) bump.value = withSequence(withSpring(1.15, { damping: 5 }), withSpring(1));
  }, [matched, bump]);

  const back = useAnimatedStyle(() => ({
    opacity: flip.value < 0.5 ? 1 : 0,
    transform: [{ perspective: 600 }, { rotateY: `${flip.value * 180}deg` }, { scale: bump.value }],
  }));
  const front = useAnimatedStyle(() => ({
    opacity: flip.value >= 0.5 ? 1 : 0,
    transform: [{ perspective: 600 }, { rotateY: `${(flip.value - 1) * 180}deg` }, { scale: bump.value }],
  }));

  return (
    <Pressable style={styles.slot} onPress={onPress} disabled={open || matched}>
      <Animated.View style={[styles.card, styles.back, back]}>
        <Text style={styles.backMark}>?</Text>
      </Animated.View>
      <Animated.View style={[styles.card, styles.front, matched && styles.matched, front]}>
        {card.face === 'picture' ? (
          <Text style={styles.emoji}>{card.label}</Text>
        ) : (
          <Text style={styles.word} adjustsFontSizeToFit numberOfLines={1}>
            {card.label}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** Flip cards and match each picture to its English word. */
export function MemoryMatch({ step, onComplete }: GameProps<Step>) {
  const cards = useMemo<Card[]>(
    () =>
      spreadPairs(
        step.pairs.flatMap((w) => [
          { key: `${w.id}-p`, wordId: w.id, face: 'picture' as const, label: w.emoji, en: w.en },
          { key: `${w.id}-w`, wordId: w.id, face: 'word' as const, label: w.en, en: w.en },
        ]),
        (c) => c.wordId,
        MEMORY_COLUMNS,
      ),
    [step],
  );
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const mistakes = useRef<Record<string, number>>({});
  const busy = useRef(false);
  const pip = usePip({ en: 'Find the pairs!', he: 'מצאו זוגות: תמונה + מילה 🃏' });

  const tap = (card: Card) => {
    if (busy.current || open.includes(card.key)) return;
    play('flip');
    speak(card.en);
    const next = [...open, card.key];
    setOpen(next);
    if (next.length < 2) return;

    busy.current = true;
    const [a, b] = next.map((k) => cards.find((c) => c.key === k)!);
    if (a.wordId === b.wordId) {
      setTimeout(() => {
        pip.correct();
        const m = new Set(matched).add(a.wordId);
        setMatched(m);
        setOpen([]);
        busy.current = false;
        if (m.size === step.pairs.length) {
          setTimeout(
            () =>
              onComplete({
                items: step.pairs.map((w) => ({ wordId: w.id, correct: (mistakes.current[w.id] ?? 0) < 2 })),
              }),
            900,
          );
        }
      }, 400);
    } else {
      for (const c of [a, b]) mistakes.current[c.wordId] = (mistakes.current[c.wordId] ?? 0) + 1;
      setTimeout(() => {
        play('wrong');
        pip.say('Keep trying!', 'כמעט! זכרו איפה הם 🧠', 'oops');
        setOpen([]);
        busy.current = false;
      }, 1000);
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <View style={styles.grid}>
        {cards.map((c) => (
          <MemoryCard
            key={c.key}
            card={c}
            open={open.includes(c.key)}
            matched={matched.has(c.wordId)}
            onPress={() => tap(c)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  grid: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignContent: 'center', gap: 10, padding: 10 },
  // Three columns – must match MEMORY_COLUMNS so the "no neighbours" shuffle holds on screen.
  slot: { width: '30%', height: 96 },
  card: {
    ...StyleSheet.absoluteFill,
    borderRadius: radius.m,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
    ...shadow,
  },
  back: { backgroundColor: colors.purple, borderWidth: 4, borderColor: '#fff' },
  backMark: { fontFamily: fonts.bold, fontSize: 48, color: 'rgba(255,255,255,0.85)' },
  front: { backgroundColor: colors.white, borderWidth: 4, borderColor: colors.sun },
  matched: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  emoji: { fontSize: 50 },
  word: { fontFamily: fonts.bold, fontSize: 24, color: colors.ink, paddingHorizontal: 8 },
});
