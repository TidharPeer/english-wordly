import * as Speech from 'expo-speech';
import { useSyncExternalStore } from 'react';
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

/** Wakes the phone's text-to-speech engine at app start, so the first word isn't slow. */
export const warmUpSpeech = () => void findVoice();

// --- "Loading" state: the text that was asked for but hasn't started sounding yet. ---
let pendingText: string | null = null;
const listeners = new Set<() => void>();
function setPending(text: string | null) {
  pendingText = text;
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};

/** True while `text` is waiting for the speech engine to start talking. */
export const useSpeechPending = (text: string) =>
  useSyncExternalStore(subscribe, () => pendingText !== null && pendingText === text);

export async function speak(text: string, opts: { rate?: number; onDone?: () => void } = {}) {
  setPending(text);
  // Never leave a spinner hanging if the engine doesn't report back.
  const fallback = setTimeout(() => pendingText === text && setPending(null), 6000);
  const started = () => {
    clearTimeout(fallback);
    if (pendingText === text) setPending(null);
  };
  await findVoice();
  await Speech.stop();
  const { speechRate } = useStore.getState().settings;
  Speech.speak(text, {
    language: 'en-US',
    voice: englishVoice,
    rate: opts.rate ?? speechRate,
    pitch: 1.05,
    onStart: started,
    onDone: () => {
      started();
      opts.onDone?.();
    },
    onStopped: () => {
      started();
      opts.onDone?.();
    },
    onError: () => {
      started();
      opts.onDone?.();
    },
  });
}

/** Slow, clear pronunciation for "say it again" taps. */
export const speakSlow = (text: string) => speak(text, { rate: 0.6 });

export const stopSpeaking = () => Speech.stop();
