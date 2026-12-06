/*
 * CDmag: мост «VK-видео внутри диска → пауза Webamp в оболочке».
 * Подключается в диске ДО его основного скрипта:
 *   <script src="/assets/js/cdmag-video-bridge.js"></script>
 *
 * API (window.CDmagVideo):
 *   begin(key)       видео началось  → оболочка ставит музыку на паузу
 *   end([key])       видео закончено → оболочка продолжает музыку (без key — все)
 *   url(src)         добавляет js_api=1 к ссылке VK-плеера
 *   watch(iframe,k)  best-effort: через VK Player API ловит конец/повтор ролика
 *
 * Если диск открыт отдельно (нет родительского окна), всё это ничего не делает.
 */
(function () {
  'use strict';

  var active = {};
  var VK_API = 'https://vk.ru/js/api/videoplayer.js';
  var apiQueue = null;

  function post(state, key) {
    try {
      if (!window.parent || window.parent === window) return;
      var origin = window.location.origin;
      if (!origin || origin === 'null') origin = '*';
      window.parent.postMessage({ type: 'cdmag:video', state: state, key: key }, origin);
    } catch (e) {}
  }

  function begin(key) {
    key = key || 'video';
    if (active[key]) return;
    active[key] = true;
    post('begin', key);
  }

  function end(key) {
    if (key) {
      if (!active[key]) return;
      delete active[key];
      post('end', key);
      return;
    }
    Object.keys(active).forEach(end);
  }

  function url(src) {
    src = String(src);
    if (/[?&]js_api=1(&|$)/.test(src)) return src;
    return src + (src.indexOf('?') < 0 ? '?' : '&') + 'js_api=1';
  }

  function loadApi(cb) {
    if (window.VK && window.VK.VideoPlayer) { cb(); return; }
    if (apiQueue) { apiQueue.push(cb); return; }
    apiQueue = [cb];
    var s = document.createElement('script');
    s.src = VK_API;
    s.onload = function () {
      var q = apiQueue || [];
      apiQueue = null;
      q.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    s.onerror = function () { apiQueue = null; };
    document.head.appendChild(s);
  }

  function watch(iframe, key) {
    key = key || 'video';
    try {
      if (!iframe || !/[?&]js_api=1(&|$)/.test(iframe.src)) return;
      loadApi(function () {
        if (!iframe.isConnected) return;
        var vp = window.VK.VideoPlayer(iframe);
        vp.on('ended', function () { end(key); });
        vp.on('started', function () { if (iframe.isConnected) begin(key); });
      });
    } catch (e) {}
  }

  window.CDmagVideo = { begin: begin, end: end, url: url, watch: watch };
})();
