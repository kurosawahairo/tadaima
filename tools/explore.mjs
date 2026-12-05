// Exhaustive exploration of the world-line graph.
// Usage: node tools/explore.mjs src/logic.js
import { createRequire } from 'module';
import path from 'path';
const require = createRequire(import.meta.url);
const L = require(path.resolve(process.argv[2] || 'src/logic.js'));

const CALLS = ['A', 'B', 'C', 'D'];
const LOCK_FLAGS = ['K_window', 'K_camera', 'K_apology'];

// ---------- equivalence classes per call ----------
const classes = {};
for (const X of CALLS) {
  const map = new Map();
  for (const p of L.enumeratePaths(X)) {
    const reqs = L.pathReqs(X, p).sort();
    const gained = L.knowledgeFromCall(X, p, { anyWarn: false }).filter(k => LOCK_FLAGS.includes(k)).sort();
    let fk;
    if (X === 'A') { const f = L.factsA(p); fk = [f.ledger, f.resolve, f.go, f.warned].join(','); }
    if (X === 'B') { const f = L.factsB(p); fk = [f.go, f.heard, f.cry, f.warned].join(','); }
    if (X === 'C') { const f = L.factsC(p, { M: 'cafe' }); fk = [f.keep, f.aff, f.warned].join(','); }
    if (X === 'D') { const f = L.factsD(p); fk = [f.hostile, f.trust >= 2, f.opened, f.act].join(','); }
    const key = fk + '|' + reqs.join('+') + '|' + gained.join('+');
    if (!map.has(key)) map.set(key, { key, rep: p, all: [p], reqs, gained });
    else map.get(key).all.push(p);
  }
  classes[X] = [...map.values()];
}
// calls to Makoto that the 2016 self cuts short (after any prophecy in A/B/C)
classes.D.push({ key: 'cut-humble', rep: ['humble', 'cut'], all: [['humble', 'cut']], reqs: [], gained: [], cut: true });
classes.D.push({ key: 'cut-neutral', rep: ['neutral', 'cut'], all: [['neutral', 'cut']], reqs: [], gained: [], cut: true });
for (const X of CALLS) console.log(`call ${X}: ${L.enumeratePaths(X).length} paths → ${classes[X].length} classes`);

// ---------- state encoding ----------
const enc = s => [s.w.A ?? '-', s.w.B ?? '-', s.w.C ?? '-', s.w.D ?? '-', LOCK_FLAGS.map(f => s.m[f] ? 1 : 0).join(''), s.u ? 1 : 0].join('#');
const worldOf = s => {
  const w = {};
  for (const X of CALLS) w[X] = s.w[X] == null ? null : classes[X][s.w[X]].rep;
  return w;
};
const simCache = new Map();
function sim(s) {
  const k = [s.w.A, s.w.B, s.w.C, s.w.D].join(',');
  if (!simCache.has(k)) simCache.set(k, L.simulate(worldOf(s)));
  return simCache.get(k);
}

function avail(cls, s, X) {
  if (X === 'D') {
    const cutWorld = L.dWouldBeCut(worldOf(s));
    const isHostile = cls.rep[0] === 'hostile';
    if (cutWorld && !cls.cut && !isHostile) return false;
    if (!cutWorld && cls.cut) return false;
  }
  return cls.reqs.every(r => {
    if (r === 'K_okaeri') return true;            // learned in C's own memory scene
    if (r === 'K_lamp' || r === 'K_gallery') return s.u;
    return !!s.m[r];
  });
}

function step(s, X, ci) {
  const cls = classes[X][ci];
  const w = { ...s.w, [X]: ci };
  const m = { ...s.m };
  for (const g of cls.gained) m[g] = true;
  const ns = { w, m, u: s.u };
  const o = sim(ns);
  let firstGoal = false;
  if (!s.u && L.allABC(o)) { ns.u = true; firstGoal = true; }
  return { ns, o, firstGoal };
}

const s0 = { w: { A: null, B: null, C: null, D: null }, m: {}, u: false };
const W0 = L.simulate({ A: null, B: null, C: null, D: null });
const assert = (c, msg) => { if (!c) { console.error('ASSERT FAIL:', msg); process.exitCode = 1; } };
assert(W0.Finjured && W0.Rdead && !W0.Kdead && !W0.b.heard, 'W0 must be: father injured, Ren dead, Makoto alive');
assert(W0.Rcause === 'rescue' && W0.voice, 'W0: Ren went back for the father, Misaki was the voice');

