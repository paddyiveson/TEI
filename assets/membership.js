/* 01 Hero (membership page), the ring: cards orbit the heading on a
   tilted ring (hero-k.css), desktop only. Twelve full-size cards, -12
   degrees, 40 seconds a turn; hover slows the ring to a crawl, lifts the
   card and shows its caption under the heading; a click goes to its
   section. Built in the hero lab on the mock branch. The starter at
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
      var e = still ? 1 : ease((t - 0.1 - i * 0.025) / 0.9);   // every card fades up in its own place, nearly together: none flies through the heading
      // On the ring's own plane: x across, y down (the front lower), z out.
      var x0 = g.Rx * si, y0 = g.T * co, z = g.Rz * co;
      var x = x0 * ca - y0 * sa, y = (x0 * sa + y0 * ca) + (1 - e) * 36;
      var k = g.cw / g.cb * (c === list[hov] ? 1.08 : 1);
      // Phones fall away more steeply, so cards beside the heading stay faint.
      var o = (g.fade ? 0.18 + 0.82 * Math.pow((co + 1) / 2, g.fade) : g.dof ? 0.08 + 0.92 * Math.pow((co + 1) / 2, 2.6) : 0.14 + 0.86 * Math.pow((co + 1) / 2, 1.5)) * Math.min(1, e * 1.6);
      c.style.transform = 'translate(-50%, -50%) translate(' + (mx * co * 10).toFixed(1) + 'px, ' + (my * co * 8).toFixed(1) + 'px) perspective(' + g.P + 'px) translate3d(' + x.toFixed(1) + 'px, ' + y.toFixed(1) + 'px, ' + z.toFixed(1) + 'px) rotateZ(' + (tilt * 0.55).toFixed(1) + 'deg) rotateY(' + (-si * g.turnY).toFixed(1) + 'deg) scale(' + k.toFixed(4) + ')';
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

/* Membership page (/membership.html). The HTML is the static end
   state: with JS off or reduced motion, everything shows at once and
   nothing plays by itself.
   Motion: the hero (the one moment at the top); then, each in view: the
   coaching outputs arriving, the research walkthrough, Wealth OS playing
   like the homepage, the community chat (loops) and the tier strip. */
