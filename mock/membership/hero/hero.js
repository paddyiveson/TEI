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
  // H (and K on phones): the first Orbit. Five parts on a shallow arc
  // (162 to 18 degrees) under "Your plan"; Guides & Tools at the bottom
  // centre. A short stem drops from just under the label; every line starts
  // at its tip: the middle one runs straight down, the others curve out.
  function placeOrbit() {
    var w = orbit.clientWidth, h = orbit.clientHeight, phone = w < 600;
    var R = Math.min(w / 2 - (phone ? 42 : 70), 330), r = h - (phone ? 92 : 104);
    var cx = w / 2, cy = 36, ns = 'http://www.w3.org/2000/svg';
    var old = orbit.querySelector('.hs-lines');
    if (old) old.remove();
    var box = orbit.getBoundingClientRect(), label = orbit.querySelector('.hs-core > span:last-child').getBoundingClientRect();
    // A short stem from just under the label; every line starts at its tip.
    var oy = label.bottom - box.top + 5, sy = oy + 14;
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hs-lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var stem = document.createElementNS(ns, 'path');
    stem.setAttribute('class', 'hs-stem');
    stem.setAttribute('d', 'M' + cx + ' ' + oy.toFixed(1) + ' L' + cx + ' ' + sy.toFixed(1));
    svg.appendChild(stem);
    [162, 126, 90, 54, 18].forEach(function (deg, i) {
      var a = deg * Math.PI / 180, x = R * Math.cos(a), y = r * Math.sin(a);
      pts[i].style.setProperty('--x', x.toFixed(1) + 'px');
      pts[i].style.setProperty('--y', y.toFixed(1) + 'px');
      var p = document.createElementNS(ns, 'path');
      var ex = cx + x * 0.82, ey = cy + y * 0.82 - 10;
      // Parts that sit higher than the stem's tip: run out first and rise
      // only near the part, so no line crosses the label.
      var qx = cx + x * 0.2, qy = cy + y * 0.75;
      if (qy < sy + 6) { qx = cx + x * 0.62; qy = sy + 4; }
      p.setAttribute('d', 'M' + cx + ' ' + sy.toFixed(1) + ' Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
      p.style.setProperty('--i', i);
      svg.appendChild(p);
    });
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
