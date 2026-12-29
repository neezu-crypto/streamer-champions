// 버릇 재기. 경기 기록에서 "그 사람답게 싸우는 모습"을 숫자로 뽑는다. 서버로 보내지 않는다.
// 스킬 횟수·거리·명중률은 growth.js의 것을 그대로 쓰고, 여기서는 싸우는 방식·몰렸을 때·피하는 방향·필살기·라운드 시작을 더한다.
import { MAX_GAUGE, createState, dist, step } from './sim.js';
import { unpack } from './replay.js';
import { createTally, habits } from './growth.js';


export const BANDS = [260, 400, 540]; // 거리 구간의 경계
export const OPENING = 180; // 라운드 시작으로 보는 프레임(3초)
const BEHIND = 150; // 체력이 이만큼 뒤지면 몰린 것으로 본다
const FOLLOW = 50; // 파고든 뒤 다음 행동으로 보는 프레임
export const ACTS = ['Dash', 'Shot', 'Counter', 'Raid', 'Hop']; // 다음 행동을 셀 때의 순서. nx는 [앞 행동 × 5 + 다음 행동]의 횟수, nt는 그 사이의 프레임
const COUNTS = ['foeUlt', 'foeUltHit', 'dashGap', 'shotGap', 'walk', 'toward', 'away', 'left', 'right', 'near', 'mid', 'far', 'wide', 'evF', 'evB', 'evL', 'evR', 'inDash', 'inShot', 'inCounter', 'inNone', 'lowF', 'lowDash', 'lowGap', 'okF', 'okDash', 'okGap', 'ultN', 'ultWait', 'ultGap', 'rounds', 'opF', 'snap', 'opDash', 'opShot', 'opEvade', 'opGap'];

// 상대를 바라볼 때 어느 쪽인지. 앞(F)·뒤(B)·왼쪽(L)·오른쪽(R)
export function sideOf(tx, ty, nx, ny) { const a = tx * nx + ty * ny; const c = tx * ny - ty * nx; return Math.abs(a) >= Math.abs(c) ? (a > 0 ? 'F' : 'B') : c > 0 ? 'R' : 'L'; }

// 한 경기에서 who의 버릇을 센다
export function createWatch(who = 0) {
  const base = createTally(who); const n = Object.fromEntries(COUNTS.map((k) => [k, 0]));
  const nx = Array(25).fill(0); const nt = Array(5).fill(0); let before = -1; let since = 0; let struck = false;
  let was = null; let round = 0; let clock = 0; let full = 0; let into = 0;
  const settle = (how) => { if (into) { n[`in${how}`]++; into = 0; } };
  return {
    n: () => ({ ...base.n, ...n, nx: nx.slice(), nt: nt.slice() }),
    see(s) {
      base.see(s); const me = s.f[who]; const foe = s.f[1 - who];
      // 필살기는 컷인 때문에 싸움 밖에서 시작되므로 먼저 센다
      for (const e of s.ev) if (e.f === s.frame && e.k === 'cutin' && e.who === who) { n.ultN++; n.ultWait += Math.min(full, 1200); n.ultGap += dist(me, foe); full = 0; }
      for (const e of s.ev) if (e.f === s.frame && e.who === 1 - who) { if (e.k === 'cutin') { n.foeUlt++; struck = false; } else if (e.k === 'hit' && e.kind === 'ult' && !struck) { n.foeUltHit++; struck = true; } } // 상대의 필살기를 피했는지
      if (s.round !== round) { round = s.round; clock = 0; settle('None'); was = null; before = -1; }
      if (s.phase !== 'fight' || s.cut) { was = null; return; }
      if (!clock++) n.rounds++;
      const d = dist(me, foe) || 1; const tx = (foe.x - me.x) / d; const ty = (foe.y - me.y) / d;
      n[d < BANDS[0] ? 'near' : d < BANDS[1] ? 'mid' : d < BANDS[2] ? 'far' : 'wide']++;
      if (me.st === 'walk') { n.walk++; n[{ F: 'toward', B: 'away', L: 'left', R: 'right' }[sideOf(tx, ty, me.dx, me.dy)]]++; }
      const low = me.hp < foe.hp - BEHIND; n[low ? 'lowF' : 'okF']++; n[low ? 'lowGap' : 'okGap'] += d;
      if (clock <= OPENING) { n.opF++; n.opGap += d; }
      if (into && --into === 0) n.inNone++;
      const began = was && (was.st !== me.st || me.t < was.t) && (me.st !== 'dash' || me.step === 1);
      if (began) {
        const act = { dash: 0, shot: 1, counter: 2, evade: 4 }[me.st]; const now = act === 4 && sideOf(tx, ty, me.dx, me.dy) === 'F' ? 3 : act;
        if (now !== undefined) { if (before >= 0) { nx[before * 5 + now]++; nt[before] += clock - since; } before = now; since = clock; }
        if (now === 0) n.dashGap += d; if (now === 1) n.shotGap += d;
        if (me.st === 'dash') { n[low ? 'lowDash' : 'okDash']++; if (clock <= OPENING) n.opDash++; settle('Dash'); }
        if (me.st === 'shot') { if (foe.st === 'dash' || foe.st === 'evade') n.snap++; if (clock <= OPENING) n.opShot++; settle('Shot'); }
        if (me.st === 'counter') settle('Counter');
        if (me.st === 'evade') { if (clock <= OPENING) n.opEvade++; const k = sideOf(tx, ty, me.dx, me.dy); n[`ev${k}`]++; settle('None'); if (k === 'F') into = FOLLOW; }
      }
      if (me.gauge >= MAX_GAUGE) full++;
      was = { st: me.st, t: me.t };
    },
  };
}