(function () {
  'use strict';
  var doc = document.documentElement, body = document.body;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return (r || document).querySelectorAll(s); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 860px)');

  /* Run fn once, when the element is on screen (threshold share). */
  function onView(el, fn, threshold) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (en) {
      if (en.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { threshold: threshold || 0.3 });
    io.observe(el);
  }
  /* Track whether an element is on screen, for things that pause. */
  function watch(el, cb, threshold) {
    if (!el || !('IntersectionObserver' in window)) { if (el) cb(true); return; }
    new IntersectionObserver(function (en) { cb(en[0].isIntersecting); }, { threshold: threshold || 0.25 }).observe(el);
  }
  function arrows(list, i, e, go) {
    var n = list.length, j = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') j = (i + 1) % n;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') j = (i - 1 + n) % n;
    if (e.key === 'Home') j = 0;
    if (e.key === 'End') j = n - 1;
    if (j !== null) { e.preventDefault(); go(j, true); }
  }


  /* ---- 01 Hero: hero-k.js (the ring on desktop, the orbit on phones). ---- */

  /* ---- 02 Coaching: the three outputs arrive in turn. ---- */
  var arts = $('.mm-arts');
  if (arts && !still) { arts.classList.add('mm-arm'); onView(arts, function () { arts.classList.add('mm-in'); }, 0.35); }

  /* Phones: the three outputs as a stack, one card in front at a time.
     It turns every few seconds while on screen; a tap turns it too.
     Reduced motion: the stack stays still, notes in front. */
  if (arts) {
    var cards = $$('.mm-art', arts), front = 0, stackOn = false, stackT = null;
    var dots = document.createElement('p');
    dots.className = 'mm-stk-dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i><i></i><i></i>';
    arts.parentNode.insertBefore(dots, arts.nextSibling);
    var placeCards = function () {
      each(cards, function (c, j) { c.setAttribute('data-p', String((j - front + cards.length) % cards.length)); });
      each($$('i', dots), function (d, j) { d.className = j === front ? 'is-on' : ''; });
    };
    var turn = function () { front = (front + 1) % cards.length; placeCards(); };
    var tick = function () {
      clearTimeout(stackT);
      if (stackOn && phone.matches && !still) stackT = setTimeout(function () { turn(); tick(); }, 3400);
    };
    placeCards();
    arts.addEventListener('click', function () { if (phone.matches) { turn(); tick(); } });
    watch(arts, function (on) { stackOn = on; tick(); }, 0.5);
  }


  /* ---- 03 Research walkthrough: plays while on screen. Reduced motion,
     or a browser that refuses: a Play button instead. ---- */
  var video = $('.mm-vid video'), vplay = $('.mm-vid-play');
  if (video) {
    var showPlay = function () { if (vplay) vplay.hidden = false; };
    if (vplay) vplay.addEventListener('click', function () { vplay.hidden = true; video.play().catch(showPlay); });
    if (still) showPlay();
    else watch(video, function (on) {
      if (on) { video.preload = 'auto'; var p = video.play(); if (p && p.catch) p.catch(showPlay); }
      else video.pause();
    }, 0.4);
  }

  /* ---- 04 Wealth OS: tabs change both screens at once. Once in view the
     tabs play like the homepage: each screen scrolls itself, then the next
     tab. Stops for good on a tap, a scroll, a key or a hover over the
     screens. Reduced motion: no autoplay. ---- */
  var wos = $('.mm-wos');
  var tabs = $$('.mm-tabs [role="tab"]');
  var panel = $('#wp');
  var cur = $('.mm-wos-cur');
  var auto = { on: false, stopped: still, i: 0, timer: 0, raf: 0, visible: false };
  function pick(i, focus) {
    var t = tabs[i], s = t.getAttribute('data-s');
    each(tabs, function (x) { var on = x === t; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
    each($$('img[data-s]', panel), function (img) { img.hidden = img.getAttribute('data-s') !== s; });
    each($$('.mm-scroll', panel), function (sc) { sc.scrollTop = 0; });
    panel.setAttribute('aria-labelledby', t.id);
    if (cur) cur.textContent = $('span', t).textContent;
    if (focus) t.focus();
  }
  var DUR = 7000;
  function glide() {
    var scs = Array.prototype.filter.call($$('.mm-scroll', panel), function (sc) { return sc.offsetParent; });
    var t0 = performance.now() + 700, len = DUR - 1300;
    cancelAnimationFrame(auto.raf);
    (function step(now) {
      if (!auto.on) return;
      var k = Math.max(0, Math.min(1, (now - t0) / len));
      var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      scs.forEach(function (sc) { sc.scrollTop = (sc.scrollHeight - sc.clientHeight) * 0.8 * e; });
      if (k < 1) auto.raf = requestAnimationFrame(step);
    })(performance.now());
  }
  function tick() {
    if (!auto.on) return;
    pick(auto.i, false);
    // Restart the progress bar on the new tab.
    wos.classList.remove('is-auto'); void wos.offsetWidth; wos.classList.add('is-auto');
    glide();
    auto.timer = setTimeout(function () { auto.i = (auto.i + 1) % tabs.length; tick(); }, DUR);
  }
  function startAuto() { if (auto.stopped || auto.on || !auto.visible) return; auto.on = true; wos.style.setProperty('--mm-dur', DUR + 'ms'); tick(); }
  function pauseAuto() { auto.on = false; clearTimeout(auto.timer); cancelAnimationFrame(auto.raf); wos.classList.remove('is-auto'); }
  function stopAuto() { auto.stopped = true; pauseAuto(); }
  if (wos) {
    each(tabs, function (t, i) {
      t.addEventListener('click', function () { stopAuto(); pick(i, false); });
      t.addEventListener('keydown', function (e) { stopAuto(); arrows(tabs, i, e, pick); });
    });
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (ev) { panel.addEventListener(ev, stopAuto, { passive: true }); });
    if (window.matchMedia('(hover: hover)').matches) panel.addEventListener('mouseenter', stopAuto);
    watch(wos, function (on) { auto.visible = on; if (on) startAuto(); else if (auto.on) { auto.i = (auto.i + 1) % tabs.length; pauseAuto(); } }, 0.5);
  }

  /* ---- 05 Tools: the tool switch, and the Lab as a stepper. ---- */
  var tt = $$('.mm-tsel [role="tab"]');
  function pickTool(i, focus) {
    each(tt, function (b, j) {
      var on = j === i;
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      document.getElementById(b.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tt[i].focus();
  }
  each(tt, function (b, i) {
    b.addEventListener('click', function () { pickTool(i, false); });
    b.addEventListener('keydown', function (e) { arrows(tt, i, e, pickTool); });
  });
  var steps = $$('.mm-lab [role="tab"]');
  var labPanel = $('#tp-lab');
  function pickStage(i, focus) {
    var st = steps[i].getAttribute('data-st');
    each(steps, function (b, j) { var on = j === i; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    each($$('img[data-st]', labPanel), function (img) { img.hidden = img.getAttribute('data-st') !== st; if (!img.hidden) img.loading = 'eager'; });
    each($$('.mm-scroll', labPanel), function (sc) { sc.scrollTop = 0; });
    labPanel.classList.add('is-tried');
    if (focus) steps[i].focus();
  }
  each(steps, function (b, i) {
    b.addEventListener('click', function () { pickStage(i, false); });
    b.addEventListener('keydown', function (e) { arrows(steps, i, e, pickStage); });
  });

  var fcPanel = $('#tp-fc'), fcVid = $('#tp-fc video'), fcPlay = $('#tp-fc .mm-vid-play');
  var chs = $$('#tp-fc .mm-fc-ch [role="tab"]');
  function pickCh(i, focus) {
    each(chs, function (b, j) { var on = j === i; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    fcPanel.classList.add('is-tried');
    if (fcVid) {
      var to = Number(chs[i].getAttribute('data-t'));
      var go = function () { fcVid.currentTime = to; if (!still) { var pp = fcVid.play(); if (pp && pp.catch) pp.catch(function () {}); } };
      // Seek only once the video knows its length; before that a seek is lost.
      if (fcVid.readyState >= 1) go();
      else { fcVid.preload = 'auto'; fcVid.addEventListener('loadedmetadata', go, { once: true }); fcVid.load(); }
    }
    if (focus) chs[i].focus();
  }
  each(chs, function (b, i) {
    b.addEventListener('click', function () { pickCh(i, false); });
    b.addEventListener('keydown', function (e) { arrows(chs, i, e, pickCh); });
  });
  if (fcVid) {
    // The chapter follows the video as it plays.
    fcVid.addEventListener('timeupdate', function () {
      var t = fcVid.currentTime, k = 0;
      each(chs, function (b, j) { if (t >= Number(b.getAttribute('data-t'))) k = j; });
      each(chs, function (b, j) { b.setAttribute('aria-selected', j === k ? 'true' : 'false'); b.tabIndex = j === k ? 0 : -1; });
    });
    if (fcPlay) fcPlay.addEventListener('click', function () { fcPlay.hidden = true; fcVid.play().catch(function () { fcPlay.hidden = false; }); });
    var fcOn = false;
    var fcSync = function () {
      var show = fcOn && !fcPanel.hidden;
      if (still) { if (fcPlay) fcPlay.hidden = false; return; }
      if (show) { fcVid.preload = 'auto'; var pp = fcVid.play(); if (pp && pp.catch) pp.catch(function () { if (fcPlay) fcPlay.hidden = false; }); } else fcVid.pause();
    };
    watch($('#tools'), function (on) { fcOn = on; fcSync(); }, 0.3);
    each(tt, function (b) { b.addEventListener('click', fcSync); });
  }

  /* ---- 06 Community: the chat plays in view and loops, about 30 seconds
     a pass: typing dots, then each message growing in at the bottom. ---- */
  var wa = $('.mm-wa');
  var chat = { visible: false, running: false };
  function playChat(loop) {
    var feed = $('.mm-wa-feed', wa);
    var items = Array.prototype.filter.call(feed.children, function (el) { return !el.classList.contains('mm-wa-typing'); });
    var typing = $('.mm-wa-typing', wa), sub = $('.mm-wa-sub', wa), group = sub.textContent;
    chat.running = true;
    wa.classList.add('is-arm');
    each(items, function (el) { el.classList.remove('is-on'); });
    var i = 0;
    function next() {
      if (i >= items.length) {
        window.__chatDone = true;
        if (!loop) { chat.running = false; return; }
        setTimeout(function () {
          wa.classList.add('is-fade');
          setTimeout(function () { wa.classList.remove('is-fade'); chat.running = false; if (chat.visible) playChat(true); }, 400);
        }, 3500);
        return;
      }
      var el = items[i++];
      var mine = el.getAttribute('data-who') === 'me' || el.classList.contains('mm-wa-day');
      var nameEl = el.querySelector(':scope > b');
      if (mine) { setTimeout(function () { el.classList.add('is-on'); setTimeout(next, 700); }, 400); return; }
      feed.insertBefore(typing, el);
      typing.hidden = false;
      sub.textContent = (nameEl ? nameEl.textContent : 'Someone') + ' is typing...';
      setTimeout(function () {
        typing.hidden = true; sub.textContent = group;
        el.classList.add('is-on');
        setTimeout(next, 1100 + Math.min(1200, el.textContent.length * 8));
      }, 1000);
    }
    next();
  }
  if (wa && !still) {
    wa.classList.add('is-arm');
    watch(wa, function (on) { chat.visible = on; if (on && !chat.running) playChat(true); }, 0.4);
  }

  /* ---- 07 Tiers: year strips, the strip scene, and the lit column. Hover,
     focus or tap a tier and its whole column lights; nothing is lit by
     default. Phones: the switch picks the column. ---- */
  var cmp = $('.mm-cmp');
  each($$('.mm-strip'), function (s) {
    var r = (s.getAttribute('data-r') || '').split(',').filter(Boolean).map(Number);
    var c = (s.getAttribute('data-c') || '').split(',').filter(Boolean).map(Number);
    var html = '';
    for (var m = 0; m < 12; m++) html += '<i class="' + (r.indexOf(m) > -1 ? 'r' : (c.indexOf(m) > -1 ? 'c' : '')) + '" style="--m:' + m + '"></i>';
    $('.mm-strip-row', s).innerHTML = html;
  });
  if (cmp) {
    if (!still) { cmp.classList.add('mm-arm'); onView(cmp, function () { cmp.classList.add('mm-in'); }, 0.3); }
    var pinned = '0', phoneTier = '1';
    var setOn = function (c) { cmp.setAttribute('data-on', c); };
    var tierMode = function () { setOn(phone.matches ? phoneTier : pinned); };
    var colOf = function (el) { var cell = el.closest('th, td'); return cell && cell.cellIndex > 0 ? String(cell.cellIndex) : null; };
    cmp.addEventListener('mouseover', function (e) { if (phone.matches) return; var c = colOf(e.target); if (c) setOn(c); });
    cmp.addEventListener('mouseleave', function () { if (!phone.matches) setOn(pinned); });
    cmp.addEventListener('focusin', function (e) { if (phone.matches) return; var c = colOf(e.target); if (c) setOn(c); });
    cmp.addEventListener('focusout', function () { setTimeout(function () { if (!phone.matches && !cmp.contains(document.activeElement)) setOn(pinned); }, 0); });
    each($$('.mm-ct thead th', cmp), function (th) {
      th.tabIndex = 0;
      var pin = function () { if (phone.matches) return; pinned = th.getAttribute('data-c'); setOn(pinned); };
      th.addEventListener('click', pin);
      th.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin(); } });
    });
    var tsw = $$('.mm-tsw [role="tab"]');
    var pickTier = function (i, focus) {
      phoneTier = String(i + 1);
      each(tsw, function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); b.tabIndex = j === i ? 0 : -1; });
      setOn(phoneTier);
      var strip = $('th[data-c="' + phoneTier + '"] .mm-strip', cmp);
      if (!still && cmp.classList.contains('mm-in')) { strip.classList.remove('is-quick'); void strip.offsetWidth; strip.classList.add('is-quick'); }
      if (focus) tsw[i].focus();
    };
    each(tsw, function (b, i) {
      b.addEventListener('click', function () { pickTier(i, false); });
      b.addEventListener('keydown', function (e) { arrows(tsw, i, e, pickTier); });
    });
    tierMode();
    if (phone.addEventListener) phone.addEventListener('change', tierMode);
  }

  /* ---- 08 Fit: the quick check, never gated, nothing stored. ---- */
  var qc = $('.mm-qc');
  if (qc) {
    var res = $('.mm-qc-res', qc);
    var ans = [null, null, null];
    res.innerHTML = '<p>Answer all three for a suggestion.</p>';
    each($$('.mm-yn', qc), function (g, i) {
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        ans[i] = b.getAttribute('data-v') === '1';
        each($$('button', g), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        if (ans.indexOf(null) > -1) return;
        var yes = ans.filter(Boolean).length;
        res.innerHTML = yes >= 2
          ? '<p><b>Membership is built for this.</b> <span class="mm-dt-only">Start with a call, or send us a message first.</span></p><span class="mm-qc-go"><a class="mm-lnk" href="/book" target="_blank" rel="noopener noreferrer">Book a call</a><a class="mm-lnk" href="https://wa.me/447843868245" target="_blank" rel="noopener noreferrer"><span class="mm-dt-only">Message us on </span>WhatsApp</a></span>'
          : '<p><b>Start with our free guides and tools first.</b> <span class="mm-dt-only">Questions? Send us a message.</span></p><span class="mm-qc-go"><a class="mm-lnk" href="/guides.html">Guides &amp; Tools</a><a class="mm-lnk" href="https://wa.me/447843868245" target="_blank" rel="noopener noreferrer"><span class="mm-dt-only">Message us on </span>WhatsApp</a></span>';
      });
    });
  }
  /* Terms, phones: the questions sit behind one button. */
  var faqTg = $('.mm-faq-tg'), faq = $('#mm-faq');
  if (faqTg && faq) faqTg.addEventListener('click', function () {
    var open = faqTg.getAttribute('aria-expanded') !== 'true';
    faqTg.setAttribute('aria-expanded', open ? 'true' : 'false');
    faq.classList.toggle('is-open', open);
  });
  /* Phones: the close shares the last screen with the footer. */
  var setFoot = function () {
    var h = 0;
    each($$('.tei-ftr, .tei-footer-min'), function (f) { h += f.offsetHeight; });
    doc.style.setProperty('--mm-foot', h + 'px');
  };
  setFoot();
  window.addEventListener('resize', setFoot);
  window.addEventListener('load', setFoot);

  // Phones: every question starts closed, so the section fits one screen.
  if (phone.matches) each($$('.mm-faq details'), function (d) { d.open = false; });
  var notfit = $('.mm-notfit');
  function foldMode() { if (notfit) notfit.open = !phone.matches; }
  foldMode();
  if (phone.addEventListener) phone.addEventListener('change', foldMode);
  if (notfit) $('summary', notfit).addEventListener('click', function (e) { if (!phone.matches) e.preventDefault(); });

  /* Fetch hidden screens once the page has settled, so a tab never waits. */
  window.addEventListener('load', function () {
    setTimeout(function () { each($$('#wp img[loading="lazy"], #tools img[loading="lazy"]'), function (img) { img.loading = 'eager'; }); }, 2000);
  });
})();
