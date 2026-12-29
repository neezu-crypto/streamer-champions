// 공통 뼈대와 부위별 그림. 상태만 보고 자세를 계산하므로 되감아도 같은 모습이 나온다.
// 좌표: 발밑이 원점, 오른쪽을 보는 기준, 위쪽이 음수. 각도 0은 아래, 양수는 앞쪽이다.
import { COMMON, FIGHTERS } from './fighters.js';
import { stage } from './sim.js';

export const INK = '#1b1524';

// 캐릭터 겉모습. 머리·의상·색·소품을 여기서 갈아 끼운다.
// headImage에 이미지를 넣으면 그린 머리 대신 그 그림을 쓴다(나중의 스트리머 제작 기능용 자리).
export const LOOKS = {
  hanpan: {
    build: { torso: 50, hip: 21, chest: 25, thigh: 30, shin: 30, limb: 17, leg: 20, head: 1 },
    skin: ['#ffe3cb', '#eebf9d'], hair: ['#343a5e', '#20233f'], headImage: null,
    palettes: [
      { main: '#2f74ff', top: ['#3b7dff', '#2257d6'], leg: ['#59607c', '#40465f'], foot: '#f4f1ea', trim: '#c9f24b' },
      { main: '#e8384f', top: ['#f04a5e', '#b92640'], leg: ['#59607c', '#40465f'], foot: '#f4f1ea', trim: '#ffe14d' },
    ],
  },
  dugeureut: {
    build: { torso: 46, hip: 30, chest: 31, thigh: 26, shin: 27, limb: 19, leg: 23, head: 1.06 },
    skin: ['#ffe0c2', '#f0b88f'], hair: ['#8a4a2c', '#65321d'], headImage: null,
    palettes: [
      { main: '#ff7a2e', top: ['#fff3dc', '#e6cfa6'], leg: ['#7a4b33', '#5c3626'], foot: '#c9402f', trim: '#ff7a2e', dark: '#d9561a' },
      { main: '#22b07a', top: ['#fff3dc', '#e6cfa6'], leg: ['#4a5568', '#353e4e'], foot: '#c9402f', trim: '#22b07a', dark: '#148257' },
    ],
  },
};

LOOKS.jungsu = {
  build: { torso: 51, hip: 20, chest: 24, thigh: 31, shin: 31, limb: 16, leg: 19, head: 1 },
  skin: ['#ffe2cf', '#f0b99c'], hair: ['#ff8fb4', '#dc5f8e'], headImage: null,
  palettes: [
    { main: '#8f5cf0', top: ['#7a52e0', '#5535ae'], deep: '#402585', leg: ['#f3f0ff', '#c9c2e6'], foot: '#ffc933', trim: '#ffc933' },
    { main: '#ff7a2e', top: ['#fff6ea', '#e2cfb6'], deep: '#c9b08f', leg: ['#4a4560', '#322e45'], foot: '#ff7a2e', trim: '#ff7a2e' },
  ],
};

// 병아리 모자를 쓰고 뿅망치와 공략집을 든 인물
LOOKS.chobo = {
  build: { torso: 47, hip: 22, chest: 25, thigh: 27, shin: 27, limb: 18, leg: 21, head: 1.05 },
  skin: ['#ffe6d2', '#f3bd9f'], hair: ['#a8683d', '#7c4526'], headImage: null,
  palettes: [
    { main: '#1597d4', top: ['#ffd84d', '#e6a723'], deep: '#c48716', leg: ['#4f8fd6', '#3369ac'], foot: '#ff8a2b', trim: '#ff8a2b' },
    { main: '#f0609a', top: ['#ffc4da', '#e68db0'], deep: '#c96f94', leg: ['#8a6fc9', '#654c9f'], foot: '#f0609a', trim: '#ff8a2b' },
  ],
};

// 은빛 상투에 고수 잎을 꽂고 부채를 든 인물
LOOKS.gosu = {
  build: { torso: 52, hip: 21, chest: 25, thigh: 31, shin: 31, limb: 18, leg: 21, head: 1 },
  skin: ['#ffdfc4', '#e9b18d'], hair: ['#f1f3fb', '#b7bdd6'], headImage: null,
  palettes: [
    { main: '#e23b55', top: ['#3a3650', '#25223a'], deep: '#1c1a2d', leg: ['#6b6580', '#4b465e'], foot: '#2a2638', trim: '#f2b632' },
    { main: '#2f8cff', top: ['#f6f3ea', '#d3ccbb'], deep: '#b9b19d', leg: ['#4d5a78', '#36415a'], foot: '#2a3550', trim: '#2f8cff' },
  ],
};

// 뻗친 머리에 안경과 수면 안대를 쓰고 렌치를 든, 며칠째 밤샌 인물
LOOKS.dev = {
  build: { torso: 51, hip: 22, chest: 26, thigh: 30, shin: 30, limb: 18, leg: 21, head: 1.02 },
  skin: ['#fbe0cc', '#e3b49a'], hair: ['#3d4a57', '#252f3a'], headImage: null,
  palettes: [
    { main: '#12b886', top: ['#22c997', '#128a69'], deep: '#0c6a50', leg: ['#4a4f63', '#33374a'], foot: '#f4f1ea', trim: '#c7ff5e' },
    { main: '#ff8a1f', top: ['#ff9d42', '#cf6c17'], deep: '#a4530f', leg: ['#4a4f63', '#33374a'], foot: '#f4f1ea', trim: '#ffe14d' },
  ],
};

// 긴 붉은 머리에 금빛 왕관과 망토를 두르고 체스 말을 다루는 지어낸 인물(레전드 봇. 코드 id는 옛 기록과 이어지도록 faker로 둔다)
LOOKS.faker = {
  build: { torso: 53, hip: 21, chest: 26, thigh: 31, shin: 31, limb: 18, leg: 20, head: 1 },
  skin: ['#ffe4cf', '#ecb999'], hair: ['#c22a4c', '#821733'], headImage: null,
  palettes: [
    { main: '#ffc23a', top: ['#2c3a7a', '#1b2453'], deep: '#141b40', leg: ['#ecebf7', '#b9b8d4'], foot: '#1f2750', trim: '#ffc23a', cape: ['#5b2bb5', '#3a1880'] },
    { main: '#ffc23a', top: ['#f7f3e8', '#d2c9b4'], deep: '#b5ab93', leg: ['#4a4560', '#322e45'], foot: '#8d1f36', trim: '#ffc23a', cape: ['#157f86', '#0b545c'] },
  ],
};

export const paletteOf = (ch, alt) => LOOKS[ch].palettes[alt ? 1 : 0];

const BASE = { hx: 0, hy: 0, tor: 0.1, hd: 0, fa1: 0.75, fa2: 2.05, ba1: 0.2, ba2: 1.75, fl1: 0.42, fl2: -0.05, bl1: -0.3, bl2: -0.62, rot: 0, pr: 0.5, sx: 1, sy: 1 };
const P = (o) => ({ ...BASE, ...o });
const mix = (a, b, k) => { const o = {}; for (const n in BASE) o[n] = a[n] + (b[n] - a[n]) * k; return o; };
const ease = (k) => 1 - (1 - k) ** 3;
export const clamp01 = (k) => Math.max(0, Math.min(1, k));

function keys(t, list) {
  if (t <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) {
    if (t <= list[i][0]) return mix(list[i - 1][1], list[i][1], ease((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0])));
  }
  return list[list.length - 1][1];
}

const HURT = P({ tor: -0.55, hd: -0.45, fa1: 1.3, fa2: 1.9, ba1: -1.1, ba2: -0.3, fl1: 0.7, fl2: 0.35, bl1: -0.1, bl2: -0.5, hx: -8 });
const LYING = P({ rot: -1.5, tor: 0, hd: -0.1, fa1: 2.4, fa2: 2.8, ba1: -0.6, ba2: -0.3, fl1: 0.35, fl2: 0.1, bl1: -0.15, bl2: -0.4 });
const CHEER = P({ tor: -0.08, hd: -0.12, fa1: 2.75, fa2: 3.05, ba1: -2.7, ba2: -3.0, fl1: 0.25, fl2: 0.1, bl1: -0.25, bl2: -0.2, pr: 0 });

