/* Artifact.AI Studio – "Latest works": fills the gallery with the newest YouTube videos.
   Reads data/youtube-feed.json (refreshed automatically by a GitHub Action from the channel's public feed).
   Lite embed: only the thumbnail loads; the youtube-nocookie player is inserted only when the visitor taps play.
   If the list is missing or empty, the section stays hidden. */
(function () {
  'use strict';
  var doc = document;
  var box = doc.getElementById('latest-works'), grid = doc.getElementById('latest-grid');
  if (!box || !grid || !window.fetch) return;
  var MAX = 12, videos = [];

  // Strings for the 10 site languages (kept here so the shared lang.js stays untouched while this is a preview).
  var S = {
    en: ['Latest works', 'The newest videos from our YouTube channel. Tap a video to watch it here.', 'Play video: {title}'],
    sr: ['Najnoviji radovi', 'Najnoviji klipovi sa našeg YouTube kanala. Dodirni klip da ga pogledaš ovde.', 'Pusti klip: {title}'],
    hr: ['Najnoviji radovi', 'Najnoviji videozapisi s našeg YouTube kanala. Dodirni video da ga pogledaš ovdje.', 'Pokreni video: {title}'],
    de: ['Neueste Arbeiten', 'Die neuesten Videos von unserem YouTube-Kanal. Tippe auf ein Video, um es hier anzusehen.', 'Video abspielen: {title}'],
    fr: ['Dernières créations', 'Les dernières vidéos de notre chaîne YouTube. Touchez une vidéo pour la regarder ici.', 'Lire la vidéo : {title}'],
    es: ['Últimos trabajos', 'Los vídeos más recientes de nuestro canal de YouTube. Toca un vídeo para verlo aquí.', 'Reproducir vídeo: {title}'],
    it: ['Ultimi lavori', 'I video più recenti del nostro canale YouTube. Tocca un video per guardarlo qui.', 'Riproduci il video: {title}'],
    pt: ['Trabalhos recentes', 'Os vídeos mais recentes do nosso canal no YouTube. Toque num vídeo para o ver aqui.', 'Reproduzir vídeo: {title}'],
    pl: ['Najnowsze prace', 'Najnowsze filmy z naszego kanału YouTube. Dotknij filmu, aby obejrzeć go tutaj.', 'Odtwórz film: {title}'],
    ru: ['Новые работы', 'Новые видео с нашего YouTube-канала. Нажмите на видео, чтобы посмотреть его здесь.', 'Смотреть видео: {title}']
  };
  var IDX = { 'latest.title': 0, 'latest.lead': 1, 'latest.play': 2 };
  function lang() { var l = window.ArtifactI18n && window.ArtifactI18n.lang; return S[l] ? l : 'en'; }
  function t(k, vars) {
    var v = S[lang()][IDX[k]];
    if (vars) Object.keys(vars).forEach(function (n) { v = v.split('{' + n + '}').join(vars[n]); });
    return v;
  }
  function texts() {
    [].forEach.call(box.querySelectorAll('[data-i18n]'), function (el) {
      var k = el.getAttribute('data-i18n');
      if (k in IDX) el.textContent = t(k);
    });
  }
  function okId(id) { return typeof id === 'string' && /^[A-Za-z0-9_-]{6,20}$/.test(id); }
  function label(btn, v) { btn.setAttribute('aria-label', t('latest.play', { title: v.title })); }

  function makeButton(v) {
    var btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'latest-btn';
    label(btn, v);
    var img = doc.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.width = 720; img.height = 1280;
    // vertical Shorts thumbnail first; fall back to the feed thumbnail if it does not exist
    img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.videoId) + '/oardefault.jpg';
    img.onerror = function () {
      img.onerror = function () { img.onerror = null; img.src = 'https://i.ytimg.com/vi/' + encodeURIComponent(v.videoId) + '/hqdefault.jpg'; };
      img.src = v.thumbnail || ('https://i.ytimg.com/vi/' + encodeURIComponent(v.videoId) + '/hqdefault.jpg');
    };
    var p = doc.createElement('span');
    p.className = 'latest-play';
    p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<svg viewBox="0 0 24 24" focusable="false"><path d="M8 5l11 7-11 7z"/></svg>';
    btn.appendChild(img); btn.appendChild(p);
    btn.addEventListener('click', function () { play(btn.closest('li'), v); });
    return btn;
  }

  function play(li, v) {
    var frame = li.querySelector('.frame');
    if (frame.querySelector('iframe')) return;
    // stop any other video playing in this section
    [].forEach.call(grid.querySelectorAll('iframe'), function (f) {
      var other = f.closest('li');
      other.querySelector('.frame').replaceChild(makeButton(videos[+other.getAttribute('data-i')]), f);
    });
    var ifr = doc.createElement('iframe');
    ifr.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.videoId) + '?autoplay=1&rel=0&playsinline=1&modestbranding=1';
    ifr.title = v.title;
    ifr.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
    ifr.referrerPolicy = 'strict-origin-when-cross-origin';
    ifr.setAttribute('allowfullscreen', '');
    frame.replaceChild(ifr, frame.querySelector('.latest-btn'));
  }

  function render(list) {
    videos = list;
    grid.textContent = '';
    list.forEach(function (v, i) {
      var li = doc.createElement('li');
      li.className = 'clip';
      li.setAttribute('data-i', i);
      var fig = doc.createElement('figure');
      fig.className = 'frame';
      fig.appendChild(makeButton(v));
      var cap = doc.createElement('figcaption');
      var idx = doc.createElement('span');
      idx.className = 'idx'; idx.setAttribute('aria-hidden', 'true');
      idx.textContent = (i + 1 < 10 ? '0' : '') + (i + 1);
      cap.appendChild(idx);
      cap.appendChild(doc.createTextNode(v.title));
      fig.appendChild(cap);
      li.appendChild(fig);
      grid.appendChild(li);
    });
    box.hidden = false;
  }

  doc.addEventListener('artifact:lang', function () {
    texts();
    [].forEach.call(grid.querySelectorAll('.latest-btn'), function (b) {
      label(b, videos[+b.closest('li').getAttribute('data-i')]);
    });
  });

  fetch('data/youtube-feed.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) {
      var list = (d && Array.isArray(d.videos) ? d.videos : []).filter(function (v) { return v && okId(v.videoId); })
        .slice(0, MAX).map(function (v) { return { videoId: v.videoId, title: String(v.title || ''), thumbnail: v.thumbnail }; });
      if (list.length) { render(list); texts(); }
    })
    .catch(function () { /* keep hidden */ });
})();
