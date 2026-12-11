/* Artifact.AI Studio v2 — scripted assistant that lives in the core logo.
   No AI service, no network: fixed answers + simple keyword matching. English only.
   It only talks about Artifact.AI Studio and never promises a price or a date. */

/* >>> Put the studio phone number here (international format, e.g. "+381601234567").
       While it is empty the phone / WhatsApp / Viber buttons stay hidden. <<< */
const PHONE = "";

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
    { id: 'about', label: 'What is Artifact.AI Studio?' },
    { id: 'order', label: 'Order a custom clip' },
    { id: 'format', label: 'Delivery format' },
    { id: 'watch', label: 'Where can I watch?' },
    { id: 'contact', label: 'Contact' }
  ];
  var A = {
    greet: { t: ['Hi! I\u2019m the Artifact.AI Studio assistant \u2013 an automated helper, not a person. Ask me about the studio, custom clips, formats or where to watch.'] },
    about: { t: ['Artifact.AI Studio makes brutal sci-fi AI characters, monsters and epic battles.', 'Everything is created by one self-taught creator from Serbia, who builds dark cinematic worlds frame by frame. FIGHT FOR ARTIFACT!'], acts: [{ k: 'go', href: '#battles', label: 'See the best battles' }] },
    order: { t: ['You can order a custom clip: AI battle scenes with original characters, character design, logo and promo animations, intros for brands or creators, and AI music-video visuals.', 'The price depends on your idea, so it is agreed individually. Please contact the creator with a short description of what you need.'], acts: ['email', 'phone', { k: 'go', href: '#services', label: 'See the services' }] },
    price: { t: ['I can\u2019t quote prices here \u2013 the price is agreed individually and depends on the idea.', 'Send a short description of what you want and the creator will get back to you personally.'], acts: ['email', 'phone'] },
    timing: { t: ['I can\u2019t promise delivery dates \u2013 timing depends on the project and is agreed directly with the creator.', 'Write to the creator with your idea and any deadline you have in mind.'], acts: ['email', 'phone'] },
    format: { t: ['Clips are made vertical (9:16) so they fit TikTok, Reels and Shorts.', 'A horizontal version is possible on request \u2013 just mention it when you contact the creator.'], acts: ['email', 'phone'] },
    watch: { t: ['You can watch the battles and the Ārhekton series right here on the site, and find more on YouTube, Facebook and TikTok.'], acts: [{ k: 'go', href: '#watch', label: 'Open the Watch section' }, { k: 'ext', href: 'https://youtube.com/@artifact.aistudio-u9i', label: 'YouTube' }, { k: 'ext', href: 'https://www.facebook.com/MIaipro', label: 'Facebook' }, { k: 'ext', href: 'https://www.tiktok.com/@sectorcore', label: 'TikTok' }, { k: 'ext', href: 'https://www.redbubble.com/people/arhekton/shop', label: 'Shop merch' }] },
    contact: { t: ['The best way to reach the creator is by email. Tell him what you need and he will answer personally.'], acts: ['email', 'phone'] },
    thanks: { t: ['You\u2019re welcome! FIGHT FOR ARTIFACT.'] },
    bye: { t: ['See you in the arena. If you want a custom clip, the email button is always here.'], acts: ['email'] },
    unknown: { t: ['Sorry, I can only help with Artifact.AI Studio topics: what the studio is, custom clips, formats and where to watch.', 'For anything else, please email the creator directly.'], acts: ['email', 'phone'] }
  };
  // keyword -> weight; the intent with the best total wins
  var KW = {
    price: { 'price': 3, 'cost': 3, 'how much': 4, 'pricing': 3, 'quote': 3, 'budget': 3, 'cheap': 2, 'expensive': 2, 'rate': 1, 'pay': 2, 'payment': 2, 'fee': 2, 'eur': 2, '$': 2, 'usd': 2 },
    timing: { 'deadline': 3, 'how long': 3, 'turnaround': 3, 'when will': 2, 'how fast': 3, 'urgent': 3, 'days': 1, 'delivery time': 4, 'ready by': 2, 'asap': 2 },
    format: { 'format': 3, 'vertical': 3, 'horizontal': 3, '9:16': 4, '16:9': 4, 'reels': 3, 'shorts': 3, 'resolution': 2, 'aspect': 3, 'delivery': 2, 'deliver': 2, 'landscape': 2, 'portrait': 2, 'file': 1, 'size': 1, 'tiktok': 1, 'instagram': 1 },
    order: { 'order': 3, 'custom': 3, 'commission': 3, 'hire': 3, 'book': 1, 'intro': 2, 'brand': 2, 'creator': 1, 'work with': 3, 'make me': 3, 'make a': 2, 'service': 2, 'offer': 1, 'logo': 2, 'promo': 2, 'character design': 3, 'music video': 3, 'clip': 1, 'battle clip': 3, 'buy': 1, 'request': 2, 'collab': 2 },
    watch: { 'watch': 3, 'youtube': 3, 'see your': 2, 'where': 1, 'facebook': 3, 'tiktok': 2, 'shop': 2, 'merch': 3, 'redbubble': 3, 'follow': 2, 'link': 1, 'videos': 2, 'portfolio': 2, 'examples': 2, 'work': 1 },
    contact: { 'contact': 3, 'email': 3, 'e-mail': 3, 'mail': 2, 'phone': 3, 'call': 2, 'whatsapp': 3, 'viber': 3, 'reach': 3, 'talk to': 3, 'message': 2, 'number': 2, 'speak': 2, 'human': 3, 'person': 2 },
    about: { 'what is': 1, 'what is this': 3, 'what s this': 3, 'about': 3, 'who': 2, 'artifact': 1, 'studio': 1, 'what do you': 3, 'what you do': 3, 'creator': 1, 'serbia': 2, 'tell me': 1, 'ai': 1, 'arhekton': 2, 'ārhekton': 2 },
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

  var panel = el('div', 'chat-panel'); panel.id = 'chat-panel'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Artifact.AI Studio assistant'); panel.tabIndex = -1;
  var head = el('div', 'chat-head'); var hi = el('img'); hi.src = 'logo-64.png'; hi.alt = ''; hi.width = 38; hi.height = 38;
  var ht = el('div', 'grow'); ht.appendChild(el('b', null, 'Artifact Core')); ht.appendChild(el('small', null, 'Automated assistant \u00b7 Artifact.AI Studio only'));
  var close = el('button', 'chat-close', '\u00d7'); close.type = 'button'; close.setAttribute('aria-label', 'Close chat');
  head.appendChild(hi); head.appendChild(ht); head.appendChild(close);
  var log = el('div', 'chat-log'); log.setAttribute('role', 'log'); log.setAttribute('aria-live', 'polite');
  var quick = el('div', 'chat-quick'); quick.setAttribute('aria-label', 'Quick questions');
  var form = el('form', 'chat-form'); form.setAttribute('autocomplete', 'off');
  var input = el('input'); input.type = 'text'; input.placeholder = 'Ask about Artifact.AI Studio\u2026'; input.maxLength = 160; input.setAttribute('aria-label', 'Your question'); input.enterKeyHint = 'send';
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
    if (a === 'email') { var m = el('a', 'act act-email', '\u2709 Email the creator'); m.href = MAIL; return [m]; }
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

  doc.dispatchEvent(new CustomEvent('chat:ready', { detail: { fab: fab } }));
  if (/[?&]chat=open\b/.test(location.search)) setTimeout(function () { openPanel(false); }, 400);
})();