function poseOf(f, st, t, frame) {
  const heavy = f.ch === 'dugeureut';
  const breath = Math.sin(frame * 0.11 + (heavy ? 1 : 0));
  switch (st) {
    case 'idle': return P({ hy: 3 + breath * 2.5, tor: 0.12 + breath * 0.025, fa1: 0.75 + breath * 0.06, fa2: 2.05 + breath * 0.08, ba2: 1.75 - breath * 0.08, hd: breath * 0.02 });
    case 'walk': {
      const w = Math.sin(t * 0.34);
      return P({ hy: Math.abs(w) * 3, tor: 0.22, fl1: 0.12 + w * 0.6, fl2: -0.28 + w * 0.42, bl1: 0.02 - w * 0.6, bl2: -0.38 - w * 0.42, fa1: 0.6 - w * 0.3, ba1: 0.2 + w * 0.35 });
    }
    case 'dash': {
      const m = COMMON.dash.steps[Math.max(0, f.step - 1)];
      const e = m.s + m.a + m.r;
      if (f.step === 1) {
        const wind = P({ tor: -0.25, fa1: -1.2, fa2: 0.2, ba1: 0.9, ba2: 1.9, fl1: 0.6, fl2: -0.3, bl1: -0.1, bl2: -0.7, hx: -8, hy: 6, pr: 0.9 });
        const hit = P({ tor: 0.62, hd: -0.3, fa1: 1.62, fa2: 1.6, ba1: -1.3, ba2: -0.9, fl1: 1.05, fl2: 0.15, bl1: -0.95, bl2: -1.15, hx: 10, hy: 4, pr: 0.05 });
        return keys(t, [[0, P({})], [6, wind], [m.s + 2, hit], [m.s + m.a + 3, hit], [e, P({})]]);
      }
      if (f.step === 2) {
        const wind = P({ tor: 0.35, fa1: -0.9, fa2: -1.4, ba1: 0.7, ba2: 1.6, hy: 8, pr: -0.4 });
        const hit = P({ tor: -0.12, hd: -0.2, fa1: 2.35, fa2: 2.75, ba1: -0.9, ba2: -0.4, fl1: 0.8, fl2: 0.15, bl1: -0.6, bl2: -0.75, hx: 14, pr: 0.2 });
        return keys(t, [[0, wind], [m.s - 1, wind], [m.s + 2, hit], [m.s + 9, hit], [e, P({})]]);
      }
      const wind = P({ tor: -0.42, hd: -0.2, fa1: 3.3, fa2: 3.9, ba1: 3.0, ba2: 3.6, fl1: 0.75, fl2: -0.2, bl1: -0.3, bl2: -0.7, hx: -8, pr: 0.35 });
      const hit = P({ tor: 0.85, hd: -0.5, fa1: 1.15, fa2: 0.95, ba1: 1.0, ba2: 0.9, fl1: 1.15, fl2: 0.05, bl1: -0.85, bl2: -1.1, hx: 18, hy: 10, pr: 0.35 });
      return keys(t, [[0, P({ fa1: 2.35, fa2: 2.75 })], [m.s - 2, wind], [m.s + 2, hit], [m.s + 16, hit], [e, P({})]]);
    }
    case 'shot': {
      const wind = P({ tor: -0.38, hd: 0.15, fa1: 3.5, fa2: 4.1, ba1: 1.3, ba2: 1.6, fl1: 0.75, fl2: 0.2, bl1: -0.05, bl2: -0.5, hx: -6 });
      const rel = P({ tor: 0.42, hd: -0.2, fa1: 1.5, fa2: 1.35, ba1: -0.9, ba2: -0.4, fl1: 0.75, fl2: 0, bl1: -0.65, bl2: -0.95, hx: 8 });
      return keys(t, [[0, P({})], [10, wind], [16, rel], [22, rel], [35, P({})]]);
    }
    case 'counter': {
      const g = P({ tor: 0.02, hd: 0.08, fa1: 1.15, fa2: 1.9, ba1: 0.95, ba2: 2.1, fl1: 0.75, fl2: -0.25, bl1: -0.35, bl2: -0.85, hy: 9, pr: 0 });
      const gap = P({ tor: 0.5, hd: 0.3, fa1: 0.4, fa2: 0.7, ba1: 0.1, ba2: 0.3, hy: 10 });
      return keys(t, [[0, P({})], [3, g], [21, g], [27, gap], [42, gap], [48, P({})]]);
    }
    case 'riposte': {
      const g = P({ tor: -0.2, fa1: 1.0, fa2: 2.2, ba1: 0.8, ba2: 2.1, hy: 8 });
      const go = P({ tor: 0.55, hd: -0.3, fa1: 1.6, fa2: 1.6, ba1: 1.4, ba2: 1.5, fl1: 1.1, fl2: 0.1, bl1: -0.8, bl2: -1.1, hx: 22, hy: 6 });
      return keys(t, [[0, g], [4, g], [8, go], [17, go], [26, P({})]]);
    }
    case 'evade': {
      const fwd = 1;
      if (heavy) return P({ rot: fwd * clamp01(t / 19) * Math.PI * 2, tor: 0.5, hd: 0.45, fa1: 0.9, fa2: 1.7, ba1: 0.8, ba2: 1.6, fl1: 1.5, fl2: -0.7, bl1: 1.3, bl2: -0.8, hy: 0 });
      return keys(t, [[0, P({})], [3, P({ tor: fwd > 0 ? 0.95 : -0.6, hd: -0.3, fa1: -0.9, fa2: -0.6, ba1: -1.2, ba2: -0.9, fl1: 1.1, fl2: -0.4, bl1: -0.7, bl2: -1.5, hy: 8 })], [15, P({ tor: fwd > 0 ? 0.85 : -0.5, fa1: -0.9, fa2: -0.6, ba1: -1.2, ba2: -0.9, fl1: 1.1, fl2: -0.4, bl1: -0.7, bl2: -1.5, hy: 8 })], [24, P({})]]);
    }
    case 'ult': {
      if (FIGHTERS[f.ch].ult.kind === 'chair') {
        const sit = P({ tor: -0.12, hd: -0.05, fa1: 1.55, fa2: 1.6, ba1: 0.5, ba2: 1.4, fl1: 1.45, fl2: 0.9, bl1: 1.3, bl2: 0.45, hy: 0 });
        if (f.up === 0) { const j = Math.sin(t * 1.9) * 0.05; return { ...sit, tor: 0.25 + j, fa1: 0.7, fa2: 1.7, fl1: 1.3, fl2: -0.6 + j * 4, bl1: 1.2, bl2: -0.9 - j * 4 }; }
        if (f.up === 1) return { ...sit, hd: Math.sin(t * 1.3) * 0.05 };
        return keys(t, [[0, sit], [8, P({ tor: 0.4, hd: 0.4, fa1: 0.3, fa2: 0.5, ba1: 0, ba2: 0.2, hy: 6 })], [34, P({ tor: 0.35, hd: 0.3, fa1: 0.3, fa2: 0.5, hy: 6 })], [46, P({})]]);
      }
      if (FIGHTERS[f.ch].ult.kind === 'spin') { // 두 팔을 벌리고 빙글빙글 돈다
        const wide = P({ tor: 0.05, hd: -0.1, fa1: 1.75, fa2: 1.7, ba1: -1.6, ba2: -1.7, fl1: 0.45, fl2: -0.1, bl1: -0.4, bl2: -0.7, pr: 0, hy: 2 });
        if (f.up === 0) return keys(t, [[0, P({})], [8, P({ tor: -0.35, fa1: -1.1, fa2: -0.8, ba1: 1.0, ba2: 1.6, hy: 8 })], [18, P({ tor: -0.4, fa1: -1.3, fa2: -1.0, ba1: 1.0, ba2: 1.6, hy: 9 })], [22, wide]]);
        if (f.up === 1) { const k = Math.cos(t * 0.75); return { ...wide, sx: Math.sign(k || 1) * Math.max(0.4, Math.abs(k)), hy: 2 - Math.abs(Math.sin(t * 0.75)) * 6 }; }
        const w = Math.sin(t * 0.35) * 0.22;
        return keys(t, [[0, wide], [6, P({ tor: w, hd: -w, fa1: 0.4, fa2: 0.6, ba1: -0.4, ba2: -0.2, hy: 6 })], [28, P({ tor: w, hd: -w, fa1: 0.4, fa2: 0.6, ba1: -0.4, ba2: -0.2, hy: 6 })], [36, P({})]]);
      }
      if (FIGHTERS[f.ch].ult.kind === 'march') { // 마우스를 들었다가 딸깍마다 내리친다
        const u = FIGHTERS[f.ch].ult;
        const hi = P({ tor: -0.18, hd: -0.2, fa1: 2.7, fa2: 3.1, ba1: -2.6, ba2: -3.0, pr: 0, hy: -3 });
        const lo = P({ tor: 0.42, hd: -0.2, fa1: 1.35, fa2: 1.1, ba1: -1.2, ba2: -0.8, fl1: 0.8, bl1: -0.6, bl2: -0.9, hx: 8, hy: 7, pr: 0.2 });
        if (f.up === 0) return keys(t, [[0, P({})], [8, hi], [u.s - 3, hi], [u.s, lo]]);
        if (f.up === 1) { const b = t % u.gap; return Math.floor(t / u.gap) >= u.count - 1 ? lo : keys(b, [[0, lo], [3, lo], [6, mix(lo, hi, 0.8)], [u.gap, lo]]); }
        return keys(t, [[0, lo], [14, lo], [28, P({})]]);
      }
      const up = P({ tor: -0.25, hd: -0.3, fa1: 2.95, fa2: 3.2, ba1: 2.7, ba2: 3.0, pr: 0, hy: -2 });
      const down = P({ tor: 0.7, hd: -0.35, fa1: 1.2, fa2: 1.1, ba1: 1.0, ba2: 1.0, fl1: 1.0, fl2: 0, bl1: -0.7, bl2: -1, hx: 10, hy: 8, pr: 0.2 });
      if (f.up === 0) return keys(t, [[0, P({})], [6, up], [22, { ...up, hy: -4 }], [30, down]]);
      return keys(t, [[0, down], [16, down], [32, P({})]]);
    }
    case 'hurt': { const k = clamp01(t / Math.max(1, f.stun)); return mix(HURT, P({ hy: 4 }), k * k); }
    case 'grab': return P({ rot: -0.55, tor: -0.3, hd: -0.3, fa1: 2.3 + Math.sin(t) * 0.4, fa2: 2.7, ba1: -2.0 + Math.cos(t) * 0.4, ba2: -2.5, fl1: 1.2 + Math.sin(t * 0.9) * 0.3, fl2: 1.0, bl1: 0.6, bl2: 0.4 });
    case 'launch': { const k = clamp01(t / 22); return { ...mix(HURT, LYING, clamp01(t / 14)), rot: -1.5 * ease(k) }; }
    case 'down': return { ...LYING, hy: 0 };
    case 'getup': return keys(t, [[0, LYING], [9, P({ rot: -0.3, tor: 0.7, hd: 0.2, fl1: 1.5, fl2: -0.5, bl1: 0.9, bl2: -1.2, fa1: 0.2, fa2: 0.4, hy: 4 })], [16, P({})]]);
    case 'win': { const j = Math.abs(Math.sin(t * 0.12)); return mix(P({}), { ...CHEER, hy: -j * 12, fa2: 3.05 + Math.sin(t * 0.24) * 0.25 }, clamp01(t / 10)); }
    case 'lose': return mix(P({}), P({ tor: 0.55, hd: 0.45, fa1: 0.15, fa2: 0.1, ba1: -0.05, ba2: 0.05, fl1: 0.55, fl2: -0.35, bl1: -0.1, bl2: -0.7, hy: 6 }), clamp01(t / 14));
    default: return P({});
  }
}

export function pose(f, t, frame) {
  const now = poseOf(f, f.st, t, frame);
  if (t < 4 && f.pst !== f.st && f.st !== 'launch') return mix(poseOf(f, f.pst, f.pt, frame), now, clamp01((t + 1) / 5));
  return now;
}

export function faceOf(f) {
  if (f.hp <= 0) return 'ko';
  switch (f.st) {
    case 'hurt': case 'launch': case 'grab': return 'hurt';
    case 'down': return 'dizzy';
    case 'win': return 'smile';
    case 'lose': return 'sad';
    case 'dash': case 'riposte': return stage(f) === 'recover' && !f.hit ? 'oops' : 'shout';
    case 'counter': return stage(f) === 'recover' ? 'oops' : 'focus';
    case 'ult': if (f.ch === 'chobo' && f.up) return f.up === 2 ? 'dizzy' : 'hurt'; return f.up === 2 && !f.step && f.ch === 'hanpan' ? 'dizzy' : 'shout';
    case 'shot': return 'focus';
    default: return 'normal';
  }
}

// 굵은 외곽선과 2단 명암을 한 곳에서 다룬다. flat이 있으면 한 색 실루엣으로 그린다.
export class Pen {
  constructor(ctx, flat = null, grow = 0) { this.c = ctx; this.flat = flat; this.grow = grow; }

  shape(path, fill, ink = 4.5, shade = null) {
    const c = this.c;
    c.beginPath(); path(c);
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.lineWidth = ink * 2 + this.grow * 2;
    c.strokeStyle = this.flat || INK;
    if (c.lineWidth > 0) c.stroke();
    c.fillStyle = this.flat || fill;
    c.fill();
    if (shade && !this.flat) {
      c.save(); c.clip(); c.beginPath(); shade.path(c); c.fillStyle = shade.color; c.fill(); c.restore();
    }
  }

  limb(pts, w, [light, dark], ink = 4.5) {
    const c = this.c;
    const run = (dx, dy) => { c.beginPath(); c.moveTo(pts[0][0] + dx, pts[0][1] + dy); for (const p of pts.slice(1)) c.lineTo(p[0] + dx, p[1] + dy); c.stroke(); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = this.flat || INK; c.lineWidth = w + ink * 2 + this.grow * 2; run(0, 0);
    if (this.flat) return;
    c.strokeStyle = dark; c.lineWidth = w; run(0, 0);
    c.strokeStyle = light; c.lineWidth = w * 0.62; run(-w * 0.12, -w * 0.14);
  }

  detail(fn) { if (!this.flat) { this.c.save(); fn(this.c); this.c.restore(); } }
}

const end = (x, y, a, len) => [x + Math.sin(a) * len, y + Math.cos(a) * len];

// ---- 소품 ----
export function drawKeyboard(pen, trim) {
  pen.shape((c) => c.roundRect(-14, -48, 28, 96, 6), '#4b5273', 4, { path: (c) => c.rect(-14, 14, 28, 40), color: '#373c58' });
  pen.detail((c) => {
    for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) { c.fillStyle = (r + k) % 3 ? '#e9edf7' : trim; c.fillRect(-9 + k * 10, -42 + r * 11, 8, 8); }
  });
}

export function drawMouse(pen, trim) {
  pen.shape((c) => c.ellipse(4, 0, 17, 12, 0, 0, 7), '#f4f6ff', 4);
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(6, -11); c.lineTo(6, 2); c.stroke(); c.fillStyle = trim; c.fillRect(12, -3, 6, 6); });
}

export function drawSpoon(pen, k = 1) {
  pen.limb([[0, 16 * k], [0, -46 * k]], 7 * k, ['#f2f5fa', '#aeb8c8'], 3.6);
  pen.shape((c) => c.ellipse(0, -66 * k, 19 * k, 26 * k, 0, 0, 7), '#dfe6f0', 4, { path: (c) => c.ellipse(3 * k, -62 * k, 12 * k, 18 * k, 0, 0, 7), color: '#b3bfd0' });
  pen.detail((c) => { c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, -66 * k, 14 * k, 3.4, 4.5); c.stroke(); });
}

export function drawMonitor(pen, col) {
  pen.limb([[0, 30], [0, 50]], 9, ['#7d859e', '#565d75'], 3.6);
  pen.shape((c) => c.roundRect(-17, -46, 34, 82, 6), '#2b2d3d', 4.5);
  pen.detail((c) => { c.fillStyle = '#9fe6ff'; c.fillRect(-10, -39, 20, 66); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-10, -12); c.lineTo(10, -36); c.lineTo(10, -22); c.lineTo(-10, 2); c.closePath(); c.fill(); c.fillStyle = col; c.fillRect(-10, 21, 20, 6); });
}

// 뿅망치. 원점은 손잡이
export function drawHammer(pen, k = 1) {
  pen.limb([[0, 14 * k], [0, -40 * k]], 8 * k, ['#ffe07a', '#d99a1e'], 4);
  pen.shape((c) => c.roundRect(-30 * k, -66 * k, 60 * k, 32 * k, 7 * k), '#ff5a5a', 4.5, { path: (c) => c.rect(-32 * k, -46 * k, 64 * k, 14 * k), color: '#c93443' });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); for (const x of [-15, -8, 8, 15]) { c.moveTo(x * k, -65 * k); c.lineTo(x * k, -35 * k); } c.stroke(); c.fillStyle = '#ffd84d'; c.fillRect(-7 * k, -64 * k, 14 * k, 28 * k); });
}

