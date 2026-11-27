import type { PhonicsPair } from './schema';

type P = [focus: string, tipHe: string, a: [string, string], b: [string, string]];

const TH = 'th: מוציאים קצת את הלשון בין השיניים 👅';
const SH_CH = 'sh = ש רכה ושקטה 🤫, ch = צ׳ כמו בצ׳יפס 🍟';
const P_B = 'p = פ עם נשיפה 💨, b = ב עם קול בגרון';
const SHORT = 'תנועות קצרות: a, e, i, o, u נשמעות שונה! 👂';
const LONG_EE = 'ee ארוך (שיפ) לעומת i קצר (שִפ) 🐑🚢';
const MAGIC_E = 'e בסוף המילה משנה את הצליל! cap → cape 🦸';

const pairs: P[] = [
  ['th / t', TH, ['three', '3️⃣'], ['tree', '🌳']],
  ['th / s', TH, ['think', '🤔'], ['sink', '🚰']],
  ['th / t', TH, ['bath', '🛁'], ['bat', '🦇']],
  ['th / s', TH, ['mouth', '👄'], ['mouse', '🐭']],
  ['sh / ch', SH_CH, ['ship', '🚢'], ['chip', '🍟']],
  ['sh / ch', SH_CH, ['shop', '🏪'], ['chop', '🪓']],
  ['sh / ch', SH_CH, ['wash', '🧼'], ['watch', '⌚']],
  ['sh / ch', SH_CH, ['shoes', '👟'], ['cheese', '🧀']],
  ['p / b', P_B, ['pear', '🍐'], ['bear', '🐻']],
  ['p / b', P_B, ['peach', '🍑'], ['beach', '🏖️']],
  ['p / b', P_B, ['pin', '📌'], ['bin', '🗑️']],
  ['p / b', P_B, ['pig', '🐷'], ['big', '🐘']],
  ['a / o', SHORT, ['hat', '🎩'], ['hot', '🔥']],
  ['a / u', SHORT, ['cap', '🧢'], ['cup', '🥤']],
  ['a / u', SHORT, ['bag', '🎒'], ['bug', '🐛']],
  ['i / e', SHORT, ['pin', '📍'], ['pen', '🖊️']],
  ['a / e', SHORT, ['man', '👨'], ['men', '👬']],
  ['o / u', SHORT, ['dog', '🐕'], ['duck', '🦆']],
  ['ee / i', LONG_EE, ['sheep', '🐑'], ['ship', '⛴️']],
  ['ee / i', LONG_EE, ['feet', '🦶'], ['fit', '💪']],
  ['ee / i', LONG_EE, ['heel', '👠'], ['hill', '⛰️']],
  ['magic e', MAGIC_E, ['cap', '🧢'], ['cape', '🦸']],
  ['magic e', MAGIC_E, ['pin', '📌'], ['pine', '🌲']],
  ['magic e', MAGIC_E, ['kit', '🧰'], ['kite', '🪁']],
  ['magic e', MAGIC_E, ['can', '🥫'], ['cane', '🦯']],
];

export const phonicsPairs: PhonicsPair[] = pairs.map(([focus, tipHe, a, b], i) => ({
  id: `ph-${i + 1}-${a[0]}-${b[0]}`,
  focus,
  tipHe,
  a: { en: a[0], emoji: a[1] },
  b: { en: b[0], emoji: b[1] },
}));
