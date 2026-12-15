/* Artifact.AI Studio – PREVIEW effects layer v2 (vanilla JS, no libraries).
   Four image transitions rotate in order: blast doors -> living black matter -> panel shatter -> ink burst.
   Used on: full-screen intro on every load, full-screen when each section comes into view, over the hero and the
   live backgrounds every ~9 s, every gallery slide change, lightbox open/next/prev.
   With reduced motion the SAME effects play, just shorter (--k) – never a plain fade. */
(function () {
  'use strict';
  var doc = document;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = RM ? 0.72 : 1;
  function el(tag, cls) { var e = doc.createElement(tag); if (cls) e.className = cls; return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ================= transition engine ================= */
  var ORDER = ['doors', 'goo', 'shatter', 'ink'], turn = 0;
  var T_SHUT = Math.round(290 * K), T_HOLD = Math.round(120 * K), T_OUT = Math.round(380 * K);
  var SFX = { doors: ['KLANG!', 'SLAM!'], goo: ['SHLURP!', 'GLORP!'], shatter: ['KRAK!', 'SMASH!'], ink: ['SPLAT!', 'BOOM!'] };
  var screenBox = doc.getElementById('fx-screen');
  if (!screenBox) { screenBox = el('div', 'fx-screen'); screenBox.setAttribute('aria-hidden', 'true'); doc.body.appendChild(screenBox); }

  function sfxSize(W, H) { return Math.round(Math.max(40, Math.min(W * 0.17, H * 0.32))); }

  function play(box, swap, opt) {
    opt = opt || {};
    if (!box || box._fxBusy) { if (swap) swap(); return false; }
    var type = opt.type || ORDER[turn++ % ORDER.length];
    box._fxBusy = true;
    var ov = el('div', 'fx-ov fx-' + type); ov.setAttribute('aria-hidden', 'true'); ov.style.setProperty('--k', K);
    var api = BUILD[type](ov, box) || {};
    if (!opt.quiet) {
      var s = el('span', 'fx-sfx'); var w = SFX[type]; s.textContent = opt.word || w[Math.floor(Math.random() * w.length)];
      s.style.fontSize = sfxSize(box.clientWidth || innerWidth, box.clientHeight || innerHeight) + 'px'; ov.appendChild(s);
    }
    if (opt.revealOnly) ov.classList.add('fx-instant', 'is-shut');
    box.appendChild(ov);
    function finish() { if (ov.parentNode) ov.parentNode.removeChild(ov); box._fxBusy = false; }
    function open() { ov.classList.remove('is-shut'); ov.classList.add('is-out'); if (api.out) api.out(T_OUT); setTimeout(finish, T_OUT + 140); }
    if (opt.revealOnly) {
      if (api.cover) api.cover(0, true);
      if (swap) swap();
      requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.remove('fx-instant'); setTimeout(open, opt.delay || 60); }); });
      return true;
    }
    void ov.offsetWidth;
    requestAnimationFrame(function () {
      ov.classList.add('is-shut');
      if (api.cover) api.cover(T_SHUT, false);
      setTimeout(function () { if (swap) swap(); setTimeout(open, T_HOLD + (opt.hold || 0)); }, T_SHUT);
    });
    return true;
  }

  var BUILD = {
    doors: function (ov) {
      ov.appendChild(el('div', 'fx-door l')); ov.appendChild(el('div', 'fx-door r'));
      ov.appendChild(el('i', 'fx-seam')); ov.appendChild(el('i', 'fx-spark'));
    },
    shatter: function (ov, box) {
      var W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight;
      var cx = rnd(.38, .62) * 100, cy = rnd(.38, .62) * 100;
      var per = [[0, 0], [100, 0], [100, 100], [0, 100]], pts = [], t = [];
      for (var k = 0; k < 4; k++) { t.push(k / 4); t.push(k / 4 + rnd(.06, .12)); t.push(k / 4 + rnd(.13, .19)); }
      t.sort(function (a, b) { return a - b; });
      t.forEach(function (u) { var side = Math.floor(u * 4) % 4, f = (u * 4) % 1, a = per[side], b = per[(side + 1) % 4]; pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); });
      var svg = '<svg class="fx-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">';
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length], s = el('i', 'fx-shard');
        s.style.clipPath = 'polygon(' + cx + '% ' + cy + '%,' + p[0] + '% ' + p[1] + '%,' + q[0] + '% ' + q[1] + '%)';
        var mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy, len = Math.sqrt(mx * mx + my * my) || 1, dx = mx / len, dy = my / len;
        s.style.setProperty('--ix', (dx * W * .5).toFixed(0) + 'px'); s.style.setProperty('--iy', (dy * H * .5).toFixed(0) + 'px');
        s.style.setProperty('--ir', rnd(-40, 40).toFixed(0) + 'deg');
        s.style.setProperty('--ox', (dx * W * .9).toFixed(0) + 'px'); s.style.setProperty('--oy', (dy * H * .9 + H * .2).toFixed(0) + 'px');
        s.style.setProperty('--or', rnd(-70, 70).toFixed(0) + 'deg'); s.style.setProperty('--d', (i * 9) + 'ms');
        ov.appendChild(s);
        svg += '<path d="M' + cx + ' ' + cy + 'L' + p[0] + ' ' + p[1] + '" stroke="#ffe29a" stroke-width="4" vector-effect="non-scaling-stroke" fill="none"/>';
      }
      ov.insertAdjacentHTML('beforeend', svg + '</svg>');
    },
    ink: function (ov, box) {
      var W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, S = Math.ceil(Math.sqrt(W * W + H * H) * 1.6);
      // inner radius of the splat (>= 64 of 100) x 1.12 scale x S/2 > half the diagonal: the box is fully covered at the peak
      var n = 18, d = '';
      for (var i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, r = (i % 2 ? rnd(66, 72) : rnd(84, 98)); d += (i ? 'L' : 'M') + (100 + Math.cos(a) * r).toFixed(1) + ' ' + (100 + Math.sin(a) * r).toFixed(1); }
      var drops = '';
      for (var j = 0; j < 8; j++) { var b = rnd(0, 6.28), rr = rnd(86, 98); drops += '<circle cx="' + (100 + Math.cos(b) * rr).toFixed(1) + '" cy="' + (100 + Math.sin(b) * rr).toFixed(1) + '" r="' + rnd(2, 5).toFixed(1) + '"/>'; }
      ov.insertAdjacentHTML('beforeend', '<svg width="' + S + '" height="' + S + '" viewBox="0 0 200 200"><g fill="#0b0306">' +
        '<circle cx="100" cy="100" r="70"/><path d="' + d + 'Z" stroke="#b3121b" stroke-width="3"/>' + drops + '</g>' +
        '<circle cx="100" cy="100" r="34" fill="none" stroke="#ffd77a" stroke-width="1.6" stroke-dasharray="1.5 4"/></svg>');
    },
    goo: function (ov, box) {
      var c = el('canvas'); ov.appendChild(c);
      var W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, sc = Math.min(.5, 560 / Math.max(W, H));
      c.width = Math.max(32, Math.round(W * sc)); c.height = Math.max(32, Math.round(H * sc));
      var g = c.getContext('2d'), w = c.width, h = c.height, diag = Math.sqrt(w * w + h * h), u = Math.max(w, h) / 260;
      var blobs = [], tend = [], i;
      var anchors = [[0, 0], [w, 0], [w, h], [0, h], [w / 2, 0], [w / 2, h], [0, h / 2], [w, h / 2]];
      for (i = 0; i < anchors.length; i++) blobs.push({ x: anchors[i][0], y: anchors[i][1], r: diag * rnd(.32, .48), s: rnd(0, 9), d: rnd(0, .25) });
      blobs.push({ x: w * rnd(.4, .6), y: h * rnd(.4, .6), r: diag * .62, s: rnd(0, 9), d: .35 });
      for (i = 0; i < 14; i++) {
        var side = i % 4, x0 = side === 1 ? w : side === 3 ? 0 : rnd(0, w), y0 = side === 0 ? 0 : side === 2 ? h : rnd(0, h);
        tend.push({ x: x0, y: y0, tx: w * rnd(.2, .8), ty: h * rnd(.2, .8), wob: rnd(.6, 1.4), s: rnd(0, 9), wd: rnd(5, 11) * u });
      }
      var p = 0, from = 0, to = 0, t0 = 0, dur = 1, raf = 0, clock = 0;
      function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
      function draw() {
        g.clearRect(0, 0, w, h); g.lineCap = 'round';
        for (var k = 0; k < tend.length; k++) {
          var T = tend[k], L = Math.min(1, p * 1.6), steps = 14;
          g.beginPath(); g.moveTo(T.x, T.y);
          for (var j = 1; j <= steps; j++) { var f = j / steps * L, off = Math.sin(f * 9 * T.wob + clock * 7 + T.s) * 14 * u * f; g.lineTo(T.x + (T.tx - T.x) * f + off, T.y + (T.ty - T.y) * f - off * .6); }
          g.strokeStyle = '#060207'; g.lineWidth = T.wd * (1 + p * 2.5); g.stroke();
        }
        for (var b = 0; b < blobs.length; b++) {
          var B = blobs[b], q = Math.max(0, Math.min(1, (p - B.d) / (1 - B.d))), R = B.r * q;
          if (R < 1) continue;
          g.beginPath();
          for (var a = 0; a <= 32; a++) { var ang = a / 32 * Math.PI * 2, rr = R * (1 + .16 * Math.sin(ang * 3 + clock * 5 + B.s) + .09 * Math.sin(ang * 7 - clock * 8 + B.s * 2)); var X = B.x + Math.cos(ang) * rr, Y = B.y + Math.sin(ang) * rr; if (a) g.lineTo(X, Y); else g.moveTo(X, Y); }
          g.closePath(); g.fillStyle = '#060207'; g.fill(); g.lineWidth = 2 * u; g.strokeStyle = 'rgba(170,30,80,.7)'; g.stroke();
        }
      }
      function loop(now) { var x = Math.min(1, (now - t0) / dur); p = from + (to - from) * ease(x); clock = now / 1000; draw(); if (x < 1) raf = requestAnimationFrame(loop); else raf = 0; }
      function anim(a, bb, ms) { from = a; to = bb; dur = Math.max(1, ms); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
      return { cover: function (ms, instant) { if (instant) { p = 1; clock = performance.now() / 1000; draw(); } else anim(0, 1, ms + 60); }, out: function (ms) { anim(1, 0, ms); } };
    }
  };
  window.ArtifactFX = { play: play, screen: screenBox };

  /* ================= 1. full-screen intro on every load: blast doors open ================= */
  var boot = screenBox.querySelector('.fx-boot');
  if (boot) {
    screenBox._fxBusy = true;
    boot.style.setProperty('--k', K);
    setTimeout(function () {
      boot.classList.remove('fx-instant');
      requestAnimationFrame(function () {
        boot.classList.remove('is-shut'); boot.classList.add('is-out');
        setTimeout(function () { if (boot.parentNode) boot.parentNode.removeChild(boot); screenBox._fxBusy = false; }, T_OUT + 200);
      });
    }, RM ? 500 : 650);
  } else {
    play(screenBox, null, { type: 'doors', revealOnly: true, delay: 700, word: 'FIGHT!' });
  }
  var lastScreen = performance.now();

  /* hero energy: aura + rune ring around the core */
  var landing = doc.querySelector('.landing'), core = doc.getElementById('core');
  if (core && landing) {
    var aura = el('i', 'fx-aura'); aura.setAttribute('aria-hidden', 'true'); landing.insertBefore(aura, core);
    var ring = el('i', 'fx-runes'); ring.setAttribute('aria-hidden', 'true'); landing.insertBefore(ring, core);
  }

  var lb = null, lbOpen = false;
  function chatOpen() { return !!doc.querySelector('.chat-panel.is-open'); }

  /* ================= 2. full-screen slam when a section comes into view; background reveal ================= */
  var sectors = [].slice.call(doc.querySelectorAll('.sector'));
  if ('IntersectionObserver' in window) {
    var seen = {};
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting || seen[e.target.id]) return;
        seen[e.target.id] = 1;
        if (lbOpen || chatOpen() || performance.now() - lastScreen < 2200) return;
        if (play(screenBox, null, {})) lastScreen = performance.now();
      });
    }, { threshold: 0.3 });
    sectors.forEach(function (s) { io.observe(s); });
  }

  /* ================= 3. every ~9 s: a transition over the hero or the live background on screen ================= */
  function visibleTarget() {
    var vh = innerHeight, best = null, bestA = 0;
    var list = [landing].concat(sectors);
    for (var i = 0; i < list.length; i++) {
      var s = list[i]; if (!s) continue; var r = s.getBoundingClientRect();
      var a = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)); if (a > bestA) { bestA = a; best = s; }
    }
    if (!best || bestA < vh * 0.35) return null;
    return best === landing ? landing : best.querySelector('.bg-sticky');
  }
  setInterval(function () {
    if (doc.hidden || lbOpen || chatOpen()) return;
    if (performance.now() - lastScreen < 3000) return;
    var t = visibleTarget(); if (t) play(t, null, {});
  }, 9000);

  /* ================= 4. gallery: transition on every slide change ================= */
  var car = doc.getElementById('carousel'), stage = car && car.querySelector('.car-stage');
  var slides = car ? [].slice.call(car.querySelectorAll('.slide')) : [];
  function activeIndex() { for (var i = 0; i < slides.length; i++) if (slides[i].classList.contains('is-active')) return i; return 0; }
  if (stage && slides.length) {
    car.classList.add('fx-gal');
    var last = -1, ready = false;
    setTimeout(function () { last = activeIndex(); ready = true; }, 300);
    var gmo = new MutationObserver(function () {
      if (!ready) return;
      var a = activeIndex(); if (a === last) return; last = a;
      if (doc.hidden || lbOpen) return;
      var r = stage.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      play(stage, null, {});
    });
    slides.forEach(function (s) { gmo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  }

  /* ================= 5. lightbox (near full screen) ================= */
  if (stage && slides.length) {
    var imgs = slides.map(function (s) { return s.querySelector('img'); });
    lb = el('div', 'fx-lb'); lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Gallery image viewer');
    var frame = el('div', 'fx-lb-frame'), big = el('img'); big.alt = ''; big.draggable = false; frame.appendChild(big);
    var count = el('p', 'fx-lb-count'), cap = el('p', 'fx-lb-cap');
    function btn(cls, label, html) { var b = el('button', 'fx-lb-btn ' + cls); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = html; return b; }
    var prev = btn('fx-lb-prev', 'Previous image', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 L7 12 L15 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var next = btn('fx-lb-next', 'Next image', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 L17 12 L9 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var close = btn('fx-lb-close', 'Close image viewer', '&times;');
    lb.appendChild(close); lb.appendChild(count); lb.appendChild(frame); lb.appendChild(cap); lb.appendChild(prev); lb.appendChild(next);
    doc.body.appendChild(lb);
    var cur = 0, lastFocus = null, n = imgs.length;
    function pad(x) { return (x < 10 ? '0' : '') + x; }
    function setImg(i) { cur = (i + n) % n; big.src = imgs[cur].currentSrc || imgs[cur].src; big.alt = imgs[cur].alt; cap.textContent = imgs[cur].alt; count.textContent = pad(cur + 1) + ' / ' + pad(n); }
    function openLb(i) {
      lastFocus = doc.activeElement; setImg(i); lbOpen = true;
      lb.classList.add('is-open'); doc.documentElement.classList.add('fx-lock');
      setTimeout(function () { close.focus(); }, 30);
      play(frame, null, { revealOnly: true, delay: 60 });
    }
    function closeLb() {
      if (!lbOpen) return; lbOpen = false; lb.classList.remove('is-open'); doc.documentElement.classList.remove('fx-lock');
      var dots = car.querySelectorAll('.car-dots button'); if (dots[cur] && cur !== activeIndex()) dots[cur].click();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function step(d) { var to = cur + d; play(frame, function () { setImg(to); }, {}); }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    close.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!lbOpen) return;
      if (e.key === 'Escape') { closeLb(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
      else if (e.key === 'Tab') { var f = [close, prev, next], k = f.indexOf(doc.activeElement); e.preventDefault(); f[(k + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    });
    var lx = 0, ly = 0, ld = false;
    lb.addEventListener('pointerdown', function (e) { ld = true; lx = e.clientX; ly = e.clientY; });
    lb.addEventListener('pointerup', function (e) { if (!ld) return; ld = false; var dx = e.clientX - lx, dy = e.clientY - ly; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1); });
    var px = 0, py = 0;
    stage.addEventListener('pointerdown', function (e) { px = e.clientX; py = e.clientY; }, true);
    stage.addEventListener('click', function (e) {
      if (Math.abs(e.clientX - px) > 8 || Math.abs(e.clientY - py) > 8) return;
      var s = e.target.closest('.slide.is-active'); if (s && e.target.tagName === 'IMG') openLb(slides.indexOf(s));
    });
    var zb = el('button', 'fx-zoom'); zb.type = 'button'; zb.setAttribute('aria-label', 'Enlarge image');
    zb.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V4h6M20 14v6h-6M4 4l7 7M20 20l-7-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>Enlarge';
    zb.addEventListener('click', function () { openLb(activeIndex()); });
    stage.appendChild(zb);
  }

  /* ================= 6. punchy buttons: comic burst + sparks on tap/click ================= */
  var POW = ['POW!', 'BAM!', 'ZAP!', 'WHAM!', 'KAPOW!'], pw = 0;
  var SEL = '.btn, .link-btn, .core-cue, .fx-zoom, .car-btn, .fx-lb-btn, .nav a, .more a, .chat-link, .node, .card, .act, .chat-fab, .lead-form button';
  doc.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest(SEL); if (!t) return;
    t.classList.add('fx-punch'); setTimeout(function () { t.classList.remove('fx-punch'); }, 200);
    if (t.classList.contains('card')) return;
    var b = el('div', 'fx-pow'); b.style.left = e.clientX + 'px'; b.style.top = e.clientY + 'px';
    var word = el('b'); word.textContent = POW[pw++ % POW.length]; b.appendChild(word);
    for (var i = 0; i < 8; i++) { var s = el('i'), a = i / 8 * 6.283 + rnd(-.2, .2), d = rnd(70, 120); s.style.setProperty('--sx', (Math.cos(a) * d).toFixed(0) + 'px'); s.style.setProperty('--sy', (Math.sin(a) * d).toFixed(0) + 'px'); b.appendChild(s); }
    doc.body.appendChild(b); setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 560);
  }, { passive: true });

  /* ================= 7. living embers (slimmer with reduced motion, but still alive) ================= */
  var cv = el('canvas', 'fx-embers'); cv.setAttribute('aria-hidden', 'true'); doc.body.appendChild(cv);
  var ctx = cv.getContext('2d'), EW = 0, EH = 0, parts = [], N = RM ? 16 : 42, lastT = 0;
  function size() { EW = cv.width = Math.round(innerWidth); EH = cv.height = Math.round(innerHeight); }
  size(); window.addEventListener('resize', size);
  function spawn(p, init) { p.x = Math.random() * EW; p.y = init ? Math.random() * EH : EH + 10; p.v = rnd(.4, 1.3) * (RM ? .6 : 1); p.r = rnd(2, 5.5); p.ph = rnd(0, 6.3); p.hue = Math.random() < .7 ? 'rgba(255,150,60,' : 'rgba(255,220,130,'; return p; }
  for (var e = 0; e < N; e++) parts.push(spawn({}, true));
  function tick(now) {
    requestAnimationFrame(tick);
    if (doc.hidden || now - lastT < 33) return; lastT = now;
    ctx.clearRect(0, 0, EW, EH);
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i]; p.y -= p.v * 2; p.x += Math.sin(now / 900 + p.ph) * .7;
      if (p.y < -10) spawn(p, false);
      var a = .45 + .4 * Math.sin(now / 300 + p.ph);
      ctx.fillStyle = p.hue + a.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }
  requestAnimationFrame(tick);
})();
