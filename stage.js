// 무대: 화면을 가득 채우는 필드. 장애물이나 배경 건물 없이 바닥만 있다.
import { AH, AW } from './sim.js';
import { KY } from './fx.js';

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
  c.save(); c.translate(AW / 2, mid); c.scale(1, KY);
  c.strokeStyle = 'rgba(255, 250, 228, .42)'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 150, 0, 7); c.stroke();
  c.setLineDash([30, 20]); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 174, 0, 7); c.stroke(); c.setLineDash([]);
  c.fillStyle = 'rgba(255, 250, 228, .42)'; c.beginPath(); c.moveTo(-34, -50); c.lineTo(60, 0); c.lineTo(-34, 50); c.closePath(); c.fill(); c.restore();
}

export function createStage(quality = 1) {
  const q = Math.min(1.8, Math.max(0.6, quality));
  const cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(H * q);
  const c = cv.getContext('2d'); c.scale(q, q); c.translate(BLEED, BLEED - VIEW_TOP); paint(c);
  return cv;
}
export const drawFloor = (c, img) => c.drawImage(img, -BLEED, VIEW_TOP - BLEED, W, H);
