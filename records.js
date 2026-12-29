// 버릇 봇에 쓸 경기 기록 고르기와 '누구 봇일까요' 시험의 계산(개발자용)
import { FIGHTERS } from './fighters.js';
import { levelOf } from './foe.js';
import { SCORES } from './growth.js';
import { DEV_VERSION, FAKER_VERSION } from './measure.js';
import { FORMAT } from './replay.js';
import { RULES } from './sim.js';

export const NEED = 5; // 버릇 봇을 만드는 데 필요한 최소 판 수
const LATEST = { dev: DEV_VERSION, faker: FAKER_VERSION };
const usable = (r) => r && r.v === FORMAT && r.rules === RULES && Array.isArray(r.in) && r.in.length === 2 && r.in.every((x) => typeof x === 'string') && Number.isInteger(r.seed) && Array.isArray(r.result?.rounds) && Array.isArray(r.chars) && r.chars.length === 2 && r.chars.every((id) => Object.hasOwn(FIGHTERS, id))
  && r.levels?.[0] === 'human' && typeof r.levels[1] === 'string' && !(LATEST[r.chars[1]] && r.bot && r.bot !== LATEST[r.chars[1]]);
// 사람이 봇과 한 경기 가운데 최근 30판. 겹치는 경기는 하나만 센다
export function pickRecords(matches) {
  const seen = new Set();
  return matches.filter(usable).filter((r) => { const k = `${r.seed}-${r.frames}`; if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(-30)
    .map((r) => ({ foe: SCORES[levelOf(r.chars[1])], rec: { v: r.v, rules: r.rules, seed: r.seed, chars: r.chars, flip: !!r.flip, in: r.in, result: r.result } }));
}

// 문제 순서. 모두 비슷한 횟수로 나오게 하고 섞는다
export function askOrder(people, count, rnd = Math.random) {
  const list = Array.from({ length: count }, (_, i) => i % people);
  for (let i = count - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}
// 아무렇게나 골라도 count개 가운데 hit개 이상 맞힐 확률
export function luck(count, hit, people) {
  const p = 1 / people; let sum = 0;
  for (let k = hit; k <= count; k++) { let c = 1; for (let i = 0; i < k; i++) c = (c * (count - i)) / (i + 1); sum += c * p ** k * (1 - p) ** (count - k); }
  return sum;
}
