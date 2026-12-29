// 무대: 화면을 가득 채우는 필드. 장애물 없이 바닥과, 발이 닿지 않는 위쪽의 관중석만 있다.
import { AH, AW } from './sim.js';
import { FONT, KY } from './fx.js';

// 화면에 보이는 필드 높이는 폭의 9/16이다. 위쪽에는 키만큼 여유를 둬 머리가 잘리지 않게 한다
export const VIEW_H = (AW * 9) / 16;
export const VIEW_TOP = AH * KY + 16 - VIEW_H;
const BLEED = 320; // 흔들리거나 화면 비율이 16:9가 아니어도 필드로 가득 차게 더 그리는 폭
const W = AW + BLEED * 2; const H = VIEW_H + BLEED * 2;
const noise = (n) => { let v = Math.imul(n + 7, 0x9e3779b1); v = Math.imul(v ^ (v >>> 15), 0x85ebca6b); v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };

function paint(c) {
  const y0 = VIEW_TOP - BLEED; const mid = (AH * KY) / 2;
  const g = c.createRadialGradient(AW / 2, mid, 80, AW / 2, mid, AW * 0.62);
  g.addColorStop(0, '#5cb68f'); g.addColorStop(0.6, '#439c79'); g.addColorStop(1, '#2c7760');
  c.fillStyle = g; c.fillRect(-BLEED, y0, W, H);
  // 번갈아 칠한 넓은 바닥판. 움직인 거리를 가늠하게 해 준다
  const S = 120; const rows = Math.ceil(H / (S * KY)) + 2;
  for (let r = -8; r < rows; r++) for (let q = -3; q < AW / S + 3; q++) if ((r + q) & 1) { c.fillStyle = 'rgba(255,255,255,.045)'; c.fillRect(q * S, r * S * KY, S, S * KY); }
  c.fillStyle = 'rgba(210, 248, 226, .06)';
  for (let i = 0; i < 44; i++) { c.beginPath(); c.ellipse(noise(i + 11) * W - BLEED, y0 + noise(i + 40) * H, 34 + noise(i) * 62, 16 + noise(i + 3) * 24, 0, 0, 7); c.fill(); }
  c.fillStyle = 'rgba(18, 66, 52, .2)';
  for (let i = 0; i < 110; i++) { c.beginPath(); c.ellipse(noise(i + 211) * W - BLEED, y0 + noise(i + 340) * H, 3 + noise(i + 5) * 5, 2 + noise(i + 6) * 3, 0, 0, 7); c.fill(); }
  stands(c);
  c.save(); c.translate(AW / 2, mid); c.scale(1, KY);
  c.strokeStyle = 'rgba(255, 250, 228, .42)'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.stroke();
  c.setLineDash([30, 20]); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 174, 0, 7); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(255, 250, 228, .42)'; c.beginPath(); c.moveTo(-34, -50); c.lineTo(60, 0); c.lineTo(-34, 50); c.closePath(); c.fill(); c.restore();
}

// 관중석: 발이 닿지 않는 위쪽 띠에만 그린다. 캐릭터의 머리와 체력 막대가 겹치므로 어둡고 흐리게 둔다
function stands(c) {
  const top = VIEW_TOP - BLEED; const wall = -26; const x0 = -BLEED;
  const g = c.createLinearGradient(0, VIEW_TOP, 0, wall); g.addColorStop(0, '#16363a'); g.addColorStop(1, '#235650');
  c.fillStyle = '#16363a'; c.fillRect(x0, top, W, wall - top); c.fillStyle = g; c.fillRect(x0, VIEW_TOP, W, wall - VIEW_TOP);
  const body = ['#2c6a62', '#326f74', '#3a6a6b', '#2b5f6c', '#3f7469']; const glow = ['#ffd23f', '#ff8fc4', '#7df0ff'];
  c.save(); c.beginPath(); c.rect(x0, top, W, wall - top); c.clip();
  for (let r = 0; r < 4; r++) {
    const y = wall - 118 + r * 34;
    for (let i = 0; i * 46 < W; i++) {
      const n = noise(i * 7 + r * 131); if (n < 0.07) continue;
      const x = x0 + i * 46 + (r & 1 ? 23 : 0) + (n - 0.5) * 9; const u = y + noise(i + r * 57 + 900) * 7;
      c.globalAlpha = 0.5 + r * 0.13; c.fillStyle = body[Math.floor(n * 97) % body.length];
      c.beginPath(); c.arc(x, u, 11, 0, 7); c.fill(); c.beginPath(); c.roundRect(x - 17, u + 10, 34, 40, 13); c.fill();
      if (noise(i * 3 + r * 17 + 500) > 0.86) { c.globalAlpha = 0.5; c.strokeStyle = glow[i % 3]; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 17, u + 10); c.lineTo(x + 23, u - 9); c.stroke(); } // 응원봉
    }
  }
  c.restore();
  // 조명
  for (const x of [150, AW - 150]) { const l = c.createRadialGradient(x, VIEW_TOP, 10, x, VIEW_TOP, 330); l.addColorStop(0, 'rgba(255, 246, 205, .3)'); l.addColorStop(1, 'rgba(255, 246, 205, 0)'); c.fillStyle = l; c.fillRect(x - 330, VIEW_TOP, 660, 330); }
  // 관중석 앞 벽과 그 그림자
  c.fillStyle = '#1b3f40'; c.fillRect(x0, wall, W, 24); c.fillStyle = 'rgba(255, 210, 63, .55)'; c.fillRect(x0, wall, W, 3);
  c.fillStyle = 'rgba(12, 44, 38, .26)'; c.fillRect(x0, wall + 24, W, 10);
  c.fillStyle = 'rgba(255, 246, 232, .34)'; c.font = `800 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let x = x0 + 120; x < AW + BLEED; x += 240) c.fillText('스트리머 챔피언스', x, wall + 14);
}

export function createStage(quality = 1) {
  const q = Math.min(1.8, Math.max(0.6, quality));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(H * q);
  const c = cv.getContext('2d'); c.scale(q, q); c.translate(BLEED, BLEED - VIEW_TOP); paint(c);
  return cv;
}
export const drawFloor = (c, img) => c.drawImage(img, -BLEED, VIEW_TOP - BLEED, W, H);
