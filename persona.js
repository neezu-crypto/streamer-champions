// 스트리머 봇. 한 사람의 경기에서 잰 버릇(traits.js)과 실력 점수에 맞는 봇을 만든다. 랭킹 모드에서 쓸 봇이다.
// '나의 클론'(clone.js)은 실력을 주로 따라가고, 이 봇은 싸우는 방식·몰렸을 때·피하는 방향·필살기·라운드 시작까지 따라 한다.
// 순서: 버릇을 먼저 맞추고, 마지막에 실력을 다시 맞춘다. 반응 시간·체력·피해·속도는 다른 봇과 같은 한도를 지킨다.
import { STYLES } from './ai.js';
import { cloneConfig, POWER } from './clone.js';
import { SCORES, expect, rate } from './growth.js';
import { playOut } from './match.js';
import { ACTS, createWatch, traits, watchRecord } from './traits.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NAMES = Object.keys(STYLES);
const FOLLOWS = [['dash', 0], ['shot', 1], ['counter', 2], ['hop', 4]]; // 파고든 뒤(raid)는 after가 맡는다
const BOTS = [['chobo', 'easy'], ['jungsu', 'normal'], ['gosu', 'hard'], ['dev', 'dev'], ['faker', 'faker']];
const nearest = (score) => BOTS.slice().sort((a, b) => Math.abs(SCORES[a[1]] - score) - Math.abs(SCORES[b[1]] - score));
// 서로 다른 버릇을 견줄 수 있게 나누는 폭
export const SPREAD = { dash: 4, shot: 4, raid: 3.5, hop: 3, counter: 2.5, gap: 60, shotHit: 0.12, chain: 0.25, snap: 0.1, evB: 0.18, evL: 0.18, evR: 0.18, toward: 0.08, away: 0.08, hand: 0.1, near: 0.1, mid: 0.07, far: 0.07, inDash: 0.2, inShot: 0.15, inCounter: 0.15, lowDash: 0.4, lowGap: 60, ultWait: 150, ultGap: 70, opDash: 0.35, opShot: 0.35, opEvade: 0.3, opGap: 60 };
export const KEYS = Object.keys(SPREAD);
export const apart = (a, b, keys = KEYS) => Math.sqrt(keys.reduce((n, k) => n + Math.min(3, Math.abs(a[k] - b[k]) / SPREAD[k]) ** 2, 0) / keys.length);

// 공격 패턴이 닮은 정도(항목마다 0~1). 다음 행동은 겹치는 비율로, 나머지는 작은 쪽 ÷ 큰 쪽으로 잰다. 목표는 항목마다 0.8 이상
export function alike(a, b) {
  const part = (k, soft) => (Math.min(a[k], b[k]) + soft) / (Math.max(a[k], b[k]) + soft);
  return { ...Object.fromEntries(ACTS.map((k, i) => [`after${k}`, a.next[i].reduce((n, v, j) => n + Math.min(v, b.next[i][j]), 0)])), dash: part('dash', 1), shot: part('shot', 1), counter: part('counter', 1), raid: part('raid', 1), hop: part('hop', 1), dashAt: part('dashAt', 0), shotAt: part('shotAt', 0), chain: part('chain', 0), dodge: part('dodge', 0) };
}

// 경기 하나를 저장할 만큼 줄인다. foe는 상대의 점수
export const digestPersona = (rec, foe, who = 0) => ({ foe, w: rec.result.rounds.filter((x) => x === who).length, l: rec.result.rounds.filter((x) => x === 1 - who).length, n: watchRecord(rec, who) });
// 버릇은 계속 변하므로 최근 경기일수록 크게 센다. HALF판 전의 경기는 절반만 반영한다. games는 오래된 것부터
export const HALF = 6;
export function goalOf(games, half = HALF) {
  const aged = games.map((g, i) => { const w = 0.5 ** ((games.length - 1 - i) / half); return Object.fromEntries(Object.entries(g.n).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => x * w) : v * w])); });
  return { score: rate(games.map((g) => [g.foe, g.w, g.l])), trait: traits(aged), foes: games.map((g) => nearest(g.foe)[0]) };
}

