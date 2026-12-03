/* Research mock v3 helpers. Real build: same rules in suite.js. */
window.R = (function () {
  var HOLD = [], READ = []; // filled from the signed-in client's holdings and reads in load()
  var GRP = { 'ondas-q3-2026-earnings-review': 'Earnings reviews', 'nebius-q3-2026-earnings-review': 'Earnings reviews', 'earnings-q3-2026': 'Earnings reviews', 'ondas-disconnect': 'Company deep dives', 'nebius-sizing-up': 'Company deep dives' };
  var BLURB = { 'Growth Portfolio': 'Long-term holdings at the forefront of technology, each carefully selected by the team.', 'Foundations': 'The base of the portfolio, adding income and geographic diversification.', 'Top Ideas': 'Developing ideas, not yet held, that the team is following closely.', 'Watchlist': 'Companies we are watching, before they become an idea.' };
  var GC = { 'Growth Portfolio': '#14376E', 'Foundations': '#1F3A4D', 'Top Ideas': '#2B2F5C', 'Watchlist': '#2A3446' };
  var A = [], N = [];
  window.D = {}; // per-article copy, built from members-articles.json (hook, lsum, sum, readIf, follows, ac)
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tk(a) { return a.ticker ? [a.ticker] : (a.tickers || []); }
  function base(t) { return t.replace(/\.L$/, ''); }
  function dt(s) { return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function link(a) { return '/hub/members/' + a.slug + '.html'; }
  function lum(h) { var n = parseInt(h.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return .2126 * r + .7152 * g + .0722 * b; }
  function bcol(n) { var a = n.colour, b = n.brand, c = lum(a) < lum(b) ? a : b; return lum(c) > 120 ? b : c; } // darker of the two, never a bright surface
  function cover(a, k) { var s = a.images && (k === 'sq' ? a.images.square : a.images.card), ph = '<span class="ph">' + e(tk(a)[0] || '') + '</span>'; return '<span class="cv">' + ph + (s ? '<img src="' + s + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>'; }
  function score(a) {
    var t = tk(a), held = t.filter(function (x) { return HOLD.indexOf(x) >= 0; })[0];
    var gp = t.filter(function (x) { return N.some(function (n) { return base(n.ticker) === x && n.category === 'Growth Portfolio'; }); })[0];
    var age = (Date.now() - Date.parse(a.date)) / 864e5;
    return { s: (held ? 3 : 0) + (gp ? 2 : 0) + (READ.indexOf(a.slug) < 0 ? 1 : 0) + Math.pow(.5, age / 42) * 2 + (a.priority || 0), why: held ? 'You hold ' + held : gp ? 'In the Growth Portfolio' : READ.indexOf(a.slug) < 0 ? 'Not read yet' : 'New' };
  }
  function tabs(cur) { var T = [['Overview', 'index.html'], ['Deep dives', 'deep-dives.html'], ['Company notes', 'notes.html']]; return '<nav class="tabs" aria-label="Research">' + T.map(function (x) { return '<a href="/mock/hub-revamp/' + x[1] + '"' + (x[0] === cur ? ' aria-current="page"' : '') + '>' + x[0] + '</a>'; }).join('') + '</nav>'; }
  function meta(a, why) { return '<div class="meta"><span class="tag">' + e(tk(a).join(' / ')) + '</span><span>' + dt(a.date) + '</span><span>' + a.readTime + ' min read</span>' + (why ? '<span class="why">' + e(why) + '</span>' : '') + '</div>'; }
  function card(a, o) { o = o || {}; return '<a class="ccard rv' + (o.sm ? ' sm' : '') + '" href="' + link(a) + '">' + cover(a, o.sm ? 'sq' : '') + '<span class="tx">' + meta(a, o.why) + '<h3>' + e(a.short || a.title) + '</h3>' + (o.sm && !o.t ? '' : '') + '<p>' + e(a.teaser) + '</p></span></a>'; }
  function dds(n) { var t = base(n.ticker); return A.filter(function (a) { return tk(a).indexOf(t) >= 0 || a.suiteNote === n.slug; }); }
  function bcard(n, o) { o = o || {}; var l = dds(n), f = n.figures || [];
    return '<a class="bc rv' + (o.lead ? ' lead' : '') + '" style="--bc:' + bcol(n) + '" data-tk="' + e(base(n.ticker)) + '" href="/hub/research/note.html?n=' + e(n.slug) + '"><span class="top"><span class="bm">' + e(n.ticker) + '</span>' + (l.length ? '<span class="dd">' + l.length + ' deep dive' + (l.length > 1 ? 's' : '') + '</span>' : '') + '</span><h3>' + e(n.name) + '</h3><span class="sc">' + e(n.summary) + '</span><p>' + e(n.line || '') + '</p>' +
      (o.lead && f.length ? '<span class="lf">' + f.map(function (x) { return '<div><b>' + e(x.value) + '</b><span>' + e(x.label) + '</span></div>'; }).join('') + '</span>' : '') + '<span class="ft"><span>Read the note</span><span aria-hidden="true">&rarr;</span></span></a>'; }
  function reveal() { var els = document.querySelectorAll('.rv'); if (!('IntersectionObserver' in window)) { els.forEach(function (x) { x.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .1 });
    els.forEach(function (x, i) { x.style.setProperty('--d', (i % 4) * .07 + 's'); io.observe(x); }); setTimeout(function () { els.forEach(function (x) { x.classList.add('in'); }); }, 1500); }
  function sb(schema) { return window.TeiAuth ? TeiAuth.waitForReady().then(function (c) { return c.schema(schema); }) : Promise.reject(); }
  var UK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function sign(v, d) { return (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(d); }
  // Holdings, reads and prices are all best effort: if any fails the page still renders without it.
  function extras(n) {
    var ok = function (p) { return p.catch(function () { return null; }); };
    return Promise.all([
      ok(sb('wealth_os').then(function (w) { return w.from('holdings').select('ticker'); })),
      ok(sb('hub').then(function (h) { return h.from('article_reads').select('slug'); })),
      ok(sb('hub').then(function (h) { return h.from('note_prices').select('ticker,price,change,change_pct,fetched_at'); }))
    ]).then(function (r) {
      HOLD.length = 0; ((r[0] && r[0].data) || []).forEach(function (x) { var t = base(String(x.ticker || '').toUpperCase()); if (t && HOLD.indexOf(t) < 0) HOLD.push(t); });
      READ.length = 0; ((r[1] && r[1].data) || []).forEach(function (x) { READ.push(x.slug); });
      ((r[2] && r[2].data) || []).forEach(function (x) {
        var at = new Date(x.fetched_at); if (Date.now() - at.getTime() > 36 * 36e5) return; // older than 36 hours: hide
        n.forEach(function (note) { if (note.overlay && base(note.ticker) === x.ticker) note.overlay.price = { v: Number(x.price).toFixed(2), ch: sign(Number(x.change), 2), pc: sign(Number(x.change_pct), 1) + '%', at: UK.format(at), up: Number(x.change) >= 0 }; });
      });
    });
  }
  // Record an opened article so Research can rank unread pieces first. Fire and forget.
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href^="/hub/members/"]'); if (!a) return;
    var m = /\/hub\/members\/([^\/?#]+)\.html/.exec(a.getAttribute('href')); if (!m) return;
    sb('hub').then(function (h) { return h.from('article_reads').upsert({ slug: m[1] }, { onConflict: 'user_id,slug', ignoreDuplicates: true }); }).catch(function () {});
  });
  function load() { return Promise.all([fetch('/hub/members-articles.json').then(function (r) { return r.json(); }), fetch('/hub/suite/notes/manifest.json').then(function (r) { return r.json(); })]).then(function (r) { A = r[0]; N = r[1]; A.forEach(function (a) { window.D[a.slug] = a; }); return extras(N).then(function () { return { A: A, N: N }; }); }); }
  return { HOLD: HOLD, READ: READ, e: e, tk: tk, dt: dt, link: link, score: score, tabs: tabs, card: card, bcard: bcard, cover: cover, dds: dds, load: load, GRP: GRP, base: base, BLURB: BLURB, GC: GC, bcol: bcol, reveal: reveal, meta: meta };
})();
