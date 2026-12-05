// Executes every story branch for every world class combination (no browser) and validates beats.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
for (const f of ['logic.js', 'story_calls.js', 'story_scenes.js', 'story_present.js', 'story_end.js', 'story_notes.js', 'visuals.js']) require('../src/' + f);
const L = globalThis.TADAIMA_LOGIC, TS = globalThis.TADAIMA_STORY, PL = globalThis.TADAIMA_PLATES;
const KINDS = new Set(['n', 's', 't', 'card', 'title', 'bg', 'amb', 'sfx', 'music', 'memo', 'phone', 'phonelog', 'callui', 'fx', 'learn', 'wait', 'unlock', 'cine', 'grade', 'cam', 'super', 'years', 'compare']);
const GRADES = new Set(['past', 'present', 'memory', 'before', 'none']);
const CAMS = new Set(['drift', 'push', 'pull', 'left', 'right', 'rise', 'shake', 'still', 'blur', 'unblur']);
let compares = 0;
let beats = 0, problems = [];
const texts = new Set();
function check(arr, where) {
  if (!Array.isArray(arr)) { problems.push(where + ': not an array'); return; }
  for (const b of arr) {
    if (!b) continue;
    beats++;
    if (!Array.isArray(b) || !KINDS.has(b[0])) { problems.push(where + ': bad beat ' + JSON.stringify(b)); continue; }
    const txt = b[0] === 's' ? b[2] : (['n', 't', 'card', 'title'].includes(b[0]) ? b[1] : (b[0] === 'memo' ? b[2] : null));
    if (txt != null) {
      if (typeof txt !== 'string' || /undefined|null|NaN|\[object/.test(txt)) problems.push(where + ': bad text ' + JSON.stringify(b));
      texts.add(txt);
    }
    if (b[0] === 's' && (typeof b[1] !== 'string' || !b[1])) problems.push(where + ': speaker missing ' + JSON.stringify(b));
    if (b[0] === 'bg' && !PL.has(b[1])) problems.push(where + ': unknown plate ' + b[1]);
    if (b[0] === 'grade' && !GRADES.has(b[1])) problems.push(where + ': bad grade ' + b[1]);
    if (b[0] === 'cam' && !CAMS.has(b[1])) problems.push(where + ': bad cam ' + b[1]);
    if (b[0] === 'super' && (typeof b[1] !== 'string' || /undefined|null/.test(b[1] + (b[2] || '')))) problems.push(where + ': bad super ' + JSON.stringify(b));
    if (b[0] === 'compare') {
      compares++;
      const c = b[1] || {};
      for (const side of ['before', 'after']) {
        const x = c[side];
        if (!x || !PL.has(x.plate) || typeof x.text !== 'string' || !x.text || /undefined|null/.test(x.text)) problems.push(where + ': bad compare ' + side + ' ' + JSON.stringify(c));
        else texts.add(x.text);
      }
      if (!c.label) problems.push(where + ': compare without label');
      if (c.before && c.after && c.before.text === c.after.text) problems.push(where + ': compare shows no change ' + c.label);
    }
  }
}
const paths = {}; for (const X of ['A', 'B', 'C', 'D']) paths[X] = [null, ...L.enumeratePaths(X)];
paths.D.push(['humble', 'cut'], ['neutral', 'cut']);
const memVariants = [
  { K_ledger: true },
  { K_ledger: true, K_camera: true, K_window: true, K_apology: true, K_okaeri: true, K_breakup: true, K_backForFather: true, K_voice: true },
  { K_ledger: true, K_camera: true, K_window: true, K_apology: true, K_okaeri: true, K_breakup: true, K_backForFather: true, K_voice: true, unlocked: true, K_lamp: true, K_gallery: true, K_waitMeaning: true, K_devotion: true, K_lastFrame: true },
];
const W0 = L.simulate({ A: null, B: null, C: null, D: null });
let worlds = 0, prevO = W0;
// sample: all A,B,C combos x a subset of D paths to keep it fast but complete for A-C
const Dsample = paths.D.filter((p, i) => p === null || i % 3 === 0 || (p && p[1] === 'cut'));
for (const a of paths.A) for (const b of paths.B) for (const c of paths.C) for (const d of Dsample) {
  const world = { A: a, B: b, C: c, D: d };
  const o = L.simulate(world);
  worlds++;
  for (const mem of memVariants) {
    if (!mem.unlocked && d) continue;
    const meta = {};
    // results, endings, descriptors
    const called = ['A', 'B', 'C'][worlds % 3];
    check(TS.result({ o, prev: W0, world, mem, memBefore: mem, meta, called, firstResult: worlds === 1, lastMemo: 'x', prevLastMemo: 'y', prevFlowers: 'white' }), 'result');
    check(TS.result({ o, prev: prevO, world, mem, memBefore: mem, meta, called, firstResult: false, lastMemo: 'x', prevLastMemo: 'x', prevFlowers: 'none' }), 'result2');
    const e = TS.ending({ o, world, mem, meta });
    check(e.beats, 'ending'); if (!e.title) problems.push('ending without title');
    if (e.finalChoice) for (const k in e.finalChoice.after) check(e.finalChoice.after[k], 'ending-after');
    for (const id of ['A', 'B', 'C', 'D']) { const n = TS.nowLine(id, o, mem); if (id !== 'D' || mem.unlocked) if (!n || !n.text) problems.push('nowLine ' + id); }
    TS.hubLine(o, mem);
    for (const lv of [1, 2, 3]) { const h = TS.hints({ o, mem, world, level: lv }); if (!Array.isArray(h)) problems.push('hints'); h.forEach(x => texts.add(x)); }
    L.memos(world, o).forEach(m => { if (/undefined/.test(m.text)) problems.push('memo text'); });
  }
  prevO = o;
}
// every call, every path, every context (context = world with that call cleared)
let callRuns = 0;
for (const X of ['A', 'B', 'C', 'D']) {
  const story = TS.calls[X], call = L.CALLS[X];
  const ctxPaths = { A: [null], B: paths.A, C: [], D: [] };
  // contexts for C: all A x B; for D: sample of A x B x C
  const ctxWorlds = [];
  if (X === 'A') ctxWorlds.push({ A: null, B: null, C: null, D: null });
  if (X === 'B') for (const a of paths.A) ctxWorlds.push({ A: a, B: null, C: null, D: null });
  if (X === 'C') for (const a of paths.A) for (const b of paths.B) ctxWorlds.push({ A: a, B: b, C: null, D: null });
  if (X === 'D') for (const a of paths.A) for (const b of paths.B) for (const c of paths.C) ctxWorlds.push({ A: a, B: b, C: c, D: null });
  for (const w of ctxWorlds) {
    const o = L.simulate(w);
    const memos = L.memos(w, o).filter(m => !m.last && m.t < call.time);
    for (const mem of memVariants) {
      if (X === 'D' && !mem.unlocked) continue;
      for (const p of paths[X]) {
        if (!p) continue;
        const c = { o, world: w, mem, meta: {}, first: true, firstCall: false, memos, path: [], firstVisitThisCall: true, visits: 0 };
        check(story.intro(c), X + ' intro');
        let node = call.root;
        for (let i = 0; i < p.length; i++) {
          const pick = p[i];
          if (pick === 'cut') { check(story.cut(), 'D cut'); break; }
          if (story.pre && story.pre[node]) { if (X === 'D' && node === 'D3') c.dFacts = L.factsD([...c.path, 'away']); check(story.pre[node](c, c.path), X + ' pre ' + node); }
          const opt = story.opt[pick]; const t = typeof opt === 'function' ? opt(c) : opt;
          if (!t || /undefined/.test(t)) problems.push(`${X} option text missing ${pick} @${node}`);
          texts.add(t);
          c.path.push(pick);
          if (X === 'D' && node === 'D3') { c.dFacts = L.factsD(c.path); check(story.decide(c, pick), 'D decide'); break; }
          if (story.resp[pick]) check(story.resp[pick](c, c.path), `${X} resp ${pick}`);
          if (X === 'D' && node === 'D2') { c.dFacts = L.factsD([...c.path, 'away']); check(story.monologue(c), 'D mono'); }
          const o2 = call.nodes[node].options.find(x => x.id === pick);
          if (o2.end) { if (story.outro) check(story.outro(c, c.path), X + ' outro'); break; }
          node = o2.next;
        }
        callRuns++;
      }
    }
  }
}
for (const X of ['A', 'B', 'C', 'D']) { check(TS.memories[X]({}), 'mem ' + X); check(TS.echo[X]({}), 'echo ' + X); }
check(TS.opening(), 'opening');
for (const X of ['A', 'B', 'C']) check(TS.answer(X), 'answer');
for (const X of ['A', 'B', 'C', 'D']) check(TS.dial(X, { visits: 0, mem: {} }), 'dial');
check(TS.reveal({ o: W0, mem: {}, meta: {} }), 'reveal');
let chars = 0; for (const t of texts) chars += t.length;
console.log('worlds checked:', worlds, ' call runs:', callRuns, ' beats:', beats, ' comparisons:', compares);
console.log('distinct text lines:', texts.size, ' characters (distinct):', chars);
console.log('problems:', problems.length); problems.slice(0, 20).forEach(p => console.log('  ', p));
process.exitCode = problems.length ? 1 : 0;
