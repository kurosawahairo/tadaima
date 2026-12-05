/* ============================================================
 * ただいま。 — procedural sound (Web Audio). No recorded assets.
 * Motifs: rain, the stopped train, the kitchen, the lamp's hum, a phone, a shutter.
 * Silence is used on purpose.
 * ============================================================ */
(function (root) {
  'use strict';
  const S = {
    ctx: null, ok: false, master: null, bus: {}, layers: {}, cur: null, noise: {}, verb: null,
    vol: { master: .8, amb: .7, sfx: .8, music: .65 }, muted: false, hushed: false,
  };

  function init() {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume().catch(() => {}); return true; }
    try {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return false;
      const ctx = new AC();
      S.ctx = ctx;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .3;
      S.master = ctx.createGain();
      S.master.connect(comp); comp.connect(ctx.destination);
      for (const b of ['amb', 'sfx', 'music']) { S.bus[b] = ctx.createGain(); S.bus[b].connect(S.master); }
      S.noise.white = makeNoise('white'); S.noise.pink = makeNoise('pink'); S.noise.brown = makeNoise('brown');
      S.verb = makeVerb(2.8);
      S.verb.connect(S.bus.music);
      applyVol(0);
      S.ok = true;
      return true;
    } catch (e) { S.ok = false; return false; }
  }

  function makeNoise(kind) {
    const ctx = S.ctx, len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w * .5;
      else if (kind === 'pink') {
        b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
        b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926;
      } else { last = (last + .02 * w) / 1.02; d[i] = last * 3.2; }
    }
    return buf;
  }
  function makeVerb(sec) {
    const ctx = S.ctx, len = ctx.sampleRate * sec, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = ctx.createConvolver(); cv.buffer = buf;
    const g = ctx.createGain(); g.gain.value = .55; cv.connect(g);
    return { connect: n => g.connect(n), input: cv };
  }

  function applyVol(t = .4) {
    if (!S.ctx) return;
    const now = S.ctx.currentTime;
    const m = S.muted ? 0 : S.vol.master;
    S.master.gain.setTargetAtTime(m, now, t || .01);
    const duck = S.hushed ? .28 : 1;
    S.bus.amb.gain.setTargetAtTime(S.vol.amb * duck, now, t || .01);
    S.bus.music.gain.setTargetAtTime(S.vol.music * duck, now, t || .01);
    S.bus.sfx.gain.setTargetAtTime(S.vol.sfx, now, t || .01);
  }

  /* ---------- ambience building blocks ---------- */
  function noiseSrc(kind) { const s = S.ctx.createBufferSource(); s.buffer = S.noise[kind]; s.loop = true; s.loopStart = Math.random(); s.start(); return s; }
  function layerGain(v) { const g = S.ctx.createGain(); g.gain.value = 0; g.connect(S.bus.amb); g._target = v; return g; }

  function rain(level = 1, glass = false) {
    const ctx = S.ctx, out = layerGain(.42 * level);
    const n = noiseSrc('white');
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = glass ? 1400 : 2600; bp.Q.value = .5;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = glass ? 2200 : 6500;
    n.connect(bp); bp.connect(lp); lp.connect(out);
    const n2 = noiseSrc('pink'); const lp2 = ctx.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 500;
    const g2 = ctx.createGain(); g2.gain.value = .5; n2.connect(lp2); lp2.connect(g2); g2.connect(out);
    let alive = true;
    (function drop() {
      if (!alive) return;
      const t = ctx.currentTime + .02, s = ctx.createBufferSource(); s.buffer = S.noise.white;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (glass ? 1800 : 3200) + Math.random() * 2400; f.Q.value = 6;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16 * level, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + .06);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2, .08);
      setTimeout(drop, 40 + Math.random() * (glass ? 260 : 110));
    })();
    return { out, stop() { alive = false; n.stop(); n2.stop(); } };
  }
  function hum(level = 1) {
    const ctx = S.ctx, out = layerGain(.05 * level);
    const o1 = ctx.createOscillator(); o1.frequency.value = 100; const o2 = ctx.createOscillator(); o2.frequency.value = 200;
    const g2 = ctx.createGain(); g2.gain.value = .35;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .13; const lg = ctx.createGain(); lg.gain.value = .015;
    lfo.connect(lg); lg.connect(out.gain);
    o1.connect(out); o2.connect(g2); g2.connect(out); o1.start(); o2.start(); lfo.start();
    return { out, stop() { o1.stop(); o2.stop(); lfo.stop(); } };
  }
  function rumble(level = 1, f = 150) {
    const ctx = S.ctx, out = layerGain(.5 * level);
    const n = noiseSrc('brown'); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f;
    n.connect(lp); lp.connect(out);
    return { out, stop() { n.stop(); } };
  }
  function roomtone(level = 1, f = 420) {
    const ctx = S.ctx, out = layerGain(.12 * level);
    const n = noiseSrc('pink'); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = f;
    n.connect(lp); lp.connect(out);
    return { out, stop() { n.stop(); } };
  }
  function simmer(level = 1) {
    const ctx = S.ctx, out = layerGain(.3 * level); let alive = true;
    (function blop() {
      if (!alive) return;
      const t = ctx.currentTime + .02, o = ctx.createOscillator(); o.type = 'sine';
      const f0 = 90 + Math.random() * 120; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.8, t + .07);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .01); g.gain.exponentialRampToValueAtTime(.0005, t + .12);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + .14);
      setTimeout(blop, 90 + Math.random() * 380);
    })();
    return { out, stop() { alive = false; } };
  }
  function clinks(level = 1) {
    const ctx = S.ctx, out = layerGain(.18 * level); let alive = true;
    (function c() {
      if (!alive) return;
      const t = ctx.currentTime + .02;
      for (const [f, a] of [[2400 + Math.random() * 900, .08], [5200 + Math.random() * 800, .03]]) {
        const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .002); g.gain.exponentialRampToValueAtTime(.0003, t + .5);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + .55);
      }
      setTimeout(c, 2500 + Math.random() * 6000);
    })();
    return { out, stop() { alive = false; } };
  }
  function wind(level = 1) {
    const ctx = S.ctx, out = layerGain(.22 * level);
    const n = noiseSrc('pink'); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = .7;
    const lfo = ctx.createOscillator(); lfo.frequency.value = .07; const lg = ctx.createGain(); lg.gain.value = 260;
    lfo.connect(lg); lg.connect(bp.frequency); n.connect(bp); bp.connect(out); lfo.start();
    return { out, stop() { n.stop(); lfo.stop(); } };
  }
  function pad(level = 1, notes = [146.83, 220, 293.66]) {
    const ctx = S.ctx, out = layerGain(.06 * level); const os = [];
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
    for (const f of notes) for (const det of [-4, 4]) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(); os.push(o); }
    return { out, stop() { os.forEach(o => o.stop()); } };
  }

  function crackle(level = 1) {
    const ctx = S.ctx, out = layerGain(.38 * level); let alive = true;
    (function pop() {
      if (!alive) return;
      const t = ctx.currentTime + .02, s = ctx.createBufferSource(); s.buffer = S.noise.white;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800 + Math.random() * 3400; f.Q.value = 1.6;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.06 + Math.random() * .14, t + .002); g.gain.exponentialRampToValueAtTime(.0004, t + .025 + Math.random() * .07);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 2, .12);
      setTimeout(pop, 18 + Math.random() * 150);
    })();
    const n = noiseSrc('brown'); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
    const g2 = ctx.createGain(); g2.gain.value = .8; n.connect(lp); lp.connect(g2); g2.connect(out);
    return { out, stop() { alive = false; n.stop(); } };
  }

  const MIX = {
    fire: () => [crackle(1), rain(.75), rumble(.35, 110)],
    funeral: () => [roomtone(.55, 280), pad(.5, [146.83, 174.61, 220])],
    rain2026: () => [rain(1), hum(.8)],
    rain2026_light: () => [rain(.55), hum(.6)],
    lamp_hum: () => [hum(1.3), rain(.25)],
    train: () => [rumble(1, 140), rain(.45, true), roomtone(.6, 900)],
    kitchen: () => [roomtone(1.3, 520), simmer(1), rain(.25, true)],
    cafe_window: () => [roomtone(1.1, 480), rain(.75, true), clinks(.6)],
    alley: () => [rain(1.5), rumble(.25, 90)],
    lamp2016: () => [rain(1.1), hum(1), rumble(.18, 200)],
    cafe2026: () => [roomtone(1.2, 520), clinks(1), rain(.2, true)],
    gallery: () => [roomtone(.7, 300)],
    room: () => [roomtone(.6, 300), rain(.25, true)],
    street: () => [rain(.6), rumble(.3, 260)],
    station: () => [roomtone(1, 900), rumble(.4, 180)],
    grave: () => [wind(1), rain(.15)],
    memory: () => [pad(1), rain(.3, true)],
    morning: () => [roomtone(.5, 700), pad(.6, [293.66, 369.99, 440])],
    clear: () => [hum(.5), roomtone(.4, 600)],
    silence: () => [],
  };

  function amb(name, fade = 1.6) {
    if (!S.ok || S.cur === name) return;
    const ctx = S.ctx, now = ctx.currentTime;
    const old = S.layers;
    for (const k in old) for (const l of old[k]) { l.out.gain.cancelScheduledValues(now); l.out.gain.setTargetAtTime(0, now, fade / 4); setTimeout(() => { try { l.stop(); l.out.disconnect(); } catch (e) {} }, fade * 1000 + 600); }
    S.layers = {}; S.cur = name;
    const mk = MIX[name]; if (!mk) return;
    const ls = mk();
    for (const l of ls) l.out.gain.setTargetAtTime(l.out._target, now + .05, fade / 3);
    S.layers[name] = ls;
  }

  /* ---------- one-shots ---------- */
  function env(node, t, a, peak, dec) { node.gain.setValueAtTime(0, t); node.gain.linearRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(.0004, t + a + dec); }
  function tone(f, t, dur, peak, type = 'sine', dest) { const o = S.ctx.createOscillator(); o.type = type; o.frequency.value = f; const g = S.ctx.createGain(); env(g, t, .004, peak, dur); o.connect(g); g.connect(dest || S.bus.sfx); o.start(t); o.stop(t + dur + .05); return o; }
  function burst(t, f, q, peak, dur, dest) { const s = S.ctx.createBufferSource(); s.buffer = S.noise.white; const bp = S.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const g = S.ctx.createGain(); env(g, t, .002, peak, dur); s.connect(bp); bp.connect(g); g.connect(dest || S.bus.sfx); s.start(t, Math.random(), dur + .05); }

  const SFX = {
    vibrate(t) { for (let i = 0; i < 3; i++) { const o = S.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 145; const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; const g = S.ctx.createGain(); const s = t + i * .42; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.22, s + .02); g.gain.setValueAtTime(.22, s + .24); g.gain.linearRampToValueAtTime(0, s + .27); o.connect(lp); lp.connect(g); g.connect(S.bus.sfx); o.start(s); o.stop(s + .3); } },
    connect(t) { burst(t, 3000, 1, .18, .03); const s = S.ctx.createBufferSource(); s.buffer = S.noise.pink; const bp = S.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .8; const g = S.ctx.createGain(); env(g, t + .03, .05, .05, .7); s.connect(bp); bp.connect(g); g.connect(S.bus.sfx); s.start(t, 0, .9); },
    hangup(t) { for (let i = 0; i < 3; i++) { const o = S.ctx.createOscillator(); o.frequency.value = 400; const g = S.ctx.createGain(); const s = t + .15 + i * .9; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.07, s + .01); g.gain.setValueAtTime(.07, s + .48); g.gain.linearRampToValueAtTime(0, s + .5); o.connect(g); g.connect(S.bus.sfx); o.start(s); o.stop(s + .52); } burst(t, 2000, 2, .12, .03); },
    dial(t) { const keys = [[941, 1336], [697, 1336], [770, 1209], [697, 1477], [852, 1336], [770, 1336], [697, 1209], [941, 1477], [770, 1477], [852, 1209], [697, 1336]]; keys.forEach((k, i) => { tone(k[0], t + i * .11, .07, .05); tone(k[1], t + i * .11, .07, .05); }); const s = t + keys.length * .11 + .4; for (let r = 0; r < 2; r++) { const o = S.ctx.createOscillator(); o.frequency.value = 400; const m = S.ctx.createOscillator(); m.frequency.value = 16; const mg = S.ctx.createGain(); mg.gain.value = .04; const g = S.ctx.createGain(); g.gain.value = 0; const st = s + r * 1.6; g.gain.setValueAtTime(.05, st); g.gain.setValueAtTime(0, st + 1); m.connect(mg); mg.connect(g.gain); o.connect(g); g.connect(S.bus.sfx); o.start(st); m.start(st); o.stop(st + 1.05); m.stop(st + 1.05); } },
    bell(t) { [[1318, .09], [1760, .06], [2637, .03]].forEach(([f, a]) => tone(f, t, 1.6, a)); [[1568, .07], [2093, .04]].forEach(([f, a]) => tone(f, t + .16, 1.4, a)); },
    shutter(t) { burst(t, 2800, 2, .32, .025); burst(t + .055, 3600, 3, .26, .02); tone(70, t, .08, .2, 'sine'); },
    page(t) { burst(t, 6000, 1, .025, .01); },
    select(t) { tone(659.25, t, 1.4, .05); tone(987.77, t + .02, 1.2, .025); },
    memo(t) { const o = S.ctx.createOscillator(); o.frequency.setValueAtTime(1250, t); o.frequency.exponentialRampToValueAtTime(880, t + .09); const g = S.ctx.createGain(); env(g, t, .003, .05, .12); o.connect(g); g.connect(S.bus.sfx); o.start(t); o.stop(t + .2); },
    unlock(t) { piano(110, t, 6, .3); piano(164.81, t + .02, 6, .1); },
    callwait(t) { tone(440, t, .12, .05); tone(440, t + .3, .12, .05); },
    chime(t) { tone(880, t, 1.1, .05); tone(1760, t, .4, .01); tone(659.25, t + .44, 1.6, .05); tone(1318.5, t + .44, .5, .01); },
    siren(t) {
      const o = S.ctx.createOscillator(); o.type = 'sawtooth'; const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000;
      const g = S.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + 2.6); g.gain.setValueAtTime(.03, t + 7); g.gain.linearRampToValueAtTime(0, t + 11);
      const f = o.frequency; f.setValueAtTime(420, t);
      for (let i = 0; i < 4; i++) { f.linearRampToValueAtTime(800, t + i * 2.8 + 1.4); f.linearRampToValueAtTime(420, t + i * 2.8 + 2.8); }
      o.connect(lp); lp.connect(g); g.connect(S.bus.sfx); o.start(t); o.stop(t + 11.3);
    },
    shift(t) {
      const s = S.ctx.createBufferSource(); s.buffer = S.noise.pink; const bp = S.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(160, t); bp.frequency.exponentialRampToValueAtTime(5600, t + 1.05);
      const g = S.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .98); g.gain.linearRampToValueAtTime(0, t + 1.12);
      s.connect(bp); bp.connect(g); g.connect(S.bus.sfx); s.start(t, 0, 1.25);
      const o = S.ctx.createOscillator(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(32, t + 1.2);
      const g2 = S.ctx.createGain(); env(g2, t, .55, .16, .8); o.connect(g2); g2.connect(S.bus.sfx); o.start(t); o.stop(t + 1.5);
    },
    wipe(t) {
      const s = S.ctx.createBufferSource(); s.buffer = S.noise.pink; const bp = S.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9;
      bp.frequency.setValueAtTime(600, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 1.4);
      const g = S.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .5); g.gain.linearRampToValueAtTime(0, t + 1.5);
      s.connect(bp); bp.connect(g); g.connect(S.bus.sfx); s.start(t, Math.random(), 1.6);
      tone(1318.5, t + 1.35, 1.6, .018);
    },
    tick(t) { burst(t, 3600, 5, .045, .018); tone(1180, t, .04, .01); },
    train_go(t) {
      const s = S.ctx.createBufferSource(); s.buffer = S.noise.brown; const lp = S.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160;
      const g = S.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + 2.2); g.gain.linearRampToValueAtTime(0, t + 4.2);
      s.connect(lp); lp.connect(g); g.connect(S.bus.sfx); s.start(t, 0, 4.4);
      [1.3, 1.62, 2.5, 2.8, 3.4, 3.66].forEach(d => burst(t + d, 240, 2.2, .16, .07));
    },
  };
  function sfx(name) { if (!S.ok || !SFX[name]) return; try { SFX[name](S.ctx.currentTime + .01); } catch (e) {} }

  /* ---------- music: a short motif, played rarely ---------- */
  function piano(f, t, dur, peak) {
    const ctx = S.ctx, g = ctx.createGain(); env(g, t, .006, peak, dur);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    for (const [m, a, ty] of [[1, 1, 'sine'], [2, .28, 'sine'], [3, .08, 'sine'], [1, .18, 'triangle']]) { const o = ctx.createOscillator(); o.type = ty; o.frequency.value = f * m; o.detune.value = (Math.random() - .5) * 4; const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + .1); }
    lp.connect(g); g.connect(S.bus.music); g.connect(S.verb.input);
  }
  const N = { D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440, B4: 493.88, D5: 587.33, A3: 220, D3: 146.83, Fs3: 185, B3: 246.94 };
  const MUSIC = {
    theme: [[0, 'A4', 1.2], [.9, 'Fs4', 1.2], [1.8, 'E4', 1.2], [2.7, 'D4', 3], [2.7, 'D3', 4, .5], [4.8, 'D4', 1.2], [5.6, 'E4', 1.2], [6.4, 'Fs4', 1.2], [7.2, 'A4', 1.4], [8.1, 'B4', 3.4], [8.1, 'B3', 4, .4], [10.6, 'A4', 1.2], [11.5, 'Fs4', 1.2], [12.4, 'E4', 1.4], [13.4, 'D4', 5], [13.4, 'A3', 5, .4], [13.4, 'D3', 6, .5]],
    frag: [[0, 'A4', 1.2], [.9, 'Fs4', 1.2], [1.8, 'E4', 1.4], [2.8, 'D4', 4], [2.8, 'D3', 5, .4]],
    note: [[0, 'D4', 5], [0, 'D3', 6, .45]],
  };
  function music(name) {
    if (!S.ok || !MUSIC[name]) return;
    const t0 = S.ctx.currentTime + .1;
    for (const [at, n, d, a] of MUSIC[name]) piano(N[n], t0 + at, d, .16 * (a || 1));
  }

  function hush(on) { S.hushed = !!on; applyVol(.5); }
  function silence() {
    if (!S.ok) return;
    const now = S.ctx.currentTime;
    for (const k in S.layers) for (const l of S.layers[k]) { l.out.gain.cancelScheduledValues(now); l.out.gain.setTargetAtTime(0, now, .06); }
    S.cur = 'silence';
  }

  root.TADAIMA_AUDIO = {
    init, amb, sfx, music, hush, silence,
    get ready() { return S.ok; },
    setVol(v) { Object.assign(S.vol, v); applyVol(); },
    setMuted(m) { S.muted = !!m; applyVol(); },
    get vol() { return { ...S.vol }; }, get muted() { return S.muted; },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
