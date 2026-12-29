// 경기 기록. 화면이 아니라 프레임마다의 입력을 저장하고, 볼 때는 그 입력을 step에 다시 넣는다.
import { FIGHTERS } from './fighters.js';
import { RULES, clone, createState, hash, step } from './sim.js';

export const FORMAT = 1;
const SNAP = 60;
const RECENT = 10;
const KEEP = 10;
const KEY = 'streamer-duel:replays';

// 같은 입력이 이어지는 구간을 "입력값.길이"로 묶는다(36진수)
export function pack(list) {
  const out = [];
  for (let i = 0; i < list.length;) {
    let n = 1;
    while (i + n < list.length && list[i + n] === list[i]) n++;
    out.push(list[i].toString(36) + (n > 1 ? `.${n.toString(36)}` : ''));
    i += n;
  }
  return out.join(' ');
}

export function unpack(text) {
  const out = [];
  if (!text) return out;
  for (const run of text.split(' ')) {
    const [v, n] = run.split('.');
    const value = parseInt(v, 36);
    for (let k = n ? parseInt(n, 36) : 1; k > 0; k--) out.push(value);
  }
  return out;
}

export function createRecorder(cfg) {
  const a = [];
  const b = [];
  return {
    push(x, y) { a.push(x); b.push(y); },
    finish(s) {
      return {
        v: FORMAT, rules: RULES, seed: cfg.seed, chars: cfg.chars.slice(), levels: cfg.levels.slice(), stage: 'field',
        ...(cfg.flip ? { flip: true } : {}),
        ...(cfg.names ? { names: cfg.names.slice() } : {}), // 보여 주기만 하고 계산에는 쓰지 않는다
        frames: a.length, in: [pack(a), pack(b)],
        result: { winner: s.result, wins: s.wins.slice(), rounds: s.rounds.slice(), hash: hash(s) },
      };
    },
  };
}

// 되감기가 되는 재생기. 60프레임마다 상태를 통째로 복사해 두고 가까운 곳부터 다시 계산한다.
export function openReplay(rec) {
  if (rec.v !== FORMAT || rec.rules !== RULES || !rec.chars.every((id) => FIGHTERS[id])) return null; // 없어진 캐릭터의 옛 경기도 재생하지 않는다
  const in1 = unpack(rec.in[0]);
  const in2 = unpack(rec.in[1]);
  const total = in1.length;
  const s = createState(rec);
  const snaps = [clone(s)];
  const marks = [];
  const rounds = [];
  const scan = () => {
    for (const e of s.ev) {
      if (e.f !== s.frame) continue;
      if (e.k === 'round') rounds.push(e.f);
      if (e.k === 'cutin') marks.push({ f: e.f, k: 'ult', who: e.who });
      if (e.k === 'counter') marks.push({ f: e.f, k: 'counter', who: e.who });
      if (e.k === 'ko') marks.push({ f: e.f, k: 'ko', who: e.who });
    }
  };
  scan();
  for (let i = 0; i < total; i++) {
    step(s, in1[i], in2[i]);
    scan();
    if (s.frame % SNAP === 0) snaps.push(clone(s));
  }
  const same = hash(s) === rec.result.hash;
  let cur = clone(snaps[0]);
  return {
    total, marks, rounds, same,
    get state() { return cur; },
    inputs: () => (cur.frame ? [in1[cur.frame - 1], in2[cur.frame - 1]] : [0, 0]),
    next() {
      if (cur.frame < total) step(cur, in1[cur.frame], in2[cur.frame]);
      return cur;
    },
    seek(frame) {
      const to = Math.max(0, Math.min(total, Math.round(frame)));
      if (to < cur.frame || to - cur.frame >= SNAP) cur = clone(snaps[Math.floor(to / SNAP)]);
      while (cur.frame < to) step(cur, in1[cur.frame], in2[cur.frame]);
      return cur;
    },
  };
}

// 이 브라우저에만 저장한다. 최근 10경기 + 보관 10경기.
export function createLibrary(storage) {
  let list = [];
  try {
    const raw = JSON.parse(storage.getItem(KEY) || '[]');
    if (Array.isArray(raw)) list = raw.filter((r) => r && r.id && Array.isArray(r.in) && r.result);
  } catch { list = []; }

  const trim = () => {
    let n = 0;
    list = list.filter((r) => r.kept || ++n <= RECENT);
  };
  const save = () => {
    try { storage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
  };
  return {
    all: () => list.slice(),
    // 저장 공간이 부족하면 false. 경기는 그대로 이어진다
    add(rec, id, at) {
      const before = list;
      list = [{ ...rec, id, at, kept: false }, ...list];
      trim();
      if (save()) return true;
      list = before;
      return false;
    },
    // 'ok' | 'full'(보관함이 가득 참) | 'fail'(저장 공간 부족)
    keep(id, on) {
      const r = list.find((x) => x.id === id);
      if (!r) return 'fail';
      if (on && list.filter((x) => x.kept).length >= KEEP) return 'full';
      const before = list;
      list = list.map((x) => (x.id === id ? { ...x, kept: on } : x));
      trim();
      if (save()) return 'ok';
      list = before;
      return 'fail';
    },
  };
}
