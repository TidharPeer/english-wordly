import { useCallback, useState } from 'react';
import { play } from '../audio/sfx';
import type { Mood } from '../components/Mascot';
import type { GameResult } from '../engine/rewards';

export interface GameProps<S> {
  step: S;
  onComplete: (result: GameResult) => void;
}

const PRAISE: [string, string][] = [
  ['Great job!', 'כל הכבוד!'],
  ['Awesome!', 'מדהים!'],
  ['You got it!', 'בדיוק!'],
  ['Super!', 'סופר!'],
  ['Well done!', 'יופי!'],
  ['Wow!', 'וואו!'],
];

const OOPS: [string, string][] = [
  ['Oops! Try again', 'אופס! עוד ניסיון'],
  ['Almost!', 'כמעט! אפשר שוב'],
  ['Not this one', 'לא זה, נסו שוב'],
];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

/** Shared Pip reactions for every mini-game. */
export function usePip(initial: { en?: string; he?: string }) {
  const [mood, setMood] = useState<Mood>('talk');
  const [pulse, setPulse] = useState(0);
  const [line, setLine] = useState(initial);

  const say = useCallback((en?: string, he?: string, m: Mood = 'talk') => {
    setLine({ en, he });
    setMood(m);
    setPulse((p) => p + 1);
  }, []);

  const correct = useCallback(() => {
    play('correct');
    const [en, he] = pick(PRAISE);
    say(en, he, 'happy');
  }, [say]);

  const wrong = useCallback(() => {
    play('wrong');
    const [en, he] = pick(OOPS);
    say(en, he, 'oops');
  }, [say]);

  return { mood, pulse, line, say, correct, wrong };
}
