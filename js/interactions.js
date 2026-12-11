/* ============================================================
   interactions.js — reveal saat scroll, efek Dock macOS,
   lightbox showreel, dan tombol hamburger untuk mobile.
   Dipakai di index / portfolio / contact. Reveal tetap
   berjalan normal di browser standar; efek Dock hanya di pointer fine.
   ============================================================ */
(function () {
  'use strict';

  var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ── 1) Animasi masuk saat scroll ─────────────────────── */
  var revealIO = null;

  function observeReveal(scope) {
    var root = scope || document;
    var els = root.querySelectorAll('[data-reveal]:not(.is-visible):not(.ey-reveal-watched)');
    if (!els.length) return;
    /* Observer fallback hanya bila IntersectionObserver tidak ada;
       reduced-motion kini hanya mempersingkat transisi di CSS. */
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealIO.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    }
    Array.prototype.forEach.call(els, function (el) {
      el.classList.add('ey-reveal-watched');
      revealIO.observe(el);
    });
  }

  function initReveal() {
    observeReveal(document);
    /* Fallback geometris: sebagian lingkungan (headless/terblokir)
       tidak menembakkan callback IntersectionObserver. Periksa
       posisi tiap elemen teramati saat scroll/resize agar reveal
       tetap nyata tanpa membuat konten macet tersembunyi. */
    var geoTicking = false;
    function revealInView() {
      var els = document.querySelectorAll('[data-reveal].ey-reveal-watched:not(.is-visible)');
      var vh = window.innerHeight || document.documentElement.clientHeight;
      Array.prototype.forEach.call(els, function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.92 && r.bottom > 0) {
          el.classList.add('is-visible');
          if (revealIO) revealIO.unobserve(el);
        }
      });
    }
    function onScrollGeo() {
      if (geoTicking) return;
      geoTicking = true;
      window.requestAnimationFrame(function () {
        geoTicking = false;
        revealInView();
      });
    }
    window.addEventListener('scroll', onScrollGeo, { passive: true });
    window.addEventListener('resize', onScrollGeo, { passive: true });
    setTimeout(revealInView, 600);
    setTimeout(revealInView, 1800);
    // Failsafe: bila observer gagal (browser lama / skrip terblokir),
    // tampilkan semua elemen agar tidak ada konten macet tersembunyi.
    setTimeout(function () {
      if (!revealIO) document.documentElement.classList.add('ey-reveal-failsafe');
    }, 3000);
    // Kartu portofolio dibuat async oleh app.js SETELAH init di sini —
    // pantau DOM agar kartu baru ikut teramati (MutationObserver, disconnect bila idle).
    if (!('MutationObserver' in window)) return;
    var mo = new MutationObserver(function () {
      if (document.querySelector('[data-reveal]:not(.is-visible):not(.ey-reveal-watched)')) {
        observeReveal(document);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }

  /* ── 2) Efek macOS Dock pada baris aksi (desktop saja) ── */
  function initDock(root) {
    if (!finePointer) return;
    var dock = root || document;
    var rows = dock.querySelectorAll('.ey-dock');
    Array.prototype.forEach.call(rows, function (el) {
      if (el.dataset.eyDock === '1') return;
      el.dataset.eyDock = '1';
      var items = Array.prototype.slice.call(el.querySelectorAll('.link-social, .ey-wa-btn'));
      if (items.length < 2) return;
      var raf = 0, lastEvt = null;
      function apply() {
        raf = 0;
        if (!lastEvt) return;
        var rect = el.getBoundingClientRect();
        if (!rect.width) return;
        var cx = lastEvt.clientX - rect.left;
        items.forEach(function (item) {
          var r = item.getBoundingClientRect();
          var center = r.left - rect.left + r.width / 2;
          var dist = Math.abs(cx - center);
          var scale = dist >= 110 ? 1 : 1 + 0.45 * Math.cos((dist / 110) * (Math.PI / 2));
          item.style.transform = 'scale(' + scale.toFixed(3) + ')';
        });
      }
      el.addEventListener('pointermove', function (e) {
        lastEvt = e;
        if (!raf) raf = window.requestAnimationFrame(apply);
      });
      el.addEventListener('pointerleave', function () {
        lastEvt = null;
        if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
        items.forEach(function (item) { item.style.transform = ''; });
      });
    });
  }

  function markDocks() {
    var containers = document.querySelectorAll('footer .d-flex.flex-row, .ey-filters');
    Array.prototype.forEach.call(containers, function (el) {
      if (el.querySelector('.link-social, .ey-wa-btn, .ey-chip')) el.classList.add('ey-dock');
    });
  }

  /* ── 3) Lightbox showreel (klik play di homepage tidak pindah halaman) ── */
  var SHOWREEL = {
    title: 'Showreel — Erwiyono Yusuf',
    sourceType: 'youtube',
    sourceUrl: 'https://www.youtube.com/watch?v=3tGat2CgtKA',
    cover: 'image/Thumbnail1.png',
  };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function waLinkFor(project) {
    var num = '6288210039788';
    var msg = project && project.title
      ? 'Halo Erwiyono Yusuf, saya tertarik dengan proyek "' + project.title + '". Boleh info lebih lanjut?'
      : 'Halo Erwiyono Yusuf, saya ingin bertanya tentang jasa video.';
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
  }

  var lb = null;

  function openLightbox(project) {
    if (!lb) {
      var root = el('div', 'ey-modal ey-lightbox');
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', 'Pemutar video');

      var panel = el('div', 'ey-modal__panel');
      var close = el('button', 'ey-modal__close');
      close.type = 'button';
      close.setAttribute('aria-label', 'Tutup pemutar');
      close.appendChild(el('i', 'fa-solid fa-xmark'));

      var player = el('div', 'ey-player');
      var bar = el('div', 'ey-player__bar');
      var body = el('div', 'ey-modal__body');
      var title = el('h3', 'ey-modal__title');
      var meta = el('p', 'ey-modal__meta');
      var desc = el('p', 'ey-modal__desc');
      var actions = el('div', 'ey-modal__actions');
      var wa = el('a', 'ey-wa-btn');
      wa.target = '_blank';
      wa.rel = 'noopener';
      wa.appendChild(el('i', 'fa-brands fa-whatsapp'));
      wa.appendChild(document.createTextNode(' Chat WhatsApp'));

      body.appendChild(title);
      body.appendChild(meta);
      body.appendChild(desc);
      body.appendChild(bar);
      body.appendChild(actions);
      panel.appendChild(close);
      panel.appendChild(player);
      panel.appendChild(body);
      root.appendChild(panel);
      document.body.appendChild(root);

      lb = { root: root, panel: panel, player: player, bar: bar, title: title, meta: meta, desc: desc, actions: actions, wa: wa, lastFocus: null };

      close.addEventListener('click', closeLightbox);
      root.addEventListener('click', function (e) { if (e.target === root) closeLightbox(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && root.classList.contains('is-open')) closeLightbox();
      });
      document.addEventListener('fullscreenchange', function () { root.classList.toggle('is-theater', !document.fullscreenElement); });
    }

    lb.lastFocus = document.activeElement;
    lb.title.textContent = project.title || 'Video';
    var bits = [];
    if (project.client) bits.push(project.client);
    if (project.year) bits.push(project.year);
    if (project.category) bits.push(project.category);
    lb.meta.textContent = bits.join(' · ');
    lb.desc.textContent = project.description || '';
    lb.wa.href = waLinkFor(project);
    lb.actions.innerHTML = '';
    lb.actions.appendChild(lb.wa);

    lb.bar.innerHTML = '';
    var fsBtn = el('button', 'ey-btn');
    fsBtn.type = 'button';
    fsBtn.appendChild(el('i', 'fa-solid fa-expand'));
    fsBtn.appendChild(document.createTextNode(' Fullscreen'));
    fsBtn.addEventListener('click', function () { toggleFullscreen(lb.panel); });
    lb.bar.appendChild(fsBtn);
    var theaterBtn = el('button', 'ey-btn');
    theaterBtn.type = 'button';
    theaterBtn.appendChild(el('i', 'fa-solid fa-photo-film'));
    theaterBtn.appendChild(document.createTextNode(' Theater'));
    theaterBtn.addEventListener('click', function () { lb.root.classList.toggle('is-theater'); });
    lb.bar.appendChild(theaterBtn);

    if (window.EYPlayer && window.EYPlayer.mount) window.EYPlayer.mount(lb.player, project);
    lb.root.classList.remove('is-theater');
    lb.root.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    var c = lb.root.querySelector('.ey-modal__close');
    if (c) c.focus();
  }

  function closeLightbox() {
    if (!lb) return;
    lb.root.classList.remove('is-open', 'is-theater');
    lb.player.innerHTML = '';
    document.body.style.overflow = '';
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    if (lb.lastFocus && lb.lastFocus.focus) lb.lastFocus.focus();
  }

  function toggleFullscreen(target) {
    if (!target) return;
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(function () {});
      return;
    }
    var req = target.requestFullscreen || target.webkitRequestFullscreen;
    if (req) {
      var p = req.call(target);
      if (p && p.catch) p.catch(function () { if (lb) lb.root.classList.add('is-theater'); });
    } else if (lb) {
      lb.root.classList.add('is-theater');
    }
  }

  function projectFromContainer(container) {
    var url = container.getAttribute('data-url') || SHOWREEL.sourceUrl;
    var type = 'youtube';
    if (/vimeo\.com/i.test(url)) type = 'vimeo';
    else if (/instagram\.com/i.test(url)) type = 'instagram';
    else if (/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(url)) type = 'file';
    var bg = container.style.backgroundImage || '';
    var m = bg.match(/url\(["']?(.*?)["']?\)/);
    return {
      title: container.getAttribute('data-title') || SHOWREEL.title,
      sourceType: type,
      sourceUrl: url,
      cover: m ? m[1] : SHOWREEL.cover,
    };
  }

  function bindPlay() {
    var triggers = document.querySelectorAll('[data-ey-play]');
    Array.prototype.forEach.call(triggers, function (btn) {
      if (btn.dataset.eyBound === '1') return;
      btn.dataset.eyBound = '1';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var container = btn.closest('.video-container');
        openLightbox(container ? projectFromContainer(container) : SHOWREEL);
      });
    });
    // Frame showreel besar di homepage: klik di mana saja pada frame membuka lightbox.
    var frames = document.querySelectorAll('.video-container.ey-showreel-frame');
    Array.prototype.forEach.call(frames, function (frame) {
      if (frame.dataset.eyBound === '1') return;
      frame.dataset.eyBound = '1';
      frame.addEventListener('click', function (e) {
        if (e.target.closest('button')) return; // tombol play sudah punya handler sendiri
        openLightbox(projectFromContainer(frame));
      });
      frame.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openLightbox(projectFromContainer(frame));
        }
      });
    });
  }

  /* ── 3b) Kartu layanan: klik kartu membuka WhatsApp prefill per layanan ── */
  function initServiceCards() {
    var cards = document.querySelectorAll('.ey-service-card');
    Array.prototype.forEach.call(cards, function (card) {
      if (card.dataset.eyBound === '1') return;
      var titleEl = card.querySelector('h5');
      var link = card.querySelector('.ey-wa-btn');
      var label = titleEl ? titleEl.textContent.trim() : 'video';
      var href = link ? link.getAttribute('href') : waLinkFor({ title: 'layanan ' + label });
      if (link) link.setAttribute('href', waLinkFor({ title: 'layanan ' + label }));
      card.dataset.eyBound = '1';
      card.addEventListener('click', function (e) {
        if (e.target.closest('a')) return; // klik pada tautan di dalam kartu tetap normal
        if (link) { link.setAttribute('href', waLinkFor({ title: 'layanan ' + label })); link.click(); }
        else window.open(href, '_blank', 'noopener');
      });
    });
  }

  /* ── 4) Hamburger mobile (toggler disembunyikan CSS di mobile) ── */
  function initMobileNav() {
    var toggler = document.getElementById('navToggler');
    var collapse = document.getElementById('navbarSupportedContent');
    if (!toggler || !collapse) return;
    toggler.hidden = false;
    if (toggler.dataset.eyBound === '1') return;
    toggler.dataset.eyBound = '1';
    toggler.addEventListener('click', function () {
      var open = collapse.classList.toggle('show');
      toggler.setAttribute('aria-expanded', open ? 'true' : 'false');
      var icon = toggler.querySelector('i');
      if (icon) icon.className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars-staggered';
    });
    collapse.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) {
        collapse.classList.remove('show');
        toggler.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ── 5) Estimator brief portfolio: jenis + rasio → deliverables, alur, CTA ── */
  var BRIEF_DATA = {
    company: {
      label: 'Company Profile',
      deliverables: ['Video profil perusahaan (master sesuai rasio terpilih)', 'Versi pendek 60–90 detik untuk media sosial', 'Subtitle Bahasa Indonesia', 'Logo & lower-third sesuai identitas brand'],
      flow: 'Alur: Brief & Konsep → Pra-Produksi (skrip & storyboard) → Shooting di lokasi klien → Editing & color grading → Revisi terjadwal → File final siap tayang.',
      timeline: 'Estimasi pengerjaan: 5–7 hari kerja setelah brief disepakati.'
    },
    product: {
      label: 'Product Video',
      deliverables: ['Video produk utama (hero shot + detail fitur)', 'Cut-down vertikal 9:16 untuk Reels/TikTok', 'Teks promo & harga sesuai brief'],
      flow: 'Alur: Brief produk singkat → setup & styling → shooting produk → editing & grading → revisi → file final siap tayang.',
      timeline: 'Estimasi pengerjaan: 3–5 hari kerja setelah brief disepakati.'
    },
    event: {
      label: 'Event Video',
      deliverables: ['Highlight video acara (2–4 menit)', 'Teaser vertikal untuk media sosial', 'Dokumentasi momen kunci acara'],
      flow: 'Alur: Brief rundown acara → shooting liputan → kurasi momen kunci → editing & grading → revisi → highlight final.',
      timeline: 'Estimasi pengerjaan: 3–5 hari kerja setelah acara berlangsung.'
    },
    music: {
      label: 'Music Video',
      deliverables: ['Official music video', 'Vertical cutdown 9:16 untuk Reels/TikTok', 'Thumbnail custom sesuai konsep lagu'],
      flow: 'Alur: Diskusi konsep & referensi → pra-produksi & casting → shooting → editing ritmis mengikuti beat → color grading → revisi & final.',
      timeline: 'Estimasi pengerjaan: 5–10 hari kerja setelah brief disepakati.'
    },
    podcast: {
      label: 'Podcast',
      deliverables: ['Video podcast multi-kamera (1080p)', 'Audio master terpisah', 'Potongan klip 30–60 detik per episode (opsional)'],
      flow: 'Alur: Brief topik & rundown → setup multi-kamera → recording → editing & mixing audio → revisi ringan → file per episode.',
      timeline: 'Estimasi pengerjaan: 2–3 hari kerja per episode setelah recording.'
    },
    digital: {
      label: 'Konten Digital',
      deliverables: ['Video konten sesuai brief (ads / Reels / TikTok)', 'Versi rasio landscape + vertikal', 'Format export siap posting'],
      flow: 'Alur: Brief konten & hook → shooting → editing cepat → revisi ringan → file final per platform.',
      timeline: 'Estimasi pengerjaan: 2–4 hari kerja setelah brief disepakati.'
    }
  };
  var BRIEF_RATIO_NOTES = {
    '16:9': 'Format landscape — YouTube & presentasi.',
    '9:16': 'Format vertikal — Reels, TikTok & Shorts.',
    '1:1': 'Format kotak — feed media sosial.'
  };
  function initBriefEstimator() {
    var picker = document.querySelector('.ey-brief-picker');
    if (!picker) return;
    var titleEl = document.getElementById('eyBriefTitle');
    var listEl = document.getElementById('eyBriefDeliverables');
    var flowEl = document.getElementById('eyBriefFlow');
    var timelineEl = document.getElementById('eyBriefTimeline');
    var ctaEl = document.getElementById('eyBriefCta');
    if (!titleEl || !listEl || !flowEl || !timelineEl || !ctaEl) return;
    var state = { type: 'company', ratio: '16:9' };
    function render() {
      var d = BRIEF_DATA[state.type] || BRIEF_DATA.company;
      titleEl.textContent = d.label + ' · ' + state.ratio;
      listEl.textContent = '';
      d.deliverables.forEach(function (item) {
        var li = document.createElement('li');
        li.textContent = item;
        listEl.appendChild(li);
      });
      flowEl.textContent = d.flow + ' ' + (BRIEF_RATIO_NOTES[state.ratio] || '');
      timelineEl.textContent = d.timeline;
      ctaEl.setAttribute('href', 'contact.html?keperluan=' + encodeURIComponent(d.label + ' (' + state.ratio + ')'));
    }
    picker.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.ey-brief-opt') : null;
      if (!btn) return;
      if (btn.parentNode) {
        btn.parentNode.querySelectorAll('.ey-brief-opt').forEach(function (b) {
          b.classList.remove('is-active');
          b.setAttribute('aria-pressed', 'false');
        });
      }
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      if (btn.dataset.type) state.type = btn.dataset.type;
      if (btn.dataset.ratio) state.ratio = btn.dataset.ratio;
      render();
    });
    render();
  }

  /* Isi otomatis field Keperluan dari ?keperluan= (dari estimator brief). */
  function prefillKeperluan() {
    var subj = document.getElementById('subject');
    if (!subj || subj.value) return;
    try {
      var val = new URLSearchParams(window.location.search).get('keperluan');
      if (val) subj.value = val.slice(0, 120);
    } catch (err) { /* abaikan: prefill bersifat opsional */ }
  }

  /* ── 6) Preloader besar: hilang saat load, fallback aman ── */
  function dismissLoaderBig() {
    var lb = document.getElementById('eyLoaderBig');
    if (!lb || lb.classList.contains('is-done')) return;
    lb.classList.add('is-done');
    setTimeout(function () { lb.remove(); }, 700);
  }
  window.addEventListener('load', dismissLoaderBig);
  setTimeout(dismissLoaderBig, 1400);

  function init() {
    dismissLoaderBig();
    markDocks();
    initMobileNav();
    initReveal();
    bindPlay();
    initServiceCards();
    initBriefEstimator();
    prefillKeperluan();
    initDock(document);
  }

  window.EYInteractions = { openLightbox: openLightbox, closeLightbox: closeLightbox, waLinkFor: waLinkFor, observeReveal: observeReveal, dismissLoaderBig: dismissLoaderBig };
  window.EYLoader = {
    done: dismissLoaderBig,
    sm: function () { return '<span class="ey-loader-sm" aria-hidden="true">E<span class="ey-loader-sm__y">Y</span></span>'; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