export function personaConfig(power, h, t) {
  const c = cloneConfig(power, h);
  return { ...c, name: '스트리머 봇', habit: { dash: h.dash, shot: h.shot, evade: 1, raid: h.raid, hop: h.hop, counter: h.counter, gap: h.gap }, trait: t };
}

// score를 주면 경기에서 잰 점수 대신 그 점수에 맞춘다(랭킹 모드: 봇의 실력을 주인의 레이팅과 같게)
export function buildPersona(games, ch, { seed = 1, rounds = 9, score = null } = {}) {
  const goal = goalOf(games); if (Number.isFinite(score)) goal.score = score; const want = goal.trait; const refs = nearest(goal.score).filter(([id]) => id !== 'faker').slice(0, 2);
  let id = seed; let power = clamp(goal.score / 901, ...POWER);
  const h = { dash: 1, shot: 1, raid: 1, hop: 1, counter: 1, gap: 0, aim: 1, ward: 0.05, chain: clamp(Math.sqrt(want.chain), 0.05, 0.97) };
  const t = { taste: Object.fromEntries(NAMES.map((n) => [n, 1])), snap: 0.03, hand: want.hand, side: 1, evade: [want.evB, want.evL, want.evR], after: [want.inDash, want.inShot, want.inCounter], ultWait: want.ultWait, ultNear: 0.66, low: { dash: want.lowDash, gap: want.lowGap }, open: { dash: 1, shot: 1, evade: 1, gap: 0 }, tie: goal.score > 700 ? 0.5 : 0.8, reach: 310, dodge: want.dodge, stand: want.shotAt, next: Object.fromEntries(FOLLOWS.map(([k, i]) => [k, want.next[i].slice()])), pause: Object.fromEntries(FOLLOWS.map(([k, i]) => [k, want.pause[i]])) };
  const play = (cfg, foe) => { const w = createWatch(); const { state } = playOut({ seed: id++, chars: [ch, foe[0]], levels: [cfg, foe[1]], flip: id % 2 === 0 }, (s) => w.see(s)); return { n: w.n(), w: state.rounds.filter((x) => x === 0).length, l: state.rounds.filter((x) => x === 1).length }; };
  const sample = (cfg, count) => { const out = []; for (let k = 0; k < count; k++) out.push(play(cfg, goal.foes[Math.floor((k + 0.5) * goal.foes.length / count)] || refs[0]).n); return traits(out); };
  const ratio = (a, b, soft, pow) => ((a + soft) / (b + soft)) ** pow;

  // 1. 싸우는 방식: 방식 하나만 쓰게 해 보고, 섞었을 때 그 사람과 가장 닮는 비율을 찾는다
  const marks = ['raid', 'hop', 'dash', 'shot', 'counter', 'gap', 'toward', 'away', 'near', 'mid', 'far', 'inDash', 'inShot', 'inCounter'];
  const signs = NAMES.map((n) => sample(personaConfig(power, h, { ...t, taste: Object.fromEntries(NAMES.map((x) => [x, x === n ? 1 : 0])) }), 10));
  const mix = NAMES.map(() => 1 / NAMES.length);
  for (let i = 0; i < 300; i++) { // 비율의 합이 1이 되게 지키며 조금씩 옮긴다
    const off = marks.map((k) => (signs.reduce((a, g, j) => a + g[k] * mix[j], 0) - want[k]) / SPREAD[k]);
    const pull = signs.map((g) => marks.reduce((a, k, m) => a + clamp(off[m], -3, 3) * (g[k] / SPREAD[k]), 0));
    const low = Math.min(...pull); let sum = 0; for (let j = 0; j < mix.length; j++) { mix[j] = Math.max(0.03, mix[j] * Math.exp(-0.05 * (pull[j] - low))); sum += mix[j]; } for (let j = 0; j < mix.length; j++) mix[j] /= sum;
  }
  t.taste = Object.fromEntries(NAMES.map((n, j) => [n, mix[j]]));

  // 2. 나머지 버릇: 모의 경기에서 잰 값이 그 사람과 같아지게 조금씩 고친다
  const kept = [];
  for (let i = 0; i < rounds; i++) {
    const got = sample(personaConfig(power, h, t), 16); const e = 1 / (1 + i * 0.22);
    for (const k of ['dash', 'shot', 'raid', 'hop', 'counter']) h[k] = clamp(h[k] * ratio(want[k], got[k], 0.3, 0.9 * e), 0.01, 15);
    h.gap = clamp(h.gap + (want.gap - got.gap) * 0.8 * e, -380, 380);
    h.aim = clamp(h.aim * ratio(got.shotHit, want.shotHit, 0.05, 0.8 * e), 0.2, 3); h.ward = clamp(h.ward * ratio(want.shotHit, got.shotHit, 0.05, 2 * e), 0.002, 0.8); h.chain = clamp(h.chain + (want.chain - got.chain) * 0.5 * e, 0.05, 0.97);
    t.snap = clamp(t.snap * ratio(want.snap, got.snap, 0.03, 1.2 * e), 0.0005, 0.6);
    t.side = clamp(t.side * ratio(1 - want.toward - want.away, 1 - got.toward - got.away, 0.05, 1.2 * e), 0.15, 4); t.hand = clamp(t.hand + (want.hand - got.hand) * 0.8 * e, 0.03, 0.97);
    t.evade = ['evB', 'evL', 'evR'].map((k, j) => clamp(t.evade[j] * ratio(want[k], got[k], 0.03, 0.8 * e), 0.02, 5)); const sum = t.evade[0] + t.evade[1] + t.evade[2]; t.evade = t.evade.map((v) => v / sum);
    t.after = ['inDash', 'inShot', 'inCounter'].map((k, j) => clamp(t.after[j] * ratio(want[k], got[k], 0.05, 0.6 * e), 0.01, 0.97)); const all = t.after[0] + t.after[1] + t.after[2]; if (all > 1) t.after = t.after.map((v) => v / all);
    t.ultWait = clamp(t.ultWait * ratio(want.ultWait, got.ultWait, 40, 0.9 * e), 0, 1500); t.ultNear = clamp(t.ultNear * ratio(want.ultGap, got.ultGap, 30, 1.2 * e), 0.25, 1.2);
    t.low = { dash: clamp(t.low.dash * ratio(want.lowDash, got.lowDash, 0.1, 0.7 * e), 0.1, 6), gap: clamp(t.low.gap + (want.lowGap - got.lowGap) * 0.6 * e, -300, 300) };
    t.open = { dash: clamp(t.open.dash * ratio(want.opDash, got.opDash, 0.1, 0.8 * e), 0.02, 12), shot: clamp(t.open.shot * ratio(want.opShot, got.opShot, 0.1, 0.8 * e), 0.02, 12), evade: clamp(t.open.evade * ratio(want.opEvade, got.opEvade, 0.1, 0.8 * e), 0.02, 12), gap: clamp(t.open.gap + (want.opGap - got.opGap) * 0.7 * e, -350, 350) };
    for (const [k, j] of FOLLOWS) { // 다음 행동의 비율과 그때까지 걸리는 시간
      t.next[k] = t.next[k].map((v, m) => clamp(v * ratio(want.next[j][m], got.next[j][m], 0.03, 0.8 * e), 0.002, 1)); const all2 = t.next[k].reduce((a, b) => a + b, 0); t.next[k] = t.next[k].map((v) => v / all2);
      t.pause[k] = clamp(t.pause[k] + (want.pause[j] - got.pause[j]) * 0.6 * e, 0, 400);
    }
    t.dodge = clamp(t.dodge + (want.dodge - got.dodge) * 1.5 * e, 0, 1);
    t.reach = clamp(t.reach + (want.dashAt - got.dashAt) * e, 180, 480); t.stand = clamp(t.stand + (want.shotAt - got.shotAt) * e, 180, 580);
    let gap = 0; let n = 0; for (let k = 0; k < 16; k++) { const foe = refs[k % 2]; const m = play(personaConfig(power, h, t), foe); gap += m.w - (m.w + m.l) * expect(goal.score, SCORES[foe[1]]); n += m.w + m.l; }
    power = clamp(power - (gap / n) * 1.5 * e, ...POWER);
    if (power > 1.35) t.tie = Math.max(0.2, t.tie * 0.85); // 판단력을 한도까지 올려도 약하면 패턴을 덜 지킨다. 실력이 먼저다
    if (i >= rounds / 2) kept.push(structuredClone({ h, t }));
  }
  const mean = (list) => (typeof list[0] === 'number' ? list.reduce((a, b) => a + b, 0) / list.length : Array.isArray(list[0]) ? list[0].map((_, i) => mean(list.map((v) => v[i]))) : Object.fromEntries(Object.keys(list[0]).map((k) => [k, mean(list.map((v) => v[k]))])));
  const last = mean(kept); // 우연히 흔들린 값을 줄이려고 뒤쪽 값을 평균 낸다

  // 3. 버릇은 여기서 굳히고 실력만 맞춘다
  let p = power; let sum = 0; let weight = 0;
  for (let i = 0; i < 12; i++) {
    const cfg = personaConfig(p, last.h, last.t); let gap = 0; let info = 0;
    for (let k = 0; k < 32; k++) { const foe = refs[k % 2]; const m = play(cfg, foe); const q = expect(goal.score, SCORES[foe[1]]); gap += m.w - (m.w + m.l) * q; info += (m.w + m.l) * q * (1 - q); }
    p = clamp(p - (gap / Math.max(info, 4)) * 0.45 / (1 + i * 0.3), ...POWER);
    if ((i === 2 || i === 4) && p > POWER[1] * 0.97) last.t = { ...last.t, tie: last.t.tie * 0.65, reach: last.t.reach + (310 - last.t.reach) * 0.3, stand: last.t.stand + (400 - last.t.stand) * 0.3 }; // 그래도 약하면 패턴을 더 푼다
    if (i >= 4) { sum += p; weight++; }
  }
  return JSON.parse(JSON.stringify(personaConfig(sum / weight, last.h, last.t), (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)));
}

