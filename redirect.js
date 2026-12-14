/*
 * Lampa plugin: перехід на https://zorya-tv.pages.dev/ (завантажувач)
 *
 * Сам код плагіна лежить на GitHub Pages: https://fikus-sup4ik.github.io/zorya-tv/redirect-core.js
 * і завантажується щоразу свіжим, тож оновлення доходять до всіх одразу,
 * без очікування кешу jsDelivr.
 *
 * Чистий ES5 — для LG webOS, Samsung Tizen, Android, MSX, ПК.
 */
(function () {
    'use strict';

    if (window.__zorya_redirect_loader) return;
    window.__zorya_redirect_loader = true;

    var CORE = 'https://fikus-sup4ik.github.io/zorya-tv/redirect-core.js';
    var OLD_ZORYA_HOSTS = { 'fikus-sup4ik.github.io': 1 };

    var host = '';
    try { host = String(window.location.hostname || '').toLowerCase(); } catch (e) {}

    // На новому сайті та в застосунках Зоря ТВ нічого не робимо
    if (host === 'zorya-tv.pages.dev') return;
    if ((window.zorya_tv || window.__TAURI_INTERNALS__ || window.__TAURI__) && !OLD_ZORYA_HOSTS[host]) return;

    function put() {
        var s = document.createElement('script');
        s.type = 'text/javascript';
        s.src = CORE + '?r=' + Math.random();
        (document.head || document.getElementsByTagName('head')[0] || document.body).appendChild(s);
    }

    if (document.head || document.body) put();
    else document.addEventListener('DOMContentLoaded', put, false);
})();
