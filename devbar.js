// 맨 위 시리즈 링크 줄. 목록은 관리센터가 관리하는 공개 값(devbarLinks)을 한 번 읽는다. 못 읽으면 방송국 링크만 남는다.
const LIST = 'https://soop-stock-market-default-rtdb.firebaseio.com/devbarLinks.json'; const SELF = 'streamerChampions';
try {
  const r = await fetch(LIST, { credentials: 'omit', referrerPolicy: 'no-referrer' }); const data = r.ok ? await r.json() : null;
  const list = Object.entries(data || {}).filter(([id, v]) => id !== SELF && v?.label && /^https:\/\//.test(v.url)).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
  document.getElementById('devbar-links').append(...list.map(([, v]) => { const a = document.createElement('a'); a.href = v.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = v.label; return a; }));
} catch { /* 링크가 없어도 게임은 된다 */ }
