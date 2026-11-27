/**
 * Speech recognition wrapper. The native module exists only in a development/production build,
 * not in Expo Go – callers must handle `isListeningSupported() === false` with a fallback.
 */
type Module = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;

let mod: Module | null | undefined;

function getModule(): Module | null {
  if (mod !== undefined) return mod;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = (require('expo-speech-recognition') as typeof import('expo-speech-recognition')).ExpoSpeechRecognitionModule;
    if (!mod.isRecognitionAvailable()) mod = null;
  } catch {
    mod = null;
  }
  return mod;
}

export const isListeningSupported = () => getModule() !== null;

export async function requestMicPermission(): Promise<boolean> {
  const m = getModule();
  if (!m) return false;
  try {
    const res = await m.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

export type ListenOutcome =
  | { kind: 'heard'; alternatives: string[] }
  | { kind: 'silence' }
  | { kind: 'error'; message: string };

/** Listens for one utterance and resolves with the recognizer's alternatives. */
export function listenOnce(hints: string[], timeoutMs = 7000): Promise<ListenOutcome> {
  const m = getModule();
  if (!m) return Promise.resolve({ kind: 'error', message: 'unsupported' });

  return new Promise((resolve) => {
    let finished = false;
    let latest: string[] = [];
    const subs: { remove: () => void }[] = [];
    const done = (o: ListenOutcome) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      subs.forEach((s) => s.remove());
      try {
        m.abort();
      } catch {
        // already stopped
      }
      resolve(o);
    };

    subs.push(
      m.addListener('result', (e) => {
        latest = e.results.map((r) => r.transcript).filter(Boolean);
        if (e.isFinal) done(latest.length ? { kind: 'heard', alternatives: latest } : { kind: 'silence' });
      }),
      m.addListener('error', (e) => {
        if (e.error === 'no-speech' || e.error === 'speech-timeout') done({ kind: 'silence' });
        else done({ kind: 'error', message: e.error });
      }),
      m.addListener('end', () => done(latest.length ? { kind: 'heard', alternatives: latest } : { kind: 'silence' })),
    );
    const timer = setTimeout(() => done(latest.length ? { kind: 'heard', alternatives: latest } : { kind: 'silence' }), timeoutMs);

    try {
      m.start({ lang: 'en-US', interimResults: true, maxAlternatives: 5, contextualStrings: hints, continuous: false });
    } catch (err) {
      done({ kind: 'error', message: String(err) });
    }
  });
}

export function stopListening() {
  try {
    getModule()?.abort();
  } catch {
    // ignore
  }
}
