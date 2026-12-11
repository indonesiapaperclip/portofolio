/* ============================================================
   glass-nav.js — state navbar kaca saat halaman di-scroll.
   Dimuat di semua halaman yang memakai [data-nav-glass].
   ============================================================ */
(function () {
  'use strict';

  function init() {
    var navs = document.querySelectorAll('[data-nav-glass]');
    if (!navs.length) return;

    var ticking = false;
    function update() {
      var scrolled = window.scrollY > 24;
      Array.prototype.forEach.call(navs, function (nav) {
        nav.classList.toggle('is-scrolled', scrolled);
      });
      ticking = false;
    }

    update();
    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(update);
      },
      { passive: true }
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
