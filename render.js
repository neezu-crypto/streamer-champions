// 그림 담당. 상태를 읽기만 한다. alpha로 두 계산 프레임 사이를 메운다.
import { AH, AW, BODY, FPS, MAX_GAUGE, MAX_HP, hitArea, stage } from './sim.js';
import { COMMON, FIGHTERS } from './fighters.js';
import { INK, Pen, clamp01, drawBody, drawCan, drawDumpling, drawHead, drawPing, drawLeaf, drawEgg, drawBug, drawPiece, faceOf, paletteOf, pose } from './rig.js';
import { VIEW_H, VIEW_TOP, createStage, drawFloor } from './stage.js';
import { FONT, KY, drawBack, drawCutin, drawFlames, drawFront, drawScreen, drawSwing, label, shake } from './fx.js';

const SIZE = 0.74; // 캐릭터 그림 배율
const lerp = (a, b, k) => a + (b - a) * k;

export function createRenderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  const ghost = document.createElement('canvas');
  ghost.width = 460; ghost.height = 400;
  const g = ghost.getContext('2d');
  let art = null; let k = 1; let boards = null; // 전광판에 그릴 홍보

  let ox = 0; let oy = 0; // 1280x720 기준 화면을 가운데 두고 남는 폭은 필드로 채운다
  function resize(cssW, cssH, dpr) {
    const q = Math.min(2, dpr); const w = Math.max(320, Math.round(cssW * q)); const h = Math.max(180, Math.round(cssH * q));
    if (canvas.width === w && canvas.height === h && art) return;
    canvas.width = w; canvas.height = h;
    const before = k; k = Math.min(w / 1280, h / 720); ox = (w - 1280 * k) / 2; oy = (h - 720 * k) / 2;
    if (!art || Math.abs(before - k) > 0.02) art = createStage(k, boards);
  }
  const setBoards = (v) => { boards = v; if (art) art = createStage(k, boards); };

  // 필드 전체가 화면을 꽉 채우는 고정 카메라. 쓰러진 순간과 승리 장면에서만 다가간다
  const WIDE = 1280 / AW;
  function camera(s, xs, ys, a) {
    let z = WIDE; let cx = AW / 2; let cy = VIEW_TOP + VIEW_H / 2;
    let who = -1; let q = 0;
    if (s.phase === 'ko') { who = s.f[0].hp <= 0 ? 0 : 1; q = clamp01((s.pt + a) / 14) * 0.5 * (1 - clamp01((s.pt + a - 95) / 24)); }
    if (s.phase === 'over' && s.result >= 0) { who = s.result; q = clamp01((s.pt + a) / 45); q = q * q * (3 - 2 * q); }
    if (who >= 0) { cx = lerp(cx, xs[who], q); cy = lerp(cy, ys[who] * KY - 50, q); z = lerp(z, 1.5, q); }
    const hw = 640 / z; const hh = 360 / z;
    return { cx: Math.max(hw, Math.min(AW - hw, cx)), cy: Math.max(VIEW_TOP + hh, Math.min(VIEW_TOP + VIEW_H - hh, cy)), z };
  }

  const isBack = (f, face) => face !== 'hurt' && face !== 'ko' && face !== 'dizzy' && f.dy < -0.62 && !['win', 'lose', 'getup', 'evade'].includes(f.st);

  function fighter(s, i, x, y, a, alt, calm) {
    const f = s.f[i];
    const t = f.t + (s.stop > 0 || s.cut ? 0 : a);
    const p = pose(f, t, s.frame + a);
    let face = faceOf(f); if (isBack(f, face)) face = 'back';
    const rate = s.stop > 0 && ['hurt', 'launch', 'grab'].includes(f.st) ? Math.min(6, s.stop) : 0;
    const jx = rate ? (s.frame % 2 ? 1 : -1) * rate * (calm ? 0.3 : 1) : 0;
    const gy = y * KY; const z = f.z;
    c.fillStyle = 'rgba(14, 44, 38, .4)'; c.beginPath(); c.ellipse(x + 6, gy + 4, 40 * (1 - Math.min(0.4, z / 260)), 26 * (1 - Math.min(0.4, z / 260)), 0, 0, 7); c.fill();
    drawFlames(c, s, f);
    const vx = f.st === 'ult' ? f.dx * 25 : f.vx; const vy = f.st === 'ult' ? f.dy * 25 : f.vy;
    if ((f.st === 'dash' && stage(f) === 'active') || (f.st === 'evade' && f.t < 17) || (f.st === 'ult' && f.up === 1 && f.ch === 'hanpan')) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 460, 400); g.setTransform(f.face * SIZE, 0, 0, SIZE, 230, 330);
      drawBody(g, f, alt, p, face, s.frame, paletteOf(f.ch, alt).main);
      for (let n = 3; n >= 1; n--) { c.globalAlpha = 0.42 - n * 0.1; c.drawImage(ghost, x - 230 - vx * n * 1.9, gy - 330 - vy * KY * n * 1.9); }
      c.globalAlpha = 1;
    }
    c.save(); c.translate(x + jx, gy - z); c.scale(f.face * SIZE, SIZE);
    if (f.st === 'evade' && f.t < COMMON.evade.inv) c.globalAlpha = 0.72;
    drawBody(c, f, alt, p, face, s.frame, '#fff', 4);
    if (f.inv > 0 && s.frame % 6 < 3) c.globalAlpha = 0.55;
    drawBody(c, f, alt, p, face, s.frame); c.globalAlpha = 1;
    const hit = s.ev.findLast((e) => e.k === 'hit' && e.who === 1 - i); // 맞은 순간 하얗게 번쩍인다
    if (hit && s.frame - hit.f < 5 && !calm) { c.globalAlpha = 0.75 - (s.frame - hit.f) * 0.13; drawBody(c, f, alt, p, face, s.frame, '#fff'); c.globalAlpha = 1; }
    c.restore();
    drawSwing(c, f, a, paletteOf(f.ch, alt).main);
    if (f.st === 'counter' && f.t < COMMON.counter.win) { c.strokeStyle = '#7df0ff'; c.lineWidth = 6; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(x, gy - 50, 74, 82, 0, 0, 7); c.stroke(); c.globalAlpha = 0.16; c.fillStyle = '#7df0ff'; c.fill(); c.globalAlpha = 1; }
    if (f.st === 'down' || face === 'dizzy') for (let n = 0; n < 3; n++) { const an = s.frame * 0.12 + n * 2.1; label(c, '★', x + (f.st === 'down' ? -f.face * 48 : 0) + Math.cos(an) * 34, gy - (f.st === 'down' ? 62 : 158) + Math.sin(an) * 9, 17, '#ffe14d', { skew: 0 }); }
  }

  // 직접 조작하는 캐릭터 위의 노란 '나' 표시. 화면 위 끝에서는 체력 막대 옆으로 옮긴다
  function mine(s, x, Y, a, calm) {
    const side = Y - 84 < VIEW_TOP; const bob = calm || side ? 0 : Math.sin((s.frame + a) * 0.12) * 3;
    c.save(); c.translate(side ? x - 90 : x, side ? Y + 9 : Y - 57 + bob);
    c.beginPath(); c.roundRect(-21, -17, 42, 32, 10);
    if (!side) { c.moveTo(-13, 13); c.lineTo(0, 27); c.lineTo(13, 13); }
    c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#ffd23f'; c.fill();
    label(c, '나', 0, 0, 24, INK, { w: 0, skew: 0 });
    c.restore();
  }

  // 머리 위 체력 막대
  function overhead(s, i, x, y, a, alt, isMe, calm, name, lobby) {
    const f = s.f[i];
    const X = x - 62; const Y = Math.max(VIEW_TOP + 36, y * KY - f.z * 0.5 - 208); const W = 124;
    const first = s.phase === 'intro' && s.round === 1;
    if (lobby) { if (isMe) mine(s, x, Y, a, calm); label(c, name, x, Y - 14, 22, '#fff', { skew: 0, w: 0.3 }); return; }
    if (isMe && s.phase !== 'over' && !(first && s.pt < 113)) mine(s, x, Y, a, calm); // 첫 대사가 끝나면 보인다
    if (s.phase === 'over' || first) return;
    c.fillStyle = INK; c.beginPath(); c.roundRect(X - 4, Y - 4, W + 8, 27, 6); c.fill(); c.fillStyle = '#4a4058'; c.fillRect(X, Y, W, 13);
    const hp = f.hp / MAX_HP;
    const lost = s.ev.reduce((n, e) => (e.k === 'hit' && e.who === 1 - i ? n + e.v * (1 - clamp01((s.frame - e.f + a - 26) / 24)) : n), 0) / MAX_HP;
    c.fillStyle = '#fff'; c.fillRect(X, Y, W * Math.min(1, hp + lost), 13);
    c.fillStyle = hp > 0.5 ? '#56d66b' : hp > 0.25 ? '#ffc531' : '#ff4f43'; c.fillRect(X, Y, W * hp, 13);
    c.fillStyle = 'rgba(27,21,36,.55)'; for (let n = 1; n < 10; n++) c.fillRect(X + (W * n) / 10 - 0.7, Y, 1.4, n === 5 ? 13 : 7);
    c.fillStyle = '#4a4058'; c.fillRect(X, Y + 15, W, 5); c.fillStyle = f.gauge >= MAX_GAUGE && s.frame % 20 < 10 ? '#fff' : '#ffb03a'; c.fillRect(X, Y + 15, (W * f.gauge) / MAX_GAUGE, 5);
    label(c, name, x, Y - 17, 19, paletteOf(f.ch, alt).main === '#2f74ff' ? '#cfe0ff' : '#ffe3cf', { skew: 0, w: 0.3 });
  }

  function shots(s, a, alts) {
    for (const p of s.proj) {
      const q = s.stop > 0 || s.cut ? 0 : a - 1; const x = p.x + p.vx * q; const y = (p.y + p.vy * q) * KY;
      const pal = paletteOf(p.ch, alts[p.by]); const n1 = Math.sqrt(p.vx * p.vx + p.vy * p.vy); const ux = p.vx / n1; const uy = (p.vy / n1) * KY;
      c.fillStyle = 'rgba(14, 44, 38, .35)'; c.beginPath(); c.ellipse(x, y + 2, 20, 12, 0, 0, 7); c.fill();
      c.save(); c.translate(x, y - 46);
      c.fillStyle = p.ref ? '#7df0ff' : p.ch === 'hanpan' ? pal.trim : p.ch === 'jungsu' ? pal.main : p.ch === 'gosu' ? '#d9ffa3' : p.ch === 'chobo' ? '#ffe68a' : p.ch === 'dev' ? '#c7ff5e' : p.ch === 'faker' ? '#ffd976' : '#fff3d6';
      for (let n = 5; n >= 1; n--) { c.globalAlpha = 0.5 - n * 0.08; c.beginPath(); c.arc(-ux * n * 15, -uy * n * 15, 17 - n * 2.4, 0, 7); c.fill(); }
      c.globalAlpha = 1; c.rotate(p.ch === 'jungsu' ? Math.sin((s.frame + a) * 0.4) * 0.4 : (s.frame + a) * 0.35 * (p.vx < 0 ? -1 : 1)); c.scale(0.95, 0.95);
      const paint = (flat, grow) => { const pen = new Pen(c, flat, grow); if (p.ch === 'hanpan') drawCan(pen, pal); else if (p.ch === 'jungsu') drawPing(pen, pal.main); else if (p.ch === 'gosu') drawLeaf(pen, 1.1); else if (p.ch === 'chobo') drawEgg(pen); else if (p.ch === 'dev') drawBug(pen); else if (p.ch === 'faker') { c.translate(0, 26); drawPiece(pen, 'pawn', '#f6f8ff', pal.main, 0.95); } else drawDumpling(pen); };
      paint('#fff', 3); paint(); c.restore();
    }
  }

  // 자세히 보기: 피격 범위(파랑)와 공격 범위(빨강)
  function areas(s) {
    c.save(); c.scale(1, KY); c.lineWidth = 4;
    const ring = (x, y, r, col) => { c.strokeStyle = col; c.fillStyle = col.replace('1)', '.2)'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); };
    for (const f of s.f) { ring(f.x, f.y, BODY, 'rgba(80,190,255,1)'); const h = hitArea(f); if (h) ring(h.x, h.y, h.r, 'rgba(255,60,60,1)'); }
    for (const p of s.proj) ring(p.x, p.y, COMMON.shot.size - BODY, 'rgba(255,60,60,1)');
    c.restore();
  }

  function bubble(text, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    c.font = `800 25px ${FONT}`; const w = c.measureText(text).width + 44;
    const bx = Math.max(24 - x, Math.min(1256 - x - w, -w / 2));
    c.beginPath(); c.moveTo(-10, -4); c.lineTo(0, 20); c.lineTo(14, -4); c.closePath(); c.lineWidth = 9; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.roundRect(bx, -56, w, 54, 18); c.stroke(); c.fillStyle = '#fff'; c.fill();
    c.beginPath(); c.moveTo(-10, -5); c.lineTo(0, 18); c.lineTo(14, -5); c.closePath(); c.fill();
    c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, bx + w / 2, -28);
    c.restore();
  }

  const ICONS = {
    ult: (q) => { for (let n = 0; n < 10; n++) { const an = (n / 10) * Math.PI * 2 - Math.PI / 2; const r = n % 2 ? 5 : 12; q.lineTo(Math.cos(an) * r, Math.sin(an) * r); } q.closePath(); },
    dash: (q) => { q.moveTo(-11, -8); q.lineTo(-2, 0); q.lineTo(-11, 8); q.moveTo(0, -8); q.lineTo(9, 0); q.lineTo(0, 8); },
    shot: (q) => { q.arc(5, 0, 6, 0, 7); q.moveTo(-12, -5); q.lineTo(-5, -5); q.moveTo(-14, 1); q.lineTo(-6, 1); q.moveTo(-11, 7); q.lineTo(-5, 7); },
    counter: (q) => { q.moveTo(0, -11); q.lineTo(10, -7); q.lineTo(9, 3); q.lineTo(0, 11); q.lineTo(-9, 3); q.lineTo(-10, -7); q.closePath(); },
    evade: (q) => { q.moveTo(-12, 6); q.quadraticCurveTo(-4, -14, 6, 0); q.moveTo(9, -7); q.lineTo(7, 3); q.lineTo(-3, 0); },
  };

  const SLOTS = [['dash', 'Q', '돌진', 0], ['shot', 'W', '원거리', 1], ['counter', 'E', '반격', 2], ['ult', 'R', '필살기', -1], ['evade', 'F', '회피', 3]];

  function hud(s, alts, me, spots, names, training) {
    if (s.phase !== 'over') s.f.forEach((f, i) => { // 끝난 뒤에는 결과 창이 나오므로 숨긴다
      if (me >= 0 && i !== me) return; // 직접 조작할 때는 내 정보 칸만 가운데에 둔다
      const X = me >= 0 ? 457 : i !== (s.flip || 0) ? 898 : 16; // 시작한 쪽에 맞춘다
      const under = spots.some(([x, y]) => y > 560 && x > X - 40 && x < X + 406);
      const pal = paletteOf(f.ch, alts[i]); const Y = 616;
      c.save(); c.globalAlpha = under ? 0.38 : 1;
      c.beginPath(); c.roundRect(X, Y, 366, 92, 16); c.fillStyle = 'rgba(27, 21, 36, .88)'; c.fill(); c.lineWidth = 3; c.strokeStyle = me === i ? '#ffd23f' : pal.main; c.stroke();
      label(c, `${names[i]}${me === i ? ' (나)' : ''}`, X + 16, Y + 15, 17, '#fff', { align: 'left', w: 0, skew: 0, max: 240 });
      label(c, `체력 ${f.hp}`, X + 350, Y + 15, 16, '#fff', { align: 'right', w: 0, skew: 0 });
      SLOTS.forEach(([id, key, name, n], q) => {
        const cx = X + 41 + q * 71; const cy = Y + 50; const ult = id === 'ult';
        const left = ult ? 1 - f.gauge / MAX_GAUGE : f.cd[n] / COMMON[id].cd; const now = f.st === id || (id === 'counter' && f.st === 'riposte');
        c.beginPath(); c.roundRect(cx - 24, cy - 22, 48, 44, 11); c.fillStyle = now ? '#ffd23f' : left > 0 ? '#5d5470' : ult ? (s.frame % 24 < 12 ? '#ff7a2e' : '#ffb03a') : pal.main; c.fill();
        c.save(); c.clip(); if (left > 0) { c.fillStyle = 'rgba(12, 7, 22, .55)'; c.fillRect(cx - 24, cy - 22, 48, 44 * left); } c.restore();
        c.lineWidth = 3.5; c.strokeStyle = INK; c.stroke();
        c.save(); c.translate(cx + 5, cy + 1); c.beginPath(); ICONS[id](c); c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 4; c.strokeStyle = now ? INK : left > 0 ? '#bdb3cb' : '#fff'; c.stroke(); c.restore();
        if (training?.cue === id) { c.lineWidth = 5; c.strokeStyle = '#ffd23f'; c.globalAlpha = 0.55 + 0.45 * Math.sin(s.frame * 0.14); c.beginPath(); c.roundRect(cx - 29, cy - 27, 58, 54, 14); c.stroke(); c.globalAlpha = 1; }
        label(c, key, cx - 15, cy - 13, 16, '#fff', { w: 0.35, skew: 0 });
        if (!ult && f.cd[n] > 0) label(c, (f.cd[n] / FPS).toFixed(1), cx + 5, cy + 1, 19, '#fff', { w: 0.3, skew: 0 });
        if (ult && left > 0) label(c, `${Math.floor(f.gauge / 10)}`, cx + 5, cy + 1, 19, '#ffd23f', { w: 0.3, skew: 0 });
        label(c, name, cx, Y + 82, 13, '#fff', { w: 0, skew: 0 });
      });
      c.restore();
    });
    if (training) return; // 연습에서는 그 자리에 안내문이 나온다
    // 가운데 위: 점수와 시간
    c.beginPath(); c.roundRect(470, 10, 340, 62, 18); c.fillStyle = 'rgba(27, 21, 36, .88)'; c.fill();
    s.f.forEach((f, i) => {
      const m = i !== (s.flip || 0) ? -1 : 1; const x = 640 - m * 134;
      c.save(); c.beginPath(); c.arc(x, 41, 25, 0, 7); c.fillStyle = paletteOf(f.ch, alts[i]).main; c.fill(); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); c.clip(); c.translate(x, 46); c.scale(0.43 * m, 0.43); drawHead(c, f.ch, alts[i], faceOf(f)); c.restore();
      for (let n = 0; n < 2; n++) { c.beginPath(); c.arc(x + m * (45 + n * 25), 41, 9, 0, 7); c.fillStyle = s.wins[i] > n ? '#ffd23f' : '#5d5470'; c.fill(); }
    });
    const sec = Math.ceil(s.timer / FPS);
    label(c, String(sec), 640, 36, 38, sec <= 10 ? '#ff6a5a' : '#fff', { w: 0, skew: 0 });
    label(c, s.extra ? '추가' : `${s.round}라운드`, 640, 61, 13, '#cdbfd2', { w: 0, skew: 0 });
  }

  function banner(s, a, toScreen, names) {
    const t = s.pt + a;
    const big = (text, age, size, col = '#fff', y = 300) => label(c, text, 640, y, size, col, { scale: age < 8 ? 2 - 1.0 * (1 - (1 - age / 8) ** 3) : 1, alpha: clamp01(age / 4), w: 0.17 });
    const say = (i, line, from, to) => { if (t < from || t > to) return; const [x, y0] = toScreen(i); const y = Math.max(150, y0); bubble(line, x, y, Math.min(1, (t - from + 1) / 7) * Math.min(1, (to - t + 1) / 6)); };
    if (s.phase === 'intro') {
      const start = s.round === 1 ? 118 : 45;
      if (s.round === 1) s.f.forEach((f, i) => say(i, FIGHTERS[f.ch].lines.intro, 12 + i * 22, 112));
      if (t > start) big(s.extra ? '추가 라운드' : `${s.round}라운드`, t - start, 104, '#fff');
    }
    const go = s.ev.findLast((e) => e.k === 'fight');
    if (go && s.phase === 'fight') { const age = s.frame - go.f + a; if (age < 38) label(c, '시작!', 640, 300, 136, '#ffd23f', { scale: 1 + age * 0.006, alpha: 1 - clamp01((age - 24) / 14), w: 0.17 }); }
    if (s.phase === 'ko' && t > 4) big('쓰러졌다!', t - 4, 130, '#ff4f43', 230);
    if (s.phase === 'time') big('시간 끝!', t, 130, '#ffd23f');
    if (s.phase === 'win') big(s.last < 0 ? '무승부!' : `${names[s.last]} 승!`, t, 100, '#ffd23f', 270);
    if (s.phase === 'over') {
      if (s.result < 0) big('최종 무승부!', t, 110, '#ffd23f', 260);
      else { say(s.result, FIGHTERS[s.f[s.result].ch].lines.win, 20, 1e9); if (s.f[1 - s.result].hp > 0) say(1 - s.result, FIGHTERS[s.f[1 - s.result].ch].lines.lose, 70, 1e9); }
    }
  }

  let cam = { cx: AW / 2, cy: VIEW_TOP + VIEW_H / 2, z: WIDE };

  // 이긴 장면: 두 캐릭터가 겹치거나 화면 끝에 잘리지 않게 보이는 자리만 옮긴다. 경기 계산은 이미 끝났다
  function spread(s, a) {
    const w = s.result; const q = clamp01((s.pt + a) / 30); const e = q * q * (3 - 2 * q); const X = s.f.map((f) => f.x); const GAP = 200;
    const win = Math.max(150, Math.min(AW - 150, X[w])); let lose = Math.max(150, Math.min(AW - 150, X[1 - w])); // 누운 몸이 화면 끝에서 잘리지 않게
    if (Math.abs(lose - win) < GAP) { const d = X[1 - w] >= X[w] ? 1 : -1; lose = win + d * GAP; if (lose < 150 || lose > AW - 150) lose = win - d * GAP; }
    return { ...s, f: s.f.map((f, i) => ({ ...f, x: lerp(f.x, i === w ? win : lose, e) })) };
  }

  // film: 영상 촬영용 카메라. 두 캐릭터의 x·y 목록을 받아 { cx, cy, z, r(기울기) }를 돌려주는 함수다. 주면 점수판·체력 막대·큰 글자를 숨기고 그 자리를 비춘다
  // from: 바로 앞 프레임의 두 캐릭터 위치. 없으면 지금 프레임을 그대로 그린다
  function draw(s, { a = 1, from = null, calm = false, detail = false, me = -1, clicks = [], names = s.f.map((f) => FIGHTERS[f.ch].name), lobby = false, training = null, film = null } = {}) {
    const alts = [false, s.f[0].ch === s.f[1].ch];
    if (s.phase === 'over' && s.result >= 0) { s = spread(s, a - 1); from = null; }
    const near = (i) => from && Math.abs(from[i].x - s.f[i].x) + Math.abs(from[i].y - s.f[i].y) < 90;
    const xs = s.f.map((f, i) => (near(i) ? lerp(from[i].x, f.x, a) : f.x)); const ys = s.f.map((f, i) => (near(i) ? lerp(from[i].y, f.y, a) : f.y));
    const b = a - 1; cam = film ? film(xs, ys) : camera(s, xs, ys, b);
    const [sx, sy] = shake(s, b, calm);
    c.setTransform(k, 0, 0, k, ox, oy); 
    c.save(); if (film && cam.r) { c.translate(640, 360); c.rotate(cam.r); c.translate(-640, -360); }
    c.translate(640 + sx - cam.cx * cam.z, 360 + sy - cam.cy * cam.z); c.scale(cam.z, cam.z);
    drawFloor(c, art);
    drawBack(c, s, Math.max(0, b), alts);
    for (const m of clicks) { const q = m.age / 0.45; c.strokeStyle = '#c9f24b'; c.lineWidth = 6 * (1 - q); c.beginPath(); c.ellipse(m.x, m.y * KY, 34 * (1 - q) + 5, (34 * (1 - q) + 5) * KY, 0, 0, 7); c.stroke(); }
    if (training?.goal) { // 연습에서 가야 할 곳
      const { x, y } = training.goal; const q = calm ? 0.5 : (s.frame % 50) / 50;
      c.lineWidth = 7; c.strokeStyle = '#ffd23f'; c.fillStyle = 'rgba(255, 210, 63, .28)'; c.beginPath(); c.ellipse(x, y * KY, 52, 52 * KY, 0, 0, 7); c.fill(); c.stroke();
      c.globalAlpha = 1 - q; c.lineWidth = 4; c.beginPath(); c.ellipse(x, y * KY, 52 + q * 34, (52 + q * 34) * KY, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
    }
    // 아래쪽에 있을수록 앞에 그린다
    const list = [];
    s.f.forEach((f, i) => list.push({ y: ys[i] + (f.st === 'down' ? -30 : 0), fn: () => fighter(s, i, xs[i], ys[i], b, alts[i], calm) }));
    list.sort((p, q) => p.y - q.y).forEach((o) => o.fn());
    shots(s, a, alts); if (!film || cam.ui) (me === 0 ? [1, 0] : [0, 1]).forEach((i) => overhead(s, i, xs[i], ys[i], b, alts[i], i === me, calm, names[i], lobby)); // 내 것을 맨 위에
    drawFront(c, s, b, alts);
    if (detail) areas(s);
    c.restore();
    if (film && !cam.ui) { drawScreen(c, s, b, calm); if (s.cut) drawCutin(c, s, b, alts[s.cut.who]); return; }
    if (lobby) return; // 시작 화면에서는 필드와 두 캐릭터, 이름만 보인다
    drawScreen(c, s, b, calm); hud(s, alts, me, s.f.map((f, i) => [640 + (xs[i] - cam.cx) * cam.z, 360 + (ys[i] * KY - cam.cy) * cam.z]), names, training);
    banner(s, b, (i) => [640 + (xs[i] - cam.cx) * cam.z, 360 + (ys[i] * KY - cam.cy - 184) * cam.z], names);
    if (s.cut) drawCutin(c, s, b, alts[s.cut.who]);
  }

  // 화면(0~1 비율) 위치가 가리키는 바닥 좌표. 마우스 조준에 쓴다
  const toWorld = (u, v) => ({ x: cam.cx + ((u * canvas.width - ox) / k - 640) / cam.z, y: (cam.cy + ((v * canvas.height - oy) / k - 360) / cam.z) / KY });

  return { resize, draw, toWorld, setBoards };
}