// 눈에 띄는 버릇을 짧은 말로. 보통 값(개발자의 기록과 봇들의 가운데쯤)에서 많이 벗어난 것부터
const USUAL = { raid: 2, hop: 4, shot: 11, dash: 13, counter: 3.5, gap: 335, evB: 0.37, evL: 0.32, evR: 0.31, lowDash: 1, ultWait: 250, snap: 0.24, opDash: 0.45, opShot: 0.8 };
const SAY = { raid: ['자주 파고듭니다', '좀처럼 파고들지 않습니다'], hop: ['자주 구르며 피합니다', '회피를 아낍니다'], shot: ['원거리를 많이 씁니다', '원거리를 적게 씁니다'], dash: ['돌진을 많이 합니다', '돌진을 아낍니다'], counter: ['반격을 자주 노립니다', '반격을 거의 쓰지 않습니다'], gap: ['멀리서 싸웁니다', '붙어서 싸웁니다'], evB: ['뒤로 자주 피합니다'], evL: ['왼쪽으로 자주 피합니다'], evR: ['오른쪽으로 자주 피합니다'], snap: ['돌진과 회피의 틈을 노려 던집니다'], lowDash: ['몰리면 거칠어집니다', '몰리면 물러섭니다'], ultWait: ['필살기를 아껴 둡니다', '필살기를 바로 씁니다'], opDash: ['시작하자마자 돌진합니다'], opShot: ['시작하자마자 원거리를 던집니다'] };
export function describe(trait, count = 3) {
  return Object.keys(SAY).map((k) => ({ k, off: (trait[k] - USUAL[k]) / SPREAD[k] })).filter((x) => Math.abs(x.off) > 0.35 && SAY[x.k][x.off > 0 ? 0 : 1]).sort((a, b) => Math.abs(b.off) - Math.abs(a.off)).slice(0, count).map((x) => SAY[x.k][x.off > 0 ? 0 : 1]);
}
