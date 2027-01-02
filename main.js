// 화면 전환과 전체 연결
import { BTN, FPS, RULES, createState, readCommand, stage as stageOf, step } from './sim.js';
import { COMMON, FIGHTERS, FIGHTER_IDS, TUTORIAL_IDS } from './fighters.js';
import { CLONE, afterMatch, levelOf, nextFoe } from './foe.js';
import { SCORES, createGrowth } from './growth.js';
import { DEV_VERSION, FAKER_VERSION, TOTAL, WARM, createDuel, createMeasure, foeOf } from './measure.js';
import { setup } from './match.js';
import { NEED, pickRecords } from './records.js';
import { FULL, PLACE } from './rank.js';
import { NICK } from './names.js';
import { drawHead, paletteOf } from './rig.js';
import { createLocal, createOnline } from './rank-play.js';
import { FORMAT, createLibrary, openReplay } from './replay.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAccount, shareGame } from './login.js';
import { createPublic } from './public-files.js';
import { createPromo } from './promo.js';
import { createTutorial } from './tutorial.js';
import { playEvents, setSound, unlock } from './sound.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
const renderer = createRenderer(view);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// 마우스와 키보드가 필요한 게임이라 휴대폰·태블릿은 지원하지 않는다
const pcOnly = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches);
const store = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return { getItem: () => null, setItem() { throw new Error('저장 불가'); } }; } })();
const library = createLibrary(store);

let match = null; // 지금 하는 경기. 없으면 시작 화면
let lobby = null; // 시작 화면에 세워 두는 두 캐릭터
let replay = null; // { rec, player, playing, speed }
let current = null; // 방금 끝난 경기의 저장본
let paused = false;
let acc = 0; // 다음 계산 프레임까지 모인 양(0~1)
let from = null;
let dirty = true;

const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const notice = (v) => text($('notice'), v);
const nameOf = (rec, i) => rec.names?.[i] || (rec.chars[0] === rec.chars[1] ? `${i + 1}P ` : '') + (FIGHTERS[rec.chars[i]]?.name || '?');
const titleOf = (rec) => (rec.result.winner < 0 ? '최종 무승부' : rec.levels[0] === 'human' ? (rec.result.winner ? '패배…' : '승리!') : `${nameOf(rec, rec.result.winner)} 승리`);

// ---- 시작 화면 ----
const TUTORIAL_KEY = 'streamer-duel:tutorial'; // 연습을 마쳤거나 건너뛰었으면 1
const NAME_KEY = 'streamer-duel:name'; const NAME_MAX = 8;
const cleanName = (v) => [...v.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, NAME_MAX).join('').trim();
let mine = 'jungsu'; // 내 캐릭터
let flip = false; // 오른쪽에서 시작하는지
const myName = () => cleanName($('name').value) || NICK[mine];
const growth = createGrowth(store); // 실력 점수와 버릇, 이긴 상대. 이 브라우저에만 남는다
const showScore = (v) => `${Math.max(0, v)}점`;
const SCORE_FROM = 5; // 몇 판 안 한 점수는 크게 흔들려, 이만큼 쌓인 뒤부터 보여 준다
const upNext = () => nextFoe(growth.beaten(), growth.score());
const foeTitle = (id) => (id === CLONE ? '나의 클론' : FIGHTERS[id].name);

// 클론은 다른 스레드에서 미리 만든다. 경기가 늘거나 캐릭터를 바꾸면 새로 만든다
let clone = null; // { key, ready: Promise<설정> }
function getClone(ch) {
  const games = growth.games(); const last = games[games.length - 1]; const key = JSON.stringify([ch, games.length, last]);
  if (clone?.key === key) return clone.ready;
  clone?.worker?.terminate();
  const here = async () => (await import('./clone.js')).buildClone(games, ch); // 스레드를 못 쓰는 브라우저에서는 화면이 잠깐 멈춘다
  const job = { key, worker: null };
  job.ready = new Promise((ok, no) => {
    try { job.worker = new Worker('clone-worker.js', { type: 'module' }); } catch { here().then(ok, no); return; }
    job.worker.onmessage = (e) => { job.worker.terminate(); ok(e.data.cfg); };
    job.worker.onerror = () => { job.worker.terminate(); here().then(ok, no); };
    job.worker.postMessage({ games, ch, seed: 1 });
  });
  clone = job; return job.ready;
}
const readyClone = (ch) => { if (upNext() === CLONE) getClone(ch).catch(() => {}); };

// 새 경기. 상대는 정해진 순서와 실력 점수로 정한다(foe.js)
let waiting = false;
let turn = 0; // 화면을 옮기거나 경기를 시작하면 오른다. 봇을 만드는 동안 달라졌으면 그 경기는 시작하지 않는다
async function play(char, name, right) {
  if (waiting) return;
  const foe = upNext(); const score = growth.score();
  if (foe !== CLONE) { const n = FIGHTERS[foe].name; start({ chars: [char, foe], levels: ['human', levelOf(foe)], flip: right, names: [name, name === n ? `상대 ${n}` : n], foe, foeScore: SCORES[levelOf(foe)] }); return; }
  waiting = true; const mark = ++turn; notice('나의 클론을 만들고 있습니다…'); for (const id of ['start', 'next']) $(id).disabled = true;
  try { const cfg = await getClone(char); if (turn === mark) start({ chars: [char, char], levels: ['human', cfg], flip: right, names: [name, `${name} 클론`], foe, foeScore: score }); } catch { if (turn === mark) { if (match?.tutorial) goLobby(); notice('클론을 만들지 못했습니다. 새로고침한 뒤 다시 시작해 주세요.'); } }
  waiting = false; for (const id of ['start', 'next']) $(id).disabled = false;
}

