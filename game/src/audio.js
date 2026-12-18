// Ember & Tide — synthesized sound, no audio files. A tiny WebAudio
// synth: plucks for cards, a thud for strikes, a chime arpeggio for
// resonance, and a slow lantern hum under the title screen.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, { type = "sine", dur = 0.18, gain = 0.12, delay = 0, slide = 0 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  if (ac.state === "suspended") ac.resume();
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.15, gain = 0.1, delay = 0, low = 400 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = low;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

const ELEMENT_NOTES = { ember: 392, tide: 330, bloom: 440, star: 587 };

export const sfx = {
  draw() { noise({ dur: 0.09, gain: 0.05, low: 2400 }); },
  play(element) {
    const base = ELEMENT_NOTES[element] || 392;
    tone(base, { type: "triangle", dur: 0.22, gain: 0.14 });
    tone(base * 1.5, { type: "triangle", dur: 0.26, gain: 0.1, delay: 0.06 });
    noise({ dur: 0.08, gain: 0.04, low: 1800 });
  },
  spell(element) {
    const base = ELEMENT_NOTES[element] || 392;
    tone(base * 2, { type: "sine", dur: 0.4, gain: 0.12, slide: -base });
    noise({ dur: 0.3, gain: 0.07, low: 900 });
  },
  strike() {
    noise({ dur: 0.16, gain: 0.16, low: 500 });
    tone(110, { type: "sine", dur: 0.2, gain: 0.16, slide: -50 });
  },
  hurt() { tone(196, { type: "sawtooth", dur: 0.18, gain: 0.06, slide: -70 }); },
  shield() { tone(659, { type: "sine", dur: 0.3, gain: 0.1 }); tone(988, { type: "sine", dur: 0.34, gain: 0.07, delay: 0.05 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: "sine", dur: 0.3, gain: 0.09, delay: i * 0.07 })); },
  resonance() { [523, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", dur: 0.34, gain: 0.11, delay: i * 0.06 })); },
  harmony() { [440, 554, 659, 880].forEach((f, i) => tone(f, { type: "triangle", dur: 0.36, gain: 0.1, delay: i * 0.06 })); },
  death() { tone(330, { type: "triangle", dur: 0.4, gain: 0.1, slide: -220 }); noise({ dur: 0.25, gain: 0.06, low: 700 }); },
  turn() { tone(587, { type: "sine", dur: 0.16, gain: 0.07 }); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, { type: "triangle", dur: 0.5, gain: 0.12, delay: i * 0.11 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: "triangle", dur: 0.55, gain: 0.11, delay: i * 0.16 })); },
  denied() { tone(160, { type: "square", dur: 0.12, gain: 0.05 }); },
};
