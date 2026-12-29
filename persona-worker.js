import { buildPersona, describe, digestPersona, goalOf } from './persona.js';
// 다시 보기 기록을 받아 버릇을 재고 봇까지 만든다. records: [{ rec, foe }] 오래된 것부터
onmessage = (e) => { const { records, ch } = e.data; const games = records.map(({ rec, foe }) => digestPersona(rec, foe)); const goal = goalOf(games); postMessage({ cfg: buildPersona(games, ch), say: describe(goal.trait), score: goal.score }); };
