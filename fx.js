// 타격 연출. 이전 화면에 쌓지 않고 "발생 프레임과 씨앗값"만으로 지금 모습을 계산한다.
// 그래서 되감거나 건너뛰어도 그 프레임의 모습이 언제나 같다.
// 좌표: 바닥의 (x, y)는 화면에서 (x, y * KY)이고, 높이 h만큼 위로 올라간다.
import { AW, CUTIN, beatSpot } from './sim.js';
import { COMMON, FIGHTERS } from './fighters.js';
import { INK, Pen, clamp01, drawBowl, drawError, drawHead, drawCursor, drawLeaf, drawPiece, paletteOf } from './rig.js';

export const KY = 0.72;
export const FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const out = (k) => 1 - (1 - clamp01(k)) ** 3;
const rand = (r, i) => { let v = Math.imul(r ^ Math.imul(i + 1, 0x9e3779b1), 0x85ebca6b); v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

export function label(c, text, x, y, size, fill, { ink = INK, w = 0.2, align = 'center', skew = -0.12, scale = 1, rot = 0, alpha = 1, max } = {}) { // max: 이보다 길면 좁혀 쓴다
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y); c.rotate(rot); c.transform(scale, 0, skew * scale, scale, 0, 0);
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (w) { c.strokeStyle = ink; c.lineWidth = size * w; c.strokeText(text, 0, 0, ...(max ? [max] : [])); }
  c.fillStyle = fill; c.fillText(text, 0, 0, ...(max ? [max] : []));
  c.restore();
}

function burst(c, x, y, r, n, seed, fill) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + rand(seed, 90) * 6;
    const q = i % 2 ? r * 0.42 : r * (0.75 + rand(seed, i) * 0.45);
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}

export function shake(s, a, calm) {
  let x = 0; let y = 0;
  for (const e of s.ev) {
    const age = s.frame - e.f + a;
    let p = 0; let len = 0;
    if (e.k === 'hit') { p = [0, 4, 6, 12, 20][e.w]; len = 8 + e.w * 5; } else if (e.k === 'slam' || e.k === 'crash' || e.k === 'gust') { p = 18; len = 26; } else if (e.k === 'beat') { p = e.last ? 16 : 6; len = e.last ? 24 : 9; } else if (e.k === 'counter') { p = 8; len = 14; } else if (e.k === 'ko') { p = 17; len = 34; }
    if (age < 0 || age >= len) continue;
    const k = p * (1 - age / len) ** 2 * (calm ? 0.2 : 1);
    x += Math.sin(age * 2.3 + rand(e.r, 1) * 6) * k; y += Math.cos(age * 2.9 + rand(e.r, 2) * 6) * k * 0.75;
  }
  return [x, y];
}

const WORDS = { dash: ['', '퍽', '퍼억', '쾅!'], shot: ['', '팡'], counter: ['', '', '', '되받아침!'], ult: ['', '', '', '우당탕', '콰아앙!'] };

function puff(c, x, y, age, len, r, seed, n, nx = 0, ny = 0) {
  const k = age / len;
  c.fillStyle = '#e9f5e6'; c.strokeStyle = 'rgba(27,21,36,.5)'; c.lineWidth = 2.5; c.globalAlpha = 0.85;
  for (let i = 0; i < n; i++) {
    const an = (i / n) * 6.28 + rand(seed, i); const d = out(k) * (14 + rand(seed, i + 9) * 34);
    const px = x + Math.cos(an) * d + nx * out(k) * 40; const py = y + (Math.sin(an) * d + ny * out(k) * 40) * KY;
    const q = r * (0.5 + rand(seed, i + 20) * 0.7) * (1 - k);
    c.beginPath(); c.arc(px, py - q * 0.4, q, 0, 7); c.fill(); c.stroke();
  }
  c.globalAlpha = 1;
}

// 바닥에 붙은 그림: 원점은 (x, y), 오른쪽이 (dx, dy) 방향
function onGround(c, x, y, dx, dy, fn) { c.save(); c.translate(x, y * KY); c.scale(1, KY); c.transform(dx, dy, -dy, dx, 0, 0); fn(); c.restore(); }

function lane(c, len, w, k, col) {
  c.globalAlpha = 0.24; c.fillStyle = col; c.fillRect(0, -w, len, w * 2);
  c.globalAlpha = 0.4; c.fillRect(0, -w, len * k, w * 2);
  c.globalAlpha = 0.95; c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(0, -w, len, w * 2);
  c.globalAlpha = 1;
}

