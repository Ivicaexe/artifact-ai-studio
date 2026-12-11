/* Artifact.AI Studio v2 — scripted assistant that lives in the core logo.
   No AI service, no network: fixed answers + simple keyword matching. English only.
   It only talks about Artifact.AI Studio and never promises a price or a date. */

/* >>> Put the studio phone number here (international format, e.g. "+381601234567").
       While it is empty the phone / WhatsApp / Viber buttons stay hidden. <<< */
const PHONE = "+381659055000";

(function () {
  'use strict';
  var doc = document;
  var EMAIL = 'ivica.1986m@gmail.com';
  var SUBJECT = 'Custom clip request \u2013 Artifact.AI Studio';
  var MAIL = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(SUBJECT);
  var DIGITS = String(PHONE || '').replace(/\D/g, '');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- the knowledge (only facts that are already on the site) ---------- */
  var QUICK = [
    { id: 'about', label: 'What do you make?' },
    { id: 'order', label: 'Order a custom video' },
    { id: 'process', label: 'How does it work?' },
    { id: 'format', label: 'Formats' },
    { id: 'contact', label: 'Contact' }
  ];
  var A = {
    greet: { t: ['Hi, I\u2019m Artifact \u2013 the studio\u2019s automated assistant. Ask me what we make, how ordering works, which formats you get, or how to get in touch.'] },
    about: { t: ['Artifact.AI Studio creates custom AI videos and visuals, made to order for brands, businesses and creators.', 'Short-form clips for social media, logo and brand animations, product and ad visuals, characters and mascots, music-video and event visuals, custom battles and transformations, and image design \u2013 in whatever style your project needs.'], acts: [{ k: 'go', href: '#services', label: 'See all services' }, { k: 'go', href: '#battles', label: 'See our work' }] },
    order: { t: ['Tell us what you need: the idea, where it will be posted and any style or examples you like.', 'We create it, refine it with you, and you get ready-to-use files. The price depends on the project and is agreed individually.'], acts: ['email', 'phone', { k: 'go', href: '#how', label: 'How it works' }] },
    process: { t: ['1. Tell us what you need. 2. We create and refine it with you. 3. You get ready-to-use files, in the formats you need.'], acts: ['email', 'phone'] },
    price: { t: ['Every project is different, so the price is agreed individually \u2013 I can\u2019t quote prices here.', 'Send a short description of what you need and you\u2019ll get an answer directly.'], acts: ['email', 'phone'] },
    timing: { t: ['Timing depends on the project, so I can\u2019t promise dates here.', 'Mention your deadline when you get in touch and it will be agreed directly.'], acts: ['email', 'phone'] },
    format: { t: ['Vertical 9:16, ready to post on TikTok, Reels and Shorts. Horizontal (16:9) for YouTube, websites and screens is available on request.', 'Just say where the video will be used and you\u2019ll get the right format.'], acts: ['email', 'phone'] },
    watch: { t: ['You can see examples right here on the site, and more work on YouTube, Facebook and TikTok.'], acts: [{ k: 'go', href: '#battles', label: 'See our work' }, { k: 'ext', href: 'https://youtube.com/@artifact.aistudio-u9i', label: 'YouTube' }, { k: 'ext', href: 'https://www.facebook.com/MIaipro', label: 'Facebook' }, { k: 'ext', href: 'https://www.tiktok.com/@sectorcore', label: 'TikTok' }] },
    contact: { t: ['Reach the studio directly by email, phone, WhatsApp or Viber. Describe your idea and you\u2019ll get a personal answer.'], acts: ['email', 'phone'] },
    thanks: { t: ['You\u2019re welcome! When you\u2019re ready, the contact buttons are always here.'], acts: ['email', 'phone'] },
    bye: { t: ['Thanks for visiting Artifact.AI Studio. When you have an idea, get in touch any time.'], acts: ['email'] },
    unknown: { t: ['Sorry, I can only help with Artifact.AI Studio topics: what we make, ordering, formats and contact.', 'For anything else, please get in touch directly.'], acts: ['email', 'phone'] }
  };

  var KW = {
    price: { 'price': 3, 'cost': 3, 'how much': 4, 'pricing': 3, 'quote': 3, 'budget': 3, 'cheap': 2, 'expensive': 2, 'rate': 1, 'pay': 2, 'payment': 2, 'fee': 2, 'eur': 2, '$': 2, 'usd': 2 },
    timing: { 'deadline': 3, 'how long': 3, 'turnaround': 3, 'when will': 2, 'how fast': 3, 'urgent': 3, 'days': 1, 'delivery time': 4, 'ready by': 2, 'asap': 2 },
    format: { 'format': 3, 'vertical': 3, 'horizontal': 3, '9:16': 4, '16:9': 4, 'reels': 3, 'shorts': 3, 'resolution': 2, 'aspect': 3, 'delivery': 2, 'deliver': 2, 'landscape': 2, 'portrait': 2, 'file': 1, 'size': 1, 'tiktok': 1, 'instagram': 1 },
    process: { 'how does it work': 5, 'how it works': 5, 'process': 3, 'steps': 3, 'how do i order': 5, 'revision': 3, 'revisions': 3 },
    order: { 'order': 3, 'video': 1, 'ad': 1, 'product': 2, 'mascot': 3, 'animation': 2, 'event': 2, 'custom': 3, 'commission': 3, 'hire': 3, 'book': 1, 'intro': 2, 'brand': 2, 'creator': 1, 'work with': 3, 'make me': 3, 'make a': 2, 'service': 2, 'offer': 1, 'logo': 2, 'promo': 2, 'character design': 3, 'music video': 3, 'clip': 1, 'battle clip': 3, 'buy': 1, 'request': 2, 'collab': 2 },
    watch: { 'watch': 3, 'youtube': 3, 'see your': 2, 'where': 1, 'facebook': 3, 'tiktok': 2, 'shop': 2, 'merch': 3, 'redbubble': 3, 'follow': 2, 'link': 1, 'videos': 2, 'portfolio': 2, 'examples': 2, 'work': 1 },
    contact: { 'contact': 3, 'email': 3, 'e-mail': 3, 'mail': 2, 'phone': 3, 'call': 2, 'whatsapp': 3, 'viber': 3, 'reach': 3, 'talk to': 3, 'message': 2, 'number': 2, 'speak': 2, 'human': 3, 'person': 2 },
    about: { 'what do you make': 5, 'services': 2, 'what is': 1, 'what is this': 3, 'what s this': 3, 'about': 3, 'who': 2, 'artifact': 1, 'studio': 1, 'what do you': 3, 'what you do': 3, 'creator': 1, 'serbia': 2, 'tell me': 1, 'ai': 1, 'arhekton': 2, 'ārhekton': 2 },
    thanks: { 'thank': 4, 'thanks': 4, 'cheers': 3, 'great': 1, 'awesome': 2, 'cool': 1 },
    bye: { 'bye': 4, 'goodbye': 4, 'see you': 3, 'later': 1 },
    greet: { 'hi': 2, 'hello': 3, 'hey': 3, 'yo': 2, 'good morning': 3, 'good evening': 3 }
  };
  function norm(s) { return ' ' + String(s).toLowerCase().replace(/[^a-z0-9\u0101:$\-\/ ]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
  function intent(text) {
    var s = norm(text), best = null, top = 0;
    Object.keys(KW).forEach(function (k) {
      var sc = 0; Object.keys(KW[k]).forEach(function (w) {
        var needle = /^[a-z]{1,3}$/.test(w) ? ' ' + w + ' ' : (w.length > 3 ? w : ' ' + w);
        if (s.indexOf(needle) !== -1) sc += KW[k][w];
      });
      if (sc > top) { top = sc; best = k; }
    });
    return top >= 2 ? best : 'unknown';
  }

  /* ---------- DOM ---------- */
  function el(tag, cls, text) { var e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var fab = el('button', 'chat-fab is-away'); fab.type = 'button'; fab.setAttribute('aria-label', 'Open the Artifact.AI Studio assistant'); fab.setAttribute('aria-haspopup', 'dialog'); fab.setAttribute('aria-expanded', 'false');
  var fi = el('img'); fi.src = 'logo.png'; fi.alt = ''; fi.width = 68; fi.height = 71; fab.appendChild(fi);
  var fb = el('span', 'fab-badge'); fb.setAttribute('aria-hidden', 'true'); fb.innerHTML = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg><b>Ask</b>'; fab.appendChild(fb);

  var panel = el('div', 'chat-panel'); panel.id = 'chat-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Artifact.AI Studio assistant'); panel.tabIndex = -1;
  var head = el('div', 'chat-head'); var hi = el('img'); hi.src = 'logo-64.png'; hi.alt = ''; hi.width = 38; hi.height = 38;
  var ht = el('div', 'grow'); ht.appendChild(el('b', null, 'Ask Artifact')); ht.appendChild(el('small', null, 'Automated assistant \u00b7 Artifact.AI Studio'));
  var close = el('button', 'chat-close', '\u00d7'); close.type = 'button'; close.setAttribute('aria-label', 'Close chat');
  head.appendChild(hi); head.appendChild(ht); head.appendChild(close);
  var log = el('div', 'chat-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  var quick = el('div', 'chat-quick'); quick.setAttribute('aria-label', 'Quick questions');
  var form = el('form', 'chat-form'); form.setAttribute('autocomplete', 'off');
  var input = el('input'); input.type = 'text'; input.placeholder = 'Ask about a custom video\u2026'; input.maxLength = 160; input.setAttribute('aria-label', 'Your question'); input.enterKeyHint = 'send';
  var send = el('button'); send.type = 'submit'; send.setAttribute('aria-label', 'Send');
  send.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21.5 12 3 3.5l.02 6.5L15 12 3.02 14z"/></svg>';
  form.appendChild(input); form.appendChild(send);
  var note = el('p', 'chat-note', 'Scripted assistant \u2013 no prices or dates are promised here.');
  panel.appendChild(head); panel.appendChild(log); panel.appendChild(quick); panel.appendChild(form); panel.appendChild(note);
  doc.body.appendChild(panel); doc.body.appendChild(fab);

  /* ---------- behaviour ---------- */
  var isOpen = false, started = false, busy = false, lastFocus = null;
  function talk(on) { doc.documentElement.classList.toggle('core-talk', !!on); doc.dispatchEvent(new CustomEvent('core:talk', { detail: !!on })); }
  function scrollLog() { log.scrollTop = log.scrollHeight; }
  function addUser(text) { var m = el('div', 'msg user', text); log.appendChild(m); scrollLog(); }
  function actionNode(a) {
    if (a === 'email') { var m = el('a', 'act act-email', '\u2709 Email us'); m.href = MAIL; return [m]; }
    if (a === 'phone') {
      if (!DIGITS) return [];
      var tel = el('a', 'act act-phone', '\u260e Call'); tel.href = 'tel:' + (String(PHONE).trim().charAt(0) === '+' ? '+' : '') + DIGITS;
      var wa = el('a', 'act act-wa', 'WhatsApp'); wa.href = 'https://wa.me/' + DIGITS; wa.target = '_blank'; wa.rel = 'noopener';
      var vb = el('a', 'act act-viber', 'Viber'); vb.href = 'viber://chat?number=%2B' + DIGITS;
      return [tel, wa, vb];
    }
    var n = el('a', 'act act-link', a.label); n.href = a.href;
    if (a.k === 'ext') { n.target = '_blank'; n.rel = 'noopener'; } else n.addEventListener('click', function () { if (window.innerWidth < 720) setTimeout(closePanel, 150); });
    return [n];
  }
  function addBot(key) {
    var ans = A[key] || A.unknown, m = el('div', 'msg bot');
    ans.t.forEach(function (p) { m.appendChild(el('p', null, p)); });
    if (ans.acts) { var box = el('div', 'acts'); ans.acts.forEach(function (a) { actionNode(a).forEach(function (n) { box.appendChild(n); }); }); if (box.childNodes.length) m.appendChild(box); }
    log.appendChild(m); scrollLog();
  }
  function reply(key) {
    busy = true; talk(true);
    var typing = el('div', 'typing'); typing.setAttribute('aria-hidden', 'true'); typing.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(typing); scrollLog();
    var wait = mqReduce.matches ? 80 : 650 + Math.min(700, (A[key] ? A[key].t.join('').length : 80) * 3);
    setTimeout(function () {
      typing.remove(); addBot(key); renderQuick(key);
      setTimeout(function () { talk(false); busy = false; }, mqReduce.matches ? 0 : 900);
    }, wait);
  }
  function renderQuick(skip) {
    quick.innerHTML = '';
    QUICK.forEach(function (q) { if (q.id === skip) return; var c = el('button', 'chip', q.label); c.type = 'button'; c.addEventListener('click', function () { ask(q.label, q.id); }); quick.appendChild(c); });
  }
  function ask(text, forced) {
    if (busy) return; text = String(text).trim(); if (!text) return;
    addUser(text); reply(forced || intent(text));
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = input.value; input.value = ''; ask(v); });

  function openPanel(focusInput) {
    if (isOpen) return; isOpen = true; lastFocus = doc.activeElement;
    panel.classList.add('is-open'); fab.setAttribute('aria-expanded', 'true');
    if (!started) { started = true; reply('greet'); }
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    setTimeout(function () { (fine && focusInput !== false ? input : panel).focus({ preventScroll: true }); }, 60);
  }
  function closePanel() {
    if (!isOpen) return; isOpen = false; panel.classList.remove('is-open'); fab.setAttribute('aria-expanded', 'false');
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  fab.addEventListener('click', function () { isOpen ? closePanel() : openPanel(); });
  close.addEventListener('click', closePanel);
  doc.addEventListener('core:open', function () { isOpen ? closePanel() : openPanel(); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) closePanel(); });
  renderQuick();


  /* ---------- contact buttons on the page use the same email / phone ---------- */
  [].slice.call(doc.querySelectorAll('[data-contact-actions]')).forEach(function (box) {
    actionNode('phone').forEach(function (n) { n.classList.add('btn', 'btn-ghost'); box.appendChild(n); });
  });

  /* ---------- make it obvious that the logo talks: cue button + a greeting bubble ---------- */
  var cue = doc.getElementById('core-cue'), stageEl = doc.getElementById('core-stage');
  if (cue) cue.addEventListener('click', function () { isOpen ? closePanel() : openPanel(); });
  if (stageEl) {
    var greet = el('button', 'core-greet'); greet.type = 'button';
    greet.appendChild(el('b', null, 'Hi, I\u2019m Artifact!')); greet.appendChild(el('span', null, 'Need a custom AI video? Ask me.'));
    var gx = el('span', 'greet-x', '\u00d7'); gx.setAttribute('aria-hidden', 'true'); greet.appendChild(gx);
    greet.setAttribute('aria-label', 'Hi, I\u2019m Artifact. Need a custom AI video? Open the chat');
    stageEl.appendChild(greet);
    var gT1, gT2, gone = false;
    function hideGreet() { greet.classList.remove('is-on'); gone = true; clearTimeout(gT1); clearTimeout(gT2); }
    greet.addEventListener('click', function (e) { if (e.target === gx) { hideGreet(); return; } hideGreet(); openPanel(); });
    gT1 = setTimeout(function () { if (!isOpen && !gone) { greet.classList.add('is-on'); gT2 = setTimeout(hideGreet, 9000); } }, 2000);
    doc.addEventListener('core:open', hideGreet);
    fab.addEventListener('click', hideGreet);
    if (cue) cue.addEventListener('click', hideGreet);
  }
  doc.dispatchEvent(new CustomEvent('chat:ready', { detail: { fab: fab } }));
  if (/[?&]chat=open\b/.test(location.search)) setTimeout(function () { openPanel(false); }, 400);
})();
