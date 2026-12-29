// 탑뷰 전투 계산. 화면, 소리, DOM, 현재 시각, Math.random을 쓰지 않는다.
// 상태는 복사 가능한 값뿐이고, 같은 시작값과 입력이면 항상 같은 결과가 나온다.
// (실행 환경마다 값이 다를 수 있는 삼각함수 대신 사칙연산과 제곱근만 쓴다)
import { COMMON, FIGHTERS } from './fighters.js';

export const RULES = 2; // 수치나 규칙을 바꾸면 올린다. 1은 옆면 버전이다.
export const FPS = 60;
export const AW = 1440;
export const AH = 890;
export const BODY = 40;
export const MAX_HP = 1000;
export const MAX_GAUGE = 1000;
export const ROUND_FRAMES = 60 * FPS;
export const CUTIN = 48;
export const EVENT_LIFE = 150;
export const SPEED = 6;
export const BTN = { MOVE: 1, STOP: 2, DASH: 8, SHOT: 16, COUNTER: 32, EVADE: 64, ULT: 128 };

const SKILLS = [BTN.ULT, BTN.EVADE, BTN.COUNTER, BTN.DASH, BTN.SHOT];
const BUFFER = 9;
const SCALE = [1, 1, 1, 0.8, 0.65, 0.5, 0.4];
const GRAVITY = 0.8;
const LEN = { intro1: 170, intro: 105, ko: 120, time: 80, win: 130 };

// 한 프레임의 명령 = 버튼 비트 + 마우스가 가리킨 월드 좌표. 누르지 않은 프레임은 0이다.
export function command(bits, x = 0, y = 0) {
  if (!bits) return 0;
  const q = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
  return bits + 256 * (q(x, AW) + 2048 * q(y, AH));
}
export const readCommand = (v) => { const p = Math.floor(v / 256); return { bits: v % 256, x: p % 2048, y: Math.floor(p / 2048) }; };

export const dist = (a, b) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);

function newFighter(ch, side) {
  return {
    ch, x: side ? AW / 2 + 320 : AW / 2 - 320, y: AH / 2, z: 0, vx: 0, vy: 0, vz: 0,
    dx: side ? -1 : 1, dy: 0, face: side ? -1 : 1, mv: 0, tx: 0, ty: 0,
    hp: MAX_HP, gauge: 0, cd: [0, 0, 0, 0], // 돌진 Q, 원거리 W, 반격 E, 회피 F
    st: 'idle', t: 0, pst: 'idle', pt: 0,
    step: 0, hit: 0, stun: 0, inv: 0, combo: 0, ux: 0, uy: 0, up: 0, sc: 1,
    buf: 0, bufT: 0, bx: 0, by: 0,
  };
}

// flip이면 1P가 오른쪽, 2P가 왼쪽에서 시작한다. 아닐 때는 값을 두지 않아 예전 기록과 확인값이 같다
export function createState({ seed = 1, chars = ['hanpan', 'dugeureut'], flip = false } = {}) {
  const s = {
    frame: 0, seed: seed >>> 0, eid: 0, pid: 0,
    phase: 'intro', pt: 0, round: 1, timer: ROUND_FRAMES,
    wins: [0, 0], rounds: [], extra: 0, last: -2, result: -2, // -2 미정, -1 무승부, 0·1 승자
    stop: 0, cut: null,
    f: [newFighter(chars[0], flip ? 1 : 0), newFighter(chars[1], flip ? 0 : 1)],
    proj: [], ev: [],
    ...(flip ? { flip: 1 } : {}),
  };
  emit(s, 'round', { v: 1 });
  return s;
}

export function clone(s) {
  return {
    ...s,
    wins: s.wins.slice(), rounds: s.rounds.slice(), cut: s.cut ? { ...s.cut } : null,
    f: s.f.map((f) => ({ ...f, cd: f.cd.slice() })),
    proj: s.proj.map((p) => ({ ...p })), ev: s.ev.map((e) => ({ ...e })),
  };
}