// 캐릭터 밑에 깔리는 바닥 표시. 무엇을 하려는지 미리 보이게 한다
export function drawBack(c, s, a, alts) {
  s.f.forEach((f, i) => {
    const col = paletteOf(f.ch, alts[i]).main; const t = f.t + a;
    c.save(); c.translate(f.x, f.y * KY); c.scale(1, KY); // 발밑 고리와 보는 방향
    c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 5; c.stroke();
    c.transform(f.dx, f.dy, -f.dy, f.dx, 0, 0); c.beginPath(); c.moveTo(72, 0); c.lineTo(52, -14); c.lineTo(52, 14); c.closePath(); c.fillStyle = col; c.lineWidth = 5; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); c.fill();
    c.restore();
    if (s.phase !== 'fight') return;
    if (f.st === 'dash' && f.t < COMMON.dash.steps[f.step - 1].s) { const m = COMMON.dash.steps[f.step - 1]; onGround(c, f.x, f.y, f.dx, f.dy, () => lane(c, m.v * m.a + m.reach * 0.7, 42, clamp01(t / m.s), col)); }
    if (f.st === 'shot' && f.t < COMMON.shot.s) onGround(c, f.x, f.y, f.dx, f.dy, () => lane(c, COMMON.shot.range, 20, clamp01(t / COMMON.shot.s), col));
    if (f.st !== 'ult' || (s.cut && s.cut.t < CUTIN - 8)) return;
    const u = FIGHTERS[f.ch].ult;
    if (u.kind === 'chair' && f.up === 0) {
      onGround(c, f.x, f.y, f.dx, f.dy, () => { lane(c, u.range, 84, clamp01(t / u.s), '#ff4a3d'); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); for (let n = 0; n < 6; n++) { const x = 130 + ((n * 170 + s.frame * 9) % 1000); c.moveTo(x, -34); c.lineTo(x + 34, 0); c.lineTo(x, 34); } c.stroke(); });
    }
    if (u.kind === 'march' && f.up < 2) { // 커서가 떨어질 자리 네 곳
      for (let n = 0; n < u.count; n++) {
        const left = (f.up ? 0 : u.s) + n * u.gap - t; if (left <= 0) continue;
        const p = beatSpot(f, u, n); const k = clamp01(1 - left / (u.s + n * u.gap));
        c.save(); c.translate(p.x, p.y * KY); c.scale(1, KY);
        c.fillStyle = 'rgba(255, 74, 61, .26)'; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); c.fillStyle = 'rgba(200, 30, 40, .45)'; c.beginPath(); c.arc(0, 0, p.r * k, 0, 7); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.stroke(); c.restore();
      }
    }
    if (u.kind === 'spin' && f.up < 2) onGround(c, f.x, f.y, f.dx, f.dy, () => { // 돌며 지나갈 자리
      const far = f.up ? Math.max(0, (u.a - t) * u.v) : u.a * u.v; const pill = (len) => { c.beginPath(); c.arc(0, 0, u.reach, Math.PI / 2, -Math.PI / 2); c.arc(len, 0, u.reach, -Math.PI / 2, Math.PI / 2); c.closePath(); };
      c.fillStyle = 'rgba(255, 74, 61, .28)'; pill(far); c.fill(); if (!f.up) { c.fillStyle = 'rgba(200, 30, 40, .45)'; pill(far * clamp01(t / u.s)); c.fill(); }
      c.strokeStyle = '#fff'; c.lineWidth = 5; pill(far); c.stroke();
    });
    if (u.kind === 'fan' && f.up === 0) { // 부채가 쓸어버릴 앞쪽
      const k = clamp01(t / u.s); const w = Math.acos(u.dot);
      onGround(c, f.x, f.y, f.dx, f.dy, () => {
        const wedge = (r) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, -w, w); c.closePath(); };
        c.fillStyle = 'rgba(255, 74, 61, .28)'; wedge(u.range); c.fill(); c.fillStyle = 'rgba(200, 30, 40, .5)'; wedge(u.range * k); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineJoin = 'round'; wedge(u.range); c.stroke();
      });
    }
    if (u.kind === 'bowl' && f.up === 0) {
      const k = clamp01(t / u.slam);
      c.save(); c.translate(f.ux, f.uy * KY); c.scale(1, KY);
      c.fillStyle = 'rgba(255, 74, 61, .28)'; c.beginPath(); c.arc(0, 0, u.radius, 0, 7); c.fill();
      c.fillStyle = 'rgba(200, 30, 40, .5)'; c.beginPath(); c.arc(0, 0, u.radius * k, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.setLineDash([24, 14]); c.lineDashOffset = -s.frame * 2; c.beginPath(); c.arc(0, 0, u.radius, 0, 7); c.stroke(); c.restore();
    }
  });
  for (const e of s.ev) { // 바닥에 남는 자국
    const age = s.frame - e.f + a; if (age < 0) continue;
    if (e.k === 'slam' || e.k === 'crash') {
      const al = 1 - clamp01((age - 50) / 40); if (al <= 0) continue;
      const R = e.k === 'slam' ? 180 : 110;
      c.save(); c.translate(e.x, e.y * KY); c.scale(1, KY); c.globalAlpha = al * 0.8;
      if (e.k === 'slam') { c.fillStyle = s.f[e.who]?.ch === 'dev' ? 'rgba(255, 90, 90, .6)' : 'rgba(255, 178, 60, .75)'; c.beginPath(); for (let i = 0; i < 22; i++) { const an = (i / 22) * 6.283; const q = R * out(age / 8) * (0.72 + rand(e.r, i) * 0.42); c.lineTo(Math.cos(an) * q, Math.sin(an) * q); } c.closePath(); c.fill(); }
      c.strokeStyle = 'rgba(16, 50, 42, .85)'; c.lineWidth = 6; c.beginPath();
      for (let i = 0; i < 9; i++) { const an = (i / 9) * 6.283 + rand(e.r, i) * 0.5; const q = R * out(age / 6) * (0.6 + rand(e.r, i + 30) * 0.5); c.moveTo(Math.cos(an) * 16, Math.sin(an) * 16); c.lineTo(Math.cos(an + 0.2) * q * 0.5, Math.sin(an + 0.2) * q * 0.5); c.lineTo(Math.cos(an) * q, Math.sin(an) * q); }
      c.stroke(); c.restore();
    }
  }
}