// 금이 간 달걀. 원점은 가운데
export function drawEgg(pen) {
  pen.shape((c) => { c.moveTo(0, -25); c.bezierCurveTo(18, -22, 22, 21, 0, 21); c.bezierCurveTo(-22, 21, -18, -22, 0, -25); }, '#fffaf0', 4.2, { path: (c) => c.ellipse(10, 14, 20, 12, -0.4, 0, 7), color: '#ecd6b4' });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-15, -1); c.lineTo(-8, -7); c.lineTo(-2, 1); c.lineTo(5, -6); c.lineTo(9, 1); c.stroke(); });
}

// 공략집
export function drawBook(pen, col) {
  pen.shape((c) => c.roundRect(-20, -44, 40, 86, 5), col, 4.5, { path: (c) => c.rect(-22, -46, 10, 90), color: 'rgba(20,10,40,.3)' });
  pen.detail((c) => { c.fillStyle = '#fff'; c.fillRect(-8, -34, 22, 26); c.fillStyle = '#ff5a5a'; c.beginPath(); c.arc(3, -17, 3, 0, 7); c.fill(); c.fillRect(0.5, -31, 5, 10); c.fillStyle = '#fff'; for (const y of [4, 13, 22]) c.fillRect(-7, y, 20, 4); });
}

// 렌치. 원점은 손잡이
export function drawWrench(pen, k = 1) {
  pen.limb([[0, 16 * k], [0, -42 * k]], 10 * k, ['#dfe6f2', '#97a3ba'], 4);
  pen.shape((c) => { c.moveTo(-9 * k, -36 * k); c.lineTo(-24 * k, -50 * k); c.lineTo(-22 * k, -74 * k); c.lineTo(-9 * k, -80 * k); c.lineTo(-9 * k, -60 * k); c.lineTo(9 * k, -60 * k); c.lineTo(9 * k, -80 * k); c.lineTo(22 * k, -74 * k); c.lineTo(24 * k, -50 * k); c.lineTo(9 * k, -36 * k); c.closePath(); }, '#dfe6f2', 4.5, { path: (c) => c.rect(5 * k, -84 * k, 24 * k, 52 * k), color: '#97a3ba' });
}

// 벌레(버그). 원점은 가운데
export function drawBug(pen, k = 1) {
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); for (const s of [-1, 1]) { for (const y of [-7, 4, 14]) { c.moveTo(s * 10 * k, y * k); c.lineTo(s * 28 * k, (y + (y - 4) * 0.5) * k); } c.moveTo(s * 5 * k, -20 * k); c.lineTo(s * 13 * k, -33 * k); } c.stroke(); });
  pen.shape((c) => c.ellipse(0, -16 * k, 11 * k, 9 * k, 0, 0, 7), '#3b2f52', 4);
  pen.shape((c) => c.ellipse(0, 5 * k, 19 * k, 20 * k, 0, 0, 7), '#ff5a5a', 4.5, { path: (c) => c.ellipse(12 * k, 12 * k, 14 * k, 20 * k, 0, 0, 7), color: '#c93443' });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13 * k); c.lineTo(0, 24 * k); c.stroke(); c.fillStyle = INK; for (const [x, y] of [[-9, 0], [9, 0], [-8, 12], [8, 12]]) { c.beginPath(); c.arc(x * k, y * k, 3.6 * k, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const x of [-4.5, 4.5]) { c.beginPath(); c.arc(x * k, -18 * k, 3 * k, 0, 7); c.fill(); } });
}

// 방화벽. 벽돌 무늬 방패
export function drawFirewall(pen) {
  pen.shape((c) => c.roundRect(-22, -48, 44, 92, 6), '#ff7a45', 4.5, { path: (c) => c.rect(6, -50, 20, 98), color: '#d4542a' });
  pen.detail((c) => { c.strokeStyle = '#ffe2c4'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { const y = -30 + i * 18; if (i < 4) { c.moveTo(-19, y); c.lineTo(19, y); } const x = i % 2 ? -7 : 7; c.moveTo(x, y - 17); c.lineTo(x, y); } c.stroke(); });
}

// 오류 창. 원점은 바닥 가운데
export function drawError(ctx, r, col, flat) {
  const pen = new Pen(ctx, flat); const w = r * 1.05; const h = r * 1.35;
  pen.shape((c) => c.roundRect(-w, -h, w * 2, h, 14), '#f7f8ff', 7, { path: (c) => c.rect(-w, -h * 0.16, w * 2, h * 0.16), color: '#cfd5ea' });
  pen.shape((c) => c.roundRect(-w, -h, w * 2, h * 0.24, [14, 14, 0, 0]), col, 6);
  pen.shape((c) => { c.moveTo(-w * 0.52, -h * 0.68); c.lineTo(-w * 0.2, -h * 0.22); c.lineTo(-w * 0.84, -h * 0.22); c.closePath(); }, '#ffd23f', 6);
  pen.detail((c) => {
    c.fillStyle = INK; c.beginPath(); c.roundRect(-w * 0.55, -h * 0.54, w * 0.06, h * 0.16, 3); c.fill(); c.beginPath(); c.arc(-w * 0.52, -h * 0.3, w * 0.04, 0, 7); c.fill();
    c.fillStyle = '#8d95b3'; for (const [y, q] of [[0.62, 0.78], [0.5, 0.6]]) c.fillRect(-w * 0.06, -h * y, w * q, h * 0.06);
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.roundRect(w * 0.2, -h * 0.34, w * 0.56, h * 0.19, 6); c.fill(); c.stroke();
    c.strokeStyle = '#fff'; c.lineWidth = r * 0.05; c.lineCap = 'round'; const x = w * 0.84; const y = -h * 0.88; const d = r * 0.06; c.beginPath(); c.moveTo(x - d, y - d); c.lineTo(x + d, y + d); c.moveTo(x + d, y - d); c.lineTo(x - d, y + d); c.stroke();
  });
}

// 부채. 원점은 손잡이, 위로 펼쳐진다. open은 펼친 각도(0이면 접힘)
export function drawFan(pen, col, k = 1, open = 0) {
  if (!open) { pen.limb([[0, 12 * k], [0, -58 * k]], 9 * k, [col, '#7c1f33'], 4); pen.detail((c) => { c.fillStyle = '#f2b632'; c.fillRect(-5 * k, -4, 10 * k, 5); }); return; }
  const R = 68 * k; const a0 = -Math.PI / 2 - open; const a1 = -Math.PI / 2 + open;
  pen.shape((c) => { c.moveTo(0, 8); c.arc(0, 0, R, a0, a1); c.closePath(); }, '#fff6e4', 4.5, { path: (c) => { c.arc(0, 0, R, a0, a1); c.arc(0, 0, R * 0.74, a1, a0, true); c.closePath(); }, color: col });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 6; i++) { const a = a0 + ((a1 - a0) * i) / 6; c.moveTo(0, 4); c.lineTo(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97); } c.stroke(); c.fillStyle = '#f2b632'; c.beginPath(); c.arc(0, 4, 5, 0, 7); c.fill(); c.stroke(); });
}

// 고수 잎. 원점은 가운데
export function drawLeaf(pen, k = 1) {
  pen.limb([[0, 26 * k], [0, 4 * k]], 4 * k, ['#8be04e', '#4f9a2b'], 3.2);
  pen.shape((c) => { c.moveTo(0, 10 * k); c.lineTo(-20 * k, 12 * k); c.lineTo(-17 * k, 3 * k); c.lineTo(-27 * k, -4 * k); c.lineTo(-13 * k, -9 * k); c.lineTo(-12 * k, -20 * k); c.lineTo(-4 * k, -17 * k); c.lineTo(0, -28 * k); c.lineTo(4 * k, -17 * k); c.lineTo(12 * k, -20 * k); c.lineTo(13 * k, -9 * k); c.lineTo(27 * k, -4 * k); c.lineTo(17 * k, 3 * k); c.lineTo(20 * k, 12 * k); c.closePath(); }, '#9bea55', 3.8, { path: (c) => c.rect(0, -30 * k, 30 * k, 50 * k), color: '#5fb532' });
}

// 위치 표시 핑. 원점은 가운데
export function drawPing(pen, col) {
  pen.shape((c) => { c.moveTo(0, -27); c.lineTo(24, 0); c.lineTo(0, 27); c.lineTo(-24, 0); c.closePath(); }, col, 4.5, { path: (c) => { c.moveTo(-26, 4); c.lineTo(26, 4); c.lineTo(0, 32); }, color: 'rgba(20,10,40,.28)' });
  pen.detail((c) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-3.5, -14, 7, 17, 3); c.fill(); c.beginPath(); c.arc(0, 10, 4, 0, 7); c.fill(); });
}

// 마우스 커서. 원점은 뾰족한 끝
export function drawCursor(pen, col, k = 1) {
  pen.shape((c) => { c.moveTo(0, 0); c.lineTo(0, 50 * k); c.lineTo(12 * k, 39 * k); c.lineTo(21 * k, 58 * k); c.lineTo(31 * k, 53 * k); c.lineTo(22 * k, 35 * k); c.lineTo(38 * k, 34 * k); c.closePath(); }, '#fff', 4.5, { path: (c) => { c.moveTo(0, 0); c.lineTo(44 * k, 40 * k); c.lineTo(34 * k, 62 * k); c.lineTo(14 * k, 36 * k); c.closePath(); }, color: col });
}

// 체스 말. 원점은 바닥 가운데. kind는 폰·룩·비숍·킹
export function drawPiece(pen, kind, col, dark, k = 1) {
  const top = { pawn: -52, rook: -60, bishop: -66, king: -72 }[kind];
  pen.shape((c) => { c.moveTo(-15 * k, -12 * k); c.lineTo(-8 * k, (top + 18) * k); c.lineTo(8 * k, (top + 18) * k); c.lineTo(15 * k, -12 * k); c.closePath(); }, col, 4, { path: (c) => c.rect(2 * k, (top + 10) * k, 20 * k, 80 * k), color: dark });
  pen.shape((c) => c.roundRect(-22 * k, -14 * k, 44 * k, 14 * k, 5 * k), col, 4, { path: (c) => c.rect(4 * k, -16 * k, 24 * k, 20 * k), color: dark });
  if (kind === 'pawn') pen.shape((c) => c.arc(0, (top + 11) * k, 13 * k, 0, 7), col, 4, { path: (c) => c.ellipse(9 * k, (top + 16) * k, 10 * k, 14 * k, 0, 0, 7), color: dark });
  else if (kind === 'rook') pen.shape((c) => { const y = top; c.moveTo(-17 * k, (y + 22) * k); c.lineTo(-17 * k, y * k); c.lineTo(-8 * k, y * k); c.lineTo(-8 * k, (y + 7) * k); c.lineTo(-4 * k, (y + 7) * k); c.lineTo(-4 * k, y * k); c.lineTo(4 * k, y * k); c.lineTo(4 * k, (y + 7) * k); c.lineTo(8 * k, (y + 7) * k); c.lineTo(8 * k, y * k); c.lineTo(17 * k, y * k); c.lineTo(17 * k, (y + 22) * k); c.closePath(); }, col, 4, { path: (c) => c.rect(4 * k, (y0(top)) * k, 20 * k, 40 * k), color: dark });
  else if (kind === 'bishop') { pen.shape((c) => { c.moveTo(0, top * k); c.bezierCurveTo(20 * k, (top + 12) * k, 15 * k, (top + 28) * k, 8 * k, (top + 28) * k); c.lineTo(-8 * k, (top + 28) * k); c.bezierCurveTo(-15 * k, (top + 28) * k, -20 * k, (top + 12) * k, 0, top * k); }, col, 4, { path: (c) => c.rect(4 * k, top * k, 20 * k, 40 * k), color: dark }); pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 3.4 * k; c.beginPath(); c.moveTo(2 * k, (top + 18) * k); c.lineTo(9 * k, (top + 8) * k); c.stroke(); }); } else {
    pen.shape((c) => { c.rect(-3.5 * k, (top - 10) * k, 7 * k, 20 * k); c.rect(-9 * k, (top - 5) * k, 18 * k, 7 * k); }, '#ffcf4a', 3.4);
    pen.shape((c) => { c.moveTo(-10 * k, (top + 26) * k); c.lineTo(-18 * k, (top + 8) * k); c.quadraticCurveTo(0, (top + 2) * k, 18 * k, (top + 8) * k); c.lineTo(10 * k, (top + 26) * k); c.closePath(); }, col, 4, { path: (c) => c.rect(4 * k, top * k, 20 * k, 40 * k), color: dark });
  }
}
const y0 = (top) => top - 2;

// 킹이 달린 지팡이. 원점은 손잡이
export function drawScepter(pen, col, k = 1) {
  pen.limb([[0, 18 * k], [0, -34 * k]], 7 * k, ['#ffcf4a', '#c98f1e'], 4);
  pen.detail((c) => { c.translate(0, -26 * k); drawPiece(new Pen(c), 'king', '#f6f8ff', col, 0.72 * k); });
}

