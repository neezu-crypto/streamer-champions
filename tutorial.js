// 처음 한 번 하는 연습. 본게임과 같은 step을 쓰고, 상대만 정해진 대로 움직인다. 기록은 남기지 않는다.
import { AH, AW, BTN, MAX_GAUGE, MAX_HP, ROUND_FRAMES, command, createState, dist, step } from './sim.js';
import { FIGHTERS, TUTORIAL_IDS } from './fighters.js';

const GOOD = 55; // '좋아요!'를 보여 주는 프레임
const END = 120; // 마지막 안내를 보여 주는 프레임
const SHOT_GAP = 110; // 연습 상대가 다시 쏘기까지
const now = (s, k, ok = () => true) => s.ev.some((e) => e.k === k && e.f === s.frame && ok(e));

// 단계마다 { id: 강조할 스킬 칸, title, hint, need: 채울 횟수, spots: 갈 곳, shoots: 상대가 쏘는지, got: 이번 프레임에 채운 횟수 }
const stepsFor = (ult) => [
  { id: 'move', title: '마우스로 이동하기', hint: '노란 동그라미를 클릭하세요. 누르고 있으면 계속 따라갑니다.', need: 3, spots: [{ x: 300, y: 660 }, { x: 640, y: 720 }, { x: 420, y: AH / 2 }], got: (s, m) => (dist(s.f[0], m.goal) < 55 ? 1 : 0) },
  { id: 'shot', title: 'W 원거리', hint: '마우스로 상대를 가리키고 W를 눌러 맞히세요.', need: 1, got: (s) => (now(s, 'hit', (e) => e.who === 0 && e.kind === 'shot') ? 1 : 0) },
  { id: 'dash', title: 'Q 돌진', hint: '상대에게 다가가 상대를 가리키고 Q를 누르세요. 맞으면 바로 Q를 또 눌러 이어 때립니다.', need: 3, got: (s) => (now(s, 'hit', (e) => e.who === 0 && e.kind === 'dash') ? 1 : 0) },
  { id: 'evade', title: 'F 회피', hint: '상대가 쏘면 마우스로 피할 쪽을 가리키고 F를 누르세요.', need: 1, shoots: true, got: (s, m) => (m.slipped() ? 1 : 0) },
  { id: 'counter', title: 'E 반격', hint: '상대가 쏜 것이 닿기 직전에 E를 누르세요. 그대로 되돌려 보냅니다.', need: 1, shoots: true, got: (s) => (now(s, 'counter', (e) => e.who === 0) ? 1 : 0) },
  { id: 'ult', title: `R 필살기 · ${ult}`, hint: '게이지가 가득 찼습니다. 상대를 가리키고 R을 누르세요.', need: 1, got: (s) => (now(s, 'hit', (e) => e.who === 0 && e.kind === 'ult') ? 1 : 0) },
];

// human: 프레임마다 내 명령.
export function createTutorial({ char = TUTORIAL_IDS[0], name, flip = false }, human) {
  const foe = TUTORIAL_IDS.find((id) => id !== char);
  const state = createState({ seed: 7, chars: [char, foe], flip });
  while (state.phase !== 'fight') step(state, 0, 0);
  state.ev = [];
  const [me, bot] = state.f;
  const list = stepsFor(FIGHTERS[char].skills.ult);
  let n = 0; let count = 0; let good = 0; let end = 0; let gap = 0; let tried = false; let slip = false;
  const cur = () => list[n];

  // 연습 상대: 쏘는 단계에서는 거리를 벌리고 쏘고, 나머지는 가만히 서 있는다
  function rival() {
    if (good || !cur() || !['idle', 'walk'].includes(bot.st)) return 0;
    if (cur().id === 'ult') return dist(me, bot) > 520 ? command(BTN.MOVE, me.x, me.y) : command(BTN.STOP); // 필살기가 닿는 거리로 온다
    if (!cur().shoots) return 0;
    if (dist(me, bot) < 420) return command(BTN.MOVE, me.x < 720 ? 1180 : 260, AH / 2);
    if (gap > 0 || state.proj.length || !['idle', 'walk'].includes(me.st)) return 0;
    gap = SHOT_GAP;
    return command(BTN.SHOT, me.x, me.y);
  }

  const m = {
    tutorial: true, saved: false, state,
    cfg: { chars: [char, foe], names: [name, '연습 상대'] },
    get goal() { const p = !good && cur()?.spots?.[count]; return p ? { x: flip ? AW - p.x : p.x, y: p.y } : null; },
    get cue() { return !good && cur() ? cur().id : ''; },
    slipped: () => slip,
    done: () => end >= END,
    guide() {
      if (!cur()) return { no: '연습 끝', title: '준비 끝!', hint: '이제 본격 게임을 시작합니다.', good: true };
      const c = cur();
      return { no: `연습 ${n + 1} / ${list.length}`, title: good ? '좋아요!' : c.title + (c.need > 1 ? ` (${count}/${c.need})` : ''), hint: good ? '' : c.hint, good: !!good };
    },
    tick() {
      const flying = state.proj.length > 0;
      step(state, human(state), rival());
      if (gap > 0) gap--;
      // 연습에서는 쓰러지지 않고, 시간이 줄지 않고, 스킬이 빨리 돌아온다
      state.timer = ROUND_FRAMES;
      for (const f of state.f) {
        f.hp = Math.max(300, f.hp);
        if (f.hp < 600 && ['idle', 'walk'].includes(f.st)) f.hp = MAX_HP;
        for (let k = 0; k < 4; k++) f.cd[k] = Math.min(f.cd[k], 80);
      }
      bot.gauge = 0;
      if (me.st !== 'ult') me.gauge = cur()?.id === 'ult' && !good ? MAX_GAUGE : 0;
      // 날아오는 동안 회피를 쓰고 맞지 않았으면 피한 것으로 본다
      slip = false;
      if (flying && me.st === 'evade') tried = true;
      if (now(state, 'hit', (e) => e.who === 1)) tried = false;
      if (tried && (now(state, 'dodge', (e) => e.who === 0) || !state.proj.length)) { slip = true; tried = false; }

      if (!cur()) { end++; return; }
      if (good) { if (--good === 0) { n++; count = 0; gap = 50; tried = false; } return; }
      count += cur().got(state, m);
      if (count >= cur().need) good = GOOD;
    },
  };
  return m;
}
