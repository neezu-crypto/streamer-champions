// 랭킹 모드의 두 통로. 화면(main.js)은 어느 쪽인지 모르고 같은 방법으로 쓴다.
// createOnline: 서버가 상대·시작값·점수를 정한다. createLocal: 서버 없이 이 컴퓨터에서 해 보는 시험판(개발용).
import { describe, digestPersona, goalOf } from './persona.js';
import { FIGHTERS } from './fighters.js';
import { FULL, RANK_VERSION, SHIFT, createRank } from './rank.js';

const KEEP = 'streamer-duel:rank-send'; // 아직 서버가 받지 못한 결과. 인터넷이 끊겨도 다음에 다시 보낸다

// call(보낼 값) → 서버의 답
export function createOnline(store, call) {
  let game = null;
  const hold = (v) => { try { store.setItem(KEEP, v ? JSON.stringify(v) : ''); } catch { /* 저장이 안 되면 바로 보내는 것만 한다 */ } };
  const held = () => { try { return JSON.parse(store.getItem(KEEP) || 'null'); } catch { return null; } };
  async function send(q) {
    try { const r = await call({ action: 'submit', mid: q.mid, in: q.in }); hold(null); return r; } catch (e) { if (e?.code === 'functions/not-found' || e?.code === 'functions/invalid-argument') hold(null); throw e; }
  }
  return {
    online: true,
    async load() { const q = held(); if (q) { try { await send(q); } catch (e) { if (held()) throw e; } } return call({ action: 'state' }); },
    join: () => call({ action: 'join', agreed: true }),
    async begin(ch, flip, legend = false) {
      const { game: g, left } = await call({ action: 'begin', ch, flip, legend, version: RANK_VERSION }); game = g;
      return { seed: g.seed, foe: { ch: g.foe, level: g.level, name: g.base ? FIGHTERS[g.name].name : `${g.name} 봇`, rating: g.rating }, left };
    },
    async finish(rec) { const q = { mid: game.mid, in: rec.in[0] }; hold(q); return send(q); },
    quit: () => call({ action: 'quit', mid: game.mid }),
    board: () => call({ action: 'board' }),
    leave: () => call({ action: 'leave' }),
  };
}

export function createLocal(store, pool, name) {
  let rank = createRank(store, pool); let foe = null;
  const view = () => { const stage = rank.stage(); const [wins, losses] = rank.record(); return { name: name(), stage, done: rank.done(), rating: rank.rating(), wins, losses, habit: stage === 'place' ? [] : describe(goalOf(rank.habits()).trait), place: stage === 'full' ? rank.table(name()).find((x) => x.me).place : null }; };
  return {
    online: false,
    async load() { rank = createRank(store, pool); return { view: view(), left: rank.left ? rank.left.diff : null }; },
    async begin(ch, flip, legend = false) { foe = rank.begin(legend); return { seed: undefined, foe: { ch: foe.ch, level: foe.base ? foe.level : foe.cfg, name: foe.base ? FIGHTERS[foe.ch].name : foe.name, rating: foe.score + SHIFT }, left: null }; },
    async finish(rec) { const r = rank.finish(rec.result.rounds, rec.result.winner, digestPersona(rec, foe.score).n); return { ...r, view: view() }; },
    async quit() { const r = rank.quit(); return { view: view(), diff: r ? r.diff : 0 }; },
    async board() { return { rows: rank.table(name()), need: Math.max(0, FULL - rank.done()) }; },
    async leave() { rank.clear(); return { ok: true }; },
  };
}
