import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  BounceIn,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { isListeningSupported, listenOnce, requestMicPermission, stopListening } from '../audio/listen';
import { isSpeechMatch } from '../audio/match';
import { play } from '../audio/sfx';
import { speak, stopSpeaking } from '../audio/speak';
import { BigButton } from '../components/BigButton';
import { PipSays } from '../components/PipSays';
import { SpeakButton } from '../components/SpeakButton';
import type { LessonStep } from '../engine/lessonBuilder';
import { useGendered } from '../store/useStore';
import { colors, fonts, radius, shadow } from '../theme';
import { usePip, type GameProps } from './feedback';

type Step = Extract<LessonStep, { kind: 'say' }>;
const MAX_TRIES = 3;

function MicButton({ listening, onPress }: { listening: boolean; onPress: () => void }) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(listening ? withRepeat(withTiming(1.25, { duration: 500 }), -1, true) : withTiming(1));
  }, [listening, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: listening ? 0.5 : 0 }));
  return (
    <Pressable onPress={onPress} disabled={listening} style={styles.micWrap}>
      <Animated.View style={[styles.micRing, ring]} />
      <View style={[styles.mic, listening && { backgroundColor: colors.coral }]}>
        <Text style={styles.micIcon}>🎤</Text>
      </View>
    </Pressable>
  );
}

/** Speaking practice. Uses speech recognition when available, otherwise listen-and-repeat. */
export function SayIt({ step, onComplete }: GameProps<Step>) {
  const [supported] = useState(isListeningSupported);
  const [index, setIndex] = useState(0);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const tries = useRef(0);
  const permission = useRef<boolean | null>(null);
  const results = useRef<{ wordId?: string; correct: boolean }[]>([]);
  const item = step.items[index];
  const g = useGendered();
  const pip = usePip(
    supported
      ? { en: 'Say it out loud!', he: 'לחצו על המיקרופון ואמרו באנגלית 🎤' }
      : { en: 'Listen and repeat!', he: 'הקשיבו 🔊 ואמרו בקול רם 🗣️' },
  );

  useEffect(() => {
    const t = setTimeout(() => speak(item.text), 400);
    return () => clearTimeout(t);
  }, [item.text]);

  useEffect(
    () => () => {
      stopListening();
    },
    [],
  );

  const next = (correct: boolean, countForSrs: boolean) => {
    setDone(true);
    results.current.push({ wordId: countForSrs ? item.wordId : undefined, correct });
    setTimeout(() => {
      if (index + 1 >= step.items.length) {
        onComplete({ items: results.current });
        return;
      }
      tries.current = 0;
      setHeard(null);
      setDone(false);
      setIndex(index + 1);
      pip.say(supported ? 'Say it out loud!' : 'Listen and repeat!');
    }, 1500);
  };

  const listen = async () => {
    if (permission.current === null) permission.current = await requestMicPermission();
    if (!permission.current) {
      pip.say('I need the microphone', 'צריך לאשר גישה למיקרופון 🎤', 'oops');
      return;
    }
    await stopSpeaking();
    setHeard(null);
    setListening(true);
    play('tap');
    const outcome = await listenOnce([item.text]);
    setListening(false);

    if (outcome.kind === 'heard' && isSpeechMatch(outcome.alternatives, item.text)) {
      pip.correct();
      setHeard(outcome.alternatives[0]);
      next(tries.current === 0, true);
      return;
    }
    if (outcome.kind === 'silence') {
      pip.say("I didn't hear you", 'לא שמעתי… דברו קצת יותר חזק 🔊', 'oops');
      return;
    }
    if (outcome.kind === 'error') {
      pip.say('Oops!', 'משהו השתבש, נסו שוב 🔁', 'oops');
      return;
    }
    tries.current += 1;
    setHeard(outcome.alternatives[0]);
    if (tries.current >= MAX_TRIES) {
      play('pop');
      pip.say('Good try!', 'ניסיון יפה! נמשיך 💪', 'happy');
      next(false, true);
    } else {
      pip.wrong();
      setTimeout(() => speak(item.text, { rate: 0.7 }), 700);
    }
  };

  return (
    <View style={styles.container}>
      <PipSays en={pip.line.en} he={pip.line.he} mood={pip.mood} pulse={pip.pulse} />
      <Animated.View key={index} entering={BounceIn} style={[styles.card, done && styles.cardDone]}>
        <Text style={styles.emoji}>{item.emoji}</Text>
        <Text style={[styles.text, item.text.includes(' ') && styles.textSentence]}>{item.text}</Text>
        <Text style={styles.he}>{g(item.he)}</Text>
        <View style={styles.speakRow}>
          <SpeakButton text={item.text} />
          <SpeakButton text={item.text} slow size={44} />
        </View>
      </Animated.View>

      {heard && (
        <Animated.Text entering={FadeIn} style={styles.heard}>
          🦜 I heard: “{heard}”
        </Animated.Text>
      )}

      <View style={styles.bottom}>
        {supported ? (
          <>
            <MicButton listening={listening} onPress={listen} />
            <Text style={styles.hint}>{listening ? 'מקשיב… 👂' : 'לחצו ודברו'}</Text>
          </>
        ) : (
          <BigButton
            title="אמרתי! ✅"
            color={colors.grassDark}
            disabled={done}
            onPress={() => {
              pip.correct();
              next(true, false);
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 8 },
  card: { margin: 16, padding: 20, borderRadius: radius.l, backgroundColor: colors.white, alignItems: 'center', gap: 4, borderWidth: 4, borderColor: 'transparent', ...shadow },
  cardDone: { borderColor: colors.correct, backgroundColor: '#E8F5E9' },
  emoji: { fontSize: 90 },
  text: { fontFamily: fonts.bold, fontSize: 40, color: colors.ink, textAlign: 'center' },
  textSentence: { fontSize: 28 },
  he: { fontFamily: fonts.regular, fontSize: 20, color: colors.inkSoft },
  speakRow: { flexDirection: 'row', gap: 14, alignItems: 'center', marginTop: 8 },
  heard: { textAlign: 'center', fontFamily: fonts.medium, fontSize: 20, color: colors.skyDeep },
  bottom: { marginTop: 'auto', marginBottom: 24, alignItems: 'center', gap: 8, paddingHorizontal: 24, alignSelf: 'stretch' },
  micWrap: { width: 130, height: 130, alignItems: 'center', justifyContent: 'center' },
  micRing: { position: 'absolute', width: 130, height: 130, borderRadius: 65, backgroundColor: colors.coral },
  mic: { width: 110, height: 110, borderRadius: 55, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 6, borderBottomColor: 'rgba(0,0,0,0.2)', ...shadow },
  micIcon: { fontSize: 54 },
  hint: { fontFamily: fonts.medium, fontSize: 18, color: colors.inkSoft },
});