// 상태 확인값(FNV-1a). 리플레이가 원래 경기와 같은지 견줄 때 쓴다.
export function hash(s) {
  const text = JSON.stringify(s);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

function emit(s, k, data) {
  s.eid++;
  let r = Math.imul(s.eid ^ s.seed, 0x9e3779b1);
  r = Math.imul(r ^ (r >>> 15), 0x85ebca6b);
  s.ev.push({ k, f: s.frame, r: (r ^ (r >>> 13)) >>> 0, ...data });
}

function set(f, st) { f.pst = f.st; f.pt = f.t; f.st = st; f.t = 0; f.hit = 0; }
const other = (i) => 1 - i;

function look(f, x, y) {
  const dx = x - f.x; const dy = y - f.y; const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1) return;
  f.dx = dx / d; f.dy = dy / d;
  if (Math.abs(f.dx) > 0.12) f.face = f.dx > 0 ? 1 : -1;
}

// 필드 밖으로 나가지 않게 한다. 가장자리에 닿았으면 true
function settle(f, r = BODY) {
  const x = Math.max(r, Math.min(AW - r, f.x)); const y = Math.max(r, Math.min(AH - r, f.y));
  const hit = x !== f.x || y !== f.y;
  f.x = x; f.y = y;
  return hit;
}

// 지금 동작이 준비·공격·빈틈 중 어디인지
export function stage(f) {
  if (f.st === 'dash') { const m = COMMON.dash.steps[f.step - 1]; return f.t < m.s ? 'ready' : f.t < m.s + m.a && !f.hit ? 'active' : 'recover'; }
  if (f.st === 'shot') return f.t < COMMON.shot.s ? 'ready' : 'recover';
  if (f.st === 'counter') return f.t < COMMON.counter.win ? 'active' : 'recover';
  if (f.st === 'riposte') return f.t < 7 ? 'ready' : 'recover';
  if (f.st === 'evade') return f.t < COMMON.evade.inv ? 'active' : 'recover';
  if (f.st === 'ult') return ['ready', 'active', 'recover'][f.up];
  return '';
}

const dodging = (f) => f.st === 'evade' && f.t < COMMON.evade.inv;
export const invulnerable = (f) => f.inv > 0 || ['launch', 'down', 'getup', 'grab'].includes(f.st) || (f.st === 'ult' && f.up < 2) || dodging(f);

// 차례로 떨어지는 필살기의 n번째 자리
export const beatSpot = (f, u, n) => ({ x: f.x + f.dx * (u.first + u.space * n), y: f.y + f.dy * (u.first + u.space * n), r: n === u.count - 1 ? u.last : u.radius });

// 공격 범위. 자세히 보기도 이 값을 그린다. { x, y, r, dot } dot은 앞쪽으로 제한하는 정도
export function hitArea(f) {
  if (stage(f) !== 'active') return null;
  if (f.st === 'dash') return { x: f.x, y: f.y, r: COMMON.dash.steps[f.step - 1].reach, dot: 0.2 };
  if (f.st === 'ult') {
    const u = FIGHTERS[f.ch].ult;
    if (u.kind === 'march') { const n = Math.floor(f.t / u.gap); return n < u.count && f.t % u.gap < 3 ? { ...beatSpot(f, u, n), dot: -1 } : null; }
    if (u.kind === 'spin') return { x: f.x, y: f.y, r: u.reach, dot: -1 };
    if (u.kind === 'fan') return { x: f.x, y: f.y, r: u.range, dot: u.dot };
    return u.kind === 'chair' ? { x: f.x, y: f.y, r: u.reach, dot: -1 } : { x: f.ux, y: f.uy, r: u.radius, dot: -1 };
  }
  return null;
}

const gain = (f, n) => { f.gauge = Math.min(MAX_GAUGE, f.gauge + Math.round(n)); };

