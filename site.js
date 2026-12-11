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

  /* ---------- sector portals + background loops ---------- */
  var sectors = [].slice.call(doc.querySelectorAll('.sector'));
  var usePortrait = window.innerWidth < window.innerHeight * 0.95 || window.innerWidth < 760;
  function prepVideo(v) {
    if (v.dataset.ready) return; v.dataset.ready = '1';
    var name = v.getAttribute('data-loop'), k = usePortrait ? 'p' : 'l';
    v.poster = 'loops/' + name + '-' + k + '.jpg';
    v.classList.add('is-ready');                       // the still frame fades in straight away
    if (reduce || saveData) return;                    // reduced motion / data saver: still frame only
    v.src = 'loops/' + name + '-' + k + '.mp4'; v.muted = true; v.loop = true; v.playsInline = true;
  }
  function playVideo(v) { if (!v.src) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  sectors.forEach(function (s) {
    var v = s.querySelector('.bg-video'); if (!v) return;
    if (!hasIO) { s.classList.add('is-open'); prepVideo(v); playVideo(v); return; }
    new IntersectionObserver(function (en) { if (en[0].isIntersecting) prepVideo(v); }, { rootMargin: '120% 0px' }).observe(s);
    new IntersectionObserver(function (en) {
      var on = en[0].isIntersecting;
      if (on) { s.classList.add('is-open'); prepVideo(v); playVideo(v); } else if (v.src) v.pause();
    }, { threshold: 0.05 }).observe(s);
  });
  doc.addEventListener('visibilitychange', function () {
    sectors.forEach(function (s) { var v = s.querySelector('.bg-video'); if (!v || !v.src) return; if (doc.hidden) v.pause(); else if (s.classList.contains('is-open') && inView(s)) playVideo(v); });
  });
  function inView(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; }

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
})();
