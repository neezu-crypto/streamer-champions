// 실력 기록. 경기마다 결과와 버릇을 이 브라우저에 쌓고, 실력 점수를 매긴다. 서버로 보내지 않는다.
import { RULES, createState, dist, step } from './sim.js';
import { unpack } from './replay.js';

// 봇의 점수. 봇끼리 1000판씩 겨룬 라운드 승률로 쟀다(초보 0 기준, 400점 차이면 라운드를 10 대 1로 이긴다)
const OLD_FAKER = 1100; // 1차 레전드 봇의 점수. 실제로는 개발자 봇보다 강하지 않아 그 점수로 다시 센다
export const SCORES = { easy: 0, normal: 260, hard: 530, dev: 901, faker: 1110 };
export const MAX = 30; // 최근 몇 판으로 재는지
const KEY = 'streamer-duel:skill';
const START = 260; const SPREAD = 400; // 기록이 적을 때 머무는 점수와 그 폭

export const expect = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));
// 상대의 점수와 라운드 결과 [상대 점수, 이긴 라운드, 진 라운드]를 가장 잘 설명하는 점수
export function rate(list) {
  let r = START;
  for (let i = 0; i < 60; i++) {
    let g = (START - r) / SPREAD ** 2; let h = 1 / SPREAD ** 2; const c = Math.LN10 / 400;
    for (const [foe, w, l] of list) { const p = expect(r, foe); g += c * (w - (w + l) * p); h += c * c * (w + l) * p * (1 - p); }
    r += Math.max(-150, Math.min(150, g / h));
  }
  return Math.round(r);
}

// 한 경기에서 who의 버릇을 센다
export function createTally(who = 0) {
  const n = { frames: 0, dash: 0, shot: 0, evade: 0, counter: 0, hit1: 0, hit2: 0, hit3: 0, shotHit: 0, gap: 0 }; let was = null;
  return {
    n,
    see(s) {
      const me = s.f[who];
      for (const e of s.ev) if (e.f === s.frame && e.k === 'hit' && e.who === who) { if (e.kind === 'dash') n[`hit${e.w}`]++; else if (e.kind === 'shot') n.shotHit++; }
      if (s.phase !== 'fight' || s.cut) { was = null; return; }
      n.frames++; n.gap += dist(me, s.f[1 - who]);
      if (was && n[me.st] !== undefined && (was.st !== me.st || me.t < was.t) && (me.st !== 'dash' || me.step === 1)) n[me.st]++;
      was = { st: me.st, t: me.t };
    },
  };
}
export function habits(list) { // 여러 경기를 합쳐 1분당 횟수와 비율로 바꾼다
  const c = (k) => list.reduce((a, n) => a + n[k], 0); const min = c('frames') / 3600 || 1; const r = (a, b, or) => (b >= 5 ? a / b : or);
  return { dash: c('dash') / min, shot: c('shot') / min, evade: c('evade') / min, counter: c('counter') / min, gap: c('gap') / (c('frames') || 1), shotHit: r(c('shotHit'), c('shot'), 0.25), chain: r(c('hit3'), c('hit1'), 0.5) };
}

// 끝난 경기 하나를 저장할 만큼 줄인다. foe는 상대의 점수
export function digest(rec, foe) {
  const s = createState(rec); const a = unpack(rec.in[0]); const b = unpack(rec.in[1]); const t = createTally();
  for (let i = 0; i < a.length; i++) { step(s, a[i], b[i]); t.see(s); }
  t.n.gap = Math.round(t.n.gap);
  return { foe, w: rec.result.rounds.filter((x) => x === 0).length, l: rec.result.rounds.filter((x) => x === 1).length, n: t.n };
}
const good = (g) => g && [g.foe, g.w, g.l].every(Number.isFinite) && g.n && Object.keys(createTally().n).every((k) => Number.isFinite(g.n[k]) && g.n[k] >= 0);

export function createGrowth(storage) {
  let data = null;
  try { const v = JSON.parse(storage.getItem(KEY) || 'null'); if (v && v.rules === RULES && Array.isArray(v.games)) data = { rules: RULES, games: v.games.filter(good).map((g) => (g.foe === OLD_FAKER ? { ...g, foe: SCORES.dev } : g)).slice(-MAX), beaten: Array.isArray(v.beaten) ? v.beaten.filter((x) => typeof x === 'string') : [] }; } catch { /* 망가진 기록은 버린다 */ }
  const fresh = !data; data ??= { rules: RULES, games: [], beaten: [] };
  const save = () => { try { storage.setItem(KEY, JSON.stringify(data)); return true; } catch { return false; } };
  return {
    fresh,
    count: () => data.games.length,
    score: () => rate(data.games.map((g) => [g.foe, g.w, g.l])),
    games: () => data.games.slice(),
    beaten: () => data.beaten.slice(),
    add(rec, foe) { data.games = [...data.games, digest(rec, foe)].slice(-MAX); return save(); },
    setBeaten(v) { data.beaten = v; return save(); },
  };
}