// ---- 실력 측정(개발자용) ----
// 개발 중인 컴퓨터에서 열었을 때만 보인다. 실력 점수에는 세고, 상대 순서와 지난 경기 목록에는 넣지 않는다
// 주소 끝에 ?public을 붙이면 이 컴퓨터에서도 공개 화면과 똑같이 보인다
const query = new URLSearchParams(location.search); const home = ['localhost', '127.0.0.1'].includes(location.hostname);
const measure = home && !query.has('public') ? createMeasure(store) : null;
// 봇과의 대결. 봇마다 기록·전적·파일을 따로 둔다
const DUEL = measure ? {
  dev: { log: createDuel(store), version: DEV_VERSION, title: '개발자봇대결', box: 'duel', key: 'd' },
  faker: { log: createDuel(store, 'faker'), version: FAKER_VERSION, title: '레전드봇대결', box: 'boss', key: 'b' },
} : {};
function measureMatch() {
  const char = measure.char() || mine; const foe = foeOf(measure.count()); const name = myName(); const foeName = FIGHTERS[foe].name;
  return { chars: [char, foe], levels: ['human', levelOf(foe)], flip, names: [name, name === foeName ? `상대 ${foeName}` : foeName], measure: true };
}
// 캐릭터는 자유롭게 고르고, 모든 경기를 봇을 다듬는 데 쓴다
const duelMatch = (foe, char, name, right) => ({ chars: [char, foe], levels: ['human', levelOf(foe)], flip: right, names: [name, name === FIGHTERS[foe].name ? `상대 ${name}` : FIGHTERS[foe].name], duel: foe });
const scoreText = (foe) => { const [w, l, d] = DUEL[foe].log.score(DUEL[foe].version); return `${w}승 ${l}패${d ? ` ${d}무` : ''}`; };
// 실력 기록이 처음 생길 때, 이 컴퓨터에 모아 둔 측정·대결 경기부터 센다
if (measure && growth.fresh) {
  const old = [measure, ...Object.values(DUEL).map((q) => q.log)].flatMap((log) => JSON.parse(log.file()).matches).filter((r) => !DUEL[r.chars[1]] || r.bot === DUEL[r.chars[1]].version).sort((a, b) => a.at - b.at);
  for (const r of old) if (growth.add(r, SCORES[levelOf(r.chars[1])])) growth.setBeaten(afterMatch(growth.beaten(), r.chars[1], r.result.winner));
}
// 내 버릇 봇(개발자용). 이 컴퓨터에 남은 최근 30판의 다시 보기에서 버릇을 재어 만든다. 이 봇과의 경기는 실력·상대 순서·버릇에 넣지 않는다
const myRecords = () => pickRecords([measure, ...Object.values(DUEL).map((q) => q.log)].flatMap((log) => JSON.parse(log.file()).matches).concat(library.all()));
let persona = null; // { key, ready }
function getPersona(ch) {
  const records = myRecords(); const key = `${ch} ${records.length} ${records[records.length - 1]?.rec.seed}`;
  if (persona?.key === key) return persona.ready;
  const ready = new Promise((ok, no) => { const w = new Worker('persona-worker.js', { type: 'module' }); w.onmessage = (e) => { w.terminate(); ok(e.data); }; w.onerror = () => { w.terminate(); no(new Error('봇 만들기 실패')); }; w.postMessage({ records, ch }); });
  persona = { key, ready }; ready.catch(() => { persona = null; }); return ready;
}
async function playPersona(watch, char, name, right) {
  if (waiting) return;
  waiting = true; const mark = ++turn; notice('최근 경기에서 버릇을 재고 있습니다…'); for (const id of ['p-start', 'p-watch', 'start', 'next']) $(id).disabled = true;
  try {
    const { cfg, say } = await getPersona(char); if (turn !== mark) throw new Error('그만둠'); const bot = name === FIGHTERS[char].name ? '내 버릇 봇' : `${name} 봇`;
    start({ chars: [char, watch ? 'dev' : char], levels: [watch ? cfg : 'human', watch ? 'dev' : cfg], flip: right, names: watch ? [bot, FIGHTERS.dev.name] : [name, bot], persona: { watch, name } });
    notice(say.length ? `${bot}: ${say.join(', ')}.` : '');
  } catch { if (turn === mark) notice('버릇 봇을 만들지 못했습니다. 새로고침한 뒤 다시 해 주세요.'); }
  waiting = false; for (const id of ['p-start', 'p-watch', 'start', 'next']) $(id).disabled = false;
}
function saveLog(log, title) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([log.file()], { type: 'application/json' }));
  a.download = `${title}_${log.count()}판.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const saveMeasure = () => saveLog(measure, '실력측정');
const saveDuel = (foe) => saveLog(DUEL[foe].log, DUEL[foe].title);
function paintMeasure() {
  if (!measure) return;
  const n = measure.count(); $('dev').hidden = false; $('measure').hidden = false;
  const have = myRecords().length; $('persona').hidden = false; $('p-note').hidden = have >= NEED; text($('p-note'), `내 버릇 봇은 ${NEED}판부터 만들 수 있습니다(지금 ${have}판).`); for (const id of ['p-start', 'p-watch']) $(id).disabled = have < NEED;
  text($('m-start'), measure.done() ? '실력 측정 완료' : n ? `실력 측정 이어서 (${n} / ${TOTAL})` : `실력 측정 (${TOTAL}판)`);
  $('m-start').disabled = measure.done(); $('m-save').hidden = !n; $('m-clear').hidden = !n;
  for (const [foe, { log, box, key }] of Object.entries(DUEL)) {
    const k = log.count(); $(box).hidden = false; text($(`${key}-start`), k ? `${FIGHTERS[foe].name} (${scoreText(foe)})` : `${FIGHTERS[foe].name}과 대결`);
    $(`${key}-start`).disabled = log.done(); $(`${key}-save`).hidden = !k; $(`${key}-clear`).hidden = !k;
  }
}

const playing = () => !replay && !paused && match && !match.saved;
const input = createInput(view, renderer.toWorld, playing);

function paintLobby() {
  for (const b of $('pick').children) b.setAttribute('aria-pressed', String(b.value === mine));
  for (const b of $('side').children) b.setAttribute('aria-pressed', String((b.value === 'right') === flip));
  $('name').placeholder = `${NICK[mine]} (8자까지)`;
  text($('foe-note'), `${growth.count() >= SCORE_FROM ? `실력 점수 ${showScore(growth.score())} · ` : ''}다음 상대: ${foeTitle(upNext())}`);
  readyClone(mine);
  if (lobby?.f[0].ch !== mine || !!lobby.flip !== flip) { lobby = createState({ seed: 1, chars: [mine, mine], flip }); lobby.f[1].x = -9999; } // 상대는 아직 보이지 않게 화면 밖에 둔다
  paintMeasure(); sponsor?.refresh();
  dirty = true;
}
function face(id) { // 고르는 칸의 얼굴 그림
  const cv = document.createElement('canvas'); cv.width = 176; cv.height = 144; const c = cv.getContext('2d');
  c.fillStyle = paletteOf(id, false).main; c.globalAlpha = 0.45; c.fillRect(0, 0, 176, 144); c.globalAlpha = 1;
  c.translate(88, 98); c.scale(0.98, 0.98); drawHead(c, id, false, 'normal'); return cv;
}
for (const id of FIGHTER_IDS) {
  const b = document.createElement('button'); b.type = 'button'; b.value = id; b.append(face(id), NICK[id]);
  b.addEventListener('click', () => { mine = id; paintLobby(); });
  $('pick').append(b);
}
for (const b of $('side').children) b.addEventListener('click', () => { flip = b.value === 'right'; paintLobby(); });
$('name').value = cleanName(store.getItem(NAME_KEY) || '');
$('name').addEventListener('input', () => { dirty = true; });

function goLobby() {
  turn++;
  match = null; current = null; paused = false; document.body.classList.remove('paused', 'training'); acc = 0; from = null; input.release();
  document.body.classList.remove('play'); document.body.classList.add('lobby');
  $('result').hidden = true; $('held').hidden = true; $('guide').hidden = true; $('lobby').hidden = false; $('rank').hidden = true;
  notice(''); paintLobby();
  $('name').focus({ preventScroll: true });
}

function segment(root, list, get, set) {
  for (const v of list) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = `${v}배`;
    b.addEventListener('click', () => { set(v); paint(); });
    root.append(b);
  }
  const paint = () => [...root.children].forEach((b, i) => b.setAttribute('aria-pressed', String(list[i] === get())));
  paint();
  return paint;
}
const paintReplaySpeed = segment($('r-speed'), [0.1, 0.25, 0.5, 1, 2], () => replay?.speed ?? 1, (v) => { if (replay) replay.speed = v; });

// ---- 경기 ----
function setPaused(v) {
  paused = v; input.release(); document.body.classList.toggle('paused', v);
  text($('pause'), v ? '계속하기' : '일시 정지');
  $('held').hidden = !v;
  dirty = true;
}

function start(cfg) {
  begin(setup({ seed: newSeed(), ...cfg }, () => input.next()));
}

// 처음 한 번은 연습부터 한다. 끝나거나 건너뛰면 바로 본게임으로 이어진다
let learned = store.getItem(TUTORIAL_KEY) === '1';
function startTutorial() {
  begin(createTutorial({ name: cleanName($('name').value) || FIGHTERS[TUTORIAL_IDS[0]].name, flip }, () => input.next()));
}
let afterTutorial = null; // 연습이 끝나면 할 일. 없으면 일반 모드
function endTutorial() {
  if (match.ended) return; match.ended = true; // 다음 경기를 기다리는 동안 연습은 멈춰 있고, 다시 불려도 한 번만 넘어간다
  learned = true;
  try { store.setItem(TUTORIAL_KEY, '1'); } catch { /* 저장이 안 되면 다음에 한 번 더 나온다 */ }
  const go = afterTutorial; afterTutorial = null; if (go) go(); else play(mine, myName(), flip);
}
function paintGuide() {
  const g = match.guide();
  text($('guide-no'), g.no); text($('guide-title'), g.title); text($('guide-hint'), g.hint);
  $('guide').classList.toggle('good', g.good);
  $('guide').classList.toggle('behind', match.state.f.some((f) => f.y < 270 && f.x > 400 && f.x < 1040)); // 캐릭터를 가리지 않게 흐려진다
}

function begin(m) {
  if (replay) { replay.back = null; closeReplay(); } for (const d of document.querySelectorAll('dialog[open]')) d.close(); // 상대를 기다리는 동안 연 창이 경기를 가리지 않게 한다
  turn++;
  input.release();
  sponsor?.refresh(); match = m; // 전광판은 경기 사이에만 바뀐다
  match.saved = false;
  $('guide').hidden = !match.tutorial; document.body.classList.toggle('training', !!match.tutorial);
  if (match.tutorial) paintGuide();
  current = null; acc = 0; from = null;
  $('result').hidden = true;
  $('lobby').hidden = true; $('rank').hidden = true;
  document.body.classList.remove('lobby'); document.body.classList.add('play'); document.body.classList.toggle('measuring', !!(match.cfg?.measure || match.cfg?.duel || match.cfg?.rank));
  document.activeElement?.blur?.(); // 이름 칸에 남아 있으면 스킬 키가 글자로 들어간다
  notice('');
  setPaused(false);
}

function finish() {
  match.saved = true; sponsor?.result();
  const rec = match.rec.finish(match.state);
  const id = `${Date.now().toString(36)}-${rec.seed.toString(36)}`;
  current = { ...rec, id, at: Date.now(), kept: false };
  $('result').className = rec.levels[0] !== 'human' || rec.result.winner < 0 ? '' : rec.result.winner ? 'lose' : 'win';
  $('share-this').hidden = !canShare(rec);
  const testing = match.cfg.measure || match.cfg.duel; const vs = match.cfg.duel; const log = vs ? DUEL[vs].log : measure;
  const full = (foe) => ({ ...rec, bot: DUEL[foe].version, styles: match.styles });
  if (testing) { if (!log.add(vs ? full(vs) : rec, current.at)) notice('저장 공간이 부족해 이번 경기를 기록에 넣지 못했습니다. 기록을 저장한 뒤 지난 경기의 보관을 줄여 주세요.'); } else if (!library.add(rec, id, current.at)) notice('저장 공간이 부족해 이번 경기는 기록하지 못했습니다. 지금 바로는 다시 볼 수 있습니다.');
  if (match.cfg.persona) { finishPersona(rec, id); return; }
  if (match.cfg.rank) { finishRank(rec, id); return; }
  // 본게임에서 만난 레전드 봇과의 경기도 대결 기록에 넣는다
  if (!testing && match.cfg.foe === 'faker' && DUEL.faker && !DUEL.faker.log.add(full('faker'), current.at)) notice(DUEL.faker.log.done() ? '레전드 봇 대결 기록이 60판으로 가득 찼습니다. 시작 화면에서 기록을 저장한 뒤 지워 주세요.' : '저장 공간이 부족해 레전드 봇 대결 기록에 넣지 못했습니다.');
  const before = growth.count() >= SCORE_FROM ? `${showScore(growth.score())} → ` : ''; // 측정과 대결도 실력에는 세고, 상대 순서는 본게임에서만 넘어간다
  growth.add(rec, match.cfg.foeScore ?? SCORES[levelOf(rec.chars[1])]);
  if (!testing) { growth.setBeaten(afterMatch(growth.beaten(), match.cfg.foe, rec.result.winner)); readyClone(rec.chars[0]); }
  const [a, b] = rec.result.wins;
  text($('result-title'), titleOf(rec));
  const n = measure?.count();
  text($('result-sub'), `라운드 ${a} : ${b}${vs ? ` · ${FIGHTERS[vs].name} 상대 ${scoreText(vs)}` : testing ? ` · 측정 ${n} / ${TOTAL}${n <= WARM ? ' (손 풀기)' : ''}` : `${growth.count() >= SCORE_FROM ? ` · 실력 점수 ${before}${showScore(growth.score())}` : ''} · 다음 상대: ${foeTitle(upNext())}`}`);
  text($('next'), !testing ? (rec.result.winner === 0 ? '다음 상대' : '다시 도전') : vs && !log.done() ? '한 판 더' : log.done() ? '기록 파일 저장' : '다음 측정 경기'); text($('change'), testing ? '그만하기' : '이름·캐릭터 바꾸기');
  text($('keep-this'), '보관'); $('keep-this').disabled = !library.all().some((r) => r.id === id);
  $('result').hidden = false;
}

function finishPersona(rec, id) {
  text($('result-title'), titleOf(rec)); text($('result-sub'), `라운드 ${rec.result.wins.join(' : ')} · 실력 점수에는 넣지 않습니다`);
  text($('next'), '한 판 더'); text($('change'), '그만하기'); text($('keep-this'), '보관'); $('keep-this').disabled = !library.all().some((r) => r.id === id); $('result').hidden = false;
}

// ---- 랭킹 모드 ----
// 상대·시작값·점수는 서버가 정한다(rank-play.js). 일반 모드의 실력 점수·상대 순서와 섞지 않는다
let link = null; let ranked = null; let rankBusy = false; // link 통로, ranked 마지막으로 받은 내 랭킹
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
const SAY = ['failed-precondition', 'resource-exhausted', 'aborted', 'unavailable', 'permission-denied', 'not-found', 'invalid-argument', 'already-exists'].map((c) => `functions/${c}`);
const excuse = (e) => (SAY.includes(e?.code) && /[가-힣]/.test(e.message) ? e.message : '서버와 연결하지 못했습니다. 인터넷을 확인하고 다시 해 주세요.');
async function openLink() {
  if (link) return link;
  if (measure && !query.has('rank')) { const { POOL } = await import('./rank-pool.js'); link = createLocal(store, POOL, myName); } // 개발용 시험판
  else if (home && query.has('rank')) link = createOnline(store, (await import('./test/fake-rank.js')).call); // 개발용 가짜 서버
  else link = createOnline(store, account.call);
  return link;
}
// 랭킹 화면은 셋 중 하나다: need 로그인 필요, agree 참가 동의, ready 경기 가능. wait은 기다리는 중
function paintRank(mode) {
  const v = ranked; const ready = mode === 'ready';
  for (const id of ['rank-stage', 'rank-score', 'rank-dots', 'rank-info', 'rank-start']) $(id).hidden = !ready;
  $('rank-table').hidden = !ready; $('rank-need').hidden = mode !== 'need'; $('rank-agree').hidden = mode !== 'agree'; $('rank-wait').hidden = mode !== 'wait'; $('my-bot').hidden = true; $('rank').classList.remove('duo'); $('rank-more').hidden = !ready;
  if (!ready) return;
  text($('rank-stage'), v.stage === 'place' ? '배치경기' : v.stage === 'temp' ? '임시 레이팅' : '레이팅');
  text($('rank-score'), v.stage === 'place' ? `${v.done} / ${PLACE}` : String(v.rating));
  $('rank-dots').replaceChildren(...Array.from({ length: v.stage === 'full' ? 0 : v.stage === 'place' ? PLACE : FULL }, (_, i) => { const e = document.createElement('i'); e.className = i < v.done ? 'on' : ''; return e; }));
  text($('rank-info'), v.stage === 'place' ? `${PLACE}경기를 마치면 첫 레이팅과 내 봇이 생깁니다.` : v.stage === 'temp' ? `${v.wins}승 ${v.losses}패 · ${FULL - v.done}경기 더 하면 순위표에 들어갑니다.` : `${v.wins}승 ${v.losses}패 · ${v.place}위`);
  if (v.stage !== 'place') paintBot(v);
  text($('rank-start'), v.stage === 'place' ? '배치경기 시작' : '경기 시작'); text($('rank-clear'), link.online ? '랭킹 그만두기' : '시험 기록 지우기'); $('verify').hidden = !v.plain;
}
// 내 봇 전적. 내가 없는 동안 다른 참가자가 내 봇과 싸운 결과다
let myBot = null; let botNews = null; const BOT_SEEN = 'streamer-duel:bot-seen';
const tally = (w, l, d) => [w && `${w}승`, l && `${l}패`, d && `${d}무`].filter(Boolean).join(' ');
// 지난번에 본 뒤로 늘어난 만큼. 이 브라우저에만 적어 두므로 서버를 더 부르지 않는다
function countNews(id, b) {
  let old = null; try { old = JSON.parse(store.getItem(BOT_SEEN) || 'null'); } catch { /* 없으면 처음 보는 것 */ }
  try { store.setItem(BOT_SEEN, JSON.stringify({ id, w: b.w, l: b.l, d: b.d })); } catch { /* 저장이 안 되면 다음에도 처음 보는 것으로 한다 */ }
  return old?.id === id && b.w >= old.w && b.l >= old.l && b.d >= old.d ? tally(b.w - old.w, b.l - old.l, b.d - old.d) : '';
}
function paintBot(v) {
  const b = myBot; const n = b ? b.w + b.l + b.d : 0; const made = !!FIGHTERS[b?.ch];
  $('my-bot').hidden = false; $('rank').classList.add('duo'); text($('my-bot-title'), v.stage === 'temp' ? '내 봇 (임시)' : '내 봇'); text($('rank-habit'), v.habit.length ? v.habit.join(', ') : '고르게 싸웁니다');
  $('my-bot-face').replaceChildren(...(made ? [face(b.ch)] : []));
  $('my-bot-sum').hidden = $('my-bot-bar').hidden = !n; $('my-bot-none').hidden = !!n;
  text($('my-bot-record'), tally(b?.w, b?.l, b?.d)); const rate = n ? Math.round((b.w + b.d / 2) / n * 100) : 0; text($('my-bot-rate'), `승률 ${rate}%`); $('my-bot-bar').firstElementChild.style.width = `${rate}%`;
  $('my-bot-new').hidden = !botNews; text($('my-bot-new'), `지난번 뒤로 ${botNews}`);
  text($('my-bot-none'), !link.online ? '다른 사람과 싸운 전적은 서버에 연결했을 때만 나옵니다.' : b && !made ? '내 봇을 만들고 있습니다. 잠시 후 다시 열어 주세요.' : '아직 내 봇과 싸운 참가자가 없습니다. 다른 참가자가 랭킹전에서 내 봇을 만나면 결과가 여기에 나옵니다.');
  $('my-bot-log').replaceChildren(...(b?.log || []).map((x) => {
    const li = cell('li', ''); const how = x.r === 1 ? '승' : x.r === 0 ? '패' : '무';
    li.append(cell('b', how, x.r === 1 ? 'won' : x.r === 0 ? 'lost' : ''), cell('span', x.name), cell('small', x.left ? '상대 기권' : agoOf(x.at))); return li;
  }));
}
function agoOf(at) {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60_000)); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`;
}
const onRank = () => !match && !$('rank').hidden;
let asking = false; let lapsed = false; // asking: 일반 유저라 이름을 정해야 한다. lapsed: 스트리머 인증이 풀렸다
async function loadRank(say = '') {
  paintRank('wait');
  try {
    const r = await (await openLink()).load(); if (!onRank()) return;
    if (r.agree) { asking = r.name === null; text($('rank-name'), r.name || ''); $('rank-as').hidden = asking; $('rank-pick').hidden = !asking; if (asking && !$('rank-wish').value) $('rank-wish').value = cleanName($('name').value).replace(/[^가-힣a-zA-Z0-9]/g, ''); paintRank('agree'); return; }
    ranked = r.view; myBot = r.bot || null; botNews = myBot ? countNews(ranked.id, myBot) : ''; paintRank('ready'); notice(r.left === null ? say : `끝내지 않은 랭킹전이 있어 진 것으로 셌습니다${r.left ? `(레이팅 ${signed(r.left)})` : ''}.`); $('rank-start').focus({ preventScroll: true });
  } catch (e) { if (!onRank()) return; paintRank('need'); lapsed = e?.details?.need === 'verify'; text($('login'), lapsed ? '스트리머 인증' : '로그인'); notice(e?.code === 'functions/unauthenticated' ? '' : excuse(e)); }
}
function showRank(say = '') {
  turn++;
  if (match) goLobby(); $('lobby').hidden = true; $('rank').hidden = false; notice(say);
  if (home || account.on()) loadRank(say); else { lapsed = false; text($('login'), '로그인'); paintRank('need'); account.open(); } // 로그인을 마치면 이어서 연다
}
async function playRank() {
  if (rankBusy) return;
  if (!learned) { afterTutorial = playRank; startTutorial(); return; }
  rankBusy = true; $('rank-start').disabled = true; $('next').disabled = true; notice('상대를 찾고 있습니다…');
  try {
    const before = ranked; const g = await link.begin(mine, flip); const { foe } = g; const name = before.name; const foeName = foe.name === name ? `상대 ${foe.name}` : foe.name;
    start({ ...(g.seed === undefined ? {} : { seed: g.seed }), chars: [mine, foe.ch], levels: ['human', foe.level], flip, names: [name, foeName], rank: true });
  } catch (e) { if (match) showRank(excuse(e)); else notice(excuse(e)); }
  rankBusy = false; $('rank-start').disabled = false; $('next').disabled = false;
}
async function finishRank(rec, id) {
  const mineMatch = match; const head = `라운드 ${rec.result.wins.join(' : ')}`;
  text($('result-title'), titleOf(rec)); text($('result-sub'), `${head} · 점수를 계산하는 중…`); text($('next'), '다음 경기'); text($('change'), '랭킹 화면'); text($('keep-this'), '보관'); $('keep-this').disabled = !library.all().some((x) => x.id === id);
  $('next').disabled = true; $('result').hidden = false;
  try {
    const r = await link.finish(rec); const v = ranked = r.view; if (match !== mineMatch) return;
    if (r.why) { text($('result-title'), '점수에 넣지 못했습니다'); text($('result-sub'), r.why === 'late' ? '시작하고 15분 안에 끝나지 않아 진 것으로 셌습니다.' : '서버가 경기를 확인하지 못해 진 것으로 셌습니다. 새로고침한 뒤 다시 해 주세요.'); } else {
      text($('result-title'), r.first ? `첫 레이팅 ${v.rating}` : v.rating === null ? titleOf(rec) : `${titleOf(rec)} ${signed(r.diff)}`);
      text($('result-sub'), `${head} · ${r.first ? '배치경기를 마쳤습니다. 곧 내 임시 봇이 생깁니다' : v.rating === null ? `배치경기 ${v.done} / ${PLACE}` : `레이팅 ${v.rating - r.diff} → ${v.rating}${r.full ? ' · 이제 순위표에 들어갑니다' : v.stage === 'temp' ? ` · 임시 ${v.done} / ${FULL}` : v.place ? ` · ${v.place}위` : ''}`}`);
    }
    match.scored = true; $('next').disabled = false;
  } catch (e) {
    if (match !== mineMatch) return;
    text($('result-sub'), `${head} · ${excuse(e)}`); text($('next'), '결과 다시 보내기'); match.resend = () => finishRank(rec, id); $('next').disabled = false;
  }
}
// 시작 화면으로. 랭킹 경기 도중이면 진 것으로 센다
async function leave() {
  if (!match?.cfg?.rank) { goLobby(); return; }
  if (match.saved) { showRank(); return; }
  setPaused(true); if (!confirm('지금 나가면 진 것으로 셉니다. 나갈까요?')) return;
  const was = match; let say = '경기에서 나가 진 것으로 셌습니다.'; $('home').disabled = true;
  try { const r = await link.quit(); if (r.diff) say = `경기에서 나가 레이팅이 ${-r.diff}점 내려갔습니다.`; } catch { /* 서버에 닿지 않으면 다음에 들어올 때 진 것으로 센다 */ }
  $('home').disabled = false; if (match === was) showRank(say);
}
// 순위표와 최근 경기는 누구나 본다. 로그인 없이 공개 파일만 읽는다
let files = null; let rows = [];
const openFiles = async () => (files ||= createPublic(...(home && query.has('rank') ? [(await import('./test/fake-rank.js')).file] : [])));
const cell = (tag, v, cls = '') => { const e = document.createElement(tag); e.textContent = v; if (cls) e.className = cls; return e; };
function tab(v) { // 순위표의 두 갈래: skill 실력, cheer 후원, '' 갈래를 숨김
  $('board-tabs').hidden = !v || !sponsor?.hasCheer(); for (const b of $('board-tabs').children) b.setAttribute('aria-pressed', String(b.value === v)); $('board-skill').hidden = v === 'cheer'; $('board-cheer').hidden = v !== 'cheer';
}
function openCheer() { text($('board-title'), '순위표'); $('board-back').hidden = true; tab('cheer'); sponsor.cheer(); if (!$('board').open) $('board').showModal(); }
async function openSkill() { try { rows = link && !link.online ? (await link.board()).rows : await (await openFiles()).board(); if ($('board').open) paintBoard(); } catch { tab('skill'); $('board-items').replaceChildren(); text($('board-note'), '순위표를 불러오지 못했습니다. 잠시 후 다시 해 주세요.'); } }
// 이름과 뱃지. 인증한 스트리머와 일반 로그인 유저를 구분한다
function nameTag(x, me) { const e = cell('span', '', 'who'); e.append(cell('span', me ? `${x.name} (나)` : x.name), cell('small', x.plain ? '일반유저' : '스트리머', x.plain ? 'tag plain' : 'tag')); return e; }
function paintBoard() {
  tab('skill');
  const need = onRank() && ranked ? Math.max(0, FULL - ranked.done) : 0;
  text($('board-title'), '순위표'); $('board-back').hidden = true;
  text($('board-note'), rows.length ? `${need ? `나는 ${need}경기를 더 마치면 들어갑니다. ` : ''}이름을 누르면 최근 5경기를 볼 수 있습니다.` : `아직 순위에 오른 사람이 없습니다. 랭킹전 ${FULL}경기를 마치면 들어갑니다.`);
  $('board-items').replaceChildren(...rows.map((x) => {
    const me = x.me || (!!ranked && x.id === ranked.id); const li = document.createElement('li'); const b = cell(x.id ? 'button' : 'div', '', `row${me ? ' me' : ''}`);
    b.append(cell('span', `${x.place}위`), nameTag(x, me), cell('span', x.rating));
    if (x.id) { b.type = 'button'; b.addEventListener('click', () => openRecent(x)); } li.append(b); return li;
  }));
}
async function openBoard() {
  const button = document.activeElement; if (button?.tagName === 'BUTTON') button.disabled = true;
  try { rows = link && !link.online ? (await link.board()).rows : await (await openFiles()).board(); if (!match && !replay && !$('board').open) { paintBoard(); $('board').showModal(); } } catch { notice('순위표를 불러오지 못했습니다. 잠시 후 다시 해 주세요.'); }
  if (button) button.disabled = false;
}
async function openRecent(who) {
  let list; try { list = await (await openFiles()).recent(who.id); } catch { text($('board-note'), '경기를 불러오지 못했습니다. 잠시 후 다시 해 주세요.'); return; }
  if (!$('board').open) return; tab('');
  text($('board-title'), `${who.name}의 최근 경기`); $('board-back').hidden = false;
  text($('board-note'), list.length ? '끝까지 치른 랭킹전 가운데 최근 5경기입니다.' : '아직 볼 수 있는 경기가 없습니다.');
  $('board-items').replaceChildren(...list.map(({ at, foe, rec }) => {
    // 순위표에 없는 상대(임시이거나 그만둔 사람)는 이름을 밝히지 않는다
    const him = foe ? rows.find((x) => x.id === foe) : null; const named = { ...rec, id: '', at, names: [who.name, foe ? (him ? `${him.name} 봇` : '다른 참가자 봇') : FIGHTERS[rec.chars[1]]?.name || '?'] };
    const [a, b] = rec.result.wins; const won = rec.result.winner; const li = cell('li', '', 'game'); const info = cell('div', `${a} : ${b} `, 'info');
    info.prepend(cell('b', won === 0 ? '승' : won === 1 ? '패' : '무', won === 0 ? 'won' : '')); info.append(`· 상대 ${named.names[1]}`);
    info.append(cell('small', `${new Date(at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${Math.round(rec.frames / FPS)}초`));
    const ok = rec.v === FORMAT && rec.rules === RULES; const see = cell('button', ok ? '다시 보기' : '이전 버전 경기'); see.type = 'button'; see.disabled = !ok;
    see.addEventListener('click', () => { const ranking = !$('rank').hidden; $('board').close(); openRecord(named, () => { if (ranking) { $('lobby').hidden = true; $('rank').hidden = false; } $('board').showModal(); }); });
    li.append(info, see); return li;
  }));
}
$('rank-open').addEventListener('click', () => { $('name').value = cleanName($('name').value); try { store.setItem(NAME_KEY, $('name').value); } catch { /* 저장이 안 되면 다음에 다시 적으면 된다 */ } showRank(); });
$('rank-start').addEventListener('click', playRank); $('rank-back').addEventListener('click', () => goLobby());
for (const id of ['rank-table', 'board-open']) $(id).addEventListener('click', openBoard); $('board-back').addEventListener('click', paintBoard); $('close-board').addEventListener('click', () => $('board').close()); for (const b of $('board-tabs').children) b.addEventListener('click', () => (b.value === 'cheer' ? openCheer() : openSkill()));
const wishBad = (say) => { text($('rank-wish-bad'), say); $('rank-wish').setAttribute('aria-invalid', String(!!say)); }; // 이름을 거절한 까닭은 이름 칸 바로 아래에 보인다
$('rank-join').addEventListener('click', async () => { $('rank-join').disabled = true; wishBad(''); try { ranked = (await link.join(asking ? $('rank-wish').value.trim() : undefined)).view; if (onRank()) { paintRank('ready'); notice(''); } } catch (e) { if (asking && ['functions/invalid-argument', 'functions/already-exists'].includes(e?.code)) { notice(''); wishBad(excuse(e)); $('rank-wish').focus(); } else notice(excuse(e)); } $('rank-join').disabled = false; });
$('rank-wish').addEventListener('input', () => wishBad(''));
$('rank-clear').addEventListener('click', async () => {
  if (!confirm(link.online ? '랭킹을 그만둘까요? 레이팅, 경기 기록, 내 봇이 서버에서 모두 지워지며 되돌릴 수 없습니다. 다시 참가하는 것은 내일부터 할 수 있습니다.' : '시험판 랭킹 기록을 지울까요?')) return;
  try { await link.leave(); if (link.online) { goLobby(); notice('랭킹 기록과 봇을 모두 지웠습니다.'); } else loadRank(); } catch (e) { notice(excuse(e)); }
});