function damage(s, ai, m, nx, ny, h = 70) {
  const a = s.f[ai]; const v = s.f[other(ai)];
  const pun = stage(v) === 'recover' ? 1 : 0;
  const dmg = Math.round(m.dmg * (m.scale ?? SCALE[Math.min(v.combo, SCALE.length - 1)]));
  v.hp = Math.max(0, v.hp - dmg); v.combo++;
  if (m.kind !== 'ult') gain(a, dmg * 1.25);
  gain(v, dmg);
  const dead = v.hp <= 0;
  v.mv = 0;
  if (m.hold) set(v, 'grab');
  else if (m.launch || dead) { set(v, 'launch'); v.vx = nx * m.kb * (dead ? 1.3 : 1); v.vy = ny * m.kb * (dead ? 1.3 : 1); v.vz = Math.max(m.launch || 0, dead ? 11 : 0); } else { set(v, 'hurt'); v.stun = m.stun; v.vx = nx * m.kb; v.vy = ny * m.kb; }
  if (Math.abs(nx) > 0.12 && !m.hold) v.face = nx > 0 ? -1 : 1;
  s.stop = Math.max(s.stop, m.stop);
  emit(s, 'hit', { x: v.x - nx * 24, y: v.y - ny * 10, h, who: ai, v: dmg, kind: m.kind, w: m.w || 1, d: nx >= 0 ? 1 : -1, pun, n: v.combo });
}

function startDash(s, f, i, n) {
  look(f, f.bx, f.by);
  set(f, 'dash'); f.step = n; f.bufT = 0; f.vx = 0; f.vy = 0;
  if (n === 1) f.cd[0] = COMMON.dash.cd;
  emit(s, 'dash', { x: f.x, y: f.y, who: i, d: f.face, nx: f.dx, ny: f.dy, v: n });
}

function trySkill(s, i) {
  const f = s.f[i];
  if (f.bufT <= 0) return false;
  const b = f.buf;
  if (b === BTN.DASH && !f.cd[0]) { startDash(s, f, i, 1); return true; }
  if (b === BTN.SHOT && !f.cd[1]) { look(f, f.bx, f.by); set(f, 'shot'); f.cd[1] = COMMON.shot.cd; } else if (b === BTN.COUNTER && !f.cd[2]) {
    look(f, f.bx, f.by); set(f, 'counter'); f.cd[2] = COMMON.counter.cd; emit(s, 'guard', { x: f.x, y: f.y, who: i });
  } else if (b === BTN.EVADE && !f.cd[3]) {
    look(f, f.bx, f.by); set(f, 'evade'); f.cd[3] = COMMON.evade.cd; emit(s, 'evade', { x: f.x, y: f.y, who: i, d: f.face, nx: f.dx, ny: f.dy });
  } else if (b === BTN.ULT && f.gauge >= MAX_GAUGE && !s.cut) {
    const u = FIGHTERS[f.ch].ult;
    look(f, f.bx, f.by); set(f, 'ult'); f.gauge = 0; f.up = 0; f.step = 0;
    const d = Math.min(u.range, Math.sqrt((f.bx - f.x) ** 2 + (f.by - f.y) ** 2));
    f.ux = f.x + f.dx * d; f.uy = f.y + f.dy * d;
    s.cut = { who: i, t: 0 }; emit(s, 'cutin', { x: f.x, y: f.y, who: i });
  } else return false;
  f.bufT = 0; f.vx = 0; f.vy = 0;
  return true;
}

const neutral = (f) => { set(f, 'idle'); f.vx = 0; f.vy = 0; };

function order(f, c) {
  if (!c.bits) return;
  if (c.bits & BTN.MOVE) { f.mv = 1; f.tx = Math.max(BODY, Math.min(AW - BODY, c.x)); f.ty = Math.max(BODY, Math.min(AH - BODY, c.y)); }
  if (c.bits & BTN.STOP) f.mv = 0;
  for (const b of SKILLS) if (c.bits & b) { f.buf = b; f.bufT = BUFFER; f.bx = c.x; f.by = c.y; break; }
}

function walk(f) {
  const d = Math.sqrt((f.tx - f.x) ** 2 + (f.ty - f.y) ** 2);
  if (!f.mv || d < SPEED) { f.mv = 0; if (f.st !== 'idle') set(f, 'idle'); return; }
  look(f, f.tx, f.ty);
  if (f.st !== 'walk') set(f, 'walk');
  f.x += f.dx * SPEED; f.y += f.dy * SPEED;
  settle(f);
}

