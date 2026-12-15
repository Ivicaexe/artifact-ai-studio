/* Artifact.AI Studio v2 — scripted assistant that lives in the core logo.
   No AI service: fixed answers + simple keyword matching. English only.
   It only talks about Artifact.AI Studio and never states a price or a date.
   Inquiries (site form + chat leads) are sent to the studio by email via Web3Forms. */

/* Web3Forms access key (public by design, it only delivers to the studio email). */
const W3F_KEY = "6be90a8e-6bf9-4532-a1de-91ac97402e62";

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
    { id: 'web', label: 'Websites & online presence' },
    { id: 'process', label: 'How does it work?' },
    { id: 'format', label: 'Formats' },
    { id: 'contact', label: 'Contact' }
  ];
  var A = {
    greet: { t: ['Hello, and welcome to Artifact.AI Studio! I\u2019m Artifact, the studio\u2019s automated assistant. I\u2019ll be happy to tell you about our custom AI videos, battles and transformations, websites and online presence, or how to start a project.'] },
    about: { t: ['Artifact.AI Studio creates custom AI videos and visuals, made to order for brands, businesses and creators.', 'Short-form clips for social media, logo and brand animations, product and ad visuals, characters and mascots, music-video and event visuals, custom battles and transformations, and image design \u2013 in whatever style your project needs.'], acts: [{ k: 'go', href: '#services', label: 'See all services' }, { k: 'go', href: '#battles', label: 'See our work' }] },
    order: { t: ['Tell us what you need: the idea, where it will be posted and any style or examples you like.', 'We create it, refine it with you, and you get ready-to-use files. You\u2019ll receive a personal offer directly from the studio.'], acts: ['email', 'phone', { k: 'go', href: '#how', label: 'How it works' }] },
    process: { t: ['1. Tell us what you need. 2. We create and refine it with you. 3. You get ready-to-use files, in the formats you need.'], acts: ['email', 'phone'] },
    price: { t: ['Thank you for your interest! Every project is different, so the studio sends you a personal offer directly.', 'Please leave your name and a contact below, and your request will be passed on right away.'], acts: ['email', 'phone'] },
    web: { t: ['We also build professional websites and complete online presence: Google Business profile, social media and branding, plus ads and shaping your ideas into a clear plan when needed.', 'Examples: this website, and Stratega Sah \u2013 a chess brand with a full presence on Google, Facebook, Instagram, TikTok and YouTube.'], acts: [{ k: 'lead', label: 'Request a website' }, { k: 'ext', href: 'https://www.youtube.com/@StrategaSah', label: 'Stratega Sah on YouTube' }, { k: 'go', href: '#services', label: 'See all services' }] },
    timing: { t: ['Timing depends on the project, so I can\u2019t promise dates here.', 'Mention your deadline when you get in touch and it will be agreed directly.'], acts: ['email', 'phone'] },
    format: { t: ['Vertical 9:16, ready to post on TikTok, Reels and Shorts. Horizontal (16:9) for YouTube, websites and screens is available on request.', 'Just say where the video will be used and you\u2019ll get the right format.'], acts: ['email', 'phone'] },
    watch: { t: ['You can see examples right here on the site, and more work on YouTube, Facebook and TikTok.'], acts: [{ k: 'go', href: '#battles', label: 'See our work' }, { k: 'ext', href: 'https://youtube.com/@artifact.aistudio-u9i', label: 'YouTube' }, { k: 'ext', href: 'https://www.facebook.com/MIaipro', label: 'Facebook' }, { k: 'ext', href: 'https://www.tiktok.com/@sectorcore', label: 'TikTok' }] },
    contact: { t: ['With pleasure. You can reach the studio directly by email, phone, WhatsApp or Viber, or leave your name and a contact below and we\u2019ll get back to you.'], acts: ['email', 'phone'] },
    thanks: { t: ['You\u2019re very welcome! Whenever you\u2019re ready, I\u2019m here to help with your project.'], acts: ['email', 'phone'] },
    bye: { t: ['Thank you for visiting Artifact.AI Studio. Whenever you have an idea, we\u2019ll be glad to hear from you.'], acts: ['email'] },
    unknown: { t: ['Thank you for your message \u2013 I can only help with Artifact.AI Studio topics, such as our AI videos, battles and transformations, websites and online presence, or how to get in touch. Please choose one of the questions below.'] }
  };

  var KW = {
    web: { 'website': 4, 'web site': 4, 'webshop': 3, 'landing page': 4, 'online presence': 5, 'google business': 4, 'social media': 2, 'branding': 2, 'seo': 3, 'stratega': 4, 'web stranica': 4, 'sajt': 4, 'site': 1 },
    price: { 'cena': 4, 'cenu': 4, 'koliko kosta': 5, 'koliko': 2, 'ponuda': 2, 'price': 3, 'cost': 3, 'how much': 4, 'pricing': 3, 'quote': 3, 'budget': 3, 'cheap': 2, 'expensive': 2, 'rate': 1, 'pay': 2, 'payment': 2, 'fee': 2, 'eur': 2, '$': 2, 'usd': 2 },
    timing: { 'deadline': 3, 'how long': 3, 'turnaround': 3, 'when will': 2, 'how fast': 3, 'urgent': 3, 'days': 1, 'delivery time': 4, 'ready by': 2, 'asap': 2 },
    format: { 'format': 3, 'vertical': 3, 'horizontal': 3, '9:16': 4, '16:9': 4, 'reels': 3, 'shorts': 3, 'resolution': 2, 'aspect': 3, 'delivery': 2, 'deliver': 2, 'landscape': 2, 'portrait': 2, 'file': 1, 'size': 1, 'tiktok': 1, 'instagram': 1 },
    process: { 'how does it work': 5, 'how it works': 5, 'process': 3, 'steps': 3, 'how do i order': 5, 'revision': 3, 'revisions': 3 },
    order: { 'order': 3, 'video': 1, 'ad': 1, 'product': 2, 'mascot': 3, 'animation': 2, 'event': 2, 'custom': 3, 'commission': 3, 'hire': 3, 'book': 1, 'intro': 2, 'brand': 2, 'creator': 1, 'work with': 3, 'make me': 3, 'make a': 2, 'service': 2, 'offer': 1, 'logo': 2, 'promo': 2, 'character design': 3, 'music video': 3, 'clip': 1, 'battle clip': 3, 'buy': 1, 'request': 2, 'collab': 2, 'cooperation': 3, 'collaborate': 3, 'saradnja': 4, 'saradnju': 4, 'porudzbina': 4, 'naruciti': 3, 'narucim': 3 },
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
  var note = el('p', 'chat-note', 'Automated assistant \u2013 offers are sent personally by the studio.');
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
    if (a.k === 'lead') { var lb = el('button', 'act act-link', a.label); lb.type = 'button'; lb.addEventListener('click', function () { startLead(['Great! Please leave your name and a contact below, and tell us briefly what you need. Your request goes straight to the studio.'], 'Websites & online presence'); }); return [lb]; }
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

  /* ---------- inquiries by email (Web3Forms) ---------- */
  var W3F_URL = 'https://api.web3forms.com/submit';
  function sendInquiry(data) {
    data.access_key = W3F_KEY;
    data.from_name = 'Artifact.AI Studio website';
    data.page = location.href.split('#')[0];
    return fetch(W3F_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error('send failed'); return j; }); });
  }
  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

  /* site contact form */
  var inq = doc.getElementById('inquiry-form');
  if (inq) {
    var st = inq.querySelector('.inq-status'), sb = inq.querySelector('button[type="submit"]');
    inq.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = inq.elements.name.value.trim(), contact = inq.elements.contact.value.trim(), msg = inq.elements.message.value.trim();
      st.className = 'inq-status';
      if (!name || !contact || !msg) { st.textContent = 'Please fill in your name, a contact and your message.'; st.classList.add('is-err'); return; }
      if (inq.elements.botcheck.checked) return;
      var data = { subject: 'Artifact.AI Studio \u2013 new website inquiry', name: name, contact: contact, message: msg, botcheck: '' };
      if (isEmail(contact)) data.email = contact;
      sb.disabled = true; st.textContent = 'Sending\u2026';
      sendInquiry(data).then(function () {
        inq.reset(); st.textContent = 'Thank you, ' + name + '! Your message has been sent. You\u2019ll get a personal answer soon.'; st.classList.add('is-ok');
      }).catch(function () {
        st.textContent = 'Sorry, the message could not be sent right now. Please use the email, phone, WhatsApp or Viber buttons below.'; st.classList.add('is-err');
      }).then(function () { sb.disabled = false; });
    });
  }
  [].slice.call(doc.querySelectorAll('[data-open-chat]')).forEach(function (b) {
    b.addEventListener('click', function () { openPanel(); });
  });

  /* chat lead capture */
  var LEAD_WORDS = ['price', 'cost', 'how much', 'pricing', 'quote', 'budget', 'cena', 'cenu', 'koliko', 'ponuda', 'order', 'hire', 'commission', 'buy', 'purchase', 'porudzbina', 'porud', 'naruciti', 'narucim', 'collab', 'cooperation', 'collaborate', 'partner', 'saradnja', 'saradnju', 'custom video', 'make me', 'make a', 'i need', 'i want', 'we need', 'would like', 'interested'];
  function wantsLead(text) {
    var s = norm(text);
    return LEAD_WORDS.some(function (w) { return s.indexOf(w.length <= 3 ? ' ' + w + ' ' : w) !== -1; });
  }
  function leadIntro(key) {
    if (key === 'price') return A.price.t;
    if (key === 'web') return ['Thank you for your interest in a website and online presence! Please leave your name and a contact below, and the studio will send you a personal offer directly.'];
    return ['Thank you for your interest! I\u2019ll gladly pass your request to the studio, and you\u2019ll receive a personal offer directly.', 'Please leave your name and a contact below.'];
  }
  function startLead(lines, visitorMsg) {
    var m = el('div', 'msg bot');
    lines.forEach(function (t) { m.appendChild(el('p', null, t)); });
    var f = el('form', 'lead-form'); f.setAttribute('autocomplete', 'on');
    var n = el('input'); n.type = 'text'; n.placeholder = 'Your name'; n.maxLength = 80; n.setAttribute('aria-label', 'Your name'); n.autocomplete = 'name';
    var c = el('input'); c.type = 'text'; c.placeholder = 'Email or phone'; c.maxLength = 120; c.setAttribute('aria-label', 'Email or phone');
    var d = el('input'); d.type = 'text'; d.placeholder = 'What do you need? (optional)'; d.maxLength = 300; d.setAttribute('aria-label', 'What do you need');
    var b = el('button', null, 'Send request'); b.type = 'submit';
    var err = el('p', 'lead-err'); err.setAttribute('role', 'status');
    f.appendChild(n); f.appendChild(c); f.appendChild(d); f.appendChild(b); f.appendChild(err);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = n.value.trim(), contact = c.value.trim(), extra = d.value.trim();
      if (!name || !contact) { err.textContent = 'Please enter your name and an email or phone.'; return; }
      var message = 'Visitor message in chat: ' + visitorMsg + (extra ? '\nDetails: ' + extra : '');
      var data = { subject: 'Artifact.AI Studio \u2013 chatbot lead', name: name, contact: contact, message: message, botcheck: '' };
      if (isEmail(contact)) data.email = contact;
      b.disabled = true; err.textContent = 'Sending\u2026';
      sendInquiry(data).then(function () {
        f.remove();
        var t = el('div', 'msg bot'); t.appendChild(el('p', null, 'Thank you, ' + name + '! Your request has been sent to the studio, and you\u2019ll receive a personal answer soon.'));
        var box = el('div', 'acts'); ['email', 'phone'].forEach(function (a) { actionNode(a).forEach(function (x) { box.appendChild(x); }); }); t.appendChild(box);
        log.appendChild(t); scrollLog();
      }).catch(function () {
        b.disabled = false; err.textContent = 'Sorry, it could not be sent right now. Please use the email, phone, WhatsApp or Viber buttons.';
      });
    });
    m.appendChild(f);
    var box2 = el('div', 'acts'); ['email', 'phone'].forEach(function (a) { actionNode(a).forEach(function (x) { box2.appendChild(x); }); }); m.appendChild(box2);
    log.appendChild(m); scrollLog();
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(function () { n.focus({ preventScroll: true }); }, 50);
  }
  function replyLead(key, text) {
    busy = true; talk(true);
    var typing = el('div', 'typing'); typing.setAttribute('aria-hidden', 'true'); typing.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(typing); scrollLog();
    setTimeout(function () {
      typing.remove(); startLead(leadIntro(key), text); renderQuick();
      setTimeout(function () { talk(false); busy = false; }, mqReduce.matches ? 0 : 900);
    }, mqReduce.matches ? 80 : 800);
  }
  function ask(text, forced) {
    if (busy) return; text = String(text).trim(); if (!text) return;
    addUser(text);
    var key = forced || intent(text);
    if (key === 'price' || forced === 'order' || ((key === 'order' || key === 'web' || key === 'contact' || key === 'unknown') && wantsLead(text))) replyLead(key, text);
    else reply(key);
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
