// 스트리머 인증(시리즈 통합 로그인). 일반 유저는 로그인하지 않는다. 창은 공통 부품(series-login.js, soop-verify-search.js: series-kit 원본의 사본이라 직접 고치지 않는다)을 쓴다.
// 인증 버튼을 누르기 전에는 외부에서 아무것도 받지 않고 서버도 부르지 않는다.
const SDK = 'https://www.gstatic.com/firebasejs/12.16.0/';
const CONFIG = { apiKey: 'AIzaSyAZcjQPHphENs-Bb7IfdL2qTtOMhJrRP54', authDomain: 'soop-stock-market.firebaseapp.com', databaseURL: 'https://soop-stock-market-default-rtdb.firebaseio.com', projectId: 'soop-stock-market', appId: '1:997788925900:web:cdddfe20075aa199a3a769' };
const SITE_KEY = '6Ld0AfAtAAAAABcCio4_5AoiCdrjfM7_4riWiYXR'; // 공개해도 되는 App Check 사이트 키
const KNOWN = 'streamer-duel:login'; // 인증을 확인한 번호. 다음에 서버에 묻지 않으려고 적는다. 화면 표시에만 쓰고, 권한은 서버가 따로 판정해야 한다
const DB = 'firebaseLocalStorageDb'; const TABLE = 'firebaseLocalStorage';

// 이 브라우저에 남은 시리즈 로그인을 저장소에서만 찾는다: { uid, anon } 또는 null. 없는 저장소를 새로 만들지 않는다
async function session() {
  const key = `firebase:authUser:${CONFIG.apiKey}:[DEFAULT]`; const of = (v) => (v?.uid ? { uid: v.uid, anon: !!v.isAnonymous } : null);
  const look = async () => {
    if (!(await indexedDB.databases()).some((d) => d.name === DB)) return null;
    return new Promise((ok) => {
      const r = indexedDB.open(DB); r.onerror = () => ok(null);
      r.onsuccess = () => {
        const db = r.result; const end = (v) => { db.close(); ok(v); };
        if (!db.objectStoreNames.contains(TABLE)) { end(null); return; }
        const q = db.transaction(TABLE).objectStore(TABLE).get(key); q.onsuccess = () => end(of(q.result?.value)); q.onerror = () => end(null);
      };
    });
  };
  const found = await Promise.race([look().catch(() => null), new Promise((ok) => { setTimeout(ok, 2000, null); })]);
  if (found) return found;
  try { return of(JSON.parse(localStorage.getItem(key))); } catch { return null; }
}

// 공통 준비: 앱과 App Check. 로그인 없이 부르는 공유도 이것만 쓴다
let base = null;
const open = () => base ||= (async () => {
  const [{ initializeApp }, C, { getFunctions, httpsCallable }] = await Promise.all([import(`${SDK}firebase-app.js`), import(`${SDK}firebase-app-check.js`), import(`${SDK}firebase-functions.js`)]);
  const app = initializeApp(CONFIG); C.initializeAppCheck(app, { provider: new C.ReCaptchaEnterpriseProvider(SITE_KEY), isTokenAutoRefreshEnabled: true }); // 서버는 이 사이트에서 온 요청만 받는다
  return { app, getFunctions, httpsCallable };
})().catch((e) => { base = null; throw e; });
// 다시 보기 하나를 공개 링크로 만든다: { id }
export const shareGame = async (q) => { const b = await open(); return (await b.httpsCallable(b.getFunctions(b.app, 'us-central1'), 'championsShare', { timeout: 30000 })(q)).data; };

let kit = null;
function prepare(onChange) {
  return kit ||= (async () => {
    const [{ app, getFunctions, httpsCallable }, A, { createSeriesLogin }] = await Promise.all([open(), import(`${SDK}firebase-auth.js`), import('./series-login.js')]);
    const auth = A.getAuth(app);
    if (!window.Kakao) { const s = document.createElement('script'); s.src = 'https://developers.kakao.com/sdk/js/kakao.js'; s.async = true; document.head.append(s); }
    const login = createSeriesLogin({ auth, functions: getFunctions(app, 'us-central1'), source: 'streamer-champions', soopSearchScript: './soop-verify-search.js', title: '스트리머 챔피언스 인증', intro: '스트리머 인증을 하면 돼요. 이미 인증한 계정이 있으면 Google·카카오로 들어와도 돼요.', sdk: { ...A, httpsCallable }, onChange });
    await auth.authStateReady();
    // 인증한 스트리머인지 서버에 묻는다. 신청이나 코드는 만들지 않는다. 신청한 적이 없으면 서버가 invalid-argument로 답한다
    const check = httpsCallable(getFunctions(app, 'us-central1'), 'requestStreamerVerification');
    const verified = async () => {
      if (!auth.currentUser) return false;
      try { return ['already-verified', 'auto-approved'].includes((await check({ checkOnly: true, source: 'streamer-champions' })).data?.action); } catch (e) { if (e?.code === 'functions/invalid-argument') return false; throw e; }
    };
    const rank = httpsCallable(getFunctions(app, 'us-central1'), 'championsRank', { timeout: 30000 });
    return { login, auth, verified, rank: async (q) => (await rank(q)).data, out: () => A.signOut(auth) };
  })().catch((e) => { kit = null; throw e; });
}

// paint({ on, canOut, busy, say, done })로 랭킹 화면에 상태를 알린다. on은 인증한 스트리머, done은 방금 인증을 확인했다는 뜻이다
export function createAccount(store, paint) {
  let on = false; let canOut = false;
  const show = (busy = false, say = '', done = false) => paint({ on, canOut, busy, say, done });
  // 익명 번호로 인증한 사람은 로그아웃하면 그 번호를 잃으므로 로그아웃 버튼을 주지 않는다
  const mark = (user, done = false) => {
    on = !!user; canOut = on && !user.isAnonymous;
    try { store.setItem(KNOWN, on ? user.uid : ''); } catch { /* 다음에 다시 확인하면 된다 */ }
    show(false, '', done);
  };
  // 인증한 계정이면 표시하고, 아니면 인증 화면을 연다. Google·카카오로 들어온 뒤에도 같은 확인을 한다
  async function settle() {
    show(true, '인증을 확인하는 중입니다…');
    try {
      const k = await prepare(settle);
      if (await k.verified()) { mark(k.auth.currentUser, true); return; }
      mark(null); k.login.open({ streamer: true });
    } catch { show(false, '인증을 확인하지 못했습니다. 잠시 후 다시 해 주세요.'); }
  }
  return {
    on: () => on,
    open: settle,
    call: async (q) => (await prepare(settle)).rank(q), // 랭킹 서버에 묻는다. 권한은 서버가 판정한다
    async peek() { const s = await session(); if (s && store.getItem(KNOWN) === s.uid) { on = true; canOut = !s.anon; show(); } },
    async out() {
      show(true);
      try { await (await prepare(settle)).out(); mark(null); } catch { show(false, '로그아웃하지 못했습니다. 다시 해 주세요.'); }
    },
  };
}
