/* ============================================================
   submit-form.js — file ini sebelumnya hilang (404 di index.html).
   Menangani submit form kontak Formspree dengan state yang jelas.
   ============================================================ */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  ready(function () {
    var forms = document.querySelectorAll('form[action*="formspree.io"]');
    if (!forms.length) return;

    Array.prototype.forEach.call(forms, function (form) {
      var button = form.querySelector('button[type="submit"], input[type="submit"]');
      var originalLabel = button ? button.innerHTML : '';
      var loader = document.createElement('span');
      loader.className = 'ey-loader-sm is-hidden';
      loader.setAttribute('aria-hidden', 'true');
      // Emblem statis dari kode sendiri (bukan data pengguna): E + badge Y.
      var badge = document.createElement('span');
      badge.className = 'ey-loader-sm__y';
      badge.textContent = 'Y';
      loader.textContent = 'E';
      loader.appendChild(badge);
      if (button && button.parentNode) button.parentNode.insertBefore(loader, button);

      var status = document.createElement('p');
      status.className = 'ey-form-status';
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      form.appendChild(status);

      form.addEventListener('submit', function (e) {
        e.preventDefault();

        // Validasi HTML5 (form memakai novalidate)
        if (!form.checkValidity()) {
          form.classList.add('was-validated');
          status.className = 'ey-form-status ey-form-status--err';
          status.textContent = 'Mohon lengkapi kolom yang wajib diisi.';
          var firstInvalid = form.querySelector(':invalid');
          if (firstInvalid && firstInvalid.focus) firstInvalid.focus();
          return;
        }
        form.classList.remove('was-validated');

        if (button) {
          button.disabled = true;
          button.textContent = 'MENGIRIM…';
          loader.classList.remove('is-hidden');
        }
        status.className = 'ey-form-status';
        status.textContent = '';

        fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        })
          .then(function (res) {
            if (res.ok) {
              form.reset();
              form.classList.remove('was-validated');
              status.className = 'ey-form-status ey-form-status--ok';
              status.textContent = 'Terima kasih — pesan Anda sudah terkirim. Saya akan membalas secepatnya.';
              // Toast hanya penegas; status inline di form adalah sumber kebenaran.
              if (window.EYToast) window.EYToast('Pesan terkirim.', 'ok');
            } else {
              return res.json().then(function (data) {
                var msg =
                  data && data.errors
                    ? data.errors.map(function (x) { return x.message; }).join(', ')
                    : 'Pengiriman gagal.';
                throw new Error(msg);
              });
            }
          })
          .catch(function (err) {
            status.className = 'ey-form-status ey-form-status--err';
            status.textContent =
              'Gagal mengirim: ' + (err && err.message ? err.message : 'jaringan bermasalah') +
              '. Anda juga bisa langsung WhatsApp di nomor yang tertera.';
          })
          .then(function () {
            if (button) {
              button.disabled = false;
              button.innerHTML = originalLabel;
              loader.classList.add('is-hidden');
            }
          });
      });
    });
  });
})();