// 휘두르는 궤적. 캐릭터 허리 높이의 납작한 초승달
export function drawSwing(c, f, a, col) {
  if (f.st !== 'dash') return;
  const m = COMMON.dash.steps[f.step - 1]; const t = f.t + a - m.s;
  if (t < 0 || t > 13) return;
  const k = clamp01(t / 6); const al = 1 - clamp01((t - 6) / 7); const flip = f.step === 2 ? -1 : 1; const R = m.reach * 0.94;
  c.save(); c.translate(f.x, f.y * KY - 46); c.scale(1, KY); c.transform(f.dx, f.dy, -f.dy * flip, f.dx * flip, 0, 0);
  const from = -1.35; const to = from + 2.7 * out(k); c.globalAlpha = al * 0.85;
  for (const [q, color] of [[1, INK], [0.96, col], [0.88, '#fff']]) { c.fillStyle = color; c.beginPath(); c.arc(0, 0, R * q, from, to); c.quadraticCurveTo(R * (q - 0.42), 0, Math.cos(from) * R * q, Math.sin(from) * R * q); c.closePath(); c.fill(); }
  c.restore();
}

export function drawFlames(c, s, f) {
  if (f.st !== 'ult' || f.up !== 1 || f.ch !== 'hanpan' || s.cut) return;
  for (let n = 10; n >= 0; n--) {
    const k = n / 11; const w = Math.sin(s.frame * 1.3 + n * 2.1) * 10;
    c.globalAlpha = 0.95 - k * 0.8; c.fillStyle = n < 3 ? '#fff3a0' : n < 7 ? '#ffab2e' : '#ff5330';
    c.beginPath(); c.arc(f.x - f.dx * (34 + n * 22) - f.dy * w, (f.y - f.dy * (34 + n * 22) + f.dx * w) * KY - 20, 28 - k * 15, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

// 하늘에서 떨어지는 것. 중수 봇은 마우스 커서, 레전드 봇은 체스 말이고 마지막은 크다
function dropped(c, ch, col, n, big) {
  if (ch === 'faker') drawPiece(new Pen(c), ['pawn', 'rook', 'bishop', 'king'][n], '#f6f8ff', col, big ? 3.4 : 2.4);
  else { c.rotate(Math.PI + 0.3); drawCursor(new Pen(c), col, big ? 4.6 : 3.2); }
}

export function drawFront(c, s, a, alts = []) {
  s.f.forEach((f, i) => { // 하늘에서 차례로 떨어지는 커서
    const u = FIGHTERS[f.ch].ult; if (f.st !== 'ult' || s.cut || u.kind !== 'march' || f.up > 1) return;
    for (let n = 0; n < u.count; n++) {
      const left = (f.up ? 0 : u.s) + n * u.gap - f.t - a; if (left <= 0 || left > 15) continue;
      const p = beatSpot(f, u, n); const k = 1 - left / 15; const big = n === u.count - 1;
      c.save(); c.translate(p.x, p.y * KY - 620 * (1 - k ** 2)); dropped(c, f.ch, paletteOf(f.ch, alts[i]).main, n, big); c.restore();
    }
  });
  for (const e of s.ev) { // 떨어진 커서와 울림
    if (e.k !== 'beat') continue;
    const age = s.frame - e.f + a; if (age < 0 || age > 40) continue;
    const pal = paletteOf(s.f[e.who].ch, alts[e.who]); const X = e.x; const G = e.y * KY; const R = e.last ? 165 : 120;
    if (age < 22) for (const m of [1, 0.6]) { const k = age / 22; c.strokeStyle = m === 1 ? pal.main : '#fff'; c.lineWidth = (e.last ? 18 : 11) * (1 - k); c.beginPath(); c.ellipse(X, G, R * (0.5 + out(k) * 0.75 * m), R * (0.5 + out(k) * 0.75 * m) * KY, 0, 0, 7); c.stroke(); }
    const fade = 1 - clamp01((age - 8) / 10);
    if (fade > 0) { const sq = Math.max(0, 1 - age / 6) * 0.28; c.save(); c.globalAlpha = fade; c.translate(X, G); c.scale(1 + sq, 1 - sq); dropped(c, s.f[e.who].ch, pal.main, e.v - 1, e.last); c.restore(); }
    label(c, (s.f[e.who].ch === 'faker' ? ['', '체', '크', '메', '이트!'] : ['', '딸', '깍', '딸', '깍!'])[e.v], X + 60, G - (e.last ? 210 : 150) - out(age / 14) * 18, e.last ? 84 : 50, e.last ? '#ffd23f' : '#fff', { scale: 0.7 + out(age / 5) * 0.3, alpha: 1 - clamp01((age - 24) / 14) });
  }
  s.f.forEach((f, i) => { // 빙글빙글 도는 바람
    const u = FIGHTERS[f.ch].ult; if (f.st !== 'ult' || s.cut || u.kind !== 'spin' || f.up !== 1) return;
    const col = paletteOf(f.ch, alts[i]).main; const t = f.t + a;
    c.save(); c.translate(f.x, f.y * KY - 46); c.scale(1, KY); c.lineCap = 'round';
    for (let n = 0; n < 3; n++) for (const [lw, color] of [[20, INK], [12, n % 2 ? '#fff' : col]]) { const an = t * 0.75 + n * 2.1; c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, u.reach * (0.94 - n * 0.14), an, an + 1.5); c.stroke(); }
    c.restore();
  });
  for (const e of s.ev) { // 부채 바람과 휘날리는 고수 잎
    if (e.k !== 'gust') continue;
    const age = s.frame - e.f + a; if (age < 0 || age > 42) continue;
    const u = FIGHTERS[s.f[e.who].ch].ult; const w = Math.acos(u.dot); const col = paletteOf(s.f[e.who].ch, alts[e.who]).main; const k = out(age / 14); const al = 1 - clamp01((age - 8) / 16);
    if (al > 0) {
      c.save(); c.translate(e.x, e.y * KY - 30); c.scale(1, KY); c.transform(e.nx, e.ny, -e.ny, e.nx, 0, 0); c.globalAlpha = al; c.lineCap = 'round';
      for (const [q, lw, color] of [[1, 34, INK], [1, 24, col], [0.86, 16, '#fff'], [0.66, 12, col], [0.48, 9, '#fff']]) { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, u.range * k * q, -w * 0.96, w * 0.96); c.stroke(); }
      c.restore();
    }
    for (let i = 0; i < 16; i++) {
      const an = (rand(e.r, i) * 2 - 1) * w * 0.9; const d = 60 + u.range * (0.45 + rand(e.r, i + 20) * 0.65) * out(age / 26);
      const lx = Math.cos(an) * d; const ly = Math.sin(an) * d;
      c.save(); c.globalAlpha = 1 - clamp01((age - 26) / 16); c.translate(e.x + e.nx * lx - e.ny * ly, (e.y + e.ny * lx + e.nx * ly) * KY - 40 - Math.sin(age * 0.12 + i) * 18); c.rotate(age * 0.2 * (i % 2 ? 1 : -1) + i); drawLeaf(new Pen(c), 0.45 + rand(e.r, i + 40) * 0.4); c.restore();
    }
  }
  const falling = (f) => { const r = FIGHTERS[f.ch].ult.radius * 0.78; if (f.ch === 'dev') drawError(c, r, paletteOf(f.ch, alts[s.f.indexOf(f)]).main); else drawBowl(c, r); };
  for (const f of s.f) { // 떨어지는 국그릇과 오류 창
    const u = FIGHTERS[f.ch].ult;
    if (f.st !== 'ult' || s.cut || u.kind !== 'bowl') continue;
    if (f.up === 0) {
      const k = clamp01((f.t + a - 12) / (u.slam - 12)); if (k <= 0) continue;
      c.save(); c.translate(f.ux, f.uy * KY + 50 - 760 * (1 - k ** 2.4)); c.rotate((1 - k) * 0.25); falling(f); c.restore();
    } else {
      const t = f.up === 1 ? 0 : f.t + a; const k = clamp01((t - 14) / 10); if (k >= 1) continue;
      const sq = Math.max(0, 1 - t / 9) * 0.2;
      c.save(); c.globalAlpha = 1 - k; c.translate(f.ux, f.uy * KY + 50); c.scale(1 + sq, 1 - sq); falling(f); c.restore();
    }
  }
  for (const e of s.ev) {
    const age = s.frame - e.f + a; if (age < 0) continue;
    const X = e.x; const Y = e.y * KY - (e.h ?? 60);
    if (e.k === 'hit') {
      const w = e.w;
      if (age < 7 + w * 2.5) {
        const k = age / (7 + w * 2.5); const r = (34 + w * 17) * (0.6 + out(k * 1.6) * 0.6);
        c.globalAlpha = 1 - k ** 3;
        burst(c, X, Y, r * 1.2, 9 + w, e.r, INK); burst(c, X, Y, r, 9 + w, e.r, e.kind === 'counter' ? '#7df0ff' : w > 2 ? '#ff7a2e' : '#ffd23f'); burst(c, X, Y, r * 0.62, 8, e.r, '#fff');
        c.globalAlpha = 1;
      }
      const L = 12 + w * 4;
      if (age < L) {
        const k = age / L; c.lineCap = 'round';
        for (let i = 0; i < 5 + w * 4; i++) {
          const an = rand(e.r, i) * 6.283; const v = 45 + rand(e.r, i + 30) * 55 * w; const d0 = v * out(k); const d1 = v * out(k * 0.72);
          c.strokeStyle = i % 3 ? '#fff' : '#ffd23f'; c.lineWidth = (6 + w) * (1 - k);
          c.beginPath(); c.moveTo(X + Math.cos(an) * d1, Y + Math.sin(an) * d1 * KY); c.lineTo(X + Math.cos(an) * d0, Y + Math.sin(an) * d0 * KY); c.stroke();
        }
      }
      if (w >= 3 && age < 20) { const k = age / 20; c.strokeStyle = '#fff'; c.lineWidth = 14 * (1 - k); c.beginPath(); c.ellipse(X, e.y * KY, 40 + out(k) * 170, (40 + out(k) * 170) * KY, 0, 0, 7); c.stroke(); }
    } else if (e.k === 'counter') {
      if (age < 20) { const k = age / 20; for (const m of [1, 0.65]) { c.strokeStyle = m === 1 ? '#7df0ff' : '#fff'; c.lineWidth = 13 * (1 - k); c.beginPath(); c.arc(X, Y, 20 + out(k) * 105 * m, 0, 7); c.stroke(); } if (age < 9) { c.globalAlpha = 1 - age / 9; burst(c, X, Y, 80, 4, 3, '#fff'); c.globalAlpha = 1; } }
    } else if (e.k === 'clash' || e.k === 'pop') {
      const len = e.k === 'clash' ? 14 : 9;
      if (age < len) { c.globalAlpha = 1 - age / len; burst(c, X, Y, (e.k === 'clash' ? 50 : 24) + age * 3, 8, e.r, '#fff'); c.globalAlpha = 1; }
      if (e.k === 'clash' && age < 30) label(c, '팅!', X, Y - 36 - age, 34, '#fff', { alpha: 1 - clamp01((age - 18) / 12) });
    } else if (e.k === 'dash' || e.k === 'evade') { if (age < 18) puff(c, X, e.y * KY, age, 18, 13, e.r, 7, -e.nx, -e.ny); } else if (e.k === 'fall') { if (age < 22) puff(c, X, e.y * KY, age, 22, 19, e.r, 10); } else if (e.k === 'crash') { if (age < 34) chunks(c, e, X, e.y * KY, age); } else if (e.k === 'slam') {
      const G = e.y * KY; const dev = s.f[e.who]?.ch === 'dev'; const bits = dev ? ['#ff5a5a', '#f7f8ff', '#ffd23f'] : ['#5fbf4a', '#fff0c0', '#ffb648'];
      if (age < 44) for (let i = 0; i < 28; i++) { // 국물이나 창 조각이 사방으로 튄다
        const an = rand(e.r, i) * 6.283; const v = 4 + rand(e.r, i + 40) * 7; const up = (7 + rand(e.r, i + 55) * 9) * age - 0.42 * age * age;
        if (up < -4) continue;
        const pen = new Pen(c); const r = 5 + rand(e.r, i + 70) * 9;
        pen.shape((q) => q.ellipse(X + Math.cos(an) * (80 + v * age), G + Math.sin(an) * (80 + v * age) * KY - Math.max(0, up), r, r * (i % 4 ? 1 : 0.5), an, 0, 7), bits[Math.min(2, i % 4)], 3);
      }
      if (age < 24) { const k = age / 24; c.strokeStyle = '#ffe7a6'; c.lineWidth = 20 * (1 - k); c.beginPath(); c.ellipse(X, G, 120 + out(k) * 200, (120 + out(k) * 200) * KY, 0, 0, 7); c.stroke(); }
      if (age < 90 && !dev) for (let i = 0; i < 6; i++) { const k = clamp01((age - i * 5) / 60); c.globalAlpha = 0.4 * Math.sin(Math.PI * k); c.fillStyle = '#fff'; c.beginPath(); c.arc(X + (rand(e.r, i + 100) - 0.5) * 220 + Math.sin(age * 0.08 + i) * 12, G - 60 - k * 150, 20 + k * 26, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    }
  }
  for (const e of s.ev) { // 글자는 불꽃보다 위에 그린다
    const age = s.frame - e.f + a; if (age < 0) continue;
    const X = Math.max(110, Math.min(AW - 110, e.x)); const Y = Math.max(20, e.y * KY - (e.h ?? 60));
    if (e.k === 'hit') {
      const word = WORDS[e.kind]?.[e.w];
      if (word && age < 30) label(c, word, X - e.d * 60, Y - 58, 22 + e.w * 11, e.kind === 'counter' ? '#7df0ff' : e.w > 2 ? '#ff5a36' : '#fff', { scale: 0.6 + out(age / 5) * 0.4, rot: (rand(e.r, 3) - 0.5) * 0.4, alpha: 1 - clamp01((age - 20) / 10) });
      if (age < 52) {
        label(c, String(e.v), X + e.d * (30 + age * 0.7) + (rand(e.r, 4) - 0.5) * 40, Y - 60 - out(age / 30) * 52, 28 + e.v * 0.12, '#fff', { ink: e.w > 2 ? '#c22a1e' : INK, scale: age < 5 ? 1.55 - age * 0.11 : 1, alpha: 1 - clamp01((age - 38) / 14), w: 0.24 });
        if (e.pun) label(c, '빈틈!', X, Y - 116 - out(age / 20) * 20, 26, '#ffe14d', { alpha: 1 - clamp01((age - 34) / 14) });
      }
    } else if (e.k === 'counter' && age < 46) label(c, '반격!', X, Y - 96 - out(age / 20) * 20, 46, '#7df0ff', { scale: 0.6 + out(age / 6) * 0.4, alpha: 1 - clamp01((age - 34) / 12) });
    else if (e.k === 'dodge' && age < 44) label(c, '회피!', X, Y - 84 - out(age / 20) * 24, 36, '#c9f24b', { alpha: 1 - clamp01((age - 30) / 14) });
    else if (e.k === 'heal' && age < 60) label(c, `+${e.v}`, X, Y - 60 - out(age / 30) * 42, 38, '#8df06a', { alpha: 1 - clamp01((age - 44) / 16) });
  }
}

function chunks(c, e, x, y, age) {
  const pen = new Pen(c);
  for (let i = 0; i < 13; i++) {
    const an = rand(e.r, i) * 6.283; const v = 2 + rand(e.r, i + 5) * 6; const up = Math.max(0, (6 + rand(e.r, i + 20) * 9) * age - 0.5 * age * age); const r = 5 + rand(e.r, i + 40) * 9;
    c.globalAlpha = 1 - clamp01((age - 24) / 10);
    c.save(); c.translate(x + Math.cos(an) * v * age - e.nx * age * 2, y + (Math.sin(an) * v - e.ny * 2) * age * KY - up); c.rotate(age * 0.2 * (i % 2 ? 1 : -1)); pen.shape((q) => q.rect(-r, -r * 0.7, r * 2, r * 1.4), '#e9b799', 3); c.restore();
  }
  c.globalAlpha = 1;
}

// 화면 전체에 겹치는 번쩍임(1280x720 좌표)
export function drawScreen(c, s, a, calm) {
  if (calm) return;
  for (const e of s.ev) {
    const age = s.frame - e.f + a;
    if (((e.k === 'hit' && e.w >= 3) || e.k === 'counter' || e.k === 'ko') && age >= 0 && age < 6) { c.globalAlpha = (e.k === 'ko' ? 0.7 : 0.3) * (1 - age / 6); c.fillStyle = '#fff'; c.fillRect(-600, -400, 2480, 1520); c.globalAlpha = 1; }
  }
}

// 필살기 컷인
export function drawCutin(c, s, a, alt) {
  const { who } = s.cut; const t = s.cut.t + a;
  const f = s.f[who]; const spec = FIGHTERS[f.ch]; const pal = paletteOf(f.ch, alt);
  const inn = out(t / 8); const leave = clamp01((t - (CUTIN - 7)) / 7) ** 2;
  const m = who ? -1 : 1;
  c.save();
  c.fillStyle = `rgba(15, 10, 28, ${0.62 * inn * (1 - leave)})`; c.fillRect(-600, -400, 2480, 1520);
  c.translate(640, 350); c.scale(m, 1);
  c.translate((1 - inn) * -2200 + leave * 2200, 0);
  const h = 158;
  const band = (g) => { c.beginPath(); c.moveTo(-1300, -h - g + 78); c.lineTo(1300, -h - g - 78); c.lineTo(1300, h + g - 78); c.lineTo(-1300, h + g + 78); c.closePath(); };
  band(18); c.fillStyle = INK; c.fill(); band(9); c.fillStyle = '#fff'; c.fill(); band(0); c.fillStyle = pal.main; c.fill(); c.clip();
  // 달리는 선과 망점
  for (let i = 0; i < 36; i++) { const y = -240 + rand(i, 1) * 480; const len = 200 + rand(i, 2) * 500; const x = 1300 - ((t * (34 + rand(i, 3) * 46) + rand(i, 4) * 3200) % 3200); c.fillStyle = i % 3 ? 'rgba(255,255,255,.3)' : 'rgba(20,10,40,.2)'; c.fillRect(x, y, len, 4 + rand(i, 5) * 12); }
  c.fillStyle = 'rgba(20,10,40,.2)';
  for (let y = 0; y < 9; y++) for (let x = 0; x < 50; x++) { const r = 9 - y * 0.95; c.beginPath(); c.arc(-1300 + x * 54 + (y % 2) * 27, 215 - y * 24, r, 0, 7); c.fill(); }
  c.save(); c.translate(-330 + t * 1.6, 44); c.rotate(-0.06); const z = 4.3 + 0.35 * (1 - out(t / 14)); c.scale(z, z); drawHead(c, f.ch, alt, 'shout', '#fff', 3); drawHead(c, f.ch, alt, 'shout'); c.restore();
  c.scale(m, 1);
  const tx = m * (250 - t * 0.7);
  label(c, spec.skills.ult, tx, -14, 92, '#fff', { scale: 0.75 + 0.25 * out((t - 4) / 7), alpha: clamp01((t - 3) / 4), w: 0.2, rot: -0.06 * m });
  label(c, `“${spec.lines.ult}”`, tx, 78, 34, '#fff', { alpha: clamp01((t - 9) / 5), rot: -0.06 * m });
  c.restore();
}
