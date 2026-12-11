/* Artifact.AI Studio v2 — page behaviour (vanilla JS, nothing is loaded from or sent to any other site)
   - sectors open like portals as you arrive, and their loop video wakes up
   - background loops: lazy, one orientation-matched file each, paused when off-screen or tab hidden
   - reveal on scroll, title glitch, sector rail + nav highlight, scroll progress */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  var saveData = navigator.connection && (navigator.connection.saveData || /(^|-)2g$/.test(navigator.connection.effectiveType || ''));
  var hasIO = 'IntersectionObserver' in window;
  var inapp = root.classList.contains('inapp');

  /* ---------- sector portals + background loops ----------
     Loops always play (also with reduced motion / data saver: they are tiny, muted and he wants the site alive).
     Near the viewport they play, far away they pause. If the browser refuses autoplay, we retry on the first
     touch / scroll / click, and meanwhile a slow CSS zoom + light sweep keeps the still frame moving. */
  var sectors = [].slice.call(doc.querySelectorAll('.sector'));
  var usePortrait = window.innerWidth < window.innerHeight * 0.95 || window.innerWidth < 760;
  var vids = [];
  function prepVideo(v) {
    if (v.dataset.ready) return; v.dataset.ready = '1';
    var name = v.getAttribute('data-loop'), k = usePortrait ? 'p' : 'l';
    if (inapp) {                                       // Facebook/Messenger in-app browser: no autoplay, the poster image stays as a still background
      v.autoplay = false; v.removeAttribute('autoplay'); v.preload = 'none';
      v.poster = 'loops/' + name + '-' + k + '.jpg'; v.classList.add('is-ready'); v.parentNode.classList.add('bg-static'); return;
    }
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.setAttribute('autoplay', ''); v.setAttribute('loop', '');
    v.preload = 'auto';
    v.poster = 'loops/' + name + '-' + k + '.jpg';
    v.classList.add('is-ready');                       // the still frame fades in straight away
    v.src = 'loops/' + name + '-' + k + '.mp4';
    v.addEventListener('playing', function () { stillOff(v); });
    v.addEventListener('timeupdate', function () { if (v.currentTime > 0.05) stillOff(v); });
  }
  function stillOn(v) { var b = v.parentNode; if (b && !b.classList.contains('bg-still')) b.classList.add('bg-still'); armGesture(); }
  function stillOff(v) { var b = v.parentNode; if (b) b.classList.remove('bg-still'); }
  function playVideo(v) {
    if (!v.src) return;
    v.muted = true;
    var t0 = v.currentTime, p;
    try { p = v.play(); } catch (e) { stillOn(v); return; }
    if (p && p.catch) p.catch(function () { stillOn(v); });
    clearTimeout(v._chk);
    v._chk = setTimeout(function () { if (v.dataset.want === '1' && (v.paused || v.currentTime === t0)) stillOn(v); }, 2600);
  }
  var gestureArmed = false;
  function armGesture() {
    if (gestureArmed) return; gestureArmed = true;
    var evs = ['touchstart', 'pointerdown', 'click', 'scroll', 'keydown'];
    function retry() {
      evs.forEach(function (e) { window.removeEventListener(e, retry, true); }); gestureArmed = false;
      vids.forEach(function (v) { if (v.dataset.want === '1') playVideo(v); });
    }
    evs.forEach(function (e) { window.addEventListener(e, retry, { capture: true, passive: true }); });
  }
  sectors.forEach(function (s) {
    var v = s.querySelector('.bg-video'); if (!v) return; vids.push(v);
    if (!hasIO) { s.classList.add('is-open'); prepVideo(v); v.dataset.want = '1'; playVideo(v); return; }
    // load early (one and a half screens ahead), play while near, pause only when far away
    new IntersectionObserver(function (en) {
      var on = en[0].isIntersecting; v.dataset.want = on ? '1' : '0';
      if (on) { prepVideo(v); playVideo(v); } else if (v.src) v.pause();
    }, { rootMargin: '150% 0px' }).observe(s);
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) { s.classList.add('is-open'); prepVideo(v); v.dataset.want = '1'; playVideo(v); } }, { threshold: 0.05 }).observe(s);
  });
  doc.addEventListener('visibilitychange', function () {
    vids.forEach(function (v) { if (!v.src) return; if (doc.hidden) v.pause(); else if (v.dataset.want === '1') playVideo(v); });
  });

  /* ---------- reveal + glitch ---------- */
  var els = [].slice.call(doc.querySelectorAll('.sec-head, .card, .clip, .link-btn, .carousel, .more, .contact-block'));
  var idx = new Map();
  els.forEach(function (el) {
    var par = el.parentElement, i = idx.get(par) || 0; idx.set(par, i + 1);
    el.classList.add('reveal'); el.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms');
    if (el.classList.contains('link-btn')) el.style.setProperty('--dx', (i % 2 ? 22 : -22) + 'px');
  });
  function shown(el) {
    el.classList.add('in');
    var t = el.querySelector && el.querySelector('.sec-title');
    if (t && !reduce) { t.classList.add('glitch'); setTimeout(function () { t.classList.remove('glitch'); }, 800); }
    setTimeout(function () { el.classList.remove('reveal', 'in'); el.style.removeProperty('--d'); el.style.removeProperty('--dx'); }, 1700);
  }
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); shown(e.target); } }); }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.remove('reveal'); });

  /* ---------- progress, rail, current section ---------- */
  var bar = doc.querySelector('.scroll-progress i'), railFill = doc.querySelector('.rail-line b'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var m = root.scrollHeight - window.innerHeight, f = m > 0 ? Math.min(1, window.scrollY / m) : 0;
      if (bar) bar.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      if (railFill) railFill.style.transform = 'scaleY(' + f.toFixed(4) + ')';
      // scroll-scrubbed entry (technique from the Codrops 'Next project scroll morph'): the loop settles from
      // a slight zoom to rest as its section arrives; one style write per visible section, batched in this frame
      var vh = window.innerHeight;
      for (var i = 0; i < sectors.length; i++) {
        var r = sectors[i].getBoundingClientRect();
        if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) continue;
        var pr = Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.9)));
        sectors[i].style.setProperty('--p', pr.toFixed(3));
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var navLinks = [].slice.call(doc.querySelectorAll('.nav a, .rail a'));
  if (hasIO) {
    var so = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id === 'core-stage' ? 'top' : e.target.id;
        navLinks.forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    so.observe(doc.getElementById('core-stage'));
    sectors.forEach(function (s) { so.observe(s); });
  }

  /* ---------- floating logo button: only when the core itself is off-screen ---------- */
  doc.addEventListener('chat:ready', function (e) {
    var fab = e.detail && e.detail.fab, stage = doc.getElementById('core');
    if (!fab || !stage || !hasIO) return;
    var coreSeen = true, footSeen = false, foot = doc.querySelector('.footer');
    function sync() { fab.classList.toggle('is-away', coreSeen || footSeen); }
    new IntersectionObserver(function (en) { coreSeen = en[0].isIntersecting; sync(); }, { threshold: 0.3 }).observe(stage);
    if (foot) new IntersectionObserver(function (en) { footSeen = en[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(foot);
  });

  /* ---------- keyboard-safe chat: follow the visual viewport (phones with an on-screen keyboard) ---------- */
  var vv = window.visualViewport;
  if (vv) {
    var vvT = 0;
    var vvSet = function () {
      vvT = 0;
      var b = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      root.style.setProperty('--vvh', Math.round(vv.height) + 'px'); root.style.setProperty('--vvb', b + 'px');
    };
    var vvOn = function () { if (!vvT) vvT = requestAnimationFrame(vvSet); };
    vv.addEventListener('resize', vvOn); vv.addEventListener('scroll', vvOn);
  }
})();