// 체스판 방패
export function drawBoard(pen, col) {
  pen.shape((c) => c.roundRect(-23, -48, 46, 92, 6), '#f6f8ff', 4.5);
  pen.detail((c) => { c.fillStyle = col; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2) c.fillRect(-19 + x * 9.5, -44 + y * 10.5, 9.5, 10.5); c.strokeStyle = '#ffcf4a'; c.lineWidth = 3; c.strokeRect(-19, -44, 38, 84); });
}

export function drawLid(pen) {
  pen.shape((c) => c.ellipse(0, 0, 17, 50, 0, 0, 7), '#ffd257', 4.5, { path: (c) => c.ellipse(8, 10, 16, 46, 0, 0, 7), color: '#e3a632' });
  pen.shape((c) => c.ellipse(20, 0, 7, 9, 0, 0, 7), '#d64a35', 3.5);
  pen.detail((c) => { c.strokeStyle = '#fff3b8'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.ellipse(-3, -4, 9, 34, 0, 3.3, 4.6); c.stroke(); });
}

export function drawChair(pen, t, moving, trim) {
  const spin = moving ? t * 0.9 : 0;
  pen.limb([[0, -14], [0, -44]], 9, ['#7d859e', '#565d75']);
  pen.limb([[-30, -13], [30, -13]], 9, ['#4a5069', '#33384d']);
  for (const x of [-30, 0, 30]) {
    pen.shape((c) => c.arc(x, -8, 8, 0, 7), '#23263a', 3);
    pen.detail((c) => { c.translate(x, -8); c.rotate(spin); c.fillStyle = trim; c.fillRect(-5, -1.5, 10, 3); });
  }
  pen.shape((c) => { c.moveTo(-34, -46); c.lineTo(-52, -160); c.quadraticCurveTo(-50, -186, -30, -184); c.quadraticCurveTo(-12, -182, -12, -160); c.lineTo(-8, -48); c.closePath(); }, '#2c3050', 5, { path: (c) => { c.moveTo(-34, -40); c.lineTo(-56, -190); c.lineTo(-40, -186); c.lineTo(-22, -40); }, color: '#1f2239' });
  pen.detail((c) => { c.strokeStyle = trim; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-24, -60); c.lineTo(-36, -150); c.stroke(); });
  pen.shape((c) => c.roundRect(-36, -58, 76, 17, 8), '#343960', 5);
  pen.detail((c) => { c.fillStyle = trim; c.fillRect(-28, -48, 58, 4); });
}

// ---- 머리 ----
function eyes(c, face, { x1 = -6, x2 = 27, y = 4, rx = 8.5, ry = 11.5, iris = '#2a2140' } = {}) {
  c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4.5;
  for (const [x, side] of [[x1, -1], [x2, 1]]) {
    c.beginPath();
    if (face === 'hurt') { c.moveTo(x - 8 * side, y - 8); c.lineTo(x + 6 * side, y); c.lineTo(x - 8 * side, y + 8); c.stroke(); continue; }
    if (face === 'ko') { c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke(); continue; }
    if (face === 'dizzy') { for (let a = 0; a < 11; a += 0.4) c.lineTo(x + Math.cos(a) * a * 0.95, y + Math.sin(a) * a * 0.95); c.lineWidth = 3; c.stroke(); c.lineWidth = 4.5; continue; }
    if (face === 'smile') { c.arc(x, y + 5, 9, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); continue; }
    c.fillStyle = '#fff'; c.ellipse(x, y, rx, ry, 0, 0, 7); c.lineWidth = 3.4; c.fill(); c.stroke();
    c.save(); c.clip();
    const small = face === 'oops' ? 0.55 : 1;
    c.fillStyle = iris; c.beginPath(); c.ellipse(x + 2, y + 1, 6.4 * small, 8.6 * small, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 4.4, y - 3, 2.4, 0, 7); c.fill();
    c.restore();
    c.lineWidth = 4.5;
  }
}

function brows(c, face, { x1 = -6, x2 = 27, y = -14, w = 5 } = {}) {
  const tilt = { focus: 5, shout: 7, oops: -6, sad: -6, hurt: -5, ko: -4 }[face] || 0;
  c.strokeStyle = INK; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1 - 9, y - tilt); c.lineTo(x1 + 8, y + tilt * 0.6);
  c.moveTo(x2 - 7, y + tilt * 0.6); c.lineTo(x2 + 9, y - tilt);
  c.stroke();
}

function mouth(c, face, x, y, k = 1) {
  c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  const open = (w, h) => {
    c.beginPath(); c.moveTo(x - w, y - h * 0.4); c.quadraticCurveTo(x, y - h * 0.6, x + w, y - h * 0.4); c.quadraticCurveTo(x + w * 0.8, y + h, x, y + h); c.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - h * 0.4); c.closePath();
    c.fillStyle = '#7d1f2d'; c.fill(); c.save(); c.clip(); c.fillStyle = '#ff7f86'; c.beginPath(); c.ellipse(x, y + h, w * 0.8, h * 0.55, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(x - w, y - h * 0.6, w * 2, h * 0.32); c.restore(); c.stroke();
  };
  c.beginPath();
  if (face === 'shout') open(13 * k, 14 * k);
  else if (face === 'smile') open(12 * k, 11 * k);
  else if (face === 'hurt') { c.moveTo(x - 11, y + 3); c.lineTo(x - 5, y - 3); c.lineTo(x + 1, y + 4); c.lineTo(x + 7, y - 3); c.lineTo(x + 12, y + 3); c.stroke(); } else if (face === 'ko' || face === 'dizzy') { c.ellipse(x, y + 2, 7, 9, 0, 0, 7); c.fillStyle = '#7d1f2d'; c.fill(); c.stroke(); } else if (face === 'oops') { c.ellipse(x, y + 1, 5, 6, 0, 0, 7); c.fillStyle = '#7d1f2d'; c.fill(); c.stroke(); } else if (face === 'sad') { c.arc(x, y + 8, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); } else if (face === 'focus') { c.moveTo(x - 8, y + 1); c.lineTo(x + 8, y - 1); c.stroke(); } else { c.arc(x, y - 7, 10, 0.5, 2.2); c.stroke(); }
}

const HEADS = {
  hanpan(pen, pal, look, face) {
    const [hl, hd] = look.hair;
    // 뒷머리
    pen.shape((c) => { c.moveTo(-50, 14); c.lineTo(-60, -6); c.lineTo(-49, -12); c.lineTo(-62, -32); c.lineTo(-42, -36); c.lineTo(-46, -58); c.lineTo(-22, -52); c.lineTo(-10, -70); c.lineTo(8, -54); c.lineTo(28, -64); c.lineTo(32, -46); c.lineTo(50, -42); c.lineTo(46, -10); c.lineTo(20, 20); c.lineTo(-30, 34); c.closePath(); }, hd);
    // 얼굴
    pen.shape((c) => { c.moveTo(-40, -8); c.bezierCurveTo(-42, -50, 48, -50, 48, -4); c.bezierCurveTo(48, 28, 32, 46, 8, 46); c.bezierCurveTo(-20, 46, -38, 26, -40, -8); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-44, -10); c.lineTo(-44, 50); c.lineTo(40, 50); c.bezierCurveTo(-4, 46, -24, 24, -24, -10); }, color: look.skin[1] });
    pen.detail((c) => {
      // 다크서클
      c.fillStyle = 'rgba(92, 70, 150, 0.5)';
      for (const x of [-6, 27]) { c.beginPath(); c.ellipse(x, 14, 11.5, 7.5, 0, 0, 7); c.fill(); }
      eyes(c, face);
      if (['normal', 'focus'].includes(face)) { // 반쯤 감긴 눈꺼풀
        c.fillStyle = look.skin[1]; c.strokeStyle = INK; c.lineWidth = 4;
        for (const x of [-6, 27]) { c.save(); c.beginPath(); c.ellipse(x, 4, 9, 12, 0, 0, 7); c.clip(); c.fillRect(x - 12, -10, 24, 9.5); c.restore(); c.beginPath(); c.moveTo(x - 10, -1); c.lineTo(x + 10, -1); c.stroke(); }
      }
      mouth(c, face, 14, 27);
    });
    // 앞머리
    pen.shape((c) => { c.moveTo(-46, 2); c.bezierCurveTo(-52, -48, 46, -64, 50, -14); c.lineTo(38, -24); c.lineTo(32, -8); c.lineTo(20, -26); c.lineTo(8, -8); c.lineTo(-2, -26); c.lineTo(-16, -4); c.lineTo(-24, -20); c.closePath(); }, hl, 4, { path: (c) => { c.moveTo(-50, 6); c.lineTo(-50, -40); c.lineTo(-26, -44); c.lineTo(-20, 4); }, color: hd });
    pen.detail((c) => brows(c, face, { y: -13, w: 5.5 })); // 표정이 보이게 앞머리 위에 그린다
    // 헤드셋
    pen.detail((c) => { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 17; c.beginPath(); c.arc(-4, -6, 53, 3.35, 5.35); c.stroke(); c.strokeStyle = '#eef1fb'; c.lineWidth = 9; c.stroke(); });
    pen.shape((c) => c.roundRect(-52, -14, 26, 38, 11), '#eef1fb', 4.5, { path: (c) => c.rect(-54, 6, 32, 24), color: '#c2c9de' });
    pen.shape((c) => c.roundRect(-46, -5, 13, 20, 6), pal.trim, 2.5);
    pen.detail((c) => { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(-38, 24); c.quadraticCurveTo(-26, 44, -2, 41); c.stroke(); c.strokeStyle = '#8f98b5'; c.lineWidth = 3; c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(0, 40, 8, 6, 0, 0, 7); c.fill(); });
  },
  dugeureut(pen, pal, look, face) {
    const [hl, hd] = look.hair;
    pen.shape((c) => c.arc(-22, -62, 19, 0, 7), hl, 4.5, { path: (c) => c.arc(-28, -54, 16, 0, 7), color: hd });
    pen.shape((c) => { c.moveTo(-52, 12); c.bezierCurveTo(-64, -62, 44, -70, 50, -14); c.lineTo(40, 20); c.lineTo(-40, 30); c.closePath(); }, hd);
    // 동그란 볼이 옆으로 튀어나온 얼굴
    pen.shape((c) => { c.moveTo(-40, -12); c.bezierCurveTo(-34, -50, 40, -52, 45, -12); c.bezierCurveTo(64, 0, 62, 34, 38, 41); c.bezierCurveTo(20, 50, -16, 50, -34, 40); c.bezierCurveTo(-58, 32, -58, 0, -40, -12); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-60, -10); c.lineTo(-60, 54); c.lineTo(46, 54); c.lineTo(40, 40); c.bezierCurveTo(0, 48, -34, 40, -32, -10); }, color: look.skin[1] });
    pen.detail((c) => {
      c.fillStyle = 'rgba(255, 112, 100, 0.6)';
      c.beginPath(); c.ellipse(-22, 22, 13, 9, 0, 0, 7); c.fill();
      c.beginPath(); c.ellipse(44, 22, 10, 9, 0, 0, 7); c.fill();
      eyes(c, face, { x1: -4, x2: 29, y: 1, rx: 8, ry: 10.5, iris: '#5a2c14' });
      brows(c, face, { x1: -4, x2: 29, y: -16, w: 6 });
      mouth(c, face, 14, 25, 1.15);
      if (face === 'normal') { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.ellipse(29, 32, 4, 2.8, 0.4, 0, 7); c.fill(); c.stroke(); } // 볼에 붙은 밥풀
    });
    // 두건
    pen.shape((c) => { c.moveTo(-50, -6); c.bezierCurveTo(-54, -62, 46, -68, 50, -16); c.bezierCurveTo(20, -30, -18, -28, -50, -6); }, pal.main, 4.5, { path: (c) => { c.moveTo(-56, 0); c.lineTo(-50, -50); c.lineTo(-26, -50); c.lineTo(-30, 0); }, color: pal.dark });
    pen.detail((c) => { c.fillStyle = '#fff'; for (const [x, y] of [[-12, -38], [10, -46], [30, -34], [8, -31]]) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); } });
    pen.shape((c) => { c.moveTo(-46, -10); c.lineTo(-74, -22); c.lineTo(-68, -4); c.lineTo(-78, 10); c.lineTo(-48, 0); c.closePath(); }, pal.main, 4);
  },
  // 분홍 머리에 커서 모양 머리카락이 솟고, 이마에 고글을 올린 인물
  jungsu(pen, pal, look, face) {
    const [hl, hd] = look.hair;
    pen.shape((c) => { c.moveTo(-6, -58); c.lineTo(-26, -100); c.lineTo(16, -82); c.lineTo(3, -78); c.lineTo(12, -58); c.closePath(); }, hl, 4.5); // 커서 모양 머리카락
    pen.shape((c) => { c.moveTo(-40, 38); c.lineTo(-62, 34); c.lineTo(-54, 20); c.lineTo(-72, 8); c.lineTo(-57, -4); c.lineTo(-68, -26); c.bezierCurveTo(-48, -76, 44, -80, 54, -10); c.lineTo(44, 14); c.lineTo(-20, 34); c.closePath(); }, hd);
    pen.shape((c) => { c.moveTo(-38, -10); c.bezierCurveTo(-40, -50, 47, -50, 47, -6); c.bezierCurveTo(48, 26, 30, 46, 9, 46); c.bezierCurveTo(-18, 46, -36, 26, -38, -10); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-44, -10); c.lineTo(-44, 50); c.lineTo(40, 50); c.bezierCurveTo(-4, 46, -22, 24, -22, -10); }, color: look.skin[1] });
    pen.detail((c) => {
      eyes(c, face, { y: 5, rx: 9, ry: 12, iris: '#1e8f8a' });
      c.fillStyle = '#d9825f'; for (const [x, y] of [[-19, 20], [-12, 23], [-14, 16], [33, 22], [39, 18], [39, 24]]) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); } // 주근깨
      if (face === 'normal') { // 한쪽이 올라간 웃음과 송곳니
        c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, 27); c.quadraticCurveTo(14, 36, 26, 23); c.stroke();
        c.fillStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(16, 31); c.lineTo(19, 38); c.lineTo(22, 28); c.closePath(); c.fill(); c.stroke();
      } else mouth(c, face, 13, 29, 1);
    });
    // 한쪽으로 넘긴 앞머리
    pen.shape((c) => { c.moveTo(-47, 16); c.bezierCurveTo(-62, -44, -28, -76, 6, -70); c.bezierCurveTo(42, -70, 62, -38, 50, -2); c.lineTo(41, -20); c.lineTo(27, -11); c.lineTo(22, -25); c.lineTo(2, -11); c.lineTo(-2, -26); c.lineTo(-26, -6); c.lineTo(-34, 14); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-64, 18); c.lineTo(-64, -46); c.bezierCurveTo(-38, -50, -36, -20, -32, 18); c.closePath(); }, color: hd });
    pen.detail((c) => brows(c, face, { y: -13, w: 4.5 }));
    // 이마에 올린 고글
    pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(-52, -26); c.quadraticCurveTo(0, -50, 53, -30); c.stroke(); c.strokeStyle = '#4a4560'; c.lineWidth = 7; c.stroke(); });
    for (const x of [0, 32]) {
      pen.shape((c) => c.ellipse(x, -42, 16, 13, 0, 0, 7), pal.trim, 4);
      pen.detail((c) => { c.fillStyle = '#6fe3e0'; c.beginPath(); c.ellipse(x, -42, 10, 8, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 5, -40); c.lineTo(x + 1, -46); c.stroke(); });
    }
  },
};

