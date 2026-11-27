// Generates the app's sound effects as small 16-bit mono WAV files.
// Run: node scripts/gen-sfx.js  (output: assets/sfx/*.wav)
const fs = require('fs');
const path = require('path');

const RATE = 22050;
const out = path.join(__dirname, '..', 'assets', 'sfx');
fs.mkdirSync(out, { recursive: true });

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.max(-1, Math.min(1, s)) * 32767, i * 2));
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

/** notes: [freqStart, freqEnd, durationSec, wave, volume] played in sequence */
function synth(notes, { gap = 0 } = {}) {
  const s = [];
  for (const [f0, f1, dur, wave = 'sine', vol = 0.5] of notes) {
    const n = Math.floor(dur * RATE);
    let phase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const f = f0 + (f1 - f0) * t;
      phase += (2 * Math.PI * f) / RATE;
      let v;
      if (wave === 'square') v = Math.sign(Math.sin(phase)) * 0.5;
      else if (wave === 'tri') v = (2 / Math.PI) * Math.asin(Math.sin(phase));
      else if (wave === 'noise') v = Math.random() * 2 - 1;
      else v = Math.sin(phase);
      const attack = Math.min(1, i / (0.005 * RATE));
      const release = Math.pow(1 - t, 2);
      s.push(v * vol * attack * release);
    }
    for (let i = 0; i < gap * RATE; i++) s.push(0);
  }
  return s;
}

const sounds = {
  tap: synth([[900, 700, 0.05, 'tri', 0.4]]),
  pop: synth([[300, 1200, 0.07, 'sine', 0.6], [1200, 600, 0.05, 'noise', 0.15]]),
  correct: synth([[660, 660, 0.09, 'tri', 0.5], [880, 880, 0.09, 'tri', 0.5], [1320, 1320, 0.18, 'tri', 0.5]]),
  wrong: synth([[300, 220, 0.18, 'tri', 0.45], [220, 180, 0.2, 'tri', 0.4]]),
  coin: synth([[988, 988, 0.06, 'square', 0.25], [1319, 1319, 0.22, 'square', 0.25]]),
  flip: synth([[500, 900, 0.06, 'tri', 0.35]]),
  whoosh: synth([[200, 900, 0.18, 'noise', 0.12]]),
  win: synth(
    [
      [523, 523, 0.12, 'tri', 0.5], [659, 659, 0.12, 'tri', 0.5], [784, 784, 0.12, 'tri', 0.5],
      [1047, 1047, 0.15, 'tri', 0.5], [784, 784, 0.1, 'tri', 0.45], [1047, 1047, 0.4, 'tri', 0.55],
    ],
    { gap: 0.01 },
  ),
};

for (const [name, samples] of Object.entries(sounds)) {
  fs.writeFileSync(path.join(out, `${name}.wav`), wav(samples));
}
console.log('Generated:', Object.keys(sounds).join(', '));
