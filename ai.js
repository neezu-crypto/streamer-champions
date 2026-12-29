// 컴퓨터 상대. 사람과 똑같이 "클릭한 자리로 이동"과 "마우스 자리로 스킬"만 낸다.
// 상대의 모습은 반응 시간만큼 늦게 본다. 난이도는 반응 시간·조준 오차·실수 빈도로만 갈린다.
import { AH, AW, BTN, MAX_GAUGE, SPEED, command, dist, stage } from './sim.js';
import { COMMON, FIGHTERS } from './fighters.js';

export const LEVELS = {
  easy: { name: '쉬움', delay: 24, react: 0.3, jitter: 7, aim: 52, lead: 0.6, chain: 0.4, rest: [16, 40] },
  normal: { name: '보통', delay: 19, react: 0.55, jitter: 4, aim: 30, lead: 0.8, chain: 0.7, rest: [8, 26] },
  hard: { name: '어려움', delay: 14, react: 0.78, jitter: 2, aim: 16, lead: 0.95, chain: 0.92, rest: [4, 16] },
  // 개발자가 직접 한 경기의 기록에 맞춘 값(test/dev-fit.mjs)
  dev: { name: '개발자', mix: [150, 330], delay: 14, react: 0.76, jitter: 1.5, aim: 32, lead: 0.55, chain: 0.95, rest: [2, 12], kite: { gap: 555, turn: 0.1, strike: 310, meet: 0.2, press: 0.059, snipe: 0.02, poke: 0.007, far: 540, hop: 0.032, wait: 236, ultNear: 0.66 } },
  // 가장 강한 상대. 반응 시간은 개발자 봇과 같고, 상대의 빗나간 반격과 돌진을 읽어(read) 벌한다. 실제 선수의 기록이 아니라 모의 경기로 찾은 값이다
  // 2차(2026-12-28): 개발자에게 경기 80%를 이기는 것이 목표다. 고치면 measure.js의 FAKER_VERSION을 올린다
  // 3차(2026-12-29): 회피로 속이면 늘 돌진하던 약점을 고쳤다. 대응을 섞고 경기 중에 배우며(wary), 남은 시간과 체력을 본다(clock)
  faker: { name: '최강', mix: [241, 483], delay: 14, react: 0.888, jitter: 1.46, aim: 35.594, lead: 0.415, chain: 0.986, rest: [3, 7], parry: 0.897, riposte: 0.639, read: 0.97, own: { open: 0.79, ultNear: 0.84, wait: 388.077 }, kite: { gap: 555, turn: 0.1, strike: 310, meet: 0.2, press: 0.059, snipe: 0.02, poke: 0.007, far: 540, hop: 0.032, wait: 236, ultNear: 0.66, ward: 0.8, track: 0.6, side: 0.087 }, habit: { dash: 0.367, shot: 0.357, evade: 0.2, counter: 2.104, gap: 72.058 }, wary: { mix: { shot: 1.587, dash: 1.311, wait: 2.463, guard: 0.505, back: 0.326 }, hold: [16.801, 34.03], drop: 0.476, gain: 1.208, shy: 0.782, calm: 0.0005, lean: 1 }, clock: { from: 1003.299, push: 1.362, keep: 1, near: 132.933 } },
};

// 개발자 봇이 섞어 쓰는 싸움 방식. 기본값(kite)에서 달라지는 것만 적는다. 값은 test/style-fit.mjs로 찾았다
// raid는 회피로 파고드는 빈도, after는 그 뒤 [돌진, 코앞 사격, 반격 자세]를 고를 확률(나머지는 다시 빠지기)이다
export const STYLES = {
  거리: { raid: 0.018, strike: 294, press: 0.015, meet: 0.383, snipe: 0.084, poke: 0.003, hop: 0.038, open: 0.375, guard: 0.041, ultNear: 0.555, wait: 220, gap: 519, turn: 0.286, after: [0.25, 0.6, 0, 0] }, // 물러서며 쏘고, 들어오면 받아친다
  기습: { raid: 0.111, strike: 227, press: 0.002, meet: 0.285, snipe: 0.104, poke: 0.002, hop: 0, open: 0.479, guard: 0.036, ultNear: 0.486, wait: 382, gap: 419, turn: 0.1, after: [0.75, 0.15, 0.1, 0] }, // 멀리 있다가 회피로 파고들어 곧바로 돌진한다
  유인: { raid: 0.008, strike: 235, press: 0.047, meet: 0.372, snipe: 0.211, poke: 0.003, hop: 0.013, open: 0.827, guard: 0.05, ultNear: 0.442, wait: 139, turn: 0.216, feint: 367, gap: 600, after: [0.35, 0.1, 0.1, 0.45] }, // 닿을 듯 들어갔다 빠져 헛손질을 노린다
  맴돌기: { raid: 0.019, strike: 299, press: 0.074, meet: 0.352, snipe: 0.235, poke: 0.045, hop: 0.007, open: 0.447, guard: 0.042, ultNear: 0.654, wait: 300, gap: 407, turn: 1.199, after: [0.7, 0.3, 0, 0], wide: 1.3 }, // 옆으로 빠르게 돌며 쏘고 옆에서 들어간다
  받아치기: { raid: 0.015, strike: 248, press: 0.042, meet: 0.174, snipe: 0.052, poke: 0.038, hop: 0, open: 0.631, guard: 0.125, ultNear: 0.873, wait: 388, gap: 361, turn: 0.997, after: [0.2, 0.1, 0.65, 0] }, // 돌진이 닿는 끝에 서서 반격을 노린다
};

