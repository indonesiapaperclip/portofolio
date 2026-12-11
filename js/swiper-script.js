$(function () {
    /* Testimoni: autoplay berjalan normal di browser standar.
       prefers-reduced-motion tidak dipakai untuk mematikan autoplay;
       pengguna tetap bisa jeda lewat hover/interaksi manual. */
    var testimonialSwiper = new Swiper('.ey-testimonial-swiper', {
        autoplay: {
            delay: 3000,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
        },
        speed: 900,
        slidesPerView: 1,
        slidesPerGroup: 1,
        spaceBetween: 24,
        loop: true,
        grabCursor: true,
        breakpoints: {
            360: { slidesPerView: 1 },
            768: { slidesPerView: 2 },
            1024: { slidesPerView: 3 },
        },
    });
    /* Jeda autoplay saat pengguna menyentuh/menggeser manual, lalu lanjut */
    var testiEl = document.querySelector('.ey-testimonial-swiper');
    if (testiEl && testimonialSwiper && testimonialSwiper.autoplay) {
        testiEl.addEventListener('pointerdown', function () {
            testimonialSwiper.autoplay.stop();
        });
        testiEl.addEventListener('pointerup', function () {
            clearTimeout(testiEl._eyResume);
            testiEl._eyResume = setTimeout(function () { testimonialSwiper.autoplay.start(); }, 2500);
        });
        testiEl.addEventListener('mouseenter', function () { testimonialSwiper.autoplay.stop(); });
        testiEl.addEventListener('mouseleave', function () { testimonialSwiper.autoplay.start(); });
    }

    /* Slider generik lain (bukan testimoni & bukan featured yang diatur featured.js) */
    var swiper = new Swiper('.swiper:not(.ey-testimonial-swiper)', {
        autoplay: {
            delay: 3000
        },
        speed: 2000,
        slidesPerView: 3,
        slidesPerGroup: 1,
        spaceBetween: 30,
        loop: false,
        breakpoints: {
            // when window width is >= 360px
            360: {
                slidesPerView: 1,
            },
            // when window width is >= 768px
            768: {
                slidesPerView: 2,
            },
            // when window width is >= 1024px
            1024: {
                slidesPerView: 3,
            }
        },
        // If we need pagination
        pagination: {
            enabled: false,
            el: '.swiper-pagination',
            type: 'bullets',
            clickable: true,
        },
    });

    // .swiper-video (FEATURED PROJECT) diinisialisasi oleh js/featured.js
    // setelah slide diisi dari data/projects.json — jangan diinisialisasi
    // di sini agar tidak terjadi dua instance Swiper pada elemen yang sama.

    var swiperImage = new Swiper('.swiper-image', {
        autoplay: {
            delay: 3000
        },
        speed: 2000,
        slidesPerView: 1,
        slidesPerGroup: 1,
        spaceBetween: 0,
        loop: true,
        // If we need pagination
        pagination: {
            enabled: false,
            el: '.swiper-pagination',
            type: 'bullets',
            clickable: true,
        },
    });

    var swiperImage2 = new Swiper('.swiper-image-2', {
        autoplay: {
            delay: 3000
        },
        speed: 2000,
        slidesPerView: 2,
        slidesPerGroup: 1,
        spaceBetween: 20,
        loop: true,
        // If we need pagination
        pagination: {
            enabled: false,
            el: '.swiper-pagination',
            type: 'bullets',
            clickable: true,
        },
    });

});