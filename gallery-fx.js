/* Artifact.AI Studio – gallery image-change transitions (root site).
   Four transitions rotate in order: blast doors -> living black matter -> panel shatter -> ink burst.
   Plays only inside the gallery stage when the active slide changes (arrows, swipe, dots, keyboard, autoplay).
   With reduced motion the SAME effects play, just shorter (--k). Vanilla JS, no libraries. */
(function () {
  'use strict';
  var doc = document;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var K = RM ? 0.62 : 0.8;
  function el(tag, cls) { var e = doc.createElement(tag); if (cls) e.className = cls; return e; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  var ORDER = ['doors', 'goo', 'shatter', 'ink'], turn = 0;
  var T_SHUT = Math.round(260 * K), T_HOLD = 30, T_OUT = Math.round(340 * K);   /* ~500-540 ms total */
  var SFX = { doors: ['KLANG!', 'SLAM!'], goo: ['SHLURP!', 'GLORP!'], shatter: ['KRAK!', 'SMASH!'], ink: ['SPLAT!', 'BOOM!'] };
  function sfxSize(W, H) { return Math.round(Math.max(40, Math.min(W * 0.17, H * 0.32))); }

  function play(box) {
    if (!box || box._gfxBusy) return false;
    var type = ORDER[turn++ % ORDER.length];
    box._gfxBusy = true;
    var ov = el('div', 'gfx-ov gfx-' + type); ov.setAttribute('aria-hidden', 'true'); ov.style.setProperty('--k', K);
    BUILD[type](ov, box);
    var s = el('span', 'gfx-sfx'); var w = SFX[type]; s.textContent = w[Math.floor(Math.random() * w.length)];
    s.style.fontSize = sfxSize(box.clientWidth || innerWidth, box.clientHeight || innerHeight) + 'px'; ov.appendChild(s);
    box.appendChild(ov);
    void ov.offsetWidth;
    requestAnimationFrame(function () {
      ov.classList.add('is-shut');
      setTimeout(function () {
        setTimeout(function () {
          ov.classList.remove('is-shut'); ov.classList.add('is-out');
          setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); box._gfxBusy = false; }, T_OUT + 140);
        }, T_HOLD);
      }, T_SHUT);
    });
    return true;
  }

  var BUILD = {
    doors: function (ov) {
      ov.appendChild(el('div', 'gfx-door l')); ov.appendChild(el('div', 'gfx-door r'));
      ov.appendChild(el('i', 'gfx-seam')); ov.appendChild(el('i', 'gfx-spark'));
    },
    shatter: function (ov, box) {
      var W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight;
      var cx = rnd(.38, .62) * 100, cy = rnd(.38, .62) * 100;
      var per = [[0, 0], [100, 0], [100, 100], [0, 100]], pts = [], t = [];
      for (var k = 0; k < 4; k++) { t.push(k / 4); t.push(k / 4 + rnd(.06, .12)); t.push(k / 4 + rnd(.13, .19)); }
      t.sort(function (a, b) { return a - b; });
      t.forEach(function (u) { var side = Math.floor(u * 4) % 4, f = (u * 4) % 1, a = per[side], b = per[(side + 1) % 4]; pts.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); });
      var svg = '<svg class="gfx-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">';
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], q = pts[(i + 1) % pts.length], s = el('i', 'gfx-shard');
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
      var n = 18, d = '';
      for (var i = 0; i <= n; i++) { var a = i / n * Math.PI * 2, r = (i % 2 ? rnd(66, 72) : rnd(84, 98)); d += (i ? 'L' : 'M') + (100 + Math.cos(a) * r).toFixed(1) + ' ' + (100 + Math.sin(a) * r).toFixed(1); }
      var drops = '';
      for (var j = 0; j < 8; j++) { var b = rnd(0, 6.28), rr = rnd(86, 98); drops += '<circle cx="' + (100 + Math.cos(b) * rr).toFixed(1) + '" cy="' + (100 + Math.sin(b) * rr).toFixed(1) + '" r="' + rnd(2, 5).toFixed(1) + '"/>'; }
      ov.insertAdjacentHTML('beforeend', '<svg width="' + S + '" height="' + S + '" viewBox="0 0 200 200"><g fill="#0b0306">' +
        '<circle cx="100" cy="100" r="70"/><path d="' + d + 'Z" stroke="#b3121b" stroke-width="3"/>' + drops + '</g>' +
        '<circle cx="100" cy="100" r="34" fill="none" stroke="#ffd77a" stroke-width="1.6" stroke-dasharray="1.5 4"/></svg>');
    },
    goo: function (ov, box) {
      var W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, diag = Math.sqrt(W * W + H * H), i;
      var an = [[0, 0], [100, 0], [100, 100], [0, 100], [50, 0], [50, 100], [0, 50], [100, 50], [50, 50]];
      for (i = 0; i < an.length; i++) {
        var s = Math.round(diag * (i === 8 ? 1.05 : rnd(.62, .85))), b = el('i', 'gfx-blob');
        b.style.cssText = 'left:' + an[i][0] + '%;top:' + an[i][1] + '%;width:' + s + 'px;height:' + s + 'px;margin:' + (-s / 2) + 'px 0 0 ' + (-s / 2) + 'px;border-radius:' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '% / ' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '% ' + Math.round(rnd(38, 62)) + '%;';
        b.style.setProperty('--d', (i === 8 ? 70 : Math.round(rnd(0, 55))) + 'ms'); b.style.setProperty('--rot', Math.round(rnd(-40, 40)) + 'deg');
        ov.appendChild(b);
      }
      for (i = 0; i < 12; i++) {
        var side = i % 4, x0 = side === 1 ? 100 : side === 3 ? 0 : rnd(0, 100), y0 = side === 0 ? 0 : side === 2 ? 100 : rnd(0, 100);
        var tx = rnd(25, 75) / 100 * W, ty = rnd(25, 75) / 100 * H, sx = x0 / 100 * W, sy = y0 / 100 * H, L = Math.sqrt((tx - sx) * (tx - sx) + (ty - sy) * (ty - sy)), t = el('i', 'gfx-tend');
        t.style.cssText = 'left:' + x0 + '%;top:' + y0 + '%;width:' + Math.round(L) + 'px;height:' + Math.round(rnd(14, 30)) + 'px;margin-top:-10px;transform-origin:0 50%;--a:' + Math.atan2(ty - sy, tx - sx).toFixed(3) + 'rad;--d:' + Math.round(rnd(0, 40)) + 'ms;';
        ov.appendChild(t);
      }
    }
  };

  /* gallery: transition on every slide change */
  var car = doc.getElementById('carousel'), stage = car && car.querySelector('.car-stage');
  var slides = car ? [].slice.call(car.querySelectorAll('.slide')) : [];
  function activeIndex() { for (var i = 0; i < slides.length; i++) if (slides[i].classList.contains('is-active')) return i; return 0; }
  function warm(i) { var im = slides[i] && slides[i].querySelector('img'); if (im && im.decode) { try { im.decode().catch(function () {}); } catch (e) {} } }
  if (stage && slides.length) {
    car.classList.add('gfx-gal');
    var last = -1, ready = false;
    setTimeout(function () { last = activeIndex(); ready = true; }, 300);
    var gmo = new MutationObserver(function () {
      if (!ready) return;
      var a = activeIndex(); if (a === last) return; last = a;
      if (doc.hidden) return;
      var r = stage.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
      warm(a); warm((a + 1) % slides.length);
      play(stage);
    });
    slides.forEach(function (s) { gmo.observe(s, { attributes: true, attributeFilter: ['class'] }); });
  }
})();