function randomizer(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const see = (s, i) => { const f = s.f[i]; return { x: f.x, y: f.y, dx: f.dx, dy: f.dy, st: f.st, t: f.t, step: f.step, up: f.up, ux: f.ux, uy: f.uy, stage: stage(f), evadeCd: f.cd[3], phase: s.phase }; };

export function createBot(seed, level, me) {
  const cfg = typeof level === 'string' ? LEVELS[level] : level; // 시험에서는 값을 직접 넣을 수 있다
  const rnd = randomizer(Math.imul(seed ^ 0x51ed27, 31) + me * 7919);
  const range = (a, b) => a + rnd() * (b - a);
  const chance = (p) => rnd() < p;
  const foe = 1 - me;
  let seen = []; let plan = null; let past = []; let rolled = new Set(); let react = null;
  let round = 0; let quiet = 0; let orbit = 1; let moveAt = 0; let calm = 0;
  // 스트리머 봇(persona.js)만 갖는 버릇. 없는 봇은 아래의 T 갈림길을 지나지 않으므로 예전과 똑같이 움직인다
  const T = cfg.trait || null; let clock = 0; let fullFor = 0; let ultHold = 0;
  const twist = () => { orbit = chance(T.hand) ? 1 : -1; };
  // 회피할 자리. 상대 쪽 방향(tx, ty)을 기준으로 뒤·왼쪽·오른쪽 중 버릇대로 고른다
  const slip = (f, tx, ty) => {
    const edge = Math.min(f.x, AW - f.x, f.y, AH - f.y) < 170; const n = rnd() * (T.evade[0] + T.evade[1] + T.evade[2]); let x; let y;
    if (n < T.evade[0] && !edge) { x = -tx; y = -ty; } else { const left = n < T.evade[0] ? chance(0.5) : n < T.evade[0] + T.evade[1]; x = left ? ty : -ty; y = left ? -tx : tx; if (f.x + x * 260 < 60 || f.x + x * 260 > AW - 60 || f.y + y * 260 < 60 || f.y + y * 260 > AH - 60) { x = -x; y = -y; } }
    return { x: f.x + x * 260, y: f.y + y * 260 };
  };
  // 어떤 행동 뒤에 무엇을 하는지까지 따라 한다(T.next가 있는 봇만). 방금 한 행동을 보고 다음 행동과 그때까지 걸리는 시간을 주인의 비율로 정한다
  const NEXT = T?.next ? ['dash', 'shot', 'counter', 'raid', 'hop'] : null; let goal = null; let flee = 0; let did = { st: '', t: 0 };
  const plot = (s, f, o) => {
    const mine = f.st === 'dash' && f.step !== 1 ? '' : ['dash', 'shot', 'counter', 'evade'].includes(f.st) ? f.st : ''; const began = mine && (did.st !== f.st || f.t < did.t); did = { st: f.st, t: f.t }; if (!began) return;
    let kind = mine; if (mine === 'evade') { const x = o.x - f.x; const y = o.y - f.y; const a = x * f.dx + y * f.dy; kind = a > 0 && a >= Math.abs(x * f.dy - y * f.dx) ? 'raid' : 'hop'; }
    goal = null; const row = T.next[kind]; if (!row || !chance(T.tie)) return; // 파고든 뒤는 T.after가 정한다
    let n = rnd() * row.reduce((a, b) => a + b, 0); let how = 0; while (how < 4 && (n -= row[how]) > 0) how++;
    const at = s.frame + Math.round(T.pause[kind] * range(0.6, 1.1)); goal = { how: NEXT[how], at, until: at + (how ? 100 : 160) }; // 돌진은 붙으러 가는 시간이 더 든다
  };
  const names = Object.keys(STYLES); const taste = Object.fromEntries(names.map((n) => [n, T ? T.taste[n] : 1])); let hold = 0; let raid = null; // 파고든 뒤 할 일 { until, how }
   // 레전드 봇(wary)만: 상대가 회피로 다가올 때 할 일을 섞고, 통한 것은 늘리고 당한 것은 줄인다. shy는 반격에 자주 걸릴수록 작아져 먼저 돌진하기를 참는다
  const W = cfg.wary || null; const mood = W ? { ...W.mix } : null; let bet = null; let shy = 1; let burnt = -999;
  const lean = { 0: 1, 0.5: 1, 1: 2, 1.4: 1 }; let shots = []; // 걷는 상대의 얼마나 앞을 쏠지. 맞은 쪽을 늘리고 빗나간 쪽을 줄인다
  let shotAt = -999; let style = null; // 지금 방식 { name, until, k, hp, foeHp }

  const pick = (table) => {
    const list = Object.entries(table).filter(([, w]) => w > 0);
    const ws = list.map(([k, w]) => { const i = past.indexOf(k); return i < 0 ? w : w * [0.15, 0.4, 0.7][i]; });
    let n = rnd() * ws.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) if ((n -= ws[i]) <= 0) return list[i][0];
    return list[list.length - 1][0];
  };
  function choose(s, f, o, d) {
    const [dash, shot, counter, evade] = f.cd;
    const wall = Math.min(f.x, AW - f.x, f.y, AH - f.y);
    const table = {
      rush: dash < 25 ? (d < 520 ? 48 : 34) : 0,
      poke: shot < 15 && d > 230 ? 32 : 0,
      bait: d < 480 ? 12 : 3,
      guard: counter === 0 && d < 380 ? 12 : 0,
      flank: d < 600 ? 14 : 6,
      cross: evade === 0 && dash < 25 && d < 430 ? 11 : 0,
      space: d < 330 && wall > 150 ? 10 : 0,
      ult: f.gauge >= MAX_GAUGE ? 48 : 0,
    };
    if (wall < 110 && d < 380) { table.flank += 25; table.cross *= 3; }
    if (quiet > 120) { table.rush *= 4; table.poke *= 1.5; table.space = 0; table.flank *= 0.4; table.bait *= 0.3; table.guard *= 0.3; }
    const kind = pick(table);
    past = [kind, ...past].slice(0, 3);
    if (chance(0.4)) orbit = -orbit;
    return { kind, t: 0, hits: chance(cfg.chain) ? 3 : chance(0.5) ? 2 : 1, a: rnd(), done: 0, limit: kind === 'ult' ? 200 : 120, rest: 0 };
  }

  // 상대가 갈 자리를 짐작해 겨눈다
  function aimAt(s, f, o, frames, pack = 1) {
    const run = o.st === 'walk' ? SPEED * (frames + cfg.delay) * cfg.lead * range(0.5, 1.1) : 0;
    if (cfg.mix && o.st === 'walk') { const q = SPEED * (frames + cfg.delay) * range(0.6, 1.05) * (W?.lean && pack === 1 ? leadOf(s, f, o) : 1); const e = cfg.aim * pack; return { x: o.x + o.dx * q + range(-e, e), y: o.y + o.dy * q + range(-e, e) }; }
    const e = cfg.aim * pack;
    return { x: o.x + o.dx * run + range(-e, e), y: o.y + o.dy * run + range(-e, e) };
  }
  const go = (x, y) => command(BTN.MOVE, Math.max(45, Math.min(AW - 45, x)), Math.max(45, Math.min(AH - 45, y)));
  const cast = (bit, p) => command(bit, p.x, p.y);
  // 상대를 기준으로 원하는 간격과 각도에 서게 이동한다. 클릭은 사람처럼 띄엄띄엄 한다
  function around(s, f, o, gap, turn) {
    if (s.frame < moveAt) return 0;
    moveAt = s.frame + 8 + Math.floor(rnd() * 8);
    const d = dist(f, o) || 1; const nx = (f.x - o.x) / d; const ny = (f.y - o.y) / d;
    let x = o.x + (nx - ny * turn * orbit) * gap; let y = o.y + (ny + nx * turn * orbit) * gap;
    if (x < 90 || x > AW - 90 || y < 90 || y > AH - 90) { orbit = -orbit; x += (AW / 2 - x) * 0.35; y += (AH / 2 - y) * 0.35; }
    return go(x, y);
  }

  function threat(s, f, o) {
    const d = dist(f, o);
    const once = (key, p) => { if (rolled.has(key)) return false; rolled.add(key); return chance(p); };
    const jit = () => Math.round(range(-cfg.jitter, cfg.jitter));
    for (const p of s.proj) {
      if (p.o === me || p.t < cfg.delay) continue;
      const key = `p${p.id}:${p.ref}`; if (rolled.has(key)) continue;
      const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy); const ux = p.vx / v; const uy = p.vy / v;
      const along = (f.x - p.x) * ux + (f.y - p.y) * uy; const off = (f.x - p.x) * -uy + (f.y - p.y) * ux;
      if (along < 0 || Math.abs(off) > 80) continue;
      const eta = (along - 60) / v;
      if (eta > 45) continue;
      if (!once(key, cfg.react)) continue;
      const side = off >= 0 ? 1 : -1; const to = { x: f.x - uy * side * 170, y: f.y + ux * side * 170 };
      const how = eta > 11 && chance(0.6) ? 'step' : !f.cd[2] && chance(0.6) ? 'counter' : !f.cd[3] ? 'evade' : 'step';
      react = { how, at: s.frame + (how === 'step' ? 0 : Math.max(0, Math.round(eta) - 9 + jit())), to };
      return;
    }
    if (cfg.mix && o.st === 'shot' && o.t < COMMON.shot.s && once(`w${s.frame - o.t}`, cfg.react)) { // 던지는 동작을 보고 미리 비킨다
      const off = (f.x - o.x) * -o.dy + (f.y - o.y) * o.dx; const along = (f.x - o.x) * o.dx + (f.y - o.y) * o.dy; const eta = COMMON.shot.s - o.t - cfg.delay + along / COMMON.shot.v;
      if (along > 0 && Math.abs(off) < 90 && eta > 4) {
        let side = off >= 0 ? 1 : -1; const sx = f.x - o.dy * side * 190; const sy = f.y + o.dx * side * 190; if (sx < 50 || sx > AW - 50 || sy < 50 || sy > AH - 50) side = -side;
        react = { how: 'step', at: s.frame, to: { x: f.x - o.dy * side * 230, y: f.y + o.dx * side * 230 } }; return;
      }
    }
    const u = s.f[foe];
    if (u.st === 'ult' && !s.cut && u.up < 2) {
      const key = `u${s.round}:${u.ux}`;
      if (rolled.has(key)) return;
      const spec = FIGHTERS[u.ch].ult; const ok = once(key, T?.dodge ?? cfg.react); // dodge: 주인이 필살기를 피하는 만큼
      if (ok && T?.dodge !== undefined) flee = s.frame + Math.max(0, (spec.slam || spec.s) - u.t) + (spec.kind === 'march' ? spec.gap * spec.count : spec.kind === 'chair' ? 24 : 4); // 공격이 닿을 때까지 돌아서지 않는다
      if (spec.kind === 'chair' || spec.kind === 'spin') {
        const off = (f.x - u.x) * -u.dy + (f.y - u.y) * u.dx;
        if (spec.kind === 'spin' && (Math.abs(off) > spec.reach + 50 || d > spec.range + spec.reach + 60)) return;
        const side = off >= 0 ? 1 : -1;
        const to = { x: f.x - u.dy * side * 260, y: f.y + u.dx * side * 260 };
        const eta = Math.max(0, spec.s - u.t) + (dist(f, u) - 110) / spec.v;
        react = !f.cd[3] ? { how: 'evade', at: s.frame + Math.max(0, Math.round(eta) - 7) + (ok ? Math.round(jit() / 2) : 14), to } : { how: 'step', at: s.frame + (ok ? 1 : 14), to };
      } else if (spec.kind === 'march') {
        const off = (f.x - u.x) * -u.dy + (f.y - u.y) * u.dx; const along = (f.x - u.x) * u.dx + (f.y - u.y) * u.dy;
        if (Math.abs(off) > spec.last + 30 || along < -40 || along > spec.range + 120) return;
        const side = off >= 0 ? 1 : -1; const to = { x: f.x - u.dy * side * 260, y: f.y + u.dx * side * 260 };
        const n = Math.max(0, Math.min(spec.count - 1, Math.round((along - spec.first) / spec.space)));
        const eta = Math.max(0, spec.s - u.t) + n * spec.gap;
        react = !f.cd[3] ? { how: 'evade', at: s.frame + Math.max(0, eta - 7) + (ok ? Math.round(jit() / 2) : 14), to } : { how: 'step', at: s.frame + (ok ? 1 : 14), to };
      } else if (spec.kind === 'fan') {
        const n = d || 1; const nx = (f.x - u.x) / n; const ny = (f.y - u.y) / n; const front = nx * u.dx + ny * u.dy;
        if (d > spec.range + 40 || (d > 74 && front < spec.dot - 0.25)) return;
        // 멀면 뒤로 빠지고, 가까우면 옆을 지나 등 뒤로 돈다
        const side = nx * -u.dy + ny * u.dx >= 0 ? 1 : -1; const far = d > 250;
        const to = far ? { x: f.x + nx * 300, y: f.y + ny * 300 } : { x: f.x + (-u.dy * side - u.dx * 0.8) * 300, y: f.y + (u.dx * side - u.dy * 0.8) * 300 };
        react = !f.cd[3] ? { how: 'evade', at: s.frame + Math.max(0, spec.s - u.t - 8) + (ok ? Math.round(jit() / 2) : 14), to } : { how: 'step', at: s.frame + (ok ? 1 : 14), to };
      } else {
        const dx = f.x - u.ux; const dy = f.y - u.uy; const n = Math.sqrt(dx * dx + dy * dy) || 1;
        if (n > spec.radius + 40) return;
        const to = { x: f.x + (dx / n || 1) * 320, y: f.y + (dy / n) * 320 };
        if (to.x < 60 || to.x > AW - 60) to.x = f.x - (to.x - f.x); if (to.y < 60 || to.y > AH - 60) to.y = f.y - (to.y - f.y);
        react = !f.cd[3] ? { how: 'evade', at: s.frame + Math.max(0, spec.slam - u.t - 11) + (ok ? Math.round(jit() / 2) : 16), to } : { how: 'step', at: s.frame + (ok ? 1 : 12), to };
      }
      return;
    }
    // 읽기(레전드 봇만): 반격 자세나 빗나갈 돌진을 보면, 그 동작이 끝나는 빈틈에 닿도록 때를 맞춰 돌진한다. 보는 것은 다른 봇처럼 늦다
    if (cfg.read && !react && !f.cd[0] && f.hp > 0) {
      const D = COMMON.dash.steps[0]; const key = `k${s.frame - o.t}`; const arrive = (x, y) => D.s + Math.max(0, Math.sqrt((x - f.x) ** 2 + (y - f.y) ** 2) - 100) / D.v;
      if (o.st === 'counter' && d < 330 && !rolled.has(key)) {
        const wait = COMMON.counter.win + 2 - (o.t + cfg.delay) - arrive(o.x, o.y);
        if (wait > -14 && once(key, cfg.read)) { react = { how: 'dash', at: s.frame + Math.max(0, Math.ceil(wait)), to: { x: o.x, y: o.y } }; return; }
      }
      if (o.st === 'dash' && o.step === 1 && o.t < 12 && !rolled.has(key)) {
        const go = D.v * D.a; const x = o.x + o.dx * (go - D.v * Math.max(0, o.t - D.s)); const y = o.y + o.dy * (go - D.v * Math.max(0, o.t - D.s));
        const along = Math.max(0, Math.min(go, (f.x - o.x) * o.dx + (f.y - o.y) * o.dy)); const near = Math.sqrt((o.x + o.dx * along - f.x) ** 2 + (o.y + o.dy * along - f.y) ** 2);
        const land = o.t + cfg.delay + arrive(x, y);
        if (near > D.reach + 12 && land < D.s + D.a + D.r - 1 && once(key, cfg.read)) { react = { how: 'dash', at: s.frame + Math.max(0, Math.ceil(D.s + D.a + 1 - land)), to: { x, y } }; return; }
      }
    }
    if (o.st === 'dash' && o.step === 1 && o.stage !== 'recover' && d < 330 && once(`d${s.frame - o.t}`, cfg.parry ?? cfg.react * 0.7)) { // parry·riposte는 레전드 봇만 따로 정한다
      const how = !f.cd[2] && chance(cfg.riposte ?? (NEXT ? Math.min(0.8, 0.55 * cfg.habit.counter) : 0.55)) ? 'counter' : !f.cd[3] ? 'evade' : 'step';
      react = { how, at: s.frame + 1, to: T && how === 'evade' ? slip(f, (o.x - f.x) / (d || 1), (o.y - f.y) / (d || 1)) : { x: f.x - o.dy * orbit * 220, y: f.y + o.dx * orbit * 220 } };
      return;
    }
    const open = o.stage === 'recover' && (o.st !== 'dash' || o.t > 20);
    if ((open || o.st === 'shot') && !cfg.kite && !f.cd[0] && d < 340 && once(`r${s.frame - o.t}`, cfg.react)) { plan = { kind: 'punish', t: 0, hits: 3, a: 0, done: 0, limit: 50, rest: 0 }; react = null; }
    if (o.st === 'counter' && o.stage === 'active' && plan?.kind === 'rush' && once(`c${s.frame - o.t}`, cfg.react)) plan = { kind: 'bait', t: 0, hits: 3, a: 0, done: 0, limit: 60, rest: 0 };
  }

  // 거리를 두고 물러서며 움직이다가 상대가 들어오면 쏘고, 맞을 만할 때 돌진해 끝까지 잇는 방식(개발자 봇)
  // 방식을 바꾼다. 잘 통한 방식은 더 자주, 손해 본 방식은 덜 고른다. 같은 방식을 잇달아 쓰지 않는다
  // 클론과 레전드 봇: 방식은 같고, 정해진 버릇만큼 자주 또는 드물게 쓴다(clone.js)
  function suit(k) {
    const h = cfg.habit; if (!h) return k;
    return { ...k, press: k.press * h.dash, meet: k.meet * h.dash, open: Math.min(1, k.open * Math.max(0.3, h.dash)), snipe: k.snipe * h.shot, poke: k.poke * h.shot, side: k.side * h.shot, raid: k.raid * (h.raid ?? h.evade), hop: T ? Math.max(0.004, k.hop) * h.hop : k.hop * h.evade, guard: k.guard * h.counter, gap: Math.max(150, k.gap + h.gap), ...(k.feint ? { feint: Math.max(150, k.feint + h.gap / 2) } : {}) };
  }
  // 몰렸을 때와 라운드를 시작할 때의 버릇을 입힌다
  const tint = (k, q) => ({ ...k, press: k.press * q.dash, meet: k.meet * q.dash, open: Math.min(1, k.open * Math.max(0.3, q.dash)), wait: k.wait / Math.max(0.2, q.dash), snipe: k.snipe * (q.shot ?? 1), poke: k.poke * (q.shot ?? 1), side: (k.side || 0) * (q.shot ?? 1), raid: k.raid * (q.evade ?? 1), hop: k.hop * (q.evade ?? 1), gap: Math.max(150, k.gap + q.gap) });
  function shiftTrait(s, f) {
    const v = s.f[foe]; let n = rnd() * names.reduce((a, b) => a + taste[b], 0); let name = names[names.length - 1];
    for (const x of names) if ((n -= taste[x]) <= 0) { name = x; break; }
    const k = suit({ ...cfg.kite, ...STYLES[name], ...cfg.own }); k.turn *= T.side; k.after = T.after; k.ultNear = T.ultNear; if (NEXT) { k.strike *= T.reach / 310; k.far = Math.max(330, k.far + T.stand - 400); }
    style = { name, round: s.round, until: s.frame + Math.round(range(cfg.mix[0], cfg.mix[1])), hp: f.hp, foeHp: v.hp, k, low: tint(k, T.low), start: tint(k, T.open) };
    twist();
  }
  function shift(s, f) {
    if (T) return shiftTrait(s, f);
    const v = s.f[foe];
    if (style && style.round === s.round) { const net = (style.foeHp - v.hp) - (style.hp - f.hp); taste[style.name] = Math.max(0.35, Math.min(2.6, taste[style.name] * (1 + Math.max(-0.5, Math.min(0.6, net / 300))))); }
    const list = names.filter((n) => n !== style?.name); let n = rnd() * list.reduce((a, b) => a + taste[b], 0); let name = list[list.length - 1];
    for (const x of list) if ((n -= taste[x]) <= 0) { name = x; break; }
    style = { name, round: s.round, until: s.frame + Math.round(range(cfg.mix[0], cfg.mix[1])), hp: f.hp, foeHp: v.hp, k: suit({ ...cfg.kite, ...STYLES[name], ...cfg.own }) };
    if (chance(0.5)) orbit = -orbit;
  }

  // 남은 시간 보기(cfg.clock이 있는 봇만). 뒤진 채 끝나 가면 서둘러 들어가고, 앞서 있으면 무리하지 않는다. 화면에 보이는 시간과 체력만 쓴다
  function pace(s, f, k) {
    const c = cfg.clock; if (!c && !W) return k;
    const gap = s.f[foe].hp - f.hp; const late = c && s.timer < c.from; const push = late && gap > 0 ? c.push : late && gap < -60 ? c.keep : 1; if (push === 1 && shy === 1) return k;
    const m = push * shy; return { ...k, press: k.press * m, meet: k.meet * m, open: Math.min(1, (k.open ?? 0.5) * Math.sqrt(push)), snipe: k.snipe * Math.sqrt(push), rush: 1 / push, gap: Math.max(150, k.gap - (push > 1 ? c.near : push < 1 ? -c.near : 0)) };
  }
  // 회피로 다가온 상대에게 할 일: 착지할 자리에 쏘기, 돌진, 기다리기(반격 자세가 풀리면 '읽기'가 벌한다), 받아치기, 물러서기
  function meetEvade(s, f, o, nx, ny) {
    const can = { shot: !f.cd[1], dash: !f.cd[0], wait: true, guard: !f.cd[2], back: true };
    const list = Object.keys(mood).filter((x) => can[x]); let n = rnd() * list.reduce((a, b) => a + mood[b], 0); let how = list[list.length - 1];
    for (const x of list) if ((n -= mood[x]) <= 0) { how = x; break; }
    bet = { how, at: s.frame + 60, hp: f.hp, foeHp: s.f[foe].hp };
    const left = 17 * Math.max(0, 15 - o.t); const at = { x: o.x + o.dx * left + range(-20, 20), y: o.y + o.dy * left + range(-20, 20) };
    calm = Math.round(range(...W.hold));
    if (how === 'shot') return cast(BTN.SHOT, at);
    if (how === 'dash') return cast(BTN.DASH, at);
    if (how === 'guard') return cast(BTN.COUNTER, at);
    if (how === 'back') { hold = s.frame + 20; return go(f.x - (nx + ny * orbit * 0.7) * 260, f.y - (ny - nx * orbit * 0.7) * 260); }
    return 0;
  }
  function leadOf(s, f, o) {
    const ks = Object.keys(lean); let n = rnd() * ks.reduce((a, b) => a + lean[b], 0); let k = ks[ks.length - 1]; for (const x of ks) if ((n -= lean[x]) <= 0) { k = x; break; }
    shots.push({ k, from: s.frame + COMMON.shot.s, until: s.frame + COMMON.shot.s + Math.ceil(dist(f, o) / COMMON.shot.v) + 14, foeHp: s.f[foe].hp }); return +k;
  }
  // 결과를 보고 배운다. 라운드가 바뀌어도 이어진다
  function learn(s, f) {
    const v = s.f[foe];
    if (bet && s.frame >= bet.at) { const net = (bet.foeHp - v.hp) - (bet.hp - f.hp); mood[bet.how] = Math.max(0.05, Math.min(4, mood[bet.how] * (net < -20 ? W.drop : net > 20 ? W.gain : 1))); bet = null; }
    for (const q of shots) if (s.frame >= q.until) lean[q.k] = Math.max(0.15, Math.min(6, lean[q.k] * (v.hp < q.foeHp ? 1.7 : 0.88)));
    shots = shots.filter((q) => s.frame < q.until);
    if (v.st === 'riposte' && f.st === 'hurt' && s.frame - burnt > 60) { burnt = s.frame; shy = Math.max(W.shy, shy * 0.8); } else if (shy < 1) shy = Math.min(1, shy + W.calm);
  }

  function kite(s, f, o, d) {
    // 정한 시간이 지났거나, 이 방식으로 크게 맞았으면 바꾼다
    if (cfg.mix && (!style || s.frame > style.until || style.hp - f.hp > 170 + (s.f[foe].hp < style.foeHp ? style.foeHp - s.f[foe].hp : 0))) shift(s, f);
    let k = pace(s, f, T ? (clock <= 180 ? style.start : f.hp < s.f[foe].hp - 150 ? style.low : style.k) : style ? style.k : cfg.kite);
    if (o.st === 'shot' && o.t < 4) shotAt = s.frame;
    if (cfg.mix && s.frame < hold) return 0; // 비키는 중에는 마음을 바꾸지 않는다
    const nx = (o.x - f.x) / (d || 1); const ny = (o.y - f.y) / (d || 1);
    const coming = o.st === 'walk' ? -(o.dx * nx + o.dy * ny) : 0; // 1이면 나에게 곧장 온다
    const open = o.stage === 'recover' || o.st === 'shot'; const safe = ['launch', 'down', 'getup'].includes(o.st);
    const straight = Math.abs(coming) > 0.8; // 곧장 오거나 곧장 물러나면 옆으로 빗나가지 않는다
    const bite = k.open ?? 0.5;
    const near = d - (o.st === 'walk' ? coming * SPEED * (cfg.delay + 8) : 0); // 돌진이 닿을 때쯤의 거리
    const mind = () => ({ kind: 'kite', t: 0, hits: chance(cfg.chain) ? 3 : 2, a: rnd() });
    if (plan?.kind !== 'kite') plan = mind();
    const act = (cmd) => { calm = Math.round(range(...cfg.rest)); plan = mind(); return cmd; };
    if (raid) { // 똑같이 파고들어도 다음 행동은 돌진·코앞 사격·반격 자세·다시 빠지기로 갈린다
      const { how, until } = raid; raid = null;
      if (s.frame < until) {
        if (how === 'shot' && !f.cd[1]) return act(cast(BTN.SHOT, aimAt(s, f, o, COMMON.shot.s + d / COMMON.shot.v)));
        if (how === 'counter' && !f.cd[2]) return act(cast(BTN.COUNTER, o));
        if (how === 'back') { hold = s.frame + 22; calm = 20; return go(f.x - (nx + ny * orbit * 0.6) * 260, f.y - (ny - nx * orbit * 0.6) * 260); }
        if (!f.cd[0] && o.st !== 'counter') return act(cast(BTN.DASH, aimAt(s, f, o, 8 + Math.max(0, near - 90) / 20, 0.6)));
      }
    }
    // 상대가 돌진하거나 구르는 틈을 노려 던지는 버릇. 멈출 자리를 겨눈다
    if (T?.snap && !f.cd[1] && d > 150 && d < 500 && (o.st === 'dash' || o.st === 'evade') && (!goal || goal.how === 'shot') && chance(T.snap)) {
      const left = o.st === 'evade' ? 17 * Math.max(0, 15 - o.t) : 14 * Math.max(0, 9 - o.t); const e = cfg.aim * 0.6;
      return act(cast(BTN.SHOT, { x: o.x + o.dx * left + range(-e, e), y: o.y + o.dy * left + range(-e, e) }));
    }
    if (W && o.st === 'evade' && d < 480 && -(o.dx * nx + o.dy * ny) > 0.5) { const key = `v${s.frame - o.t}`; if (!rolled.has(key)) { rolled.add(key); return meetEvade(s, f, o, nx, ny); } }
    if (--calm > 0) return drift(s, f, o, d, k);
    const g = goal && s.frame < goal.until ? goal : null;
    if (g) { // 정해 둔 다음 행동만 노린다. 때가 되기 전에는 자리만 잡는다
      k = { ...k, press: 0, meet: 0, open: 0, snipe: 0, poke: 0, side: 0, ward: 0, guard: 0, raid: 0, hop: 0 };
      if (s.frame >= g.at) {
        if (g.how === 'dash') { if (!f.cd[0] && !safe && o.st !== 'counter' && near < T.reach && chance(0.3)) return act(cast(BTN.DASH, aimAt(s, f, o, 8 + Math.max(0, near - 90) / 20, 0.6))); if (d > T.reach * 0.8) { k.gap = T.reach * 0.5; k.turn *= 0.3; k.feint = 0; } }
        if (g.how === 'shot') { if (!f.cd[1] && !safe && d > Math.min(260, T.stand * 0.75) && d < Math.max(620, T.stand + 90) && chance(open || straight ? 0.3 : 0.1)) return act(cast(BTN.SHOT, aimAt(s, f, o, COMMON.shot.s + d / COMMON.shot.v))); k.gap = T.stand; }
        if (g.how === 'counter') { if (!f.cd[2] && !safe && d < 330 && chance(coming > 0.2 ? 0.2 : 0.05)) return act(cast(BTN.COUNTER, o)); if (d > 300) k.gap = 230; }
        if (g.how === 'raid') { k.raid = 0.3; if (d < 330) k.gap = 420; }
        if (g.how === 'hop' && !f.cd[3] && d < 460 && chance(0.12)) return act(cast(BTN.EVADE, slip(f, nx, ny)));
      }
    }
    // 한동안 조용했거나 지고 있으면 파고든다. 서로 거리만 두면 경기가 늘어진다
    const hunt = !g && quiet > k.wait * (f.hp < s.f[foe].hp ? 0.45 : 1) * (k.rush || 1);
    if (f.gauge >= MAX_GAUGE && !safe && (!T || fullFor > ultHold)) {
      const spec = FIGHTERS[f.ch].ult; const reach = (spec.kind === 'chair' ? 620 : spec.range - 60) * k.ultNear;
      if (d < reach && (cfg.mix ? o.evadeCd > 45 && (open || (straight && d < 330)) : open || o.evadeCd > 60 || chance(0.01))) return act(cast(BTN.ULT, aimAt(s, f, o, spec.kind === 'march' ? (spec.s + (d / spec.space) * spec.gap) * 0.7 : (spec.slam || spec.s) * 0.6, 0.7)));
    }
    if (!f.cd[0] && !safe && o.st !== 'counter' && (cfg.mix ? near < k.strike : d < k.strike + (coming > 0.5 ? 60 : 0)) && chance(open ? bite : coming > 0.5 ? k.meet : k.press)) return act(cast(BTN.DASH, aimAt(s, f, o, cfg.mix ? 8 + Math.max(0, near - 90) / 20 : 8, 0.6)));
    // 개발자 대역만 쓰는 기술(test/dev-rival.json): 파고드는 회피가 끝날 자리를 받아치고, 옆으로 걷는 상대의 앞을 겨눠 쏜다
    if (k.ward && !W && o.st === 'evade' && d < 480 && -(o.dx * nx + o.dy * ny) > 0.5 && chance(k.ward)) {
      const left = 17 * Math.max(0, 15 - o.t); const at = { x: o.x + o.dx * left + range(-20, 20), y: o.y + o.dy * left + range(-20, 20) };
      if (!f.cd[1]) return act(cast(BTN.SHOT, at)); if (!f.cd[0]) return act(cast(BTN.DASH, at));
    }
    if (k.track && !f.cd[1] && o.st === 'walk' && d > 150 && d < k.far && chance(k.side)) {
      const q = SPEED * (cfg.delay + COMMON.shot.s + d / COMMON.shot.v) * k.track * range(0.85, 1.15); const e = cfg.aim;
      return act(cast(BTN.SHOT, { x: o.x + o.dx * q + range(-e, e), y: o.y + o.dy * q + range(-e, e) }));
    }
    if (!f.cd[1] && !safe && d > 200 && d < k.far && chance(g ? 0 : open ? (T ? Math.min(0.5, 0.5 * cfg.habit.shot) : 0.5) : cfg.mix ? (straight ? k.snipe * 4 : k.poke * 0.25) : coming > 0.6 ? k.snipe : k.poke)) return act(cast(BTN.SHOT, aimAt(s, f, o, COMMON.shot.s + d / COMMON.shot.v)));
    if (T && !g && cfg.habit.counter > 3 && !f.cd[2] && d < 300 && !safe && chance((cfg.habit.counter - 3) * 0.002)) return act(cast(BTN.COUNTER, o)); // 반격을 아주 자주 쓰는 사람
    if (k.guard && !f.cd[2] && d < 340 && o.st === 'walk' && coming > 0.2 && chance(k.guard)) return act(cast(BTN.COUNTER, o));
    if (k.raid && !f.cd[3] && !f.cd[0] && !safe && near > 300 && near < 520 && chance(k.sly ? (s.frame - shotAt < COMMON.shot.cd - 15 ? k.raid * k.sly : k.raid * 0.1) : k.raid)) { // 비스듬히 회피로 붙고, 끝나자마자 돌진한다. sly는 시험용 대역만 쓴다(상대가 쏜 직후를 노림)
      const [a, b, c] = k.after; const n = rnd(); raid = { until: s.frame + 42, how: n < a ? 'dash' : n < a + b ? 'shot' : n < a + b + c ? 'counter' : 'back' };
      const q = SPEED * (cfg.delay + 12) * (o.st === 'walk' ? 0.9 : 0); const w = k.wide ? orbit * k.wide : range(-0.5, 0.5);
      return cast(BTN.EVADE, { x: o.x + o.dx * q - ny * w * 160, y: o.y + o.dy * q + nx * w * 160 });
    }
    if (hunt) {
      const lead = SPEED * cfg.delay * 0.8; const at = { x: o.x + o.dx * (o.st === 'walk' ? lead : 0), y: o.y + o.dy * (o.st === 'walk' ? lead : 0) };
      if (!f.cd[3] && !f.cd[0] && d > 260 && d < 540 && chance(T ? 0.12 * Math.min(1, cfg.habit.raid) : 0.12)) { calm = 0; return cast(BTN.EVADE, at); } // 회피로 거리를 좁히고 곧바로 돌진한다
      if (!f.cd[0] && !safe && o.st !== 'counter' && d < 270 && chance(0.25)) return act(cast(BTN.DASH, aimAt(s, f, o, 14, 0.6)));
      if (s.frame < moveAt) return 0;
      moveAt = s.frame + 6 + Math.floor(rnd() * 6);
      // 가운데 쪽을 막아서며 쫓아 가장자리로 몬다
      if (cfg.mix && d > 230 && s.frame - shotAt > COMMON.shot.cd - 20) { // 상대가 쏠 수 있으면 곧장 가지 않고 지그재그로 다가간다
        if (chance(0.3)) { if (T) twist(); else orbit = -orbit; }
        return go(f.x + (nx - ny * orbit * 0.9) * 200, f.y + (ny + nx * orbit * 0.9) * 200);
      }
      return go(at.x + (AW / 2 - at.x) * 0.18, at.y + (AH / 2 - at.y) * 0.18);
    }
    if (T && !f.cd[3] && d < 420 && chance(k.hop)) return act(cast(BTN.EVADE, slip(f, nx, ny)));
    if (!T && !f.cd[3] && d < 420 && chance(k.hop)) { // 회피로 자리를 바꾼다. 가장자리에 몰렸으면 옆으로 빠진다
      const edge = Math.min(f.x, AW - f.x, f.y, AH - f.y) < 170; const w = edge ? 1.4 : range(0.2, 1.4);
      return act(cast(BTN.EVADE, { x: f.x + (-nx * (edge ? 0.1 : 1) - ny * orbit * w) * 260 + (edge ? (AW / 2 - f.x) * 0.4 : 0), y: f.y + (-ny * (edge ? 0.1 : 1) + nx * orbit * w) * 260 + (edge ? (AH / 2 - f.y) * 0.4 : 0) }));
    }
    return drift(s, f, o, d, k);
  }
  // 상대와 k.gap만큼 떨어지려 한다
  function drift(s, f, o, d, k) {
    if (s.frame < moveAt) return 0;
    if (chance(0.12)) { if (T) twist(); else orbit = -orbit; }
    // 유인: 돌진이 닿을 거리로 들어갔다가 곧바로 빠진다
    const gap = k.feint && Math.floor(s.frame / 40) % 2 ? k.feint : k.gap;
    return around(s, f, o, gap, k.turn);
  }

  function act(s, f, o) {
    const d = dist(f, o);
    if (react) {
      const r = react;
      if (s.frame >= r.at) {
        react = null; moveAt = s.frame + 16;
        if (r.how === 'dash') { if (f.cd[0]) return 0; calm = 0; plan = { kind: 'kite', t: 0, hits: 3, a: rnd() }; return cast(BTN.DASH, r.to); }
        if (r.how === 'step') { hold = Math.max(s.frame + 15, flee); return go(r.to.x, r.to.y); }
        return cast(r.how === 'counter' ? BTN.COUNTER : BTN.EVADE, r.how === 'counter' ? o : r.to);
      }
      if (r.at - s.frame < 8) return 0;
    }
    if (cfg.kite) return kite(s, f, o, d);
    if (!plan || plan.t > plan.limit) plan = choose(s, f, o, d);
    const p = plan; p.t++;
    // 다음 행동 전에도 서 있지 않고 옆으로 돌며 간격을 잰다
    if (p.done) { if (--p.rest <= 0) plan = null; return around(s, f, o, Math.max(300, Math.min(480, d)), 0.7); }
    const finish = (cmd) => { p.done = 1; p.rest = Math.round(range(...cfg.rest)); return cmd; };
    switch (p.kind) {
      case 'punish': case 'rush':
        if (d > 260 - p.a * 70 - Math.min(110, quiet * 0.4)) return around(s, f, o, 60, 0.2);
        return f.cd[0] ? around(s, f, o, 330, 0.8) : finish(cast(BTN.DASH, aimAt(s, f, o, 8, 0.6)));
      case 'poke':
        if (d < 300 && p.t < 26) return around(s, f, o, 430, 0.6);
        return f.cd[1] ? around(s, f, o, 420, 0.8) : finish(cast(BTN.SHOT, aimAt(s, f, o, COMMON.shot.s + d / COMMON.shot.v)));
      case 'bait': // 들어가는 척하고 빠져서 헛손질을 끌어낸다
        if (p.t < 16 + p.a * 12) return d > 240 ? around(s, f, o, 200, 0.3) : around(s, f, o, 380, 0.4);
        return p.t < 44 + p.a * 14 ? around(s, f, o, 460, 0.5) : finish(0);
      case 'guard':
        if (d > 290 && p.t < 46) return around(s, f, o, 220, 0.4);
        return d > 340 || f.cd[2] ? finish(0) : finish(cast(BTN.COUNTER, o));
      case 'flank': return p.t > 40 + p.a * 30 ? finish(0) : around(s, f, o, 340, 1.3);
      case 'cross': {
        if (d > 330) return around(s, f, o, 220, 0.3);
        p.kind = 'punish'; p.t = 0; p.hits = 3;
        const nx = (o.x - f.x) / d; const ny = (o.y - f.y) / d;
        return cast(BTN.EVADE, { x: f.x + (nx - ny * orbit * 0.8) * 250, y: f.y + (ny + nx * orbit * 0.8) * 250 });
      }
      case 'space': return p.t > 40 + p.a * 20 ? finish(0) : around(s, f, o, 520, 0.4);
      case 'ult': {
        if (f.gauge < MAX_GAUGE) return finish(0);
        const spec = FIGHTERS[f.ch].ult; const reach = spec.kind === 'chair' ? 620 : spec.range - 60;
        const open = o.stage === 'recover' || o.evadeCd > 50 || p.t > 120 + p.a * 60;
        if (open && d < reach) return finish(cast(BTN.ULT, aimAt(s, f, o, spec.kind === 'chair' ? spec.s + d / spec.v : spec.kind === 'march' ? (spec.s + (d / spec.space) * spec.gap) * 0.7 : (spec.slam || spec.s) * 0.6, 0.7)));
        return around(s, f, o, 360, 0.7);
      }
      default: return finish(0);
    }
  }

  // 이번 프레임의 명령
  think.style = () => style?.name || ''; // 기록용. 판단에는 쓰지 않는다
  return think;
  function think(s) {
    seen.push(see(s, foe)); if (seen.length > cfg.delay + 1) seen.shift();
    if (s.round !== round) { round = s.round; plan = null; react = null; rolled = new Set(); quiet = 0; moveAt = 0; calm = 0; hold = 0; raid = null; goal = null; bet = null; shots = []; shotAt = -999; if (style) style.until = 0; }
    const f = s.f[me]; const o = seen[0];
    if (W && s.phase === 'fight') learn(s, f);
    if (T) { if (s.phase === 'fight' && !s.cut) clock++; else if (s.phase !== 'fight') clock = 0; if (f.gauge >= MAX_GAUGE) { if (!fullFor++) ultHold = T.ultWait * range(0.4, 1.6); } else fullFor = 0; }
    if (NEXT && s.phase === 'fight' && !s.cut) plot(s, f, o);
    if (s.phase !== 'fight' || o.phase !== 'fight' || s.cut) return 0;
    quiet = f.st === 'hurt' || o.st === 'hurt' || o.st === 'launch' ? 0 : quiet + 1;
    if (f.st === 'dash' && f.hit) {
      if (s.frame % 4 || !plan) return 0; // 연달아 누르는 손의 박자
      if (f.step >= 2 && f.gauge >= MAX_GAUGE && (!T || fullFor > ultHold) && plan.a > (cfg.mix ? 0.15 : cfg.kite ? 0.75 : 0.35)) return cast(BTN.ULT, o);
      if (f.step < plan.hits) return cast(BTN.DASH, o);
      return plan.a > 0.6 && !f.cd[1] && f.step < 3 ? cast(BTN.SHOT, o) : 0;
    }
    if (f.st === 'idle' || f.st === 'walk') { threat(s, f, o); return act(s, f, o); }
    if (f.st === 'getup' || f.st === 'down') { react = null; if (plan?.kind !== 'ult') plan = null; } else if (f.st === 'evade' && plan?.kind === 'punish') plan.t = 0;
    return 0;
  };
}
