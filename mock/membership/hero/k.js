/* K, Ring (hero lab, mock only). Cards orbit the heading on a tilted ring
   (k.css). Desktop: twelve cards; hover slows the ring to a crawl, lifts
   the card and shows its caption under the heading; a click goes to its
   section. Phones: eight smaller cards on a tighter ring; a swipe turns
   it, a touch slows it to a crawl; tapping the front card goes to its
   section, tapping another brings it to the front. hero.js calls
   hsK.play(state, delay) with state { sp, still, turn, tilt } and
   hsK.stop(). turn is seconds per revolution; tilt is the ring's angle in
   degrees (negative: rising to the left). pm picks the phone ring: 'deep'
   (a deep ring with depth of field) or 'vertical' (a tall, narrow orbit).
   Desktop is locked: full-size cards, -12 degrees, 40 seconds a turn.
   On phones: pm picks the ring ('wide', the default; 'deep'; 'vertical'),
   pn the number of cards (10 or 8) and cs scales the cards (1 by default). Reduced motion or still: the ring stands still, no video. */
(function () {
  'use strict';
  var wrap = document.querySelector('.hs-k');
  if (!wrap) return;
  var ring = wrap.querySelector('.hs-k-ring'), cap = wrap.querySelector('.hs-k-cap');
  var all = Array.prototype.slice.call(ring.querySelectorAll('.hs-kc'));
  var TAU = Math.PI * 2, CRAWL = 0.08;
  var phoneMq = window.matchMedia('(max-width: 860px)');
  var raf = 0, last = 0, t0 = 0, base = 0, vel = 1, hov = -1, sp = 1, still = false, live = false;
  var turn = 40, tilt = -12, pm = 'wide', cs = 1, pn = 10, drag = null, slowUntil = 0, seek = null, mx = 0, my = 0;
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
  var cards = function () { return phoneMq.matches ? all.filter(function (c) { return c.hasAttribute('data-ph') || (pn === 10 && c.hasAttribute('data-ph10')); }) : all; };

  // Ring geometry for this screen. cw is a card's width where it crosses
  // the sides of the ring; cb is the size it is drawn at (the largest it
  // is ever shown), so the scale applied is always 1 or less.
  function geo() {
    var W = wrap.clientWidth, H = wrap.clientHeight, P = 1800;
    var g = geoAt(W, H, P);
    if (phoneMq.matches) { g.cw *= cs; g.cb = Math.round(g.cb * cs); }
    return g;
  }
  function geoAt(W, H, P) {
    if (phoneMq.matches && pm === 'wide') {
      // The phone default: small cards on a wide, tall spin that runs off
      // the screen's edges, so the heading has a clear band of its own.
      // Front about 96px, sides about 66px, back about 50px; cards may
      // overlap and stack as they pass.
      var cww = Math.max(54, Math.min(W * 0.17, H * 0.1, 70)), Rw = W * 0.44, Pw = Rw * 3.2;
      return { cw: cww, Rx: Rw, Rz: Rw, T: Math.min(H * 0.25, 185), P: Pw, cb: Math.round(cww * Pw / (Pw - Rw)), dof: true, turnY: 22, fade: 2 };
    }
    if (phoneMq.matches && pm === 'vertical') {
      // B: a tall, narrow orbit; up behind the heading, down in front.
      var cwv = Math.max(76, Math.min(W * 0.25, H * 0.135, 100)) * 0.75, Pv = 420, Rzv = 170;
      return { cw: cwv, Rx: W * 0.16, Rz: Rzv, T: Math.min(H * 0.17, 130), P: Pv, cb: Math.round(cwv * Pv / (Pv - Rzv)), dof: true, turnY: 10 };
    }
    if (phoneMq.matches) {
      // A and C: a deep ring. Strong perspective, so the front card is large
      // and readable and the back ones small, dim and soft behind the heading.
      var cwp = Math.max(84, Math.min(W * 0.27, H * 0.15, 108)) * 0.75, Pp = 380, Rp = Math.min(W * 0.34, 150);
      return { cw: cwp, Rx: Rp, Rz: Rp, T: Math.min(H * 0.19, 150), P: Pp, cb: Math.round(cwp * Pp / (Pp - Rp)), dof: true, turnY: 24 };
    }
    var cw = Math.max(110, Math.min(H * 0.17, 150));
    var R = Math.min(W * 0.31, 470);
    return { cw: cw, Rx: R, Rz: R, T: H * 0.25, P: P, cb: Math.round(cw * P / (P - R) * 1.08), dof: false, turnY: 16 };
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
    all.forEach(function (c) { c.classList.toggle('is-off', list.indexOf(c) < 0); });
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
      sp = state.sp || 1; still = !!state.still; pm = state.pm || 'wide'; cs = state.cs || 1; pn = state.pn || 10; turn = state.turn || 40; tilt = state.tilt === undefined ? -12 : state.tilt;
      base = 0; vel = 1; hov = -1; drag = null; seek = null; last = 0; live = false; slowUntil = 0;
      cap.classList.remove('is-on');
      all.forEach(function (c) { c.classList.remove('is-hov'); });
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); v.currentTime = 0; });
      t0 = performance.now() + (still ? -10000 : (delay || 0) * sp * 1000);
      raf = requestAnimationFrame(frame);
    },
    // Speed and angle change without replaying the entrance.
    set: function (state) {
      if (state.turn) turn = state.turn;
      if (state.tilt !== undefined) tilt = state.tilt;
      if (state.pm) pm = state.pm;
      if (state.cs) cs = state.cs;
      if (state.pn) pn = state.pn;
      kick();
    },
    stop: function () {
      cancelAnimationFrame(raf);
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); });
    }
  };
  window.addEventListener('resize', kick);
})();
