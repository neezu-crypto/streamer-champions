import { buildClone } from './clone.js';
onmessage = (e) => { const { id, games, ch, seed } = e.data; postMessage({ id, cfg: buildClone(games, ch, { seed }) }); };
