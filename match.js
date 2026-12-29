// 화면 없이 한 경기를 끝까지 진행한다. 시험과 본 화면이 같은 봇·같은 규칙을 쓴다.
import { createState, finished, step } from './sim.js';
import { createBot } from './ai.js';
import { createRecorder } from './replay.js';

// human: 1P를 사람이 조종할 때 프레임마다 명령을 돌려주는 함수
export function setup(cfg, human = null) {
  const state = createState(cfg);
  const bots = [0, 1].map((i) => (cfg.levels[i] === 'human' ? human : createBot(cfg.seed, cfg.levels[i], i)));
  const rec = createRecorder(cfg);
  const styles = []; // 2P 봇이 싸움 방식을 바꾼 때 [프레임, 이름]. 봇을 고친 뒤에도 지난 경기를 방식별로 나눠 볼 수 있게 남긴다
  return {
    cfg, state, rec, styles,
    tick() {
      const a = bots[0](state);
      const b = bots[1](state);
      rec.push(a, b);
      const now = bots[1]?.style?.(); if (now && now !== styles[styles.length - 1]?.[1]) styles.push([state.frame, now]);
      return step(state, a, b);
    },
    done: () => finished(state),
  };
}

export function playOut(cfg, onFrame, max = 60 * 60 * 8) {
  const m = setup(cfg);
  while (!m.done()) {
    if (m.state.frame > max) throw new Error(`경기가 끝나지 않음: ${JSON.stringify(cfg)}`);
    m.tick();
    onFrame?.(m.state);
  }
  return { state: m.state, record: m.rec.finish(m.state) };
}
