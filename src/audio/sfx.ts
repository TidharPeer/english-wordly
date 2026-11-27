import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { useStore } from '../store/useStore';

const sources = {
  tap: require('../../assets/sfx/tap.wav'),
  pop: require('../../assets/sfx/pop.wav'),
  correct: require('../../assets/sfx/correct.wav'),
  wrong: require('../../assets/sfx/wrong.wav'),
  coin: require('../../assets/sfx/coin.wav'),
  flip: require('../../assets/sfx/flip.wav'),
  whoosh: require('../../assets/sfx/whoosh.wav'),
  win: require('../../assets/sfx/win.wav'),
};

export type Sfx = keyof typeof sources;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
let ready = false;

export function initSfx() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  for (const key of Object.keys(sources) as Sfx[]) {
    try {
      players[key] = createAudioPlayer(sources[key]);
    } catch {
      // Sound is a nice-to-have; never crash the game over it.
    }
  }
}

const haptic: Partial<Record<Sfx, () => Promise<void>>> = {
  tap: () => Haptics.selectionAsync(),
  pop: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  correct: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  wrong: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
  win: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
};

export function play(name: Sfx) {
  haptic[name]?.().catch(() => undefined);
  if (!useStore.getState().settings.soundOn) return;
  const p = players[name];
  if (!p) return;
  try {
    p.seekTo(0).catch(() => undefined);
    p.play();
  } catch {
    // ignore
  }
}