// 저장된 경기 기록 하나에서 버릇을 센다
export function watchRecord(rec, who = 0) {
  const s = createState(rec); const a = unpack(rec.in[0]); const b = unpack(rec.in[1]); const w = createWatch(who);
  for (let i = 0; i < a.length; i++) { step(s, a[i], b[i]); w.see(s); }
  return w.n();
}

// 여러 경기를 합쳐 비율로 바꾼다. 표본이 적은 값은 보통 값 쪽으로 당긴다
export function traits(list) {
  const c = (k) => list.reduce((a, n) => a + (n[k] || 0), 0); const min = c('frames') / 3600 || 1;
  const share = (keys, k, base, soft) => (c(k) + base * soft) / (keys.reduce((a, x) => a + c(x), 0) + soft);
  const ev = ['evF', 'evB', 'evL', 'evR']; const inn = ['inDash', 'inShot', 'inCounter', 'inNone']; const walk = ['toward', 'away', 'left', 'right']; const band = ['near', 'mid', 'far', 'wide'];
  const okRate = (c('okDash') + 4) / (c('okF') / 3600 + 0.35); const okGap = c('okGap') / (c('okF') || 1); const lowF = c('lowF'); const trust = lowF / (lowF + 3600); const rounds = c('rounds') + 3;
  // 행동마다 그다음 행동의 비율(next)과 그때까지 걸린 프레임(pause)
  const at = (k, i) => list.reduce((a, n) => a + (n[k]?.[i] || 0), 0); const USUAL = [0.4, 0.35, 0.1, 0.07, 0.08];
  const rows = ACTS.map((_, i) => { const v = USUAL.map((u, j) => at('nx', i * 5 + j)); const all = v.reduce((a, x) => a + x, 0); return { p: v.map((x, j) => (x + USUAL[j] * 4) / (all + 4)), t: (at('nt', i) + 100 * 4) / (all + 4) }; });
  return {
    dodge: (c('foeUlt') - c('foeUltHit') + 2) / (c('foeUlt') + 4),
    next: rows.map((r) => r.p), pause: rows.map((r) => r.t), dashAt: (c('dashGap') + 230 * 4) / (c('dash') + 4), shotAt: (c('shotGap') + 390 * 4) / (c('shot') + 4),
    ...habits(list),
    raid: c('evF') / min, hop: (c('evB') + c('evL') + c('evR')) / min,
    evB: share(ev.slice(1), 'evB', 0.4, 5), evL: share(ev.slice(1), 'evL', 0.3, 5), evR: share(ev.slice(1), 'evR', 0.3, 5),
    toward: share(walk, 'toward', 0.25, 60), away: share(walk, 'away', 0.25, 60), hand: share(['left', 'right'], 'left', 0.5, 600),
    near: share(band, 'near', 0.25, 60), mid: share(band, 'mid', 0.25, 60), far: share(band, 'far', 0.25, 60),
    inDash: share(inn, 'inDash', 0.4, 4), inShot: share(inn, 'inShot', 0.15, 4), inCounter: share(inn, 'inCounter', 0.15, 4),
    lowDash: (c('lowDash') + 3) / (lowF / 3600 + 3 / okRate) / okRate, lowGap: trust * (c('lowGap') / (lowF || 1) - okGap),
    snap: (c('snap') + 1) / (c('shot') + 4),
    ultWait: (c('ultWait') + 400) / (c('ultN') + 2), ultGap: (c('ultGap') + 500) / (c('ultN') + 2),
    opDash: (c('opDash') + 1) / rounds, opShot: (c('opShot') + 2) / rounds, opEvade: (c('opEvade') + 0.6) / rounds, opGap: c('opGap') / (c('opF') || 1) - c('gap') / (c('frames') || 1),
  };
}
