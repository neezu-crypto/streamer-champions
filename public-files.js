// 누구나 읽는 공개 파일(순위표, 스트리머별 최근 5경기, 링크로 공유한 경기, 스트리머 홍보). 로그인도 서버 호출도 없이 파일만 받는다. 서버(functions/core.js)가 랭킹전 뒤에 새로 쓴다.
const BASE = 'https://storage.googleapis.com/soop-stock-market-fanpage-public/streamer-champions/v1/';
const HOLD = 60_000; // 같은 파일은 1분 동안 다시 받지 않는다
const ID = /^[\w-]{1,40}$/;
const held = new Map();

// 아직 만들어지지 않은 파일이면 null
async function fetchFile(name) {
  const r = await fetch(`${BASE}${name}.json`, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (r.status === 404) return null; if (!r.ok) throw new Error(`file ${r.status}`); return r.json();
}
export function createPublic(load = fetchFile, now = Date.now) {
  const get = async (name) => { const h = held.get(name); if (h && now() - h.at < HOLD && load === fetchFile) return h.v; const v = await load(name); held.set(name, { at: now(), v }); return v; };
  return {
    // [{ id, name, rating, place }] 점수가 같으면 같은 순위
    async board() { const rows = (await get('board'))?.rows || []; return rows.map((x) => ({ ...x, place: rows.findIndex((y) => y.rating === x.rating) + 1 })); },
    // 홍보 일정과 후원 순위 { sale, ads, cheer }. 없으면 null
    promo: () => get('promo'),
    // 공유한 경기 { at, rec }. 없거나 기간이 지났으면 null
    async shared(id) { return ID.test(id) ? get(`share/${id}`) : null; },
    // [{ at, foe, rec }] 최신순
    async recent(id) { return ID.test(id) ? ((await get(`recent/${id}`))?.matches || []).slice(0, 5) : []; },
  };
}