const keepSpot = (s) => s.f.map((f) => ({ x: f.x, y: f.y }));
// 마지막 한 방은 느리게. 계산은 그대로 두고 재생 속도만 늦춘다
const slowmo = (s) => (s.phase === 'ko' && s.pt < 58 ? 0.32 : 1);

// ---- 다시 보기 ----
function openRecord(rec, back = null) { // back: 닫은 뒤 돌아갈 화면
  const player = openReplay(rec);
  if (!player) { notice('이전 버전 경기라서 다시 볼 수 없습니다.'); return; }
  turn++;
  leaveFull(); // 재생 조작 버튼이 보이게 한다
  replay = { rec, player, playing: true, speed: 1, back };
  acc = 0; from = null; dirty = true;
  document.body.classList.add('replay');
  $('live-panel').hidden = true; $('result').hidden = true; $('held').hidden = true; $('lobby').hidden = true; $('rank').hidden = true; $('replay-panel').hidden = false;
  notice(player.same ? '' : '이 경기는 원래 결과와 다르게 재생됩니다.');
  $('bar').max = player.total;
  const marks = $('marks'); marks.replaceChildren();
  const at = (f) => `${(f / player.total) * 100}%`;
  for (const f of player.rounds) { const i = document.createElement('i'); i.style.left = at(f); marks.append(i); }
  const label = { ult: '필살기', counter: '반격 성공', ko: 'KO' };
  for (const m of player.marks) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = m.k; b.style.left = at(m.f);
    b.title = `${m.who >= 0 ? `${nameOf(rec, m.who)} ` : ''}${label[m.k]}`; b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => go(m.f));
    marks.append(b);
  }
  const saved = library.all().find((r) => r.id === rec.id);
  $('r-keep').disabled = !saved;
  text($('r-keep'), saved?.kept ? '보관 해제' : '보관'); $('r-share').hidden = !canShare(rec);
  paintReplaySpeed(); paintReplay(); sponsor?.replay();
}

