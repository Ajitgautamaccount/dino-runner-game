// Background sound that follows the scenery. Everything is synthesised here (no audio files):
// each place has its own ambience (wind, birds, waves, crickets ...) and its own short original tune.
// Loads after the page's own script and replaces its startBGM / stopBGM.
(function () {
  const PLACES = ['meadow', 'desert', 'snow', 'sunset', 'ocean', 'autumn'];
  const FADE = 2.2;          // seconds to cross-fade between places
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note number to frequency

  let master = null, noise = null, timer = null, scene = null, running = false;

  // ---------- building blocks ----------
  function setup() {
    if (master) return;
    const a = audioCtx, squash = a.createDynamicsCompressor();
    squash.threshold.value = -16; squash.ratio.value = 5;
    master = a.createGain(); master.gain.value = 0;
    master.connect(squash); squash.connect(a.destination);
    const n = a.sampleRate * 4, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const f = Math.floor(a.sampleRate * .1);          // blend the ends so the loop has no click
    for (let i = 0; i < f; i++) { const u = i / f; d[i] = d[i] * Math.sqrt(u) + d[n - f + i] * Math.sqrt(1 - u); }
    noise = a.createBuffer(1, n - f, a.sampleRate);
    noise.getChannelData(0).set(d.subarray(0, n - f));
  }
  function env(g, t, vol, attack, dur) {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.setTargetAtTime(0, t + attack, Math.max(.01, (dur - attack) / 4));
  }
  // one note; `slide` is the frequency it glides to, `wob` a vibrato [rate, depth in Hz]
  function tone(out, type, f, t, dur, vol, attack, slide, wob) {
    const a = audioCtx, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur * .8);
    if (wob) {
      const l = a.createOscillator(), lg = a.createGain();
      l.frequency.value = wob[0]; lg.gain.value = wob[1];
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .1);
    }
    env(g, t, vol, attack || .008, dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .1);
  }
  // a short burst of filtered noise
  function hiss(out, type, f, q, t, dur, vol, attack, to) {
    const a = audioCtx, s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; s.loop = true;
    b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + dur);
    env(g, t, vol, attack || .01, dur);
    s.connect(b); b.connect(g); g.connect(out); s.start(t, rnd(0, 3)); s.stop(t + dur + .1);
  }
  // endless filtered noise that slowly swells: wind, surf, leaves
  function bed(s, type, f, q, vol, rate, swell, sweep) {
    const a = audioCtx, n = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(),
      l = a.createOscillator(), lg = a.createGain(), lf = a.createGain();
    n.buffer = noise; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.value = vol; l.frequency.value = rate; lg.gain.value = vol * swell; lf.gain.value = sweep || 0;
    l.connect(lg); lg.connect(g.gain); l.connect(lf); lf.connect(b.frequency);
    n.connect(b); b.connect(g); g.connect(s.out);
    n.start(0, rnd(0, 3)); l.start(); s.endless.push(n, l);
  }

  // ---------- instruments ----------
  const PLAY = {
    pluck(o, f, t, d, v) { tone(o, 'triangle', f, t, d * 1.6, v, .005); tone(o, 'sine', f * 2, t, d * .7, v * .3, .004); },
    flute(o, f, t, d, v) { tone(o, 'sine', f, t, d * 1.5, v, .05, 0, [5, f * .006]); tone(o, 'sine', f * 2, t, d, v * .12, .05); },
    reed(o, f, t, d, v) { tone(o, 'triangle', f, t, d * 1.5, v * .8, .03, 0, [5.5, f * .010]); tone(o, 'sine', f * 3, t, d, v * .16, .03); },
    bell(o, f, t, d, v) { tone(o, 'sine', f, t, d * 5, v * .8, .003); tone(o, 'sine', f * 2.76, t, d * 2, v * .25, .002); },
    mallet(o, f, t, d, v) { tone(o, 'sine', f, t, d * 1.8, v, .003); tone(o, 'sine', f * 4, t, d * .4, v * .22, .002); }
  };

  // ---------- small sounds of each place ----------
  const FX = {
    bird(o, t) {
      const f = rnd(2300, 3700), n = 2 + Math.floor(rnd(0, 4)), up = Math.random() < .5;
      for (let i = 0; i < n; i++) tone(o, 'sine', f * (up ? 1 : 1.3), t + i * .13, .1, .05, .012, f * (up ? 1.35 : .95));
    },
    gull(o, t) {
      const f = rnd(950, 1200);
      for (let i = 0; i < 3; i++) tone(o, 'triangle', f * 1.35, t + i * .34, .32, .035, .03, f * .8, [28, 35]);
    },
    wave(o, t) { hiss(o, 'lowpass', 500, .4, t, 5.2, .30, 1.7, 1900); hiss(o, 'highpass', 2600, .3, t + 1.5, 3.2, .05, .5); },
    gust(o, t) { hiss(o, 'bandpass', 320, 2.2, t, 4.5, .30, 1.8, 720); },
    icy(o, t) { hiss(o, 'bandpass', 700, 5, t, 4.2, .26, 1.7, 1350); },
    sleigh(o, t) { for (let i = 0; i < 4; i++) for (const f of [4200, 5650, 6900]) tone(o, 'sine', f, t + i * .26, .16, .009, .002); },
    cricket(o, t) { const f = rnd(4000, 4500); for (let i = 0; i < 3; i++) tone(o, 'sine', f, t + i * .062, .05, .022, .008); },
    leaves(o, t) {
      const n = 5 + Math.floor(rnd(0, 7));
      for (let i = 0; i < n; i++) hiss(o, 'bandpass', rnd(2200, 5200), 1.2, t + i * rnd(.05, .12), .09, rnd(.03, .09), .008);
    },
    crow(o, t) { for (let i = 0; i < 2; i++) { tone(o, 'sawtooth', 560, t + i * .42, .26, .018, .02, 430, [55, 60]); } },
    owl(o, t) { tone(o, 'sine', 390, t, .28, .07, .05, 370); tone(o, 'sine', 370, t + .55, .7, .08, .09, 335, [6, 4]); },
    hawk(o, t) { tone(o, 'triangle', 2500, t, 1.1, .022, .04, 1500, [18, 40]); }
  };

  // ---------- places ----------
  // tune: 32 eighth notes (MIDI numbers, 0 = rest); chords: one per 8 notes, played softly as [bass, fifth or third, ...]
  const SCENES = {
    meadow: { bpm: 132, play: 'pluck', vol: .10,
      beds: s => { bed(s, 'lowpass', 520, .3, .05, .11, .5, 160); },
      fx: [['bird', 1.2, 3.4], ['bird', 3, 7]],
      tune: [67,0,71,74, 76,74,71,0, 72,0,76,79, 76,0,74,0, 71,0,74,79, 78,74,71,0, 72,74,76,72, 69,0,74,0],
      chords: [[43, 59, 62], [48, 64, 67], [47, 62, 66], [50, 57, 66]] },
    desert: { bpm: 104, play: 'reed', vol: .085,
      beds: s => { bed(s, 'bandpass', 430, .9, .16, .07, .7, 190); bed(s, 'highpass', 5200, .3, .008, .19, .9); },
      fx: [['gust', 5, 10], ['hawk', 11, 20]],
      tune: [62,0,0,63, 66,0,67,66, 63,0,62,0, 0,0,57,60, 62,0,66,0, 69,70,69,66, 67,66,63,0, 62,0,0,0],
      chords: [[38, 50, 57], [39, 51, 58], [38, 50, 57], [36, 48, 55]] },
    snow: { bpm: 96, play: 'bell', vol: .075,
      beds: s => { bed(s, 'bandpass', 900, 1.6, .10, .09, .7, 330); },
      fx: [['icy', 5, 9], ['sleigh', 4, 9]],
      tune: [76,0,83,0, 81,0,78,0, 76,0,73,0, 74,0,0,0, 73,0,81,0, 80,0,76,0, 74,0,78,0, 76,0,0,0],
      chords: [[45, 61, 64], [50, 62, 66], [42, 57, 61], [40, 56, 59]] },
    sunset: { bpm: 100, play: 'flute', vol: .085,
      beds: s => { bed(s, 'lowpass', 380, .3, .06, .08, .5, 90); },
      fx: [['cricket', .7, 1.5], ['bird', 7, 14]],
      tune: [69,0,72,0, 76,0,74,72, 71,0,0,67, 69,0,0,0, 65,0,69,0, 74,0,72,69, 67,0,71,0, 72,0,0,0],
      chords: [[45, 60, 64], [43, 59, 62], [41, 57, 60], [48, 55, 64]] },
    ocean: { bpm: 116, play: 'mallet', vol: .10,
      beds: s => { bed(s, 'lowpass', 700, .3, .11, .10, .6, 220); },
      fx: [['wave', 4, 6.5], ['gull', 6, 13]],
      tune: [72,0,76,0, 79,76,0,77, 0,74,0,77, 81,0,79,0, 76,0,72,0, 74,76,0,79, 0,77,74,71, 72,0,0,0],
      chords: [[48, 64, 67], [41, 60, 65], [45, 60, 64], [43, 59, 65]] },
    autumn: { bpm: 112, play: 'pluck', vol: .095,
      beds: s => { bed(s, 'bandpass', 1700, .5, .035, .13, .8, 500); bed(s, 'lowpass', 420, .3, .05, .07, .5, 120); },
      fx: [['leaves', 1.2, 3.2], ['crow', 9, 18]],
      tune: [64,0,67,71, 69,0,67,0, 66,0,69,74, 71,0,0,0, 72,0,71,69, 67,0,64,0, 66,67,69,66, 64,0,0,0],
      chords: [[40, 55, 59], [38, 57, 62], [36, 55, 64], [47, 54, 63]] },
    night: { bpm: 80, play: 'bell', vol: .06,
      beds: s => { bed(s, 'lowpass', 300, .3, .07, .06, .5, 80); },
      fx: [['cricket', .5, 1.1], ['cricket', .8, 1.9], ['owl', 7, 14]],
      tune: [69,0,0,0, 76,0,0,0, 72,0,74,0, 71,0,0,0, 69,0,0,0, 67,0,72,0, 64,0,0,0, 0,0,0,0],
      chords: [[45, 57, 64], [41, 57, 60], [38, 53, 60], [40, 56, 59]] }
  };

  const placeNow = () => nightMode ? 'night'
    : PLACES[biomeTo !== biomeFrom && biomeBlend > .5 ? biomeTo : biomeFrom] || 'meadow';

  function enter(name) {
    const t = audioCtx.currentTime, out = audioCtx.createGain(), def = SCENES[name];
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + FADE);
    out.connect(master);
    scene = { name, def, out, endless: [], pos: 0, next: t + .15, fx: def.fx.map(f => ({ f, at: t + rnd(.2, f[2] * .6) })) };
    def.beds(scene);
  }
  function leave(s, time) {
    const t = audioCtx.currentTime, g = s.out.gain;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + time);
    s.endless.forEach(n => n.stop(t + time + .05));
    setTimeout(() => s.out.disconnect(), (time + .3) * 1000);
  }

  // runs a few times a second and schedules everything due in the next moment
  function tick() {
    if (!running) return;
    if (!soundOn || gameState !== 'playing') { stopBGM(); return; }
    if (audioCtx.state !== 'running') return;
    const a = audioCtx, t = a.currentTime, name = placeNow();
    master.gain.setTargetAtTime(volume / 10 * 1.5, t, .06);
    if (!scene || scene.name !== name) { if (scene) leave(scene, FADE); enter(name); }
    const s = scene, d = s.def, beat = 30 / d.bpm;
    if (s.next < t) s.next = t + .05;      // the page was asleep: carry on from here
    while (s.next < t + .35) {
      const i = s.pos % 32, n = d.tune[i], c = d.chords[i >> 3];
      if (n) PLAY[d.play](s.out, hz(n), s.next, beat * (d.tune[(i + 1) % 32] ? 1 : 1.9), d.vol);
      if (i % 8 === 0) tone(s.out, 'triangle', hz(c[0]), s.next, beat * 6, .10, .02);
      if (i % 8 === 4) tone(s.out, 'triangle', hz(c[0]), s.next, beat * 3, .06, .02);
      if (i % 4 === 2) for (const m of c.slice(1)) tone(s.out, 'sine', hz(m), s.next, beat * 3, .030, .03);
      s.pos++; s.next += beat;
    }
    for (const e of s.fx) if (t > e.at) { FX[e.f[0]](s.out, t + .03); e.at = t + rnd(e.f[1], e.f[2]); }
  }

  startBGM = function () {
    if (!audioCtx || !soundOn || running) return;
    setup();
    running = true;
    if (audioCtx.state === 'suspended' && !document.hidden) audioCtx.resume();
    timer = setInterval(tick, 100);
    tick();
  };
  stopBGM = function () {
    if (!running) return;
    running = false;
    clearInterval(timer); timer = null;
    if (scene) { leave(scene, .4); scene = null; }
  };
  // quiet while the game is in the background
  document.addEventListener('visibilitychange', () => {
    if (!audioCtx) return;
    if (document.hidden) audioCtx.suspend(); else audioCtx.resume();
  });
  // for tests: which place is sounding, and the node to listen to
  window.gameSound = { get place() { return scene && scene.name; }, get out() { return master; }, places: Object.keys(SCENES) };
  // sound may already be on if the player was quick
  if (soundOn && gameState === 'playing') startBGM();
})();
