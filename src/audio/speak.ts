import * as Speech from 'expo-speech';
import { useStore } from '../store/useStore';

let englishVoice: string | undefined;
let voiceLookup: Promise<void> | null = null;

/** Prefer a high-quality local en-US voice when the device has one. */
function findVoice() {
  voiceLookup ??= Speech.getAvailableVoicesAsync()
    .then((voices) => {
      const en = voices.filter((v) => v.language?.toLowerCase().startsWith('en-us'));
      const best = en.find((v) => v.quality === Speech.VoiceQuality.Enhanced && !/network/i.test(v.identifier)) ?? en[0];
      englishVoice = best?.identifier;
    })
    .catch(() => undefined);
  return voiceLookup;
}

export async function speak(text: string, opts: { rate?: number; onDone?: () => void } = {}) {
  await findVoice();
  await Speech.stop();
  const { speechRate } = useStore.getState().settings;
  Speech.speak(text, {
    language: 'en-US',
    voice: englishVoice,
    rate: opts.rate ?? speechRate,
    pitch: 1.05,
    onDone: opts.onDone,
    onStopped: opts.onDone,
    onError: () => opts.onDone?.(),
  });
}

/** Slow, clear pronunciation for "say it again" taps. */
export const speakSlow = (text: string) => speak(text, { rate: 0.6 });

export const stopSpeaking = () => Speech.stop();