// 링크로 공유. 내가 직접 한 경기만 올릴 수 있고, 누르기 전에는 아무것도 보내지 않는다. 보는 사람은 공개 파일만 읽는다
const canShare = (rec) => rec.levels[0] === 'human'; const links = new Map();
let toastEnd = 0;
function toast(v, ms = 3500) { clearTimeout(toastEnd); const el = $('toast'); text(el, v); el.hidden = !v; toastEnd = setTimeout(() => { el.hidden = true; }, ms); } // 눈에 띄게 화면 가운데에 잠깐 띄운다
async function share(rec, button) {
  const key = `${rec.seed}-${rec.frames}`; let id = links.get(key);
  if (!id) {
    if (!confirm('이 경기의 링크를 만들까요? 링크가 있으면 누구나 볼 수 있습니다. 캐릭터 이름과 경기 조작 기록이 서버에 90일 동안 보관됩니다.')) return;
    button.disabled = true; toast('링크를 만들고 있습니다…', 40000);
    try {
      const send = home && query.has('rank') ? (await import('./test/fake-rank.js')).share : shareGame;
      id = (await send({ v: rec.v, rules: rec.rules, seed: rec.seed, chars: rec.chars, flip: !!rec.flip, bot: typeof rec.levels[1] === 'string', names: [0, 1].map((i) => nameOf(rec, i)), in: rec.in })).id; links.set(key, id);
    } catch (e) { toast(excuse(e), 6000); return; } finally { button.disabled = false; }
  }
  const url = `${location.origin}${location.pathname}?r=${id}`;
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했습니다!\n원하는 곳에 붙여 넣으세요.'); } catch { toast('', 0); prompt('아래 링크를 복사해 주세요.', url); }
}
// 공유 링크(?r=번호)로 들어왔으면 그 경기를 연다. 닫으면 주소에서 번호를 지우고 시작 화면으로 간다
async function openShared(id) {
  const clear = () => { const u = new URL(location.href); u.searchParams.delete('r'); history.replaceState(null, '', u); };
  notice('공유된 경기를 불러오고 있습니다…'); const mark = turn;
  let got; try { got = await (await openFiles()).shared(id); } catch { if (turn === mark) notice('경기를 불러오지 못했습니다. 새로고침해 주세요.'); return; }
  if (turn !== mark) return; // 기다리는 동안 다른 것을 시작했다
  if (!got) { clear(); notice('없는 링크이거나 90일이 지나 지워진 경기입니다.'); return; }
  notice(''); openRecord({ ...got.rec, id: '', at: got.at }, clear); if (!replay) clear();
}

