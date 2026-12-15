/* Artifact.AI Studio – PREVIEW effects layer (vanilla JS, no libraries).
   Image transitions that rotate in order (blast doors -> living black matter -> panel shatter -> ink burst),
   used on: the hero intro, every live background as it opens, every gallery slide change, lightbox next/prev.
   Also: lightbox for the gallery, rune ring around the core, living embers. Reduced motion -> quick crossfade. */
(function () {
  'use strict';
  var doc = document;
  var mqR = window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return mqR.matches; }
  function el(tag, cls) { var e = doc.createElement(tag); if (cls) e.className = cls; return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ================= transition engine ================= */
  var ORDER = ['doors', 'goo', 'shatter', 'ink'], turn = 0;
  var T_SHUT = 280, T_HOLD = 110, T_OUT = 360;
  var SFX = { doors: 'KLANG!', shatter: 'KRAK!', ink: 'SPLAT!' };

  function play(box, swap, opt) {
    opt = opt || {};
    if (!box) { if (swap) swap(); return; }
    if (box._fxBusy) { if (swap) swap(); return; }
    var type = reduced() ? 'fade' : (opt.type || ORDER[turn++ % ORDER.length]);
    box._fxBusy = true;
    var ov = el('div', 'fx-ov fx-' + type); ov.setAttribute('aria-hidden', 'true');
    var build = BUILD[type] || BUILD.fade;
    var api = build(ov, box) || {};
    if (SFX[type] && !opt.quiet) { var s = el('span', 'fx-sfx'); s.textContent = SFX[type]; ov.appendChild(s); }
    if (opt.revealOnly) ov.classList.add('fx-instant', 'is-shut');
    box.appendChild(ov);
    var shutMs = type === 'fade' ? 120 : T_SHUT, holdMs = type === 'fade' ? 20 : T_HOLD, outMs = type === 'fade' ? 140 : T_OUT;
    function finish() { if (ov.parentNode) ov.parentNode.removeChild(ov); box._fxBusy = false; }
    function open() {
      ov.classList.remove('is-shut'); ov.classList.add('is-out');
      if (api.out) api.out(outMs);
      setTimeout(finish, outMs + 120);
    }
    if (opt.revealOnly) {
      if (api.cover) api.cover(0, true);
      if (swap) swap();
      requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.remove('fx-instant'); setTimeout(open, opt.delay || 60); }); });
      return;
    }
    void ov.offsetWidth;
    requestAnimationFrame(function () {
      ov.classList.add('is-shut');
      if (api.cover) api.cover(shutMs, false);
      setTimeout(function () { if (swap) swap(); setTimeout(open, holdMs); }, shutMs);
    });
  }

  var BUILD = {
    fade: function () { return {}; },
    doors: function (ov) {
      ov.appendChild(el('div', 'fx-door l')); ov.appendChild(el('div', 'fx-door r'));
      ov.appendChild(el('i', 'fx-seam')); ov.appendChild(el('i', 'fx-spark'));
    },
    shatter: function (ov, box) {
      var W = box.clientWidth || 1, H = box.clientHeight || 1;
      var cx = rnd(.35, .65) * 100, cy = rnd(.35, .65) * 100;
      // points around the perimeter (always incl. the 4 corners), in order
      var per = [[0, 0], [100, 0], [100, 100], [0, 100]], pts = [];
      var cuts = [0, .25, .5, .75];
      var t = [];
      for (var k = 0; k < 4; k++) { t.push(cuts[k]); t.push(cuts[k] + rnd(.06, .12)); t.push(cuts[k] + rnd(.13, .19)); }
      t.sort(function (a, b) { return a - b; });
      t.forEach(function (u) {
        var side = Math.floor(u * 4) % 4, f = (u * 4) % 1, a = per[side], b = per[(side + 1) % 4];
        pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      });
      var svg = '<svg class="fx-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">';
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length];
        var s = el('i', 'fx-shard');
        s.style.clipPath = 'polygon(' + cx + '% ' + cy + '%,' + p[0] + '% ' + p[1] + '%,' + q[0] + '% ' + q[1] + '%)';
        var mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy, len = Math.sqrt(mx * mx + my * my) || 1;
        var dx = mx / len, dy = my / len;
        s.style.setProperty('--ix', (dx * W * .5).toFixed(0) + 'px'); s.style.setProperty('--iy', (dy * H * .5).toFixed(0) + 'px');
        s.style.setProperty('--ir', rnd(-40, 40).toFixed(0) + 'deg');
        s.style.setProperty('--ox', (dx * W * .9).toFixed(0) + 'px'); s.style.setProperty('--oy', (dy * H * .9 + H * .2).toFixed(0) + 'px');
        s.style.setProperty('--or', rnd(-70, 70).toFixed(0) + 'deg');
        s.style.setProperty('--d', (i * 9) + 'ms');
        ov.appendChild(s);
        svg += '<path d="M' + cx + ' ' + cy + 'L' + p[0] + ' ' + p[1] + '" stroke="#ffe29a" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>';
      }
      svg += '</svg>';
      ov.insertAdjacentHTML('beforeend', svg);
    },
    ink: function (ov, box) {
      var W = box.clientWidth || 1, H = box.clientHeight || 1, S = Math.ceil(Math.sqrt(W * W + H * H) * 1.8);
      // comic ink splat: spiky blob + drops, inner radius big enough to cover the box
      var n = 18, d = '';
      for (var i = 0; i <= n; i++) {
        var a = i / n * Math.PI * 2, r = (i % 2 ? rnd(66, 74) : rnd(84, 98));
        d += (i ? 'L' : 'M') + (100 + Math.cos(a) * r).toFixed(1) + ' ' + (100 + Math.sin(a) * r).toFixed(1);
      }
      var drops = '';
      for (var j = 0; j < 7; j++) { var b = rnd(0, 6.28), rr = rnd(86, 98); drops += '<circle cx="' + (100 + Math.cos(b) * rr).toFixed(1) + '" cy="' + (100 + Math.sin(b) * rr).toFixed(1) + '" r="' + rnd(2, 5).toFixed(1) + '"/>'; }
      ov.insertAdjacentHTML('beforeend', '<svg width="' + S + '" height="' + S + '" viewBox="0 0 200 200"><g fill="#0b0306">' +
        '<path d="' + d + 'Z" stroke="#b3121b" stroke-width="2.5"/>' + drops + '</g>' +
        '<circle cx="100" cy="100" r="40" fill="none" stroke="#ffd77a" stroke-width="1.4" stroke-dasharray="1.5 4"/></svg>');
    },
    goo: function (ov, box) {
      var c = el('canvas'); ov.appendChild(c);
      var W = box.clientWidth || 1, H = box.clientHeight || 1, sc = Math.min(.5, 520 / Math.max(W, H));
      c.width = Math.max(32, Math.round(W * sc)); c.height = Math.max(32, Math.round(H * sc));
      var g = c.getContext('2d'), w = c.width, h = c.height, diag = Math.sqrt(w * w + h * h);
      var blobs = [], tend = [], i;
      var anchors = [[0, 0], [w, 0], [w, h], [0, h], [w / 2, 0], [w / 2, h], [0, h / 2], [w, h / 2]];
      for (i = 0; i < anchors.length; i++) blobs.push({ x: anchors[i][0], y: anchors[i][1], r: diag * rnd(.32, .48), s: rnd(0, 9), d: rnd(0, .25) });
      blobs.push({ x: w * rnd(.4, .6), y: h * rnd(.4, .6), r: diag * .62, s: rnd(0, 9), d: .35 });
      for (i = 0; i < 12; i++) {
        var side = i % 4, x0 = side === 1 ? w : side === 3 ? 0 : rnd(0, w), y0 = side === 0 ? 0 : side === 2 ? h : rnd(0, h);
        tend.push({ x: x0, y: y0, tx: w * rnd(.25, .75), ty: h * rnd(.25, .75), wob: rnd(.6, 1.4), s: rnd(0, 9), wd: rnd(5, 11) * (w / 260) });
      }
      var p = 0, from = 0, to = 0, t0 = 0, dur = 1, raf = 0, clock = 0;
      function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
      function draw() {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#060207'; g.strokeStyle = '#060207'; g.lineCap = 'round';
        // tendrils first (they lead), then blobs swell
        for (var k = 0; k < tend.length; k++) {
          var T = tend[k], L = Math.min(1, p * 1.6), steps = 14;
          g.beginPath(); g.moveTo(T.x, T.y);
          for (var j = 1; j <= steps; j++) {
            var f = j / steps * L, nx = T.x + (T.tx - T.x) * f, ny = T.y + (T.ty - T.y) * f;
            var off = Math.sin(f * 9 * T.wob + clock * 7 + T.s) * 14 * (w / 260) * f;
            g.lineTo(nx + off, ny - off * .6);
          }
          g.lineWidth = T.wd * (1 + p * 2.5); g.stroke();
        }
        for (var b = 0; b < blobs.length; b++) {
          var B = blobs[b], q = Math.max(0, Math.min(1, (p - B.d) / (1 - B.d))), R = B.r * q;
          if (R < 1) continue;
          g.beginPath();
          for (var a = 0; a <= 32; a++) {
            var ang = a / 32 * Math.PI * 2;
            var rr = R * (1 + .16 * Math.sin(ang * 3 + clock * 5 + B.s) + .09 * Math.sin(ang * 7 - clock * 8 + B.s * 2));
            var X = B.x + Math.cos(ang) * rr, Y = B.y + Math.sin(ang) * rr;
            if (a) g.lineTo(X, Y); else g.moveTo(X, Y);
          }
          g.closePath(); g.fill();
          g.lineWidth = 1.4; g.strokeStyle = 'rgba(150,30,70,.55)'; g.stroke(); g.strokeStyle = '#060207';
        }
      }
      function loop(now) {
        var x = Math.min(1, (now - t0) / dur); p = from + (to - from) * ease(x); clock = now / 1000;
        draw();
        if (x < 1) raf = requestAnimationFrame(loop); else raf = 0;
      }
      function anim(a, bb, ms) { from = a; to = bb; dur = Math.max(1, ms); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(loop); }
      return {
        cover: function (ms, instant) { if (instant) { p = 1; clock = performance.now() / 1000; draw(); } else anim(0, 1, ms + 60); },
        out: function (ms) { anim(1, 0, ms); }
      };
    }
  };
  window.ArtifactFX = { play: play };

  /* ================= hero intro: doors open on the landing ================= */
  var landing = doc.querySelector('.landing');
  if (landing && !reduced()) play(landing, null, { type: 'doors', revealOnly: true, delay: 380, quiet: true });

  /* rune ring around the core */
  var core = doc.getElementById('core');
  if (core && landing) { var ring = el('i', 'fx-runes'); ring.setAttribute('aria-hidden', 'true'); landing.insertBefore(ring, core); }

  /* ================= live backgrounds: a transition the moment each one opens ================= */
  [].slice.call(doc.querySelectorAll('.sector')).forEach(function (s) {
    var box = s.querySelector('.bg-sticky'); if (!box) return;
    var done = false;
    function go() { if (done || !s.classList.contains('is-open')) return; done = true; mo.disconnect(); play(box, null, { revealOnly: true, delay: 140 }); }
    var mo = new MutationObserver(go); mo.observe(s, { attributes: true, attributeFilter: ['class'] });
    go();
  });

  /* ================= gallery: transition on every slide change ================= */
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
      if (doc.hidden) return;
      var r = stage.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight) return;
      play(stage, null);
    });
    slides.forEach(function (s) { gmo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  }

  /* ================= lightbox ================= */
  if (stage && slides.length) {
    var imgs = slides.map(function (s) { return s.querySelector('img'); });
    var lb = el('div', 'fx-lb'); lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Gallery image viewer');
    var frame = el('div', 'fx-lb-frame'), big = el('img'); big.alt = ''; big.draggable = false; frame.appendChild(big);
    var count = el('p', 'fx-lb-count'), cap = el('p', 'fx-lb-cap');
    function btn(cls, label, html) { var b = el('button', 'fx-lb-btn ' + cls); b.type = 'button'; b.setAttribute('aria-label', label); b.innerHTML = html; return b; }
    var prev = btn('fx-lb-prev', 'Previous image', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 L7 12 L15 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var next = btn('fx-lb-next', 'Next image', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 L17 12 L9 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    var close = btn('fx-lb-close', 'Close image viewer', '&times;');
    lb.appendChild(close); lb.appendChild(count); lb.appendChild(frame); lb.appendChild(cap); lb.appendChild(prev); lb.appendChild(next);
    doc.body.appendChild(lb);
    var cur = 0, isOpen = false, lastFocus = null, n = imgs.length;
    function pad(x) { return (x < 10 ? '0' : '') + x; }
    function setImg(i) { cur = (i + n) % n; big.src = imgs[cur].currentSrc || imgs[cur].src; big.alt = imgs[cur].alt; cap.textContent = imgs[cur].alt; count.textContent = pad(cur + 1) + ' / ' + pad(n); }
    function openLb(i) {
      lastFocus = doc.activeElement; setImg(i); isOpen = true;
      lb.classList.add('is-open'); doc.documentElement.classList.add('fx-lock');
      setTimeout(function () { close.focus(); }, 30);
      play(frame, null, { revealOnly: true, delay: 40 });
    }
    function closeLb() {
      if (!isOpen) return; isOpen = false; lb.classList.remove('is-open'); doc.documentElement.classList.remove('fx-lock');
      var dots = car.querySelectorAll('.car-dots button'); if (dots[cur] && cur !== activeIndex()) dots[cur].click();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function step(d) { var to = cur + d; play(frame, function () { setImg(to); }); }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    close.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!isOpen) return;
      if (e.key === 'Escape') { closeLb(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
      else if (e.key === 'Tab') { // keep focus inside
        var f = [close, prev, next], k = f.indexOf(doc.activeElement);
        e.preventDefault(); f[(k + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    });
    var lx = 0, ly = 0, ld = false;
    lb.addEventListener('pointerdown', function (e) { ld = true; lx = e.clientX; ly = e.clientY; });
    lb.addEventListener('pointerup', function (e) {
      if (!ld) return; ld = false; var dx = e.clientX - lx, dy = e.clientY - ly;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    });
    // open: tap on the centred image (not after a swipe), or the Enlarge badge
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

  /* ================= living embers ================= */
  if (!reduced()) {
    var cv = el('canvas', 'fx-embers'); cv.setAttribute('aria-hidden', 'true'); doc.body.appendChild(cv);
    var ctx = cv.getContext('2d'), EW = 0, EH = 0, parts = [], N = 26, lastT = 0;
    function size() { EW = cv.width = Math.round(window.innerWidth); EH = cv.height = Math.round(window.innerHeight); }
    size(); window.addEventListener('resize', size);
    function spawn(p, init) { p.x = Math.random() * EW; p.y = init ? Math.random() * EH : EH + 10; p.v = rnd(.25, .9); p.r = rnd(1, 2.8); p.ph = rnd(0, 6.3); p.hue = Math.random() < .7 ? 'rgba(255,150,60,' : 'rgba(255,215,122,'; return p; }
    for (var e = 0; e < N; e++) parts.push(spawn({}, true));
    function tick(now) {
      requestAnimationFrame(tick);
      if (doc.hidden || now - lastT < 33) return; lastT = now;
      ctx.clearRect(0, 0, EW, EH);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i]; p.y -= p.v * 1.6; p.x += Math.sin(now / 900 + p.ph) * .5;
        if (p.y < -10) spawn(p, false);
        var a = .35 + .35 * Math.sin(now / 300 + p.ph);
        ctx.fillStyle = p.hue + a.toFixed(2) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }
})();
