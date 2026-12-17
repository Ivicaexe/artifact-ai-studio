/* Artifact.AI Studio – VOICE CHAT (preview only, not on the main page yet).
   Free browser features only: SpeechRecognition (speak a question) and speechSynthesis (answers read aloud).
   Nothing is recorded or stored by the site; Chrome may use Google's speech service for recognition.
   If the browser can't do speech recognition, the mic button is simply not shown. */
(function () {
  'use strict';
  var doc = document;
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var TTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  var LOC = { en: 'en-US', sr: 'sr-RS', hr: 'hr-HR', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', pt: 'pt-BR', pl: 'pl-PL', ru: 'ru-RU' };
  /* a Serbian/Croatian voice can read the other language's Latin text well, so they back each other up */
  var VOICE_FALLBACK = { sr: ['sr', 'hr', 'bs'], hr: ['hr', 'sr', 'bs'] };
  function T(k) { return window.ArtifactI18n ? window.ArtifactI18n.t(k) : k; }
  function L() { return window.ArtifactI18n ? window.ArtifactI18n.lang : 'en'; }
  var CYR = { 'а':'a','б':'b','в':'v','г':'g','д':'d','ђ':'đ','е':'e','ж':'ž','з':'z','и':'i','ј':'j','к':'k','л':'l','љ':'lj','м':'m','н':'n','њ':'nj','о':'o','п':'p','р':'r','с':'s','т':'t','ћ':'ć','у':'u','ф':'f','х':'h','ц':'c','ч':'č','џ':'dž','ш':'š' };
  function toLatin(s) { return s.replace(/[\u0400-\u04FF]/g, function (ch) { var lo = ch.toLowerCase(), r = CYR[lo]; if (r == null) return ch; return ch === lo ? r : r.charAt(0).toUpperCase() + r.slice(1); }); }

  var css = doc.createElement('style');
  css.textContent = '.chat-form .chat-mic{background:linear-gradient(160deg,#ffd77a,#b07a1c);color:#1a0604;flex:none}' +
    '.chat-form .chat-mic.is-on{background:linear-gradient(160deg,#ff3b30,#9a1018);color:#fff;animation:micpulse 1s ease-in-out infinite}' +
    '@keyframes micpulse{50%{box-shadow:0 0 0 6px rgba(255,59,48,.35)}}' +
    '.chat-spk{width:40px;height:40px;display:grid;place-items:center;border-radius:8px;background:transparent;border:1px solid var(--line);color:var(--gold-hi);cursor:pointer}' +
    '.chat-spk svg{width:22px;height:22px}.chat-spk[aria-pressed="false"]{color:var(--muted)}.chat-spk[hidden]{display:none}' +
    '@media (pointer:coarse){.chat-form .chat-mic{width:56px;height:52px;border-radius:26px}.chat-spk{width:52px;height:52px}}' +
    '@media (prefers-reduced-motion:reduce){.chat-form .chat-mic.is-on{animation:none}}';
  doc.head.appendChild(css);

  var MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  var SPK_ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z"/></svg>';
  var SPK_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm18.7 1.7-1.4-1.4L18 11.6l-2.3-2.3-1.4 1.4 2.3 2.3-2.3 2.3 1.4 1.4 2.3-2.3 2.3 2.3 1.4-1.4-2.3-2.3z"/></svg>';

  function pickVoice(lang) {
    if (!TTS) return null;
    var vs = window.speechSynthesis.getVoices() || [], tries = VOICE_FALLBACK[lang] || [lang];
    for (var i = 0; i < tries.length; i++) {
      var exact = LOC[lang] && tries[i] === lang ? LOC[lang].toLowerCase() : null;
      for (var j = 0; j < vs.length; j++) { var vl = String(vs[j].lang).replace('_', '-').toLowerCase(); if (exact && vl === exact) return vs[j]; }
      for (j = 0; j < vs.length; j++) { vl = String(vs[j].lang).replace('_', '-').toLowerCase(); if (vl.split('-')[0] === tries[i]) return vs[j]; }
    }
    return null;
  }
  if (TTS) { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = function () {}; }

  function init(d) {
    var form = d.form, input = d.input, head = d.head;
    if (!form || !input) return;
    var send = form.querySelector('button[type="submit"]');
    var spkOn = false, usedMic = false;
    var spk = doc.createElement('button'); spk.type = 'button'; spk.className = 'chat-spk'; spk.hidden = true;
    function syncSpk() { spk.setAttribute('aria-pressed', spkOn ? 'true' : 'false'); spk.innerHTML = spkOn ? SPK_ON : SPK_OFF; spk.title = T(spkOn ? 'v.spkOn' : 'v.spkOff'); spk.setAttribute('aria-label', spk.title); }
    spk.addEventListener('click', function () { spkOn = !spkOn; if (!spkOn && TTS) window.speechSynthesis.cancel(); syncSpk(); });
    syncSpk();
    if (TTS && head) { var closeBtn = head.querySelector('.chat-close'); head.insertBefore(spk, closeBtn || null); }
    doc.addEventListener('artifact:lang', function () { syncSpk(); if (mic) syncMic(); });

    doc.addEventListener('chat:bot', function (e) {
      if (!spkOn || !TTS || !e.detail || !e.detail.el) return;
      var text = [].map.call(e.detail.el.querySelectorAll('p:not(.lead-err)'), function (p) { return p.textContent; }).join(' ').trim();
      if (!text) return;
      var lang = L(), v = pickVoice(lang);
      if (!v) return; /* no voice for this language on this phone: stay silent instead of reading it with a wrong accent */
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 1; u.pitch = 1;
      window.speechSynthesis.speak(u);
    });

    if (!SR) return; /* no speech recognition here (e.g. Firefox): no mic button at all */
    var mic = doc.createElement('button'); mic.type = 'button'; mic.className = 'chat-mic'; mic.innerHTML = MIC;
    function syncMic() { mic.setAttribute('aria-label', T(listening ? 'v.stop' : 'v.mic')); mic.title = mic.getAttribute('aria-label'); }
    form.insertBefore(mic, send || null);
    var rec = null, listening = false, ph = input.placeholder;
    syncMic();
    function stopUI() { listening = false; mic.classList.remove('is-on'); input.placeholder = T('c.ph'); syncMic(); }
    mic.addEventListener('click', function () {
      if (listening && rec) { rec.stop(); return; }
      if (TTS) window.speechSynthesis.cancel();
      if (!usedMic) { usedMic = true; if (TTS) { spkOn = true; spk.hidden = false; syncSpk(); } }
      rec = new SR(); rec.lang = LOC[L()] || 'en-US'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
      var finalText = '', errShown = false;
      rec.onresult = function (ev) {
        var interim = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) { var r = ev.results[i]; if (r.isFinal) finalText += r[0].transcript; else interim += r[0].transcript; }
        var shown = (finalText || interim).trim(); if (L() === 'sr') shown = toLatin(shown);
        input.value = shown;
      };
      rec.onerror = function (ev) {
        errShown = true; stopUI();
        input.value = ''; input.placeholder = T(ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'v.deny' : 'v.err');
      };
      rec.onend = function () {
        var text = finalText.trim(); if (L() === 'sr') text = toLatin(text);
        stopUI();
        if (text) { input.value = text; if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true })); }
        else if (!errShown) input.placeholder = T('v.err');
      };
      try { rec.start(); listening = true; mic.classList.add('is-on'); input.value = ''; input.placeholder = T('v.listen'); syncMic(); }
      catch (e) { stopUI(); }
    });
  }
  /* chat.js announces itself with its parts; if it was faster than us, find them in the page */
  var done = false;
  function go(d) { if (done) return; done = true; init(d); }
  doc.addEventListener('chat:ready', function (e) { go(e.detail || {}); });
  var p = doc.getElementById('chat-panel');
  if (p) go({ form: p.querySelector('.chat-form'), input: p.querySelector('.chat-form input'), head: p.querySelector('.chat-head'), panel: p });
})();