function closeReplay() {
  const { back } = replay; replay = null;
  document.body.classList.remove('replay');
  $('live-panel').hidden = false; $('replay-panel').hidden = true;
  acc = 0; from = null; notice('');
  if (!match) goLobby();
  else if (match.saved) $('result').hidden = false;
  else $('held').hidden = !paused;
  back?.();
  dirty = true;
}

function setPlaying(v) {
  if (v && replay.player.state.frame >= replay.player.total) replay.player.seek(0);
  replay.playing = v; acc = 0; from = null; dirty = true; paintReplay();
}

// 직접 옮길 때는 멈추고 소리를 내지 않는다
function go(frame) {
  replay.playing = false; acc = 0; from = null; dirty = true;
  replay.player.seek(frame);
  paintReplay();
}

function goRound(d) {
  const { rounds, state, total } = replay.player;
  if (d > 0) go(rounds.find((f) => f > state.frame) ?? total);
  else go(rounds.findLast((f) => f < state.frame - 30) ?? 0);
}

const ACTIONS = { idle: '서 있기', walk: '걷기', dash: '돌진', shot: '원거리', counter: '반격', riposte: '되받아치기', evade: '회피', ult: '필살기', hurt: '맞음', launch: '날아감', grab: '끌려감', down: '넘어짐', getup: '일어남', win: '승리', lose: '패배' };
const STAGES = { ready: '준비', active: '공격', recover: '빈틈' };
const KEYS = [[BTN.MOVE, '이동'], [BTN.STOP, '멈춤'], [BTN.DASH, 'Q 돌진'], [BTN.SHOT, 'W 원거리'], [BTN.COUNTER, 'E 반격'], [BTN.ULT, 'R 필살기'], [BTN.EVADE, 'F 회피']];