// ---------- BFS ----------
const seen = new Map();   // key -> state
const edges = new Map();  // key -> [childKey]
const firstGoalHits = [];
const violations = [];
const breakCases = [];
const q = [s0];
seen.set(enc(s0), s0);
while (q.length) {
  const s = q.shift();
  const k = enc(s);
  const kids = [];
  for (const X of (s.u ? CALLS : ['A', 'B', 'C'])) {
    classes[X].forEach((cls, ci) => {
      if (!avail(cls, s, X)) return;
      const { ns, o, firstGoal } = step(s, X, ci);
      if (firstGoal) {
        firstGoalHits.push({ from: k, X, rep: cls.rep, K: o.Kcause });
        if (!(o.Kdead && o.Kcause === 'search')) violations.push('first goal with Makoto not dead: ' + JSON.stringify(worldOf(ns)));
      }
      if (s.u) {
        const before = sim(s);
        if (L.allABC(before) && !before.alive.D === true && (X === 'D' || X === 'C') && o.alive.D && !L.allABC(o))
          breakCases.push({ X, rep: cls.rep.join('>'), A: o.happy.A, B: o.happy.B, C: o.happy.C });
      }
      const nk = enc(ns);
      kids.push(nk);
      if (!seen.has(nk)) { seen.set(nk, ns); q.push(ns); }
    });
  }
  edges.set(k, kids);
}
console.log('reachable states:', seen.size, ' distinct worlds simulated:', simCache.size);

// reverse reachability to a goal predicate
function canReach(pred) {
  const rev = new Map();
  for (const [k, kids] of edges) for (const c of kids) { if (!rev.has(c)) rev.set(c, []); rev.get(c).push(k); }
  const good = new Set();
  const qq = [];
  for (const [k, s] of seen) if (pred(s)) { good.add(k); qq.push(k); }
  while (qq.length) { const k = qq.shift(); for (const p of rev.get(k) || []) if (!good.has(p)) { good.add(p); qq.push(p); } }
  return good;
}
const goal4 = canReach(s => s.u && L.allABCD(sim(s)));
const goal3 = canReach(s => s.u);
let dead4 = 0, dead3 = 0;
for (const [k, s] of seen) {
  if (!goal4.has(k)) dead4++;
  if (!s.u && !goal3.has(k)) dead3++;
}
console.log('states that cannot reach the final goal:', dead4);
console.log('pre-unlock states that cannot reach the first goal:', dead3);
assert(dead4 === 0, 'deadlock to final goal');
assert(dead3 === 0, 'deadlock to first goal');
console.log('first-goal transitions found:', firstGoalHits.length, ' violations:', violations.length);
violations.slice(0, 5).forEach(v => console.log('  ', v));
assert(violations.length === 0, 'first goal must reveal a dead Makoto');

// minimal number of calls to goals per first person
function bfsDepth(startCall, pred) {
  const res = {};
  for (let ci = 0; ci < classes[startCall].length; ci++) {
    if (!avail(classes[startCall][ci], s0, startCall)) continue;
  }
  const dist = new Map();
  const qq = [];
  classes[startCall].forEach((cls, ci) => {
    if (!avail(cls, s0, startCall)) return;
    const { ns } = step(s0, startCall, ci);
    const k = enc(ns);
    if (!dist.has(k)) { dist.set(k, 1); qq.push(k); }
  });
  while (qq.length) {
    const k = qq.shift();
    const s = seen.get(k);
    if (pred(s)) return dist.get(k);
    for (const c of edges.get(k)) if (!dist.has(c)) { dist.set(c, dist.get(k) + 1); qq.push(c); }
  }
  return Infinity;
}
for (const X of ['A', 'B', 'C']) {
  console.log(`start ${X}: min calls to first goal =`, bfsDepth(X, s => s.u), ', to final goal =', bfsDepth(X, s => s.u && L.allABCD(sim(s))));
}

