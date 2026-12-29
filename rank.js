// 랭킹 모드의 규칙: 배치경기 5판, 레이팅, 매칭, 순위표. 화면을 다루지 않는다.
// 지금은 서버 없이 이 브라우저에서 계산하고 저장하는 시험판이다. 서버가 생기면 경기 확인·점수·상대 고르기를 서버로 옮긴다.
import { RULES } from './sim.js';
import { SCORES, expect, rate } from './growth.js';

// 화면과 서버의 전투·봇 계산이 같은지 견주는 번호. sim, fighters, ai, foe, match, replay를 고치면 올린다(시험이 알려 준다). 서버를 먼저 배포한다
export const RANK_VERSION = 1;
export const PLACE = 5; // 배치경기 판 수. 끝나면 첫 레이팅과 임시 봇이 생긴다
export const FULL = 10; // 이만큼 끝내면 임시를 떼고 순위에 들어간다
export const SHIFT = 1000; // 화면에 보이는 레이팅 = 봇 점수 + 1000
const K = 32; const NEAR = 150; const WIDE = 300; const REST = 3; // 최근 REST판에서 만난 봇은 쉰다
const KEY = 'streamer-duel:rank'; const KEPT = 30;
export const BASE = [['chobo', 'easy'], ['jungsu', 'normal'], ['gosu', 'hard'], ['dev', 'dev']].map(([ch, level]) => ({ id: ch, ch, level, score: SCORES[level], base: true }));
// 레전드 봇. 배치경기에는 나오지 않는다. 그 뒤에는 직접 도전하거나, 맞는 스트리머 봇이 없고 점수가 높으면 만난다
export const LEGEND = { id: 'faker', ch: 'faker', level: 'faker', score: SCORES.faker, base: true };

// 점수 차이로 라운드 승률을 구하고, 3판 2선승의 경기 승률로 바꾼다. 라운드 승률을 그대로 쓰면 잘하는 사람의 레이팅이 부풀려진다
export const winChance = (a, b) => { const p = expect(a, b); return p * p * (3 - 2 * p); };
// 경기 하나의 점수 변화. result는 이김 1, 비김 0.5, 짐 0. 점수는 봇 점수 기준(1000을 더하기 전)
export const change = (mine, foe, result) => Math.round(K * (result - winChance(mine, foe)));
const closest = (list, score) => list.slice().sort((a, b) => Math.abs(a.score - score) - Math.abs(b.score - score))[0];

// 배치경기 상대: 중수 봇부터, 그다음은 지금까지 잰 점수와 가장 가까운 기본 봇
export const placeFoe = (list) => (list.length ? closest(BASE, rate(list)) : BASE[1]);
// 배치경기 뒤의 상대: ±150 → ±300 → 가장 가까운 기본 봇. 최근에 만난 봇은 뺀다
export function matchFoe(score, pool, recent = [], rnd = Math.random) {
  const free = pool.filter((p) => !recent.slice(-REST).includes(p.id));
  for (const range of [NEAR, WIDE]) { const list = free.filter((p) => Math.abs(p.score - score) <= range); if (list.length) return list[Math.floor(rnd() * list.length)]; }
  return closest([...BASE, LEGEND], score);
}

const good = (g) => g && typeof g.id === 'string' && [g.foe, g.w, g.l].every(Number.isFinite);
export function createRank(storage, pool, rnd = Math.random) {
  const empty = () => ({ rules: RULES, done: 0, games: [], score: null, now: null, wins: 0, losses: 0 });
  let d = empty();
  try { const v = JSON.parse(storage.getItem(KEY) || 'null'); if (v && v.rules === RULES && Array.isArray(v.games) && v.games.every(good) && Number.isInteger(v.done) && (v.score === null || Number.isFinite(v.score))) d = { ...empty(), ...v }; } catch { /* 망가진 기록은 버린다 */ }
  const save = () => { try { storage.setItem(KEY, JSON.stringify(d)); return true; } catch { return false; } };
  const results = () => d.games.map((g) => [g.foe, g.w, g.l]);
  const stage = () => (d.score === null ? 'place' : d.done < FULL ? 'temp' : 'full');
  const find = (id) => pool.find((p) => p.id === id) || [...BASE, LEGEND].find((p) => p.id === id);

  // 경기 하나를 적는다. n은 버릇을 센 값이며, 나간 경기에는 없다. 나간 경기는 진 것으로 세지만 판 수에는 넣지 않는다
  function settle(w, l, result, n) {
    if (!d.now) return null;
    const foe = d.now; const before = d.score; d.now = null; d.games = [...d.games, { id: foe.id, foe: foe.score, w, l, ...(n ? { n } : {}) }].slice(-KEPT);
    if (n) d.done++;
    if (result === 1) d.wins++; else if (result === 0) d.losses++;
    if (before !== null) d.score = Math.max(-SHIFT, before + change(before, foe.score, result));
    else if (d.done >= PLACE) d.score = rate(results());
    const saved = save();
    return { saved, first: before === null && d.score !== null, diff: before === null ? 0 : d.score - before, full: !!n && d.done === FULL };
  }
  const quit = () => settle(0, 2, 0, null);
  const left = d.now ? quit() : null; // 경기 도중에 창을 닫거나 새로고침했으면 진 것으로 센다
  return {
    left, stage, quit,
    done: () => d.done,
    rating: () => (d.score === null ? null : d.score + SHIFT),
    record: () => [d.wins, d.losses],
    habits: () => d.games.filter((g) => g.n).map((g) => ({ foe: g.foe, w: g.w, l: g.l, n: g.n })),
    // 상대를 정하고 바로 저장한다. 상대를 본 뒤에는 바꿀 수 없다. legend면 레전드 봇에게 도전한다
    begin(legend = false) {
      const foe = stage() === 'place' ? placeFoe(results()) : legend ? LEGEND : matchFoe(d.score, pool, d.games.map((g) => g.id), rnd);
      d.now = { id: foe.id, score: foe.score }; save(); return find(foe.id);
    },
    finish(rounds, winner, n) { return settle(rounds.filter((x) => x === 0).length, rounds.filter((x) => x === 1).length, winner === 0 ? 1 : winner === 1 ? 0 : 0.5, n); },
    // 순위표. 임시인 사람은 넣지 않는다. 점수가 같으면 같은 순위다
    table(name) {
      const list = pool.map((p) => ({ name: p.name, rating: p.score + SHIFT, me: false })); if (stage() === 'full') list.push({ name, rating: d.score + SHIFT, me: true });
      list.sort((a, b) => b.rating - a.rating); return list.map((x) => ({ ...x, place: list.findIndex((y) => y.rating === x.rating) + 1 }));
    },
    clear() { d = empty(); return save(); },
  };
}
