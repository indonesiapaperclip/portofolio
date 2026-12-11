/* ============================================================
   theme.js — toggle Light/Dark, tersimpan di localStorage.
   Skrip inline kecil di <head> sudah menerapkan tema sebelum CSS
   (anti-flash); file ini hanya memasang tombol + sinkronisasi.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'ey-theme';

  function current() {
    var html = document.documentElement;
    return (html.getAttribute('data-ey-theme') || html.getAttribute('data-bs-theme') || 'dark') === 'light'
      ? 'light'
      : 'dark';
  }

  function apply(theme, save) {
    var html = document.documentElement;
    html.setAttribute('data-ey-theme', theme);
    html.setAttribute('data-bs-theme', theme);
    html.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f4f1ec' : '#151515');
    if (save) {
      try { localStorage.setItem(KEY, theme); } catch (e) { /* mode privat */ }
    }
    syncButtons(theme);
  }

  function syncButtons(theme) {
    var buttons = document.querySelectorAll('[data-ey-theme-toggle]');
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
      btn.setAttribute('aria-label', theme === 'light' ? 'Tema terang aktif. Ganti ke gelap.' : 'Tema gelap aktif. Ganti ke terang.');
      btn.title = theme === 'light' ? 'Tema terang (klik untuk gelap)' : 'Tema gelap (klik untuk terang)';
      var icon = btn.querySelector('i');
      if (icon) icon.className = theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    });
  }

  function init() {
    apply(current(), false);
    var buttons = document.querySelectorAll('[data-ey-theme-toggle]');
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        apply(current() === 'light' ? 'dark' : 'light', true);
      });
    });

    // Ikuti perubahan tema OS bila pengguna belum memilih manual.
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function (e) {
        var saved = null;
        try { saved = localStorage.getItem(KEY); } catch (err) { /* abaikan */ }
        if (!saved) apply(e.matches ? 'light' : 'dark', false);
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