function updateFighter(s, i) {
  const f = s.f[i]; const o = s.f[other(i)];
  f.t++; f.pt++;
  for (let k = 0; k < 4; k++) if (f.cd[k] > 0) f.cd[k]--;
  if (f.inv > 0) f.inv--;
  switch (f.st) {
    case 'idle': case 'walk':
      f.combo = 0;
      if (!trySkill(s, i)) walk(f);
      break;
    case 'dash': {
      const m = COMMON.dash.steps[f.step - 1]; const st = stage(f);
      if (st === 'active') { f.vx = f.dx * m.v; f.vy = f.dy * m.v; } else { f.vx *= 0.75; f.vy *= 0.75; }
      if (f.hit && f.bufT > 0 && f.t - f.hit >= 3 && f.step < 3) {
        if (f.buf === BTN.DASH) { startDash(s, f, i, f.step + 1); break; }
        if (trySkill(s, i)) break;
      }
      if (f.t >= m.s + m.a + m.r || (f.hit && f.t >= f.hit + m.r)) neutral(f);
      break;
    }
    case 'shot': {
      const m = COMMON.shot;
      if (f.t === m.s) {
        s.pid++;
        const x = f.x + f.dx * 52; const y = f.y + f.dy * 52;
        s.proj.push({ id: s.pid, o: i, by: i, x, y, vx: f.dx * m.v, vy: f.dy * m.v, dmg: m.dmg, ch: f.ch, t: 0, ref: 0 });
        emit(s, 'shot', { x, y, who: i, d: f.face });
      }
      if (f.t >= m.s + m.r) neutral(f);
      break;
    }
    case 'counter': if (f.t >= COMMON.counter.win + COMMON.counter.r) neutral(f); break;
    case 'riposte':
      if (f.t === 7 && !f.step && o.st === 'hurt' && dist(f, o) < 260) {
        const m = COMMON.counter; look(f, o.x, o.y);
        damage(s, i, { dmg: m.dmg, kb: 11, launch: 9, stop: m.stop, kind: 'counter', w: 3 }, f.dx, f.dy);
      }
      if (f.t >= 22) neutral(f);
      break;
    case 'evade':
      if (f.t <= COMMON.evade.inv) { f.vx = f.dx * COMMON.evade.v; f.vy = f.dy * COMMON.evade.v; } else { f.vx *= 0.6; f.vy *= 0.6; }
      if (f.t >= COMMON.evade.inv + COMMON.evade.r) neutral(f);
      break;
    case 'ult': updateUlt(s, i); break;
    case 'hurt': f.vx *= 0.86; f.vy *= 0.86; if (f.t >= f.stun) neutral(f); break;
    case 'launch':
      f.vz -= GRAVITY; f.z += f.vz;
      if (f.z <= 0) { f.z = 0; f.vz = 0; set(f, 'down'); emit(s, 'fall', { x: f.x, y: f.y, who: i }); }
      break;
    case 'down': f.vx *= 0.8; f.vy *= 0.8; if (f.hp > 0 && f.t >= 22) set(f, 'getup'); break;
    case 'getup': f.vx = 0; f.vy = 0; if (f.t >= 14) { f.combo = 0; f.inv = 30; neutral(f); } break;
    default: break; // grab, win, lose
  }
  if (!['idle', 'walk', 'grab', 'ult', 'win', 'lose'].includes(f.st)) {
    f.x += f.vx; f.y += f.vy;
    if (settle(f) && f.st === 'launch') { f.vx *= 0.4; f.vy *= 0.4; }
  }
  if (f.bufT > 0) f.bufT--;
}

