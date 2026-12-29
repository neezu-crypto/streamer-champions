// 실력 측정: 정해진 순서로 33판을 치르고 모든 경기를 이 브라우저에 모은다. 개발자용이다.
import { RULES } from './sim.js';

export const WARM = 3; // 손 풀기. 분석에서 뺀다
export const TOTAL = 33;
const KEY = 'streamer-duel:measure';
const TURN = [['chobo', 'jungsu', 'gosu'], ['jungsu', 'gosu', 'chobo'], ['gosu', 'chobo', 'jungsu']];
// n번째(0부터) 경기의 상대. 세 봇이 11판씩 나오고 순서가 돌아간다
export const foeOf = (n) => TURN[Math.floor(n / 3) % 3][n % 3];

// 봇과의 대결 기록. 순서 없이 원하는 만큼 하고, 분석에서 빼는 경기가 없다
export const DUELS = 60;
export const DEV_VERSION = 2; // 개발자 봇을 고칠 때마다 올린다. 전적은 지금 버전과의 경기만 센다
export const FAKER_VERSION = 3; // 레전드 봇도 같다
// 봇마다 기록을 따로 모은다. 개발자 봇의 저장 이름은 예전 그대로 둔다
export const createDuel = (storage, foe = 'dev') => createMeasure(storage, { key: foe === 'dev' ? 'streamer-duel:duel' : `streamer-duel:duel-${foe}`, total: DUELS, warm: 0, kind: 'streamer-champions-duel' });

export function createMeasure(storage, { key = KEY, total = TOTAL, warm = WARM, kind = 'streamer-champions-measure' } = {}) {
  let list = [];
  try { const v = JSON.parse(storage.getItem(key) || '[]'); if (Array.isArray(v)) list = v.filter((r) => r && r.rules === RULES && Array.isArray(r.in) && r.result).slice(0, total); } catch { list = []; }
  const save = (next) => { try { storage.setItem(key, JSON.stringify(next)); list = next; return true; } catch { return false; } };
  return {
    count: () => list.length,
    score: (bot) => [0, 1, -1].map((w) => list.filter((r) => r.result.winner === w && (r.bot || 1) === bot).length), // [이김, 짐, 비김]
    char: () => list[0]?.chars[0], // 도중에 캐릭터를 바꾸지 않게 첫 경기의 캐릭터로 이어 간다
    done: () => list.length >= total,
    add: (rec, at) => list.length < total && save([...list, { ...rec, at }]),
    clear: () => save([]),
    file: () => JSON.stringify({ kind, v: 1, warm, matches: list }),
  };
}
