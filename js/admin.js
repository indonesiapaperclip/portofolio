/* ============================================================
   admin.js — panel admin: login, CRUD proyek, upload cover, urutkan.
   Semua teks dimasukkan via textContent. innerHTML hanya untuk
   mengosongkan tabel / mereset form.
   ============================================================ */
(function () {
  'use strict';

  var API = '/api';
  var state = { csrf: null, user: null, projects: [] };

  var $ = function (id) { return document.getElementById(id); };

  var loginView = $('loginView');
  var dashView = $('dashView');
  var loginForm = $('loginForm');
  var loginMsg = $('loginMsg');
  var dashMsg = $('dashMsg');
  var rows = $('projectRows');
  var formModal = $('formModal');
  var projectForm = $('projectForm');
  var formMsg = $('formMsg');
  var uploadMsg = $('uploadMsg');
  var coverPreview = $('coverPreview');

  /* ── Util ─────────────────────────────────────────────── */
  function setMsg(node, text, kind) {
    if (!node) return;
    node.textContent = text || '';
    node.className = 'admin-msg' + (kind === 'ok' ? ' is-ok' : kind === 'err' ? ' is-err' : '');
  }

  function api(path, options) {
    var opts = options || {};
    var headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    if (opts.body && !(opts.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(opts.body);
    }
    if (state.csrf && opts.method && opts.method !== 'GET') {
      headers['X-CSRF-Token'] = state.csrf;
    }
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body,
      credentials: 'same-origin',
    }).then(function (res) {
      var isJson = (res.headers.get('content-type') || '').indexOf('json') !== -1;
      return (isJson ? res.json() : Promise.resolve({})).then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error) || 'Permintaan gagal (' + res.status + ').');
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function showLogin() {
    dashView.hidden = true;
    loginView.hidden = false;
    $('loginPass').value = '';
  }

  function showDash() {
    loginView.hidden = true;
    dashView.hidden = false;
    $('adminWho').textContent = 'Masuk sebagai ' + state.user + ' · data tersimpan di data/projects.json';
  }

  /* ── Login / sesi ─────────────────────────────────────── */
  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('loginBtn');
    btn.disabled = true;
    setMsg(loginMsg, 'Memeriksa…');
    api('/auth/login', {
      method: 'POST',
      body: { user: $('loginUser').value.trim(), pass: $('loginPass').value },
    })
      .then(function (data) {
        state.csrf = data.csrf;
        state.user = data.user;
        setMsg(loginMsg, '');
        showDash();
        return refresh();
      })
      .catch(function (err) {
        setMsg(loginMsg, err.message, 'err');
      })
      .then(function () {
        btn.disabled = false;
      });
  });

  $('logoutBtn').addEventListener('click', function () {
    api('/auth/logout', { method: 'POST' })
      .catch(function () {})
      .then(function () {
        state.csrf = null;
        state.user = null;
        showLogin();
      });
  });

  function restore() {
    api('/auth/me')
      .then(function (data) {
        state.csrf = data.csrf;
        state.user = data.user;
        showDash();
        return refresh();
      })
      .catch(function () {
        showLogin();
      });
  }

  /* ── Daftar proyek ────────────────────────────────────── */
  function refresh() {
    return api('/projects').then(function (data) {
      state.projects = (data.projects || []).slice().sort(function (a, b) {
        return (a.order || 0) - (b.order || 0);
      });
      renderRows();
    });
  }

  function makeButton(label, cls, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'admin-mini' + (cls ? ' ' + cls : '');
    b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  function renderRows() {
    rows.innerHTML = '';
    if (!state.projects.length) {
      var tr = document.createElement('tr');
      var td = document.createElement('td');
      td.colSpan = 9;
      td.className = 'admin-empty';
      td.textContent = 'Belum ada proyek. Klik "+ Proyek Baru".';
      tr.appendChild(td);
      rows.appendChild(tr);
      return;
    }

    state.projects.forEach(function (p, index) {
      var tr = document.createElement('tr');

      var tdOrder = document.createElement('td');
      tdOrder.textContent = String(index + 1);
      tr.appendChild(tdOrder);

      var tdCover = document.createElement('td');
      var img = document.createElement('img');
      img.className = 'admin-thumb';
      img.alt = '';
      img.loading = 'lazy';
      img.src = '../' + (p.cover || 'image/dummy-img-900x600.jpg').replace(/^\.?\//, '');
      img.addEventListener('error', function () {
        img.src = '../image/dummy-img-900x600.jpg';
      });
      tdCover.appendChild(img);
      tr.appendChild(tdCover);

      var tdTitle = document.createElement('td');
      tdTitle.textContent = p.title || '—';
      if (p.featured) {
        var star = document.createElement('span');
        star.textContent = ' ★';
        star.title = 'Proyek unggulan';
        star.style.color = '#ff934e';
        tdTitle.appendChild(star);
      }
      tr.appendChild(tdTitle);

      var tdCat = document.createElement('td');
      tdCat.textContent = p.category || '—';
      tr.appendChild(tdCat);

      var tdMeta = document.createElement('td');
      tdMeta.textContent = [p.client, p.year].filter(Boolean).join(' · ') || '—';
      tr.appendChild(tdMeta);

      var tdSrc = document.createElement('td');
      tdSrc.textContent = p.sourceType || '—';
      tr.appendChild(tdSrc);

      var tdStatus = document.createElement('td');
      var badge = document.createElement('span');
      badge.className = 'admin-badge admin-badge--' + (p.status === 'draf' ? 'draf' : 'tampil');
      badge.textContent = p.status === 'draf' ? 'Draf' : 'Tampil';
      tdStatus.appendChild(badge);
      var statusBtn = document.createElement('button');
      statusBtn.type = 'button';
      statusBtn.className = 'admin-mini admin-toggle';
      statusBtn.textContent = p.status === 'draf' ? 'Terbitkan' : 'Sembunyikan';
      statusBtn.setAttribute('aria-label', (p.status === 'draf' ? 'Terbitkan ' : 'Sembunyikan ') + (p.title || 'proyek'));
      statusBtn.addEventListener('click', function () { toggleStatus(p); });
      tdStatus.appendChild(document.createTextNode(' '));
      tdStatus.appendChild(statusBtn);
      tr.appendChild(tdStatus);

      var tdFeat = document.createElement('td');
      var featBtn = document.createElement('button');
      featBtn.type = 'button';
      featBtn.className = 'admin-mini admin-toggle' + (p.featured ? ' is-on' : '');
      featBtn.textContent = p.featured ? '★ Unggulan' : 'Jadikan unggulan';
      featBtn.setAttribute('aria-pressed', p.featured ? 'true' : 'false');
      featBtn.setAttribute('aria-label', (p.featured ? 'Hapus dari unggulan: ' : 'Jadikan unggulan: ') + (p.title || 'proyek'));
      featBtn.addEventListener('click', function () { toggleFeatured(p, featBtn); });
      tdFeat.appendChild(featBtn);
      tr.appendChild(tdFeat);

      var tdAct = document.createElement('td');
      var box = document.createElement('div');
      box.className = 'admin-row-actions';

      box.appendChild(makeButton('▲', null, function () { move(index, -1); }));
      box.appendChild(makeButton('▼', null, function () { move(index, 1); }));
      box.appendChild(makeButton('Edit', null, function () { openForm(p); }));
      box.appendChild(
        makeButton('Hapus', 'admin-mini--danger', function () {
          removeProject(p);
        })
      );

      tdAct.appendChild(box);
      tr.appendChild(tdAct);

      rows.appendChild(tr);
    });
  }

  /* ── Aksi baris ───────────────────────────────────────── */
  function move(index, delta) {
    var target = index + delta;
    if (target < 0 || target >= state.projects.length) return;
    var list = state.projects.slice();
    var tmp = list[index];
    list[index] = list[target];
    list[target] = tmp;

    var ids = list.map(function (p) { return p.id; });
    api('/projects/reorder', { method: 'POST', body: { ids: ids } })
      .then(function () {
        setMsg(dashMsg, 'Urutan diperbarui.', 'ok');
        return refresh();
      })
      .catch(function (err) {
        setMsg(dashMsg, err.message, 'err');
      });
  }

  function toggleStatus(p) {
    var next = p.status === 'draf' ? 'tampil' : 'draf';
    api('/projects/' + encodeURIComponent(p.id), { method: 'PUT', body: { status: next } })
      .then(function () {
        setMsg(dashMsg, 'Status "' + p.title + '" → ' + next + '.', 'ok');
        return refresh();
      })
      .catch(function (err) {
        setMsg(dashMsg, err.message, 'err');
      });
  }

  function toggleFeatured(p, btn) {
    var next = !p.featured;
    if (btn) { btn.disabled = true; }
    api('/projects/' + encodeURIComponent(p.id), { method: 'PUT', body: { featured: next } })
      .then(function () {
        setMsg(dashMsg, (next ? '★ ' : '') + '"' + p.title + '" ' + (next ? 'jadi unggulan.' : 'dihapus dari unggulan.'), 'ok');
        return refresh();
      })
      .catch(function (err) {
        setMsg(dashMsg, err.message, 'err');
        if (btn) btn.disabled = false;
      });
  }

  function removeProject(p) {
    if (!window.confirm('Hapus proyek "' + p.title + '"? Tindakan ini tidak bisa dibatalkan.')) return;
    api('/projects/' + encodeURIComponent(p.id), { method: 'DELETE' })
      .then(function () {
        setMsg(dashMsg, 'Proyek dihapus.', 'ok');
        return refresh();
      })
      .catch(function (err) {
        setMsg(dashMsg, err.message, 'err');
      });
  }

  /* ── Form ─────────────────────────────────────────────── */
  function setCoverPreview(path) {
    var clean = String(path || '').trim().replace(/^\.?\//, '');
    coverPreview.src = clean ? '../' + clean : '../image/dummy-img-900x600.jpg';
  }

  function openForm(project) {
    var isEdit = Boolean(project);
    $('formTitle').textContent = isEdit ? 'Edit Proyek' : 'Proyek Baru';
    $('formMeta').textContent = isEdit ? 'Slug: ' + project.slug : 'Isi data proyek lalu simpan.';
    setMsg(formMsg, '');
    setMsg(uploadMsg, '');
    $('fCoverFile').value = '';

    $('fId').value = isEdit ? project.id : '';
    $('fTitle').value = isEdit ? project.title || '' : '';
    $('fCategory').value = isEdit ? project.category || 'Product' : 'Product';
    $('fStatus').value = isEdit ? project.status || 'tampil' : 'tampil';
    $('fClient').value = isEdit ? project.client || '' : '';
    $('fYear').value = isEdit ? project.year || '' : '';
    $('fDescription').value = isEdit ? project.description || '' : '';
    $('fSourceType').value = isEdit ? project.sourceType || 'youtube' : 'youtube';
    $('fSourceUrl').value = isEdit ? project.sourceUrl || '' : '';
    $('fCover').value = isEdit ? project.cover || '' : '';
    $('fFeatured').checked = isEdit ? Boolean(project.featured) : false;

    setCoverPreview($('fCover').value);
    formModal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    $('fTitle').focus();
  }

  function closeForm() {
    formModal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  $('newBtn').addEventListener('click', function () { openForm(null); });
  $('formClose').addEventListener('click', closeForm);
  $('cancelBtn').addEventListener('click', closeForm);
  formModal.addEventListener('click', function (e) {
    if (e.target === formModal) closeForm();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && formModal.classList.contains('is-open')) closeForm();
  });

  $('fCover').addEventListener('input', function () {
    setCoverPreview($('fCover').value);
  });

  /* ── Upload cover ─────────────────────────────────────── */
  $('fCoverFile').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;

    // Preview instan dari file lokal sebelum upload selesai
    if (window.URL && URL.createObjectURL) {
      try { coverPreview.src = URL.createObjectURL(file); } catch (err) { /* abaikan */ }
    }

    var fd = new FormData();
    fd.append('cover', file);
    setMsg(uploadMsg, 'Mengunggah ' + file.name + '…');

    api('/upload', { method: 'POST', body: fd })
      .then(function (data) {
        $('fCover').value = data.path;
        setCoverPreview(data.path);
        setMsg(uploadMsg, 'Terunggah → ' + data.path, 'ok');
      })
      .catch(function (err) {
        setMsg(uploadMsg, err.message, 'err');
        e.target.value = '';
      });
  });

  /* ── Simpan ───────────────────────────────────────────── */
  projectForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('saveBtn');
    var id = $('fId').value;

    var payload = {
      title: $('fTitle').value.trim(),
      category: $('fCategory').value,
      status: $('fStatus').value,
      client: $('fClient').value.trim(),
      year: $('fYear').value.trim(),
      description: $('fDescription').value.trim(),
      sourceType: $('fSourceType').value,
      sourceUrl: $('fSourceUrl').value.trim(),
      cover: $('fCover').value.trim(),
      featured: $('fFeatured').checked,
    };

    if (!payload.title) return setMsg(formMsg, 'Judul wajib diisi.', 'err');
    if (!payload.sourceUrl) return setMsg(formMsg, 'Link sumber wajib diisi.', 'err');

    btn.disabled = true;
    setMsg(formMsg, 'Menyimpan…');

    var req = id
      ? api('/projects/' + encodeURIComponent(id), { method: 'PUT', body: payload })
      : api('/projects', { method: 'POST', body: payload });

    req
      .then(function () {
        setMsg(formMsg, 'Tersimpan.', 'ok');
        closeForm();
        setMsg(dashMsg, id ? 'Proyek diperbarui.' : 'Proyek baru ditambahkan.', 'ok');
        return refresh();
      })
      .catch(function (err) {
        setMsg(formMsg, err.message, 'err');
      })
      .then(function () {
        btn.disabled = false;
      });
  });

  /* ── Boot ─────────────────────────────────────────────── */
  restore();
})();