function updateUlt(s, i) {
  const f = s.f[i]; const o = s.f[other(i)]; const u = FIGHTERS[f.ch].ult;
  if (u.kind === 'chair') {
    if (f.up === 0) { if (f.t >= u.s) { f.up = 1; f.t = 0; emit(s, 'chair', { x: f.x, y: f.y, who: i, d: f.face }); } } else if (f.up === 1) {
      f.x += f.dx * u.v; f.y += f.dy * u.v;
      const blocked = settle(f, f.step ? 74 : BODY + 6);
      if (blocked || f.t * u.v >= u.range) {
        const caught = f.step;
        f.up = 2; f.t = 0;
        if (caught) {
          o.x = f.x + f.dx * 60; o.y = f.y + f.dy * 60; o.z = 0; settle(o);
          damage(s, i, { dmg: u.dmg2, kb: 7, launch: 10, stop: 18, kind: 'ult', w: 4, scale: f.sc }, -f.dx, -f.dy);
        }
        emit(s, 'crash', { x: f.x + f.dx * 60, y: f.y + f.dy * 60, who: i, v: caught, nx: f.dx, ny: f.dy });
      }
    } else if (f.t >= u.r) neutral(f);
  } else if (u.kind === 'march') {
    if (f.up === 0 && f.t >= u.s) { f.up = 1; f.t = 0; }
    if (f.up === 1) {
      const n = Math.floor(f.t / u.gap);
      if (n < u.count) { if (f.t % u.gap === 0) { const p = beatSpot(f, u, n); emit(s, 'beat', { x: p.x, y: p.y, who: i, v: n + 1, last: n === u.count - 1 ? 1 : 0 }); } } else { f.up = 2; f.t = 0; }
    } else if (f.up === 2 && f.t >= u.r) neutral(f);
  } else if (u.kind === 'spin') {
    if (f.up === 0) { if (f.t >= u.s) { f.up = 1; f.t = 0; emit(s, 'spin', { x: f.x, y: f.y, who: i }); } } else if (f.up === 1) { f.x += f.dx * u.v; f.y += f.dy * u.v; settle(f); if (f.t >= u.a) { f.up = 2; f.t = 0; } } else if (f.t >= u.r) neutral(f);
  } else if (u.kind === 'fan') {
    if (f.up === 0) { if (f.t >= u.s) { f.up = 1; f.t = 0; emit(s, 'gust', { x: f.x, y: f.y, who: i, nx: f.dx, ny: f.dy }); } } else if (f.up === 1) { if (f.t >= u.a) { f.up = 2; f.t = 0; } } else if (f.t >= u.r) neutral(f);
  } else if (f.up === 0) {
    if (f.t >= u.slam) { f.up = 1; emit(s, 'slam', { x: f.ux, y: f.uy, who: i, v: 1 }); }
  } else if (f.up === 1) { f.up = 2; f.t = 0; } else if (f.t >= u.r) neutral(f);
}

// 0 안 닿음, 1 맞음, 2 반격당함, 3 피함
function contact(a, v) {
  if (v.hp <= 0 || a.hit) return 0;
  const h = hitArea(a);
  if (!h) return 0;
  const dx = v.x - h.x; const dy = v.y - h.y; const d = Math.sqrt(dx * dx + dy * dy);
  if (d > h.r || (h.dot > 0 && d > 74 && (dx * a.dx + dy * a.dy) / d < h.dot)) return 0;
  if (dodging(v)) return 3;
  if (invulnerable(v)) return 0;
  return a.st !== 'ult' && v.st === 'counter' && v.t < COMMON.counter.win ? 2 : 1;
}

function dodge(s, vi) {
  const v = s.f[vi];
  if (v.st !== 'evade' || v.hit) return;
  v.hit = 1; gain(v, 60); emit(s, 'dodge', { x: v.x, y: v.y, who: vi });
}

