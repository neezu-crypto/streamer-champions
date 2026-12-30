// 스트리머 홍보(경기장 스폰서) 화면: 전광판, 시작 화면 카드, 결과·다시 보기 한 줄, 신청 창, 후원 순위.
// 누구나 읽는 공개 파일(promo.json)만 한 번 받는다. 서버는 신청 창에서 로그인한 뒤에만 부른다. 가격·일정 계산은 서버와 같은 파일(promo-plan.js)을 쓴다.
import { DAY, KINDS, lastMonth, live, monthOf, plan, priceOf, turnOf } from './promo-plan.js';

const OFF = 'streamer-duel:wall-off'; const TURN = 'streamer-duel:promo-turn';
const SHOP = 'https://neezu-crypto.github.io/streamer-game-series-shop/customer-center.html#charge';
const $ = (id) => document.getElementById(id);
const el = (tag, v = '', cls = '') => { const e = document.createElement(tag); e.textContent = v; if (cls) e.className = cls; return e; };
const image = (soop) => `https://stimg.sooplive.com/LOGO/${soop.slice(0, 2)}/${soop}/${soop}.jpg`;
const station = (soop) => `https://www.sooplive.com/station/${encodeURIComponent(soop)}`;
const when = (ms) => new Date(ms).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const KIND = { main: '대표 스폰서', side: '일반 스폰서' };

function face({ soop, nick }) { // 프로필 사진. 없거나 못 받으면 이름 첫 글자
  const s = el('span', '', 'ad-face'); const i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.decoding = 'async';
  i.onerror = () => { s.textContent = [...nick][0] || '?'; }; i.src = image(soop); s.append(i); return s;
}