// 위쪽(화면 안쪽)을 볼 때의 뒤통수
const BACKS = {
  hanpan(pen, pal, look) {
    const [hl, hd] = look.hair;
    pen.shape((c) => { c.moveTo(-44, 26); c.lineTo(-56, 4); c.lineTo(-48, -8); c.lineTo(-60, -30); c.lineTo(-42, -36); c.lineTo(-44, -58); c.lineTo(-20, -52); c.lineTo(-8, -70); c.lineTo(8, -54); c.lineTo(28, -64); c.lineTo(32, -46); c.lineTo(52, -42); c.lineTo(46, -14); c.lineTo(56, 0); c.lineTo(42, 24); c.lineTo(30, 20); c.lineTo(20, 42); c.lineTo(6, 28); c.lineTo(-8, 44); c.lineTo(-20, 28); c.lineTo(-34, 38); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-64, 0); c.lineTo(-64, 50); c.lineTo(60, 50); c.lineTo(50, 6); c.lineTo(20, 16); c.lineTo(-20, 12); }, color: hd });
    pen.detail((c) => { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 17; c.beginPath(); c.arc(0, -4, 53, 3.5, 5.9); c.stroke(); c.strokeStyle = '#eef1fb'; c.lineWidth = 9; c.stroke(); });
    for (const x of [-58, 38]) { pen.shape((c) => c.roundRect(x, -14, 20, 36, 9), '#eef1fb', 4.5); pen.shape((c) => c.roundRect(x + 5, -5, 10, 18, 5), pal.trim, 2.5); }
  },
  dugeureut(pen, pal, look) {
    const [hl, hd] = look.hair;
    pen.shape((c) => { c.moveTo(-46, -10); c.bezierCurveTo(-62, 30, -30, 48, 0, 46); c.bezierCurveTo(34, 48, 62, 30, 46, -10); c.closePath(); }, hd, 4.5);
    pen.shape((c) => { c.moveTo(-50, 4); c.bezierCurveTo(-58, -64, 58, -64, 50, 4); c.bezierCurveTo(24, 22, -24, 22, -50, 4); }, pal.main, 4.5, { path: (c) => { c.moveTo(-60, -6); c.bezierCurveTo(-20, 14, 20, 14, 60, -6); c.lineTo(60, 30); c.lineTo(-60, 30); }, color: pal.dark });
    pen.detail((c) => { c.fillStyle = '#fff'; for (const [x, y] of [[-26, -20], [0, -32], [24, -20], [-10, -8], [14, -4]]) { c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); } });
    pen.shape((c) => { c.moveTo(-4, 6); c.lineTo(-26, 34); c.lineTo(-6, 26); c.lineTo(0, 42); c.lineTo(8, 26); c.lineTo(28, 32); c.lineTo(6, 6); c.closePath(); }, pal.main, 4);
    pen.shape((c) => c.arc(0, -58, 19, 0, 7), hl, 4.5, { path: (c) => c.arc(-6, -48, 16, 0, 7), color: hd });
  },
};

BACKS.jungsu = (pen, pal, look) => {
  const [hl, hd] = look.hair;
  pen.shape((c) => { c.moveTo(-8, -58); c.lineTo(-24, -100); c.lineTo(18, -82); c.lineTo(5, -78); c.lineTo(12, -58); c.closePath(); }, hl, 4.5);
  pen.shape((c) => { c.moveTo(-40, 30); c.lineTo(-60, 26); c.lineTo(-52, 12); c.lineTo(-66, -6); c.bezierCurveTo(-62, -56, -36, -74, 0, -71); c.bezierCurveTo(38, -74, 62, -56, 66, -6); c.lineTo(52, 12); c.lineTo(60, 26); c.lineTo(38, 30); c.lineTo(26, 44); c.lineTo(10, 32); c.lineTo(-4, 46); c.lineTo(-18, 32); c.lineTo(-30, 42); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-70, 0); c.bezierCurveTo(-20, 22, 20, 22, 70, 0); c.lineTo(64, 50); c.lineTo(-64, 50); }, color: hd });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 15; c.beginPath(); c.moveTo(-57, -28); c.quadraticCurveTo(0, -14, 57, -28); c.stroke(); c.strokeStyle = '#4a4560'; c.lineWidth = 7; c.stroke(); c.fillStyle = pal.trim; c.fillRect(-7, -27, 14, 11); });
};

HEADS.chobo = (pen, pal, look, face) => {
  const [hl, hd] = look.hair; const [yl, yd] = pal.top;
  for (const [x, r] of [[-14, -0.5], [2, 0], [17, 0.45]]) pen.shape((c) => c.ellipse(x, -76 - (r ? 0 : 6), 7, 15, r, 0, 7), yl, 4); // 병아리 볏
  pen.shape((c) => { c.moveTo(-58, 30); c.bezierCurveTo(-78, -40, -40, -78, 4, -76); c.bezierCurveTo(52, -78, 72, -36, 56, 26); c.bezierCurveTo(44, 58, -40, 62, -58, 30); }, yl, 4.5, { path: (c) => { c.moveTo(-76, 70); c.lineTo(-76, -50); c.bezierCurveTo(-54, -40, -52, 10, -34, 70); }, color: yd });
  pen.shape((c) => { c.moveTo(-36, -4); c.bezierCurveTo(-36, -40, 47, -40, 47, -2); c.bezierCurveTo(50, 28, 32, 46, 8, 46); c.bezierCurveTo(-20, 46, -38, 26, -36, -4); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-42, -10); c.lineTo(-42, 50); c.lineTo(40, 50); c.bezierCurveTo(-4, 46, -20, 24, -20, -10); }, color: look.skin[1] });
  pen.detail((c) => {
    c.fillStyle = 'rgba(255, 112, 100, 0.5)'; for (const x of [-19, 40]) { c.beginPath(); c.ellipse(x, 24, 9, 6, 0, 0, 7); c.fill(); }
    eyes(c, face, { y: 7, rx: 10, ry: 13, iris: '#6b3a1c' });
    brows(c, face === 'normal' ? 'oops' : face, { y: -12, w: 4.5 });
    if (face === 'normal') { c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(4, 30); c.quadraticCurveTo(8, 25, 12, 30); c.quadraticCurveTo(16, 35, 21, 29); c.stroke(); } else mouth(c, face, 12, 31, 0.95);
    c.save(); c.translate(-20, 13); c.rotate(-0.5); c.fillStyle = '#fff1d8'; c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.roundRect(-9, -4, 18, 8, 3); c.fill(); c.stroke(); c.restore(); // 반창고
  });
  pen.shape((c) => { c.moveTo(-39, 6); c.bezierCurveTo(-42, -46, 50, -48, 49, 2); c.lineTo(38, -12); c.lineTo(28, -6); c.lineTo(16, -18); c.lineTo(2, -7); c.lineTo(-10, -18); c.lineTo(-24, -4); c.closePath(); }, hl, 4, { path: (c) => { c.moveTo(-44, 8); c.lineTo(-44, -40); c.lineTo(-24, -40); c.lineTo(-22, 6); }, color: hd });
  // 모자에 달린 병아리 눈과 부리
  pen.detail((c) => { c.fillStyle = INK; for (const x of [-16, 34]) { c.beginPath(); c.arc(x, -51, 4.6, 0, 7); c.fill(); } });
  pen.shape((c) => { c.moveTo(-3, -50); c.quadraticCurveTo(9, -60, 21, -50); c.lineTo(9, -35); c.closePath(); }, '#ff8a2b', 3.8);
};
BACKS.chobo = (pen, pal) => {
  const [yl, yd] = pal.top;
  for (const [x, r] of [[-16, -0.45], [0, 0], [16, 0.45]]) pen.shape((c) => c.ellipse(x, -76 - (r ? 0 : 6), 7, 15, r, 0, 7), yl, 4);
  pen.shape((c) => { c.moveTo(-54, 34); c.bezierCurveTo(-76, -40, -46, -78, 0, -77); c.bezierCurveTo(46, -78, 76, -40, 54, 34); c.bezierCurveTo(34, 58, -34, 58, -54, 34); }, yl, 4.5, { path: (c) => { c.moveTo(-76, 10); c.bezierCurveTo(-20, 34, 20, 34, 76, 10); c.lineTo(70, 66); c.lineTo(-70, 66); }, color: yd });
  pen.detail((c) => { c.strokeStyle = yd; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -72); c.quadraticCurveTo(4, -20, 0, 20); c.stroke(); });
};

