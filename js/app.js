/* ============================================================
   app.js — render portofolio dari data/projects.json
   Bekerja di Live Server (file statis) maupun lewat Express (/api/projects).
   Semua teks proyek dimasukkan via textContent (tidak ada innerHTML dari data).
   ============================================================ */
(function () {
  'use strict';

  // Catatan keamanan: innerHTML di file ini HANYA dipakai untuk mengosongkan
  // container (''), tidak pernah diisi data proyek. Semua teks proyek masuk
  // lewat textContent.

  var grid = document.getElementById('projectGrid');
  if (!grid) return; // halaman ini tidak memakai grid portofolio

  var filterBar = document.getElementById('projectFilters');
  var ALL = 'Semua';
  var state = { projects: [], filter: ALL };

  /* ── Pengambilan data ─────────────────────────────────── */
  function isJson(res) {
    return (res.headers.get('content-type') || '').indexOf('json') !== -1;
  }

  function loadProjects() {
    // 1) Lewat server Express: sudah difilter status oleh backend
    return fetch('api/projects', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (res) {
        if (!res.ok || !isJson(res)) throw new Error('no api');
        return res.json();
      })
      .then(function (data) {
        return data.projects || [];
      })
      .catch(function () {
        // 2) Live Server / file statis: baca JSON langsung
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

  /* ── Kartu ────────────────────────────────────────────── */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function buildCard(project) {
    var card = el('article', 'ey-card');
    card.setAttribute('data-reveal', 'zoom');
    card.setAttribute('data-category', project.category || '');
    card.setAttribute('data-slug', project.slug || '');

    var media = el('button', 'ey-card__media');
    media.type = 'button';
    media.setAttribute('aria-label', 'Putar ' + (project.title || 'video'));

    var img = document.createElement('img');
    img.src = window.EYPlayer ? window.EYPlayer.thumbnail(project) : project.cover || '';
    img.alt = 'Cover ' + (project.title || 'proyek');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.width = 640;
    img.height = 360;
    img.addEventListener('error', function () {
      img.src = 'image/dummy-img-900x600.jpg';
    });

    var play = el('span', 'ey-card__play');
    var icon = el('i', 'fa-solid fa-play');
    play.appendChild(icon);

    media.appendChild(img);
    media.appendChild(play);
    media.addEventListener('click', function () {
      openModal(project);
    });

    var body = el('div', 'ey-card__body');
    body.appendChild(el('span', 'ey-card__cat', project.category || 'Portfolio'));
    body.appendChild(el('h3', 'ey-card__title', project.title || 'Tanpa judul'));

    var metaBits = [];
    if (project.client) metaBits.push(project.client);
    if (project.year) metaBits.push(project.year);
    if (metaBits.length) body.appendChild(el('p', 'ey-card__meta', metaBits.join(' · ')));

    if (project.description) body.appendChild(el('p', 'ey-card__desc', project.description));

    var more = el('button', 'ey-card__more');
    more.type = 'button';
    more.appendChild(document.createTextNode('Lihat detail'));
    more.appendChild(el('i', 'fa-solid fa-arrow-right'));
    more.addEventListener('click', function () {
      openModal(project);
    });
    body.appendChild(more);

    card.appendChild(media);
    card.appendChild(body);
    if (project.featured) {
      var badge = el('span', 'ey-card__badge', 'Unggulan');
      card.appendChild(badge);
    }
    return card;
  }

  /* ── Filter ───────────────────────────────────────────── */
  function renderFilters() {
    if (!filterBar) return;
    // Kategori inti selalu tampil walau proyeknya belum ada — termasuk
    // "Company Profile" — agar tidak hilang diam-diam dari filter.
    var cats = [ALL, 'Company Profile'];
    state.projects.forEach(function (p) {
      var c = (p.category || '').trim();
      if (c && cats.indexOf(c) === -1) cats.push(c);
    });

    filterBar.innerHTML = '';
    cats.forEach(function (cat) {
      var chip = el('button', 'ey-chip', cat);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', cat === state.filter ? 'true' : 'false');
      chip.addEventListener('click', function () {
        state.filter = cat;
        Array.prototype.forEach.call(filterBar.children, function (c) {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        applyFilter();
      });
      filterBar.appendChild(chip);
    });
  }

  function applyFilter() {
    var shown = 0;
    Array.prototype.forEach.call(grid.children, function (card) {
      var match = state.filter === ALL || card.getAttribute('data-category') === state.filter;
      card.hidden = !match;
      if (match) shown++;
    });
    var empty = document.getElementById('projectEmpty');
    if (empty) empty.hidden = shown !== 0;
  }

  function renderGrid() {
    grid.innerHTML = '';
    if (!state.projects.length) {
      var empty = el('div', 'ey-empty');
      empty.appendChild(el('p', null, 'Belum ada proyek yang ditampilkan.'));
      grid.appendChild(empty);
      return;
    }
    state.projects
      .slice()
      .sort(function (a, b) {
        return (a.order || 0) - (b.order || 0);
      })
      .forEach(function (p) {
        grid.appendChild(buildCard(p));
      });
    applyFilter();
    if (window.EYInteractions && window.EYInteractions.observeReveal) {
      window.EYInteractions.observeReveal(grid);
    }
  }

  /* ── Modal detail (via lightbox bersama interactions.js) ─ */
  var modal, modalPanel, modalPlayer, modalTitle, modalMeta, modalDesc, lastFocus;

  function ensureModal() {
    if (modal) return;
    modal = el('div', 'ey-modal');
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Detail proyek');

    modalPanel = el('div', 'ey-modal__panel');

    var close = el('button', 'ey-modal__close');
    close.type = 'button';
    close.setAttribute('aria-label', 'Tutup');
    close.appendChild(el('i', 'fa-solid fa-xmark'));
    close.addEventListener('click', closeModal);

    modalPlayer = el('div', 'ey-player');
    // wrapper relative agar tombol fullscreen bisa menempel di atas player (fullscreen API butuh elemen)
    modalPlayer.style.position = 'relative';

    var body = el('div', 'ey-modal__body');
    modalTitle = el('h3', 'ey-modal__title');
    modalMeta = el('p', 'ey-modal__meta');
    modalDesc = el('p', 'ey-modal__desc');
    var bar = el('div', 'ey-player__bar');
    var fsBtn = el('button', 'ey-btn');
    fsBtn.type = 'button';
    fsBtn.appendChild(el('i', 'fa-solid fa-expand'));
    fsBtn.appendChild(document.createTextNode(' Fullscreen'));
    fsBtn.addEventListener('click', function () {
      if (window.EYPlayer && window.EYPlayer.toggleFullscreen) {
        window.EYPlayer.toggleFullscreen(modalPlayer).then(function (ok) {
          if (!ok) modal.classList.toggle('is-theater');
        });
      } else {
        modal.classList.toggle('is-theater');
      }
    });
    var theaterBtn = el('button', 'ey-btn');
    theaterBtn.type = 'button';
    theaterBtn.appendChild(el('i', 'fa-solid fa-photo-film'));
    theaterBtn.appendChild(document.createTextNode(' Theater'));
    theaterBtn.addEventListener('click', function () { modal.classList.toggle('is-theater'); });
    bar.appendChild(fsBtn);
    bar.appendChild(theaterBtn);

    var actions = el('div', 'ey-modal__actions');
    var waBtn = el('a', 'ey-wa-btn');
    waBtn.target = '_blank';
    waBtn.rel = 'noopener';
    waBtn.appendChild(el('i', 'fa-brands fa-whatsapp'));
    waBtn.appendChild(document.createTextNode(' Chat WhatsApp'));
    waBtn.id = 'eyModalWa';
    actions.appendChild(waBtn);

    body.appendChild(modalTitle);
    body.appendChild(modalMeta);
    body.appendChild(modalDesc);
    body.appendChild(bar);
    body.appendChild(actions);

    modalPanel.appendChild(close);
    modalPanel.appendChild(modalPlayer);
    modalPanel.appendChild(body);
    modal.appendChild(modalPanel);
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });
    document.addEventListener('fullscreenchange', function () {
      modal.classList.toggle('is-theater', !document.fullscreenElement);
    });
  }

  function openModal(project) {
    ensureModal();
    lastFocus = document.activeElement;
    modalTitle.textContent = project.title || 'Tanpa judul';
    var metaBits = [];
    if (project.client) metaBits.push(project.client);
    if (project.year) metaBits.push(project.year);
    if (project.category) metaBits.push(project.category);
    modalMeta.textContent = metaBits.join(' · ');
    modalDesc.textContent = project.description || '';

    var wa = document.getElementById('eyModalWa');
    if (wa) {
      var msg = 'Halo Erwiyono Yusuf, saya tertarik dengan proyek "' + (project.title || 'video') + '"' +
        (project.category ? ' (' + project.category + ')' : '') + '. Boleh info lebih lanjut?';
      wa.href = 'https://wa.me/6288210039788?text=' + encodeURIComponent(msg);
    }

    window.EYPlayer.mount(modalPlayer, project);
    modal.classList.remove('is-theater');
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    modal.querySelector('.ey-modal__close').focus();

    if (project.slug && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', '?project=' + encodeURIComponent(project.slug));
    }
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
    modalPlayer.innerHTML = ''; // aman: hanya mengosongkan kontainer
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    if (window.history && window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var slug = params.get('project') || params.get('p');
    if (!slug) return;
    var found = state.projects.filter(function (p) {
      return p.slug === slug || p.id === slug;
    })[0];
    if (found) openModal(found);
  }

  /* ── Boot ─────────────────────────────────────────────── */
  function boot() {
    // glass-nav.js menangani navbar kaca secara terpisah (dipakai semua halaman)

    // skeleton sementara
    for (var i = 0; i < 3; i++) grid.appendChild(el('div', 'ey-skeleton'));

    loadProjects()
      .then(function (projects) {
        state.projects = projects;
        renderFilters();
        renderGrid();
        openFromQuery();
      })
      .catch(function (err) {
        grid.innerHTML = '';
        var box = el('div', 'ey-empty');
        box.appendChild(el('p', null, 'Gagal memuat data proyek.'));
        box.appendChild(el('p', null, err && err.message ? err.message : 'Cek data/projects.json'));
        grid.appendChild(box);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.EYPortfolio = { open: openModal, close: closeModal };

  /* ── Toast ringan (dipakai app & form kontak) ─────────── */
  var toastEl = null;
  window.EYToast = function (message, kind) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'ey-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.className = 'ey-toast' + (kind === 'ok' ? ' ey-toast--ok' : kind === 'err' ? ' ey-toast--err' : '');
    toastEl.textContent = message;
    // paksa reflow agar transisi bergerak dari awal
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    clearTimeout(toastEl._eyTimer);
    toastEl._eyTimer = setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, 3600);
  };
})();
