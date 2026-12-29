// 나의 클론. 쌓인 버릇과 실력 점수에 맞는 봇을 만든다.
// 모의 경기를 돌려 보며 1분당 돌진·원거리·회피·반격 횟수, 거리, 명중률, 실력을 맞춘다.
// 화면이 멈추지 않게 브라우저에서는 clone-worker.js가 대신 부른다.
import { SCORES, createTally, expect, habits, rate } from './growth.js';
import { playOut } from './match.js';

const mix = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const POWER = [-1.5, 1.6];
// power 0은 초보, 1은 개발자 봇쯤의 판단력. 반응 시간은 아무리 잘해도 개발자 봇(14프레임)보다 빨라지지 않는다
export function cloneConfig(power, h) {
  const p = clamp(power, ...POWER);
  return {
    name: '클론', mix: [150, 330], delay: Math.max(14, Math.round(mix(24, 14, p))), react: clamp(mix(0.3, 0.76, p), 0.03, 0.95), jitter: clamp(mix(7, 1.5, p), 0.4, 14),
    aim: clamp(mix(52, 26, p), 8, 100) * h.aim, lead: 0.55, chain: h.chain, rest: [clamp(mix(16, 2, p), 1, 40), clamp(mix(40, 12, p), 5, 90)],
    kite: { gap: 555, turn: 0.1, strike: 310, meet: 0.2, press: 0.059, snipe: 0.02, poke: 0.007, far: 540, hop: 0.032, wait: 236, ultNear: 0.66, ward: h.ward, track: 0.89, side: 0.02 },
    habit: { dash: h.dash, shot: h.shot, evade: h.evade, counter: h.counter, gap: h.gap },
  };
}

const BOTS = [['chobo', 'easy'], ['jungsu', 'normal'], ['gosu', 'hard'], ['dev', 'dev'], ['faker', 'faker']];
const nearest = (score) => BOTS.slice().sort((a, b) => Math.abs(SCORES[a[1]] - score) - Math.abs(SCORES[b[1]] - score));

export const target = (games) => ({ score: rate(games.map((g) => [g.foe, g.w, g.l])), habit: habits(games.map((g) => g.n)), foes: games.map((g) => nearest(g.foe)[0]) });

// games는 growth.js의 기록, ch는 클론의 캐릭터
export function buildClone(games, ch, { seed = 1, rounds = 7 } = {}) {
  const goal = target(games); const want = goal.habit; const refs = nearest(goal.score).filter(([id]) => id !== 'faker').slice(0, 2); // 레전드 봇의 점수는 사람 기준이라 봇끼리 재는 데는 쓰지 않는다
  let power = clamp(goal.score / 901, ...POWER); const h = { dash: 1, shot: 1, evade: 1, counter: 1, gap: 0, aim: 1, ward: 0.05, chain: clamp(Math.sqrt(want.chain), 0.05, 0.97) };
  const kept = []; let id = seed;
  const play = (cfg, foe, seen) => { const t = seen && createTally(); const { state } = playOut({ seed: id++, chars: [ch, foe[0]], levels: [cfg, foe[1]], flip: id % 2 === 0 }, t && ((s) => t.see(s))); return { n: t?.n, r: [SCORES[foe[1]], state.rounds.filter((x) => x === 0).length, state.rounds.filter((x) => x === 1).length] }; };
  for (let i = 0; i < rounds; i++) {
    const cfg = cloneConfig(power, h); const ease = 1 / (1 + i * 0.25);
    const seen = []; for (let k = 0; k < 12; k++) seen.push(play(cfg, goal.foes[Math.floor((k + 0.5) * goal.foes.length / 12)] || refs[0], true).n);
    const got = habits(seen);
    for (const k of ['dash', 'shot', 'evade', 'counter']) h[k] = clamp(h[k] * ((want[k] + 0.3) / (got[k] + 0.3)) ** (0.9 * ease), 0.02, 12);
    h.gap = clamp(h.gap + (want.gap - got.gap) * 0.9 * ease, -350, 350);
    h.aim = clamp(h.aim * ((got.shotHit + 0.05) / (want.shotHit + 0.05)) ** (0.8 * ease), 0.2, 3);
    h.ward = clamp(h.ward * ((want.shotHit + 0.05) / (got.shotHit + 0.05)) ** (2 * ease), 0.002, 0.8); // 잘 맞히는 사람일수록 파고드는 상대를 노려 쏜다
    h.chain = clamp(h.chain + (want.chain - got.chain) * 0.5 * ease, 0.05, 0.97);
    // 실력은 점수가 가까운 두 봇과의 라운드 승률로 맞춘다
    let gap = 0; let n = 0; for (let k = 0; k < 20; k++) { const [foe, w, l] = play(cfg, refs[k % 2]).r; gap += w - (w + l) * expect(goal.score, foe); n += w + l; }
    power = clamp(power - (gap / n) * 1.5 * ease, ...POWER);
    if (i >= rounds / 2) kept.push({ power, ...h });
  }
  const last = Object.fromEntries(Object.keys(kept[0]).map((k) => [k, kept.reduce((a, x) => a + x[k], 0) / kept.length])); // 우연히 흔들린 값을 줄이려고 뒤쪽 값을 평균 낸다
  // 버릇은 여기서 굳히고, 남은 모의 경기는 모두 실력을 맞추는 데 쓴다. 클론에게 가장 중요한 것은 플레이어와 실력이 같은 것이다
  let p = last.power; let sum = 0; let weight = 0;
  for (let i = 0; i < 12; i++) {
    const cfg = cloneConfig(p, last); let gap = 0; let info = 0;
    for (let k = 0; k < 32; k++) { const [foe, w, l] = play(cfg, refs[k % 2]).r; const e = expect(goal.score, foe); gap += w - (w + l) * e; info += (w + l) * e * (1 - e); }
    p = clamp(p - (gap / Math.max(info, 4)) * 0.45 / (1 + i * 0.3), ...POWER);
    if (i >= 4) { sum += p; weight++; }
  }
  const cfg = cloneConfig(sum / weight, last);
  return JSON.parse(JSON.stringify(cfg, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v)));
}
