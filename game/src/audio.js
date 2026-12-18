// Tiny synthesized sound: no audio files, just WebAudio oscillators.
// A soft card snap, a coin-bright combo chime and a low drum for damage.
let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slide = 0) {
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  pick()  { tone(660, 0.07, 'triangle', 0.05); },
  play()  { tone(320, 0.12, 'triangle', 0.09, 0, -140); tone(880, 0.08, 'sine', 0.05, 0.03); },
  flip()  { tone(520, 0.09, 'sine', 0.06, 0, 260); },
  combo() { [784, 988, 1175].forEach((f, i) => tone(f, 0.16, 'sine', 0.07, i * 0.07)); },
  hit()   { tone(110, 0.28, 'sine', 0.16, 0, -50); tone(220, 0.18, 'square', 0.04); },
  heal()  { [523, 659, 784].forEach((f, i) => tone(f, 0.2, 'sine', 0.06, i * 0.09)); },
  win()   { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.34, 'triangle', 0.09, i * 0.13)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, i * 0.16)); },
};
