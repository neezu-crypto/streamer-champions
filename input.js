// 사람의 조작. 마우스로 누른 자리와 가리킨 자리를 봇과 똑같은 명령으로 바꾼다.
import { AH, AW, BTN, command } from './sim.js';

// 한글 입력 상태에서도 되도록 글자가 아니라 자판 위치로 읽는다
const KEYS = { KeyQ: BTN.DASH, KeyW: BTN.SHOT, KeyE: BTN.COUNTER, KeyR: BTN.ULT, KeyF: BTN.EVADE };
const FOLLOW = 3; // 누르고 있는 동안 커서가 움직이면 이 프레임마다 목적지를 새로 잡는다
const RENEW = 12; // 커서가 그대로여도 이 프레임마다 다시 명령한다. 맞거나 스킬을 쓴 뒤에도 이동이 이어진다

export function createInput(canvas, toWorld, active) {
  let mouse = null; // 화면 위 위치(0~1)
  let holding = null; // 이동 버튼을 누르고 있는 포인터
  let queue = []; let since = 0; let sent = null; let clicks = [];

  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { u: (e.clientX - r.left - canvas.clientLeft) / canvas.clientWidth, v: (e.clientY - r.top - canvas.clientTop) / canvas.clientHeight }; };
  const aim = () => { const p = mouse ? toWorld(mouse.u, mouse.v) : { x: AW / 2, y: AH / 2 }; return { x: Math.max(0, Math.min(AW, p.x)), y: Math.max(0, Math.min(AH, p.y)) }; };
  const release = () => { holding = null; queue = []; since = 0; };

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    mouse = spot(e);
    if (!active() || (e.button !== 0 && e.button !== 2)) return;
    e.preventDefault(); document.activeElement?.blur?.();
    holding = e.pointerId; queue.push(BTN.MOVE); since = 0;
    clicks.push({ ...aim(), age: 0 });
  });
  addEventListener('pointermove', (e) => { mouse = spot(e); });
  addEventListener('pointerup', (e) => { if (e.pointerId === holding) holding = null; });
  addEventListener('pointercancel', (e) => { if (e.pointerId === holding) holding = null; });
  addEventListener('keydown', (e) => {
    if (!active() || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
    const bit = KEYS[e.code] || (e.code === 'KeyS' ? BTN.STOP : 0);
    if (bit) { e.preventDefault(); queue.push(bit); }
  });
  addEventListener('blur', release);

  return {
    release,
    // 이번 계산 프레임의 명령 하나
    next() {
      let bits = queue.shift() || 0;
      const p = aim();
      since++;
      if (!bits && holding !== null) {
        const moved = !sent || Math.abs(p.x - sent.x) + Math.abs(p.y - sent.y) > 5;
        if (since >= (moved ? FOLLOW : RENEW)) bits = BTN.MOVE;
      }
      if (!bits) return 0;
      if (bits === BTN.MOVE) { since = 0; sent = p; }
      return command(bits, p.x, p.y);
    },
    clicks(dt) { clicks = clicks.filter((c) => (c.age += dt) < 0.45); return clicks; },
  };
}
