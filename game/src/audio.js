// Mirrorfall — all sound is synthesized with WebAudio; no audio files.
let ctx = null;
let muted = false;
let gestured = false;
addEventListener('pointerdown', () => { gestured = true; }, { once: true });
addEventListener('keydown', () => { gestured = true; }, { once: true });

function ac() {
  if (!gestured) return null; // never create AudioContext before a user gesture
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slide = 0) {
  if (muted) return;
  try {
    const a = ac();
    if (!a) return;
    const t = a.currentTime + when;
    const osc = a.createOscillator(), g = a.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(a.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* audio is decoration */ }
}

export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  found: (combo = 1) => { tone(740 + combo * 60, 0.16, 'sine', 0.18); tone(1180 + combo * 60, 0.22, 'sine', 0.14, 0.07); },
  golden: () => [880, 1108, 1318, 1760].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.09)),
  wrong: () => tone(190, 0.22, 'sawtooth', 0.07, 0, -70),
  hint: () => tone(990, 0.35, 'sine', 0.1, 0, 420),
  freeze: () => tone(1400, 0.5, 'sine', 0.09, 0, -900),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.17, i * 0.12)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.14, i * 0.16)),
  boss: () => { tone(98, 0.9, 'sawtooth', 0.12); tone(147, 0.9, 'sawtooth', 0.09, 0.05); tone(196, 0.7, 'triangle', 0.12, 0.3); },
  draft: () => { tone(587, 0.18, 'triangle', 0.13); tone(880, 0.26, 'triangle', 0.13, 0.1); },
};
