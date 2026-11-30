/* Hero lab stage (mock only). Plays one hero option: ?m= a, c, d, h or k
   (h and k swap the tile row for another layout), ?sp= speed (1 is
   real time, 2 is half speed), ?still for the end state. The lab page
   drives it with postMessage({ hero: { m, sp, still } }), which also
   replays. Every option opens the same way: the headline arrives line by
   line (body.hm-head), then the option's own motion plays. Reduced motion
   always shows the end state. */
(function () {
  'use strict';
  var body = document.body, root = document.documentElement;
  var six = document.querySelector('.mm-six');
  var tiles = Array.prototype.slice.call(six.querySelectorAll('.mm-tile'));
  var q = new URLSearchParams(location.search);
  var state = { m: q.get('m') || 'a', sp: Number(q.get('sp')) || 1, still: q.has('still') };
  var MOTIONS = ['a', 'c', 'd', 'h', 'k'];
  var LAYOUTS = ['h', 'k'];
  var HEAD = 0.95; // seconds of headline before the option's own motion
  var orbit = document.querySelector('.hs-orbit');
  var pts = Array.prototype.slice.call(orbit.querySelectorAll('.hs-pt'));
  var goT = 0;
  tiles.forEach(function (t, i) { t.style.setProperty('--i', i); });
  pts.forEach(function (p, i) { p.style.setProperty('--i', i); });

  // C: each tile's offset from the first (Coaching), in the end layout.
  function measureFan(list) {
    var o = list[0].getBoundingClientRect();
    list.forEach(function (t) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--fx', (o.left - r.left) + 'px');
      t.style.setProperty('--fy', (o.top - r.top) + 'px');
    });
  }

  // H (and K on phones): the six parts on an arc below "Your plan", and a
  // line to each.
  // H (and K on phones): the six parts on a shallow fan below "Your plan".
  // One stem drops from the ring; each part's branch springs from the stem
  // (the upper parts high on it, the lower ones low) and curves out to it.
  function placeOrbit() {
    var w = orbit.clientWidth, h = orbit.clientHeight, phone = w < 600;
    var R = Math.min(w / 2 - (phone ? 36 : 70), 330), r = h - (phone ? 104 : 120);
    var ns = 'http://www.w3.org/2000/svg';
    var old = orbit.querySelector('.hs-lines');
    if (old) old.remove();
    var n = pts.length;
    pts.forEach(function (pt, i) {
      var a = (165 - i * 150 / (n - 1)) * Math.PI / 180;
      pt.style.setProperty('--x', (R * Math.cos(a)).toFixed(1) + 'px');
      pt.style.setProperty('--y', (r * Math.sin(a) + (phone ? 12 : 16)).toFixed(1) + 'px');
    });
    var box = orbit.getBoundingClientRect(), ring = orbit.querySelector('.hs-ring').getBoundingClientRect();
    var cx = ring.left + ring.width / 2 - box.left, top = ring.bottom - box.top + 4;
    var ends = pts.map(function (pt) {
      var ic = pt.querySelector('svg').getBoundingClientRect();
      return { x: ic.left + ic.width / 2 - box.left, y: ic.top + ic.height / 2 - box.top, r: ic.width / 2 + 6 };
    });
    var maxY = Math.max.apply(null, ends.map(function (e) { return e.y; }));
    // Where each branch leaves the stem: higher for the parts that sit high.
    var low = top + (maxY - top) * 0.45;
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hs-lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var stem = document.createElementNS(ns, 'path');
    stem.setAttribute('class', 'hs-stem');
    svg.appendChild(stem);
    var deepest = top;
    ends.forEach(function (e, i) {
      var t = Math.max(0, Math.min(1, (e.y - top) / (maxY - top)));
      var by = top + 6 + (low - top - 6) * t;
      deepest = Math.max(deepest, by);
      // From the stem, a soft S: it leaves heading down and arrives from above.
      var side = e.x < cx ? -1 : 1, ex = e.x - side * e.r * 0.7, ey = e.y - e.r * 0.7;
      var p = document.createElementNS(ns, 'path');
      var dy = Math.max(ey - by, 10);
      p.setAttribute('d', 'M' + cx.toFixed(1) + ' ' + by.toFixed(1) + ' C' + cx.toFixed(1) + ' ' + (by + dy * 0.55).toFixed(1) + ' ' + ex.toFixed(1) + ' ' + (ey - dy * 0.55).toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
      p.style.setProperty('--i', i);
      svg.appendChild(p);
    });
    stem.setAttribute('d', 'M' + cx.toFixed(1) + ' ' + top.toFixed(1) + ' L' + cx.toFixed(1) + ' ' + deepest.toFixed(1));
    orbit.insertBefore(svg, orbit.firstChild);
    Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); });
  }

  function clear() {
    clearTimeout(goT);
    [six, orbit].forEach(function (el) { el.classList.remove('mm-go'); });
    MOTIONS.forEach(function (m) { body.classList.remove('hm-' + m); });
    body.classList.remove('mm-hero-a', 'hm-head', 'hs-pre');
    if (window.hsK) window.hsK.stop();
  }
  function slow() {
    if (!document.getAnimations) return;
    requestAnimationFrame(function () {
      document.getAnimations().forEach(function (a) { if (a.playbackRate !== 1 / state.sp) a.playbackRate = 1 / state.sp; });
    });
  }

  function play() {
    clear();
    LAYOUTS.forEach(function (m) { body.classList.toggle('ly-' + m, state.m === m); });
    // K on phones uses the orbit, with K's heading and subheading.
    var kp = state.m === 'k' && window.matchMedia('(max-width: 860px)').matches;
    body.classList.toggle('ly-kp', kp);
    if (kp) { body.classList.remove('ly-k'); body.classList.add('ly-h'); }
    if (state.m === 'h' || kp) placeOrbit();
    var still = state.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (state.m === 'k' && !kp && window.hsK) window.hsK.play({ sp: state.sp, still: still }, HEAD);
    if (still) return;
    measureFan(tiles);
    void six.offsetWidth;
    // The headline plays first; the parts wait, hidden, then play.
    body.classList.add('hm-head', 'hs-pre');
    slow();
    goT = setTimeout(function () {
      body.classList.remove('hs-pre');
      if (state.m === 'a') body.classList.add('mm-hero-a');
      else body.classList.add('hm-' + (kp ? 'h' : state.m));
      [six, orbit].forEach(function (el) { el.classList.add('mm-go'); });
      slow();
    }, HEAD * 1000 * state.sp);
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
  // A resize changes the layout; play again so the offsets fit.
  var rt, lastW = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt); rt = setTimeout(play, 200);
  });
  root.classList.add('hs-ready');
})();