function melee(s) {
  // 두 결과를 먼저 구하고 나서 적용하므로 자리 순서가 유불리를 만들지 않는다
  const res = s.f.map((f, i) => contact(f, s.f[other(i)]));
  const was = s.f.map((f) => ({ st: f.st, step: f.step, dx: f.dx, dy: f.dy }));
  for (const i of s.frame & 1 ? [1, 0] : [0, 1]) {
    if (!res[i]) continue;
    const f = s.f[i]; const o = s.f[other(i)]; const w = was[i];
    if (res[i] === 3) { dodge(s, other(i)); continue; }
    if (w.st === 'dash') {
      if (res[i] === 2) {
        set(o, 'riposte'); o.step = 0; look(o, f.x, f.y);
        set(f, 'hurt'); f.stun = 40; f.vx = 0; f.vy = 0; f.mv = 0;
        s.stop = Math.max(s.stop, 12); gain(o, 80);
        emit(s, 'counter', { x: (f.x + o.x) / 2, y: (f.y + o.y) / 2, who: other(i) });
      } else {
        damage(s, i, { ...COMMON.dash.steps[w.step - 1], kind: 'dash', w: w.step }, w.dx, w.dy);
        if (f.st === 'dash') { f.hit = f.t; f.vx = 0; f.vy = 0; }
      }
    } else {
      const u = FIGHTERS[f.ch].ult; const at = hitArea(f) || { x: f.ux, y: f.uy }; f.hit = 1;
      if (u.kind === 'chair') {
        f.sc = SCALE[Math.min(o.combo, SCALE.length - 1)];
        damage(s, i, { dmg: u.dmg1, stop: 8, kind: 'ult', w: 3, hold: 1 }, w.dx, w.dy); f.step = 1;
      } else {
        const dx = o.x - at.x; const dy = o.y - at.y; const d = Math.sqrt(dx * dx + dy * dy) || 1;
        damage(s, i, { dmg: u.dmg, kb: 7, launch: 11, stop: 18, kind: 'ult', w: 4 }, dx / d, dy / d);
        const before = f.hp; f.hp = Math.min(MAX_HP, f.hp + (u.heal || 0));
        if (f.hp > before) emit(s, 'heal', { x: f.x, y: f.y, who: i, v: f.hp - before });
      }
    }
  }
  s.f.forEach((f, i) => { const o = s.f[other(i)]; if (f.st === 'ult' && f.up === 1 && f.step && o.st === 'grab') { o.x = f.x + f.dx * 62; o.y = f.y + f.dy * 62; o.z = 22; o.face = -f.face; } });
}

