/**
 * Broad themes per unit, used by Odd One Out: the odd picture always comes from a unit that shares
 * no theme with the group, so the answer is never ambiguous (e.g. "cookie" from Party vs. Food).
 * A unit gets several themes when its words (or pictures) overlap with other topics.
 */
export const UNIT_THEMES: Record<string, string[]> = {
  // Grade 3
  'g3-animals': ['creature'],
  'g3-colors': ['concept'],
  'g3-food': ['food'],
  'g3-numbers': ['concept'],
  'g3-toys': ['things', 'fun', 'doing'],
  'g3-home': ['home', 'things'],
  'g3-weather': ['nature', 'space'],
  'g3-feelings': ['feel', 'people'],
  'g3-farm': ['creature', 'food'],
  'g3-party': ['food', 'fun'],
  'g3-bugs': ['creature', 'nature'],
  'g3-actions': ['doing', 'food', 'feel'],
  // Grade 4
  'g4-school': ['things', 'home'],
  'g4-family': ['people', 'home'],
  'g4-body': ['people'],
  'g4-clothes': ['clothes'],
  'g4-sports': ['doing'],
  'g4-transport': ['places', 'space'],
  'g4-nature': ['nature', 'creature', 'places'],
  'g4-town': ['places'],
  'g4-fruitveg': ['food'],
  'g4-kitchen': ['food', 'home'],
  'g4-fairy': ['fun', 'creature'],
  'g4-opposites': ['concept', 'creature', 'feel', 'people'],
  // Grade 5
  'g5-routine': ['doing', 'food', 'home'],
  'g5-jobs': ['people'],
  'g5-hobbies': ['doing', 'music'],
  'g5-seasons': ['nature', 'clothes', 'food'],
  'g5-ocean': ['creature', 'nature'],
  'g5-music': ['music', 'doing', 'things'],
  'g5-wild': ['creature'],
  'g5-holidays': ['food', 'fun'],
  'g5-pirates': ['fun', 'places', 'nature'],
  'g5-restaurant': ['food'],
  // Grade 6
  'g6-travel': ['places', 'things'],
  'g6-space': ['space', 'things'],
  'g6-tech': ['things'],
  'g6-health': ['people', 'food', 'things'],
  'g6-camping': ['nature', 'creature', 'space', 'places'],
  'g6-shopping': ['things'],
  'g6-science': ['things'],
  'g6-planet': ['nature', 'things'],
  'g6-detective': ['fun', 'people'],
  'g6-character': ['feel', 'creature', 'people'],
};

export const unitThemes = (unitId: string) => UNIT_THEMES[unitId] ?? [unitId];
export const sharesTheme = (a: string, b: string) => unitThemes(a).some((t) => unitThemes(b).includes(t));
