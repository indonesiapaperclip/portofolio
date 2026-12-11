/* ============================================================
   video_embedded.js — jembatan kompatibilitas untuk markup lama.
   Halaman lama memakai .video-container[data-url] + .video-btn.
   Versi lama menambahkan <iframe> baru setiap klik sehingga player
   menumpuk; versi ini selalu mengosongkan kontainer lebih dulu dan
   menyerahkan pemutaran ke player.js (EYPlayer) bila tersedia.
   Catatan keamanan: innerHTML di sini HANYA dipakai untuk mengosongkan
   kontainer (string kosong), tidak pernah diisi data pengguna.
   ============================================================ */
(function () {
  'use strict';

  function inferType(url) {
    if (!url) return 'youtube';
    if (/youtu\.?be/.test(url)) return 'youtube';
    if (/vimeo\.com/.test(url)) return 'vimeo';
    if (/instagram\.com/.test(url)) return 'instagram';
    if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(url)) return 'file';
    return 'youtube';
  }

  function coverOf(container) {
    var bg = container.style.backgroundImage || '';
    var m = bg.match(/url\(["']?(.*?)["']?\)/);
    return m ? m[1] : '';
  }

  function toProject(container) {
    var url = container.getAttribute('data-url') || '';
    return {
      title: container.getAttribute('data-title') || 'Video',
      sourceType: inferType(url),
      sourceUrl: url,
      cover: coverOf(container),
    };
  }

  function plainEmbed(container, project) {
    container.innerHTML = ''; // aman: hanya mengosongkan
    var frame = document.createElement('iframe');
    frame.src = project.sourceUrl;
    frame.className = 'video-iframe';
    frame.setAttribute('frameborder', '0');
    frame.setAttribute('allowfullscreen', '');
    frame.setAttribute(
      'allow',
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
    );
    frame.title = project.title;
    container.appendChild(frame);
  }

  function bind() {
    var buttons = document.querySelectorAll('.video-btn');
    Array.prototype.forEach.call(buttons, function (btn) {
      if (btn.dataset.eyBound === '1') return;
      btn.dataset.eyBound = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var container = btn.closest('.video-container');
        if (!container) return;
        var project = toProject(container);
        if (window.EYPlayer && window.EYPlayer.mount) {
          window.EYPlayer.mount(container, project);
        } else {
          plainEmbed(container, project);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();