/* ============================================================
 * ただいま。 — engine: scenes, choices, the lamp, the notebook, saving
 * ============================================================ */
(function (root) {
  'use strict';
  const L = root.TADAIMA_LOGIC, TS = root.TADAIMA_STORY, PL = root.TADAIMA_PLATES, AU = root.TADAIMA_AUDIO;
  const doc = root.document;
  const $ = s => doc.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const NAMES = { A: 'ひでかず', B: 'みなみ', C: 'りょうた', D: 'あき' };
  /* Speakers are labelled by their role first (父, 婚約者…), the name second */
  const ROLE = { ひでかず: '父', みなみ: '婚約者', りょうた: '幼なじみ', あき: 'りょうたの姉', ようこ: '母', とおる: '俺' };
  const roleOf = name => ROLE[String(name).replace(/（.*$/, '')] || '';
  const whoText = name => (roleOf(name) ? roleOf(name) + '・' + name : name);
  const whoHtml = name => (roleOf(name) ? `<span class="role">${esc(roleOf(name))}</span><span class="nm">${esc(name)}</span>` : `<span class="role">${esc(name)}</span>`);

  /* ---------- storage (fails quietly in previews) ---------- */
  const SAVE_KEY = 'tadaima.save.v1', SET_KEY = 'tadaima.settings.v1', READ_KEY = 'tadaima.read.v1';
  const store = {
    get(k) { try { return JSON.parse(root.localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { root.localStorage.removeItem(k); } catch (e) {} },
  };

  function newGame() {
    return {
      v: 1, world: { A: null, B: null, C: null, D: null }, mem: { K_ledger: true },
      meta: { calls: 0, visits: { A: 0, B: 0, C: 0, D: 0 }, worlds: [], stuck: 0, milestones: {}, hintLevel: 0, hintNew: false,
        rules: {}, lastMemo: null, endings: [], seenNotes: {}, prevStates: null },
    };
  }
  let G = newGame();
  const SET = Object.assign({ fs: 'm', motion: 'full', vol: { master: .8, amb: .7, sfx: .8, music: .65 }, mute: false }, store.get(SET_KEY) || {});
  const READ = new Set(store.get(READ_KEY) || []);
  const UI = { mode: 'start', skip: false, ctrlSkip: false, log: [], waiting: null, curRead: false, overlay: null, busy: false, choosing: null, plateKey: '', place: '', grade: 'none' };
  const QA = /[?&]qa\b/.test(root.location ? root.location.search : '');
  const NO_OPENING = QA && /[?&]noopening\b/.test(root.location ? root.location.search : '');

  function save() {
    store.set(SAVE_KEY, { v: 1, world: G.world, mem: G.mem, meta: G.meta });
    store.set(READ_KEY, [...READ].slice(-8000));
  }
  function saveSettings() { store.set(SET_KEY, SET); }
  function hasSave() { const s = store.get(SAVE_KEY); return !!(s && s.v === 1 && s.meta && s.meta.calls > 0); }

  /* ---------- DOM ---------- */
  let stage, plates, rainC, fxL, view, textbox, speaker, lineEl, adv, readMark, choicesEl, card, memoEl, phoneEl, overlay, live, topbar, callui, tbPlace, skipBtn, grainEl, superEl, compareEl, yearsEl;
  function bindDom() {
    stage = $('#stage'); plates = $('#plates'); rainC = $('#rain'); fxL = $('#fx'); view = $('#view');
    textbox = $('#textbox'); speaker = $('#speaker'); lineEl = $('#line'); adv = $('#adv'); readMark = $('#readmark');
    choicesEl = $('#choices'); card = $('#card'); memoEl = $('#memo'); phoneEl = $('#phonecard'); overlay = $('#overlay'); live = $('#live');
    topbar = $('#topbar'); callui = $('#callui'); tbPlace = $('#tb-place'); skipBtn = $('#btn-skip');
    grainEl = $('#grain'); superEl = $('#super'); compareEl = $('#compare'); yearsEl = $('#years');
  }
  /* film grain: one small noise tile, generated once */
  function makeGrain() {
    try {
      const n = 192, cv = doc.createElement('canvas'); cv.width = cv.height = n;
      const cx = cv.getContext('2d'), img = cx.createImageData(n, n);
      for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (Math.random() - .5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
      cx.putImageData(img, 0, 0);
      grainEl.style.backgroundImage = `url(${cv.toDataURL()})`;
    } catch (e) {}
  }
  function applySettings() {
    doc.body.classList.toggle('fs-s', SET.fs === 's');
    doc.body.classList.toggle('fs-l', SET.fs === 'l');
    const reduce = SET.motion === 'low' || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    doc.body.classList.toggle('reduce', SET.motion === 'low');
    Rain.reduce = reduce;
    AU.setVol(SET.vol); AU.setMuted(SET.mute);
  }
  const reduced = () => Rain.reduce;

  /* ---------- rain ---------- */
  const Rain = {
    cfg: { d: 0 }, drops: [], raf: 0, reduce: false, ctx: null, w: 0, h: 0,
    set(cfg) { this.cfg = cfg || { d: 0 }; this.reset(); },
    reset() {
      if (!rainC) return;
      const dpr = Math.min(2, root.devicePixelRatio || 1);
      this.w = rainC.clientWidth; this.h = rainC.clientHeight;
      rainC.width = Math.max(1, this.w * dpr); rainC.height = Math.max(1, this.h * dpr);
      this.ctx = rainC.getContext('2d'); this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((this.cfg.d || 0) * Math.min(260, this.w * this.h / 5200));
      this.drops = Array.from({ length: n }, () => this.mk(true));
      cancelAnimationFrame(this.raf);
      if (!n) { this.ctx.clearRect(0, 0, this.w, this.h); return; }
      if (this.reduce) { this.draw(); return; }
      const loop = () => { this.move(); this.draw(); this.raf = requestAnimationFrame(loop); };
      this.raf = requestAnimationFrame(loop);
    },
    mk(any) {
      const g = !!this.cfg.glass;
      return { x: Math.random() * this.w, y: any ? Math.random() * this.h : -40, l: g ? 6 + Math.random() * 10 : 14 + Math.random() * 26, v: g ? 1.2 + Math.random() * 2 : 9 + Math.random() * 9, a: (.35 + Math.random() * .65) };
    },
    move() { for (const d of this.drops) { d.y += d.v; d.x -= d.v * .12; if (d.y > this.h + 40) Object.assign(d, this.mk(false)); } },
    draw() {
      const c = this.ctx; if (!c) return;
      c.clearRect(0, 0, this.w, this.h);
      c.strokeStyle = '#a9bdd3'; c.lineWidth = 1;
      for (const d of this.drops) { c.globalAlpha = d.a * (this.cfg.a || .3); c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - d.l * .12, d.y + d.l); c.stroke(); }
      c.globalAlpha = 1;
    },
  };

  /* ---------- plates / fx ---------- */
  const GRADES = ['g-past', 'g-present', 'g-memory', 'g-before'];
  function lastPlate() { const ps = plates.querySelectorAll('.plate'); return ps[ps.length - 1] || null; }
  function gradeClass(div) { if (!div) return; div.classList.remove(...GRADES); if (UI.grade && UI.grade !== 'none') div.classList.add('g-' + UI.grade); }
  function setGrade(g) { UI.grade = g || 'none'; stage.classList.remove(...GRADES); if (UI.grade !== 'none') stage.classList.add('g-' + UI.grade); }
  function grade(g) { setGrade(g); gradeClass(lastPlate()); }
  function cine(on) { stage.classList.toggle('cine', !!on); }

  function setPlate(name, opts, how = {}) {
    const key = name + JSON.stringify(opts || {});
    if (UI.plateKey === key) { gradeClass(lastPlate()); fxOff(); return; }
    UI.plateKey = key;
    const div = doc.createElement('div');
    div.className = 'plate';
    gradeClass(div);
    div.dataset.focus = PL.focus(name);
    div.innerHTML = PL.make(name, opts);
    const wipe = how.wipe && !reduced() && !!div.animate;
    plates.appendChild(div);
    frame(div);
    const olds = [...plates.children].filter(x => x !== div);
    if (wipe) {
      div.classList.add('wipe');
      const ease = 'cubic-bezier(.65,0,.25,1)';
      div.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], { duration: 1500, easing: ease, fill: 'forwards' });
      const line = doc.createElement('div'); line.className = 'wipe-line'; plates.appendChild(line);
      line.animate([{ left: '0%' }, { left: '100%' }], { duration: 1500, easing: ease, fill: 'forwards' });
      setTimeout(() => { line.remove(); olds.forEach(x => x.remove()); }, 1650);
    } else {
      requestAnimationFrame(() => requestAnimationFrame(() => div.classList.add('on')));
      setTimeout(() => olds.forEach(x => x.remove()), reduced() ? 0 : 1100);
    }
    if (how.drift != null ? how.drift : UI.mode === 'scene') cam(div, 'drift');
    Rain.set(PL.rain[name] || { d: 0 });
    fxOff();
  }

  /* camera: slow moves on the current shot (none when motion is reduced) */
  const CAM = {
    drift: [[1, 0, 0], [1.05, 0, 0], 30000], push: [[1.02, 0, 0], [1.15, 0, 0], 11000], pull: [[1.16, 0, 0], [1.02, 0, 0], 10000],
    left: [[1.09, 2.6, 0], [1.09, -2.6, 0], 14000], right: [[1.09, -2.6, 0], [1.09, 2.6, 0], 14000], rise: [[1.08, 0, 2.4], [1.08, 0, -2], 12000],
  };
  const tf = ([z, x, y]) => `translate(${x}%, ${y}%) scale(${z})`;
  function cam(div, move, dur, origin) {
    if (!div || !div.animate) return;
    const f0 = () => { const f = getComputedStyle(div).filter; return f && f !== 'none' ? f + ' ' : ''; };
    if (move === 'blur') { const f = f0(); div._blur = div.animate([{ filter: f + 'blur(0px) brightness(1)' }, { filter: f + 'blur(9px) brightness(.62)' }], { duration: reduced() ? 1 : 1800, fill: 'forwards', easing: 'ease-in-out' }); return; }
    if (move === 'unblur') { if (div._blur) { div._blur.reverse(); } return; }
    if (reduced()) return;
    if (move === 'shake') { div.animate([{ translate: '0 0' }, { translate: '-7px 3px' }, { translate: '6px -4px' }, { translate: '-4px -2px' }, { translate: '5px 3px' }, { translate: '0 0' }], { duration: 650, iterations: 2 }); return; }
    if (move === 'still') { if (div._cam) div._cam.pause(); return; }
    const c = CAM[move] || CAM.drift;
    if (origin) div.style.transformOrigin = origin;
    const cur = getComputedStyle(div).transform;
    const from = (div._cam && cur && cur !== 'none') ? cur : tf(c[0]);
    if (div._cam) div._cam.cancel();
    div._cam = div.animate([{ transform: from }, { transform: tf(c[1]) }], { duration: dur || c[2], easing: 'cubic-bezier(.3,.05,.25,1)', fill: 'forwards' });
  }

  /* supertitles: time and place, laid over the shot */
  let superT = 0;
  function showSuper(a, b, ms) {
    clearTimeout(superT);
    if (!a && !b) { superEl.classList.remove('on'); return; }
    superEl.innerHTML = `<span class="s1">${esc(a || '')}</span>${b ? `<span class="s2">${esc(b)}</span>` : ''}`;
    superEl.classList.remove('on'); void superEl.offsetWidth; superEl.classList.add('on');
    UI.place = [a, b].filter(Boolean).join('　'); tbPlace.textContent = '';
    live.textContent = UI.place;
    superT = setTimeout(() => { superEl.classList.remove('on'); tbPlace.textContent = UI.place; }, skipping() ? 1400 : (ms || 6500));
  }

  /* the decade passing */
  const kanYear = y => y + '年';
  async function years(from, to, opt = {}) {
    if (opt.plate) setPlate(opt.plate, opt.opts);
    const sk = skipping();
    yearsEl.innerHTML = `<div><span class="y">${kanYear(from)}</span>${opt.sub ? `<span class="ys">${esc(opt.sub)}</span>` : ''}</div>`;
    yearsEl.classList.add('on');
    const span = yearsEl.querySelector('.y');
    const step = sk ? 30 : opt.fast ? 90 : (opt.step || 380);
    await sleep(sk ? 60 : opt.fast ? 300 : 1000);
    for (let y = from + 1; y <= to; y++) { span.textContent = kanYear(y); AU.sfx('tick'); await sleep(step); }
    live.textContent = kanYear(to) + (opt.sub ? '　' + opt.sub : '');
    await sleep(sk ? 60 : opt.fast ? 480 : (opt.hold || 1200));
    yearsEl.classList.remove('on');
    await sleep(sk ? 0 : 450);
  }

  /* the same place, before and after: one shot, then a wipe to the other */
  async function compare(sp) {
    textbox.hidden = true; choicesEl.hidden = true; card.hidden = true;
    const id = hash('cmp|' + sp.label + '|' + sp.before.text + '|' + sp.after.text);
    const read = READ.has(id); UI.curRead = read;
    const quick = () => skipping() && read;
    const g0 = UI.grade === 'before' ? 'present' : UI.grade;
    setGrade('before');
    setPlate(sp.before.plate, sp.before.opts, { drift: false });
    const restart = () => { compareEl.style.animation = 'none'; void compareEl.offsetWidth; compareEl.style.animation = ''; };
    compareEl.className = 'compare'; restart();
    const lab = roleOf(sp.label) ? `${esc(roleOf(sp.label))}<small>${esc(sp.label)}</small>` : esc(sp.label);
    compareEl.innerHTML = `<div class="cmp-k">前の世界</div><div class="cmp-n">${lab}</div><div class="cmp-t">${esc(sp.before.text)}<i class="cmp-adv" aria-hidden="true"></i></div>`;
    compareEl.hidden = false;
    live.textContent = `前の世界。${whoText(sp.label)}。${sp.before.text}`;
    UI.log.push({ who: '前の世界　' + whoText(sp.label), text: sp.before.text, kind: 'n' });
    if (quick()) await sleep(160); else await waitAdvance(350);
    AU.sfx('wipe');
    setGrade(g0 || 'present');
    setPlate(sp.after.plate, sp.after.opts, { wipe: true });
    compareEl.className = 'compare after'; restart();
    compareEl.innerHTML = `<div class="cmp-k now">いま</div><div class="cmp-n">${lab}</div><div class="cmp-was">${esc(sp.before.text)}</div><div class="cmp-t">${esc(sp.after.text)}<i class="cmp-adv" aria-hidden="true"></i></div>`;
    live.textContent = `いま。${whoText(sp.label)}。${sp.after.text}`;
    UI.log.push({ who: 'いま　' + whoText(sp.label), text: sp.after.text, kind: 'n' });
    if (quick()) await sleep(160); else await waitAdvance(reduced() ? 300 : 1500);
    READ.add(id);
    compareEl.hidden = true;
  }
  /* Narrow screens: shift the crop so the subject stays in view (instead of a blind center crop). */
  function frame(div) {
    const svg = div.querySelector('svg'); if (!svg) return;
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    const visW = 900 * w / h;
    const fxp = +div.dataset.focus || 800;
    if (!div.style.transformOrigin || div.dataset.autoOrigin) { div.style.transformOrigin = visW >= 1600 ? `${(fxp / 16).toFixed(1)}% 45%` : '50% 45%'; div.dataset.autoOrigin = '1'; }
    if (visW >= 1600) { svg.setAttribute('viewBox', '0 0 1600 900'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); return; }
    const x = Math.max(0, Math.min(1600 - visW, fxp - visW / 2));
    svg.setAttribute('viewBox', `${x.toFixed(1)} 0 ${visW.toFixed(1)} 900`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  }
  function fxOff() { if (fxL.classList.contains('on') && !fxL.classList.contains('white')) fxL.className = 'fx'; }
  async function fx(name) {
    const r = reduced();
    switch (name) {
      case 'black': fxL.className = 'fx on'; await sleep(r ? 0 : 500); break;
      case 'cut': fxL.className = 'fx on'; await sleep(r ? 0 : 420); break;
      case 'white': fxL.className = 'fx white on'; await sleep(r ? 0 : 260); fxL.className = 'fx white'; await sleep(r ? 0 : 520); fxL.className = 'fx'; break;
      case 'whiteslow': fxL.style.transitionDuration = r ? '0s' : '2.4s'; fxL.className = 'fx white on'; await sleep(r ? 0 : 2600); fxL.className = 'fx white'; await sleep(r ? 0 : 1600); fxL.style.transitionDuration = ''; fxL.className = 'fx'; break;
      case 'hush': AU.hush(true); break;
      case 'unhush': AU.hush(false); break;
      case 'silence': AU.silence(); await sleep(r ? 0 : 700); break;
      case 'shift': {
        // the past lets go: the shot burns out to white, then cuts to black
        AU.sfx('shift');
        const p = lastPlate();
        if (p && p.animate && !r) { const f = getComputedStyle(p).filter; const f0 = f && f !== 'none' ? f + ' ' : ''; p.animate([{ filter: f0 + 'blur(0px) brightness(1)' }, { filter: f0 + 'blur(16px) brightness(2)' }], { duration: 1000, easing: 'ease-in', fill: 'forwards' }); }
        fxL.style.transitionDuration = r ? '0s' : '.95s'; fxL.className = 'fx white on'; await sleep(r ? 0 : skipping() ? 300 : 1000);
        fxL.style.transitionDuration = '0s'; fxL.className = 'fx on'; await sleep(r ? 0 : skipping() ? 100 : 380);
        fxL.style.transitionDuration = '';
        break;
      }
    }
  }

  /* ---------- reading ---------- */
  function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); }
  const skipping = () => UI.skip || UI.ctrlSkip;
  function waitAdvance(minMs = 0) {
    return new Promise(res => {
      const t0 = Date.now();
      UI.waiting = () => { if (Date.now() - t0 < minMs) return; UI.waiting = null; res(); };
    });
  }
  function advance() { if (UI.waiting && !UI.overlay) { AU.sfx('page'); UI.waiting(); } }
  function maybeAutoSkip() { if (skipping() && UI.curRead && UI.waiting) UI.waiting(); }

  function hideAll() { textbox.hidden = true; choicesEl.hidden = true; card.hidden = true; memoEl.hidden = true; phoneEl.hidden = true; }

  async function showLine(b) {
    const kind = b[0], who = kind === 's' ? b[1] : '', text = kind === 's' ? b[2] : b[1];
    const opt = (kind === 's' ? b[3] : b[2]) || {};
    const me = who === 'とおる';
    textbox.classList.toggle('diff', !!opt.diff);
    choicesEl.hidden = true; card.hidden = true; phoneEl.hidden = true;
    textbox.hidden = false; fxOff();
    speaker.innerHTML = who ? whoHtml(who) : '';
    speaker.className = 'speaker' + (me ? ' me' : '');
    lineEl.className = 'line ' + (kind === 's' ? 'speech' : kind === 't' ? 'thought' : 'narr') + (reduced() ? '' : ' enter');
    lineEl.textContent = kind === 's' ? `「${text}」` : text;
    void lineEl.offsetWidth;
    const id = hash(kind + '|' + who + '|' + text);
    const read = READ.has(id);
    UI.curRead = read;
    readMark.classList.toggle('on', read && skipping());
    UI.log.push({ who, text, kind, diff: !!opt.diff }); if (UI.log.length > 400) UI.log.shift();
    live.textContent = (opt.diff ? 'あの日と違う。' : '') + (who ? whoText(who) + '：' : '') + text;
    adv.classList.add('on');
    if (skipping() && read) { await sleep(60); }
    else { await waitAdvance(reduced() ? 80 : 160); }
    adv.classList.remove('on');
    READ.add(id);
  }

  async function showCard(main, sub, cls = '') {
    textbox.hidden = true; choicesEl.hidden = true;
    card.className = 'card ' + cls + (reduced() ? '' : ' enter');
    card.innerHTML = `<div><div class="c-main">${esc(main || '')}</div>${sub ? `<div class="c-sub">${esc(sub)}</div>` : ''}</div>`;
    card.hidden = false;
    if (main && !cls) { UI.place = sub ? sub : main; tbPlace.textContent = UI.place; }
    live.textContent = [main, sub].filter(Boolean).join('　');
    const id = hash('card|' + main + '|' + sub);
    const read = READ.has(id); UI.curRead = read;
    if (skipping() && read) await sleep(120);
    else await waitAdvance(reduced() ? 200 : 700);
    READ.add(id);
    card.hidden = true;
  }
  const showTitle = (t, sub) => showCard(t, sub || '', 'title');

  async function showMemo(t, text) {
    AU.sfx('memo');
    memoEl.innerHTML = `<div class="m-head"><span>メモ</span><span>2016/12/05 ${esc(t)}</span></div><div class="m-body">${esc(text)}</div>`;
    memoEl.hidden = false;
    UI.log.push({ who: 'メモ ' + t, text, kind: 'n' });
    live.textContent = 'メモ　' + text;
    const id = hash('memo|' + t + '|' + text); const read = READ.has(id); UI.curRead = read;
    if (skipping() && read) await sleep(120); else await waitAdvance(300);
    READ.add(id);
    memoEl.hidden = true;
  }

  async function showPhone(who, when) {
    textbox.hidden = true;
    phoneEl.className = 'phonecard';
    phoneEl.innerHTML = `<div class="ph" role="img" aria-label="着信 ${esc(who)}"><div class="ph-k">着信</div><div class="ph-n">${esc(who)}</div><div class="ph-t">${esc(when)}</div></div>`;
    phoneEl.hidden = false;
    live.textContent = '着信　' + who;
    UI.curRead = false;
    await waitAdvance(500);
    phoneEl.hidden = true;
  }

  async function showPhoneLog() {
    textbox.hidden = true;
    const o = L.simulate(G.world);
    const rows = L.callLog(G.world, o, G.mem).map(r => {
      const nm = r.who ? NAMES[r.who] === 'ひでかず' ? '父' : NAMES[r.who] : '';
      const kind = { in: '着信', out: '発信', missed: '不在着信' }[r.kind];
      return `<div class="row ${r.kind === 'missed' ? 'missed' : ''}"><span>${r.t}</span><span>${kind}</span><span>${esc(nm || r.note || '')}${r.note && nm ? '　' + esc(r.note) : ''}</span></div>`;
    }).join('');
    phoneEl.className = 'phonecard phonelog';
    phoneEl.innerHTML = `<div class="ph"><div class="ttl">2016/12/05　通話記録</div>${rows}</div>`;
    phoneEl.hidden = false; UI.curRead = false;
    await waitAdvance(600);
    phoneEl.hidden = true;
  }

  function callUI(state, who, time) {
    if (state === 'off') { callui.hidden = true; return; }
    callui.hidden = false;
    callui.className = 'callui' + (state === 'ring' ? ' ring' : '');
    const nm = who ? whoText(who) : '';
    callui.innerHTML = `<span class="dot"></span><span>${state === 'ring' ? '着信' : '通話中'}　${esc(nm || '')}${time ? '　' + esc(time) : ''}</span>`;
  }

  function learn(flags) {
    for (const f of flags) if (!G.mem[f]) { G.mem[f] = true; }
  }

  async function play(beats) {
    for (const b of beats) {
      if (!b) continue;
      switch (b[0]) {
        case 'n': case 's': case 't': await showLine(b); break;
        case 'card': await showCard(b[1], b[2]); break;
        case 'title': await showTitle(b[1], b[2]); break;
        case 'bg': setPlate(b[1], b[2]); break;
        case 'amb': AU.amb(b[1]); break;
        case 'sfx': AU.sfx(b[1]); break;
        case 'music': AU.music(b[1]); break;
        case 'memo': await showMemo(b[1], b[2]); break;
        case 'phone': AU.sfx('vibrate'); await showPhone(b[1], b[2]); break;
        case 'phonelog': await showPhoneLog(); break;
        case 'callui': callUI(b[1], b[2], b[3]); break;
        case 'fx': await fx(b[1]); break;
        case 'learn': learn(b.slice(1)); break;
        case 'wait': await sleep(reduced() ? 0 : b[1]); break;
        case 'unlock': unlock(); break;
        case 'cine': cine(b[1]); if (b[1] && !reduced() && !skipping()) await sleep(450); break;
        case 'grade': grade(b[1]); break;
        case 'cam': cam(lastPlate(), b[1], b[2], b[3]); break;
        case 'super': showSuper(b[1], b[2], b[3]); break;
        case 'years': await years(b[1], b[2], b[3] || {}); break;
        case 'compare': await compare(b[1]); break;
      }
    }
  }

  /* ---------- choices ---------- */
  function choose(items, opt = {}) {
    textbox.hidden = true; card.hidden = true;
    return new Promise(res => {
      const t0 = Date.now();
      const html = items.map((it, i) => `<button type="button" class="choice" data-id="${esc(it.id)}"><span class="no">${i + 1}</span><span class="tx">${esc(it.text)}</span><span>${(it.tags || []).map(t => `<span class="tag ${t.cls || ''}">${esc(t.t)}</span>`).join(' ')}</span></button>`).join('');
      choicesEl.innerHTML = `<div class="choices-inner" role="group" aria-label="何を言いますか">${opt.ask ? `<div class="ask">${esc(opt.ask)}</div>` : ''}${html}${opt.locked ? `<div class="locked">……言いたいことが、まだ言葉にならない。</div>` : ''}</div>`;
      choicesEl.hidden = false;
      live.textContent = '選択肢：' + items.map((it, i) => (i + 1) + '　' + it.text).join('、');
      const done = id => {
        if (Date.now() - t0 < 380) return;
        UI.choosing = null; choicesEl.hidden = true; AU.sfx('select'); res(id);
      };
      UI.choosing = { items, done };
      choicesEl.querySelectorAll('.choice').forEach(btn => btn.addEventListener('click', e => { e.stopPropagation(); done(btn.dataset.id); }));
    });
  }

  function tagsFor(X, o, c, prevPath) {
    const tags = [];
    const idx = c.path.length;
    if (prevPath.length > idx && c.path.every((p, i) => prevPath[i] === p) && prevPath[idx] === o.id) tags.push({ t: '前回', cls: 'then' });
    if (o.w0) {
      let w0 = true;
      if (X === 'B') { const a = c.o.a; w0 = !(a.go || a.ledger || a.resolve || a.warned); }
      if (X === 'C') w0 = TS.calls.C.w0(c);
      if (w0) tags.push({ t: 'あの日' });
    }
    return tags;
  }
  const textOf = (v, c) => (typeof v === 'function' ? v(c) : v);

  /* ---------- a call ---------- */
  async function runCall(X, fromPrologue) {
    const call = L.CALLS[X], story = TS.calls[X];
    const ctxWorld = { ...G.world, [X]: null };
    const ctxO = L.simulate(ctxWorld);
    const memos = L.memos(ctxWorld, ctxO).filter(m => !m.last && m.t < call.time);
    const first = G.meta.visits[X] === 0;
    const c = { o: ctxO, world: ctxWorld, mem: G.mem, meta: G.meta, first, firstCall: G.meta.calls === 0, memos, path: [], firstVisitThisCall: first, visits: G.meta.visits[X] };
    enterScene();
    if (!fromPrologue) await play(TS.dial(X, c));
    if (first) { await play(TS.memories[X](c)); for (const k of L.MEMORY_FROM_SCENES[X]) G.mem[k] = true; }
    else if (TS.echo[X]) await play(TS.echo[X](c));
    await play(markDiff(X, c, story.intro(c)));
    const prevPath = G.world[X] || [];
    const cut = X === 'D' && L.dWouldBeCut(G.world);
    let nodeId = call.root;
    for (let guard = 0; guard < 10; guard++) {
      const pre = story.pre && story.pre[nodeId];
      if (pre) await play(pre(c, c.path));
      const opts = L.optionsAt(X, nodeId, c.path, G.mem);
      const vis = opts.filter(o => !o.locked);
      const items = vis.map(o => ({ id: o.id, text: textOf(story.opt[o.id], c), tags: tagsFor(X, o, c, prevPath) }));
      const pick = await choose(items, { locked: opts.length - vis.length });
      const chosen = opts.find(o => o.id === pick);
      c.path.push(pick);
      await play([['s', 'とおる', textOf(story.opt[pick], c)]]);
      if (X === 'D' && nodeId === 'D1' && pick !== 'hostile' && cut) {
        await play(story.resp[pick](c, c.path));
        await play(story.cut());
        c.path.push('cut'); G.meta.rules.R_cut = true;
        break;
      }
      if (X === 'D' && nodeId === 'D3') { c.dFacts = L.factsD(c.path); await play(story.decide(c, pick)); break; }
      if (story.resp[pick]) await play(story.resp[pick](c, c.path));
      if (X === 'D' && nodeId === 'D2') { c.dFacts = L.factsD([...c.path, 'away']); await play(story.monologue(c)); }
      if (chosen.end) { if (story.outro) await play(story.outro(c, c.path)); break; }
      nodeId = chosen.next;
      if (X === 'D' && nodeId === 'D3') c.dFacts = L.factsD([...c.path, 'away']);
    }
    callUI('off');
    return c.path;
  }

  /* Lines that were not there on the original night get a mark (the player sees what their changes did to the past) */
  const W0 = { A: null, B: null, C: null, D: null };
  const lineKey = b => (b[0] === 's' ? 's|' + b[1] + '|' + b[2] : b[0] + '|' + b[1]);
  function markDiff(X, c, beats) {
    if (X === 'D') return beats;
    let base;
    try { base = TS.calls[X].intro({ ...c, o: L.simulate(W0), world: { ...W0 }, memos: [] }); } catch (e) { return beats; }
    const keys = new Set(base.filter(b => b && (b[0] === 'n' || b[0] === 's')).map(lineKey));
    return beats.map(b => (b && (b[0] === 'n' || b[0] === 's') && !keys.has(lineKey(b))) ? [...b, { diff: true }] : b);
  }

  /* ---------- after a call: the present ---------- */
  function setRules(X, path, o) {
    const R = G.meta.rules;
    R.R_seen = true;
    if (path.includes('warn')) R.R_warn = true;
    if (o.Fstays || o.Kdead) R.R_back = true;
    if (G.mem.K_voice && (o.Rcause || o.Fdead)) R.R_voice = true;
    if (G.meta.calls >= 3) R.R_order = true;
  }
  function statesOf(o) { const ids = G.mem.unlocked ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C']; const s = {}; for (const id of ids) s[id] = TS.nowLine(id, o, G.mem); return s; }

  function progress(o) {
    const M = G.meta.milestones; let gained = false;
    for (const p of ['A', 'B', 'C', 'D']) if (o.happy[p] && !M['h' + p] && (p !== 'D' || G.mem.unlocked)) { M['h' + p] = true; gained = true; }
    if (G.mem.unlocked && !M.unlock) { M.unlock = true; gained = true; }
    if (G.mem.unlocked && L.allABCD(o) && !M.all4) { M.all4 = true; gained = true; }
    G.meta.stuck = gained ? 0 : G.meta.stuck + 1;
    const lv = G.meta.stuck >= 7 ? 3 : G.meta.stuck >= 5 ? 2 : G.meta.stuck >= 3 ? 1 : 0;
    if (lv > G.meta.hintLevel) G.meta.hintNew = true;
    G.meta.hintLevel = lv;
  }

  async function afterCall(X, path) {
    const prevWorld = { ...G.world };
    const prevO = L.simulate(prevWorld);
    const memBefore = { ...G.mem };
    const prevStates = statesOf(prevO);
    G.world[X] = path;
    G.meta.visits[X]++; G.meta.calls++;
    const o = L.simulate(G.world);
    for (const k of L.knowledgeFromCall(X, path, { anyWarn: o.anyWarn })) G.mem[k] = true;
    setRules(X, path, o);
    const ms = L.memos(G.world, o);
    const lastMemo = ms.length ? ms[ms.length - 1].text : null;
    const c = { o, prev: prevO, world: G.world, mem: G.mem, memBefore, meta: G.meta, called: X, firstResult: G.meta.calls === 1, lastMemo, prevLastMemo: G.meta.lastMemo, prevFlowers: TS.flowerKind(prevO, memBefore) };
    G.meta.lastMemo = lastMemo;
    c.noClose = !G.mem.unlocked && L.allABC(o);
    await play(TS.result(c));
    for (const k of L.knowledgeFromResult(o, G.mem)) G.mem[k] = true;
    for (const k of L.deduce(G.mem)) G.mem[k] = true;
    const firstGoal = !G.mem.unlocked && L.allABC(o);
    G.meta.worlds.push({ n: G.meta.calls, X, path: path.slice(), states: statesOf(o), unlocked: !!G.mem.unlocked });
    if (firstGoal) {
      await play(TS.reveal(c));
      for (const k of L.deduce(G.mem)) G.mem[k] = true;
      progress(o); save();
      await showHub({ unlocking: true });
      return;
    }
    progress(o); save();
    await showSummary(prevStates, statesOf(o));
    await showHub();
  }

  function unlock() {
    G.mem.unlocked = true;
    for (const k of L.REVEAL_KNOWLEDGE) G.mem[k] = true;
  }

  /* ---------- screens ---------- */
  function enterScene() {
    UI.mode = 'scene'; view.innerHTML = ''; stage.classList.remove('dim');
    topbar.hidden = false; $('#tb-scene').hidden = false;
  }
  function topbarHub() { topbar.hidden = false; $('#tb-scene').hidden = true; callui.hidden = true; tbPlace.textContent = ''; }

  function resetCinema() { cine(false); showSuper(''); compareEl.hidden = true; yearsEl.classList.remove('on'); }

  /* boot: a dark screen and one button (audio needs a first gesture anyway) */
  function renderStart() {
    UI.mode = 'start'; hideAll(); callui.hidden = true;
    topbar.hidden = true; resetCinema(); setGrade('none');
    setPlate('black');
    stage.classList.add('dim');
    if (AU.ready) AU.amb('rain2026_light');
    view.innerHTML = `
      <div class="boot">
        <button type="button" class="begin" data-act="begin">はじめる</button>
        <p class="boot-note">音が出ます</p>
        <div class="row">
          ${SET.seenOpening ? '<button type="button" class="resume" data-act="begin-skip">導入を飛ばす</button>' : ''}
          ${hasSave() ? '<button type="button" class="resume" data-act="resume">記録から再開</button>' : ''}
        </div>
      </div>
      <button type="button" class="ghost corner" data-act="settings" aria-label="設定">設定</button>`;
  }

  /* the opening: the night as it happened, and the ten years after */
  async function begin(skipOpening) {
    if (UI.busy) return; UI.busy = true;
    AU.init(); applySettings();
    G = newGame(); store.del(SAVE_KEY);
    UI.log = [];
    view.innerHTML = '';
    enterScene();
    if (!skipOpening) { await play(TS.opening()); SET.seenOpening = true; saveSettings(); }
    UI.busy = false;
    renderChoose();
  }

  /* 誰から始めますか？ — the three calls of that night, and where each person is now */
  function renderChoose() {
    UI.mode = 'choose'; hideAll(); callui.hidden = true; topbar.hidden = true; resetCinema();
    const o = L.simulate(G.world);
    setGrade('present');
    setPlate('lamp_lot', { flowers: 'white' }, { drift: false });
    stage.classList.add('dim');
    AU.amb('rain2026');
    view.innerHTML = `
      <div class="start">
        <h1 class="q">誰から始めますか？</h1>
        <ol class="people timeline" aria-label="2016年12月5日の着信">${['A', 'B', 'C'].map(id => cardHtml(id, o, false, 'start')).join('')}</ol>
      </div>
      <button type="button" class="ghost corner" data-act="settings" aria-label="設定">設定</button>`;
  }

  async function startGame(X) {
    if (UI.busy) return; UI.busy = true;
    AU.init(); applySettings();
    view.innerHTML = '';
    enterScene();
    await play(TS.answer(X));
    const path = await runCall(X, true);
    await afterCall(X, path);
    UI.busy = false;
  }

  async function callFromHub(X) {
    if (UI.busy) return;
    if (X === 'D' && !G.mem.unlocked) return;
    UI.busy = true;
    AU.init();
    const path = await runCall(X, false);
    await afterCall(X, path);
    UI.busy = false;
  }

  async function showHub(opt = {}) {
    UI.mode = 'hub'; hideAll(); topbarHub(); resetCinema(); setGrade('present');
    const o = L.simulate(G.world);
    const open = L.personState('A', o, G.mem).key === 'open';
    setPlate(open ? 'lamp_cafe' : 'lamp_lot', { flowers: TS.flowerKind(o, G.mem), hub: true });
    stage.classList.add('dim');
    AU.amb(opt.unlocking ? 'lamp_hum' : 'rain2026');
    const ids = (G.mem.unlocked && !opt.unlocking) ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
    const hint = G.meta.calls === 1 && !G.meta.hubSeen ? '古い携帯に、あの夜の着信が残っている。もう一度、出ることができる。' : (G.meta.hintNew ? '手帳の余白に、書き込みが増えた。' : '');
    G.meta.hubSeen = true;
    view.innerHTML = `
      <div class="hub">
        <div class="hub-head">
          <div class="date">2026年12月5日　18時42分　街灯の下</div>
          <p class="mood">${esc(TS.hubLine(o, G.mem))}</p>
        </div>
        <ol class="timeline" aria-label="2016年12月5日の着信履歴">
          ${ids.map(id => cardHtml(id, o)).join('')}
          <li class="fire" aria-label="18時3分、出火"><span class="bar"></span><span>18:03</span><span class="lbl">出火</span></li>
        </ol>
        <p class="hub-note" aria-live="polite">${esc(hint)}</p>
        <div class="hub-actions">
          <button type="button" class="btn" data-act="notebook">手帳</button>
          <button type="button" class="btn" data-act="calllog">通話記録</button>
          <button type="button" class="btn primary" data-act="live">この世界で生きる</button>
        </div>
      </div>`;
    if (opt.unlocking) {
      await sleep(reduced() ? 300 : 2200);
      AU.sfx('unlock');
      const li = doc.createElement('li');
      li.innerHTML = cardHtml('D', o, true);
      const fire = view.querySelector('.timeline .fire');
      fire.parentNode.insertBefore(li.firstElementChild, fire);
      AU.amb('rain2026', 4);
    }
  }
  function cardHtml(id, o, isNew, where) {
    const p = TS.people[id];
    const st = TS.nowLine(id, o, G.mem);
    const gone = st && !st.alive;
    return `<li><button type="button" class="pcard ${gone ? 'gone' : ''} ${isNew ? 'new' : ''}" ${where === 'start' ? 'data-start' : 'data-call'}="${id}" aria-label="${p.time} ${p.name}、${p.role}。今：${st ? st.text : ''}">
      <span class="t">${p.time}</span><span class="n${p.role.length > 4 ? ' long' : ''}">${p.role}</span><span class="r">${p.name}</span>
      ${st ? `<span class="now"><i class="mark ${st.mark}" aria-hidden="true"></i><span>${esc(st.text)}</span></span>` : ''}
    </button></li>`;
  }

  /* ---------- overlays ---------- */
  function openOverlay(html, onClose) {
    overlay.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${html}</div>`;
    overlay.hidden = false; UI.overlay = { onClose, prevFocus: doc.activeElement };
    const f = overlay.querySelector('button, [tabindex], input');
    if (f) f.focus();
  }
  function closeOverlay() {
    if (!UI.overlay) return;
    const o = UI.overlay; UI.overlay = null; overlay.hidden = true; overlay.innerHTML = '';
    if (o.prevFocus && o.prevFocus.focus) try { o.prevFocus.focus(); } catch (e) {}
    if (o.onClose) o.onClose();
  }

  function showSummary(before, after) {
    return new Promise(res => {
      const ids = Object.keys(after);
      const rows = ids.map(id => {
        const a = after[id], b = before[id];
        const changed = !b || !a || b.text !== a.text || b.mark !== a.mark;
        const turn = b && a && b.alive !== a.alive ? (a.alive ? '生きている' : '亡くなった') : '';
        return `<tr class="${changed ? 'chg' : 'same'}"><td class="nm">${whoHtml(NAMES[id])}</td><td class="was">${esc(b ? b.text : '')}</td><td class="arr" aria-hidden="true">→</td>`
          + `<td class="now"><i class="mark ${a.mark}" aria-hidden="true"></i>${changed ? esc(a.text) : '変わらない'}${turn ? `<span class="tag">${turn}</span>` : ''}</td></tr>`;
      }).join('');
      const n = ids.filter(id => { const a = after[id], b = before[id]; return !b || b.text !== a.text || b.mark !== a.mark; }).length;
      openOverlay(`<h2>変わったこと</h2><p class="muted">${n ? `${n}人の10年が、変わった。` : '誰の10年も、変わらなかった。'}</p><table class="summary2"><thead><tr><th></th><th>前の世界</th><th></th><th>いま</th></tr></thead><tbody>${rows}</tbody></table><div class="close-row"><button type="button" class="btn primary" data-act="close">街灯の下へ</button></div>`, res);
    });
  }

  function openNotebook(tab) {
    tab = tab || 'notes';
    const fresh = n => !G.meta.seenNotes[n];
    const byP = { A: [], B: [], C: [], D: [] };
    for (const n of TS.notes) if (G.mem[n.k] && (n.p !== 'D' || G.mem.unlocked)) byP[n.p].push(n);
    const rules = TS.rules.filter(r => G.meta.rules[r.k]);
    const o = L.simulate(G.world);
    const hints = G.meta.hintLevel ? TS.hints({ o, mem: G.mem, world: G.world, level: G.meta.hintLevel }) : [];
    let body = '';
    if (tab === 'notes') {
      body = ['A', 'B', 'C', 'D'].filter(p => byP[p].length).map(p => `<h3>${esc(whoText(NAMES[p]))}</h3><ul class="notes">${byP[p].map(n => `<li class="${fresh(n.k) ? 'fresh' : ''}">${esc(n.t)}</li>`).join('')}</ul>`).join('');
      if (rules.length) body += `<h3>わかってきたこと</h3><ul class="notes">${rules.map(r => `<li class="rule">${esc(r.t)}</li>`).join('')}</ul>`;
      if (!body) body = '<p class="muted">まだ、何も書いていない。</p>';
    } else if (tab === 'worlds') {
      const ws = G.meta.worlds.slice().reverse();
      body = ws.length ? ws.map(w => `<div class="world"><div class="w-h">${w.n}回目の電話　${esc(whoText(NAMES[w.X]))}（${L.CALLS[w.X].time}）</div><div class="w-s">${esc(w.path.map(id => TS.said[w.X][id]).filter(Boolean).join('　→　'))}</div><div class="w-p">${Object.keys(w.states).map(id => `<span>${esc(whoText(NAMES[id]))}</span><span>${esc(w.states[id].text)}</span>`).join('')}</div></div>`).join('') : '<p class="muted">まだ、どの電話にも出ていない。</p>';
    } else {
      body = hints.length ? `<ul class="notes">${hints.map(h => `<li class="hint">${esc(h)}</li>`).join('')}</ul><p class="muted">行き詰まったときだけ、ここに書き込みが増える。</p>` : '<p class="muted">余白には、まだ何も書かれていない。</p>';
    }
    const tabs = [['notes', 'わかったこと'], ['worlds', 'これまでの世界'], ['hints', '余白']];
    openOverlay(`<h2>手帳</h2><div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" class="tab" role="tab" aria-selected="${k === tab}" data-tab="${k}">${t}</button>`).join('')}</div>${body}<div class="close-row"><button type="button" class="btn" data-act="close">閉じる</button></div>`);
    if (tab === 'notes') { for (const p in byP) for (const n of byP[p]) G.meta.seenNotes[n.k] = true; }
    if (tab === 'hints') G.meta.hintNew = false;
    const note = view.querySelector('.hub-note'); if (note && tab === 'hints') note.textContent = '';
  }

  function openCallLog() {
    const o = L.simulate(G.world);
    const rows = L.callLog(G.world, o, G.mem).map(r => {
      const nm = r.who ? (r.who === 'A' ? '父' : NAMES[r.who]) : '';
      const kind = { in: '着信', out: '発信', missed: '不在着信' }[r.kind];
      let said = '';
      if (r.touched && G.world[r.who]) said = G.world[r.who].map(id => TS.said[r.who][id]).filter(Boolean).join(' → ');
      else if (r.who && !r.note && r.t === L.CALLS[r.who].time) said = 'あの日のまま';
      else said = r.note || '';
      return `<tr class="${r.kind === 'missed' ? 'missed' : ''}"><td>${r.t}</td><td>${kind}</td><td>${esc(nm || '')}</td><td class="said">${esc(said)}</td></tr>`;
    }).join('');
    const memos = L.memos(G.world, o).map(m => `<li><span class="mt">${m.t}</span>${esc(m.text)}</li>`).join('');
    openOverlay(`<h2>通話記録</h2><p class="muted">2016年12月5日。この世界で、あの夜に交わされた電話。</p>
      <table class="calltable"><thead><tr><th>時刻</th><th></th><th>相手</th><th>話したこと</th></tr></thead><tbody>${rows}</tbody></table>
      <h3>10年前の俺のメモ</h3>${memos ? `<ul class="memo-list">${memos}</ul>` : '<p class="muted">メモはない。</p>'}
      <div class="close-row"><button type="button" class="btn" data-act="close">閉じる</button></div>`);
  }

  function openLog() {
    const items = UI.log.slice(-160).map(l => `<li>${l.who ? `<span class="who">${esc(l.kind === 's' ? whoText(l.who) : l.who)}</span>` : ''}<span class="${l.kind === 't' ? 'thought' : ''}">${esc(l.kind === 's' ? '「' + l.text + '」' : l.text)}</span>${l.diff ? '<span class="tag">あの日と違う</span>' : ''}</li>`).join('');
    openOverlay(`<h2>ログ</h2><ul class="loglist">${items || '<li class="muted">まだ何もない。</li>'}</ul><div class="close-row"><button type="button" class="btn" data-act="close">閉じる</button></div>`);
    const ol = overlay.querySelector('.panel'); if (ol) ol.scrollIntoView({ block: 'end' });
    overlay.scrollTop = overlay.scrollHeight;
  }

  function openSettings() {
    const seg = (name, cur, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button type="button" data-set="${name}" data-val="${v}" aria-pressed="${cur === v}">${t}</button>`).join('')}</div>`;
    const rng = (k, t) => `<label for="vol-${k}">${t}</label><input id="vol-${k}" type="range" min="0" max="1" step="0.05" value="${SET.vol[k]}" data-vol="${k}">`;
    openOverlay(`<h2>設定</h2>
      <div class="settings-grid">
        <span>文字の大きさ</span>${seg('fs', SET.fs, [['s', '小'], ['m', '標準'], ['l', '大']])}
        <span>演出</span>${seg('motion', SET.motion, [['full', '標準'], ['low', '控えめ']])}
        ${rng('master', '音量')}${rng('amb', '環境音')}${rng('sfx', '効果音')}${rng('music', '音楽')}
        <span>消音</span>${seg('mute', SET.mute ? '1' : '0', [['0', '音あり'], ['1', '消音']])}
      </div>
      <h3>操作</h3>
      <div class="keys"><kbd>Enter</kbd> <kbd>Space</kbd> クリック／タップ：進む　<kbd>1</kbd>〜<kbd>4</kbd>：選ぶ　<kbd>↑</kbd><kbd>↓</kbd>：選択肢を移動<br><kbd>Ctrl</kbd>（押している間）：既読を飛ばす　<kbd>L</kbd>：ログ　<kbd>N</kbd>：手帳　<kbd>Esc</kbd>：この画面</div>
      <div class="close-row">${G.meta.calls ? '<button type="button" class="btn" data-act="restart">最初から</button>' : ''}<button type="button" class="btn primary" data-act="close">閉じる</button></div>`);
  }

  function confirmDialog(title, body, labels) {
    return new Promise(res => {
      let val = false;
      openOverlay(`<h2>${esc(title)}</h2><p>${esc(body)}</p><div class="close-row"><button type="button" class="btn" data-act="close">${esc(labels[0])}</button><button type="button" class="btn primary" data-act="confirm-yes">${esc(labels[1])}</button></div>`, () => res(val));
      overlay.querySelector('[data-act="confirm-yes"]').addEventListener('click', e => { e.stopPropagation(); val = true; closeOverlay(); });
    });
  }

  /* ---------- the end ---------- */
  async function liveHere() {
    if (UI.busy) return;
    const ok = await confirmDialog('この世界で生きますか？', '古い携帯の電源を切って、あの夜に電話をかけるのをやめます。', ['まだ、戻る', 'この世界で生きる']);
    if (!ok) return;
    UI.busy = true;
    const o = L.simulate(G.world);
    const e = TS.ending({ o, world: G.world, mem: G.mem, meta: G.meta });
    enterScene(); view.innerHTML = '';
    cine(true); grade('present');
    await play(e.beats);
    if (e.finalChoice) {
      const pick = await choose(e.finalChoice.options.map(x => ({ id: x.id, text: x.t })));
      G.meta.finalChoice = pick;
      await play([['s', 'とおる', pick === 'keep' ? '……覚えている' : '……手放す']]);
      await play(e.finalChoice.after[pick]);
    }
    AU.music(e.title === 'ただいま。' ? 'theme' : 'frag');
    await fx('cut');
    if (e.title !== 'ただいま。') await showTitle(e.title, '');
    else await sleep(reduced() ? 0 : 2400);
    G.meta.endings.push(e.title);
    save();
    UI.busy = false;
    showEnd(e.title);
  }
  function showEnd(title) {
    UI.mode = 'end'; hideAll(); topbar.hidden = true; callui.hidden = true; resetCinema(); setGrade('none');
    setPlate('black'); stage.classList.add('dim');
    view.innerHTML = `<div class="endscreen"><div><h2>${esc(title)}</h2><p>${title === 'ただいま。' ? '' : 'ただいま。'}</p><div class="row"><button type="button" class="btn" data-act="back">街灯の下に戻る</button><button type="button" class="btn primary" data-act="restart">最初から</button></div></div></div>`;
  }

  async function restart() {
    const ok = await confirmDialog('最初からやり直しますか？', 'これまでの世界と、手帳の記録はすべて消えます。', ['やめる', '最初から']);
    if (!ok) return;
    store.del(SAVE_KEY); G = newGame(); UI.log = []; UI.busy = false;
    renderStart();
  }

  /* ---------- input ---------- */
  function onClick(e) {
    const t = e.target.closest('[data-act],[data-start],[data-call],[data-tab],[data-set]');
    if (t) {
      e.stopPropagation();
      if (t.dataset.start) return startGame(t.dataset.start);
      if (t.dataset.call) return callFromHub(t.dataset.call);
      if (t.dataset.tab) { closeOverlay(); return openNotebook(t.dataset.tab); }
      if (t.dataset.set) {
        const k = t.dataset.set, v = t.dataset.val;
        if (k === 'fs') SET.fs = v; if (k === 'motion') SET.motion = v; if (k === 'mute') SET.mute = v === '1';
        saveSettings(); applySettings();
        t.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === t));
        Rain.reset();
        return;
      }
      switch (t.dataset.act) {
        case 'close': return closeOverlay();
        case 'settings': AU.init(); applySettings(); return openSettings();
        case 'log': return openLog();
        case 'notebook': return openNotebook();
        case 'calllog': return openCallLog();
        case 'live': return liveHere();
        case 'resume': return resume();
        case 'begin': return begin(false);
        case 'begin-skip': return begin(true);
        case 'restart': closeOverlay(); return restart();
        case 'back': return showHub();
        case 'skip': UI.skip = !UI.skip; skipBtn.setAttribute('aria-pressed', UI.skip); return maybeAutoSkip();
      }
      return;
    }
    if (UI.overlay) { if (e.target === overlay) closeOverlay(); return; }
    if (e.target.closest('button, input, label, a')) return;
    if (UI.waiting) advance();
  }
  function onKey(e) {
    if (e.key === 'Control') { UI.ctrlSkip = true; maybeAutoSkip(); return; }
    if (UI.overlay) { if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); } return; }
    if (e.key === 'Escape') { e.preventDefault(); AU.init(); applySettings(); openSettings(); return; }
    if (UI.choosing) {
      const btns = [...choicesEl.querySelectorAll('.choice')];
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= btns.length) { e.preventDefault(); UI.choosing.done(btns[n - 1].dataset.id); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const i = btns.indexOf(doc.activeElement);
        const j = i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length;
        btns[j].focus();
      }
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && UI.waiting) {
      const a = doc.activeElement;
      if (a && a.tagName === 'BUTTON' && a.closest('#topbar')) return;
      e.preventDefault(); advance(); return;
    }
    if (UI.mode === 'start' || UI.mode === 'choose') return;
    if (e.key === 'l' || e.key === 'L') { e.preventDefault(); openLog(); }
    else if (e.key === 'n' || e.key === 'N') { if (UI.mode !== 'start') { e.preventDefault(); openNotebook(); } }
  }
  function onInput(e) {
    const k = e.target.dataset && e.target.dataset.vol;
    if (!k) return;
    SET.vol[k] = parseFloat(e.target.value); saveSettings(); AU.setVol(SET.vol);
  }

  async function resume() {
    const s = store.get(SAVE_KEY); if (!s) return;
    G = { v: 1, world: s.world, mem: s.mem, meta: Object.assign(newGame().meta, s.meta) };
    AU.init(); applySettings(); resetCinema();
    await showHub();
  }

  function boot() {
    bindDom(); applySettings();
    doc.addEventListener('click', onClick);
    doc.addEventListener('keydown', onKey);
    doc.addEventListener('keyup', e => { if (e.key === 'Control') UI.ctrlSkip = false; });
    doc.addEventListener('input', onInput);
    root.addEventListener('resize', () => { Rain.reset(); plates.querySelectorAll('.plate').forEach(frame); });
    root.addEventListener('blur', () => { UI.ctrlSkip = false; });
    makeGrain();
    renderStart();
    // QA hooks: only with ?qa in the URL; never part of the player-facing UI
    if (QA) root.__TADAIMA__ = { get G() { return G; }, UI, L, TS, advance, choose: id => UI.choosing && UI.choosing.done(id), setSkip: v => { UI.skip = v; }, begin };
    if (NO_OPENING) begin(true);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
