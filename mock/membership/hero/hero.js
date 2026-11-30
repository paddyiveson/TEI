/* Hero lab stage (mock only). Plays one hero motion: ?m=a..j (h, i and j
   swap the tile row for another layout), ?sp= speed
   (1 is real time, 2 is half speed), ?still for the end state. The lab
   page drives it with postMessage({ hero: { m, sp, still } }), which also
   replays. Reduced motion always shows the end state. */
(function () {
  'use strict';
  var body = document.body, root = document.documentElement;
  var six = document.querySelector('.mm-six');
  var tiles = Array.prototype.slice.call(six.querySelectorAll('.mm-tile'));
  var q = new URLSearchParams(location.search);
  var state = { m: q.get('m') || 'a', sp: Number(q.get('sp')) || 1, still: q.has('still') };
  var MOTIONS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
  var LAYOUTS = ['h', 'i', 'j'];
  var orbit = document.querySelector('.hs-orbit'), hand = document.querySelector('.hs-hand'), words = document.querySelector('.hs-words');
  var pts = Array.prototype.slice.call(orbit.querySelectorAll('.hs-pt'));
  var wordLinks = Array.prototype.slice.call(words.querySelectorAll('a'));
  pts.forEach(function (p, i) { p.style.setProperty('--i', i); });
  wordLinks.forEach(function (a, i) { a.style.setProperty('--i', Math.max(0, i - 1)); });

  tiles.forEach(function (t, i) { t.style.setProperty('--i', i); });

  // C, G and J: each item's offset from the first (Coaching), measured in
  // the end layout.
  function measureFan(list) {
    list = list || tiles;
    var o = list[0].getBoundingClientRect();
    list.forEach(function (t) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--fx', (o.left - r.left) + 'px');
      t.style.setProperty('--fy', (o.top - r.top) + 'px');
    });
  }

  // E: one thread from Coaching to each tile. Along the top of a row; down
  // through the gap to a tile on the row below.
  function buildThread() {
    var old = six.querySelector('.hs-thread');
    if (old) old.remove();
    var box = six.getBoundingClientRect(), o = tiles[0].getBoundingClientRect();
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hs-thread');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    tiles.slice(1).forEach(function (t, k) {
      var r = t.getBoundingClientRect(), d;
      var ox = o.left + o.width / 2 - box.left, tx = r.left + r.width / 2 - box.left;
      if (r.top >= o.bottom - 1) {
        var y1 = o.bottom - box.top + 2, y2 = r.top - box.top - 2;
        d = 'M' + ox + ' ' + y1 + ' C' + ox + ' ' + (y1 + y2) / 2 + ' ' + tx + ' ' + (y1 + y2) / 2 + ' ' + tx + ' ' + y2;
      } else {
        var y = o.top - box.top - 2, lift = Math.min(30, 14 + Math.abs(tx - ox) * 0.04);
        d = 'M' + ox + ' ' + y + ' C' + ox + ' ' + (y - lift) + ' ' + tx + ' ' + (y - lift) + ' ' + tx + ' ' + y;
      }
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
      p.style.setProperty('--i', k);
    });
    six.appendChild(svg);
    Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) {
      p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1);
    });
  }

  // H: the five points on an arc below the coach, and a line to each.
  function placeOrbit() {
    var w = orbit.clientWidth, h = orbit.clientHeight, phone = w < 600;
    var R = Math.min(w / 2 - (phone ? 42 : 70), 330), r = h - (phone ? 92 : 104);
    var cx = w / 2, cy = 36, ns = 'http://www.w3.org/2000/svg';
    var old = orbit.querySelector('.hs-lines');
    if (old) old.remove();
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hs-lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    [162, 126, 90, 54, 18].forEach(function (deg, i) {
      var a = deg * Math.PI / 180, x = R * Math.cos(a), y = r * Math.sin(a) * (phone ? 1 : 1);
      pts[i].style.setProperty('--x', x.toFixed(1) + 'px');
      pts[i].style.setProperty('--y', y.toFixed(1) + 'px');
      var p = document.createElementNS(ns, 'path');
      var ex = cx + x * 0.82, ey = cy + y * 0.82 - 10;
      p.setAttribute('d', 'M' + cx + ' ' + (cy + 40) + ' Q' + (cx + x * 0.2) + ' ' + (cy + y * 0.75) + ' ' + ex + ' ' + ey);
      p.style.setProperty('--i', i);
      svg.appendChild(p);
    });
    orbit.insertBefore(svg, orbit.firstChild);
    Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); });
  }

  function clear() {
    six.classList.remove('mm-go');
    [orbit, hand, words].forEach(function (el) { el.classList.remove('mm-go'); });
    MOTIONS.forEach(function (m) { body.classList.remove('hm-' + m); });
    body.classList.remove('mm-hero-a', 'mm-hero-b');
  }

  function play() {
    clear();
    var old = six.querySelector('.hs-thread');
    if (old) old.remove();
    LAYOUTS.forEach(function (m) { body.classList.toggle('ly-' + m, state.m === m); });
    if (state.m === 'h') placeOrbit();
    if (state.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (state.m === 'j') measureFan(wordLinks); else measureFan();
    if (state.m === 'e') buildThread();
    void six.offsetWidth;
    if (state.m === 'a' || state.m === 'b') body.classList.add('mm-hero-' + state.m);
    else body.classList.add('hm-' + state.m);
    six.classList.add('mm-go');
    [orbit, hand, words].forEach(function (el) { el.classList.add('mm-go'); });
    // Speed: slow every running animation down by the chosen factor.
    if (document.getAnimations) {
      requestAnimationFrame(function () {
        document.getAnimations().forEach(function (a) { a.playbackRate = 1 / state.sp; });
      });
    }
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.hero) return;
    var h = e.data.hero;
    if (h.m) state.m = h.m;
    if (h.sp) state.sp = Number(h.sp);
    state.still = !!h.still;
    play();
  });

  var started = false;
  function start() { if (started) return; started = true; setTimeout(play, 250); }
  window.addEventListener('load', function () {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(start, start);
    else start();
  });
  // A resize changes the layout; play again so the paths and offsets fit.
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(play, 200); });
  root.classList.add('hs-ready');
})();
