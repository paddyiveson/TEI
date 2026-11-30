/* 01 Hero (membership mock), the ring: cards orbit the heading on a
   tilted ring (hero-k.css), desktop only. Twelve full-size cards, -12
   degrees, 40 seconds a turn; hover slows the ring to a crawl, lifts the
   card and shows its caption under the heading; a click goes to its
   section. From the hero lab (/mock/membership/hero/k.js). The starter at
   the end of this file plays the headline, then this ring on desktop or
   the orbit on phones. Reduced motion: the ring stands still, no video. */
(function () {
  'use strict';
  var wrap = document.querySelector('.hs-k');
  if (!wrap) return;
  var ring = wrap.querySelector('.hs-k-ring'), cap = wrap.querySelector('.hs-k-cap');
  var all = Array.prototype.slice.call(ring.querySelectorAll('.hs-kc'));
  var TAU = Math.PI * 2, CRAWL = 0.08;
  var phoneMq = window.matchMedia('(max-width: 860px)');
  var raf = 0, last = 0, t0 = 0, base = 0, vel = 1, hov = -1, sp = 1, still = false, live = false;
  var turn = 40, tilt = -12, drag = null, slowUntil = 0, seek = null, mx = 0, my = 0;
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  var cards = function () { return all; };

  // Ring geometry for this screen. cw is a card's width where it crosses
  // the sides of the ring; cb is the size it is drawn at (the largest it
  // is ever shown), so the scale applied is always 1 or less.
  function geo() {
    var W = wrap.clientWidth, H = wrap.clientHeight;
    if (phoneMq.matches) {
      // A wide spin that runs off the screen's edges, at the height that
      // leaves the heading a clear band; the front card is about 125px
      // wide on a 390 phone, the back ones small, soft and dim.
      var cw = Math.max(62, Math.min(W * 0.17, H * 0.1, 70)) * 1.15, Rp = W * 0.44, Pp = Rp * 3.2;
      return { cw: cw, Rx: Rp, Rz: Rp, T: Math.min(H * 0.19, 150), P: Pp, cb: Math.round(cw * Pp / (Pp - Rp)), dof: true, turnY: 22, fade: 2 };
    }
    var P = 1800, cwd = Math.max(110, Math.min(H * 0.17, 150)), R = Math.min(W * 0.31, 470);
    return { cw: cwd, Rx: R, Rz: R, T: H * 0.25, P: P, cb: Math.round(cwd * P / (P - R) * 1.08), dof: false, turnY: 16 };
  }

  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) / sp : 0;
    last = now;
    var t = (now - t0) / 1000 / sp, g = geo(), list = cards(), n = list.length;
    ring.style.setProperty('--cb', g.cb + 'px');
    // Speed: full, or a crawl while a card is hovered or the ring touched.
    var want = (hov >= 0 || drag || now < slowUntil) ? CRAWL : 1;
    vel += (want - vel) * Math.min(1, dt * 3);
    if (seek !== null && !drag) {
      var d = ((seek - base) % TAU + TAU + Math.PI) % TAU - Math.PI;
      base += d * Math.min(1, dt * 6);
      if (Math.abs(d) < 0.002) seek = null;
    } else if (!still && !drag) base += dt * vel * TAU / turn;
    var a = tilt * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), frontI = -1, frontCo = -2;
    list.forEach(function (c, i) {
      var th = base + i * TAU / n, si = Math.sin(th), co = Math.cos(th);
      var e = still ? 1 : ease((t - 0.1 - i * 0.05) / 1.2);
      // On the ring's own plane: x across, y down (the front lower), z out.
      var x0 = g.Rx * si, y0 = g.T * co, z = g.Rz * co;
      var x = (x0 * ca - y0 * sa) * e, y = (x0 * sa + y0 * ca) * e + (1 - e) * 40;
      var k = g.cw / g.cb * (c === list[hov] ? 1.08 : 1);
      // Phones fall away more steeply, so cards beside the heading stay faint.
      var o = (g.fade ? 0.18 + 0.82 * Math.pow((co + 1) / 2, g.fade) : g.dof ? 0.08 + 0.92 * Math.pow((co + 1) / 2, 2.6) : 0.14 + 0.86 * Math.pow((co + 1) / 2, 1.5)) * Math.min(1, e * 1.6);
      c.style.transform = 'translate(-50%, -50%) translate(' + (mx * co * 10).toFixed(1) + 'px, ' + (my * co * 8).toFixed(1) + 'px) perspective(' + g.P + 'px) translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, ' + (z * e).toFixed(1) + 'px) rotateZ(' + (tilt * 0.55).toFixed(1) + 'deg) rotateY(' + (-si * g.turnY).toFixed(1) + 'deg) scale(' + k.toFixed(4) + ')';
      c.style.opacity = c === list[hov] ? 1 : o.toFixed(3);
      // C: depth of field on phones; the further back, the softer.
      c.style.filter = g.dof ? 'blur(' + Math.max(0, (0.55 - co) * 1.9).toFixed(2) + 'px)' : '';
      c.style.zIndex = co > 0 ? 20 + Math.round(co * 10) : 1 + Math.round((co + 1) * 4);
      c.style.pointerEvents = co > -0.2 ? 'auto' : 'none';
      c.tabIndex = co > 0.3 ? 0 : -1;
      if (co > frontCo) { frontCo = co; frontI = i; }
    });
    list.forEach(function (c, i) { c.classList.toggle('is-front', i === frontI); });
    if (!live && t > 2) goLive();
    if (!still || seek !== null || hov >= 0) raf = requestAnimationFrame(frame);
  }
  function kick() { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

  function goLive() {
    live = true;
    if (still) return;
    ring.querySelectorAll('video').forEach(function (v) {
      v.preload = 'auto';
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }

  // The angle that brings card i of the current list to the front.
  function frontAngle(i) { return -i * TAU / cards().length; }

  all.forEach(function (c) {
    function on() { var i = cards().indexOf(c); if (phoneMq.matches || i < 0) return; hov = i; c.classList.add('is-hov'); cap.textContent = c.getAttribute('data-cap'); cap.classList.add('is-on'); kick(); }
    function off() { if (phoneMq.matches) return; hov = -1; c.classList.remove('is-hov'); cap.classList.remove('is-on'); kick(); }
    c.addEventListener('mouseenter', on);
    c.addEventListener('mouseleave', off);
    c.addEventListener('focus', function () { if (phoneMq.matches) { seek = frontAngle(cards().indexOf(c)); kick(); return; } on(); });
    c.addEventListener('blur', off);
    // Phones: only the front card goes anywhere; another comes to the front.
    c.addEventListener('click', function (e) {
      if (!phoneMq.matches) return;
      if (drag && drag.moved) { e.preventDefault(); return; }
      if (!c.classList.contains('is-front')) { e.preventDefault(); seek = frontAngle(cards().indexOf(c)); slowUntil = performance.now() + 4000; kick(); }
    });
  });
  window.addEventListener('mousemove', function (e) {
    if (phoneMq.matches) return;
    mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  // Swipe: dragging across turns the ring; a touch slows it for a while.
  ring.addEventListener('dragstart', function (e) { e.preventDefault(); });
  ring.addEventListener('pointerdown', function (e) {
    if (!phoneMq.matches) return;
    drag = { x: e.clientX, b: base, moved: false };
    seek = null;
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    base = drag.b + dx / geo().Rx * 0.9;
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    slowUntil = performance.now() + 3000;
    var d = drag; setTimeout(function () { if (drag === d) drag = null; }, 0);
  });

  window.hsK = {
    play: function (state, delay) {
      cancelAnimationFrame(raf);
      sp = state.sp || 1; still = !!state.still;
      base = 0; vel = 1; hov = -1; drag = null; seek = null; last = 0; live = false; slowUntil = 0;
      cap.classList.remove('is-on');
      all.forEach(function (c) { c.classList.remove('is-hov'); });
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); v.currentTime = 0; });
      t0 = performance.now() + (still ? -10000 : (delay || 0) * sp * 1000);
      raf = requestAnimationFrame(frame);
    },
    // Speed and angle change without replaying the entrance.
    stop: function () {
      cancelAnimationFrame(raf);
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); });
    }
  };
  // The ring only runs on desktop; on phones the orbit takes its place.
  window.addEventListener('resize', function () { if (!phoneMq.matches) kick(); });
})();

