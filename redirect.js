/*
 * Lampa plugin: автоматичний перехід на нову адресу
 * Нова адреса: https://zorya-tv.pages.dev/
 *
 * Написано на чистому ES5 (без =>, let/const, шаблонних рядків),
 * щоб працювало у старих браузерах LG webOS 3.x+, Samsung Tizen 2.4+,
 * Android WebView, MSX, браузерах ПК.
 */
(function () {
    'use strict';

    var TARGET = 'https://zorya-tv.pages.dev/';
    var TARGET_HOST = 'zorya-tv.pages.dev';
    var FALLBACK_DELAY = 6000; // якщо за 6 с не пішли зі сторінки — показуємо меню

    if (window.__zorya_redirect) return;
    window.__zorya_redirect = true;

    // ---------- Захист від петлі: на новій адресі нічого не робимо ----------
    var currentHost = '';
    try { currentHost = String(window.location.hostname || '').toLowerCase(); } catch (e) {}
    if (currentHost === TARGET_HOST) return;

    // ---------- Визначення платформи ----------
    var ua = '';
    try { ua = String(navigator.userAgent || ''); } catch (e) {}

    var isWebOS = !!(window.PalmSystem || window.webOS || /web0s|webos|netcast/i.test(ua));
    var isTizen = !!(window.tizen || /tizen/i.test(ua));

    var leaving = false;
    function markLeaving() { leaving = true; }
    try {
        window.addEventListener('beforeunload', markLeaving, false);
        window.addEventListener('pagehide', markLeaving, false);
        window.addEventListener('unload', markLeaving, false);
    } catch (e) {}

    // ---------- Екран "Переходимо..." (чистий DOM, без залежності від Lampa) ----------
    var overlay = null;

    function onBodyReady(fn) {
        if (document.body) return fn();
        document.addEventListener('DOMContentLoaded', fn, false);
    }

    function showOverlay(html) {
        onBodyReady(function () {
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.id = 'zorya-redirect-overlay';
                overlay.style.cssText =
                    'position:fixed;left:0;top:0;width:100%;height:100%;' +
                    'z-index:2147483647;background:#0d0d12;color:#fff;' +
                    'font-family:Arial,Helvetica,sans-serif;text-align:center;' +
                    'padding-top:28vh;box-sizing:border-box;';
                document.body.appendChild(overlay);
            }
            overlay.innerHTML = html;
        });
    }

    function hideOverlay() {
        if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
        overlay = null;
    }

    function overlayText(sub) {
        return '<div style="font-size:2.6em;font-weight:bold;margin-bottom:0.6em">Lampa переїхала</div>' +
            '<div style="font-size:1.6em;opacity:0.85;margin-bottom:0.8em">Нова адреса:</div>' +
            '<div style="font-size:2em;color:#ffc94a;margin-bottom:1.2em">' + TARGET + '</div>' +
            '<div style="font-size:1.3em;opacity:0.7">' + sub + '</div>';
    }

    // ---------- Перехід ----------
    function go() {
        if (leaving) return;
        try {
            window.location.replace(TARGET);
        } catch (e) {
            try { window.location.href = TARGET; } catch (e2) {}
        }
        // Деякі старі WebView ігнорують replace — пробуємо href, якщо досі тут
        setTimeout(function () {
            if (leaving) return;
            try { window.location.href = TARGET; } catch (e) {}
        }, 1500);
    }

    // ---------- Відкрити у вбудованому браузері ТВ (запасний варіант) ----------
    function openInBrowser() {
        // LG webOS
        if (isWebOS) {
            var params = { id: 'com.webos.app.browser', params: { target: TARGET } };
            try {
                if (window.webOS && window.webOS.service && window.webOS.service.request) {
                    window.webOS.service.request('luna://com.webos.applicationManager', {
                        method: 'launch',
                        parameters: params,
                        onFailure: function () {}
                    });
                    return true;
                }
                if (window.PalmServiceBridge) {
                    var bridge = new window.PalmServiceBridge();
                    bridge.onservicecallback = function () {};
                    bridge.call('luna://com.webos.applicationManager/launch', JSON.stringify(params));
                    return true;
                }
            } catch (e) {}
        }

        // Samsung Tizen
        if (isTizen && window.tizen && window.tizen.application && window.tizen.ApplicationControl) {
            try {
                var ac = new window.tizen.ApplicationControl(
                    'http://tizen.org/appcontrol/operation/view', TARGET, null, null, null
                );
                window.tizen.application.launchAppControl(ac, null, function () {}, function () {});
                return true;
            } catch (e) {}
        }

        // Android / ПК / інше
        try { window.open(TARGET, '_blank'); return true; } catch (e) {}
        return false;
    }

    // ---------- Меню, якщо перехід не спрацював ----------
    var BACK_KEYS = { 8: 1, 27: 1, 461: 1, 10009: 1 }; // Backspace, Esc, LG Back, Samsung Return
    var ENTER_KEYS = { 13: 1, 29443: 1 };               // Enter / OK

    function overlayKeys(e) {
        if (!overlay) return;
        var code = e.keyCode || e.which;
        if (ENTER_KEYS[code]) {
            e.preventDefault();
            go();
        } else if (BACK_KEYS[code]) {
            e.preventDefault();
            hideOverlay();
            document.removeEventListener('keydown', overlayKeys, true);
        }
    }

    function showFallbackMenu() {
        if (leaving) return;

        var L = window.Lampa;
        if (window.appready && L && L.Select && L.Select.show) {
            hideOverlay();
            var items = [{ title: 'Перейти на нову адресу', action: 'go' }];
            if (isWebOS || isTizen) items.push({ title: 'Відкрити у браузері телевізора', action: 'browser' });
            items.push({ title: 'Залишитись тут', action: 'stay' });

            L.Select.show({
                title: 'Нова адреса: ' + TARGET,
                items: items,
                onSelect: function (item) {
                    if (item.action === 'go') {
                        showOverlay(overlayText('Переходимо…'));
                        go();
                    } else if (item.action === 'browser') {
                        openInBrowser();
                    } else if (L.Controller) {
                        L.Controller.toggle('content');
                    }
                },
                onBack: function () {
                    if (L.Controller) L.Controller.toggle('content');
                }
            });
        } else {
            showOverlay(overlayText('Автоматичний перехід не вдався.<br>Натисніть OK, щоб спробувати ще раз, або «Назад», щоб закрити.'));
            document.addEventListener('keydown', overlayKeys, true);
        }
    }

    // ---------- Старт ----------
    showOverlay(overlayText('Переходимо автоматично…'));
    go();
    setTimeout(showFallbackMenu, FALLBACK_DELAY);
})();