const describe = (v) => { const c = readCommand(v); return `입력: ${c.bits ? `${KEYS.filter(([b]) => c.bits & b).map(([, n]) => n).join(' + ')} → (${c.x}, ${c.y})` : '없음'}`; };

function paintReplay() {
  const { player, rec } = replay; const s = player.state;
  if ($('bar').value !== String(s.frame)) $('bar').value = s.frame;
  text($('where'), `${s.frame} / ${player.total}프레임 · ${s.round}라운드`);
  text($('r-play'), replay.playing ? '정지' : '재생');
  const box = $('detail-box');
  if (box.hidden) return;
  const inputs = player.inputs();
  if (!box.children.length) for (let i = 0; i < 2; i++) { const d = document.createElement('div'); for (let n = 0; n < 4; n++) d.append(document.createElement(n ? 'p' : 'b')); box.append(d); }
  s.f.forEach((f, i) => {
    const el = box.children[i].children;
    const st = stageOf(f);
    const act = f.st === 'evade' && st === 'active' ? '무적' : f.st === 'counter' && st === 'active' ? '받아치기' : STAGES[st];
    text(el[0], nameOf(rec, i));
    text(el[1], describe(inputs[i]));
    text(el[2], `동작: ${ACTIONS[f.st]}${f.st === 'dash' ? ` ${f.step}타` : ''}${act ? ` (${act})` : ''} · ${f.t}프레임째 · 체력 ${f.hp}`);
    text(el[3], `남은 시간: ${Object.keys(COMMON).map((id, n) => `${ACTIONS[id]} ${(f.cd[n] / FPS).toFixed(1)}`).join(' · ')} · 게이지 ${Math.floor(f.gauge / 10)}`);
  });
}

