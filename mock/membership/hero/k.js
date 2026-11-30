/* K, Ring (hero lab, mock only). Desktop: twelve screens revolve around
   the heading, one turn a minute; cards behind the heading dim; hover
   pauses and lifts a card and shows its caption; a click goes to its
   section. Phones: one card in front, its neighbours peeking; it turns
   every few seconds and follows a swipe; the front card goes to its
   section, a side card comes to the front. hero.js calls hsK.play(state)
   and hsK.stop(). Reduced motion or ?still: a still ring, no video. */
(function () {
  'use strict';
  var wrap = document.querySelector('.hs-k');
  if (!wrap) return;
  var ring = wrap.querySelector('.hs-k-ring'), cap = wrap.querySelector('.hs-k-cap');
  var dotsEl = wrap.querySelector('.hs-k-dots');
  var cards = Array.prototype.slice.call(ring.querySelectorAll('.hs-kc'));
  var N = cards.length, TAU = Math.PI * 2;
  var phoneMq = window.matchMedia('(max-width: 860px)');
  var raf = 0, last = 0, t0 = 0, base = 0, paused = false, hov = -1, sp = 1, still = false, live = false;
  var front = 0, target = 0, autoT = 0, drag = null, mx = 0, my = 0;

  dotsEl.innerHTML = cards.map(function () { return '<i></i>'; }).join('');
  var dots = Array.prototype.slice.call(dotsEl.querySelectorAll('i'));
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };

  function sizes() {
    var W = wrap.clientWidth, H = wrap.clientHeight;
    if (phoneMq.matches) {
      var rh = ring.clientHeight;
      var cw = Math.max(150, Math.min(W * 0.6, (rh - 40) / 1.5, 260));
      return { W: W, H: H, cw: cw, step: cw * 0.78 };
    }
    var cw2 = Math.max(110, Math.min(H * 0.17, 160));
    return { W: W, H: H, cw: cw2, R: Math.min(W * 0.41, 640), T: H * 0.3 };
  }

  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) / sp : 0;
    last = now;
    var t = (now - t0) / 1000 / sp, s = sizes();
    ring.style.setProperty('--cw', s.cw + 'px');
    if (!phoneMq.matches) desk(t, dt, s); else phone(t, dt, s);
    if (!live && t > 2.2) goLive();
    if (!still) raf = requestAnimationFrame(frame);
  }

  function desk(t, dt, s) {
    if (!paused && !still) base += dt * TAU / 60;
    cards.forEach(function (c, i) {
      var th = base + i * TAU / N, si = Math.sin(th), co = Math.cos(th);
      var e = still ? 1 : ease((t - 0.15 - i * 0.05) / 1.3);
      var x = s.R * si * e, z = s.R * co * e, y = s.T * co * e + (1 - e) * 40;
      var o = (0.16 + 0.84 * Math.pow((co + 1) / 2, 1.4)) * Math.min(1, e * 1.6);
      var lift = i === hov ? 1.08 : 1;
      c.style.transform = 'translate(-50%, -50%) translate(' + (mx * co * 10).toFixed(1) + 'px, ' + (my * co * 8).toFixed(1) + 'px) perspective(2400px) translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, ' + z.toFixed(1) + 'px) rotateY(' + (-si * 16).toFixed(1) + 'deg) scale(' + lift + ')';
      c.style.opacity = i === hov ? 1 : o.toFixed(3);
      c.style.zIndex = co > 0 ? 20 + Math.round(co * 10) : 1 + Math.round((co + 1) * 4);
      c.style.pointerEvents = co > -0.2 ? 'auto' : 'none';
      c.tabIndex = co > 0.3 ? 0 : -1;
    });
  }

  function phone(t, dt, s) {
    if (!drag) {
      if (!still && !paused && t > 2.4 && (t - autoT) > 3.6) { target += 1; autoT = t; }
      front += (target - front) * Math.min(1, dt * 7 || 1);
    }
    var fi = ((Math.round(front) % N) + N) % N;
    cards.forEach(function (c, i) {
      var d = i - front; d = ((d % N) + N + N / 2) % N - N / 2;
      var a = Math.min(Math.abs(d), 1.4);
      var e = still ? 1 : ease((t - 0.25 - Math.min(Math.abs(d), 2) * 0.12) / 0.9);
      var x = d * s.step, sc = 1 - 0.17 * Math.min(a, 1), o = Math.abs(d) > 1.6 ? 0 : 1 - 0.5 * Math.min(a, 1);
      c.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px, ' + ((1 - e) * 60 + a * 10).toFixed(1) + 'px) rotateY(' + (-d * 10).toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
      c.style.opacity = (o * e).toFixed(3);
      c.style.zIndex = 30 - Math.round(Math.abs(d) * 10);
      c.style.pointerEvents = Math.abs(d) < 1.3 ? 'auto' : 'none';
      c.tabIndex = i === fi ? 0 : -1;
      var lab = c.querySelector('.hs-kc-l');
      if (lab) lab.style.opacity = Math.max(0, 1 - Math.abs(d) * 2.5).toFixed(2);
    });
    dots.forEach(function (d, j) { d.className = j === fi ? 'is-on' : ''; });
  }

  function goLive() {
    live = true;
    if (still) return;
    wrap.classList.add('is-live');
    ring.querySelectorAll('video').forEach(function (v) {
      v.preload = 'auto';
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
  }

  // Desktop: hover pauses and lifts; the caption shows under the heading.
  cards.forEach(function (c, i) {
    c.addEventListener('mouseenter', function () { if (phoneMq.matches) return; paused = true; hov = i; cap.textContent = c.getAttribute('data-cap'); cap.classList.add('is-on'); if (still) desk(9, 0, sizes()); });
    c.addEventListener('mouseleave', function () { if (phoneMq.matches) return; paused = false; hov = -1; cap.classList.remove('is-on'); if (still) desk(9, 0, sizes()); });
    c.addEventListener('focus', function () { if (phoneMq.matches) { target = front + (((i - front) % N) + N + N / 2) % N - N / 2; return; } paused = true; hov = i; cap.textContent = c.getAttribute('data-cap'); cap.classList.add('is-on'); });
    c.addEventListener('blur', function () { if (phoneMq.matches) return; paused = false; hov = -1; cap.classList.remove('is-on'); });
    // Phones: a side card comes to the front instead of going anywhere.
    c.addEventListener('click', function (e) {
      if (!phoneMq.matches) return;
      if (drag && drag.moved) { e.preventDefault(); return; }
      var d = ((i - front) % N + N + N / 2) % N - N / 2;
      if (Math.abs(d) > 0.5) { e.preventDefault(); target = Math.round(front + d); paused = true; }
    });
  });
  window.addEventListener('mousemove', function (e) {
    if (phoneMq.matches) return;
    mx = e.clientX / window.innerWidth - 0.5; my = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  // Phones: swipe through the cards; any touch stops the turning.
  ring.addEventListener('dragstart', function (e) { e.preventDefault(); });
  ring.addEventListener('pointerdown', function (e) {
    if (!phoneMq.matches) return;
    drag = { x: e.clientX, f: front, moved: false };
    paused = true;
  });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 6) drag.moved = true;
    front = drag.f - dx / sizes().step;
  });
  window.addEventListener('pointerup', function () {
    if (!drag) return;
    target = Math.round(front);
    var d = drag; setTimeout(function () { if (drag === d) drag = null; }, 0);
  });

  window.hsK = {
    play: function (state, delay) {
      cancelAnimationFrame(raf);
      sp = state.sp || 1; still = !!state.still;
      base = 0; front = 0; target = 0; autoT = 0; hov = -1; paused = false; drag = null; last = 0; live = false;
      wrap.classList.remove('is-live');
      cap.classList.remove('is-on');
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); v.currentTime = 0; });
      t0 = performance.now() + (still ? -10000 : (delay || 0) * sp * 1000);
      raf = requestAnimationFrame(frame);
    },
    stop: function () {
      cancelAnimationFrame(raf);
      ring.querySelectorAll('video').forEach(function (v) { v.pause(); });
    }
  };
})();
