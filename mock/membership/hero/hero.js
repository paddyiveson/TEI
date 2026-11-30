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
  var state = { m: q.get('m') || 'a', sp: Number(q.get('sp')) || 1, still: q.has('still'), po: q.get('po') || 'tilt' };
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

  // K on phones: "Your plan" at the centre and the five parts travelling
  // round it on a track: a tilted ellipse (po 'tilt', the default) or a
  // circle (po 'circle'). One turn in 40 seconds, as on desktop; a touch
  // slows it to a crawl for a few seconds. Reduced motion or still: the
  // parts stand where they are. Each part still links to its section.
  var rev = { raf: 0 };
  function revolve(mode, still, delay) {
    cancelAnimationFrame(rev.raf);
    var core = orbit.querySelector('.hs-core');
    var old = orbit.querySelector('.hs-lines');
    if (old) old.remove();
    var w = orbit.clientWidth, tilt = mode === 'circle' ? 0 : -10 * Math.PI / 180;
    var avail = parseFloat(getComputedStyle(orbit).getPropertyValue('--hs-room')) || 300;
    var rx = mode === 'circle' ? Math.min(118, w * 0.3) : Math.min(150, w * 0.385);
    var ry = mode === 'circle' ? rx : Math.min(92, rx * 0.62);
    var Hh = Math.round(2 * ry * (mode === 'circle' ? 1 : 1.12) + 70);
    orbit.style.height = Hh + 'px';
    var cx = w / 2, cy = Hh / 2;
    core.style.top = cy + 'px';
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'hs-lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + Hh);
    var track = document.createElementNS(ns, 'ellipse');
    track.setAttribute('class', 'hs-track');
    track.setAttribute('cx', cx); track.setAttribute('cy', cy);
    track.setAttribute('rx', rx); track.setAttribute('ry', ry);
    track.setAttribute('pathLength', '1');
    if (tilt) track.setAttribute('transform', 'rotate(' + (tilt * 180 / Math.PI) + ' ' + cx + ' ' + cy + ')');
    svg.appendChild(track);
    orbit.insertBefore(svg, orbit.firstChild);
    var n = pts.length, base = mode === 'circle' ? 0 : 0.35, vel = 1, last = 0, t0 = performance.now() + (still ? -10000 : (delay || 0) * 1000);
    var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    function place(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      var t = (now - t0) / 1000;
      var want = now < rev.slowUntil ? 0.08 : 1;
      vel += (want - vel) * Math.min(1, dt * 3);
      if (!still && t > 1.6) base += dt * vel * Math.PI * 2 / 40;
      track.style.strokeDashoffset = still ? 0 : (1 - ease((t - 0.2) / 1)).toFixed(3);
      pts.forEach(function (pt, i) {
        var e = still ? 1 : ease((t - 0.45 - i * 0.09) / 0.8);
        var a = -Math.PI / 2 + i * Math.PI * 2 / n + base;
        var x = rx * Math.cos(a) * e, y = ry * Math.sin(a) * e;
        var xr = x * Math.cos(tilt) - y * Math.sin(tilt), yr = x * Math.sin(tilt) + y * Math.cos(tilt);
        pt.style.top = cy + 'px';
        pt.style.transform = 'translate(-50%, -21px) translate(' + xr.toFixed(1) + 'px, ' + yr.toFixed(1) + 'px)';
        pt.style.opacity = e.toFixed(3);
      });
      if (!still) rev.raf = requestAnimationFrame(place);
    }
    rev.raf = requestAnimationFrame(place);
  }
  orbit.addEventListener('pointerdown', function () { rev.slowUntil = performance.now() + 3500; });
  function unrevolve() {
    cancelAnimationFrame(rev.raf);
    orbit.style.height = '';
    var core = orbit.querySelector('.hs-core');
    core.style.top = '';
    pts.forEach(function (pt) { pt.style.top = ''; pt.style.transform = ''; pt.style.opacity = ''; });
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
    unrevolve();
    if (kp) { body.classList.remove('ly-k'); body.classList.add('ly-h'); }
    if (state.m === 'h') placeOrbit();
    var still = state.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (state.m === 'k' && !kp && window.hsK) window.hsK.play({ sp: state.sp, still: still }, HEAD);
    if (kp) revolve(state.po, still, HEAD + 0.1);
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
    if (h.po) state.po = h.po;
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