HEADS.gosu = (pen, pal, look, face) => {
  const [hl, hd] = look.hair;
  pen.detail((c) => { c.translate(-10, -92); c.rotate(-0.35); drawLeaf(new Pen(c), 0.95); }); // 상투에 꽂은 고수 잎
  pen.shape((c) => { c.moveTo(-10, -58); c.bezierCurveTo(-40, -74, -26, -102, 0, -98); c.bezierCurveTo(26, -100, 32, -72, 12, -58); c.closePath(); }, hl, 4.5, { path: (c) => c.ellipse(-20, -74, 16, 26, 0, 0, 7), color: hd });
  pen.shape((c) => { c.moveTo(-34, 52); c.lineTo(-56, 40); c.bezierCurveTo(-74, -20, -52, -72, 4, -68); c.bezierCurveTo(48, -70, 62, -30, 50, 6); c.lineTo(20, 26); c.closePath(); }, hd);
  pen.shape((c) => { c.moveTo(-38, -10); c.bezierCurveTo(-40, -50, 47, -50, 47, -6); c.bezierCurveTo(47, 24, 30, 48, 12, 48); c.bezierCurveTo(-14, 48, -36, 26, -38, -10); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-44, -10); c.lineTo(-44, 52); c.lineTo(40, 52); c.bezierCurveTo(-4, 48, -22, 24, -22, -10); }, color: look.skin[1] });
  pen.detail((c) => {
    eyes(c, face, { y: 5, rx: 9, ry: 10, iris: '#b3202f' });
    if (['normal', 'focus'].includes(face)) for (const [x, side] of [[-6, -1], [27, 1]]) { // 날카롭게 내리깐 눈꺼풀
      c.save(); c.beginPath(); c.ellipse(x, 5, 9.6, 11, 0, 0, 7); c.clip(); c.fillStyle = look.skin[1]; c.beginPath(); c.moveTo(x - 14, -12); c.lineTo(x + 14, -12); c.lineTo(x + 14, side > 0 ? -5 : 1); c.lineTo(x - 14, side > 0 ? 1 : -5); c.closePath(); c.fill(); c.restore();
      c.strokeStyle = INK; c.lineWidth = 4.5; c.beginPath(); c.moveTo(x - 11, side > 0 ? 0 : -5); c.lineTo(x + 11, side > 0 ? -5 : 0); c.stroke();
    }
    if (face === 'normal') { c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, 30); c.quadraticCurveTo(16, 33, 25, 25); c.stroke(); } else mouth(c, face, 13, 30, 1);
  });
  // 가운데로 가른 앞머리와 길게 내린 옆머리
  pen.shape((c) => { c.moveTo(-42, 54); c.bezierCurveTo(-58, 30, -66, -66, 8, -68); c.bezierCurveTo(-8, -46, -22, -34, -28, -8); c.bezierCurveTo(-28, 16, -30, 36, -42, 54); }, hl, 4.5, { path: (c) => { c.moveTo(-66, 56); c.lineTo(-66, -30); c.bezierCurveTo(-48, -30, -44, 10, -42, 56); }, color: hd });
  pen.shape((c) => { c.moveTo(4, -68); c.bezierCurveTo(48, -72, 62, -30, 53, 22); c.bezierCurveTo(44, 6, 44, -18, 34, -32); c.bezierCurveTo(24, -44, 12, -50, 4, -68); }, hl, 4.5);
  pen.detail((c) => { const f2 = face === 'normal' ? 'focus' : face; brows(c, f2, { y: -13, w: 5 }); });
  pen.shape((c) => c.roundRect(-15, -68, 32, 11, 5), pal.main, 3.6); // 상투 끈
};
BACKS.gosu = (pen, pal, look) => {
  const [hl, hd] = look.hair;
  pen.detail((c) => { c.translate(12, -92); c.rotate(0.35); drawLeaf(new Pen(c), 0.95); });
  pen.shape((c) => { c.moveTo(-12, -58); c.bezierCurveTo(-36, -74, -26, -102, 0, -98); c.bezierCurveTo(26, -102, 36, -74, 12, -58); c.closePath(); }, hl, 4.5, { path: (c) => c.ellipse(-20, -70, 16, 22, 0, 0, 7), color: hd });
  pen.shape((c) => { c.moveTo(-46, 44); c.bezierCurveTo(-72, -10, -56, -72, 0, -70); c.bezierCurveTo(56, -72, 72, -10, 46, 44); c.lineTo(26, 36); c.lineTo(12, 56); c.lineTo(0, 40); c.lineTo(-14, 56); c.lineTo(-26, 36); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-70, 6); c.bezierCurveTo(-20, 26, 20, 26, 70, 6); c.lineTo(66, 62); c.lineTo(-66, 62); }, color: hd });
  pen.shape((c) => c.roundRect(-16, -68, 32, 11, 5), pal.main, 3.6);
};

HEADS.dev = (pen, pal, look, face) => {
  const [hl, hd] = look.hair;
  pen.shape((c) => { c.moveTo(-36, 46); c.lineTo(-54, 44); c.lineTo(-50, 26); c.lineTo(-70, 20); c.lineTo(-58, 2); c.lineTo(-76, -16); c.lineTo(-56, -30); c.lineTo(-60, -58); c.lineTo(-34, -54); c.lineTo(-24, -82); c.lineTo(-4, -64); c.lineTo(16, -88); c.lineTo(26, -62); c.lineTo(52, -68); c.lineTo(50, -40); c.lineTo(64, -24); c.lineTo(50, 0); c.lineTo(20, 26); c.closePath(); }, hd);
  pen.shape((c) => { c.moveTo(-39, -8); c.bezierCurveTo(-40, -48, 47, -48, 47, -4); c.bezierCurveTo(47, 26, 32, 48, 10, 48); c.bezierCurveTo(-16, 48, -38, 28, -39, -8); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-44, -10); c.lineTo(-44, 52); c.lineTo(40, 52); c.bezierCurveTo(-4, 48, -22, 24, -22, -10); }, color: look.skin[1] });
  pen.detail((c) => {
    c.fillStyle = 'rgba(96, 72, 140, 0.42)'; for (const x of [-8, 28]) { c.beginPath(); c.ellipse(x, 14, 13, 8, 0, 0, 7); c.fill(); } // 다크서클
    eyes(c, face, { x1: -8, x2: 28, y: 4, rx: 7.5, ry: 9, iris: '#0b6b52' });
    if (['normal', 'focus'].includes(face)) for (const x of [-8, 28]) { c.save(); c.beginPath(); c.ellipse(x, 4, 8.2, 10, 0, 0, 7); c.clip(); c.fillStyle = look.skin[1]; c.fillRect(x - 12, -10, 24, 11); c.restore(); c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 9, 1); c.lineTo(x + 9, 1); c.stroke(); }
    c.fillStyle = 'rgba(190, 245, 255, 0.25)'; c.strokeStyle = INK; c.lineWidth = 4.5; for (const x of [-9, 29]) { c.beginPath(); c.roundRect(x - 17, -13, 34, 32, 11); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(8, 2); c.lineTo(12, 2); c.moveTo(-26, 0); c.lineTo(-40, -4); c.stroke();
    c.fillStyle = 'rgba(70, 80, 100, 0.55)'; for (const [x, y] of [[-6, 38], [2, 43], [11, 45], [20, 43], [28, 38]]) { c.beginPath(); c.arc(x, y, 1.8, 0, 7); c.fill(); }
    if (face === 'normal') { c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(3, 32); c.lineTo(17, 32); c.quadraticCurveTo(23, 31, 25, 27); c.stroke(); } else mouth(c, face, 13, 32, 0.9);
  });
  pen.shape((c) => { c.moveTo(-42, 8); c.bezierCurveTo(-52, -30, -40, -62, 8, -62); c.bezierCurveTo(50, -62, 58, -30, 50, 0); c.lineTo(42, -18); c.lineTo(34, -8); c.lineTo(24, -24); c.lineTo(12, -12); c.lineTo(0, -26); c.lineTo(-12, -10); c.lineTo(-24, -22); c.lineTo(-30, 2); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-56, 12); c.lineTo(-56, -66); c.lineTo(-24, -66); c.lineTo(-26, 12); }, color: hd });
  // 이마로 밀어 올린 수면 안대
  pen.shape((c) => { c.moveTo(-44, -36); c.quadraticCurveTo(4, -58, 54, -38); c.quadraticCurveTo(52, -20, 34, -24); c.quadraticCurveTo(14, -36, 2, -28); c.quadraticCurveTo(-24, -12, -40, -20); c.closePath(); }, pal.main, 4);
  pen.detail((c) => { c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.lineCap = 'round'; for (const x of [-20, 34]) { c.beginPath(); c.arc(x, -40, 8, 0.5, 2.6); c.stroke(); } });
};
BACKS.dev = (pen, pal, look) => {
  const [hl, hd] = look.hair;
  pen.shape((c) => { c.moveTo(-40, 48); c.lineTo(-54, 42); c.lineTo(-52, 22); c.lineTo(-68, 14); c.lineTo(-56, -6); c.lineTo(-68, -26); c.lineTo(-50, -38); c.lineTo(-50, -64); c.lineTo(-26, -60); c.lineTo(-14, -86); c.lineTo(4, -66); c.lineTo(26, -84); c.lineTo(32, -58); c.lineTo(54, -58); c.lineTo(52, -34); c.lineTo(68, -20); c.lineTo(54, 0); c.lineTo(66, 18); c.lineTo(50, 26); c.lineTo(42, 48); c.lineTo(22, 40); c.lineTo(8, 54); c.lineTo(-8, 40); c.lineTo(-22, 54); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-72, 6); c.bezierCurveTo(-20, 26, 20, 26, 72, 6); c.lineTo(66, 64); c.lineTo(-66, 64); }, color: hd });
  pen.shape((c) => { c.moveTo(-54, -30); c.quadraticCurveTo(0, -14, 54, -30); c.lineTo(54, -18); c.quadraticCurveTo(0, -2, -54, -18); c.closePath(); }, pal.main, 3.8);
};

// 왕관. 가운데 보석만 망토 색을 따른다
function drawCrown(pen, pal) {
  pen.shape((c) => { c.moveTo(-34, -52); c.lineTo(-42, -82); c.lineTo(-20, -70); c.lineTo(5, -94); c.lineTo(29, -70); c.lineTo(51, -80); c.lineTo(44, -50); c.quadraticCurveTo(5, -64, -34, -52); c.closePath(); }, pal.trim, 4.5, { path: (c) => { c.moveTo(-46, -86); c.lineTo(-22, -70); c.lineTo(-12, -54); c.lineTo(-40, -46); }, color: '#d98a14' });
  for (const [x, y] of [[-42, -83], [5, -95], [51, -81]]) pen.shape((c) => c.arc(x, y, 5.5, 0, 7), '#fff3c4', 3.6);
  pen.shape((c) => { c.moveTo(5, -80); c.lineTo(13, -71); c.lineTo(5, -61); c.lineTo(-3, -71); c.closePath(); }, pal.cape[0], 3.2);
}
HEADS.faker = (pen, pal, look, face) => {
  const [hl, hd] = look.hair;
  pen.shape((c) => { c.moveTo(-30, 50); c.lineTo(-50, 66); c.lineTo(-54, 48); c.lineTo(-76, 48); c.lineTo(-64, 26); c.bezierCurveTo(-72, -20, -58, -66, 4, -68); c.bezierCurveTo(56, -66, 64, -26, 56, 18); c.lineTo(20, 30); c.closePath(); }, hd); // 뒤로 흩날리는 긴 머리
  pen.shape((c) => { c.moveTo(-38, -10); c.bezierCurveTo(-40, -50, 47, -50, 47, -6); c.bezierCurveTo(47, 22, 32, 45, 13, 50); c.bezierCurveTo(-13, 46, -36, 26, -38, -10); }, look.skin[0], 4.5, { path: (c) => { c.moveTo(-44, -10); c.lineTo(-44, 54); c.lineTo(38, 54); c.bezierCurveTo(-6, 48, -22, 24, -22, -10); }, color: look.skin[1] });
  pen.detail((c) => {
    eyes(c, face, { x1: -7, x2: 28, y: 6, rx: 9, ry: 10.5, iris: '#c77a00' });
    if (['normal', 'focus'].includes(face)) for (const [x, side] of [[-7, -1], [28, 1]]) { c.strokeStyle = INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 10, side > 0 ? -1 : -5); c.lineTo(x + 10, side > 0 ? -5 : -1); c.stroke(); } // 자신만만한 눈매
    if (face === 'normal') { c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(2, 30); c.quadraticCurveTo(16, 39, 27, 26); c.stroke(); } else mouth(c, face, 13, 31, 1);
  });
  // 한쪽으로 넘긴 앞머리와 뺨 옆으로 내려온 머리
  pen.shape((c) => { c.moveTo(-40, 44); c.bezierCurveTo(-60, 14, -62, -64, 6, -64); c.bezierCurveTo(48, -66, 62, -32, 53, 20); c.bezierCurveTo(46, 4, 46, -12, 40, -24); c.quadraticCurveTo(24, -20, 6, -36); c.quadraticCurveTo(-2, -18, -24, -10); c.bezierCurveTo(-24, 10, -30, 28, -40, 44); }, hl, 4.5, { path: (c) => { c.moveTo(-64, 48); c.lineTo(-64, -40); c.bezierCurveTo(-46, -34, -42, 8, -40, 48); }, color: hd });
  pen.detail((c) => { brows(c, face === 'normal' ? 'focus' : face, { x1: -7, x2: 28, y: -13, w: 5.5 }); });
  drawCrown(pen, pal);
};
BACKS.faker = (pen, pal, look) => {
  const [hl, hd] = look.hair;
  pen.shape((c) => { c.moveTo(-54, 40); c.bezierCurveTo(-72, -10, -58, -68, 0, -68); c.bezierCurveTo(58, -68, 72, -10, 54, 40); c.lineTo(40, 68); c.lineTo(26, 52); c.lineTo(10, 78); c.lineTo(-6, 54); c.lineTo(-22, 74); c.lineTo(-34, 52); c.lineTo(-46, 64); c.closePath(); }, hl, 4.5, { path: (c) => { c.moveTo(-72, 14); c.bezierCurveTo(-20, 38, 20, 38, 72, 14); c.lineTo(66, 82); c.lineTo(-66, 82); }, color: hd });
  pen.detail((c) => { c.strokeStyle = hd; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); for (const [x, e] of [[-24, -34], [2, -4], [26, 32]]) { c.moveTo(x, -34); c.quadraticCurveTo(x + (e - x) * 0.3, 0, e, 26); } c.stroke(); });
  drawCrown(pen, pal);
};

