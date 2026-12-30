// 스트리머 홍보(경기장 스폰서)의 자리·가격·날짜 계산. 화면과 서버가 같은 파일을 쓴다(functions/game/으로 복사).
export const DAY = 86400_000;
export const KINDS = { main: { cash: 20, lanes: ['main'] }, side: { cash: 10, lanes: ['a', 'b'] } };
export const DAYS = [1, 3, 5, 7];
export const AHEAD = 14 * DAY; // 예약은 14일 뒤 시작까지 받는다
export const SOOP_ID = /^[a-z0-9]{2,20}$/;
export const priceOf = (kind, days) => KINDS[kind].cash * days;
const kst = (ms) => ms + 9 * 3600_000;
export const monthOf = (ms) => new Date(kst(ms)).toISOString().slice(0, 7); // 한국 달력의 달
export const lastMonth = (ms) => { const [y, m] = monthOf(ms).split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };

// 가장 빨리 시작할 수 있는 자리. 이미 잡힌 홍보는 밀어내지 않고, 같은 스트리머가 동시에 두 자리에 나오지 않게 한다. 14일 안에 없으면 null
export function plan(ads, { kind, days, soop }, now) {
  const long = days * DAY; const on = ads.filter((x) => x.end > now); let best = null;
  const times = [now, ...on.map((x) => x.end)].sort((a, b) => a - b);
  for (const lane of KINDS[kind].lanes) {
    const busy = on.filter((x) => x.lane === lane || x.soop === soop);
    const start = times.find((t) => busy.every((x) => t >= x.end || t + long <= x.start));
    if (best === null || start < best.start) best = { lane, start, end: start + long };
  }
  return best.start - now > AHEAD ? null : best;
}
// 지금 보여 줄 셋. 양옆 자리는 하루마다 좌우를 바꾼다
export function live(ads, now) {
  const at = (lane) => ads.find((x) => x.lane === lane && x.start <= now && x.end > now) || null;
  const side = [at('a'), at('b')]; if (Math.floor(kst(now) / DAY) % 2) side.reverse();
  return { main: at('main'), left: side[0], right: side[1] };
}
// 한 명만 보이는 곳(결과 화면·다시 보기)의 순서: 대표가 두 번에 한 번, 나머지는 일반 둘이 번갈아
export function turnOf({ main, left, right }, n) {
  const side = [left, right].filter(Boolean); if (!main || !side.length) { const all = main ? [main] : side; return all.length ? all[n % all.length] : null; }
  return n % 2 ? side[Math.floor(n / 2) % side.length] : main;
}
// 돌려줄 캐시: 시작 전이면 전부, 시작했으면 남은 시간만큼(1캐시 미만은 올림)
export const backOf = (x, now) => (now <= x.start ? x.cash : now >= x.end ? 0 : Math.min(x.cash, Math.ceil(x.cash * (x.end - now) / (x.end - x.start))));