// ---- 지난 경기 ----
function keep(id, on) {
  const r = library.keep(id, on);
  if (r === 'full') notice('보관함이 가득 찼습니다. 다른 경기의 보관을 먼저 해제하세요.');
  else if (r === 'fail') notice('저장 공간이 부족하거나 이미 지워진 경기입니다.');
  else notice(on ? '경기를 보관했습니다.' : '보관을 해제했습니다.');
  return r === 'ok';
}

// 개발 중인 컴퓨터에서만 test/make-shown.mjs가 만든 시험 경기를 목록 맨 위에 보여 준다. 저장하지 않으므로 내 경기를 밀어내지 않는다
let shown = [];
async function loadShown() { if (measure) try { const r = await fetch('test/shown.json', { cache: 'no-store' }); if (r.ok) shown = await r.json(); } catch { /* 없으면 보여 주지 않는다 */ } }
function paintList() {
  const ul = $('list-items'); ul.replaceChildren();
  const all = [...shown, ...library.all()];
  if (!all.length) { const li = document.createElement('li'); li.textContent = '아직 끝난 경기가 없습니다.'; ul.append(li); }
  for (const rec of all) {
    const li = document.createElement('li');
    const info = document.createElement('div'); info.className = 'info';
    info.textContent = `${nameOf(rec, 0)} ${rec.result.wins.join(' : ')} ${nameOf(rec, 1)}`;
    const small = document.createElement('small');
    const when = new Date(rec.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    small.textContent = `${rec.shown ? '시험 경기' : when} · ${Math.round(rec.frames / FPS)}초`;
    info.append(small);
    const see = document.createElement('button'); see.type = 'button';
    const ok = rec.v === FORMAT && rec.rules === RULES;
    see.textContent = ok ? '다시 보기' : '이전 버전 경기'; see.disabled = !ok;
    see.addEventListener('click', () => { $('list').close(); openRecord(rec); });
    const k = document.createElement('button'); k.type = 'button'; k.textContent = rec.kept ? '보관 해제' : '보관';
    k.addEventListener('click', () => { keep(rec.id, !rec.kept); paintList(); });
    li.append(info, see); if (!rec.shown) li.append(k); ul.append(li);
  }
}

// ---- 버튼 ----
$('lobby').addEventListener('submit', (e) => {
  e.preventDefault();
  $('name').value = cleanName($('name').value);
  try { store.setItem(NAME_KEY, $('name').value); } catch { /* 저장이 안 되면 다음에 다시 적으면 된다 */ }
  afterTutorial = null; if (learned) play(mine, myName(), flip); else startTutorial();
});
const account = createAccount(store, ({ on, canOut, busy, say, done }) => {
  text($('login-state'), say || '랭킹 모드는 로그인하면 누구나 할 수 있습니다.');
  $('login').disabled = busy; $('logout').hidden = !on || !canOut; if (done && onRank()) loadRank();
});
// 스트리머 홍보. 못 받아도 게임은 그대로 된다. ?promo는 이 컴퓨터에서만 쓰는 가짜 서버
let sponsor = null;
async function startPromo() {
  const fake = home && query.has('promo') ? await import('./test/fake-promo.js') : null;
  sponsor = createPromo({ store, account: fake ? fake.account : account, load: fake ? fake.load : async () => (await openFiles()).promo(), excuse, openCheer, idle: () => !playing(), onWall: (v) => { renderer.setBoards(v); dirty = true; } }); await sponsor.start();
}
$('login').addEventListener('click', () => (lapsed ? account.verify() : account.open())); for (const id of ['verify', 'verify-join']) $(id).addEventListener('click', () => account.verify());
$('logout').addEventListener('click', async () => { if (confirm('로그아웃할까요? 같은 브라우저의 다른 게임시리즈에서도 로그아웃됩니다.')) { await account.out(); if (!account.on()) goLobby(); } });
if (!pcOnly) account.peek();
$('skip').addEventListener('click', endTutorial);
$('again').addEventListener('click', () => (match.tutorial ? startTutorial() : start(match.cfg))); // 같은 상대와 처음부터
$('next').addEventListener('click', () => (match.cfg.rank ? (match.scored ? playRank() : match.resend?.()) : match.cfg.persona ? playPersona(match.cfg.persona.watch, match.cfg.chars[0], match.cfg.persona.name, match.cfg.flip) : match.cfg.duel ? (DUEL[match.cfg.duel].log.done() ? saveDuel(match.cfg.duel) : start(duelMatch(match.cfg.duel, match.cfg.chars[0], match.cfg.names[0], match.cfg.flip))) : match.cfg.measure ? (measure.done() ? saveMeasure() : start(measureMatch())) : play(match.cfg.chars[0], match.cfg.names[0], match.cfg.flip))); // 상대를 새로 정한다
for (const [foe, { log, key }] of Object.entries(DUEL)) {
  $(`${key}-start`).addEventListener('click', () => { $('name').value = cleanName($('name').value); start(duelMatch(foe, mine, myName(), flip)); });
  $(`${key}-save`).addEventListener('click', () => saveDuel(foe));
  $(`${key}-clear`).addEventListener('click', () => { if (confirm(`${FIGHTERS[foe].name}과의 ${log.count()}판을 지울까요? 되돌릴 수 없습니다.`)) { log.clear(); paintMeasure(); } });
}
for (const [id, watch] of [['p-start', false], ['p-watch', true]]) $(id).addEventListener('click', () => { $('name').value = cleanName($('name').value); playPersona(watch, mine, myName(), flip); });
$('m-start').addEventListener('click', () => { $('name').value = cleanName($('name').value); start(measureMatch()); });
$('m-save').addEventListener('click', saveMeasure);
$('m-clear').addEventListener('click', () => { if (confirm(`측정한 ${measure.count()}판을 지울까요? 되돌릴 수 없습니다.`)) { measure.clear(); paintMeasure(); } });
for (const id of ['home', 'change']) $(id).addEventListener('click', leave);
$('pause').addEventListener('click', () => setPaused(!paused));
$('sound').addEventListener('change', (e) => setSound(e.target.checked));
$('watch-again').addEventListener('click', () => openRecord(current));
$('keep-this').addEventListener('click', () => { if (keep(current.id, true)) { text($('keep-this'), '보관됨'); $('keep-this').disabled = true; } });
$('share-this').addEventListener('click', () => share(current, $('share-this'))); $('r-share').addEventListener('click', () => share(replay.rec, $('r-share')));
$('open-list').addEventListener('click', async () => { if (playing()) setPaused(true); await loadShown(); if ($('list').open) return; paintList(); $('list').showModal(); });
$('close-list').addEventListener('click', () => $('list').close());
$('r-play').addEventListener('click', () => setPlaying(!replay.playing));
$('r-close').addEventListener('click', closeReplay);
$('r-keep').addEventListener('click', () => { const saved = library.all().find((r) => r.id === replay.rec.id); if (saved && keep(saved.id, !saved.kept)) text($('r-keep'), saved.kept ? '보관' : '보관 해제'); });
$('bar').addEventListener('input', (e) => go(+e.target.value));
$('detail').addEventListener('change', (e) => { $('detail-box').hidden = !e.target.checked; document.body.classList.toggle('detail', e.target.checked); dirty = true; paintReplay(); });
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => { const v = b.dataset.go; if (v.startsWith('round')) goRound(v.endsWith('+') ? 1 : -1); else go(replay.player.state.frame + +v); });
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && box.classList.contains('wide')) { if (playing()) setPaused(true); leaveFull(); return; }
  if (!replay && e.key === 'Escape' && !document.querySelector('dialog[open]') && match && !match.saved) { setPaused(!paused); return; }
  if (!replay || document.querySelector('dialog[open]') || e.metaKey || e.ctrlKey || e.altKey || e.target.matches?.('input[type=text]')) return;
  const f = replay.player.state.frame;
  const act = { ',': () => go(f - 1), '.': () => go(f + 1), ArrowLeft: () => go(f - FPS), ArrowRight: () => go(f + FPS) }[e.key];
  if (act) { e.preventDefault(); act(); } else if (e.key === ' ' && !e.target.matches?.('button, input[type=checkbox]')) { e.preventDefault(); setPlaying(!replay.playing); }
});
// 브라우저는 첫 클릭이나 키 입력 뒤에만 소리를 허용한다
for (const type of ['pointerdown', 'keydown']) addEventListener(type, unlock);

