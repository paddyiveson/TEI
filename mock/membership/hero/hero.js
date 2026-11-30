/* Hero lab stage (mock only). Plays one hero option: ?m= a, c, d, h, i, j
   or k (h to k swap the tile row for another layout), ?sp= speed (1 is
   real time, 2 is half speed), ?still for the end state. The lab page
   drives it with postMessage({ hero: { m, sp, still } }), which also
   replays (soft: true only changes K's ?turn= seconds a turn and ?tilt=
   degrees). Every option opens the same way: the headline arrives line by
   line (body.hm-head), then the option's own motion plays. Reduced motion
   always shows the end state. */
(function () {
  'use strict';
  var body = document.body, root = document.documentElement;
  var six = document.querySelector('.mm-six');
  var tiles = Array.prototype.slice.call(six.querySelectorAll('.mm-tile'));
  var q = new URLSearchParams(location.search);
  var state = { m: q.get('m') || 'a', sp: Number(q.get('sp')) || 1, still: q.has('still'), turn: Number(q.get('turn')) || 40, tilt: q.has('tilt') ? Number(q.get('tilt')) : -12, pm: q.get('pm') || 'wide', cs: Number(q.get('cs')) || 1, pn: Number(q.get('pn')) || 10 };
  var MOTIONS = ['a', 'c', 'd', 'h', 'i', 'j', 'k'];
  var LAYOUTS = ['h', 'i', 'j', 'k'];
  var HEAD = 0.95; // seconds of headline before the option's own motion
  var orbit = document.querySelector('.hs-orbit'), hand = document.querySelector('.hs-hand'), words = document.querySelector('.hs-words');
  var pts = Array.prototype.slice.call(orbit.querySelectorAll('.hs-pt'));
  var wordLinks = Array.prototype.slice.call(words.querySelectorAll('a'));
  var goT = 0;
  tiles.forEach(function (t, i) { t.style.setProperty('--i', i); });
  pts.forEach(function (p, i) { p.style.setProperty('--i', i); });
  wordLinks.forEach(function (a, i) { a.style.setProperty('--i', Math.max(0, i - 1)); });

  // C and J: each item's offset from the first (Coaching), in the end layout.
  function measureFan(list) {
    var o = list[0].getBoundingClientRect();
    list.forEach(function (t) {
      var r = t.getBoundingClientRect();
      t.style.setProperty('--fx', (o.left - r.left) + 'px');
      t.style.setProperty('--fy', (o.top - r.top) + 'px');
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
      var a = deg * Math.PI / 180, x = R * Math.cos(a), y = r * Math.sin(a);
      pts[i].style.setProperty('--x', x.toFixed(1) + 'px');
      pts[i].style.setProperty('--y', y.toFixed(1) + 'px');
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', 'M' + cx + ' ' + (cy + 40) + ' Q' + (cx + x * 0.2) + ' ' + (cy + y * 0.75) + ' ' + (cx + x * 0.82) + ' ' + (cy + y * 0.82 - 10));
      p.style.setProperty('--i', i);
      svg.appendChild(p);
    });
    orbit.insertBefore(svg, orbit.firstChild);
    Array.prototype.forEach.call(svg.querySelectorAll('path'), function (p) { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 1); });
  }

  function clear() {
    clearTimeout(goT);
    [six, orbit, hand, words].forEach(function (el) { el.classList.remove('mm-go'); });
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
    if (state.m === 'h') placeOrbit();
    var still = state.still || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (state.m === 'k' && window.hsK) window.hsK.play({ sp: state.sp, still: still, turn: state.turn, tilt: state.tilt, pm: state.pm, cs: state.cs, pn: state.pn }, HEAD);
    if (still) return;
    if (state.m === 'j') measureFan(wordLinks); else measureFan(tiles);
    void six.offsetWidth;
    // The headline plays first; the parts wait, hidden, then play.
    body.classList.add('hm-head', 'hs-pre');
    slow();
    goT = setTimeout(function () {
      body.classList.remove('hs-pre');
      if (state.m === 'a') body.classList.add('mm-hero-a');
      else body.classList.add('hm-' + state.m);
      [six, orbit, hand, words].forEach(function (el) { el.classList.add('mm-go'); });
      slow();
    }, HEAD * 1000 * state.sp);
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.hero) return;
    var h = e.data.hero;
    if (h.turn) state.turn = Number(h.turn);
    if (h.tilt !== undefined) state.tilt = Number(h.tilt);
    if (h.pm) state.pm = h.pm;
    if (h.cs) state.cs = Number(h.cs);
    if (h.pn) state.pn = Number(h.pn);
    // K's speed and angle change in place, without replaying.
    if (h.soft) { if (window.hsK) window.hsK.set({ turn: state.turn, tilt: state.tilt, pm: state.pm, cs: state.cs, pn: state.pn }); return; }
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