// ---------- full product sanity (every combination of classes, incl. untouched) ----------
let combos = 0, bad = 0;
const outcomes = new Map();
const rng = X => [null, ...classes[X].map((_, i) => i)];
for (const a of rng('A')) for (const b of rng('B')) for (const c of rng('C')) for (const d of rng('D')) {
  const w = worldOf({ w: { A: a, B: b, C: c, D: d } });
  let o;
  try { o = L.simulate(w); } catch (e) { bad++; console.error('EXC', e.message, JSON.stringify(w)); continue; }
  combos++;
  const errs = [];
  if (o.happy.A && !o.alive.A) errs.push('A happy but dead');
  if (o.happy.C && !o.alive.C) errs.push('C happy but dead');
  if (o.happy.D && !o.alive.D) errs.push('D happy but dead');
  if (o.Finjured && !(o.Rdead && o.Rcause === 'rescue')) errs.push('father injured without rescuer');
  if (o.reconciled && o.Kdead) errs.push('reconciled but dead');
  if (o.missed1805 && !o.ren1804) errs.push('missed call without Ren on the line');
  if (o.Kdead && o.Kcause === 'search' && !(o.loc.R === 'station')) errs.push('search death without Ren at the station');
  if (o.ledger === 'saved' && o.Fdead) errs.push('ledger saved but father dead');
  if (o.Rdead && o.loc.R !== 'cafe' && o.loc.R !== 'lamp') errs.push('Ren dead while away');
  if (o.met && o.metWhere === 'station' && o.loc.R !== 'station') errs.push('met at station but Ren not there');
  for (const p of ['A', 'B', 'C']) if (L.personState(p, o, { unlocked: true }) == null) errs.push('no state ' + p);
  if (errs.length) { bad++; if (bad < 6) console.error('INCONSISTENT', errs, JSON.stringify(w)); }
  const sig = ['A', 'B', 'C', 'D'].map(p => (o.alive[p] ? (o.happy[p] ? 'H' : 'a') : 'x')).join('');
  outcomes.set(sig, (outcomes.get(sig) || 0) + 1);
}
console.log('combinations checked:', combos, ' inconsistent:', bad);
console.log('outcome signatures (A B C D; H=happy a=alive x=dead):');
[...outcomes.entries()].sort((x, y) => y[1] - x[1]).forEach(([k, v]) => console.log('  ', k, v));
assert(bad === 0, 'inconsistent outcomes');

// ---------- acceptance: start with B ----------
console.log('\n--- acceptance: B first ---');
const afterB = classes.B.map((cls, ci) => ({ cls, ...step(s0, 'B', ci) }));
for (const r of afterB) console.log('  B', r.cls.rep.join('>').padEnd(14), 'A', r.o.alive.A ? (r.o.Finjured ? 'injured' : 'alive') : 'DEAD', '| C', r.o.alive.C ? 'alive' : 'DEAD');
const pivot = afterB.find(r => r.o.alive.A && !r.o.alive.C && r.cls.rep.join('>') === 'now>why>sorry');
assert(!!pivot, 'B start must allow A alive / C dead');
if (pivot) {
  const again = classes.B.map((cls, ci) => ({ cls, ...step(pivot.ns, 'B', ci) })).filter(r => avail(r.cls, pivot.ns, 'B'));
  const both = again.filter(r => r.o.alive.A && r.o.alive.C);
  const none = again.filter(r => !r.o.alive.A && !r.o.alive.C);
  console.log('  re-choose B → both alive via:', both.map(r => r.cls.rep.join('>')).join(', '));
  console.log('  re-choose B → both dead  via:', none.map(r => r.cls.rep.join('>')).join(', '));
  assert(both.length && none.length, 'B re-choice must yield both-alive and both-dead');
  const viaA = classes.A.map((cls, ci) => ({ cls, ...step(pivot.ns, 'A', ci) })).filter(r => avail(r.cls, pivot.ns, 'A'));
  const changed = viaA.filter(r => r.o.alive.C !== pivot.o.alive.C || r.o.Finjured !== pivot.o.Finjured);
  console.log('  then A changes the outcome via:', changed.map(r => r.cls.rep.join('>')).join(', '));
  assert(changed.length > 0, 'A after B must change outcomes');
}

console.log('\n--- saving Makoto breaks the three (from a first-goal world) ---');
const seenBreak = new Set();
for (const b of breakCases) { const k = b.X + ':' + b.rep; if (seenBreak.has(k)) continue; seenBreak.add(k); console.log('  ', b.X, b.rep, 'A', b.A, 'B', b.B, 'C', b.C); if (seenBreak.size > 12) break; }
assert(breakCases.length > 0, 'there must be cases where saving D breaks ABC');

console.log('\n--- distinct final-goal worlds (by facts) ---');
const finals = new Set();
for (const [k, s] of seen) {
  const o = sim(s);
  if (s.u && L.allABCD(o)) {
    const w = worldOf(s);
    finals.add(['A:' + (w.A || []).join('>'), 'B:' + (w.B || []).join('>'), 'C:' + (w.C || []).join('>'), 'D:' + (w.D || []).join('>'), 'loc ' + JSON.stringify(o.loc)].join('  '));
  }
}
[...finals].slice(0, 40).forEach(f => console.log('  ', f));
console.log('  total:', finals.size);

console.log('\n--- distinct first-goal worlds ---');
const f1 = new Set(firstGoalHits.map(h => JSON.stringify(h.X + ':' + h.rep.join('>'))));
console.log('  entering calls:', [...f1].join(' '));
console.log(process.exitCode ? '\nRESULT: FAIL' : '\nRESULT: ALL CHECKS PASSED');