// deps: store, load() → 공개 파일, account { signedIn, login, promo, search }, onWall(전광판 셋), idle() 경기 중이 아닌지, openCheer(), excuse(오류) → 글
export function createPromo({ store, load, account, onWall, idle, openCheer, excuse }) {
  let data = null; let shown = ''; const pics = new Map(); // 전광판에 그릴 사진: 아이디 → { img, ok }
  const list = () => live(data?.ads || [], Date.now());
  const wallOff = () => store.getItem(OFF) === '1';
  const canApply = () => !!(data?.sale?.main || data?.sale?.side);

  // ---- 전광판과 시작 화면 카드
  function refresh() {
    const on = list(); const any = [on.main, on.left, on.right].filter(Boolean); paintCard(on, any); if (!idle()) return; // 경기 중에는 전광판을 바꾸지 않는다
    const wall = wallOff() ? {} : on; const key = JSON.stringify(['left', 'main', 'right'].map((k) => (wall[k] ? [wall[k].soop, wall[k].nick, !!pics.get(wall[k].soop)?.ok] : 0)));
    if (key === shown) return; shown = key; const pack = (x) => (x ? { nick: x.nick, img: picture(x.soop) } : null);
    onWall(any.length && !wallOff() ? { left: pack(on.left), main: pack(on.main), right: pack(on.right) } : null);
  }
  function picture(soop) {
    const had = pics.get(soop); if (had) return had.ok ? had.img : null;
    const p = { img: new Image(), ok: false }; pics.set(soop, p); p.img.referrerPolicy = 'no-referrer'; p.img.onload = () => { p.ok = p.img.naturalWidth > 0; refresh(); }; p.img.src = image(soop); return null;
  }
  const link = (x, cls) => { const a = el('a', '', cls); a.href = station(x.soop); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.title = `${x.nick} 방송국 가기`; return a; };
  const titleOf = (all) => (all.every((x) => x.free) ? '오늘의 스트리머' : '오늘의 스폰서');
  let card = '';
  function paintCard(on, any) {
    const key = JSON.stringify([any.map((x) => [x.soop, x.nick, x.lane]), canApply()]); if (key === card) return; card = key;
    const box = $('ad-lobby'); box.hidden = !any.length && !canApply(); $('wall-set').hidden = !any.length; box.replaceChildren(); box.classList.toggle('ad', !!any.length); if (box.hidden) return;
    if (!any.length) { const b = el('button', '', 'ad-cta'); b.type = 'button'; b.append(el('b', '스트리머 홍보하기'), el('span', '경기장 전광판에 이름과 프로필을 보여 줘요')); b.addEventListener('click', openForm); box.append(b); return; }
    box.append(el('small', titleOf(any)));
    if (on.main) { const a = link(on.main, 'ad-top'); const t = el('span'); t.append(el('b', on.main.nick), el('em', '방송국 가기')); a.append(face(on.main), t); box.append(a); }
    const two = [on.left, on.right].filter(Boolean); if (two.length) { const d = el('div', '', 'ad-two'); for (const x of two) { const a = link(x, ''); a.append(face(x), el('b', x.nick)); d.append(a); } box.append(d); }
    if (canApply()) { const b = el('button', '스트리머 홍보하기', 'ad-apply'); b.type = 'button'; b.addEventListener('click', openForm); box.append(b); }
  }
  // 결과 화면과 다시 보기의 한 줄. 부를 때마다 다음 차례를 보여 준다
  function paintLine(id) {
    let n = Number(store.getItem(TURN)) || 0; const x = turnOf(list(), n); const box = $(id); box.hidden = !x; box.replaceChildren(); if (!x) return;
    try { store.setItem(TURN, String((n + 1) % 1000)); } catch { /* 저장이 안 되면 같은 차례가 또 나온다 */ }
    const a = link(x, 'ad-line'); const t = el('span', `${titleOf([x])} `); t.append(el('b', x.nick)); a.append(face(x), t, el('em', '방송국 가기')); box.append(a);
  }

  // ---- 후원 순위
  const month = () => Number(monthOf(Date.now()).slice(5)); const rows = () => data?.cheer?.[monthOf(Date.now())] || []; const champ = () => data?.cheer?.[lastMonth(Date.now())]?.[0] || null;
  const line = (x, i, all) => { const li = el('li'); const place = all.findIndex((y) => y.n === x.n) + 1; li.append(el('i', String(place)), face(x), el('b', x.nick), el('span', `${x.n}점`)); if (place === 1) li.className = 'first'; return li; };
  function paintSide() { const r = rows(); $('cheer-side').hidden = r.length < 3; if (r.length < 3) return; $('cheer-side').querySelector('h3').textContent = `${month()}월의 후원 순위`; $('cheer-side').querySelector('ol').replaceChildren(...r.slice(0, 3).map(line)); }
  function paintCheer() {
    const r = rows(); const c = champ(); const last = $('cheer-last'); last.hidden = !c; last.replaceChildren(); if (c) { const t = el('div'); t.append(el('small', '지난달 1위'), el('b', c.nick)); last.append(face(c), t); }
    $('cheer-note').textContent = r.length ? `${month()}월에 홍보로 후원받은 스트리머예요. 1캐시가 1점이고, 매달 1일에 새로 시작해요.` : `${month()}월에는 아직 후원받은 스트리머가 없어요. 홍보에 쓴 1캐시가 1점이고, 매달 1일에 새로 시작해요.`;
    $('cheer-rows').replaceChildren(...r.map(line)); $('cheer-apply').hidden = !canApply();
  }

  // ---- 신청 창
  let who = null; let kind = 'side'; let days = 3; let mine = null; let step = 'form'; let done = null; let busy = false; let request = null; let charging = false; let signed = false;
  const say = (v) => { $('ad-say').textContent = v; };
  const ads = () => mine?.ads || data?.ads || []; const sale = () => mine?.sale || data?.sale || {};
  const slot = () => plan(ads(), { kind, days, soop: who?.soop || '' }, Date.now());
  function paintWall(p) {
    const t = p ? p.start : Date.now(); const me = p ? { nick: who?.nick || '여기에 나와요', soop: who?.soop || '', lane: p.lane, start: p.start, end: p.end, me: true } : null; const on = live(me ? [me, ...ads()] : ads(), t);
    $('ad-wall').replaceChildren(...['left', 'main', 'right'].map((k) => { const x = on[k]; const i = el('i', '', [k === 'main' ? 'top' : '', x?.me ? 'me' : 'dim'].join(' ').trim()); if (x?.soop) i.append(face(x)); i.append(el('span', x ? x.nick : k === 'main' ? '대표 자리' : '일반 자리')); return i; }));
  }
  function paint() {
    $('ad-title').textContent = step === 'done' ? (done.start <= Date.now() + 60_000 ? '소개를 시작했어요' : '신청을 마쳤어요') : '스트리머 홍보하기'; $('ad-body').hidden = step === 'done'; $('ad-done').hidden = step !== 'done'; if (step === 'done') { paintDone(); return; }
    $('ad-find').hidden = !!who || !signed; $('ad-need').hidden = signed; $('ad-who').hidden = !who; if (who) $('ad-who').replaceChildren(face(who), label(who.nick, who.soop), swap());
    for (const b of $('ad-kind').children) { const open = !!sale()[b.value]; b.disabled = !open; b.setAttribute('aria-pressed', String(b.value === kind && open)); b.querySelector('em').textContent = open ? `하루 ${KINDS[b.value].cash}캐시` : '준비 중'; }
    for (const b of $('ad-days').children) b.setAttribute('aria-pressed', String(+b.value === days));
    const p = slot(); const price = priceOf(kind, days); const soon = p && p.start <= Date.now() + 1000; paintWall(p); const facts = [];
    if (p) facts.push(...(soon ? [['소개 기간', `신청하면 바로 · ${days}일`]] : [['예상 시작', when(p.start)]]), [soon ? '끝나는 때' : '예상 종료', when(p.end)]); facts.push(['가격', `${price}캐시`]);
    if (mine) facts.push(mine.cash >= price ? ['신청 뒤 남는 캐시', `${mine.cash - price}캐시`] : ['내 통합 캐시', `${mine.cash}캐시`]);
    $('ad-facts').replaceChildren(...facts.map(([k, v]) => { const d = el('div'); d.append(el('dt', k), el('dd', v)); return d; }));
    const same = who && ads().some((x) => x.soop === who.soop && x.end > Date.now());
    $('ad-tip').textContent = !p ? '' : soon ? '시작 화면, 결과 화면, 다시 보기에도 함께 나와요.' : same ? '이 스트리머를 이미 소개하고 있어요. 끝나면 이어서 시작해요.' : `${kind === 'main' ? '대표' : '일반'} 자리는 지금 다른 스트리머를 소개하고 있어요. 끝나면 자동으로 이어져요.`;
    const lack = mine ? price - mine.cash : 0; const go = $('ad-go'); charging = signed && !!who && !!p && lack > 0;
    go.textContent = busy ? '잠시만 기다려 주세요…' : !signed ? '로그인하고 신청하기' : !mine ? '다시 연결하기' : !who ? '스트리머를 골라 주세요' : !p ? '14일 뒤까지 자리가 모두 찼어요' : charging ? `${lack}캐시가 부족해요 · 통합상점에서 충전하기` : `${price}캐시로 신청하기`;
    go.disabled = busy || (signed && !!mine && (!who || !p || !sale()[kind]));
    $('ad-note').textContent = charging ? '충전은 통합상점에서 신청해요. 운영자가 승인하면 캐시가 들어와요.' : `신청하면 캐시를 쓰고 ${soon || !p ? '바로' : '차례가 되면'} 소개를 시작해요. 점수와 상대에는 영향이 없어요.`;
    const old = mine?.mine || []; $('ad-mine').hidden = !old.length; $('ad-mine-rows').replaceChildren(...old.map((x) => { const li = el('li'); const now = Date.now(); const s = x.off ? `운영자가 내림 · ${x.back}캐시 환불` : x.end <= now ? '끝남' : x.start > now ? `${when(x.start)} 시작` : `소개 중 · ${when(x.end)}까지`; li.append(el('b', x.nick), el('span', `${KIND[x.kind]} ${x.days}일 · ${s}`)); return li; }));
  }
  const label = (nick, sub) => { const d = el('div'); d.append(el('b', nick), el('span', sub)); return d; };
  const swap = () => { const b = el('button', '바꾸기'); b.type = 'button'; b.disabled = busy; b.addEventListener('click', () => { who = null; say(''); paint(); $('ad-input').focus(); }); return b; };
  function paintDone() {
    const now = done.start <= Date.now() + 60_000; const price = el('strong', `${done.cash}캐시`); $('ad-got').replaceChildren(face(done), label(done.nick, `${KIND[done.kind]} · ${done.days}일`), price);
    const rowsOf = [['ok', '캐시 결제', `${done.cash}캐시를 썼어요. 남은 캐시 ${done.left}캐시`], now ? ['now', '경기장에 소개 중', '시작 화면, 전광판, 결과 화면, 다시 보기에 나와요'] : ['now', '차례를 기다리는 중', `${when(done.start)}에 자동으로 시작해요`], ['', '소개 끝', `${when(done.end)}에 자동으로 끝나요`]];
    $('ad-steps').replaceChildren(...rowsOf.map(([cls, a, b]) => { const li = el('li', '', cls); li.append(el('b', a), el('span', b)); return li; }));
    $('ad-plus').textContent = `이달의 후원 순위에 ${done.cash}점이 더해졌어요. 순위표에는 1~2분 뒤에 나와요.`;
  }
  async function sync() { // 로그인했으면 내 캐시와 최신 일정을 받는다
    try { signed = await account.signedIn(); if (signed) { mine = await account.promo({ action: 'state' }); data = { ...data, sale: mine.sale, ads: mine.ads }; refresh(); } else mine = null; } catch (e) { if (e?.code === 'functions/unauthenticated') { signed = false; mine = null; } else say(excuse(e)); } // 연결이 끊겨도 앞서 받은 내용은 남겨 다시 누를 수 있게 한다
    if (sale()[kind] === false || !sale()[kind]) kind = sale().side ? 'side' : 'main'; if ($('ad-form').open) paint();
  }
  const load1 = async () => { busy = true; paint(); await sync(); busy = false; if ($('ad-form').open) paint(); };
  function openForm() { step = 'form'; who = null; request = null; mine = null; say(''); $('ad-input').value = ''; found([]); if (!$('ad-form').open) $('ad-form').showModal(); load1(); }
  async function pay() {
    const p = slot(); busy = true; say(''); paint(); const key = `${who.soop} ${kind} ${days}`; if (request?.key !== key) request = { key, id: crypto.randomUUID(), start: p.start }; // 응답을 놓쳐 다시 눌러도 같은 번호라 한 번만 결제된다
    try { done = { ...(await account.promo({ action: 'buy', soop: who.soop, kind, days, start: Math.max(request.start, p.start), request: request.id })) }; request = null; step = 'done'; await sync(); } catch (e) {
      const lost = !/^functions\/(failed-precondition|invalid-argument|not-found|permission-denied|unauthenticated|unavailable)$/.test(e?.code || ''); if (!lost) request = null; await sync(); say(lost ? '응답을 받지 못했어요. 다시 누르면 이어서 확인해요. 두 번 결제되지 않아요.' : excuse(e));
    }
    busy = false; if ($('ad-form').open) paint();
  }

  // 검색: SOOP 공개 검색 결과에서만 고른다
  let turn = 0; let timer = 0;
  function found(people, note = '') { $('ad-found').hidden = !people.length; $('ad-found').replaceChildren(...people.map((x) => { const li = el('li'); const b = el('button'); b.type = 'button'; b.append(face(x), label(x.nick, x.soop)); b.addEventListener('click', () => { who = x; found([]); $('ad-input').value = ''; say(''); paint(); $('ad-go').focus({ preventScroll: true }); }); li.append(b); return li; })); $('ad-help').textContent = note || 'SOOP 닉네임이나 아이디로 찾아요.'; }
  $('ad-input').addEventListener('input', () => {
    clearTimeout(timer); const me = ++turn; const q = $('ad-input').value.trim(); if ([...q].length < 2) { found([], q ? '두 글자 이상 적어 주세요.' : ''); return; }
    timer = setTimeout(async () => { $('ad-help').textContent = '찾는 중이에요…'; try { const r = await account.search(q); if (me === turn) found(r, r.length ? '' : '찾는 스트리머가 없어요. 닉네임이나 아이디를 확인해 주세요.'); } catch (e) { if (me === turn) found([], /resource-exhausted/.test(e?.code) ? '검색이 너무 잦아요. 잠시 후 다시 해 주세요.' : '검색하지 못했어요. 잠시 후 다시 해 주세요.'); } }, 400);
  });
  $('ad-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('ad-found').querySelector('button')?.focus(); } });
  for (const b of $('ad-kind').children) b.addEventListener('click', () => { if (busy) return; kind = b.value; say(''); paint(); }); for (const b of $('ad-days').children) b.addEventListener('click', () => { if (busy) return; days = +b.value; say(''); paint(); });
  const login = async () => { busy = true; paint(); try { await account.login(load1); } catch (e) { say(excuse(e)); } busy = false; paint(); }; $('ad-login').addEventListener('click', login);
  let away = false; $('ad-go').addEventListener('click', () => { if (!signed) login(); else if (!mine) { say(''); load1(); } else if (charging) { away = true; window.open(SHOP, '_blank', 'noopener,noreferrer'); } else pay(); });
  addEventListener('focus', () => { if (away && $('ad-form').open && !busy) { away = false; load1(); } }); // 충전하고 돌아오면 캐시를 다시 확인한다
  $('ad-close').addEventListener('click', () => $('ad-form').close()); $('ad-ok').addEventListener('click', () => $('ad-form').close()); $('cheer-more').addEventListener('click', openCheer); $('cheer-apply').addEventListener('click', openForm);
  $('wall').checked = !wallOff(); $('wall').addEventListener('change', (e) => { try { store.setItem(OFF, e.target.checked ? '' : '1'); } catch { /* 저장이 안 되면 이번에만 바뀐다 */ } refresh(); });

  return {
    async start() { try { data = await load(); } catch { data = null; } refresh(); }, refresh, // 못 받으면 홍보 없이 그대로 게임을 한다
    result() { refresh(); paintLine('ad-result'); paintSide(); }, replay: () => paintLine('ad-replay'), cheer: paintCheer, hasCheer: () => canApply() || !!rows().length || !!champ(),
  };
}
