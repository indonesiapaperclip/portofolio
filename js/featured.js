/* ============================================================
   featured.js — slide "FEATURED PROJECT" di index.html
   Sumber data: data/projects.json (atau /api/projects bila
   dijalankan lewat Express). Hanya proyek berstatus tampil yang
   dipakai; bila tidak ada yang ditandai unggulan, dipakai 3
   proyek teratas. Semua teks masuk via textContent.
   ============================================================ */
(function () {
  'use strict';

  var wrap = document.getElementById('featuredSlides');
  if (!wrap) return;

  var MIN = 3;

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function isJson(res) {
    return (res.headers.get('content-type') || '').indexOf('json') !== -1;
  }

  function loadProjects() {
    return fetch('api/projects', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok || !isJson(res)) throw new Error('no api');
        return res.json();
      })
      .then(function (data) {
        return data.projects || [];
      })
      .catch(function () {
        return fetch('data/projects.json', { cache: 'no-store' })
          .then(function (res) {
            if (!res.ok) throw new Error('data/projects.json tidak ditemukan');
            return res.json();
          })
          .then(function (data) {
            return (data.projects || []).filter(function (p) {
              return p.status !== 'draf';
            });
          });
      });
  }

  function cover(project) {
    if (window.EYPlayer) return window.EYPlayer.thumbnail(project);
    return project.cover || 'image/dummy-img-900x600.jpg';
  }

  function buildSlide(project) {
    var slide = el('div', 'swiper-slide');
    // Klik slide tetap di homepage: putar video di lightbox (interactions.js),
    // bukan langsung pindah ke halaman portofolio. Ctrl/Cmd+klik tetap membuka tab baru.
    var card = el('button', 'ey-featured');
    card.type = 'button';
    card.setAttribute('aria-label', 'Putar proyek ' + (project.title || 'video'));

    var img = document.createElement('img');
    img.src = cover(project);
    img.alt = 'Cover ' + (project.title || 'proyek');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function () {
      img.src = 'image/dummy-img-900x600.jpg';
    });

    var shade = el('span', 'ey-featured__shade');
    var play = el('span', 'ey-featured__play');
    play.appendChild(el('i', 'fa-solid fa-play'));

    var text = el('span', 'ey-featured__text');
    text.appendChild(el('span', 'ey-featured__cat', project.category || 'Portfolio'));
    text.appendChild(el('span', 'ey-featured__title', project.title || 'Tanpa judul'));

    var metaBits = [];
    if (project.client) metaBits.push(project.client);
    if (project.year) metaBits.push(project.year);
    if (metaBits.length) text.appendChild(el('span', 'ey-featured__meta', metaBits.join(' · ')));

    card.appendChild(img);
    card.appendChild(shade);
    card.appendChild(play);
    card.appendChild(text);
    card.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) {
        window.open('portfolio.html?project=' + encodeURIComponent(project.slug || project.id || ''), '_blank', 'noopener');
        return;
      }
      if (window.EYInteractions && window.EYInteractions.openLightbox) {
        window.EYInteractions.openLightbox(project);
      }
    });
    slide.appendChild(card);
    return slide;
  }

  function render(projects) {
    var shown = projects.filter(function (p) {
      return p.featured;
    });
    if (!shown.length) shown = projects.slice(0, MIN);
    if (!shown.length) {
      wrap.appendChild(el('p', 'ey-empty', 'Belum ada proyek unggulan.'));
      return;
    }

    wrap.innerHTML = ''; // aman: hanya mengosongkan container
    // Loop coverflow butuh slide ekstra agar mulus tanpa mentok;
    // bila proyek unggulan < 6, render array digandakan otomatis.
    // Klik tetap membuka proyek asal (buildSlide menutup objek proyek).
    var renderList = shown.slice();
    while (renderList.length < 6) {
      renderList = renderList.concat(shown);
    }
    renderList.forEach(function (project) {
      wrap.appendChild(buildSlide(project));
    });

    if (typeof window.Swiper !== 'function') {
      wrap.classList.add('ey-featured-fallback');
      return;
    }

    /* eslint-disable no-new */
    var featuredSwiper = new window.Swiper('.swiper-video', {
      effect: 'coverflow',
      grabCursor: true,
      centeredSlides: true,
      // Maksimal 3 kartu terlihat di semua lebar (tengah + kiri/kanan);
      // loop tidak dibatasi — Swiper memutar ulang slide duplikat.
      slidesPerView: 3,
      spaceBetween: 0,
      centeredSlidesBounds: true,
      loop: true,
      loopedSlides: Math.min(renderList.length, 3),
      speed: 600,
      initialSlide: shown.length > 1 ? 1 : 0,
      coverflowEffect: { rotate: 14, stretch: 0, depth: 500, modifier: 1, slideShadows: true },
      navigation: {
        nextEl: '.ey-featured-next',
        prevEl: '.ey-featured-prev',
      },
      pagination: {
        el: '.ey-featured-pagination',
        type: 'bullets',
        clickable: true,
      },
      keyboard: { enabled: true },
      breakpoints: {
        360: { slidesPerView: 1, spaceBetween: 12, coverflowEffect: { scale: 1, modifier: 2, depth: 200 } },
        768: { slidesPerView: 2, spaceBetween: 16, coverflowEffect: { scale: 1, modifier: 2, depth: 200 } },
        1024: { slidesPerView: 3, spaceBetween: 24, centeredSlidesBounds: false },
      },
    });

    // Pagination sinkron ke proyek unik: slide hasil duplikasi (loop)
    // memetakan bullet hanya ke shown.length titik.
    function syncPagination() {
      var idx = featuredSwiper.realIndex % shown.length;
      var bullets = document.querySelectorAll('.ey-featured-pagination .swiper-pagination-bullet');
      bullets.forEach(function (b, i) {
        b.style.display = i < shown.length ? '' : 'none';
        b.classList.toggle('swiper-pagination-bullet-active', i === idx);
      });
    }
    if (renderList.length > shown.length) {
      featuredSwiper.on('slideChange', syncPagination);
      syncPagination();
    }
  }

  loadProjects()
    .then(render)
    .catch(function () {
      wrap.innerHTML = '';
      wrap.appendChild(el('p', 'ey-empty', 'Gagal memuat proyek unggulan.'));
    });
})();
