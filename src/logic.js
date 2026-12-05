/* ============================================================
 * ただいま。 — causal model of the evening of 2016-12-05
 * Pure, deterministic. No hidden counters. Same facts → same result.
 * Shared by the game (browser) and by tools/explore.mjs (Node).
 * ============================================================ */
(function (root) {
  'use strict';

  /* ---------- Call trees ----------
   * Each call is a small dialogue tree. A "path" is the list of option ids
   * chosen in order. The world is { A: path|null, B: path|null, C: path|null, D: path|null }.
   * null = the call was never taken over; the 2016 self speaks for himself.
   * req: knowledge flag needed to say this line (from memory, never from world state).
   * w0: this is what was actually said that day (only meaningful in the W0 context).
   * excl: hide if already said in this call.
   */
  const CALLS = {
    A: {
      id: 'A', time: '17:30', name: 'ひでかず', role: '父', dir: 'in',
      root: 'A1',
      nodes: {
        A1: { options: [
          { id: 'store', w0: true, next: 'A2s' },
          { id: 'mom', next: 'A2m' },
          { id: 'warn', next: 'A2w' },
        ] },
        A2s: { options: [
          { id: 'push', w0: true, end: true },
          { id: 'sorry', next: 'A3s' },
        ] },
        A3s: { options: [
          { id: 'resolve', end: true },
          { id: 'pickup', req: 'K_window', end: true },
          { id: 'ledger', end: true },
        ] },
        A2m: { options: [
          { id: 'ledger', next: 'A3m' },
          { id: 'resolve', next: 'A3m' },
          { id: 'pickup', req: 'K_window', next: 'A3m' },
        ] },
        A3m: { options: [
          { id: 'ledger', excl: true, end: true },
          { id: 'resolve', excl: true, end: true },
          { id: 'pickup', req: 'K_window', excl: true, end: true },
          { id: 'enough', end: true },
        ] },
        A2w: { options: [
          { id: 'insist', end: true },
          { id: 'retract', end: true },
        ] },
      },
    },
    B: {
      id: 'B', time: '17:45', name: 'みなみ', role: '婚約者', dir: 'in',
      root: 'B1',
      nodes: {
        B1: { options: [
          { id: 'wait', w0: true, end: true },
          { id: 'now', next: 'B2' },
          { id: 'station', end: true },
          { id: 'warn', end: true },
        ] },
        B2: { options: [
          { id: 'ring', end: true },
          { id: 'why', next: 'B3' },
          { id: 'meet', end: true },
        ] },
        B3: { options: [
          { id: 'ask', end: true },
          { id: 'sorry', end: true },
          { id: 'letgo', end: true },
        ] },
      },
    },
    C: {
      id: 'C', time: '17:56', name: 'りょうた', role: '幼なじみ', dir: 'in',
      root: 'C1',
      nodes: {
        C1: { options: [
          { id: 'keep', w0: true, next: 'C2' },
          { id: 'release', next: 'C2' },
          { id: 'warn', end: true },
        ] },
        C2: { options: [
          { id: 'dismiss', w0: true, end: true },
          { id: 'support', end: true },
          { id: 'photo', req: 'K_okaeri', end: true },
          { id: 'sister', req: 'K_lamp', end: true },
        ] },
      },
    },
    D: {
      id: 'D', time: '18:01', name: 'あき', role: 'りょうたの姉', dir: 'out',
      root: 'D1',
      nodes: {
        D1: { options: [
          { id: 'humble', next: 'D2' },
          { id: 'neutral', next: 'D2' },
          { id: 'hostile', end: true },
        ] },
        D2: { options: [
          { id: 'camera', req: 'K_camera', next: 'D3' },
          { id: 'apology', req: 'K_apology', next: 'D3' },
          { id: 'gallery', req: 'K_gallery', next: 'D3' },
          { id: 'none', next: 'D3' },
        ] },
        D3: { options: [
          { id: 'cafe', end: true },
          { id: 'station', end: true },
          { id: 'wait', end: true },
          { id: 'away', end: true },
        ] },
      },
    },
  };
  const ORDER = ['A', 'B', 'C', 'D'];

  /* Options visible at a node, given what has already been said in this call
   * and what the present-day とおる knows. Availability never depends on world state,
   * so every world stays reachable from every other: no dead ends by design. */
  function optionsAt(callId, nodeId, pathSoFar, mem) {
    const node = CALLS[callId].nodes[nodeId];
    const out = [];
    for (const o of node.options) {
      if (o.excl && pathSoFar.includes(o.id)) continue;
      const locked = !!(o.req && !(mem && mem[o.req]));
      out.push({ ...o, locked });
    }
    return out;
  }

  /* ---------- Facts per call ---------- */
  function factsA(p) {
    const f = { ledger: false, resolve: false, go: false, warned: false, mom: false, touched: !!p };
    if (!p) return f;
    f.ledger = p.includes('ledger');
    f.resolve = p.includes('resolve');
    f.go = p.includes('pickup');
    f.warned = p[0] === 'warn';
    f.mom = p[0] === 'mom';
    return f;
  }

  function factsB(p) {
    // go: 'stay' | 'station' | 'home' ; cry: left in tears
    const f = { go: 'stay', heard: false, cry: false, warned: false, spoke: false, touched: !!p };
    if (!p) return f;
    const k = p.join('>');
    switch (k) {
      case 'wait': break;
      case 'station': f.go = 'station'; break;
      case 'warn': f.warned = true; break;
      case 'now>ring': f.go = 'home'; f.cry = true; f.spoke = true; break;
      case 'now>meet': f.go = 'station'; f.spoke = true; break;
      case 'now>why>ask': f.go = 'station'; f.heard = true; f.spoke = true; break;
      case 'now>why>sorry': f.go = 'stay'; f.heard = true; f.spoke = true; break;
      case 'now>why>letgo': f.go = 'home'; f.spoke = true; break;
      default: throw new Error('bad B path ' + k);
    }
    return f;
  }

  /* C depends on context when the 2016 self speaks for himself. */
  function factsC(p, ctx) {
    const f = { keep: false, aff: 'none', warned: false, touched: !!p, self: !p };
    if (!p) {
      // What the 24-year-old とおる, who remembers nothing of the other calls, would say.
      if (ctx.M === 'cafe') f.keep = true;               // 「帰さないでくれ」(W0)
      else if (ctx.M === 'station') f.keep = true;       // 「追いかけてやってくれ」
      else if (ctx.M === 'home' && ctx.Mcry) f.keep = true; // 「様子、見てきてくれ」
      else f.keep = false;                               // 静かに帰った →「明日、俺が話す」
      return f;
    }
    if (p[0] === 'warn') { f.warned = true; return f; }
    f.keep = p[0] === 'keep';
    const c2 = p[1];
    f.aff = c2 === 'dismiss' ? 'none' : c2;
    return f;
  }

  function factsD(p) {
    const f = { called: !!p, trust: 0, act: null, hostile: false, d2: null, opened: false };
    if (!p) return f;
    if (p[0] === 'hostile') { f.hostile = true; f.trust = -9; return f; }
    if (p[1] === 'cut') { f.cut = true; f.trust = 0; return f; }   // the 2016 self hung up
    f.trust = (p[0] === 'humble' ? 1 : 0);
    f.d2 = p[1];
    f.trust += ({ camera: 1, apology: 2, gallery: 0, none: 0 })[p[1]];
    f.opened = f.trust >= 1;          // she talks about the envelope and the waiting
    f.act = p[2];
    return f;
  }

  /* ---------- The evening ----------
   * Physical facts (fixed): ignition 18:03 next door, smoke in the kitchen 18:05,
   * front room 18:07, ceiling collapse by the door 18:10, train stopped until 18:36.
   * Human facts (variable): where each person is, what they carry, what they know.
   */
  function simulate(world) {
    const a = factsA(world.A);
    const b = factsB(world.B);
    const d = factsD(world.D);
    const o = { a, b, d, log: [] };

    // The 2016 self is shaken by prophecy. If any call carried a warning,
    // he grabs the phone back when it dials a stranger (D is cut after one line).
    const anyWarn = a.warned || b.warned || (world.C && world.C[0] === 'warn');

    // 17:45–17:48 Misaki
    let M = b.go === 'stay' ? 'cafe' : b.go; // 'cafe' | 'station' | 'home'
    const Mcry = b.cry;
    // Father
    let F = a.go ? 'station' : 'cafe';
    let FleftWith = null;
    if (a.go) FleftWith = (M === 'station') ? 'M' : null;

    // 17:50 Ren arrives at the café (back door). 17:56 call C.
    const ctxC = { M, Mcry, Fgone: a.go, FwithM: FleftWith === 'M' };
    const c = factsC(world.C, ctxC);
    o.c = c; o.ctxC = ctxC;
    let R;
    let MwithR = false;
    if (c.aff === 'photo') {
      R = 'station';
      if (M === 'cafe' && c.keep) { M = 'station'; MwithR = true; }
    } else if (c.aff === 'sister') {
      R = 'lamp';
    } else if (c.keep) {
      R = M === 'cafe' ? 'cafe' : (M === 'station' ? 'station' : 'mhome');
    } else {
      R = 'cafe';
    }
    const Rfree = !c.keep && (c.aff === 'support' || c.aff === 'photo' || c.aff === 'sister');
    const Rpre = R;   // where Ren is at 18:01, before anything Makoto does

    // 18:01 Makoto under the lamp. Call D (present とおる dials her).
    let K = 'lamp';
    let met = false, metWhere = null, Kentered = false;
    let prepared = d.called && !d.hostile && !anyWarn && d.trust >= 2;
    const Dcut = d.called && anyWarn && !d.hostile;
    let contradicted = false;
    const RvisibleAt1801 = (R === 'cafe');
    if (prepared) {
      switch (d.act) {
        case 'cafe':
          if (R === 'cafe') { K = 'cafe'; met = true; metWhere = 'inside'; }
          else if (R === 'lamp') { K = 'lamp'; met = true; metWhere = 'door'; }
          else { K = 'cafe'; Kentered = true; }
          break;
        case 'station':
          if (R === 'cafe' || R === 'lamp') { contradicted = true; prepared = false; }
          else { K = 'station'; if (R === 'station') { met = true; metWhere = 'station'; } }
          break;
        case 'wait':
          K = 'lamp';
          if (R === 'lamp') { met = true; metWhere = 'lamp'; }
          break;
        case 'away':
          K = 'away';
          break;
      }
    }
    // Ren came out for his sister but she was not ready: she leaves, he goes back in.
    let Kfled = false;
    if (R === 'lamp' && !met) {
      if (K === 'lamp') { K = 'away'; Kfled = true; }
      R = 'cafe';
    }

    // ---------- 18:03 fire ----------
    const inside = [];
    if (F === 'cafe') inside.push('F');
    if (M === 'cafe') inside.push('M');
    if (R === 'cafe') inside.push('R');
    if (K === 'cafe') inside.push('K');
    const guests = inside.filter(x => x !== 'F');

    let Fstays = false;
    let ledger;
    if (F === 'cafe') {
      if (a.ledger || guests.length === 0) ledger = 'saved';
      else Fstays = true;
    } else {
      ledger = a.ledger ? 'saved' : 'burned';
    }

    // Phone network. Ren always calls とおる when he arrives to meet him (「着いた」).
    const ren1804 = (R === 'station');

    // Front of the café after evacuation (≈18:06–18:07)
    let Kdead = false, Kcause = null, envelope = 'kept';
    const front = [];
    for (const g of guests) front.push(g);
    if (K === 'lamp') front.push('K');
    if (R === 'lamp') front.push('R');

    // Makoto alone in an empty café because とおる told her Ren was inside.
    if (K === 'cafe' && Kentered && inside.length === 1) {
      Kdead = true; Kcause = 'misled'; envelope = 'burned';
    }
    // Makoto under the lamp, nobody told her anything.
    let missed1805 = false;
    if (K === 'lamp' && !prepared) {
      const someoneComesOut = (F === 'cafe') || (M === 'cafe');
      if (R === 'station' && !someoneComesOut) {
        // She calls Ren: busy (talking to とおる). She calls とおる: busy (call waiting, ignored).
        missed1805 = true;
        Kdead = true; Kcause = 'search'; envelope = 'lamp';
      }
    }

    let Fdead = false, Finjured = false, Rdead = false, Rcause = null;
    const voice = front.includes('M');
    if (Fstays) {
      if (front.includes('R')) {
        Rdead = true;
        if (voice) { Finjured = true; Rcause = 'rescue'; ledger = 'charred'; }
        else { Fdead = true; Rcause = 'both'; ledger = 'lost'; }
      } else {
        Fdead = true; ledger = 'lost';
      }
    }
    // Waiting at the lamp, prepared, Ren comes out of the burning café: they meet.
    if (prepared && d.act === 'wait' && !met && inside.includes('R')) { met = true; metWhere = 'fire'; }

    const reconciled = prepared && met && !Kdead;
    const reconciledThenLost = reconciled && Rdead;

    // ---------- happiness (as とおる can judge it) ----------
    const happy = {
      A: !Fdead && !Finjured && a.resolve,
      B: b.heard && !Fdead && !Rdead,
      C: !Rdead && Rfree && (reconciled || (Kdead && envelope === 'lamp')),
      D: !Kdead && !Rdead && reconciled,
    };

    Object.assign(o, {
      anyWarn, Dcut, contradicted, prepared, Kfled,
      loc: { F, M, R, K }, Rpre, MwithR, FleftWith,
      inside, guests, Fstays, voice, ledger, ren1804, missed1805,
      Fdead, Finjured, Rdead, Rcause, Kdead, Kcause, envelope,
      met, metWhere, reconciled, reconciledThenLost, Rfree, RvisibleAt1801,
      happy,
      alive: { A: !Fdead, B: true, C: !Rdead, D: !Kdead },
    });
    return o;
  }

  const allABC = o => o.happy.A && o.happy.B && o.happy.C;
  const allABCD = o => allABC(o) && o.happy.D;

  /* ---------- Knowledge ----------
   * Knowledge lives in "memory": it survives every change of the world.
   */
  const MEMORY_FROM_SCENES = {
    A: ['K_rain', 'K_light', 'K_mom'],
    B: ['K_voice', 'K_un'],
    C: ['K_okaeri', 'K_cameraWithHer'],
    D: ['K_dMemories'],
  };

  function knowledgeFromCall(callId, path, ctx) {
    const g = [];
    if (!path) return g;
    if (callId === 'A' && path[0] === 'mom') g.push('K_camera');
    if (callId === 'B') { g.push('K_window'); if (path[0] === 'now') g.push('K_breakup'); if (path[1] === 'why') g.push('K_unheard'); }
    if (callId === 'C') { g.push('K_breakup'); if (path[0] !== 'warn') g.push('K_apology'); }
    if (callId === 'D' && path[0] !== 'hostile' && path[1] !== 'cut') {
      g.push('K_lateLie');
      const f = factsD(path);
      if (f.opened && !(ctx && ctx.anyWarn)) g.push('K_waitMeaning', 'K_envelope');
    }
    return g;
  }

  function knowledgeFromResult(o, mem) {
    const g = [];
    if (o.Rcause === 'both') g.push('K_backForFather');
    if (o.Rcause === 'rescue' && o.b.heard) g.push('K_backForFather');
    return g;
  }

  const REVEAL_KNOWLEDGE = ['K_lamp', 'K_number', 'K_gallery', 'K_frames', 'K_missed', 'K_lateLie'];

  function deduce(mem) {
    const g = [];
    if (mem.K_backForFather && mem.K_waitMeaning && mem.K_lamp) g.push('K_devotion');
    return g;
  }

  /* ---------- Equivalence classes (for exhaustive exploration) ---------- */
  function enumeratePaths(callId) {
    const call = CALLS[callId];
    const res = [];
    (function walk(nodeId, path) {
      const node = call.nodes[nodeId];
      for (const o of node.options) {
        if (o.excl && path.includes(o.id)) continue;
        const p = path.concat(o.id);
        if (o.end) res.push(p); else walk(o.next, p);
      }
    })(call.root, []);
    return res;
  }
  function pathReqs(callId, path) {
    const call = CALLS[callId];
    const reqs = [];
    let nodeId = call.root;
    for (const id of path) {
      const o = call.nodes[nodeId].options.find(x => x.id === id);
      if (!o) throw new Error('bad path ' + callId + ' ' + path);
      if (o.req) reqs.push(o.req);
      nodeId = o.next;
    }
    return reqs;
  }

  /* ---------- Present-day descriptors ---------- */
  function personState(id, o, mem) {
    const unlocked = !!(mem && mem.unlocked);
    switch (id) {
      case 'A':
        if (o.Fdead) return { key: o.Rcause === 'both' ? 'dead_with_R' : 'dead_alone', alive: false, phrase: '10年前に亡くなった', mark: 'gone' };
        if (o.Finjured) return { key: 'injured', alive: true, phrase: '両手に火傷の痕がある', mark: 'hurt' };
        if (o.a.resolve) return { key: 'open', alive: true, phrase: '店に立っている', mark: 'lit' };
        return { key: 'closed', alive: true, phrase: '店を閉めた', mark: 'dim' };
      case 'B': {
        if (o.happy.B) return { key: 'together', alive: true, phrase: '隣にいる', mark: 'lit' };
        if (o.b.heard) return { key: 'heard_grief', alive: true, phrase: 'ときどき会う', mark: 'dim' };
        if (o.b.go === 'home' && o.b.cry) return { key: 'hurt', alive: true, phrase: '連絡が取れない', mark: 'dim' };
        if (o.b.go === 'home') return { key: 'letgo', alive: true, phrase: 'あの日、静かに別れた', mark: 'dim' };
        if (o.b.go === 'station') return { key: 'parted', alive: true, phrase: '駅で別れた', mark: 'dim' };
        return { key: 'ring', alive: true, phrase: '指輪を返された', mark: 'dim' };
      }
      case 'C': {
        if (o.Rdead) return { key: o.Rcause === 'both' ? 'dead_both' : 'dead_rescue', alive: false, phrase: '10年前に亡くなった', mark: 'gone' };
        if (o.happy.C) return { key: o.reconciled ? 'happy_full' : 'happy_posthumous', alive: true, phrase: '写真を撮っている', mark: 'lit' };
        if (o.Rfree) return { key: 'free_estranged', alive: true, phrase: '写真館で働いている', mark: 'dim' };
        return { key: o.Kdead ? 'unfree_kdead' : (o.reconciled ? 'unfree_reconciled' : 'unfree'), alive: true, phrase: '写真をやめた', mark: 'dim' };
      }
      case 'D': {
        if (!unlocked) return null;
        if (o.Kdead) return { key: o.Kcause === 'misled' ? 'dead_misled' : 'dead_search', alive: false, phrase: '10年前に亡くなった', mark: 'gone' };
        if (o.happy.D) return { key: 'happy', alive: true, phrase: 'りょうたの額を作っている', mark: 'lit' };
        if (o.Rdead) return { key: o.reconciledThenLost ? 'rdead_gave' : 'rdead', alive: true, phrase: '額縁店で働いている', mark: 'dim' };
        return { key: 'estranged', alive: true, phrase: '弟とは疎遠だ', mark: 'dim' };
      }
    }
  }

  /* The phone of 2016, as it would look in this world. */
  function callLog(world, o, mem) {
    const rows = [];
    const unlocked = !!(mem && mem.unlocked);
    rows.push({ t: '17:30', kind: 'in', who: 'A', touched: !!world.A });
    if (o.a.warned) rows.push({ t: '17:38', kind: 'out', who: 'A', note: 'かけ直した' });
    rows.push({ t: '17:45', kind: 'in', who: 'B', touched: !!world.B });
    rows.push({ t: '17:56', kind: 'in', who: 'C', touched: !!world.C });
    if (unlocked && world.D) rows.push({ t: '18:01', kind: 'out', who: 'D', touched: true });
    if (o.ren1804) rows.push({ t: '18:04', kind: 'in', who: 'C', note: '通話 4分' });
    if (o.missed1805) rows.push({ t: '18:05', kind: 'missed', who: unlocked ? 'D' : null, note: unlocked ? '' : '090-••••-1203' });
    return rows;
  }

  /* The 2016 self's own notes, typed on the stopped train. */
  function memos(world, o) {
    const out = [];
    const taken = ORDER.filter(k => world[k]);
    const at = { A: '17:34', B: '17:49', C: '18:00', D: '18:03' };
    const nm = { A: '親父', B: 'みなみ', C: 'りょうた', D: 'りょうたの姉さん' };
    taken.forEach((k, i) => {
      let text;
      if (k === 'D' && o.Dcut) text = '知らない番号に、俺の指がかけていた。切った。……もうやめてくれ。';
      else if (i === 0) text = `${nm[k]}と話した。……何を話したのか、うまく思い出せない。`;
      else if (i === 1) text = `まただ。今度は${nm[k]}。俺の口が、勝手に喋っていた気がする。`;
      else if (i === 2) text = `3回目だ。${nm[k]}。誰かが俺の声を使っている。……お前は、誰だ。`;
      else text = `知らない番号に、俺がかけていた。りょうたの姉さんだった。……お前は、何を知っている。`;
      out.push({ t: at[k], text });
      if (k === 'A' && o.a.warned) out.push({ t: '17:38', text: '親父に「店にいるな」と言ったらしい。何のことだ。かけ直して、疲れてると謝った。' });
      if (k === 'B' && o.b.warned) out.push({ t: '17:52', text: 'みなみに「店を出ろ」と言ったらしい。寝ぼけてたと送った。' });
      if (k === 'C' && o.c.warned) out.push({ t: '18:00', text: 'りょうたに「火が出る」と言ったらしい。悪い冗談だと謝った。' });
    });
    // The last note of the night
    const dead = [];
    if (o.Fdead) dead.push('親父');
    if (o.Rdead) dead.push('りょうた');
    let last = null;
    if (o.missed1805) last = '18時5分、知らない番号から着信があった。りょうたと話していたから、出なかった。……りょうたの姉さんだったと、さっき聞いた。';
    else if (o.Kdead) last = 'りょうたの姉さんが、店の中で見つかった。……お前は、あの人に何を言った。';
    else if (dead.length) last = `${dead.join('と')}。……お前は、知っていたのか。`;
    else if (taken.length >= 2) last = (allABCD(o)
      ? '今日、何度も、俺じゃない誰かが俺の声で話した。知らない人みたいに優しいことを言った。りょうたの姉さんにまで。……誰だか知らない。でも、あれは本当は、俺が言わなきゃいけなかった言葉だ。この先は、俺が言うよ。'
      : 'みんな無事だった。……今日の俺は、俺じゃなかった。それでも、みんな無事だった。');
    if (last) out.push({ t: '23:58', text: last, last: true });
    return out;
  }

  /* Would the 2016 self wrest the phone back if とおる dialled Makoto now? */
  function dWouldBeCut(world) {
    const a = factsA(world.A), b = factsB(world.B);
    return a.warned || b.warned || !!(world.C && world.C[0] === 'warn');
  }

  const api = {
    CALLS, ORDER, optionsAt, dWouldBeCut, factsA, factsB, factsC, factsD, simulate,
    allABC, allABCD, MEMORY_FROM_SCENES, knowledgeFromCall, knowledgeFromResult,
    REVEAL_KNOWLEDGE, deduce, enumeratePaths, pathReqs, personState, callLog, memos,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TADAIMA_LOGIC = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
