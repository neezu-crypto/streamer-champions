// 코드로 만든 임시 효과음. 나중에 음원으로 바꿀 때는 아래 SOUNDS의 함수만 교체하면 된다.
let ac = null; let bus = null; let noiseBuf = null; let on = true;

export function unlock() {
  if (!on) return;
  if (!ac) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ac = new Ctor();
    bus = ac.createDynamicsCompressor(); const vol = ac.createGain(); vol.gain.value = 0.5;
    bus.connect(vol); vol.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
export function setSound(v) { on = v; if (v) unlock(); else ac?.suspend(); }

function tone(type, f0, f1, len, vol, at = 0) {
  const t = ac.currentTime + at; const o = ac.createOscillator(); const g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + len);
}
function noise(kind, f0, f1, len, vol, at = 0) {
  const t = ac.currentTime + at; const n = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain();
  n.buffer = noiseBuf; f.type = kind; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(f); f.connect(g); g.connect(bus); n.start(t, Math.random() * 0.5); n.stop(t + len);
}

const SOUNDS = {
  hit(e) {
    const w = e.w; noise('lowpass', 2600 + w * 500, 200, 0.09 + w * 0.05, 0.7 + w * 0.12); tone('sine', 190 - w * 15, 45, 0.12 + w * 0.07, 0.8);
    if (w > 2) { tone('triangle', 90, 28, 0.5, 0.9); noise('lowpass', 900, 80, 0.45, 0.6); }
  },
  dash() { noise('bandpass', 500, 1900, 0.13, 0.28); },
  shot() { noise('bandpass', 1500, 500, 0.12, 0.3); tone('square', 520, 210, 0.1, 0.1); },
  guard() { tone('triangle', 700, 950, 0.09, 0.2); },
  counter() { tone('square', 1300, 1250, 0.3, 0.16); tone('sine', 1950, 1900, 0.45, 0.28); noise('highpass', 3500, 6000, 0.12, 0.4); },
  evade() { noise('bandpass', 2400, 700, 0.17, 0.26); },
  dodge() { tone('sine', 700, 1500, 0.16, 0.25); },
  clash() { tone('square', 1000, 500, 0.12, 0.16); noise('highpass', 2500, 4000, 0.1, 0.3); },
  fall() { noise('lowpass', 500, 90, 0.18, 0.5); },
  cutin() { noise('bandpass', 300, 4200, 0.35, 0.5); tone('sawtooth', 220, 880, 0.4, 0.2); tone('sawtooth', 330, 1320, 0.45, 0.16, 0.08); },
  chair() { noise('bandpass', 200, 1300, 0.7, 0.55); tone('sawtooth', 60, 190, 0.6, 0.25); },
  beat(e) { noise('highpass', 3200, 1800, 0.03, 0.6); noise('highpass', 2200, 1400, 0.03, 0.4, 0.06); tone('square', e.last ? 180 : 420, e.last ? 40 : 160, e.last ? 0.5 : 0.1, 0.35); noise('lowpass', e.last ? 2400 : 1500, 80, e.last ? 0.55 : 0.14, e.last ? 0.9 : 0.5); },
  spin() { for (let i = 0; i < 5; i++) { noise('bandpass', 500, 1700, 0.13, 0.5, i * 0.145); tone('square', 900 + i * 60, 500, 0.06, 0.12, i * 0.145); } },
  gust() { noise('bandpass', 400, 3200, 0.22, 1); noise('lowpass', 2600, 120, 0.6, 0.8, 0.05); tone('triangle', 160, 40, 0.5, 0.6); },
  crash(e) { SOUNDS.slam(e); },
  slam(e) { if (!e.v) { noise('lowpass', 1200, 90, 0.35, 0.7); return; } noise('lowpass', 3200, 70, 0.7, 1); tone('sine', 120, 26, 0.8, 1); },
  heal() { [660, 880, 1100].forEach((f, i) => tone('sine', f, f, 0.16, 0.2, i * 0.07)); },
  round() { tone('triangle', 440, 440, 0.18, 0.25, 0.7); },
  fight() { tone('square', 660, 660, 0.12, 0.16); tone('square', 990, 990, 0.3, 0.18, 0.12); },
  ko() { noise('lowpass', 5000, 60, 1.1, 1); tone('sine', 150, 22, 1.2, 1); },
  time() { [880, 880, 660].forEach((f, i) => tone('square', f, f, 0.16, 0.16, i * 0.2)); },
  award(e) { if (e.v >= 0) [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.24, 0.26, i * 0.11)); },
};

// 이번 프레임에 일어난 일만 소리 낸다
export function playEvents(s) {
  if (!on || !ac || ac.state !== 'running') return;
  for (let i = s.ev.length - 1; i >= 0 && s.ev[i].f === s.frame; i--) SOUNDS[s.ev[i].k]?.(s.ev[i]);
}
