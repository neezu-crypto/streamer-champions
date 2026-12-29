// 캐릭터와 스킬 수치. 시간은 프레임(1/60초), 거리는 월드 단위다.
// 공통 스킬의 성능은 모두 같고, 캐릭터마다 다른 것은 고유 스킬과 모습뿐이다.
export const COMMON = {
  // s 준비, a 공격, r 빈틈, v 돌진 속도, reach 닿는 거리(중심 사이)
  dash: {
    key: 'Q', cd: 84,
    steps: [
      { s: 8, a: 11, r: 15, v: 20, reach: 116, dmg: 40, stun: 25, kb: 5, stop: 5 },
      { s: 6, a: 5, r: 15, v: 13, reach: 130, dmg: 40, stun: 25, kb: 6, stop: 6 },
      { s: 10, a: 5, r: 22, v: 13, reach: 140, dmg: 70, stun: 0, kb: 10, stop: 10, launch: 9 },
    ],
  },
  shot: { key: 'W', cd: 150, s: 13, r: 12, v: 15, range: 950, size: 62, dmg: 50, stun: 18, kb: 6, stop: 5 },
  counter: { key: 'E', cd: 240, win: 24, r: 22, dmg: 90, stop: 13, reflect: 1.4 },
  evade: { key: 'F', cd: 210, inv: 15, v: 17, r: 5 },
};
export const ULT_KEY = 'R';

export const FIGHTERS = {
  hanpan: {
    id: 'hanpan', name: '한판만', tag: '게임 방송',
    skills: { dash: '클릭 연타', shot: '에너지캔', counter: '키보드 막기', evade: '렉 걸린 척', ult: '진짜 막판' },
    lines: { intro: '딱 한 판만 하고 잘게.', win: '거봐, 막판이라니까. …한 판만 더?', lose: '방금 건 렉이야, 렉!', ult: '이게 진짜 막판이다!' },
    // 의자를 타고 조준한 쪽으로 필드 끝까지 달린다
    ult: { kind: 'chair', s: 19, v: 25, range: 1500, reach: 102, dmg1: 90, dmg2: 150, r: 34 },
  },
  dugeureut: {
    id: 'dugeureut', name: '두그릇', tag: '먹방',
    skills: { dash: '숟가락 돌진', shot: '왕만두', counter: '냄비 뚜껑', evade: '데굴데굴', ult: '한 그릇 더!' },
    lines: { intro: '먹기 전에 몸 좀 풀까?', win: '잘 먹었습니다! 근데 후식은?', lose: '배고파서… 힘이 안 나…', ult: '사장님, 한 그릇 더요!' },
    // 조준한 자리에 국그릇을 떨어뜨린다
    ult: { kind: 'bowl', slam: 28, range: 700, radius: 200, dmg: 200, heal: 60, r: 24 },
  },
  // 본게임 캐릭터. 이름과 모습 모두 지어낸 인물이다.
  // level은 상대로 나올 때의 판단력이다(없으면 보통). 체력·피해·속도는 모두 같다
  chobo: {
    id: 'chobo', name: '초보 봇', tag: '첫 방송', level: 'easy',
    skills: { dash: '뿅망치', shot: '달걀 던지기', counter: '공략집 막기', evade: '앗, 깜짝이야', ult: '눈 감고 휘두르기' },
    lines: { intro: '저, 오늘 처음이에요!', win: '어? 제가 이겼어요?!', lose: '공략집엔 이런 거 없었는데…', ult: '에라, 모르겠다아!' },
    // 눈을 감고 빙글빙글 돌며 조준한 쪽으로 나아간다. 한 번만 맞는다
    ult: { kind: 'spin', s: 22, a: 44, v: 9, range: 400, reach: 132, dmg: 180, r: 36 },
  },
  jungsu: {
    id: 'jungsu', name: '중수 봇', tag: '딸깍 방송',
    skills: { dash: '손목 스냅', shot: '핑 찍기', counter: '모니터 막기', evade: '무빙', ult: '딸깍 딸깍!' },
    lines: { intro: '클릭 몇 번이면 끝나!', win: '봤지? 딸깍이면 된다니까!', lose: '마우스가 미끄러졌어…!', ult: '더블클릭 간다!' },
    // 조준한 쪽으로 커다란 마우스 커서 네 개가 차례로 떨어진다. 한 번만 맞는다
    ult: { kind: 'march', s: 20, gap: 9, count: 4, first: 170, space: 170, range: 780, radius: 120, last: 165, dmg: 220, r: 28 },
  },
  gosu: {
    id: 'gosu', name: '고수 봇', tag: '훈수 방송', level: 'hard',
    skills: { dash: '부채 치기', shot: '고수 잎 날리기', counter: '부채 막기', evade: '한 발 물러서기', ult: '한 수 위!' },
    lines: { intro: '한 수 가르쳐 주지.', win: '복기는 하고 가야지?', lose: '제법인데… 한 수 배웠군.', ult: '이게 한 수 위다!' },
    // 조준한 쪽으로 부채를 크게 휘둘러 앞쪽을 한 번에 쓸어버린다. 뒤로 돌거나 멀어지면 피한다
    ult: { kind: 'fan', s: 26, a: 4, range: 430, dot: 0.5, dmg: 200, r: 30 },
  },
  // 개발자가 직접 한 경기를 본떠 만든 봇. 고를 수 없고 상대로만 나온다
  dev: {
    id: 'dev', name: '개발자 봇', tag: '야근 방송', level: 'dev',
    skills: { dash: '렌치 디버깅', shot: '버그 던지기', counter: '방화벽', evade: '롤백', ult: '긴급 패치!' },
    lines: { intro: '이 게임, 내가 만들었거든.', win: '의도된 난이도입니다.', lose: '이건… 버그야. 분명 버그라고.', ult: '긴급 패치 들어갑니다!' },
    // 조준한 자리에 커다란 오류 창을 떨어뜨린다
    ult: { kind: 'bowl', slam: 28, range: 700, radius: 190, dmg: 200, r: 26 },
  },
  // 가장 강한 봇. 이름·모습·대사·싸우는 방식 모두 지어낸 것이다. 상대로만 나온다. id faker는 옛 이름이며, 저장된 기록과 다시 보기가 이어지도록 그대로 둔다
  faker: {
    id: 'faker', name: '레전드 봇', tag: '체스 방송', level: 'faker',
    skills: { dash: '나이트 돌진', shot: '폰 던지기', counter: '체스판 방패', evade: '캐슬링', ult: '체크메이트!' },
    lines: { intro: '계산은 끝났어.', win: '체크메이트. 좋은 수였어.', lose: '계산 밖의 수네. 다시 계산할게.', ult: '이걸로, 체크메이트!' },
    // 조준한 쪽으로 커다란 체스 말 네 개가 차례로 떨어진다. 한 번만 맞는다
    ult: { kind: 'march', s: 20, gap: 9, count: 4, first: 170, space: 170, range: 780, radius: 120, last: 165, dmg: 220, r: 28 },
  },
};
export const DEV_IDS = ['dev', 'faker']; // 고를 수 없고 상대로만 나온다
export const TUTORIAL_IDS = ['hanpan', 'dugeureut']; // 연습에서만 나온다
export const FIGHTER_IDS = Object.keys(FIGHTERS).filter((id) => !TUTORIAL_IDS.includes(id) && !DEV_IDS.includes(id)); // 본게임에서 고르는 캐릭터
