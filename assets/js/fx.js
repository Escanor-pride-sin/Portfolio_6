/* fx.js — portfolio engine. Basics always run; effects only when html.fx-on (see detect.js).
   Effects auto-disable (still page) if frame rate drops. */
(() => {
'use strict';
const root = document.documentElement, body = document.body;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = Math.random;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mk = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
const safe = f => { try { return f(); } catch (e) { console.warn('[fx]', e); } };
const FX = { dead: false, busy: false, quiet: false, p: 0, vel: 0, cleanups: [], page: [], hooks: [] };
let torchOn = false, setTorch = () => {};
const isOn = () => root.classList.contains('fx-on') && !FX.dead;

/* ================= basics (always) ================= */
const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();
document.addEventListener('click', e => {
  const mb = e.target.closest('.menu-btn');
  const nav = $('#navLinks');
  if (mb) { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); return; }
  if (nav && !e.target.closest('.nav-links')) nav.classList.remove('open');
  const bi = e.target.closest('.btn-info');
  if (bi) {
    $$('.info:not([hidden])').forEach(i => { i.hidden = true; i.parentElement.querySelector('.btn-info')?.setAttribute('aria-expanded', 'false'); });
    const c = bi.closest('.pcard'); $('.info', c).hidden = false; bi.setAttribute('aria-expanded', 'true'); return;
  }
  const bc = e.target.closest('.btn-close');
  if (bc) { const c = bc.closest('.pcard'); $('.info', c).hidden = true; $('.btn-info', c).setAttribute('aria-expanded', 'false'); $('.btn-info', c).focus(); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  $$('.info:not([hidden])').forEach(i => i.hidden = true);
  $('#navLinks')?.classList.remove('open');
  if (torchOn) setTorch(false);
});

if (!root.classList.contains('fx-on')) return;      // static / still page: stop here

/* ================= kill switch + FPS guard ================= */
function run(f) { safe(f); }
function kill() {
  if (FX.dead) return; FX.dead = true;
  root.classList.replace('fx-on', 'fx-static'); root.classList.remove('fx-lg', 'silk-on');
  FX.page.splice(0).forEach(run); FX.cleanups.splice(0).forEach(run);
}
(() => {
  let last = 0, n = 0, bad = 0, win = 0;
  const f = t => {
    if (FX.dead) return;
    const dt = t - last; last = t;
    if (!FX.quiet && !document.hidden && dt > 0 && dt < 250 && dt > 34) bad++;
    if (!FX.quiet && ++n === 120) { if (bad > 42) return kill(); n = bad = 0; if (++win === 6) return; }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
})();

/* ================= scroll state ================= */
let lastY = scrollY;
const prog = () => { const m = root.scrollHeight - innerHeight; return m > 8 ? clamp(scrollY / m, 0, 1) : 0; };
FX.p = prog();
const scrollSubs = [];
let sq = false;
addEventListener('scroll', () => {
  FX.vel += scrollY - lastY; lastY = scrollY; FX.p = prog();
  if (!sq) { sq = true; requestAnimationFrame(() => { sq = false; scrollSubs.forEach(f => f()); }); }
}, { passive: true });

/* ================= 7 · Sunset scroll ================= */
(() => {
  const sky = mk('div', 'fx-sky');
  sky.innerHTML = '<div class="day"></div><div class="dusk"></div><div class="night"></div><div class="stars"></div><div class="sun"></div><div class="moon"></div>';
  body.prepend(sky);
  const [, dusk, night, stars, sun, moon] = sky.children;
  const apply = () => {
    const p = FX.p, W = innerWidth, H = innerHeight;
    dusk.style.opacity = (Math.sin(Math.PI * clamp((p - .08) / .68, 0, 1)) * .95).toFixed(3);
    night.style.opacity = smooth(.42, .95, p).toFixed(3);
    stars.style.opacity = smooth(.6, .95, p).toFixed(3);
    const e = smooth(0, .85, p);
    sun.style.transform = `translate3d(${W * (.8 - .12 * p)}px,${H * lerp(.2, .96, e)}px,0) scale(${1 + .5 * p})`;
    sun.style.opacity = (1 - smooth(.72, .88, p)).toFixed(3);
    moon.style.transform = `translate3d(${W * .16}px,${H * .2}px,0)`;
    moon.style.opacity = smooth(.82, 1, p).toFixed(3);
  };
  apply(); scrollSubs.push(apply); addEventListener('resize', apply);
  FX.cleanups.push(() => { sky.remove(); scrollSubs.splice(scrollSubs.indexOf(apply), 1); });
})();

/* ================= 4 · Pour scroll (liquid fills the page) ================= */
(() => {
  const cv = mk('canvas', 'fx-liquid'); body.prepend(cv);
  const ctx = cv.getContext('2d'); let W, H;
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); addEventListener('resize', size);
  let lvl = 0, amp = 8, t = 0, last = performance.now(), raf;
  const wave = (base, a, k1, k2, s1, s2, c0, c1) => {
    const g = ctx.createLinearGradient(0, base - a, 0, H); g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) ctx.lineTo(x, base + Math.sin(x * k1 + t * s1) * a + Math.sin(x * k2 - t * s2) * a * .5);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  };
  const frame = now => {
    if (FX.dead) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(50, now - last); last = now; t += dt;
    FX.vel *= .92; lvl = lerp(lvl, FX.p * .9, .08);
    amp = lerp(amp, 7 + Math.min(34, Math.abs(FX.vel) * .8), .06);
    ctx.clearRect(0, 0, W, H); if (lvl < .004) return;
    const base = H * (1 - lvl);
    wave(base - 6, amp * .8, .011, .005, .0016, .0011, 'rgba(45,212,191,.20)', 'rgba(23,162,255,.12)');
    wave(base, amp, .008, .0036, .0013, .0019, 'rgba(87,177,90,.30)', 'rgba(19,160,82,.22)');
  };
  raf = requestAnimationFrame(frame);
  FX.cleanups.push(() => { cancelAnimationFrame(raf); cv.remove(); });
})();

/* ================= 5 · Pond ripple ================= */
(() => {
  const cv = mk('canvas', 'fx-ripple'); body.append(cv);
  const ctx = cv.getContext('2d'); let W, H;
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); addEventListener('resize', size);
  const rip = [], DUR = 1500; let lx = -1e3, ly = -1e3, running = false;
  const spawn = (x, y, big) => { rip.push({ x, y, t: performance.now(), r: big ? 230 : 140 }); if (rip.length > 14) rip.shift(); if (!running) { running = true; requestAnimationFrame(draw); } };
  const draw = now => {
    if (FX.dead) { running = false; return; }
    ctx.clearRect(0, 0, W, H);
    for (let i = rip.length - 1; i >= 0; i--) {
      const q = rip[i], k = (now - q.t) / DUR; if (k >= 1) { rip.splice(i, 1); continue; }
      const e = 1 - Math.pow(1 - k, 3);
      for (let j = 0; j < 3; j++) {
        const r = e * q.r - j * 14; if (r <= 0) continue;
        ctx.strokeStyle = `rgba(120,230,170,${((1 - k) * .3 * (1 - j * .3)).toFixed(3)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 6.2832); ctx.stroke();
      }
    }
    if (rip.length) requestAnimationFrame(draw); else { running = false; ctx.clearRect(0, 0, W, H); }
  };
  const mv = e => { if (Math.hypot(e.clientX - lx, e.clientY - ly) > 46) { lx = e.clientX; ly = e.clientY; spawn(lx, ly, false); } };
  const dn = e => spawn(e.clientX, e.clientY, true);
  addEventListener('pointermove', mv, { passive: true }); addEventListener('pointerdown', dn, { passive: true });
  FX.cleanups.push(() => { removeEventListener('pointermove', mv); removeEventListener('pointerdown', dn); rip.length = 0; cv.remove(); });
})();

/* ================= 3 · Flashlight mode (toggle) ================= */
(() => {
  const t = mk('div', 'fx-torch'); body.append(t);
  let x = innerWidth / 2, y = innerHeight / 2, q = false;
  const place = () => { q = false; t.style.transform = `translate3d(${x}px,${y}px,0)`; };
  place();
  const mv = e => { x = e.clientX; y = e.clientY; if (torchOn && !q) { q = true; requestAnimationFrame(place); } };
  addEventListener('pointermove', mv, { passive: true });
  setTorch = on => {
    torchOn = on; t.classList.toggle('on', on); place();
    $$('.fl-toggle').forEach(b => b.setAttribute('aria-pressed', on));
    try { sessionStorage.setItem('fx-torch', on ? '1' : ''); } catch (_) {}
  };
  const click = e => { if (e.target.closest('.fl-toggle')) setTorch(!torchOn); };
  document.addEventListener('click', click);
  try { if (sessionStorage.getItem('fx-torch')) setTorch(true); } catch (_) {}
  FX.cleanups.push(() => { document.removeEventListener('click', click); removeEventListener('pointermove', mv); t.remove(); torchOn = false; });
})();

/* ================= 10 · Liquid glass menu (filter) ================= */
if (root.classList.contains('fx-lg')) {
  const map = "<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 100 100' preserveAspectRatio='none'><defs>" +
    "<linearGradient id='x' x1='0' x2='1' y1='0' y2='0'><stop offset='0' stop-color='rgb(255,0,0)'/><stop offset='.08' stop-color='rgb(128,0,0)'/><stop offset='.92' stop-color='rgb(128,0,0)'/><stop offset='1' stop-color='rgb(0,0,0)'/></linearGradient>" +
    "<linearGradient id='y' x1='0' x2='0' y1='0' y2='1'><stop offset='0' stop-color='rgb(0,255,0)'/><stop offset='.3' stop-color='rgb(0,128,0)'/><stop offset='.7' stop-color='rgb(0,128,0)'/><stop offset='1' stop-color='rgb(0,0,0)'/></linearGradient></defs>" +
    "<rect width='100' height='100' fill='black'/><rect width='100' height='100' fill='url(#x)'/><rect width='100' height='100' fill='url(#y)' style='mix-blend-mode:screen'/></svg>";
  const d = mk('div');
  d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fx-liquid" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feImage href="data:image/svg+xml,${encodeURIComponent(map)}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="28" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  body.appendChild(d.firstChild);
}

/* ================= page modules ================= */
function reveal(main) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal', main).forEach(el => io.observe(el));
  FX.page.push(() => io.disconnect());
}

/* 8 · Follow text */
function follow(main) {
  const h1 = $('.page-head h1', main); if (!h1) return;
  const letters = [], grads = [];
  const label = h1.textContent.trim(); h1.setAttribute('aria-label', label); h1.textContent = '';
  const wrap = mk('span', 'fl-wrap'); h1.append(wrap);
  label.split(/(\s+)/).forEach(w => {
    if (!w) return; if (/^\s+$/.test(w)) return wrap.append(' ');
    const fw = mk('span', 'fw');
    for (const ch of w) { const s = mk('span', 'fl'); s.textContent = ch; s.setAttribute('aria-hidden', 'true'); fw.append(s); letters.push(s); }
    wrap.append(fw);
  });
  const measure = () => letters.forEach(s => { s.style.setProperty('--w', wrap.offsetWidth + 'px'); s.style.setProperty('--x', (s.offsetLeft + s.offsetParent.offsetLeft) + 'px'); });
  measure(); document.fonts?.ready.then(measure); addEventListener('resize', measure, { passive: true });
  let px = 0, py = 0, pend = false, vis = true;
  const io = new IntersectionObserver(e => vis = e[0].isIntersecting); io.observe(h1);
  const update = () => {
    pend = false; if (FX.dead || !vis) return;
    const c = letters.map(l => { const r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    letters.forEach((l, i) => {
      const dx = px - c[i][0], dy = py - c[i][1], k = Math.max(0, 1 - Math.hypot(dx, dy) / 620);
      l.style.transform = `perspective(420px) rotateX(${(-clamp(dy / 200, -1, 1) * 30 * k).toFixed(1)}deg) rotateY(${(clamp(dx / 200, -1, 1) * 30 * k).toFixed(1)}deg)`;
    });
  };
  const mv = e => { px = e.clientX; py = e.clientY; if (!pend) { pend = true; requestAnimationFrame(update); } };
  addEventListener('pointermove', mv, { passive: true });
  FX.page.push(() => { removeEventListener('pointermove', mv); removeEventListener('resize', measure); io.disconnect(); });
}

/* 2 · Silk page (WebGL cloth) */
function silk(main) {
  const wrap = $('[data-silk]', main); if (!wrap) return;
  const cv = mk('canvas', 'silk');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true }); if (!gl) return;
  const PADX = 44, PADB = 80, TOP = 10, COLS = 30, ROWS = 17, N = COLS * ROWS, R = 130;
  const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N);
  const vdata = new Float32Array(N * 6);
  let W, CH, dpr, alive = true, visible = true, running = false, mx = -1e4, my = -1e4, press = false, acc = 0, last = 0, cons = [];
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 aPos;attribute vec2 aUV;attribute vec2 aLit;uniform vec2 uRes;varying vec2 vUV;varying vec2 vLit;void main(){vec2 c=aPos/uRes*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);vUV=aUV;vLit=aLit;}'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform sampler2D uTex;varying vec2 vUV;varying vec2 vLit;void main(){vec4 t=texture2D(uTex,vUV);vec3 c=t.rgb*(0.6+0.58*vLit.x)+vec3(0.55,0.95,0.8)*vLit.y*0.38;gl_FragColor=vec4(c*t.a,t.a);}'));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, vdata.byteLength, gl.DYNAMIC_DRAW);
  [['aPos', 0], ['aUV', 2], ['aLit', 4]].forEach(([n, o]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 24, o * 4); });
  const idx = []; for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) { const a = r * COLS + c; idx.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS); }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const uRes = gl.getUniformLocation(prog, 'uRes'); const tex = gl.createTexture();
  const uv = new Float32Array(N * 2); for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { uv[(r * COLS + c) * 2] = c / (COLS - 1); uv[(r * COLS + c) * 2 + 1] = r / (ROWS - 1); }

  function texture() {
    const c = mk('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(CH * dpr);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const bg = g.createLinearGradient(0, 0, W, CH); bg.addColorStop(0, '#0f5a45'); bg.addColorStop(.5, '#0b3a58'); bg.addColorStop(1, '#0b1738');
    g.fillStyle = bg; g.fillRect(0, 0, W, CH);
    for (let i = 0; i < W; i += 4) { g.fillStyle = (i / 4) % 2 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.05)'; g.fillRect(i, 0, 2, CH); }
    const rg = g.createRadialGradient(W * .78, CH * .15, 10, W * .78, CH * .15, W * .5); rg.addColorStop(0, 'rgba(87,177,90,.28)'); rg.addColorStop(1, 'rgba(87,177,90,0)');
    g.fillStyle = rg; g.fillRect(0, 0, W, CH);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, W, 16);
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(0, CH - 8, W, 2);
    g.strokeStyle = 'rgba(255,255,255,.1)'; g.strokeRect(.5, .5, W - 1, CH - 1);
    const pad = Math.max(28, W * .05), kick = $('.kicker', main)?.textContent || '', nm = $('.name', main)?.textContent || '';
    g.textBaseline = 'alphabetic';
    g.font = `600 ${clamp(W * .0125, 12, 15)}px Inter,system-ui,sans-serif`; g.fillStyle = '#57b15a';
    if ('letterSpacing' in g) g.letterSpacing = '3px'; g.fillText(kick.toUpperCase(), pad, CH * .27); if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = `500 ${clamp(W * .03, 22, 36)}px Inter,system-ui,sans-serif`; g.fillStyle = '#dbe6f7'; g.fillText('Hi, I’m', pad, CH * .43);
    let fs = clamp(W * .09, 40, 112); g.font = `800 ${fs}px Inter,system-ui,sans-serif`;
    while (g.measureText(nm).width > W - pad * 2 && fs > 28) { fs -= 2; g.font = `800 ${fs}px Inter,system-ui,sans-serif`; }
    const w = g.measureText(nm).width, ng = g.createLinearGradient(pad, 0, pad + w, 0); ng.addColorStop(0, '#57b15a'); ng.addColorStop(.55, '#2dd4bf'); ng.addColorStop(1, '#17a2ff');
    g.fillStyle = ng; g.fillText(nm, pad, CH * .43 + fs * 1.0);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }
  function setup() {
    W = wrap.clientWidth; CH = clamp(W * .34, 240, 400) - TOP; dpr = Math.min(devicePixelRatio || 1, 1.75);
    wrap.style.height = (CH + TOP) + 'px';
    const cw = W + PADX * 2, chh = CH + TOP + PADB;
    cv.style.cssText = `left:${-PADX}px;width:${cw}px;height:${chh}px`; cv.width = Math.round(cw * dpr); cv.height = Math.round(chh * dpr);
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uRes, cw, chh);
    const dx = W / (COLS - 1), dy = CH / (ROWS - 1);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; X[i] = PX[i] = PADX + c * dx; Y[i] = PY[i] = TOP + r * dy; Z[i] = PZ[i] = 0; }
    cons = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const i = r * COLS + c; if (c < COLS - 1) cons.push([i, i + 1, dx]); if (r < ROWS - 1) cons.push([i, i + COLS, dy]); }
    texture();
  }
  function step(t) {
    for (let r = 1; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, vx = (X[i] - PX[i]) * .988, vy = (Y[i] - PY[i]) * .988, vz = (Z[i] - PZ[i]) * .97;
      PX[i] = X[i]; PY[i] = Y[i]; PZ[i] = Z[i];
      const k = r / ROWS, w = (Math.sin(t * .0012 + c * .42 + r * .18) * .05 + Math.sin(t * .0007 + c * .15) * .03) * k;
      X[i] += vx; Y[i] += vy + .22; Z[i] += vz + w - Z[i] * .012;
    }
    if (mx > -1e3) for (let i = COLS; i < N; i++) {
      const dx = mx - X[i], dy = my - Y[i], d = Math.hypot(dx, dy);
      if (d < R) { let f = 1 - d / R; f *= f; const k = press ? 2.4 : 1; X[i] += dx * .05 * f * k; Y[i] += dy * .05 * f * k; Z[i] += 2.4 * f * k; }
    }
    for (let it = 0; it < 7; it++) {
      for (const [a, b, rest] of cons) {
        const dx = X[b] - X[a], dy = Y[b] - Y[a], dz = Z[b] - Z[a], d = Math.hypot(dx, dy, dz) || 1e-4, df = (d - rest) / d;
        const wa = a < COLS ? 0 : .5, wb = b < COLS ? 0 : .5, s = wa + wb || 1;
        const fa = wa / s * df, fb = wb / s * df;
        X[a] += dx * fa; Y[a] += dy * fa; Z[a] += dz * fa; X[b] -= dx * fb; Y[b] -= dy * fb; Z[b] -= dz * fb;
      }
    }
    for (let c = 0; c < COLS; c++) { X[c] = PX[c] = PADX + c * (W / (COLS - 1)); Y[c] = PY[c] = TOP; Z[c] = PZ[c] = 0; }
  }
  const sx = new Float32Array(N), sy = new Float32Array(N);
  const LX = -.35, LY = -.45, LZ = .82, ll = Math.hypot(LX, LY, LZ), hx = LX / ll, hy = LY / ll, hz = LZ / ll + 1, hl = Math.hypot(hx, hy, hz);
  function render() {
    const cxp = PADX + W / 2, cyp = TOP + CH * .3;
    for (let i = 0; i < N; i++) { const s = 1 + Z[i] * .0022; sx[i] = cxp + (X[i] - cxp) * s; sy[i] = cyp + (Y[i] - cyp) * s; }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c, l = c > 0 ? i - 1 : i, rr = c < COLS - 1 ? i + 1 : i, u = r > 0 ? i - COLS : i, d = r < ROWS - 1 ? i + COLS : i;
      const ux = X[rr] - X[l], uy = Y[rr] - Y[l], uz = Z[rr] - Z[l], vx = X[d] - X[u], vy = Y[d] - Y[u], vz = Z[d] - Z[u];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const df = Math.max(0, nx * LX / ll + ny * LY / ll + nz * LZ / ll), sp = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 22);
      const o = i * 6; vdata[o] = sx[i]; vdata[o + 1] = sy[i]; vdata[o + 2] = uv[i * 2]; vdata[o + 3] = uv[i * 2 + 1]; vdata[o + 4] = df; vdata[o + 5] = sp;
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, vdata);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
  }
  const loop = now => {
    if (!alive || !visible || document.hidden) { running = false; return; }
    running = true; requestAnimationFrame(loop);
    acc += Math.min(100, now - last); last = now; let n = 0;
    while (acc >= 16.67 && n < 3) { step(now); acc -= 16.67; n++; }
    render();
  };
  const start = () => { if (!running && alive && visible && !document.hidden) { last = performance.now(); requestAnimationFrame(loop); } };
  const pm = e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };
  const pd = e => { pm(e); press = true; }, pu = () => press = false, pl = () => { mx = my = -1e4; press = false; };
  const vc = () => start();
  addEventListener('pointermove', pm, { passive: true }); addEventListener('pointerdown', pd, { passive: true }); addEventListener('pointerup', pu);
  document.documentElement.addEventListener('pointerleave', pl); document.addEventListener('visibilitychange', vc);
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; start(); }, { rootMargin: '120px' }); io.observe(wrap);
  let rt; const rs = () => { clearTimeout(rt); rt = setTimeout(() => { if (alive) setup(); }, 200); }; addEventListener('resize', rs);
  const rod = mk('div', 'rod');
  try { setup(); } catch (e) { console.warn('[silk]', e); return; }
  wrap.append(cv, rod); root.classList.add('silk-on');
  document.fonts?.ready.then(() => { if (alive) texture(); });
  const hook = () => { if (alive) { step(performance.now()); render(); } };
  FX.hooks.push(hook); start();
  FX.page.push(() => {
    alive = false; FX.hooks.splice(FX.hooks.indexOf(hook), 1); io.disconnect(); clearTimeout(rt);
    removeEventListener('pointermove', pm); removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); removeEventListener('resize', rs);
    document.documentElement.removeEventListener('pointerleave', pl); document.removeEventListener('visibilitychange', vc);
    root.classList.remove('silk-on'); wrap.style.height = ''; rod.remove(); cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext();
  });
}

/* 9 · Book flip (projects) */
function book(main) {
  const b = $('[data-book-root]', main); if (!b || innerWidth <= 900) return;
  const leaves = $$('.leaf', b), n = leaves.length; let idx = 0, busy = false, acc = 0;
  const lab = $('[data-book="label"]', main);
  b.classList.add('book-on');
  const z = () => leaves.forEach((l, i) => l.style.zIndex = i < idx ? i + 1 : n - i + 1);
  const label = () => { if (lab) lab.textContent = `Spread ${idx + 1} of ${n + 1}`; };
  const go = dir => {
    if (busy) return false;
    let leaf;
    if (dir > 0 && idx < n) { leaf = leaves[idx]; leaf.style.zIndex = 50; leaf.classList.add('flipped'); idx++; }
    else if (dir < 0 && idx > 0) { idx--; leaf = leaves[idx]; leaf.style.zIndex = 50; leaf.classList.remove('flipped'); }
    else return false;
    busy = true; label(); setTimeout(() => { busy = false; z(); }, 1020); return true;
  };
  const active = () => { const r = b.getBoundingClientRect(); return r.top < innerHeight * .5 && r.bottom > innerHeight * .5; };
  const can = d => (d > 0 && idx < n) || (d < 0 && idx > 0);
  const wheel = e => {
    if (!active()) return; const d = Math.sign(e.deltaY); if (!d || !can(d)) { acc = 0; return; }
    e.preventDefault(); if (busy) return;
    acc += e.deltaY; if (Math.abs(acc) > 40) { go(Math.sign(acc)); acc = 0; }
  };
  const key = e => { if (!active() || e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') { if (go(1)) e.preventDefault(); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (go(-1)) e.preventDefault(); } };
  const clk = e => { const t = e.target.closest('[data-book]'); if (!t) return; if (t.dataset.book === 'next') go(1); if (t.dataset.book === 'prev') go(-1); };
  addEventListener('wheel', wheel, { passive: false }); addEventListener('keydown', key); main.addEventListener('click', clk);
  z(); label();
  FX.page.push(() => {
    removeEventListener('wheel', wheel); removeEventListener('keydown', key); main.removeEventListener('click', clk);
    b.classList.remove('book-on'); leaves.forEach(l => { l.classList.remove('flipped'); l.style.zIndex = ''; });
  });
}

/* 6 · Photo trail (projects + simulations) */
function trail(main) {
  const srcs = () => $$('.thumb img', main).filter(i => i.naturalWidth > 0).map(i => i.currentSrc || i.src);
  const pool = []; for (let i = 0; i < 8; i++) { const im = mk('img', 'trail-img'); im.alt = ''; im.setAttribute('aria-hidden', 'true'); body.append(im); pool.push(im); }
  let k = 0, c = 0, lx = -1e3, ly = -1e3;
  const mv = e => {
    if (e.target.closest('.card,.info,button,a,.book-ctrl,.site-header')) { lx = e.clientX; ly = e.clientY; return; }
    if (Math.hypot(e.clientX - lx, e.clientY - ly) < 95) return;
    const s = srcs(); if (!s.length) return; lx = e.clientX; ly = e.clientY;
    const im = pool[k++ % pool.length], rot = (rnd() - .5) * 22; im.src = s[c++ % s.length];
    im.style.left = (lx - 60) + 'px'; im.style.top = (ly - 38) + 'px';
    im.getAnimations().forEach(a => a.cancel());
    im.animate([{ opacity: 0, transform: `translateY(-16px) rotate(${rot}deg) scale(.8)` }, { opacity: .95, transform: `translateY(0) rotate(${rot}deg) scale(1)`, offset: .18 },
      { opacity: 0, transform: `translateY(96px) rotate(${rot * 1.7}deg) scale(.96)` }], { duration: 1150, easing: 'ease-out' });
  };
  addEventListener('pointermove', mv, { passive: true });
  FX.page.push(() => { removeEventListener('pointermove', mv); pool.forEach(p => p.remove()); });
}

function initPage(main) {
  if (!isOn()) return;
  const k = main.dataset.page;
  safe(() => reveal(main)); safe(() => follow(main));
  if (k === 'home') safe(() => silk(main));
  if (k === 'projects') safe(() => book(main));
  if (k === 'projects' || k === 'simulations') safe(() => trail(main));
}

/* ================= 1 · Glass shatter page transition ================= */
function buildShatter(old, cx, cy) {
  const W = innerWidth, H = innerHeight, diag = Math.hypot(W, H);
  const heavy = old.querySelectorAll('*').length > 1100, RAYS = heavy ? 6 : 8;
  const R = (heavy ? [.3, 1.4] : [.16, .44, 1.4]).map(f => f * diag), a0 = rnd() * 6.283;
  const P = R.map((r, k) => Array.from({ length: RAYS }, (_, i) => { const a = a0 + i / RAYS * 6.283 + (rnd() - .5) * .55, rr = r * (k === R.length - 1 ? 1 : .82 + rnd() * .36); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; }));
  const polys = [], c = [cx, cy];
  for (let i = 0; i < RAYS; i++) { const j = (i + 1) % RAYS; polys.push([c, P[0][i], P[0][j]]); for (let k = 1; k < R.length; k++) polys.push([P[k - 1][i], P[k - 1][j], P[k][j], P[k][i]]); }
  const layer = mk('div', 'shatter'), rect = old.getBoundingClientRect();
  const oc = $$('canvas', old), snaps = oc.map(o => { const s = mk('canvas'); s.width = o.width; s.height = o.height; s.getContext('2d').drawImage(o, 0, 0); return s; });
  const shards = polys.map(poly => {
    const s = mk('div', 'shard'), pts = poly.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    s.style.clipPath = `polygon(${poly.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;
    const cl = old.cloneNode(true); cl.removeAttribute('id'); cl.setAttribute('aria-hidden', 'true'); $$('[id]', cl).forEach(n => n.removeAttribute('id'));
    cl.style.cssText = `position:absolute;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;margin:0;min-height:0;padding-top:110px`;
    $$('canvas', cl).forEach((cc, i) => { if (!snaps[i]) return; cc.width = snaps[i].width; cc.height = snaps[i].height; cc.getContext('2d').drawImage(snaps[i], 0, 0); });
    const g = mk('div', 'glass'); const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="2"/>`;
    s.append(cl, g, svg); s._c = [poly.reduce((a, p) => a + p[0], 0) / poly.length, poly.reduce((a, p) => a + p[1], 0) / poly.length]; layer.append(s); return s;
  });
  const cr = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); cr.setAttribute('class', 'cracks'); cr.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const segs = []; for (let i = 0; i < RAYS; i++) { segs.push([c, P[0][i]]); for (let k = 1; k < R.length; k++) segs.push([P[k - 1][i], P[k][i]]); segs.push([P[0][i], P[0][(i + 1) % RAYS]]); }
  cr.innerHTML = segs.map(([a, b]) => `<path d="M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}" stroke="rgba(255,255,255,.85)" stroke-width="1.5" fill="none"/>`).join('');
  layer.append(cr); body.append(layer);
  return {
    el: layer,
    run() {
      $$('path', cr).forEach(p => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); });
      setTimeout(() => {
        cr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
        shards.forEach(s => {
          const [sx, sy] = s._c, dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy) || 1, push = (.25 + rnd() * .45) * H;
          s.style.transformOrigin = `${sx}px ${sy}px`;
          s.animate([{ transform: 'translate3d(0,0,0)', opacity: 1, offset: 0 }, { opacity: 1, offset: .6 },
            { transform: `translate3d(${dx / d * push * .6}px,${dy / d * push * .3 + H * (.55 + rnd() * .5)}px,${rnd() * 260}px) rotateX(${(rnd() - .5) * 140}deg) rotateY(${(rnd() - .5) * 140}deg) rotateZ(${(rnd() - .5) * 50}deg)`, opacity: 0, offset: 1 }],
            { duration: 950 + rnd() * 250, delay: clamp(d / diag, 0, 1) * 220 + rnd() * 60, easing: 'cubic-bezier(.55,0,.85,.45)', fill: 'forwards' });
        });
      }, 190);
    }
  };
}
function navigate(key, cx, cy) {
  if (FX.busy) return; FX.busy = true; FX.quiet = true;
  const old = $('main.page'), P = window.PAGES[key];
  FX.hooks.forEach(run);
  const sh = safe(() => buildShatter(old, cx, cy));
  FX.page.splice(0).forEach(run);
  const nm = mk('main', 'page'); nm.id = 'page'; nm.dataset.page = P.key; nm.innerHTML = P.html;
  old.replaceWith(nm); document.title = P.title; window.renderFlipkart?.(nm);
  try { history.pushState({}, '', key); } catch (_) {}
  scrollTo(0, 0); FX.p = 0; FX.vel = 0; scrollSubs.forEach(f => f());
  $$('.nav-links a').forEach(a => a.getAttribute('href') === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#navLinks')?.classList.remove('open'); $('.menu-btn')?.setAttribute('aria-expanded', 'false');
  const yy = $('#year'); if (yy) yy.textContent = new Date().getFullYear();
  initPage(nm);
  if (sh) { sh.run(); setTimeout(() => { sh.el.remove(); FX.busy = false; }, 1750); } else FX.busy = false;
  setTimeout(() => FX.quiet = false, 2300);
}
document.addEventListener('click', e => {
  if (!isOn() || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href]'); if (!a || a.target || !window.PAGES) return;
  const href = a.getAttribute('href'); if (!href || href[0] === '#' || /^[a-z]+:/i.test(href)) return;
  const key = href.split('#')[0].split('?')[0].split('/').pop() || 'index.html'; if (!window.PAGES[key]) return;
  e.preventDefault();
  if (key === $('main.page').dataset.page + '.html' || (key === 'index.html' && $('main.page').dataset.page === 'home')) return;
  let x = e.clientX, y = e.clientY; if (!e.detail) { const r = a.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
  navigate(key, x, y);
});
addEventListener('popstate', () => location.reload());

initPage($('main.page'));
})();