/* 01 Hero, the starter and the phone orbit. Every visit opens the same way:
   the headline line by line (body.hk-head), then, after about a second,
   the ring on desktop or the orbit on phones: "Your plan" at the centre and
   the five parts travelling round it on a circular track, one turn in 40
   seconds; a touch slows it to a crawl for a few seconds. Crossing the
   phone breakpoint switches between the two. */
(function () {
  'use strict';
  var hero = document.querySelector('.hk');
  if (!hero) return;
  var body = document.body;
  var orbit = hero.querySelector('.hs-orbit'), core = orbit.querySelector('.hs-core');
  var pts = Array.prototype.slice.call(orbit.querySelectorAll('.hs-pt'));
  var phoneMq = window.matchMedia('(max-width: 860px)');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HEAD = 0.95;
  var rev = { raf: 0, slowUntil: 0 };
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };

  function revolve(delay) {
    cancelAnimationFrame(rev.raf);
    var old = orbit.querySelector('.hs-lines');
    if (old) old.remove();
    var w = orbit.clientWidth, rx = Math.min(118, w * 0.3), ry = rx;
    // The box covers the labels that hang below the bottom of the track.
    var Hh = Math.round(2 * ry + 84), cx = w / 2, cy = ry + 30;
    orbit.style.height = Hh + 'px';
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
    svg.appendChild(track);
    orbit.insertBefore(svg, orbit.firstChild);
    var n = pts.length, base = 0, vel = 1, last = 0, t0 = performance.now() + (still ? -10000 : (delay || 0) * 1000);
    function place(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      var t = (now - t0) / 1000;
      vel += ((now < rev.slowUntil ? 0.08 : 1) - vel) * Math.min(1, dt * 3);
      if (!still && t > 1.6) base += dt * vel * Math.PI * 2 / 40;
      track.style.strokeDashoffset = still ? 0 : (1 - ease((t - 0.2) / 1)).toFixed(3);
      pts.forEach(function (pt, i) {
        var e = still ? 1 : ease((t - 0.45 - i * 0.09) / 0.8);
        var a = -Math.PI / 2 + i * Math.PI * 2 / n + base;
        pt.style.top = cy + 'px';
        pt.style.transform = 'translate(-50%, -21px) translate(' + (rx * Math.cos(a) * e).toFixed(1) + 'px, ' + (ry * Math.sin(a) * e).toFixed(1) + 'px)';
        pt.style.opacity = e.toFixed(3);
      });
      if (!still) rev.raf = requestAnimationFrame(place);
    }
    rev.raf = requestAnimationFrame(place);
  }
  orbit.addEventListener('pointerdown', function () { rev.slowUntil = performance.now() + 3500; });

  function start(first) {
    cancelAnimationFrame(rev.raf);
    if (window.hsK) window.hsK.stop();
    var delay = first && !still ? HEAD : 0;
    if (phoneMq.matches) revolve(delay);
    else if (window.hsK) window.hsK.play({ sp: 1, still: still }, delay);
  }
  if (!still) body.classList.add('hk-head');
  var go = function () { start(true); };
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  // Only a change of width redraws: a phone's browser bar showing or hiding
  // while scrolling changes the height alone, and must not restart the orbit.
  var lastPhone = phoneMq.matches, lastW = window.innerWidth, rt;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (phoneMq.matches !== lastPhone) { lastPhone = phoneMq.matches; start(false); }
      else if (phoneMq.matches) revolve(0);
    }, 200);
  });
})();
