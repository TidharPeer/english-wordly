/** Lenient matching between what the child said and the expected text. Pure – unit tested. */

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function similarity(a: string, b: string): number {
  const x = normalize(a);
  const y = normalize(b);
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}

/** Allowed spelling slips for a single word: none for short words (ship ≠ chip), more for long ones. */
const maxEdits = (len: number) => (len <= 4 ? 0 : len <= 7 ? 1 : 2);

/**
 * True when any recognizer alternative is close enough to the expected text.
 * Single words must appear as one of the spoken words (with a length-based tolerance);
 * sentences allow small slips overall.
 */
export function isSpeechMatch(alternatives: string[], expected: string): boolean {
  const target = normalize(expected);
  const isSentence = target.includes(' ');
  return alternatives.some((alt) => {
    const said = normalize(alt);
    if (!said) return false;
    if (said === target) return true;
    if (isSentence) return similarity(said, target) >= 0.8;
    return said.split(' ').some((token) => levenshtein(token, target) <= maxEdits(target.length));
  });
}