// ---- 반복 ----
function advance(dt) {
  if (!replay && !match) { // 시작 화면: 캐릭터가 숨만 쉰다
    if (calm.matches) return;
    acc += dt * FPS;
    while (acc >= 1) { acc -= 1; lobby.frame++; for (const f of lobby.f) f.t++; }
    dirty = true; return;
  }
  const running = replay ? replay.playing : !paused && !match.ended;
  if (!running) return;
  const s = () => (replay ? replay.player.state : match.state);
  acc += dt * FPS * (replay ? replay.speed : 1) * slowmo(s());
  while (acc >= 1) {
    acc -= 1;
    from = keepSpot(s());
    if (replay) {
      if (replay.player.state.frame >= replay.player.total) { setPlaying(false); return; }
      replay.player.next();
    } else if (match.saved) step(match.state, 0, 0); // 결과 화면 뒤의 승리 동작. 기록에는 넣지 않는다
    else {
      match.tick();
      if (match.tutorial) { if (match.done()) { endTutorial(); return; } paintGuide(); } else if (match.done()) finish();
    }
    playEvents(s());
  }
  dirty = true;
  if (replay) paintReplay();
}

let last = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  advance(dt);
  if (!dirty) return;
  dirty = false;
  if (!replay && !match) { renderer.draw(lobby, { a: 1, calm: calm.matches, me: 0, names: [myName(), ''], lobby: true }); return; }
  const run = replay ? replay.playing : !paused;
  renderer.draw(replay ? replay.player.state : match.state, { a: run ? acc : 1, from: run ? from : null, calm: calm.matches, detail: !!replay && $('detail').checked, me: replay || match.cfg?.persona?.watch ? -1 : 0, names: replay ? [0, 1].map((i) => nameOf(replay.rec, i)) : match.cfg.names, clicks: replay ? [] : input.clicks(dt), training: !replay && match.tutorial ? { goal: match.goal, cue: match.cue } : null });
}
document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden && playing()) setPaused(true); });
// 전체 화면으로 바뀌는 순간의 blur는 무시한다
let switched = -1e9;
addEventListener('blur', () => { if (playing() && performance.now() - switched > 800) setPaused(true); });
view.addEventListener('pointerdown', () => { if (paused && !replay && match) setPaused(false); });

// ---- 전체 화면 ----
// 브라우저가 전체 화면을 막거나 응답하지 않으면 창 전체를 채우는 것으로 대신한다
const box = $('stage');
const isFull = () => !!document.fullscreenElement || box.classList.contains('wide');
function paintFull() { text($('full'), isFull() ? '전체 화면 끝내기' : '전체 화면'); dirty = true; }
function leaveFull() {
  box.classList.remove('wide');
  if (document.fullscreenElement) document.exitFullscreen();
  paintFull();
}
$('full').addEventListener('click', () => {
  $('full').blur(); switched = performance.now();
  if (isFull()) { leaveFull(); return; }
  const fill = () => { if (!document.fullscreenElement) { box.classList.add('wide'); paintFull(); } };
  if (!document.fullscreenEnabled) { fill(); return; }
  const late = setTimeout(fill, 700);
  box.requestFullscreen().then(() => clearTimeout(late), () => { clearTimeout(late); fill(); });
});
document.addEventListener('fullscreenchange', () => {
  switched = performance.now(); box.classList.remove('wide');
  if (!document.fullscreenElement && playing()) setPaused(true); // Esc로 나오면 경기를 멈춰 둔다
  paintFull();
});
new ResizeObserver(() => { renderer.resize(view.clientWidth, view.clientHeight, devicePixelRatio || 1); dirty = true; }).observe(view);
renderer.resize(view.clientWidth || 1280, view.clientHeight || 720, devicePixelRatio || 1);
if (pcOnly) { document.querySelector('main').hidden = true; $('pc-only').hidden = false; } else {
  goLobby(); startPromo();
  requestAnimationFrame((t) => { last = t; loop(t); });
  if (query.has('r')) openShared(query.get('r'));
}
