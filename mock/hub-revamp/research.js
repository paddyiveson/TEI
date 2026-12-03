/* Research mock helpers: data, tabs, relevance score. Real build: same rule in suite.js. */
window.R = (function () {
  var HOLD = ['ONDS', 'ASTS'];           // demo member's holdings (Wealth OS, own data only)
  var GRP = { 'ondas-q3-2026-earnings-review': 'Earnings reviews', 'nebius-q3-2026-earnings-review': 'Earnings reviews', 'earnings-q3-2026': 'Earnings reviews', 'ondas-disconnect': 'Company deep dives', 'nebius-sizing-up': 'Company deep dives' };
  var READ = ['nebius-sizing-up'];       // demo: already opened
  var GROW = null, A = [], N = [];
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tk(a) { return a.ticker ? [a.ticker] : (a.tickers || []); }
  function base(t) { return t.replace(/\.L$/, ''); }
  function dt(s) { return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function ds(s) { return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
  function link(a) { return '/hub/members/' + a.slug + '.html'; }
  function score(a) {
    var t = tk(a), held = t.filter(function (x) { return HOLD.indexOf(x) >= 0; })[0];
    var gp = t.filter(function (x) { return N.some(function (n) { return base(n.ticker) === x && n.category === 'Growth Portfolio'; }); })[0];
    var age = (Date.parse('2026-12-03') - Date.parse(a.date)) / 864e5, fresh = Math.pow(0.5, age / 42);
    var s = (held ? 3 : 0) + (gp ? 2 : 0) + (READ.indexOf(a.slug) < 0 ? 1 : 0) + fresh * 2 + (a.priority || 0);
    return { s: s, why: held ? 'You hold ' + held : gp ? 'In the Growth Portfolio' : READ.indexOf(a.slug) < 0 ? 'Not read yet' : 'New' };
  }
  function tabs(cur) {
    var T = [['Overview', 'research.html'], ['Deep dives', 'research-dd.html'], ['Company notes', 'research-notes.html']];
    return '<nav class="tabs" aria-label="Research">' + T.map(function (x) { return '<a href="/mock/hub-revamp/' + x[1] + '"' + (x[0] === cur ? ' aria-current="page"' : '') + '>' + x[0] + '</a>'; }).join('') + '</nav>';
  }
  function lead(a, why) { return '<a class="card" href="' + link(a) + '"><div class="meta"><span class="tag">' + e(tk(a).join(' / ')) + '</span><span>' + dt(a.date) + '</span><span>' + a.readTime + ' min read</span></div><h3>' + e(a.short || a.title) + '</h3><p>' + e(a.teaser) + '</p>' + (why ? '<span class="why">' + e(why) + '</span>' : '<span class="go">Read the deep dive</span>') + '</a>'; }
  function row(a, why) { return '<a class="row" href="' + link(a) + '"><span class="mk">' + e(tk(a)[0] || '') + '</span><span class="rt"><b>' + e(a.short || a.title) + '</b><span>' + e(a.teaser) + '</span></span>' + (why ? '<span class="why">' + e(why) + '</span>' : '<span class="rm">' + ds(a.date) + ' &middot; ' + a.readTime + ' min</span>') + '</a>'; }
  function dds(n) { var t = base(n.ticker); return A.filter(function (a) { return tk(a).indexOf(t) >= 0 || a.suiteNote === n.slug; }); }
  function nrow(n) { var l = dds(n); return '<a class="row" href="/mock/hub-revamp/research-note.html?n=' + e(n.slug) + '"><span class="mk">' + e(n.mark || n.ticker.slice(0, 2)) + '</span><span class="rt"><b>' + e(n.name) + ' <span class="fig" style="display:inline;color:var(--muted);font-weight:400;font-size:13px">' + e(n.ticker) + '</span></b><span>' + e(n.line || n.summary) + '</span></span>' + (l.length ? '<span class="linked">' + l.length + ' deep dive' + (l.length > 1 ? 's' : '') + '</span>' : '') + '</a>'; }
  function load() { return Promise.all([fetch('/hub/members-articles.json').then(function (r) { return r.json(); }), fetch('/hub/suite/notes/manifest.json').then(function (r) { return r.json(); })]).then(function (r) { A = r[0]; N = r[1]; return { A: A, N: N }; }); }
  return { e: e, tk: tk, dt: dt, ds: ds, link: link, score: score, tabs: tabs, lead: lead, row: row, nrow: nrow, dds: dds, load: load, GRP: GRP, base: base, HOLD: HOLD };
})();