export function drawHead(ctx, ch, alt, face, flat, grow = 0) {
  const look = LOOKS[ch];
  const pen = new Pen(ctx, flat, grow);
  if (look.headImage && !flat && face !== 'back') { ctx.drawImage(look.headImage, -64, -76, 128, 128); return; }
  if (face === 'back') BACKS[ch](pen, paletteOf(ch, alt), look);
  else HEADS[ch](pen, paletteOf(ch, alt), look, face);
}

// ---- 전신 ----
export function drawBody(ctx, f, alt, p, face, frame, flat = null, grow = 0) {
  const look = LOOKS[f.ch];
  const pal = paletteOf(f.ch, alt);
  const b = look.build;
  const pen = new Pen(ctx, flat, grow);
  const heavy = f.ch === 'dugeureut';
  const pro = f.ch === 'jungsu'; const master = f.ch === 'gosu'; const rookie = f.ch === 'chobo'; const maker = f.ch === 'dev'; const king = f.ch === 'faker';
  const riding = f.st === 'ult' && f.ch === 'hanpan' && f.up < 2;
  const legLen = (a, c) => Math.cos(a) * b.thigh + Math.cos(c) * b.shin;
  const flatBody = Math.abs(p.rot) > 0.9 && f.st !== 'evade';
  let hipY = -(Math.max(legLen(p.fl1, p.fl2), legLen(p.bl1, p.bl2)) + 9) + p.hy;
  if (riding) hipY = -66;
  ctx.save();
  // 넘어질 때는 몸통 가운데를 축으로 돌리고, 누웠을 때 바닥에 닿게 내린다
  const pivot = heavy && f.st === 'evade' ? -72 : -90;
  const drop = flatBody || f.st === 'launch' || f.st === 'getup' ? Math.min(1, Math.abs(p.rot) / 1.5) * (heavy ? 50 : 54) : 0;
  const roll = heavy && f.st === 'evade' ? 14 : 0;
  ctx.translate(0, pivot + drop + roll);
  ctx.rotate(p.rot);
  ctx.scale(p.sx, p.sy);
  ctx.translate(0, -pivot);

  if (riding) drawChair(pen, frame, f.up === 1, pal.trim);

  const hip = [p.hx, hipY];
  const neck = [hip[0] + Math.sin(p.tor) * b.torso, hip[1] - Math.cos(p.tor) * b.torso];
  const sh = [neck[0] - Math.sin(p.tor) * 9, neck[1] + Math.cos(p.tor) * 9];
  const arm = (a1, a2, dx) => {
    const s0 = [sh[0] + dx, sh[1]];
    const e = end(s0[0], s0[1], a1, 27);
    return [s0, e, end(e[0], e[1], a2, 25)];
  };
  const leg = (a1, a2, dx) => {
    const h0 = [hip[0] + dx, hip[1]];
    const k = end(h0[0], h0[1], a1, b.thigh);
    return [h0, k, end(k[0], k[1], a2, b.shin)];
  };
  const foot = (l, a) => {
    const [x, y] = l[2];
    pen.shape((c) => { c.save(); c.translate(x, y); c.rotate(-a * 0.55); c.moveTo(-12, 7); c.lineTo(-11, -7); c.quadraticCurveTo(2, -12, 14, -4); c.quadraticCurveTo(24, 0, 23, 7); c.closePath(); c.restore(); }, pal.foot, 4.2);
  };
  const hand = (pt, r = 11.5) => pen.shape((c) => c.arc(pt[0], pt[1], r, 0, 7), look.skin[0], 4.2);
  const sleeve = pal.top;
  const back = face === 'back';

  const cape = () => { // 등에 두른 망토. 끝이 천천히 흔들린다
    const w = Math.sin(frame * 0.09) * 5; const T = b.torso;
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(p.tor);
    if (back) pen.shape((c) => { c.moveTo(-20, -T + 2); c.lineTo(20, -T + 2); c.bezierCurveTo(34, -20, 36 + w, 10, 42 + w, 42); c.quadraticCurveTo(22 + w, 34, 14 + w, 46); c.quadraticCurveTo(0 + w, 36, -14 + w, 46); c.quadraticCurveTo(-24 + w, 34, -42 + w, 42); c.bezierCurveTo(-36 + w, 10, -34, -20, -20, -T + 2); c.closePath(); }, pal.cape[0], 4.5, { path: (c) => { c.moveTo(-50 + w, 50); c.lineTo(-40, -T); c.lineTo(-12, -T); c.quadraticCurveTo(-14, 0, -18 + w, 50); }, color: pal.cape[1] });
    else pen.shape((c) => { c.moveTo(-6, -T + 2); c.lineTo(16, -T + 4); c.lineTo(10, 30); c.lineTo(-22 + w, 48); c.lineTo(-34 + w, 36); c.lineTo(-52 + w * 1.6, 44); c.bezierCurveTo(-44 + w, 8, -36, -24, -20, -T + 2); c.closePath(); }, pal.cape[0], 4.5, { path: (c) => { c.moveTo(-60, 56); c.lineTo(-46, -T); c.lineTo(-24, -T); c.quadraticCurveTo(-30, 0, -38 + w, 56); }, color: pal.cape[1] });
    ctx.restore();
  };
  if (king && !back) cape();

  // 뒤쪽 팔
  const ba = arm(p.ba1, p.ba2, -b.chest * 0.55);
  pen.limb(ba, b.limb, heavy ? [pal.top[1], '#cdb487'] : pal.deep ? [pal.top[1], pal.deep] : [pal.top[1], '#1a46b0'].map((c, i) => (i && alt ? '#8f1c33' : c)));
  hand(ba[2]);
  // 다리
  const bl = leg(p.bl1, p.bl2, -b.hip * 0.42);
  pen.limb(bl, b.leg, [look.palettes[0].leg[1], pal.leg[1]]); foot(bl, p.bl2);
  const fl = leg(p.fl1, p.fl2, b.hip * 0.42);
  pen.limb(fl, b.leg, pal.leg); foot(fl, p.fl2);

  // 몸통
  ctx.save();
  ctx.translate(hip[0], hip[1]); ctx.rotate(p.tor);
  const T = b.torso;
  if (heavy) {
    pen.shape((c) => { c.moveTo(-22, -T); c.bezierCurveTo(-46, -T + 18, -44, 10, -26, 13); c.lineTo(28, 13); c.bezierCurveTo(50, 8, 46, -T + 16, 20, -T); c.closePath(); }, pal.top[0], 4.5, { path: (c) => { c.moveTo(-50, -T); c.lineTo(-50, 20); c.lineTo(0, 20); c.bezierCurveTo(-30, 0, -28, -30, -14, -T); }, color: pal.top[1] });
    if (back) pen.detail((c) => { c.strokeStyle = pal.main; c.lineWidth = 7; c.beginPath(); c.moveTo(-42, -10); c.quadraticCurveTo(0, 0, 44, -10); c.moveTo(-18, -T + 4); c.lineTo(16, -14); c.moveTo(18, -T + 4); c.lineTo(-16, -14); c.stroke(); });
    else pen.shape((c) => { c.moveTo(-6, -T + 9); c.lineTo(24, -T + 9); c.bezierCurveTo(44, -26, 45, 6, 32, 16); c.lineTo(-10, 16); c.bezierCurveTo(-18, -4, -14, -30, -6, -T + 9); }, pal.main, 3.8, { path: (c) => { c.moveTo(-20, 20); c.lineTo(-20, -40); c.lineTo(-2, -40); c.bezierCurveTo(-10, -10, 6, 8, 40, 8); c.lineTo(40, 20); }, color: pal.dark });
    if (!back) pen.detail((c) => { // 앞치마의 밥그릇 무늬
      c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.4;
      c.beginPath(); c.arc(16, -17, 9, Math.PI, 0); c.fill(); c.stroke();
      c.beginPath(); c.arc(16, -16, 12, 0, Math.PI); c.closePath(); c.fillStyle = '#ffe07a'; c.fill(); c.stroke();
    });
  } else if (master) {
    // 여민 깃과 허리띠가 있는 긴 겉옷
    pen.shape((c) => { c.moveTo(-18, -T); c.bezierCurveTo(-34, -T + 14, -28, 0, -34, 24); c.lineTo(-4, 20); c.lineTo(34, 25); c.bezierCurveTo(28, -4, 32, -T + 12, 17, -T); c.closePath(); }, pal.top[0], 4.5, { path: (c) => { c.moveTo(-44, -T); c.lineTo(-44, 30); c.lineTo(-4, 30); c.bezierCurveTo(-16, 0, -14, -30, -8, -T); }, color: pal.top[1] });
    pen.detail((c) => {
      c.lineCap = 'butt'; c.strokeStyle = pal.main; c.lineWidth = 13; c.beginPath(); c.moveTo(-28, -7); c.lineTo(28, -7); c.stroke();
      c.strokeStyle = INK; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-28, -14); c.lineTo(28, -14); c.moveTo(-28, 0); c.lineTo(28, 0); c.stroke();
      if (back) { c.translate(0, -31); drawLeaf(new Pen(c), 0.5); } else { c.lineJoin = 'round'; c.beginPath(); c.moveTo(-10, -T); c.lineTo(14, -17); c.moveTo(20, -T); c.lineTo(6, -28); c.strokeStyle = INK; c.lineWidth = 11; c.stroke(); c.strokeStyle = pal.trim; c.lineWidth = 6; c.stroke(); }
    });
  } else if (king) {
    // 금빛 단을 두른 긴 제복
    pen.shape((c) => { c.moveTo(-19, -T); c.bezierCurveTo(-35, -T + 14, -27, 0, -31, 22); c.lineTo(-2, 17); c.lineTo(31, 23); c.bezierCurveTo(28, -4, 33, -T + 12, 17, -T); c.closePath(); }, pal.top[0], 4.5, { path: (c) => { c.moveTo(-42, -T); c.lineTo(-42, 28); c.lineTo(-4, 28); c.bezierCurveTo(-16, 0, -14, -30, -8, -T); }, color: pal.top[1] });
    pen.detail((c) => {
      c.lineCap = 'butt'; c.lineJoin = 'round';
      for (const [lw, col] of [[10, INK], [5.5, pal.trim]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(-28, -3); c.lineTo(29, -3); c.stroke(); }
      c.strokeStyle = pal.trim; c.lineWidth = 5; c.beginPath(); c.moveTo(-29, 17); c.lineTo(-2, 12); c.lineTo(29, 18); c.stroke(); // 옷단
      if (!back) for (const y of [-34, -19]) for (const x of [-2, 19]) { c.fillStyle = pal.trim; c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.arc(x, y, 3.6, 0, 7); c.fill(); c.stroke(); }
    });
  } else if (pro) {
    // 점퍼: 옆줄, 깃, 가슴과 등의 커서 무늬
    pen.shape((c) => { c.moveTo(-18, -T); c.bezierCurveTo(-33, -T + 14, -26, 0, -24, 13); c.lineTo(25, 13); c.bezierCurveTo(28, -8, 31, -T + 12, 17, -T); c.closePath(); }, pal.top[0], 4.5, { path: (c) => { c.moveTo(-40, -T); c.lineTo(-40, 20); c.lineTo(-2, 20); c.bezierCurveTo(-16, 0, -14, -30, -8, -T); }, color: pal.top[1] });
    pen.detail((c) => {
      c.strokeStyle = pal.trim; c.lineWidth = 6; c.lineCap = 'butt';
      c.beginPath(); c.moveTo(-21, -T + 16); c.quadraticCurveTo(-19, -10, -18, 11); if (back) { c.moveTo(22, -T + 16); c.quadraticCurveTo(20, -10, 19, 11); } c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(-24, 9); c.lineTo(25, 9); c.stroke();
      if (back) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, -36); c.lineTo(-9, -5); c.lineTo(-2, -12); c.lineTo(12, -13); c.closePath(); c.fill(); c.stroke(); } else {
        c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.6; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(6, -30); c.lineTo(6, -9); c.lineTo(11, -14); c.lineTo(21, -15); c.closePath(); c.fill(); c.stroke();
      }
    });
    pen.shape((c) => { c.moveTo(-14, -T - 1); c.lineTo(19, -T - 1); c.lineTo(back ? 14 : 11, -T + (back ? 7 : 13)); c.lineTo(back ? -10 : 2, -T + 7); c.closePath(); }, pal.trim, 3.6);
  } else {
    pen.shape((c) => { c.moveTo(-19, -T); c.bezierCurveTo(-34, -T + 14, -27, 0, -25, 13); c.lineTo(25, 13); c.bezierCurveTo(30, -8, 32, -T + 12, 17, -T); c.closePath(); }, pal.top[0], 4.5, { path: (c) => { c.moveTo(-40, -T); c.lineTo(-40, 20); c.lineTo(0, 20); c.bezierCurveTo(-16, 0, -14, -30, -8, -T); }, color: pal.top[1] });
    if (rookie) pen.detail((c) => {
      c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-25, 6); c.lineTo(26, 6); c.stroke();
      if (!back) { c.fillStyle = '#fff'; c.beginPath(); c.arc(11, -16, 9, 0, 7); c.fill(); c.stroke(); c.fillStyle = pal.trim; c.beginPath(); c.arc(11, -16, 4, 0, 7); c.fill(); }
    });
    else if (maker) { if (!back) pen.detail((c) => { // 후드티의 꺾쇠 무늬
      c.lineCap = 'round'; c.lineJoin = 'round'; for (const [lw, col] of [[8, INK], [4, pal.trim]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(4, -26); c.lineTo(-3, -18); c.lineTo(4, -10); c.moveTo(18, -26); c.lineTo(25, -18); c.lineTo(18, -10); c.moveTo(13, -28); c.lineTo(9, -8); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(-25, 6); c.lineTo(26, 6); c.stroke();
    }); }
    else if (!back) pen.detail((c) => {
      c.strokeStyle = INK; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(2, -4); c.lineTo(24, -6); c.moveTo(-25, 6); c.lineTo(26, 6); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -T + 6); c.lineTo(5, -T + 22); c.moveTo(17, -T + 6); c.lineTo(18, -T + 19); c.stroke();
      c.fillStyle = pal.trim; c.beginPath(); c.moveTo(9, -22); c.lineTo(21, -17); c.lineTo(9, -11); c.closePath(); c.fill();
    });
    if (back) pen.shape((c) => { c.moveTo(-24, -T + 2); c.lineTo(24, -T + 2); c.quadraticCurveTo(18, -T + 34, 0, -T + 36); c.quadraticCurveTo(-18, -T + 34, -24, -T + 2); }, pal.top[1], 4); // 등 뒤의 후드
    else pen.shape((c) => c.ellipse(-3, -T + 2, 25, 11, -0.1, 0, 7), pal.top[1], 4);
  }
  ctx.restore();
  if (king) { // 뒷모습은 망토가 몸을 덮고, 그 위에 흰 털깃을 두른다
    if (back) cape();
    ctx.save(); ctx.translate(hip[0], hip[1]); ctx.rotate(p.tor);
    for (const [x, y] of [[-24, 5], [22, 6], [-12, 1], [11, 3], [-1, 6]]) pen.shape((c) => c.arc(x, -T + y, 11, 0, 7), '#fffaf0', 3.8);
    pen.detail((c) => { c.fillStyle = '#fffaf0'; c.beginPath(); c.ellipse(-1, -T + 4, 24, 8, 0, 0, 7); c.fill(); });
    ctx.restore();
  }

  // 머리
  ctx.save();
  ctx.translate(neck[0] + Math.sin(p.tor + p.hd) * 38, neck[1] - Math.cos(p.tor + p.hd) * 38);
  ctx.rotate((p.tor * 0.35 + p.hd));
  ctx.scale(b.head * 0.96, b.head * 0.96);
  drawHead(ctx, f.ch, alt, face, flat, grow);
  ctx.restore();

  // 앞쪽 팔과 손에 든 것
  const fa = arm(p.fa1, p.fa2, b.chest * 0.42);
  const h = fa[2];
  const tool = (fn, a, dx = 0, dy = 0) => { ctx.save(); ctx.translate(h[0], h[1]); ctx.rotate(a); ctx.translate(dx, dy); fn(); ctx.restore(); };
  const dir = Math.PI - p.fa2; // 팔뚝이 가리키는 쪽으로 도구를 세운다
  if (heavy) {
    if (f.st === 'counter' || f.st === 'riposte') { pen.limb(fa, b.limb, sleeve); tool(() => drawLid(pen), 0, 20, -6); hand(h); } else if (f.st === 'shot' && f.t < COMMON.shot.s) {
      tool(() => drawDumpling(pen, 1), 0, 0, -12); pen.limb(fa, b.limb, sleeve); hand(h);
    } else {
      const big = f.st === 'ult' ? 1.5 : f.st === 'dash' && f.step === 3 ? 1.25 : 1;
      tool(() => drawSpoon(pen, big), dir + p.pr * 0.6); pen.limb(fa, b.limb, sleeve); hand(h);
    }
  } else if (rookie) {
    if (f.st === 'counter' || f.st === 'riposte') { pen.limb(fa, b.limb, sleeve); tool(() => drawBook(pen, pal.main), 0.08, 14, -8); } else {
      if (f.st === 'shot') { if (f.t < COMMON.shot.s) tool(() => drawEgg(pen), 0, 0, -20); } else tool(() => drawHammer(pen, f.st === 'ult' ? 1.45 : f.st === 'dash' && f.step === 3 ? 1.25 : 0.95), dir + p.pr * 0.6);
      pen.limb(fa, b.limb, sleeve);
    }
    hand(h);
  } else if (maker) {
    if (f.st === 'counter' || f.st === 'riposte') { pen.limb(fa, b.limb, sleeve); tool(() => drawFirewall(pen), 0.06, 14, -8); } else {
      if (f.st === 'shot') { if (f.t < COMMON.shot.s) tool(() => drawBug(pen, 0.85), 0, 0, -20); } else tool(() => drawWrench(pen, f.st === 'ult' ? 1.4 : f.st === 'dash' && f.step === 3 ? 1.25 : 0.95), dir + p.pr * 0.6);
      pen.limb(fa, b.limb, sleeve);
    }
    hand(h);
  } else if (king) {
    if (f.st === 'counter' || f.st === 'riposte') { pen.limb(fa, b.limb, sleeve); tool(() => drawBoard(pen, pal.main), 0.06, 14, -8); } else {
      if (f.st === 'shot') { if (f.t < COMMON.shot.s) tool(() => drawPiece(pen, 'pawn', '#f6f8ff', pal.main, 0.8), 0, 0, -4); } else tool(() => drawScepter(pen, pal.main, f.st === 'ult' ? 1.35 : f.st === 'dash' && f.step === 3 ? 1.2 : 0.95), dir + p.pr * 0.6);
      pen.limb(fa, b.limb, sleeve);
    }
    hand(h);
  } else if (master) {
    const wide = f.st === 'counter' || f.st === 'riposte'; const ult = f.st === 'ult';
    if (f.st === 'shot') { if (f.t < COMMON.shot.s) tool(() => drawLeaf(pen, 0.9), 0, 0, -20); } else if (wide) tool(() => drawFan(pen, pal.main, 1.05, 1.25), 0.5, 8, 4);
    else tool(() => drawFan(pen, pal.main, ult ? 1.55 : 1, ult || (f.st === 'dash' && f.step === 3) || f.st === 'win' ? 1.05 : 0), dir + p.pr * 0.5);
    pen.limb(fa, b.limb, sleeve); hand(h);
  } else if (pro) {
    pen.limb(fa, b.limb, sleeve);
    if (f.st === 'counter' || f.st === 'riposte') tool(() => drawMonitor(pen, pal.main), 0.06, 14, -8);
    else if (f.st === 'dash' && f.step === 3) tool(() => drawKeyboard(pen, pal.main), dir + p.pr, 0, -40);
    else if (f.st === 'shot') { if (f.t < COMMON.shot.s) tool(() => drawPing(pen, pal.main), 0, 0, -20); } else tool(() => drawMouse(pen, pal.main), dir - Math.PI / 2, 14, 0);
    hand(h);
  } else {
    pen.limb(fa, b.limb, sleeve);
    if (f.st === 'counter' || f.st === 'riposte') tool(() => drawKeyboard(pen, pal.trim), 0.1, 14, -8);
    else if (f.st === 'dash' && f.step === 3) tool(() => drawKeyboard(pen, pal.trim), dir + p.pr, 0, -40);
    else if (f.st === 'dash') tool(() => drawMouse(pen, pal.trim), dir - Math.PI / 2, 14, 0);
    else if (f.st === 'shot' && f.t < COMMON.shot.s) tool(() => drawCan(pen, pal), 0, 0, -16);
    hand(h, f.st === 'dash' ? 13 : 11.5);
  }
  ctx.restore();
}

