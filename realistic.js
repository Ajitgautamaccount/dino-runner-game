// Realistic renderer. Loaded after the game script and only replaces how the game is drawn:
// rules, physics, scoring and controls are untouched. If the artwork cannot be loaded,
// the original drawing code keeps running.
(() => {
  'use strict';
  const origDraw = draw;
  const NAMES = ['meadow', 'desert', 'snow', 'sunset', 'ocean', 'autumn'];
  const LAYERS = ['sky', 'far', 'hills', 'trees', 'road'];
  const LANE = 14;            // visual only: puts characters, birds and vehicles in one lane
  const FONT = '-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  const born = performance.now();
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------- artwork ----------
  // Each piece of art is { day, night }; night is a darkened copy made when first needed.
  const pending = new Set();
  function load(name, tint) {
    const art = { day: null, night: null, tint };
    const img = new Image();
    const get = tries => {
      img.onload = () => {
        const done = () => { art.day = img; };
        img.decode ? img.decode().then(done, done) : done();
      };
      img.onerror = () => { if (tries) setTimeout(() => get(tries - 1), 1500); };
      img.src = 'assets/' + name + '.webp' + (tries < 3 ? '?r=' + tries : '');
    };
    get(3);
    return art;
  }
  function nightOf(art) {
    if (art.night) return true;
    if (art.day && !art.baking) pending.add(art);
    return false;
  }
  // Darkening runs in a worker so the game never pauses for it.
  let worker = null, nextBake = 0;
  const fresh = [];    // night copies not yet drawn
  const jobs = {};
  function darken(src, tint, c, x) {
    const w = c.width, h = c.height;
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = tint;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(src, 0, 0);
  }
  try {
    if (window.OffscreenCanvas && OffscreenCanvas.prototype.convertToBlob) {
      const code = darken + `;onmessage = async e => {
        const { url, tint } = e.data;
        try {
          const r = await fetch(url);
          if (!r.ok) throw 0;
          const b = await createImageBitmap(await r.blob());
          const c = new OffscreenCanvas(b.width, b.height);
          darken(b, tint, c, c.getContext('2d', { willReadFrequently: true }));
          postMessage({ url, blob: await c.convertToBlob({ type: 'image/webp', quality: .92 }) });
        } catch (_) { postMessage({ url }); }
      };`;
      worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      worker.onmessage = e => { const j = jobs[e.data.url]; delete jobs[e.data.url]; if (j) j(e.data.blob); };
      worker.onerror = () => { worker = null; for (const u in jobs) { jobs[u](); delete jobs[u]; } };
    }
  } catch (_) { worker = null; }

  function bakeHere(art, finish) {
    const c = mk(art.day.naturalWidth, art.day.naturalHeight);
    darken(art.day, art.tint, c, c.getContext('2d'));
    c.toBlob(blob => finish(blob, c), 'image/webp', .92);
  }
  // The result is kept as a real image: browsers hold those on the graphics card, while a
  // canvas or bitmap of this size is sent again for every frame (night ran at 20 fps).
  function bakeOneNight() {
    if (performance.now() < nextBake) return;
    for (const art of pending) {
      pending.delete(art);
      if (art.night || art.baking || !art.day) continue;
      art.baking = true; nextBake = Infinity;     // one at a time, with a pause between
      const done = pic => { art.night = pic; fresh.push(art); nextBake = performance.now() + 60; };
      const finish = (blob, c) => {
        if (!blob) return done(c);
        const img = new Image(), url = URL.createObjectURL(blob);
        const ok = () => { done(img); URL.revokeObjectURL(url); };
        img.onload = () => { img.decode ? img.decode().then(ok, ok) : ok(); };
        img.onerror = () => c ? done(c) : bakeHere(art, finish);
        img.src = url;
      };
      if (worker) {
        jobs[art.day.src] = blob => blob ? finish(blob) : bakeHere(art, finish);
        worker.postMessage({ url: art.day.src, tint: art.tint });
      } else bakeHere(art, finish);
      return;
    }
  }

  const sprites = {
    trex: load('trex', '#8796c4'), snake: load('snake', '#8796c4'),
    birds: load('birds', '#6f7eae'), cars: load('cars', '#59679a')
  };
  // the other runners, by the character id the page uses: sheet, cell width, left edge on screen.
  // Each is loaded when it is chosen, the rest quietly once the game is up.
  const RUNNERS = { bluey: ['puppy', 320, -77], peppa: ['piglet', 320, -77], mario: ['runner', 280, -71],
    spidey: ['hero', 280, -70], nb2: ['two', 280, -69], nb21: ['twentyone', 280, -71] };
  const runnerArt = id => sprites2[id] || (sprites2[id] = load(RUNNERS[id][0], '#8796c4'));
  const sprites2 = {};
  // one file per vehicle: as one big sheet it crowded the other pictures out of the browser's memory
  const wheels = [0, 1, 2, 3, 4, 5, 6, 7].map(v => load('wheels-' + v, '#59679a'));
  const nightSky = load('sky-night');
  const TINTS = { far: '#26345e', hills: '#2a3860', trees: '#2c3a60', road: '#3c4a74' };
  const sets = {};
  function biomeSet(i) {
    if (!sets[i]) {
      sets[i] = {};
      LAYERS.forEach(l => { sets[i][l] = load(l + '-' + NAMES[i], TINTS[l]); });
    }
    return sets[i];
  }
  const setReady = i => LAYERS.every(l => biomeSet(i)[l].day);
  const spritesReady = () => Object.values(sprites).every(a => a.day);

  // ---------- internal resolution ----------
  // The game world stays W x H; only the number of pixels behind it changes.
  let k = 1, maxK = 2, gaps = [], lastT = 0;
  function resize() {
    const r = canvas.getBoundingClientRect();
    const want = Math.min(maxK, clamp(Math.ceil((r.width * (window.devicePixelRatio || 1) / W) * 4) / 4, 1, 2));
    if (canvas.width !== Math.round(W * want)) {
      if (!canvas.style.width && canvas.id === 'game') canvas.style.width = W + 'px';
      canvas.width = Math.round(W * want);
      canvas.height = Math.round(H * want);
    }
    k = want;
  }
  function watchSpeed(now) {
    const gap = now - lastT;
    lastT = now;
    if (gap <= 0 || gap > 200) return;
    gaps.push(gap);
    if (gaps.length < 90) return;
    gaps.sort((a, b) => a - b);
    if (gaps[60] > 22 && maxK > 1) { maxK = Math.max(1, Math.min(k, maxK) - 0.25); resize(); }
    gaps = [];
  }
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 150); });

  // ---------- small pre-rendered effects ----------
  function soft(w, h, stops) {
    const c = mk(w, h), x = c.getContext('2d');
    x.scale(w / 2, h / 2);
    const g = x.createRadialGradient(1, 1, 0, 1, 1, 1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    x.fillStyle = g;
    x.fillRect(0, 0, 2, 2);
    return c;
  }
  const FX = {
    shadow: soft(128, 32, [[0, 'rgba(8,10,20,.75)'], [.45, 'rgba(8,10,20,.45)'], [1, 'rgba(8,10,20,0)']]),
    white: soft(32, 32, [[0, 'rgba(255,255,255,1)'], [.4, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]),
    pollen: soft(32, 32, [[0, 'rgba(255,248,205,1)'], [.35, 'rgba(255,240,180,.5)'], [1, 'rgba(255,240,180,0)']]),
    sand: soft(32, 32, [[0, 'rgba(226,188,132,.9)'], [.5, 'rgba(226,188,132,.4)'], [1, 'rgba(226,188,132,0)']]),
    fly: soft(48, 48, [[0, 'rgba(250,255,190,1)'], [.15, 'rgba(215,255,110,.85)'], [.45, 'rgba(170,235,60,.2)'], [1, 'rgba(170,235,60,0)']]),
    dust: soft(64, 64, [[0, 'rgba(205,195,180,.55)'], [.5, 'rgba(205,195,180,.25)'], [1, 'rgba(205,195,180,0)']]),
    snowdust: soft(64, 64, [[0, 'rgba(250,252,255,.8)'], [.5, 'rgba(250,252,255,.35)'], [1, 'rgba(250,252,255,0)']]),
    red: soft(64, 64, [[0, 'rgba(255,190,180,1)'], [.12, 'rgba(255,50,40,.9)'], [.4, 'rgba(255,30,20,.28)'], [1, 'rgba(255,30,20,0)']]),
    blue: soft(64, 64, [[0, 'rgba(200,225,255,1)'], [.12, 'rgba(50,120,255,.9)'], [.4, 'rgba(30,90,255,.28)'], [1, 'rgba(30,90,255,0)']]),
    lamp: soft(64, 64, [[0, 'rgba(255,255,240,1)'], [.14, 'rgba(255,246,205,.85)'], [.4, 'rgba(255,238,180,.22)'], [1, 'rgba(255,238,180,0)']])
  };
  const beam = (() => {           // headlight cone, pointing left
    const c = mk(230, 70), x = c.getContext('2d');
    const g = x.createLinearGradient(230, 0, 0, 0);
    g.addColorStop(0, 'rgba(255,244,200,.62)');
    g.addColorStop(.35, 'rgba(255,240,190,.24)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    x.fillStyle = g;
    for (let i = 0; i < 8; i++) {
      x.globalAlpha = .2;
      x.beginPath();
      x.moveTo(230, 22 - i * .5); x.lineTo(0, 24 - i * 3); x.lineTo(0, 42 + i * 4); x.lineTo(230, 28 + i * .5);
      x.fill();
    }
    return c;
  })();
  const vignette = (() => {
    const c = mk(585, 273), x = c.getContext('2d');
    x.scale(585 / 2, 273 / 2);
    const g = x.createRadialGradient(1, .95, .75, 1, .95, 1.5);
    g.addColorStop(0, 'rgba(10,12,30,0)');
    g.addColorStop(1, 'rgba(10,12,30,.26)');
    x.fillStyle = g;
    x.fillRect(0, 0, 2, 2);
    return c;
  })();
  const glow = (img, x, y, r, a) => { ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); };

  // ---------- state for the picture ----------
  let world = 0, lastOff = groundOffset, step = 0, nightT = 0, prevNow = born, dt = .016, now = born;
  let shown = [], seen = new WeakMap(), puffs = [], motes = [], phase = 0, airborne = false, stepDist = 0;

  function blendInfo() {
    let a = biomeFrom, b = biomeTo, t = biomeBlend;
    if (a === b) t = 0;
    if (t > 0 && !setReady(b)) t = 0;
    return { a, b, t };
  }
  // draws one piece of art by day, night, or in between
  function art(a, sx, sy, sw, sh, dx, dy, dw, dh, alpha) {
    a.zoom = dw / sw;
    const n = a.night ? nightT : 0;
    if (n < 1) { ctx.globalAlpha = alpha; ctx.drawImage(a.day, sx, sy, sw, sh, dx, dy, dw, dh); }
    if (n > 0) { ctx.globalAlpha = alpha * n; ctx.drawImage(a.night, sx, sy, sw, sh, dx, dy, dw, dh); }
  }
  // a wide tileable strip; only the visible part is drawn
  function strip(a, scroll, width, y, h, alpha) {
    if (alpha <= 0 || !a.day) return;
    const iw = a.day.naturalWidth, ih = a.day.naturalHeight, r = iw / width;
    let s = ((scroll % width) + width) % width, x = 0;
    while (x < W) {
      const w = Math.min(width - s, W - x);
      if (w < .5) { s = 0; x += w; continue; }
      art(a, s * r, 0, w * r, ih, x, y, w + .5, h, alpha);
      x += w; s = 0;
    }
  }
  function layer(name, bi, scroll, width, y, h) {
    strip(biomeSet(bi.a)[name], scroll, width, y, h, bi.t > 0 ? Math.min(1, 2 - 2 * bi.t) : 1);
    if (bi.t > 0) strip(biomeSet(bi.b)[name], scroll, width, y, h, Math.min(1, 2 * bi.t));
  }

  function drawSkyR(bi) {
    const s = world * .02 + (now - born) * .0025;
    ctx.globalAlpha = 1;
    if (nightT < 1) {
      strip(biomeSet(bi.a).sky, s, 2048, 0, 456, 1);
      if (bi.t > 0) strip(biomeSet(bi.b).sky, s, 2048, 0, 456, bi.t);
    }
    if (nightT > 0 && nightSky.day) strip(nightSky, s * .5, 2048, 0, 456, nightT);
  }

  // Trees keep the look of the place where they appeared, and glide fully off the screen.
  function drawTreesR(bi) {
    const live = new Set(bgTrees);
    for (const t of bgTrees) if (!seen.has(t)) {
      seen.set(t, 1);
      const r = Math.random();
      shown.push({ t, x: t.x, b: bi.t > r ? bi.b : bi.a, v: t.type % 3, s: .43 + (t.type * 37 % 7) * .025 });
    }
    for (const o of shown) o.x = live.has(o.t) ? o.t.x : o.x - step * .5;
    shown = shown.filter(o => o.x > -180);
    for (const o of shown) {
      const a = biomeSet(o.b).trees;
      if (!a.day) continue;
      const w = 360 * o.s, h = 440 * o.s, x = o.x + 90;
      ctx.globalAlpha = .5 * (1 - nightT * .5);
      ctx.drawImage(FX.shadow, x - w * .42, ROAD_TOP - 6, w * .84, 13);
      art(a, o.v * 360, 0, 360, 440, x - w / 2, ROAD_TOP + 4 - h, w, h, 1);
    }
  }

  const BIRD_ROW = { robin: 0, bluejay: 1, parrot: 2, eagle: 3, crow: 4, flamingo: 5 };
  function drawBirdR(o) {
    const row = BIRD_ROW[o.btype] || 0, big = o.btype === 'eagle';
    const w = big ? 158 : row === 5 ? 138 : 146, h = w * 188 / 240;
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2 + 10;
    const f = Math.floor(now / (big ? 85 : 58) + o.y) % 8;
    ctx.globalAlpha = .34 * (1 - nightT * .5);
    ctx.drawImage(FX.shadow, cx - 32, CAR_GROUND - 9, 64, 11);
    art(sprites.birds, f * 240, row * 188, 240, 188, cx - w / 2, cy - h / 2, w, h, 1);
  }

  const CAR_ROW = { car: 0, suv: 1, bus: 2, truck: 3 };
  const SPECIAL = { police: 0, ferrari: 1, firetruck: 2, firebrigade: 3 };
  // [left, top, right] of the visible vehicle inside its 312 x 166 cell
  const CAR_BOX = { car: [56, 66, 257], suv: [53, 46, 260], bus: [15, 13, 291], truck: [19, 23, 287],
    police: [56, 59, 257], ferrari: [45, 84, 266], firetruck: [17, 38, 291], firebrigade: [17, 11, 291] };
  const WHEEL_ROW = { car: 0, suv: 1, police: 2, ferrari: 3, bus: 4, truck: 5, firetruck: 6, firebrigade: 7 };
  let turn = 0;
  function carPlace(o) {
    const b = CAR_BOX[o.vtype] || CAR_BOX.car, q = 120 / 312;
    const x = o.x + o.w / 2 - (b[0] + b[2]) / 2 * q;
    const bounce = Math.sin(world * .09 + o.w) * .5;
    return { x, y: CAR_GROUND - 58.4 + bounce, l: x + b[0] * q, r: x + b[2] * q, t: CAR_GROUND - (152 - b[1]) * q };
  }
  function drawCarR(o) {
    const p = carPlace(o);
    let row = CAR_ROW[o.vtype], col = 0;
    if (row === undefined) { row = 4; col = SPECIAL[o.vtype] || 0; }
    else col = Math.max(0, CAR_COLORS.indexOf(o.color));
    ctx.globalAlpha = .9;
    ctx.drawImage(FX.shadow, p.l - 8, CAR_GROUND - 7, p.r - p.l + 18, 13);
    art(sprites.cars, col * 312, row * 166, 312, 166, p.x, p.y, 120, 64, 1);
    const spin = wheels[WHEEL_ROW[o.vtype] || 0];
    if (spin.day) {   // 24 steps for a full turn, two lines of 12; just the strip with the wheels
      const w = Math.floor(turn) % 24, y = 64 / 166;
      art(spin, w % 12 * 312, w > 11 ? 66 : 0, 312, 66, p.x, p.y + 100 * y, 120, 66 * y, 1);
    }
  }
  function drawCarLights(o) {
    const p = carPlace(o), low = o.vtype === 'bus' || o.vtype === 'truck' || o.vtype[0] === 'f' && o.vtype !== 'ferrari';
    const ly = CAR_GROUND - (low ? 17 : 19);
    ctx.globalCompositeOperation = 'lighter';
    if (nightT > 0) {
      ctx.globalAlpha = nightT;
      ctx.drawImage(beam, p.l - 224, ly - 25, 230, 70);
      glow(FX.lamp, p.l + 4, ly, 17, nightT * .95);
      glow(FX.red, p.r - 3, ly - 3, 13, nightT * .8);
    }
    if (o.vtype === 'police' || o.vtype === 'firetruck' || o.vtype === 'firebrigade') {
      const on = Math.floor(now / 170) % 2, a = .75 + nightT * .25, r = 17 + nightT * 12;
      const x = o.vtype === 'police' ? (p.l + p.r) / 2 + 2 : p.l + (p.r - p.l) * .2;
      glow(on ? FX.red : FX.blue, x + (on ? -5 : 5), p.t + 2, r, a);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- characters ----------
  const ducked = () => dino.h < CHAR_SIZES[currentChar].h * .9;
  // 12 running, 4 standing, 1 jumping, 8 ducking
  function pose() {
    const d = dino, duck = ducked();
    let f;
    if (gameState === 'idle') { const i = Math.floor(now / 260) % 6; f = 12 + (i > 3 ? 6 - i : i); }
    else if (!d.onGround) f = 16;
    else if (duck) f = 17 + Math.floor(phase * 8) % 8;
    else f = Math.floor(phase * 12) % 12;
    return f;
  }
  function runnerR(a) {
    const d = dino, f = pose(), [, w, left] = RUNNERS[currentChar];
    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y + d.h + LANE);
    if (!d.onGround) { ctx.translate(0, -45); ctx.rotate(clamp(d.vy * .008, -.12, .12)); ctx.translate(0, 45); }
    art(a, f % 5 * w, Math.floor(f / 5) * 250, w, 250, left, d.onGround ? -118.5 : -114, w / 2, 125, ctx.globalAlpha);
    ctx.restore();
  }
  function rexR() {
    const d = dino, f = pose();
    ctx.save();
    ctx.translate(d.x + 15, d.y + d.h + LANE);
    if (!d.onGround) { ctx.translate(20, -45); ctx.rotate(clamp(d.vy * .009, -.13, .13)); ctx.translate(-20, 45); }
    art(sprites.trex, f % 5 * 400, Math.floor(f / 5) * 240, 400, 240, -98, d.onGround ? -116.5 : -112, 200, 120, ctx.globalAlpha);
    ctx.restore();
  }
  function snakeR() {
    const d = dino, duck = ducked();
    const f = Math.floor(gameState === 'idle' ? now / 190 : phase * 8) % 8;
    ctx.save();
    ctx.translate(d.x + d.w / 2, d.y + d.h + LANE);
    if (!d.onGround) ctx.rotate(clamp(d.vy * .014, -.2, .2));
    ctx.scale(duck ? 1.06 : 1, duck ? .72 : 1);
    art(sprites.snake, f % 4 * 300, Math.floor(f / 4) * 140, 300, 140, -72, -64, 150, 70, ctx.globalAlpha);
    ctx.restore();
  }

  function drawPlayer() {
    const d = dino, rex = currentChar === 'trex', up = Math.max(0, GROUND_Y - d.h - d.y);
    const sw = (rex ? 130 : d.w * 1.25) * Math.max(.45, 1 - up * .004), cx = d.x + (rex ? 22 : d.w / 2);
    ctx.globalAlpha = Math.max(.12, .8 - up * .005);
    ctx.drawImage(FX.shadow, cx - sw / 2, GROUND_Y + LANE - 7, sw, 14);
    ctx.globalAlpha = invincible ? .55 + .4 * Math.sin(now * .018) : 1;
    ctx.save();
    if (rex) rexR();
    else if (currentChar === 'snake') snakeR();
    else {
      const a = runnerArt(currentChar);
      if (a.day) runnerR(a); else { ctx.translate(0, LANE); drawDino(); }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------- dust and weather ----------
  function puff(x, y, n, power) {
    for (let i = 0; i < n && puffs.length < 40; i++) puffs.push({
      x: x + (Math.random() - .5) * 24, y, vx: (Math.random() - .5) * 70 * power, vy: -8 - Math.random() * 22 * power,
      r: 4 + Math.random() * 6, a: .5 + Math.random() * .3, t: 0, life: .45 + Math.random() * .4
    });
  }
  function dust(bi) {
    const d = dino;
    if (gameState === 'playing') {
      if (d.onGround) {
        stepDist += step;
        if (airborne) puff(d.x + d.w * .4, GROUND_Y + LANE - 2, 9, 1.3);
        else if (stepDist > 75) { stepDist = 0; puff(d.x + d.w * .3, GROUND_Y + LANE - 2, 1, .6); }
      }
      airborne = !d.onGround;
    }
    const img = NAMES[bi.t > .5 ? bi.b : bi.a] === 'snow' ? FX.snowdust : FX.dust;
    puffs = puffs.filter(p => (p.t += dt) < p.life);
    for (const p of puffs) {
      const u = p.t / p.life;
      p.x += p.vx * dt - step * .8; p.y += p.vy * dt;
      glow(img, p.x, p.y, p.r * (1 + u * 1.8), p.a * (1 - u) * (1 - nightT * .55));
    }
  }
  const LEAF = ['#c8501e', '#d98324', '#a8321c', '#e0a832', '#8a4a1e'];
  const KIND = { meadow: ['pollen', 26], desert: ['sand', 34], snow: ['white', 90], sunset: ['pollen', 24], ocean: ['white', 10], autumn: ['leaf', 24] };
  function newMote(kind, any) {
    const z = .4 + Math.random() * .6;
    return { kind, z, x: Math.random() * (W + 200) - 20, y: any ? Math.random() * 500 : kind === 'white' || kind === 'leaf' ? -12 : 120 + Math.random() * 360,
      p: Math.random() * 6.28, c: LEAF[Math.floor(Math.random() * 5)], a: any ? 1 : 0, out: false };
  }
  function weather(bi) {
    const place = NAMES[bi.t > .5 ? bi.b : bi.a];
    let [kind, count] = KIND[place];
    if (nightT > .6 && (place === 'meadow' || place === 'autumn' || place === 'sunset')) { kind = 'fly'; count = 22; }
    if (motes.length === 0) for (let i = 0; i < count; i++) motes.push(newMote(kind, true));
    let good = 0;
    for (const m of motes) { if (m.kind !== kind) m.out = true; else if (!m.out && ++good > count) m.out = true; }
    if (good < count && Math.random() < .5) motes.push(newMote(kind, kind !== 'white' && kind !== 'leaf' && true));
    motes = motes.filter(m => !(m.out && m.a <= 0));
    const s = now * .001;
    for (const m of motes) {
      m.a = clamp(m.a + (m.out ? -dt : dt) * 1.5, 0, 1);
      let vx = -8, vy = 0, r = 2, al = .7;
      if (m.kind === 'white') { vy = place === 'ocean' ? 6 : 42 + 50 * m.z; vx = -26 + Math.sin(s + m.p) * 16; r = 1.6 + 3 * m.z; al = place === 'ocean' ? .3 : .85; }
      else if (m.kind === 'leaf') { vy = 34 + 26 * m.z; vx = -34 + Math.sin(s * 1.6 + m.p) * 34; }
      else if (m.kind === 'sand') { vx = -95 - 120 * m.z; vy = Math.sin(s * 2 + m.p) * 8; r = 1.4 + 2.2 * m.z; al = .5; }
      else if (m.kind === 'fly') { vx = Math.sin(s * .7 + m.p) * 20; vy = Math.cos(s * .9 + m.p * 2) * 14; r = 9 * m.z + 4; al = Math.max(0, Math.sin(s * 1.7 + m.p * 3)); }
      else { vy = Math.sin(s + m.p) * 9; r = 1.6 + 2.4 * m.z; al = .6; }
      m.x += vx * dt - step * (.25 + .5 * m.z); m.y += vy * dt;
      if (m.x < -20) m.x += W + 40;
      if (m.x > W + 220) m.x = -10;
      if (m.y > 520) { m.y = -10; m.x = Math.random() * (W + 200); }
      if (m.kind === 'leaf') {
        const e = Math.sin(s * 3 * m.z + m.p);
        ctx.save();
        ctx.globalAlpha = m.a * .9 * (1 - nightT * .55);
        ctx.translate(m.x, m.y); ctx.rotate(s * 1.4 + m.p); ctx.scale(1, .25 + Math.abs(e) * .75);
        ctx.fillStyle = m.c;
        const q = 3 + 4 * m.z;
        ctx.beginPath(); ctx.moveTo(-q, 0); ctx.quadraticCurveTo(0, -q * .85, q, 0); ctx.quadraticCurveTo(0, q * .85, -q, 0); ctx.fill();
        ctx.restore();
      } else if (al > 0) glow(FX[m.kind], m.x, m.y, r, m.a * al * (m.kind === 'fly' ? 1 : 1 - nightT * .6));
    }
    ctx.globalAlpha = 1;
  }

  // ---------- screens ----------
  function box(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function panel(x, y, w, h) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 30 * k; ctx.shadowOffsetY = 10 * k;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(24,32,54,.80)'); g.addColorStop(1, 'rgba(12,17,32,.86)');
    ctx.fillStyle = g; box(x, y, w, h, 24); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2; box(x + .6, y + .6, w - 1.2, h - 1.2, 23.4); ctx.stroke();
  }
  function text(s, x, y, size, weight, color) {
    ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color; ctx.fillText(s, x, y);
  }
  function button(s, y, size) {
    ctx.font = '800 ' + size + 'px ' + FONT;
    const w = ctx.measureText(s).width + size * 2.2, h = size * 1.9, x = W / 2 - w / 2;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#ffcf5a'); g.addColorStop(1, '#f08a24');
    ctx.save();
    ctx.shadowColor = 'rgba(255,160,50,' + (.4 + .25 * Math.sin(now * .004)) + ')'; ctx.shadowBlur = 24 * k;
    ctx.fillStyle = g; box(x, y, w, h, h / 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#3a1c02'; ctx.fillText(s, W / 2, y + h / 2 + size * .36);
  }
  const mobilePage = canvas.id === 'gameCanvas';
  function startScreenR() {
    ctx.textAlign = 'center';
    panel(W / 2 - 250, 78, 500, 208);
    text('Hello Evanshi!', W / 2, 136, 44, '700', '#fff');
    button('START', 160, 32);
    text(mobilePage ? 'Tap to play!' : 'Press SPACE or tap to play!', W / 2, 260, 20, '500', 'rgba(255,255,255,.82)');
    ctx.textAlign = 'left';
  }
  function overScreenR() {
    ctx.fillStyle = 'rgba(8,10,24,.42)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    const cp = String(checkpoint).padStart(5, '0');
    panel(W / 2 - 290, 72, 580, checkpoint > 0 ? 286 : 256);
    text('GAME OVER', W / 2, 130, 50, '800', '#ff7b6b');
    text('Score: ' + String(Math.floor(score / 2)).padStart(5, '0'), W / 2, 174, 28, '600', '#fff');
    button('Try Again Evanshi!', 196, 28);
    if (checkpoint > 0) {
      text((mobilePage ? 'Tap' : 'SPACE / Tap') + ' = Restart from Checkpoint ' + cp, W / 2, 290, 20, '600', '#b6f5c0');
      text(mobilePage ? 'Double-tap = Restart from Beginning' : 'Press R = Restart from Beginning', W / 2, 326, 20, '600', '#ffd28a');
    } else text(mobilePage ? 'Tap to restart' : 'Press SPACE or tap to restart', W / 2, 292, 20, '500', 'rgba(255,255,255,.82)');
    ctx.textAlign = 'left';
  }

  // ---------- frame ----------
  function frame() {
    now = performance.now();
    dt = clamp((now - prevNow) / 1000, 0, .05); prevNow = now;
    watchSpeed(now);
    // groundOffset goes back to 0 on restart; the picture just carries on
    step = groundOffset - lastOff; lastOff = groundOffset;
    if (step < 0 || step > 60) { step = 0; shown = []; seen = new WeakMap(); }
    world += step;
    // kept below half a spoke per frame, otherwise the wheels would seem to roll backwards
    turn += Math.min(step * .13, 1);
    phase += step / (currentChar === 'snake' ? 90 : 100 + 8 * speed);

    const bi = blendInfo();
    // next place is loaded early, places left behind are released
    const next = biomeTo === biomeFrom ? (biomeFrom + 1) % 6 : biomeTo;
    biomeSet(next);
    for (const i in sets) if (+i !== biomeFrom && +i !== next && !shown.some(o => o.b === +i)) delete sets[i];

    const soon = nightMode || nightT > 0 || score % 1000 > 500;
    let nightReady = !!nightSky.day;
    if (soon) {
      const need = [sprites.cars, sprites.birds];
      if (sprites[currentChar]) need.push(sprites[currentChar]);
      need.push(...wheels.filter(a => a.day));
      if (RUNNERS[currentChar] && runnerArt(currentChar).day) need.push(runnerArt(currentChar));
      for (const l of LAYERS) if (l !== 'sky') { need.push(sets[bi.a][l]); if (sets[next][l].day) need.push(sets[next][l]); }
      for (const o of shown) need.push(biomeSet(o.b).trees);
      for (const a of need) if (!nightOf(a)) nightReady = false;
      bakeOneNight();
    }
    if (nightMode && (nightReady || nightT > 0)) nightT = Math.min(1, nightT + dt / 1.2);
    else if (!nightMode) nightT = Math.max(0, nightT - dt / 1.2);

    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // a speck of each new night copy, hidden behind the sky, gets it onto the graphics card
    // ahead of time instead of all of them in the first frame of the night
    const f = fresh.shift();
    if (f) ctx.drawImage(f.night, 0, 0, 8, 8, 0, 0, 8 * (f.zoom || 1), 8 * (f.zoom || 1));
    drawSkyR(bi);
    layer('far', bi, world * .08, 2048, ROAD_TOP - 60 - 320 + 60, 320);
    layer('hills', bi, world * .2, 2048, ROAD_TOP - 240 + 2, 240);
    drawTreesR(bi);
    layer('road', bi, world, 1024, 442, 104);
    obstacles.forEach(o => { if (o.type === 'car') drawCarR(o); });
    drawPlayer();
    dust(bi);
    obstacles.forEach(o => { if (o.type === 'car') drawCarLights(o); else if (o.type === 'bird') drawBirdR(o); });
    weather(bi);
    ctx.globalAlpha = 1;
    ctx.drawImage(vignette, 0, 0, W, H);
    if (gameState === 'playing' && !nightMode && !mobilePage) text(BIOMES[currentBiome].name, 14, 56, 14, '600', 'rgba(255,255,255,.6)');
    if (gameState === 'idle') startScreenR();
    else if (gameState === 'over') overScreenR();
    ctx.globalAlpha = 1;
  }

  let live = false;
  if (RUNNERS[currentChar]) runnerArt(currentChar);
  function waitingFrame() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#4f8fd0'); g.addColorStop(.8, '#d5e8f2'); g.addColorStop(1, '#8c9a86');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    now = performance.now();
    startScreenR();
  }
  draw = function () {
    if (!live) {
      biomeSet(biomeFrom);
      if (!spritesReady() || !setReady(biomeFrom)) {
        if (gameState === 'idle' && performance.now() - born < 4000) waitingFrame();
        else origDraw();
        return;
      }
      live = true;
      // only downloaded here; unpacking all of them would cost some 45 MB of memory
      setTimeout(() => { for (const id in RUNNERS) if (!sprites2[id]) new Image().src = 'assets/' + RUNNERS[id][0] + '.webp'; }, 1500);
      prevNow = lastT = performance.now(); lastOff = groundOffset;
      resize();
    }
    if (!setReady(biomeFrom)) {   // a place not loaded yet (very slow network)
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalAlpha = 1;
      lastOff = groundOffset;
      origDraw();
      return;
    }
    frame();
  };
  draw();
})();