function projectiles(s) {
  const m = COMMON.shot; const gone = new Set();
  for (const p of s.proj) { p.t++; p.x += p.vx; p.y += p.vy; }
  for (const a of s.proj) for (const b of s.proj) if (a.o === 0 && b.o === 1 && !gone.has(a) && !gone.has(b) && dist(a, b) < 46) { gone.add(a); gone.add(b); emit(s, 'clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); }
  for (const p of s.proj) {
    if (gone.has(p)) continue;
    const wall = p.x < 10 || p.x > AW - 10 || p.y < 10 || p.y > AH - 10;
    if (wall || p.t * m.v > m.range) { gone.add(p); emit(s, 'pop', { x: p.x, y: p.y, v: wall ? 1 : 0 }); continue; }
    const vi = other(p.o); const v = s.f[vi];
    if (v.hp <= 0 || dist(p, v) > m.size) continue;
    if (dodging(v)) { dodge(s, vi); continue; }
    if (invulnerable(v)) continue;
    const n = Math.sqrt(p.vx * p.vx + p.vy * p.vy); const nx = p.vx / n; const ny = p.vy / n;
    if (v.st === 'counter' && v.t < COMMON.counter.win) {
      const k = COMMON.counter; const foe = s.f[p.o];
      set(v, 'riposte'); v.step = 1; look(v, foe.x, foe.y);
      p.o = vi; p.vx = v.dx * m.v * k.reflect; p.vy = v.dy * m.v * k.reflect; p.dmg = k.dmg; p.ref++; p.t = 0;
      s.stop = Math.max(s.stop, 8); gain(v, 80); emit(s, 'counter', { x: p.x, y: p.y, who: vi });
      continue;
    }
    gone.add(p);
    damage(s, p.o, { dmg: p.dmg, stun: m.stun, kb: p.ref ? 9 : m.kb, stop: p.ref ? 11 : m.stop, launch: p.ref ? 9 : 0, kind: p.ref ? 'counter' : 'shot', w: p.ref ? 3 : 1 }, nx, ny);
  }
  if (gone.size) s.proj = s.proj.filter((p) => !gone.has(p));
}

const LOOSE = ['launch', 'down', 'getup', 'grab', 'evade', 'ult'];
function separate(s) {
  const [a, b] = s.f;
  if (LOOSE.includes(a.st) || LOOSE.includes(b.st)) return;
  const d = dist(a, b); if (d >= 74) return;
  const nx = d ? (b.x - a.x) / d : a.face; const ny = d ? (b.y - a.y) / d : 0; const p = Math.min(9, (74 - d) / 2);
  a.x -= nx * p; a.y -= ny * p; b.x += nx * p; b.y += ny * p;
  settle(a); settle(b);
}

function phase(s, name) { s.phase = name; s.pt = 0; }

function startRound(s) {
  s.round++; s.timer = ROUND_FRAMES; s.proj = []; s.stop = 0; s.cut = null;
  s.f = s.f.map((f, i) => ({ ...newFighter(f.ch, s.flip ? 1 - i : i), gauge: f.gauge }));
  phase(s, 'intro'); emit(s, 'round', { v: s.round });
}

function award(s) {
  const [a, b] = s.f; const w = a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1;
  s.last = w; s.rounds.push(w);
  if (w >= 0) {
    s.wins[w]++; if (s.wins[w] === 2) s.result = w;
    set(s.f[w], 'win');
    const l = s.f[other(w)]; if (l.hp > 0 && l.z <= 0) set(l, 'lose');
  } else if (s.extra) s.result = -1; // 추가 라운드는 한 번뿐이다
  else s.extra = 1;
  phase(s, s.result > -2 ? 'over' : 'win');
  emit(s, 'award', { v: w });
}

// 한 프레임(1/60초)을 진행한다. 상태를 직접 바꾸고 그 상태를 돌려준다.
export function step(s, in1, in2) {
  s.frame++; s.pt++;
  if (s.ev.length && s.frame - s.ev[0].f > EVENT_LIFE) s.ev = s.ev.filter((e) => s.frame - e.f <= EVENT_LIFE);
  const live = s.phase === 'fight';
  if (live) { order(s.f[0], readCommand(in1)); order(s.f[1], readCommand(in2)); }
  if (s.cut) { if (++s.cut.t >= CUTIN) s.cut = null; return s; }
  if (s.stop > 0) { s.stop--; return s; }
  for (const i of s.frame & 1 ? [1, 0] : [0, 1]) updateFighter(s, i);
  if (live) { melee(s); projectiles(s); } // 승부가 난 뒤에는 결과가 바뀌지 않는다
  separate(s);
  if (live) {
    s.timer--;
    const [a, b] = s.f; const held = a.st === 'grab' || b.st === 'grab';
    const end = (name) => { phase(s, name); s.proj = []; for (const f of s.f) { f.mv = 0; f.bufT = 0; } };
    if ((a.hp <= 0 || b.hp <= 0) && !held) {
      end('ko'); s.stop = Math.max(s.stop, 18);
      const v = a.hp <= 0 ? a : b;
      emit(s, 'ko', { x: v.x, y: v.y, who: a.hp <= 0 && b.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0 });
    } else if (s.timer <= 0 && !held) { s.timer = 0; end('time'); emit(s, 'time', {}); }
  } else if (s.phase === 'intro') { if (s.pt >= (s.round === 1 ? LEN.intro1 : LEN.intro)) { phase(s, 'fight'); emit(s, 'fight', {}); } } else if ((s.phase === 'ko' && s.pt >= LEN.ko) || (s.phase === 'time' && s.pt >= LEN.time)) award(s);
  else if (s.phase === 'win' && s.pt >= LEN.win) startRound(s);
  return s;
}

export const OVER_HOLD = 150; // 경기가 끝난 뒤 승리 장면을 보여 주는 길이
export const finished = (s) => s.phase === 'over' && s.pt >= OVER_HOLD;
