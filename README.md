# Wordy Island 🏝️🦜

A playful English-learning game for Hebrew-speaking kids in grades 3–6.
Pip the parrot guides the child across islands (one per grade). Each stop is a themed unit, and each lesson is a short run of mini-games.

## Run it on an Android phone (Expo Go)

1. Install **Expo Go** from Google Play on the phone.
2. On the computer: `npm start`
3. Scan the QR code with Expo Go. The phone and computer must be on the same Wi-Fi (or use `npx expo start --tunnel`).

Make sure the phone's **media volume** is up. The app uses the phone's English text-to-speech voice. If it sounds wrong, go to Android Settings → *Text-to-speech* and install or select an English (US) voice.

## Installable APK (needed for the microphone / Say It!)

Expo Go can't use speech recognition, so in Expo Go **Say It!** falls back to "listen and repeat".
For the real microphone game, build an APK in Expo's cloud (free account):

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

When it finishes you get a link: open it on the phone and install the APK. The first time, the build asks to create the project on expo.dev; answer yes.

## Checks

```bash
npx tsc --noEmit   # typecheck
npm run lint       # eslint
npm test           # engine + content tests
npx expo-doctor    # dependency health
```

## Project layout

| Path | What |
|---|---|
| `src/app/` | Screens (expo-router): profile picker, onboarding, map, unit intro, lesson (and review chest), album, shop, parent area |
| `src/games/` | Mini-games: BalloonPop, MemoryMatch, SpellIt, SentenceBuilder, SpeedRound, SayIt, SoundDetective, StoryTime, OddOneOut, MissingLetter |
| `src/content/` | Curriculum (`grade3–6.ts`, units with optional `story()`), `themes.ts` (topic groups for Odd One Out), `phonics.ts` minimal pairs, `shop.ts` items |
| `src/engine/` | Pure logic: lesson builder, spaced repetition (Leitner), rewards and streaks, unlocks |
| `src/store/` | Zustand store persisted to AsyncStorage (profiles and progress) |
| `src/audio/` | Text-to-speech and sound effects (`scripts/gen-sfx.js` generates the WAVs) |
| `src/components/` | Pip mascot, buttons, bubbles, confetti, sky background |

## Adding content

Add a `unit({...})` entry, optionally with a `story(...)`, to `src/content/gradeN.ts`, and give it themes in `src/content/themes.ts` (the tests fail until you do). Keep existing word spellings stable, because word ids (and so kids' progress) are derived from them.
Hebrew that changes with gender uses `{boy form|girl form}`, e.g. `'אני {אוהב|אוהבת} פיצה'`.
`npm test` checks each unit: unique ids, Hebrew translations, distinct pictures, enough words for every game, and valid stories.

## Roadmap

- **Done in Phase 2:** grade 3–6 content (28 units, 300+ words, 14 stories, 25 phonics pairs), Speed Round, Say It!, Sound Detective, Story Time, random game mix, review chest, sticker album, shop and mystery egg, parent area with PIN.
- **Done in Phase 2.5:** daily quests and a surprise chest (coins, stickers, rare jackpot), lucky double-coin lessons, boy/girl Hebrew forms (`{boy|girl}` markers in content), and 8 more units (36 total, about 400 words).
- **Done in Phase 3a:** 🎲 surprise lesson (random words from every unit played, random games), Odd One Out and Missing Letter games, and 8 more units (44 total, about 500 words, 20 stories).
- **Next:** more units per grade, AI-generated practice, studio voices.
- **Phase 3:** studio voices, an optional AI tutor, and iOS.
