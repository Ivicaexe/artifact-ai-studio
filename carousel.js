/* Artifact.AI Studio v2 — gallery showcase carousel (vanilla JS).
   One image at a time (neighbours peek on wide screens), autoplay, swipe, arrows, dots,
   pause on hover/touch/focus, keyboard, pause button. Images are always shown whole (object-fit: contain). */
(function () {
  'use strict';
  var root = document.getElementById('carousel');
  if (!root) return;
  var stage = root.querySelector('.car-stage');
  var slides = [].slice.call(root.querySelectorAll('.slide'));
  var n = slides.length; if (!n) return;
  var dotsBox = root.querySelector('.car-dots'), count = root.querySelector('.car-count'), cap = root.querySelector('.car-caption');
  var prevB = root.querySelector('.car-prev'), nextB = root.querySelector('.car-next'), tog = root.querySelector('.car-toggle');
  var bar = root.querySelector('.car-progress i');
  var DURATION = 5200, TICK = 100;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cur = 0, elapsed = 0, userPaused = mqReduce.matches, hover = false, hold = 0, inView = true, focusIn = false;

  // dots
  var dots = slides.map(function (s, i) {
    var b = document.createElement('button'); b.type = 'button';
    b.setAttribute('aria-label', 'Show image ' + (i + 1) + ' of ' + n);
    b.addEventListener('click', function () { go(i, true); });
    dotsBox.appendChild(b); return b;
  });

  function off(i) { var o = ((i - cur) % n + n) % n; if (o > n / 2) o -= n; return o; }
  function pad(x) { return (x < 10 ? '0' : '') + x; }
  function render() {
    slides.forEach(function (s, i) {
      var o = off(i);
      s.style.setProperty('--o', o);
      s.classList.toggle('is-active', o === 0);
      s.classList.toggle('is-side', Math.abs(o) === 1);
      s.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
      s.style.zIndex = o === 0 ? 2 : (Math.abs(o) === 1 ? 1 : 0);
    });
    dots.forEach(function (d, i) { if (i === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    count.textContent = pad(cur + 1) + ' / ' + pad(n);
    var im = slides[cur].querySelector('img'); cap.textContent = im ? im.alt : '';
  }
  function go(i, user) {
    cur = ((i % n) + n) % n; elapsed = 0; setBar(0); render();
    if (user) hold = Date.now() + 7000;
  }
  function setBar(f) { if (bar) bar.style.transform = 'scaleX(' + f.toFixed(3) + ')'; }

  // autoplay timer
  function running() {
    return !userPaused && !hover && !focusIn && inView && !document.hidden && Date.now() > hold && !dragging;
  }
  setInterval(function () {
    if (!running()) return;
    elapsed += TICK; setBar(Math.min(1, elapsed / DURATION));
    if (elapsed >= DURATION) go(cur + 1, false);
  }, TICK);

  function syncToggle() {
    tog.classList.toggle('is-paused', userPaused);
    tog.setAttribute('aria-label', userPaused ? 'Play slideshow' : 'Pause slideshow');
    stage.setAttribute('aria-live', userPaused ? 'polite' : 'off');
    cap.setAttribute('aria-live', userPaused ? 'polite' : 'off');
  }
  tog.addEventListener('click', function () { userPaused = !userPaused; syncToggle(); });
  syncToggle();
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function () { if (mqReduce.matches) { userPaused = true; syncToggle(); } });

  prevB.addEventListener('click', function () { go(cur - 1, true); });
  nextB.addEventListener('click', function () { go(cur + 1, true); });

  // pause on hover (mouse), focus, offscreen
  root.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
  root.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hover = false; });
  root.addEventListener('focusin', function () { focusIn = true; });
  root.addEventListener('focusout', function () { focusIn = false; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      inView = en[0].isIntersecting;
      if (inView) loadAll();
    }, { threshold: 0.2 }).observe(root);
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) loadAll(); }, { rootMargin: '700px 0px' }).observe(root);
  }
  var loaded = false;
  function loadAll() { if (loaded) return; loaded = true; slides.forEach(function (s) { var im = s.querySelector('img'); im.loading = 'eager'; }); }

  // keyboard
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { go(cur - 1, true); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { go(cur + 1, true); e.preventDefault(); }
  });

  // swipe / drag (touch + mouse). Vertical scrolling keeps working (touch-action: pan-y).
  var dragging = false, sx = 0, sy = 0, dx = 0, pid = null, moved = false, locked = false;
  stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('.car-btn')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; dx = 0; moved = false; locked = false; dragging = true;
    hold = Date.now() + 7000; // touching pauses autoplay
  });
  stage.addEventListener('pointermove', function (e) {
    if (!dragging || e.pointerId !== pid) return;
    var mx = e.clientX - sx, my = e.clientY - sy;
    if (!moved) {
      if (Math.abs(mx) < 7) return;
      if (Math.abs(my) > Math.abs(mx)) { dragging = false; return; } // it's a vertical scroll
      moved = true; locked = true;
      try { stage.setPointerCapture(pid); } catch (er) {}
    }
    dx = mx;
    var a = slides[cur]; a.classList.add('is-dragging');
    var w = stage.clientWidth || 1, pr = Math.min(1, Math.abs(dx) / w);
    a.style.transform = 'translate3d(' + dx + 'px,0,0) scale(' + (1 - pr * 0.08) + ')';
    a.style.opacity = String(1 - pr * 0.7);
  });
  function endDrag(e) {
    if (!dragging && !moved) return;
    var was = moved, d = dx; dragging = false;
    var a = slides[cur]; a.classList.remove('is-dragging'); a.style.transform = ''; a.style.opacity = '';
    try { stage.releasePointerCapture(pid); } catch (er) {}
    if (was) {
      hold = Date.now() + 7000; suppressClick = true; setTimeout(function () { suppressClick = false; }, 60);
      var w = stage.clientWidth || 1;
      if (Math.abs(d) > Math.min(70, w * 0.14)) go(d < 0 ? cur + 1 : cur - 1, true);
    }
    moved = false; dx = 0;
  }
  var suppressClick = false;
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  // click on a neighbouring (peeking) image brings it to the centre
  stage.addEventListener('click', function (e) {
    if (suppressClick) return;
    var s = e.target.closest('.slide.is-side'); if (s) go(slides.indexOf(s), true);
  });

  // desktop-only gentle tilt of the active image
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  var tiltRaf = 0;
  stage.addEventListener('pointermove', function (e) {
    if (!fine.matches || mqReduce.matches || e.pointerType !== 'mouse' || dragging) return;
    if (tiltRaf) return;
    var cx = e.clientX, cy = e.clientY;
    tiltRaf = requestAnimationFrame(function () {
      tiltRaf = 0;
      var r = stage.getBoundingClientRect();
      var px = (cx - r.left) / r.width - 0.5, py = (cy - r.top) / r.height - 0.5;
      var im = slides[cur].querySelector('img');
      im.style.transform = 'rotateY(' + (px * 7).toFixed(2) + 'deg) rotateX(' + (-py * 5).toFixed(2) + 'deg)';
    });
  });
  stage.addEventListener('pointerleave', function () {
    slides.forEach(function (s) { s.querySelector('img').style.transform = ''; });
  });

  render();
})();
