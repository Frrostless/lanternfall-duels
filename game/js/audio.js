// Tiny WebAudio synth: no audio files, every sound is generated.
// A soft pluck for cards, a wooden knock for attacks, a bell for the flare.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  draw: () => tone(660, 0.08, 'triangle', 0.05, 0, 880),
  play: () => { tone(392, 0.12, 'triangle', 0.1); tone(587, 0.14, 'triangle', 0.08, 0.05); },
  spell: () => tone(880, 0.25, 'sine', 0.1, 0, 1320),
  attack: () => tone(140, 0.12, 'square', 0.08, 0, 70),
  hurt: () => tone(220, 0.15, 'sawtooth', 0.06, 0, 110),
  lantern: (n) => tone(520 + n * 90, 0.18, 'sine', 0.09),
  flare: () => { tone(1046, 0.7, 'sine', 0.14); tone(1568, 0.7, 'sine', 0.08, 0.02); tone(784, 0.9, 'triangle', 0.1, 0.05); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, i * 0.16)),
  click: () => tone(740, 0.05, 'triangle', 0.05),
  error: () => tone(180, 0.12, 'square', 0.05),
};
