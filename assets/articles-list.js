/* Articles page (/articles.html). Everything is drawn from /articles.json.

   Hero      A question headline, four hand-picked question chips, search and a
             "Browse by topic" menu. Choosing a topic rearranges the page.
   Full page The featured article, Start here (startHere 1 to 3), then the rest
             as a mixed grid (about 16 visible), the remainder in "More articles".
   Topic     One category (or "Your saved articles", or ?series=<slug>): the
             featured and Start here parts step aside and the matches fill the
             grid, still with a lead card and cards of different depth.
   Members   A signed-in member can save articles (wealth_os.saved_articles,
             migration 037). Visitors never load the sign-in code.

   Layout rules (so any number of articles works without a redesign):
     - the grid takes at most blockCount(n) cards; the rest sit in "More articles";
     - 6 or more articles use the custom blocks (lead + side + three, then a tall
       card with an "Also worth a read" list, then three minis); fewer use the
       plain 12-column rows (wide / narrow);
     - category colour is a --tint set on each card from the category's place in
       CAT_ORDER; a category the script does not know gets the next free tint. */
(function () {
  'use strict';

  var T = window.TeiArticles, A = window.TeiArt;
  if (!T) return;

  var CAT_ORDER = ['Getting started', 'How investing works', 'Behaviour', 'Markets', 'Investment accounts'];
  var TINTS = ['196,172,245', '157,188,242', '232,214,168', '134,211,189', '239,170,189'];
  // Topic views: colour only separates neighbours, so the tints take turns.
  var ROTATE = ['157,188,242', '232,214,168', '134,211,189', '196,172,245', '239,170,189'];
  var SAVED = '__saved';
  var MOTION = 2; // how slowly cards travel (1 is quick, 2 is the signed-off pace)

  var ARROW = '<svg class="al-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 17L17 7M9 7h8v8"></path></svg>';
  var INFO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5"></path><path d="M12 7.6v.2"></path></svg>';
  var BOOKMARK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';

  function $(id) { return document.getElementById(id); }
  var esc = T.escapeHtml;
  var grid = $('al-grid'), shown = $('al-shown'), seriesLine = $('al-series');
  var feat = $('al-featured'), start = $('al-start'), startList = $('al-start-list');
  var statusEl = $('ph-status'), moreWrap = $('al-more-wrap');
  var seriesSlug = new URLSearchParams(location.search).get('series');
  var category = 'All';
  var all = [], rest = [], featured = null, starts = [];
  var cats = [];            // categories in order, from the data
  var saved = {}, member = null;
  var reduced = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var phone = window.matchMedia ? matchMedia('(max-width:860px)') : { matches: false };

  /* ---------- small helpers ---------- */
  function tintOf(category) {
    var i = cats.indexOf(category), known = CAT_ORDER.indexOf(category);
    if (known > -1) return TINTS[known];
    return TINTS[(CAT_ORDER.length + Math.max(i, 0)) % TINTS.length];
  }
  function tintAttr(a) { return ' style="--tint:' + tintOf(a.category) + '"'; }
  function mins(a) { return a.readTime + ' min'; }
  function meta(a) { return '<span class="al-st">' + esc(a.stage) + ' &middot; </span><span class="al-nw">' + esc(mins(a)) + '</span>'; }
  function title(a) {
    if (!a.shortTitle) return esc(a.title);
    return '<span class="al-tf">' + esc(a.title) + '</span><span class="al-ts" aria-hidden="true">' + esc(a.shortTitle) + '</span>';
  }
  function readIf(a) { return esc(String(a.readIf || '').replace(/^Read this if\s+/i, '')); }
  var uid = 0;
  function ri(a) { return a.readIf ? '<div class="al-ri"><span class="al-k is-champ">Read this if</span><p>' + readIf(a) + '</p></div>' : ''; }
  function info(a) {
    if (!a.readIf) return '';
    var id = 'al-pop-' + (++uid);
    return '<button type="button" class="al-info" aria-expanded="false" aria-controls="' + id + '" aria-label="Read this if">' + INFO + '</button>' +
      '<span class="al-pop" id="' + id + '" hidden><span class="al-k is-champ">Read this if</span> ' + readIf(a) + '</span>';
  }
  // The title is the card's link (stretched over the card); the i sits beside it.
  function head(a, tag) {
    return '<' + tag + ' class="al-h3"><a class="al-a" href="' + T.urlFor(a) + '">' + title(a) + '</a>' + info(a) + '</' + tag + '>';
  }
  // One picture per article: its own `art` shape in /assets/tei-art.js.
  function art(a, big) {
    if (!A) return '';
    if (a.art === 'bars') return A.stack();
    return A.ART[a.art] ? A.ART[a.art](big) : '';
  }
  function at(a) { return ' data-slug="' + esc(a.slug) + '"' + tintAttr(a); }
  function bySlug(slug) { return all.filter(function (a) { return a.slug === slug; })[0]; }

  /* ---------- widths ----------
     Plain rows (fewer than 6 articles). From 1100px: the lead at 8 beside one
     card at 4, then rows of three; a remainder of two closes on 6 + 6, a
     remainder of one on two rows of 6 + 6. 1 card: full; 2: 8 + 4; 3: the lead
     full, then 6 + 6. Below 1100px: the lead across, then two a row, an odd last
     card across. */
  function wide(n) {
    if (!n) return [];
    if (n === 1) return [12];
    if (n === 2) return [8, 4];
    if (n === 3) return [12, 6, 6];
    var r = n - 2, m = r % 3, out = [8, 4], k = m === 0 ? r : m === 2 ? r - 2 : r - 4, i;
    for (i = 0; i < k; i++) out.push(4);
    if (m === 2) out.push(6, 6);
    if (m === 1) out.push(6, 6, 6, 6);
    return out;
  }
  function narrow(n) {
    var out = [], i;
    for (i = 0; i < n; i++) out.push(i === 0 || (i === n - 1 && (n - 1) % 2 === 1) ? 2 : 1);
    return out;
  }

  /* ---------- cards ---------- */
  function card(a, i, w, n) {
    var d = ' data-w="' + w + '" data-n="' + n + '"';
    if (i === 0) {
      return '<div class="al-card is-lead dp2"' + at(a) + d + '><div class="al-lead-body">' +
        '<p class="al-k">' + meta(a) + '<span class="al-st"> &middot; ' + esc(a.category) + '</span></p>' +
        head(a, 'h3') + '<p class="al-teaser">' + esc(a.teaser) + '</p>' + ri(a) + '</div>' +
        '<div class="al-art" aria-hidden="true">' + art(a, true) + '</div></div>';
    }
    if (i === 1 && w === 4) {
      return '<div class="al-card is-side dp3"' + at(a) + d + '><div class="al-art" aria-hidden="true">' + art(a, false) + '</div><p class="al-k al-tag">' + esc(a.category) + '</p>' +
        head(a, 'h3') + ri(a) + '<p class="al-k al-meta">' + meta(a) + '</p></div>';
    }
    // The picture shows on phones only (every card has one there).
    var tn = (i === 2 || i === 3) ? ' is-tinted' : (i === 4 ? ' is-ghost' : '');
    return '<div class="al-card' + tn + '"' + at(a) + d + '><div class="al-art is-phone" aria-hidden="true">' + art(a, false) + '</div>' +
      '<p class="al-k is-champ al-tag">' + esc(a.category) + '</p>' +
      head(a, 'h3') + '<p class="al-teaser">' + esc(a.teaser) + '</p>' +
      '<p class="al-k al-meta">' + meta(a) + '</p></div>';
  }
  function std(a, dp, w) {
    return '<div class="al-card ' + dp + '"' + at(a) + ' data-w="' + w + '" data-n="1"><div class="al-art is-phone" aria-hidden="true">' + art(a, false) + '</div>' +
      '<p class="al-k al-tag">' + esc(a.category) + '</p>' + head(a, 'h3') + '<p class="al-teaser">' + esc(a.teaser) + '</p><p class="al-k al-meta">' + meta(a) + '</p></div>';
  }
  function tall(a) {
    return '<div class="al-card is-tall dp1"' + at(a) + ' data-w="5" data-n="2"><div class="al-art" aria-hidden="true">' + art(a, true) + '</div>' +
      '<p class="al-k al-tag">' + esc(a.category) + '</p>' + head(a, 'h3') + '<p class="al-teaser">' + esc(a.teaser) + '</p>' + ri(a) + '<p class="al-k al-meta">' + meta(a) + '</p></div>';
  }
  function panel(list) {
    return '<div class="al-card is-panel al-panel dp3" data-slug="panel" data-w="7" data-n="2" style="--tint:255,255,255"><h3>Also worth a read</h3>' + list.map(function (a) {
      return '<a class="pr"' + tintAttr(a) + ' href="' + T.urlFor(a) + '"><i></i><span><b>' + esc(a.shortTitle || a.title) + '</b><small>' + esc(a.teaser) + '</small></span><em>' + a.readTime + ' MIN</em></a>';
    }).join('') + '</div>';
  }
  function mini(a, dp) {
    return '<div class="al-card is-mini ' + dp + '"' + at(a) + ' data-w="4" data-n="1"><div class="al-art" aria-hidden="true">' + art(a, false) + '</div><div class="mb"><p class="al-k al-tag">' + esc(a.category) + '</p>' + head(a, 'h3') + '<p class="al-k al-meta">' + meta(a) + '</p></div></div>';
  }

  // The lead goes first: the article marked lead, else the first in the list.
  function withLead(list) {
    var lead = list.filter(function (a) { return a.lead; })[0];
    return lead ? [lead].concat(list.filter(function (a) { return a !== lead; })) : list;
  }
  // Full page: the lead first, then one from each category in turn so neighbours differ.
  function mixed(full) {
    var lead = full[0], by = {}, order = [], out = [lead];
    full.slice(1).forEach(function (a) { if (!by[a.category]) { by[a.category] = []; order.push(a.category); } by[a.category].push(a); });
    order.sort(function (x, y) { return by[y].length - by[x].length; });
    while (out.length < full.length) order.forEach(function (c) { if (by[c].length) out.push(by[c].shift()); });
    return out;
  }
  // 5 cards; with 9 or more, a tall card and the list panel (4 more); with 12 or more, three minis.
  function blockCount(n) { var c = 5, r = n - 5; if (r >= 4) { c += 4; r -= 4; if (r >= 3) c += 3; } return c; }
  function customGrid(l) {
    var h = card(l[0], 0, 8, 2) + card(l[1], 1, 4, 1) + std(l[2], 'dp1', 4) + std(l[3], 'dp2', 4) + std(l[4], 'dp3', 4);
    if (l.length >= 9) h += tall(l[5]) + panel(l.slice(6, 9));
    if (l.length >= 12) h += mini(l[9], 'dp2') + mini(l[10], 'dpg') + mini(l[11], 'dp1');
    return h;
  }

  /* ---------- drawing the grid ---------- */
  function cardsIn(root) { return Array.prototype.filter.call(root.children, function (e) { return e.classList.contains('al-card'); }); }

  function centreArt() {
    // Phone: each picture is centred by its drawn width, so short drawings do not sit to one side.
    Array.prototype.forEach.call(grid.querySelectorAll('.al-card:not(.is-panel) > .al-art svg.gt-svg'), function (sv) {
      try {
        if (!sv.dataset.vb) sv.dataset.vb = sv.getAttribute('viewBox');
        var o = sv.dataset.vb.split(' ').map(Number);
        if (!phone.matches) { sv.setAttribute('viewBox', sv.dataset.vb); return; }
        var b = sv.getBBox();
        if (!b.width || !b.height) return;
        sv.setAttribute('viewBox', (b.x + b.width / 2 - o[2] / 2) + ' ' + o[1] + ' ' + o[2] + ' ' + o[3]);
        sv.setAttribute('preserveAspectRatio', 'xMidYMax meet');
      } catch (e) { /* a picture that cannot be measured keeps its own box */ }
    });
  }

  function markOrphans() {
    // Phone: two cards a row. The last card of a run of cards with none beside it spans the row.
    var run = [];
    function flush() { if (run.length % 2 === 1) run[run.length - 1].classList.add('is-orphan'); run = []; }
    Array.prototype.forEach.call(grid.children, function (el) {
      el.classList.remove('is-orphan');
      if (/is-lead|is-tall|is-panel/.test(el.className)) flush(); else run.push(el);
    });
    flush();
  }

  function baseList() {
    if (seriesSlug) return all.filter(function (a) { return a.series && a.series.slug === seriesSlug; });
    if (category === 'All') return rest;
    if (category === SAVED) return all.filter(function (a) { return saved[a.slug]; });
    return all.filter(function (a) { return a.category === category; });
  }

  function draw() {
    var filtered = !!seriesSlug || category !== 'All';
    var full = withLead(baseList()), custom = full.length >= 6, list, more, w = [], n = [];
    if (custom) {
      if (!filtered) full = mixed(full);
      var cnt = blockCount(full.length); list = full.slice(0, cnt); more = full.slice(cnt);
    } else { list = full.slice(0, 5); more = full.slice(5); w = wide(list.length); n = narrow(list.length); }
    closeInfo();
    grid.innerHTML = custom ? customGrid(list) : list.map(function (a, i) { return card(a, i, w[i], n[i]); }).join('');
    grid.classList.toggle('is-filtered', filtered);
    document.body.classList.toggle('is-topic', filtered);
    if (filtered) {
      // One topic on show: colour no longer means category, it only separates neighbours.
      Array.prototype.forEach.call(grid.children, function (el, k) {
        if (!el.classList.contains('is-panel')) el.style.setProperty('--tint', ROTATE[(k + 1) % ROTATE.length]);
      });
      if (custom) { var ld = grid.querySelector('.is-lead'); if (ld) { ld.classList.remove('dp2'); ld.classList.add('dp1'); } }
      else {
        var dps = ['dp1', 'dp2', 'dp2', 'dp3', 'dpg'];
        Array.prototype.forEach.call(grid.children, function (el, k) {
          el.classList.remove('dp1', 'dp2', 'dp3', 'dpg', 'is-tinted', 'is-ghost'); el.classList.add(dps[k] || 'dp3');
        });
      }
    }
    markOrphans();
    centreArt();
    drawMore(more);
    feat.hidden = filtered || !featured;
    start.hidden = filtered || !startList.children.length;
    var count = filtered ? full.length : all.length;
    var words = count + (count === 1 ? ' article' : ' articles');
    shown.textContent = seriesSlug ? words + ' in this series' : category === 'All' ? words : words + ' in ' + (category === SAVED ? 'your saved articles' : category);
    decorate();
  }

  function drawMore(more) {
    if (!more.length) { moreWrap.innerHTML = ''; return; }
    var groups = {}, order = [];
    more.forEach(function (a) { if (!groups[a.category]) { groups[a.category] = []; order.push(a.category); } groups[a.category].push(a); });
    order.sort(function (x, y) { return cats.indexOf(x) - cats.indexOf(y); });
    moreWrap.innerHTML = '<details class="al-more"><summary>More articles <span>' + more.length + '</span></summary><div class="al-mg">' + order.map(function (c) {
      return '<div style="--tint:' + tintOf(c) + '"><h4>' + esc(c) + '</h4>' + groups[c].map(function (a) {
        return '<a class="al-row" data-slug="' + esc(a.slug) + '" href="' + T.urlFor(a) + '"><span>' + esc(a.shortTitle || a.title) + '</span><small>' + a.readTime + ' MIN</small></a>';
      }).join('') + '</div>';
    }).join('') + '</div></details>';
  }

  function drawFeatured() {
    feat.setAttribute('data-slug', featured.slug);
    feat.querySelector('[data-al="tag"]').innerHTML = 'Featured<span class="al-st"> &middot; ' + esc(featured.stage) + '</span><span class="al-ph"> &middot; ' + esc(mins(featured)) + '</span>';
    feat.querySelector('[data-al="title"]').innerHTML = '<a class="al-a" href="' + T.urlFor(featured) + '">' + title(featured) + '</a>' + info(featured);
    // A shorter teaser on phones where there is one; the full one stays for screen readers.
    feat.querySelector('[data-al="teaser"]').innerHTML = featured.shortTeaser ?
      '<span class="al-tf">' + esc(featured.teaser) + '</span><span class="al-ts" aria-hidden="true">' + esc(featured.shortTeaser) + '</span>' : esc(featured.teaser);
    feat.querySelector('[data-al="readif"]').innerHTML = readIf(featured);
    feat.querySelector('[data-al="meta"]').innerHTML = meta(featured);
    feat.querySelector('[data-al="art"]').innerHTML = art(featured, true);
  }

  function drawStart() {
    startList.innerHTML = starts.map(function (a) {
      return '<li><div class="al-start-card ' + ['dp1', 'dp2', 'dp3'][a.startHere - 1] + '"' + at(a) + '>' +
        '<span class="al-num" aria-hidden="true">' + a.startHere + '</span>' +
        '<div class="al-art" aria-hidden="true">' + art(a, false) + '</div>' +
        '<p class="al-k al-start-meta">' + meta(a) + '</p>' +
        head(a, 'h3') + ri(a) +
        '<p class="al-k al-start-time">' + meta(a) + '</p>' + ARROW + '</div></li>';
    }).join('');
  }

  /* ---------- the i: "Read this if" ----------
     A tap or click opens and closes it; hover opens it where there is hover; a
     click elsewhere or Escape closes it. One open at a time. */
  var openBtn = null;
  function setInfo(b, open) {
    var pop = $(b.getAttribute('aria-controls'));
    if (!pop) return;
    if (open && openBtn && openBtn !== b) setInfo(openBtn, false);
    pop.hidden = !open;
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    openBtn = open ? b : openBtn === b ? null : openBtn;
    if (!open) delete b.dataset.hov;
  }
  function closeInfo() { if (openBtn) setInfo(openBtn, false); openBtn = null; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.al-info');
    if (b) {
      e.preventDefault();
      if (b.dataset.hov) { delete b.dataset.hov; return; }
      setInfo(b, b.getAttribute('aria-expanded') !== 'true');
      return;
    }
    if (openBtn && !e.target.closest('.al-pop')) closeInfo();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openBtn) { var b = openBtn; closeInfo(); b.focus(); }
  });
  if (window.matchMedia && matchMedia('(hover: hover)').matches) {
    document.addEventListener('mouseover', function (e) {
      var b = e.target.closest && e.target.closest('.al-info');
      if (b && b.getAttribute('aria-expanded') !== 'true') { setInfo(b, true); b.dataset.hov = '1'; }
    });
    document.addEventListener('mouseout', function (e) {
      var b = e.target.closest && e.target.closest('.al-info');
      if (b && b.dataset.hov && !b.contains(e.relatedTarget)) setInfo(b, false);
    });
  }

  /* ---------- choosing a topic (with the motion) ----------
     Cards that stay glide to their new place; cards that leave shrink into the
     "More articles" bar; new cards grow out of it. Real cards are copied into
     fixed "ghosts" so the old and new layouts can be on screen together. */
  var busy = false, fromChip = false;

  function setCategory(c) {
    // Choosing any topic (or "All") leaves a ?series= view.
    if (seriesSlug) { seriesSlug = null; seriesLine.hidden = true; document.body.classList.remove('is-series'); }
    category = c;
    var label = c === SAVED ? 'Your saved articles' : c;
    statusEl.hidden = c === 'All';
    statusEl.innerHTML = c === 'All' ? '' : 'Showing <b>' + esc(label) + '</b><button type="button" id="ph-reset">Show everything</button>';
    var r = $('ph-reset'); if (r) r.onclick = function () { pick('All'); };
    draw();
    tune(fromChip && c !== 'All' && c !== SAVED);
  }

  function vrect(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }
  function keyOf(el) { return el.getAttribute('data-slug') || el.className; }
  function settle(cb, max) {
    var last = -1, n = 0, t0 = Date.now();
    (function f() {
      if (window.scrollY === last) { if (++n >= 3) return cb(); } else { n = 0; last = window.scrollY; }
      if (Date.now() - t0 > (max || 1400)) return cb();
      requestAnimationFrame(f);
    })();
  }
  function centreOf(box, vh) { return { x: box.left + box.width / 2, y: Math.min(Math.max(box.top + box.height / 2, 60), vh - 30) }; }
  function barBox() { var m = moreWrap.getBoundingClientRect(); return m.height ? m : grid.getBoundingClientRect(); }

  function pick(c, src, found) {
    fromChip = !!(src && src.closest && src.closest('#ph-chips'));
    var K = MOTION, secs = [feat, start];
    if (src) { src.classList.remove('is-tapped'); void src.offsetWidth; src.classList.add('is-tapped'); }
    if (busy) return;
    if (reduced.matches) {
      grid.classList.add('mo-fade');
      setTimeout(function () {
        setCategory(c); grid.classList.remove('mo-fade');
        window.scrollTo(0, Math.max(0, grid.getBoundingClientRect().top + window.scrollY - 84));
        if (found) flash(found);
      }, 160);
      return;
    }
    busy = true;
    var leaving = c !== 'All', stay = 260;
    // 1. Bring the cards into view first, so the whole change happens on screen.
    var want = Math.max(0, grid.getBoundingClientRect().top + window.scrollY - stay);
    var needScroll = Math.abs(window.scrollY - want) > 40;
    if (needScroll) window.scrollTo({ top: want, behavior: 'smooth' });
    settle(function () {
      var old = {}, ghosts = [], vh = window.innerHeight;
      var cards = cardsIn(grid);
      cards.forEach(function (e) { old[keyOf(e)] = vrect(e); });
      var oldBar = centreOf(barBox(), vh);
      if (leaving) secs.forEach(function (e) {
        if (e && !e.hidden) { e.style.transition = 'opacity ' + (300 * K) + 'ms ease, filter ' + (300 * K) + 'ms ease'; e.style.opacity = '0'; e.style.filter = 'blur(5px)'; }
      });
      document.body.style.minHeight = document.documentElement.scrollHeight + 'px';
      setTimeout(function () {
        cards.forEach(function (e) {
          var r = old[keyOf(e)], g = e.cloneNode(true);
          g.removeAttribute('id'); g.setAttribute('aria-hidden', 'true'); g.inert = true;
          g.style.cssText = 'position:fixed;margin:0;left:' + r.x + 'px;top:' + r.y + 'px;width:' + r.w + 'px;height:' + r.h + 'px;z-index:40;pointer-events:none;transform-origin:50% 50%;';
          g.__k = keyOf(e); document.body.appendChild(g); ghosts.push(g);
        });
        setCategory(c);
        secs.forEach(function (e) { if (e) { e.style.transition = ''; e.style.opacity = ''; e.style.filter = ''; } });
        var target = c === 'All' ? stay : 84;
        window.scrollTo(0, Math.max(0, grid.getBoundingClientRect().top + window.scrollY - target));
        var now = cardsIn(grid), keep = {};
        now.forEach(function (e) { keep[keyOf(e)] = 1; });
        var newBar = centreOf(barBox(), vh);
        // Cards that leave travel into the More articles bar; cards that stay glide.
        ghosts.forEach(function (g, i) {
          if (keep[g.__k]) { g.remove(); return; }
          var r = old[g.__k], cx = r.x + r.w / 2, cy = r.y + r.h / 2, d = i * 60 * K / 2;
          g.style.transition = 'transform ' + (1000 * K) + 'ms cubic-bezier(.55,.05,.4,1) ' + d + 'ms, opacity ' + (500 * K) + 'ms ease ' + (d + 500 * K) + 'ms, filter ' + (500 * K) + 'ms ease ' + (d + 500 * K) + 'ms';
          void g.offsetWidth;
          g.style.transform = 'translate(' + (newBar.x - cx) + 'px,' + (newBar.y - cy) + 'px) scale(.18)'; g.style.opacity = '0'; g.style.filter = 'blur(3px)';
          setTimeout(function () { g.remove(); }, 1000 * K + d + 200);
        });
        now.forEach(function (e, i) {
          var o = old[keyOf(e)], nw = vrect(e), d = i * 90 * K / 2, isNew = !o;
          if (isNew) o = { x: oldBar.x - nw.w * 0.09, y: oldBar.y - nw.h * 0.09, w: nw.w * 0.18, h: nw.h * 0.18 };
          e.style.transformOrigin = '0 0'; e.style.transition = 'none';
          e.style.transform = 'translate(' + (o.x - nw.x) + 'px,' + (o.y - nw.y) + 'px) scale(' + (o.w / nw.w) + ',' + (o.h / nw.h) + ')';
          if (isNew) e.style.opacity = '0';
          void e.offsetWidth;
          e.style.transition = 'transform ' + (1000 * K) + 'ms cubic-bezier(.22,.8,.2,1) ' + d + 'ms, box-shadow ' + (900 * K) + 'ms ease ' + d + 'ms' + (isNew ? ', opacity ' + (400 * K) + 'ms ease ' + d + 'ms' : '');
          e.style.transform = 'none'; if (isNew) e.style.opacity = '1'; e.classList.add('mo-lift');
          setTimeout(function () { e.style.transition = ''; e.style.transform = ''; e.style.transformOrigin = ''; e.style.opacity = ''; e.classList.remove('mo-lift'); }, 1000 * K + d + 100);
        });
        if (c === 'All') secs.forEach(function (e) {
          if (e && !e.hidden) {
            e.style.opacity = '0'; void e.offsetWidth; e.style.transition = 'opacity ' + (700 * K) + 'ms ease ' + (300 * K) + 'ms'; e.style.opacity = '1';
            setTimeout(function () { e.style.transition = ''; e.style.opacity = ''; }, 1100 * K);
          }
        });
        setTimeout(function () { document.body.style.minHeight = ''; busy = false; if (found) flash(found); }, 1300 * K);
      }, leaving ? 320 * K : 80);
    }, needScroll ? 1400 : 0);
  }

  // A search result the page has just brought into view gets a brief ring.
  function flash(slug) {
    var el = grid.querySelector('[data-slug="' + slug + '"]') || document.querySelector('.al-row[data-slug="' + slug + '"]');
    if (!el) return;
    var more = el.closest && el.closest('details'); if (more) more.open = true;
    el.classList.remove('is-found'); void el.offsetWidth; el.classList.add('is-found');
    var r = el.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight) window.scrollTo({ top: Math.max(0, r.top + window.scrollY - 140), behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  /* ---------- hero: chips and the topic menu ---------- */
  var menu = $('ph-menu'), menuBtn = $('ph-dd-b');
  $('ph-chips').addEventListener('click', function (e) {
    var x = e.target.closest('button'); if (!x) return;
    pick(x.getAttribute('data-c'), x);
  });
  function drawMenu() {
    menu.innerHTML = '<button type="button" class="all" data-c="All">All articles<span>' + all.length + '</span></button>' + cats.map(function (c) {
      var n = all.filter(function (a) { return a.category === c; }).length;
      return '<button type="button" data-c="' + esc(c) + '" style="--tint:' + tintOf(c) + '">' + esc(c) + '<span>' + n + '</span></button>';
    }).join('');
  }
  function closeMenu() { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function () { var o = menu.hidden; menu.hidden = !o; menuBtn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  menu.addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; closeMenu(); pick(x.getAttribute('data-c')); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.ph-dd')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); menuBtn.focus(); } });

  /* ---------- search ----------
     Words from the title, the article's own `keywords` (articles.json), and the
     teaser. Common spellings and names for the same thing are joined in SYN;
     small typos still match. */
  var STOP = ['what', 'is', 'a', 'an', 'the', 'how', 'do', 'i', 'to', 'my', 'and', 'of', 'in', 'on', 'for', 'should', 'can', 'are', 'why', 'does'];
  var SYN = [['isa', 'individual savings account', 'savings account', 'stocks and shares isa'], ['lisa', 'lifetime isa', 'lifetime individual savings account'],
    ['pension', 'sipp', 'retirement', 'workplace pension', 'pot for retirement'], ['crash', 'correction', 'drop', 'fall', 'sell off', 'selloff', 'downturn', 'panic'],
    ['fomo', 'chasing', 'buying high', 'buy the top'], ['100', 'hundred', '100 pounds', '\u00a3100'], ['10k', '10000', '10,000', 'ten thousand'],
    ['100k', '100000', '100,000', 'hundred thousand'], ['yield', 'yields', 'gilts', 'bond', 'bonds'], ['risk', 'volatility', 'risky'],
    ['dividend', 'dividends', 'income', 'payout'], ['compound', 'compounding', 'compound interest'], ['etf', 'index fund', 'tracker', 'fund'],
    ['shares', 'stocks', 'equities', 'stock market']];
  var srIn = $('sr-in'), srPanel = $('sr-panel');
  function norm(t) { return String(t || '').toLowerCase().replace(/[\u00a3,]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  // Edit distance counting a swap of two neighbouring letters as one change.
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2 = [], prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        var v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v;
      }
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }
  function tokMatch(q, w) {
    if (w === q) return 3;
    if (w.indexOf(q) === 0 && q.length >= 2) return 2.4;
    if (q.length >= 4) { var m = q.length >= 7 ? 2 : 1; if (lev(q, w, m) <= m) return 1.6 + (q.slice(0, 2) === w.slice(0, 2) ? 0.4 : 0); }
    return 0;
  }
  function expand(q) {
    var out = [q];
    SYN.forEach(function (g) {
      var hit = g.some(function (t) { var nt = norm(t); return nt && (q === nt || (' ' + q + ' ').indexOf(' ' + nt + ' ') > -1); });
      if (hit) g.forEach(function (x) { var nx = norm(x); if (out.indexOf(nx) < 0) out.push(nx); });
    });
    return out;
  }
  function score(a, qs) {
    var t = norm(a.title + ' ' + (a.shortTitle || '')), kw = norm(a.keywords), body = norm((a.teaser || '') + ' ' + (a.readIf || '')), best = 0, via = '';
    qs.forEach(function (q, qi) {
      var toks = q.split(' ').filter(function (x) { return x && STOP.indexOf(x) < 0; }), tot = 0, ok = toks.length > 0;
      toks.forEach(function (tk) {
        var h = 0;
        [[t, 5], [kw, 4], [body, 1.6]].forEach(function (f) { f[0].split(' ').forEach(function (w) { var m = tokMatch(tk, w); if (m * f[1] > h) h = m * f[1]; }); });
        if (!h) ok = false; tot += h;
      });
      if (ok && tot > best) { best = tot; via = qi > 0 ? q : ''; }
      if (!ok && q.indexOf(' ') > 0 && (' ' + kw + ' ').indexOf(' ' + q + ' ') > -1 && best < 6) { best = 6; via = qi > 0 ? q : ''; }
    });
    return { s: best, via: via };
  }
  function runSearch(q) {
    var n = norm(q); if (!n) return [];
    var qs = expand(n);
    return all.map(function (a) { var r = score(a, qs); return { a: a, s: r.s + (saved[a.slug] ? 1.5 : 0), via: r.via }; })
      .filter(function (x) { return x.s > 0; }).sort(function (x, y) { return y.s - x.s; }).slice(0, 6);
  }
  function renderSearch() {
    if (!norm(srIn.value)) { srPanel.hidden = true; srIn.setAttribute('aria-expanded', 'false'); return; }
    var r = runSearch(srIn.value);
    if (!r.length) srPanel.innerHTML = '<div class="sr-none" role="status">Nothing matches that yet. Try a topic like ISA, pension, risk or crash.</div>';
    else srPanel.innerHTML = r.map(function (x) {
      var note = x.via ? 'Also known as ' + esc(x.via) : esc(x.a.category);
      return '<button type="button" class="sr-row" data-s="' + esc(x.a.slug) + '"><span><b>' + esc(x.a.title) + '</b><small>' + note + ' &middot; ' + x.a.readTime + ' min</small></span>' +
        (saved[x.a.slug] ? '<span class="sr-tag">Saved</span>' : '') + '</button>';
    }).join('');
    srPanel.hidden = false; srIn.setAttribute('aria-expanded', 'true');
  }
  srIn.addEventListener('input', renderSearch);
  srIn.addEventListener('focus', renderSearch);
  srIn.addEventListener('keydown', function (e) {
    var rows = srPanel.querySelectorAll('.sr-row');
    if (e.key === 'ArrowDown' && rows.length) { e.preventDefault(); rows[0].focus(); }
    if (e.key === 'Escape') { srPanel.hidden = true; srIn.setAttribute('aria-expanded', 'false'); }
    if (e.key === 'Enter' && rows.length) { e.preventDefault(); rows[0].click(); }
  });
  srPanel.addEventListener('keydown', function (e) {
    var rows = Array.prototype.slice.call(srPanel.querySelectorAll('.sr-row')), i = rows.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i < rows.length - 1) { e.preventDefault(); rows[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? rows[i - 1] : srIn).focus(); }
    if (e.key === 'Escape') { srPanel.hidden = true; srIn.focus(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.ph-search')) srPanel.hidden = true; });
  srPanel.addEventListener('click', function (e) {
    var b = e.target.closest('.sr-row'); if (!b) return;
    var a = bySlug(b.getAttribute('data-s')); if (!a) return;
    srPanel.hidden = true; srIn.value = '';
    // Show the article's own topic, then bring the article into view.
    pick(a.category, null, a.slug);
  });

  /* ---------- tune step (after a question chip) ----------
     Two taps; nothing is stored. The best match gets a "Best place to start" badge. */
  var tn = $('tn'), stageAns = '', goalAns = '';
  var GOAL_WORDS = { plan: ['plan', 'save', 'start', 'first', '100', 'milestone', 'pension', 'isa'], calm: ['panic', 'risk', 'crash', 'correction', 'noise', 'patience', 'principles'], grow: ['compound', 'growth', 'dividend', 'diversif', 'wealth'] };
  function clearBadge() { Array.prototype.forEach.call(document.querySelectorAll('.best'), function (b) { b.remove(); }); }
  function bestMatch() {
    clearBadge();
    if (!stageAns) return;
    var words = GOAL_WORDS[goalAns] || [], pickCard = null, top = -1;
    Array.prototype.forEach.call(grid.querySelectorAll('.al-card[data-slug]'), function (c) {
      var a = bySlug(c.getAttribute('data-slug')); if (!a) return;
      var sc = a.stage === stageAns ? 5 : 0, hay = norm(a.title + ' ' + (a.keywords || ''));
      words.forEach(function (w) { if (hay.indexOf(w) > -1) sc += 2; });
      if (sc > top) { top = sc; pickCard = c; }
    });
    if (pickCard) { var b = document.createElement('span'); b.className = 'best'; b.textContent = 'Best place to start'; pickCard.appendChild(b); pickCard.style.position = 'relative'; }
  }
  function tune(show) {
    tn.hidden = !show; stageAns = ''; goalAns = ''; clearBadge();
    Array.prototype.forEach.call(tn.querySelectorAll('button'), function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
  }
  tn.addEventListener('click', function (e) {
    var b = e.target.closest('.tn-q button');
    if (b) {
      var row = b.parentNode;
      Array.prototype.forEach.call(row.querySelectorAll('button'), function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
      if (row.id === 'tn-q1') stageAns = b.getAttribute('data-v'); else goalAns = b.getAttribute('data-v');
      bestMatch();
    }
    if (e.target.id === 'tn-x') tune(false);
  });

  /* ---------- saved articles (signed-in members) ----------
     Table wealth_os.saved_articles (supabase/migrations/037_saved_articles.sql):
     one row per login and article slug, own rows only. A visitor with no
     sign-in cookie never loads any of the sign-in code. */
  var svBox = $('sv'), svRow = $('sv-row'), svAll = $('sv-all');
  function savedTable() { return member.sb.schema('wealth_os').from('saved_articles'); }
  function savedList() { return all.filter(function (a) { return saved[a.slug]; }); }
  function renderSaved() {
    if (!member) return;
    var list = savedList();
    svRow.innerHTML = list.length ? list.map(function (a) {
      return '<a class="sv-c" href="' + T.urlFor(a) + '"><b>' + esc(a.title) + '</b><small>' + esc(a.category) + ' &middot; ' + a.readTime + ' min</small></a>';
    }).join('') : '<p class="sv-empty">Use the bookmark on any card to keep it here.</p>';
    svAll.hidden = !list.length;
  }
  function decorate() {
    if (!member) return;
    Array.prototype.forEach.call(document.querySelectorAll('.al-card[data-slug]:not(.is-panel), .al-start-card[data-slug], #al-featured[data-slug]'), function (c) {
      var s = c.getAttribute('data-slug'), a = bySlug(s), b = c.querySelector(':scope > .bm');
      if (!a) return;
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'bm'; b.innerHTML = BOOKMARK; c.appendChild(b);
      }
      var on = !!saved[s];
      b.classList.toggle('is-saved', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save: ') + a.title);
    });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.bm'); if (!b || !member) return;
    e.preventDefault(); e.stopPropagation();
    var slug = b.parentNode.getAttribute('data-slug'); if (!slug) return;
    var on = !saved[slug];
    if (on) saved[slug] = true; else delete saved[slug];
    renderSaved(); decorate();
    var req = on ? savedTable().insert({ user_id: member.user.id, article_slug: slug }) : savedTable().delete().eq('article_slug', slug);
    req.then(function (r) {
      if (r && r.error && r.error.code !== '23505') {
        // The change did not reach the database: put the bookmark back as it was.
        if (on) delete saved[slug]; else saved[slug] = true;
        renderSaved(); decorate();
      }
    });
  }, true);
  svAll.addEventListener('click', function () { pick(SAVED); });
  function initMember() {
    // No sign-in cookie, no sign-in code: visitors see no member features and load nothing extra.
    if (!/(?:^|;\s*)sb-[^=;]*auth-token/.test(document.cookie) || !window.TeiMembers) return;
    window.TeiMembers.ready().then(function (who) {
      if (!who) return;
      member = who;
      document.body.classList.add('is-member');
      return savedTable().select('article_slug').order('saved_at', { ascending: false }).then(function (r) {
        saved = {};
        if (r && !r.error) (r.data || []).forEach(function (x) { saved[x.article_slug] = true; });
        renderSaved(); decorate();
        if (category === SAVED) draw();
      });
    }).catch(function () { /* stay anonymous */ });
  }

  /* ---------- start ---------- */
  var resizeT = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(centreArt, 120); });

  T.load().then(function (articles) {
    all = articles;
    cats = CAT_ORDER.filter(function (c) { return all.some(function (a) { return a.category === c; }); });
    all.forEach(function (a) { if (cats.indexOf(a.category) < 0) cats.push(a.category); });
    featured = all.filter(function (a) { return a.featured; })[0] || null;
    starts = all.filter(function (a) { return a.startHere && a !== featured; })
      .sort(function (x, y) { return x.startHere - y.startHere; }).slice(0, 3);
    rest = all.filter(function (a) { return a !== featured && starts.indexOf(a) < 0; });
    if (seriesSlug) {
      var inSeries = all.filter(function (a) { return a.series && a.series.slug === seriesSlug; });
      var name = inSeries.length ? inSeries[0].series.name : seriesSlug;
      seriesLine.innerHTML = 'Showing the ' + esc(name) + ' series. <a href="/articles.html">See all articles</a>';
      seriesLine.hidden = false;
      document.body.classList.add('is-series');
    }
    drawMenu();
    if (featured) drawFeatured();
    drawStart();
    draw();
    initMember();
  }).catch(function () {
    shown.classList.remove('g-sr');
    shown.textContent = 'The articles could not be loaded. Please try again.';
  });
})();