export function drawCan(pen, pal) {
  pen.shape((c) => c.roundRect(-11, -19, 22, 38, 5), pal.trim, 4, { path: (c) => c.rect(2, -20, 12, 42), color: 'rgba(0,0,0,.18)' });
  pen.detail((c) => { c.fillStyle = '#dfe5f2'; c.fillRect(-11, -19, 22, 6); c.fillRect(-11, 13, 22, 6); c.fillStyle = INK; c.beginPath(); c.moveTo(3, -10); c.lineTo(-6, 3); c.lineTo(0, 3); c.lineTo(-3, 11); c.lineTo(6, -2); c.lineTo(0, -2); c.closePath(); c.fill(); });
}

export function drawDumpling(pen, k = 1) {
  pen.shape((c) => { c.moveTo(-24 * k, 8 * k); c.bezierCurveTo(-26 * k, -22 * k, 26 * k, -22 * k, 24 * k, 8 * k); c.bezierCurveTo(14 * k, 18 * k, -14 * k, 18 * k, -24 * k, 8 * k); }, '#fff6e2', 4.2, { path: (c) => { c.moveTo(-26 * k, 6 * k); c.bezierCurveTo(-8 * k, 14 * k, 14 * k, 12 * k, 26 * k, 2 * k); c.lineTo(26 * k, 24 * k); c.lineTo(-26 * k, 24 * k); }, color: '#ecd2a4' });
  pen.detail((c) => { c.strokeStyle = INK; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); for (const x of [-10, 0, 10]) { c.moveTo(x * k, -13 * k); c.lineTo(x * 0.7 * k, -4 * k); } c.stroke(); });
}

export function drawBowl(ctx, r, flat) {
  const pen = new Pen(ctx, flat);
  pen.shape((c) => c.roundRect(-r * 0.4, -r * 0.1, r * 0.8, r * 0.16, 8), '#c9402f', 7);
  pen.shape((c) => { c.moveTo(-r, -r * 0.82); c.bezierCurveTo(-r * 0.92, -r * 0.1, -r * 0.5, -r * 0.04, 0, -r * 0.04); c.bezierCurveTo(r * 0.5, -r * 0.04, r * 0.92, -r * 0.1, r, -r * 0.82); c.closePath(); }, '#e9503b', 7, { path: (c) => { c.moveTo(-r * 1.1, -r * 0.9); c.bezierCurveTo(-r * 0.7, 0, 0, -r * 0.1, r, -r * 0.2); c.lineTo(r, 0); c.lineTo(-r * 1.1, 0); }, color: '#b8352a' });
  pen.detail((c) => { c.strokeStyle = '#ffd98a'; c.lineWidth = r * 0.06; c.beginPath(); for (let i = -4; i <= 4; i++) { const x = i * r * 0.19; c.moveTo(x, -r * 0.6); c.lineTo(x + r * 0.08, -r * 0.5); c.lineTo(x, -r * 0.4); } c.stroke(); });
  pen.shape((c) => c.ellipse(0, -r * 0.82, r, r * 0.22, 0, 0, 7), '#fff0d6', 7);
  pen.shape((c) => c.ellipse(0, -r * 0.8, r * 0.86, r * 0.16, 0, 0, 7), '#ffb648', 3);
  pen.detail((c) => {
    c.fillStyle = '#5fbf4a';
    for (const [x, y] of [[-0.5, -0.8], [-0.1, -0.74], [0.3, -0.84], [0.56, -0.77]]) { c.beginPath(); c.ellipse(x * r, y * r, r * 0.07, r * 0.035, 0.3, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0.12 * r, -0.86 * r, r * 0.2, r * 0.09, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ff9d2e'; c.beginPath(); c.ellipse(0.12 * r, -0.88 * r, r * 0.09, r * 0.05, 0, 0, 7); c.fill();
  });
}
