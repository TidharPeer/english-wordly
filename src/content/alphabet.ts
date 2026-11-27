/** Letter-sound helper: each English letter, an example word, and the closest Hebrew sound. */
export interface LetterSound {
  letter: string;
  word: string;
  emoji: string;
  /** Short Hebrew hint for how the letter sounds. */
  he: string;
}

export const alphabet: LetterSound[] = [
  { letter: 'a', word: 'apple', emoji: '🍎', he: 'אַ – כמו בְּאַבָּא' },
  { letter: 'b', word: 'ball', emoji: '⚽', he: 'ב – כמו בְּבַּיִת' },
  { letter: 'c', word: 'cat', emoji: '🐱', he: 'ק – כמו בְּקוֹף (לפעמים ס)' },
  { letter: 'd', word: 'dog', emoji: '🐶', he: 'ד – כמו בְּדָג' },
  { letter: 'e', word: 'egg', emoji: '🥚', he: 'אֶ – כמו בְּאֶרֶץ' },
  { letter: 'f', word: 'fish', emoji: '🐟', he: 'פ – כמו בְּפִיל' },
  { letter: 'g', word: 'goat', emoji: '🐐', he: 'ג – כמו בְּגָמָל' },
  { letter: 'h', word: 'hat', emoji: '🎩', he: 'ה – כמו בְּהַר' },
  { letter: 'i', word: 'insect', emoji: '🐛', he: 'אִ – כמו בְּאִמָּא' },
  { letter: 'j', word: 'juice', emoji: '🧃', he: "ג׳ – כמו בְּג׳ִירָפָה" },
  { letter: 'k', word: 'kite', emoji: '🪁', he: 'ק – כמו בְּקוֹף' },
  { letter: 'l', word: 'lion', emoji: '🦁', he: 'ל – כמו בְּלֵב' },
  { letter: 'm', word: 'moon', emoji: '🌙', he: 'מ – כמו בְּמַיִם' },
  { letter: 'n', word: 'nose', emoji: '👃', he: 'נ – כמו בְּנֵר' },
  { letter: 'o', word: 'octopus', emoji: '🐙', he: 'אוֹ – כמו בְּאוֹר' },
  { letter: 'p', word: 'pig', emoji: '🐷', he: 'פּ – כמו בְּפָּרָה' },
  { letter: 'q', word: 'queen', emoji: '👸', he: 'קוו – תמיד בא עם u: qu' },
  { letter: 'r', word: 'rabbit', emoji: '🐰', he: 'ר – כמו בְּרַכֶּבֶת' },
  { letter: 's', word: 'sun', emoji: '☀️', he: 'ס – כמו בְּסוּס' },
  { letter: 't', word: 'tree', emoji: '🌳', he: 'ט / ת – כמו בְּתַּפּוּחַ' },
  { letter: 'u', word: 'umbrella', emoji: '☂️', he: 'אַ – כמו בְּאַמְבַּטְיָה (לפעמים יוּ)' },
  { letter: 'v', word: 'van', emoji: '🚐', he: 'ו – כמו בְּוֶרֶד' },
  { letter: 'w', word: 'water', emoji: '💧', he: 'וּ קצרה – כמו בְּוָואוּ' },
  { letter: 'x', word: 'fox', emoji: '🦊', he: 'קס – כמו בסוף fox' },
  { letter: 'y', word: 'yellow', emoji: '💛', he: 'י – כמו בְּיוֹם' },
  { letter: 'z', word: 'zebra', emoji: '🦓', he: 'ז – כמו בְּזֶבְּרָה' },
];
