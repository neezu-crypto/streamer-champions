// 상대가 나오는 순서. 초보 → 중수 → 고수를 이기면 클론과 개발자 봇이 나온다.
// 실력 점수가 개발자 봇보다 낮으면 클론이 먼저, 높으면 개발자 봇이 먼저다. 마지막은 레전드 봇이다.
import { FIGHTERS } from './fighters.js';
import { SCORES } from './growth.js';

export const CLONE = 'clone';
export const levelOf = (ch) => FIGHTERS[ch].level || 'normal';
export const orderOf = (score) => ['chobo', 'jungsu', 'gosu', ...(score > SCORES.dev ? ['dev', CLONE] : [CLONE, 'dev']), 'faker'];
// 아직 못 이긴 상대 중 맨 앞. 모두 이겼으면 고수 다음부터 되풀이한다
export const nextFoe = (beaten, score) => orderOf(score).find((id) => !beaten.includes(id)) || orderOf(score)[3];
// 이기면 다음으로 넘어가고, 지거나 비기면 같은 상대와 다시 한다
export function afterMatch(beaten, foe, winner) {
  if (winner !== 0) return beaten;
  const next = [...new Set([...beaten, foe])];
  return orderOf(0).every((id) => next.includes(id)) ? next.filter((id) => ![CLONE, 'dev', 'faker'].includes(id)) : next;
}
