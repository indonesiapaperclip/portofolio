/* ============================================================
   player.js — resolver multi-sumber video
   YouTube · Vimeo · Instagram · file lokal, dengan fallback rapi
   bila platform memblokir embed.
   ============================================================ */
(function (global) {
  'use strict';

  var LABEL = {
    youtube: 'YouTube',
    vimeo: 'Vimeo',
    instagram: 'Instagram',
    file: 'Video',
  };

  function parseYouTubeId(url) {
    if (!url) return null;
    var patterns = [
      /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{6,})/i,
      /(?:youtu\.be\/)([\w-]{6,})/i,
      /(?:youtube(?:-nocookie)?\.com\/embed\/)([\w-]{6,})/i,
      /(?:youtube\.com\/shorts\/)([\w-]{6,})/i,
      /(?:youtube\.com\/live\/)([\w-]{6,})/i,
    ];
    for (var i = 0; i < patterns.length; i++) {
      var m = url.match(patterns[i]);
      if (m) return m[1];
    }
    return null;
  }

  function parseVimeoId(url) {
    if (!url) return null;
    var m = url.match(/vimeo\.com\/(?:video\/)?(\d{5,})/i);
    return m ? m[1] : null;
  }

  function parseInstagram(url) {
    if (!url) return null;
    var m = url.match(/instagram\.com\/(p|reel|reels|tv)\/([\w-]+)/i);
    if (!m) return null;
    var kind = m[1].toLowerCase() === 'reels' ? 'reel' : m[1].toLowerCase();
    return { kind: kind, code: m[2] };
  }

  function embedUrl(project) {
    var type = (project.sourceType || 'youtube').toLowerCase();
    var url = (project.sourceUrl || '').trim();

    if (type === 'youtube') {
      var yt = parseYouTubeId(url);
      return yt
        ? 'https://www.youtube-nocookie.com/embed/' + yt + '?rel=0&modestbranding=1&playsinline=1&autoplay=1'
        : null;
    }
    if (type === 'vimeo') {
      var vm = parseVimeoId(url);
      return vm ? 'https://player.vimeo.com/video/' + vm + '?dnt=1' : null;
    }
    if (type === 'instagram') {
      var ig = parseInstagram(url);
      if (!ig) return null;
      // Instagram hanya mengizinkan embed lewat path /embed
      return 'https://www.instagram.com/' + ig.kind + '/' + ig.code + '/embed/captioned/';
    }
    if (type === 'file') return url;
    return null;
  }

  function watchUrl(project) {
    return (project.sourceUrl || '').trim();
  }

  function thumbnail(project) {
    if (project.cover) return project.cover;
    if ((project.sourceType || '').toLowerCase() === 'youtube') {
      var yt = parseYouTubeId(project.sourceUrl);
      if (yt) return 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg';
    }
    return 'image/dummy-img-900x600.jpg';
  }

  function fallbackCard(project, reason) {
    var wrap = document.createElement('div');
    wrap.className = 'ey-player__fallback';
    wrap.style.backgroundImage = 'url("' + thumbnail(project) + '")';

    var note = document.createElement('p');
    note.textContent =
      reason ||
      'Pemutar ' +
        (LABEL[(project.sourceType || '').toLowerCase()] || 'video') +
        ' tidak dapat dimuat di halaman ini.';

    var link = document.createElement('a');
    link.className = 'ey-btn';
    link.href = watchUrl(project);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    // Aman: LABEL adalah map konstanta di file ini, bukan input pengguna.
    link.innerHTML =
      '<i class="fa-solid fa-arrow-up-right-from-square"></i> Buka di ' +
      (LABEL[(project.sourceType || '').toLowerCase()] || 'sumber asli');

    wrap.appendChild(note);
    wrap.appendChild(link);
    return wrap;
  }

  /**
   * Pasang player ke dalam elemen container.
   * @param {HTMLElement} el
   * @param {object} project
   */
  function mount(el, project) {
    if (!el || !project) return;
    el.innerHTML = '';

    var type = (project.sourceType || 'youtube').toLowerCase();
    var src = embedUrl(project);

    if (!src) {
      el.appendChild(fallbackCard(project, 'Link video tidak valid atau belum diisi.'));
      return;
    }

    if (type === 'file') {
      var video = document.createElement('video');
      video.controls = true;
      video.autoplay = true;
      video.muted = true;
      video.preload = 'metadata';
      video.poster = thumbnail(project);
      video.src = src;
      video.setAttribute('playsinline', '');
      video.addEventListener('error', function () {
        el.innerHTML = '';
        el.appendChild(fallbackCard(project, 'File video tidak dapat diputar.'));
      });
      el.appendChild(video);
      return;
    }

    var frame = document.createElement('iframe');
    frame.src = src;
    frame.loading = 'lazy';
    frame.title = project.title || 'Video';
    frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');

    var settled = false;
    var timer = setTimeout(function () {
      if (settled) return;
      settled = true;
      // Instagram & sebagian Vimeo kerap diam (X-Frame-Options / cookie pihak ketiga)
      el.innerHTML = '';
      el.appendChild(
        fallbackCard(
          project,
          'Pemutar ' + (LABEL[type] || 'video') + ' lambat atau diblokir. Klik untuk membuka di sumber asli.'
        )
      );
    }, type === 'instagram' ? 3200 : 2500);

    frame.addEventListener('load', function () {
      settled = true;
      clearTimeout(timer);
    });

    el.appendChild(frame);
  }

  /**
   * Toggle fullscreen pada elemen (panel modal / player).
   * Mengembalikan Promise bila browser mendukungnya.
   */
  function toggleFullscreen(target) {
    if (!target) return Promise.resolve(false);
    if (document.fullscreenElement) {
      if (document.exitFullscreen) return document.exitFullscreen().then(function () { return false; }).catch(function () { return false; });
      return Promise.resolve(false);
    }
    var req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (!req) return Promise.resolve(false);
    try {
      var p = req.call(target);
      return Promise.resolve(p).then(function () { return true; }).catch(function () { return false; });
    } catch (e) {
      return Promise.resolve(false);
    }
  }

  global.EYPlayer = {
    embedUrl: embedUrl,
    thumbnail: thumbnail,
    mount: mount,
    watchUrl: watchUrl,
    toggleFullscreen: toggleFullscreen,
  };
})(window);
