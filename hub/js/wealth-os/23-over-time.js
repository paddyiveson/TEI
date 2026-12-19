window.TEI = window.TEI || {};

/* ================================================================
   WEALTH OVER TIME (Dec 2026)
   Where a client's wealth has been over a chosen period: the start and
   end figures, how much was paid in and how much the market moved, the
   highlights, the period in words, the two savings rates and the detail
   by account, with the meeting notes and check-ins in the period.
   Reads the saved points (wealth_snapshots, migration 034). Before that
   is applied it falls back to the monthly figures the OS already holds.
   Market movement is what is left once paid in is taken from the change,
   so the two always add up to it. A month with no figures is a gap, and
   anything paid in during it sits in market movement.
   Description of what happened, never a target. Styles: wos-overtime.css.
   ================================================================ */
(function(){
  'use strict';
  const {esc} = TEI.v2;
  const D = TEI.data;
  const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const gbp = n=> (n < 0 ? '-' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
  const signed = n=> Math.round(n) === 0 ? '£0' : (n > 0 ? '+' : '-') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
  const cls = n=> Math.round(n) > 0 ? 'up' : Math.round(n) < 0 ? 'dn' : '';
  const iso = d=> d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const parse = s=>{ const p = String(s).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const dayLong = s=> parse(s).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'});
  const dayFull = s=> parse(s).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const monthName = k=> MON[Number(k.split('-')[1]) - 1];
  const monthEnd = k=>{ const p = k.split('-').map(Number); return iso(new Date(p[0], p[1], 0)); };
  const plural = (n, a, b)=> n === 1 ? a : (b || a + 's');
  const PERIODS = [['1m', 'Last month'], ['3m', '3 months'], ['6m', '6 months'], ['plan', 'Since the plan started'], ['custom', 'Custom dates']];
  const INV = ['isa', 'gia', 'lisa', 'pension', 'crypto'], CASH = ['cash', 'cash_isa', 'cash_lisa'];
  const ST = {period: '6m', from: '', to: ''};

  /* ---------- saved points ---------- */
  function pointsOf(c){
    const tot = [], acct = {}, hold = {}, liab = [], liabById = {};
    const snaps = c.snapshots || [];
    if(snaps.length){
      const liabDay = {};
      snaps.forEach(s=>{
        const p = {d: String(s.date).slice(0, 10), v: s.value, u: s.units, a: s.avgCost};
        if(s.scope === 'total') tot.push(p);
        else if(s.scope === 'account' && s.accountId) (acct[s.accountId] = acct[s.accountId] || []).push(p);
        else if(s.scope === 'holding' && s.holdingId) (hold[s.holdingId] = hold[s.holdingId] || []).push(p);
        else if(s.scope === 'liability' && s.liabilityId){ (liabById[s.liabilityId] = liabById[s.liabilityId] || []).push(p); liabDay[p.d] = (liabDay[p.d] || 0) + p.v; }
      });
      Object.keys(liabDay).sort().forEach(d=> liab.push({d, v: liabDay[d]}));
    } else {
      // Before migration 034: the monthly figures the OS already holds.
      const today = iso(new Date());
      const ser = TEI.wealthCalc.totalNetWorthSeries(c);
      Object.keys(ser).sort().forEach(k=> tot.push({d: monthEnd(k) > today ? today : monthEnd(k), v: ser[k]}));
      Object.keys(c.months || {}).sort().forEach(k=>{ Object.keys(c.months[k] || {}).forEach(id=>{ (acct[id] = acct[id] || []).push({d: monthEnd(k) > today ? today : monthEnd(k), v: Number(c.months[k][id]) || 0}); }); });
    }
    [tot, liab].concat(Object.values(acct), Object.values(hold)).forEach(l=> l.sort((a, b)=> a.d < b.d ? -1 : 1));
    return {tot, acct, hold, liab};
  }
  const atOrBefore = (list, d)=>{ let r = null; for(let i = 0; i < list.length; i++){ if(list[i].d <= d) r = list[i]; else break; } return r; };

  /* ---------- the period ---------- */
  function range(c, P){
    const end0 = iso(new Date());
    const first = P.tot.length ? P.tot[0].d : end0;
    let from, to = end0;
    const now = new Date();
    if(ST.period === 'custom' && ST.from){ from = ST.from; if(ST.to) to = ST.to; }
    else if(ST.period === 'plan') from = first;
    else { const n = ST.period === '1m' ? 1 : ST.period === '3m' ? 3 : 6; from = iso(new Date(now.getFullYear(), now.getMonth() - n, now.getDate())); }
    if(from > to) from = to;
    return {from, to};
  }

  function compute(c, P, R){
    const e = atOrBefore(P.tot, R.to);
    const s = atOrBefore(P.tot, R.from) || P.tot[0];
    if(!e || !s || e.d <= s.d) return null;
    const sm = s.d.slice(0, 7), em = e.d.slice(0, 7);
    const withPoint = new Set(P.tot.map(p=> p.d.slice(0, 7)));
    const months = Object.keys(c.contribLog || {}).filter(k=> k > sm && k <= em && withPoint.has(k)).sort();
    const accts = c.accounts || [];
    const dep = (k, id)=>{ const p = TEI.calc.depositParts(((c.contribLog || {})[k] || {})[id]); return p.paidIn + p.sacrifice + p.relief; };
    const rows = accts.map(a=>{
      const list = P.acct[a.id] || [], sp = atOrBefore(list, s.d) || list[0], ep = atOrBefore(list, e.d);
      if(!ep) return null;
      const st = sp && sp.d <= ep.d ? sp.v : 0, paid = months.reduce((t, k)=> t + dep(k, a.id), 0), chg = ep.v - st;
      const label = D.acctLabel ? D.acctLabel(a) : (a.name || a.type);
      return {id: a.id, type: a.type, name: label, start: st, end: ep.v, paid, market: chg - paid, chg};
    }).filter(Boolean);
    const paid = rows.reduce((t, r)=> t + r.paid, 0), chg = e.v - s.v;
    const paidInv = rows.filter(r=> INV.indexOf(r.type) >= 0).reduce((t, r)=> t + r.paid, 0), paidCash = rows.filter(r=> CASH.indexOf(r.type) >= 0).reduce((t, r)=> t + r.paid, 0);
    // Gap months: no saved figure in the month, inside the period.
    const gaps = [];
    for(let y = Number(sm.split('-')[0]), m = Number(sm.split('-')[1]) + 1; ; m++){
      if(m > 12){ m = 1; y++; }
      const k = y + '-' + String(m).padStart(2, '0'); if(k >= em) break;
      if(!withPoint.has(k)) gaps.push(k);
    }
    const monthPaid = months.map(k=> ({k, v: accts.reduce((t, a)=> t + dep(k, a.id), 0)}));
    return {s, e, sm, em, months, rows, paid, chg, market: chg - paid, paidInv, paidCash, gaps, monthPaid, dep};
  }

  /* Shares bought and sold, from holding points that carry units. */
  function trades(c, P, X){
    const out = [];
    Object.keys(P.hold).forEach(id=>{
      const l = P.hold[id].filter(p=> p.u != null); if(l.length < 2) return;
      const h = (c.holdings || []).find(x=> x.id === id); if(!h) return;
      const sp = atOrBefore(l, X.s.d) || l[0], ep = atOrBefore(l, X.e.d); if(!ep || ep.d <= sp.d) return;
      const du = ep.u - sp.u; const px = ep.a || (ep.u > 0 ? ep.v / ep.u : 0);
      const gain = ep.a && ep.u > 0 ? (ep.v / (ep.u * ep.a) - 1) * 100 : null;
      out.push({id, name: h.name || 'Holding', du, amt: Math.abs(du) * px, px, d: ep.d, now: ep.v, paidFor: ep.u * (ep.a || 0), gain});
    });
    return out;
  }

  /* ---------- sections ---------- */
  function highlights(c, X, T){
    const li = [];
    const item = (lab, nm, big, d, cl)=> '<li><p class="ot-lab">' + lab + '</p><p class="ot-nm">' + esc(nm) + '</p><p class="ot-big num ' + (cl || '') + '">' + big + '</p><p class="ot-d">' + d + '</p></li>';
    const buys = T.filter(t=> t.du > 0).sort((a, b)=> b.amt - a.amt), sells = T.filter(t=> t.du < 0).sort((a, b)=> b.amt - a.amt);
    const gains = T.filter(t=> t.gain != null).sort((a, b)=> b.gain - a.gain);
    if(buys[0]) li.push(item('Most bought', buys[0].name, gbp(buys[0].amt), Number(buys[0].du.toFixed(4)) + ' ' + plural(buys[0].du, 'share') + ' at ' + '£' + buys[0].px.toFixed(2) + ' each, in this period.'));
    if(gains[0] && gains[0].gain > 0) li.push(item('Biggest gain', gains[0].name, '+' + gains[0].gain.toFixed(1) + '%', 'Now worth ' + gbp(gains[0].now) + ', which is <b class="num up">' + signed(gains[0].now - gains[0].paidFor) + '</b> on what you paid.'));
    if(sells[0]) li.push(item('Most sold', sells[0].name, gbp(sells[0].amt), Number(Math.abs(sells[0].du).toFixed(4)) + ' ' + plural(Math.abs(sells[0].du), 'share') + ' at £' + sells[0].px.toFixed(2) + ' each, in this period.'));
    const mover = X.rows.slice().sort((a, b)=> Math.abs(b.chg) - Math.abs(a.chg))[0];
    if(mover && Math.round(mover.chg) !== 0) li.push(item('Biggest mover', mover.name, signed(mover.chg), gbp(mover.paid) + ' paid in and <b class="num ' + cls(mover.market) + '">' + signed(mover.market) + '</b> from the market.', cls(mover.chg)));
    const busy = X.monthPaid.slice().sort((a, b)=> b.v - a.v)[0];
    if(busy && busy.v > 0) li.push(item('Most paid in', monthName(busy.k), gbp(busy.v), 'The month you paid in the most.'));
    const reg = X.rows.map(r=> ({r, n: X.months.filter(k=> X.dep(k, r.id) > 0).length})).filter(x=> x.n > 0).sort((a, b)=> b.n - a.n)[0];
    if(reg) li.push(item('Most regular', reg.r.name, reg.n + ' of ' + X.months.length + ' ' + plural(X.months.length, 'month'), 'You paid in during ' + (reg.n === X.months.length ? 'every month' : reg.n + ' of the months') + ' that have figures.'));
    if(!li.length) return '';
    const more = li.length > 3 ? li.length - 3 : 0;
    li.forEach((x, i)=>{ if(i > 2) li[i] = x.replace('<li>', '<li class="ot-x">'); });
    return '<div class="ot-story ot-hl" aria-label="Highlights"><h2>Your highlights</h2><ul class="ot-wr">' + li.join('') + '</ul>' + (more ? '<button type="button" class="ot-hlb" data-ot-hl aria-expanded="false">Show ' + more + ' more</button>' : '') + '<p class="ot-note">Past results only. These are not recommendations. Holdings priced by hand show money added, not shares or average cost.</p></div>';
  }
  function words(c, P, X, T){
    const l = [];
    const b = n=> '<b class="num">' + gbp(n) + '</b>';
    if(X.paid > 0) l.push('You paid in ' + b(X.paid) + (X.paidCash > 0 && X.paidInv > 0 ? '. ' + b(X.paidInv) + ' went into investments and ' + b(X.paidCash) + ' into cash.' : '.'));
    const bought = T.filter(t=> t.du > 0), sold = T.filter(t=> t.du < 0);
    if(bought.length || sold.length) l.push((bought.length ? 'You bought shares in <b>' + bought.length + ' ' + plural(bought.length, 'holding') + '</b>, ' + b(bought.reduce((t, x)=> t + x.amt, 0)) + ' in total' : 'You did not buy any shares') + (sold.length ? ', and sold <b>' + sold.length + '</b>, ' + b(sold.reduce((t, x)=> t + x.amt, 0)) + '.' : '.'));
    const ls = P.liab.length ? atOrBefore(P.liab, X.s.d) || P.liab[0] : null, le = P.liab.length ? atOrBefore(P.liab, X.e.d) : null;
    if(ls && le && le.d > ls.d && Math.round(ls.v - le.v) !== 0) l.push(ls.v > le.v ? 'Your debts came down by <b class="num up">' + gbp(ls.v - le.v) + '</b>, from ' + gbp(ls.v) + ' to ' + gbp(le.v) + '.' : 'Your debts went up by <b class="num dn">' + gbp(le.v - ls.v) + '</b>, from ' + gbp(ls.v) + ' to ' + gbp(le.v) + '.');
    const cks = (c.checkins || []).filter(k=> k.finishedAt && String(k.finishedAt).slice(0, 10) > X.s.d && String(k.finishedAt).slice(0, 10) <= X.e.d);
    if(cks.length){ const w = cks.filter(k=> k.mode === 'adviser').length, me = cks.length - w; l.push('You checked in <b>' + cks.length + ' ' + plural(cks.length, 'time') + '</b>' + (w && me ? ', ' + w + ' with your coach and ' + me + ' on your own.' : w ? ', with your coach.' : ', on your own.')); }
    if(!l.length) return '';
    return '<div class="ot-story" aria-label="The period in words"><h2>Over the period</h2><ul class="ot-sl">' + l.map(x=> '<li><p>' + x + '</p></li>').join('') + '</ul><p class="ot-note">These describe what happened. They are not targets.</p></div>';
  }
  function ring(label, a, b, since){
    if(b == null) return '<div class="ot-rcard"><p class="ot-nm2">' + label + '</p><p class="ot-ni">Not enough information</p><p class="ot-sub"><a href="#" data-ot-page="cashflow">Add your take-home in Cashflow</a></p></div>';
    const A = a == null ? null : Math.max(0, Math.min(100, a)), B = Math.max(0, Math.min(100, b));
    const base = A == null ? B : Math.min(A, B), gain = A == null ? 0 : B - A;
    const arc = (len, off, k)=> len > 0 ? '<circle class="' + k + '" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="' + len.toFixed(2) + ' 100" stroke-dashoffset="' + (-off).toFixed(2) + '"/>' : '';
    const d = A == null ? '' : Math.round(b) - Math.round(a);
    return '<div class="ot-rcard"><p class="ot-nm2">' + label + '</p><div class="ot-ring" role="img" aria-label="' + esc(label + ': ' + (a == null ? '' : Math.round(a) + ' percent at the start, ') + Math.round(b) + ' percent now') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="t" cx="50" cy="50" r="45" pathLength="100"/>' + arc(base, 0, 'p0') + (gain > 0 ? arc(gain, base, 'p1') : gain < 0 ? arc(-gain, B, 'p2') : '') + '</svg><div class="ot-rt"><p class="ot-fig num">' + Math.round(b) + '%</p>' +
      (A == null ? '' : '<p class="ot-chg num">' + (d === 0 ? 'Same as ' + since : '<b class="' + (d > 0 ? 'up' : 'dn') + '">' + (d > 0 ? 'Up ' : 'Down ') + Math.abs(d) + '%</b> since ' + since) + '</p>') + '</div></div>' +
      (A == null ? '' : '<p class="ot-sub"><span>' + since + ': ' + Math.round(a) + '%</span><span>Now: ' + Math.round(b) + '%</span></p>') + '</div>';
  }
  function rates(c, X){
    const logged = k=> !!(c.cashflowMonths || {})[k];
    const now = TEI.calc.savingsRates(c, X.em), then = logged(X.sm) ? TEI.calc.savingsRates(c, X.sm) : null;
    const since = monthName(X.sm);
    const shield = '<div class="ot-rcard"><p class="ot-nm2">Safety net</p>' + (TEI.v2.safetyHtml(TEI.calc.safetyNet(c)) || '<p class="ot-ni">Not enough information</p>') + '</div>';
    return '<div class="ot-rates">' + ring('Wealth Conversion', then && then.wealthConversion, now.wealthConversion, since) + ring('Total savings rate', then && then.totalSavings, now.totalSavings, since) + shield + '</div>';
  }
  function detail(c, X, R){
    const t = (a, k)=> a.reduce((s, r)=> s + r[k], 0);
    const table = '<table class="ot-tbl"><thead><tr><th scope="col">Account</th><th scope="col">Start</th><th scope="col">End</th><th scope="col">Paid in</th><th scope="col">Market movement</th><th scope="col">Change</th></tr></thead><tbody>' +
      X.rows.map(r=> '<tr><td>' + esc(r.name) + '</td><td>' + gbp(r.start) + '</td><td>' + gbp(r.end) + '</td><td>' + gbp(r.paid) + '</td><td class="' + cls(r.market) + '">' + signed(r.market) + '</td><td>' + signed(r.chg) + '</td></tr>').join('') + '</tbody>' +
      '<tfoot><tr><td>All accounts</td><td>' + gbp(t(X.rows, 'start')) + '</td><td>' + gbp(t(X.rows, 'end')) + '</td><td>' + gbp(t(X.rows, 'paid')) + '</td><td class="' + cls(t(X.rows, 'market')) + '">' + signed(t(X.rows, 'market')) + '</td><td>' + signed(t(X.rows, 'chg')) + '</td></tr></tfoot></table>' +
      '<div class="ot-rows" role="list" aria-label="By account">' + X.rows.map(r=> '<div class="ot-r" role="listitem"><span class="n">' + esc(r.name) + '</span><span class="v ' + cls(r.chg) + '">' + signed(r.chg) + '</span><small>' + gbp(r.start) + ' to ' + gbp(r.end) + ' · paid in ' + gbp(r.paid) + ' · market ' + signed(r.market) + '</small></div>').join('') + '</div>';
    const docs = (c.documents || []).filter(d=> d.type === 'note').map(d=> ({k: 'n', d: String(d.uploadedAt || d.date || '').slice(0, 10), doc: d})).filter(x=> x.d && x.d > X.s.d && x.d <= X.e.d);
    const cks = (c.checkins || []).map(k=> ({k: 'c', d: String(k.finishedAt || '').slice(0, 10), ck: k})).filter(x=> x.d && x.d > X.s.d && x.d <= X.e.d);
    const ev = docs.concat(cks).sort((a, b)=> a.d < b.d ? 1 : -1);
    const tl = ev.length ? '<ul class="ot-tl">' + ev.map(x=> x.k === 'n'
      ? '<li><span class="ot-dt">' + esc(dayFull(x.d)) + '</span><span>Meeting notes' + (x.doc.storagePath ? ' <button type="button" class="ot-link" data-forecast-open="' + esc(x.doc.id) + '">Open the notes ›</button>' : '') + '</span></li>'
      : '<li><span class="ot-dt">' + esc(dayFull(x.d)) + '</span><span>' + (x.ck.mode === 'adviser' ? 'Check-in with your coach' : 'Self check-in') + ' for ' + esc(monthName(x.ck.monthKey)) + '</span></li>').join('') + '</ul>' : '<p class="ot-note">No meeting notes or check-ins in this period.</p>';
    return '<section class="ot-more" aria-label="Detail"><h2 class="ot-dth">The detail behind it</h2>' +
      '<details' + (window.matchMedia && matchMedia('(max-width:860px)').matches ? '' : ' open') + '><summary><span class="t">By account</span><span class="p">' + X.rows.length + ' ' + plural(X.rows.length, 'account') + ', <b class="' + cls(t(X.rows, 'chg')) + '">' + signed(t(X.rows, 'chg')) + '</b> in total</span></summary><div class="ot-inner">' + table + '</div></details>' +
      '<details><summary><span class="t">Meeting notes and check-ins</span><span class="p">' + ev.length + ' in this period</span></summary><div class="ot-inner">' + tl + '</div></details></section>';
  }

  /* ---------- page ---------- */
  function chips(disabled){
    return '<div class="ot-per" role="group" aria-label="Period">' + PERIODS.map(p=> '<button type="button" data-ot-period="' + p[0] + '" aria-pressed="' + (ST.period === p[0]) + '"' + (disabled ? ' disabled' : '') + '>' + p[1] + '</button>').join('') + '</div>' +
      (ST.period === 'custom' && !disabled ? '<div class="ot-custom"><label>From <input type="date" id="otFrom" value="' + esc(ST.from) + '"></label><label>To <input type="date" id="otTo" value="' + esc(ST.to) + '"></label></div>' : '');
  }
  function html(c){
    const P = pointsOf(c);
    const head = '<p class="ot-crumb"><a href="#" data-ot-page="progress">Wealth</a> › Over time</p><h1>Wealth over time</h1>';
    if(P.tot.length < 1) return head + chips(true) + '<section class="ot-card"><h2>Your history starts here</h2><p class="ot-note">Each check-in saves a point, and the app saves one every night. Once there are two, this page shows how your wealth has moved. Not enough information yet.</p></section>';
    const R = range(c, P), X = compute(c, P, R);
    if(!X) return head + chips(P.tot.length < 2) + '<section class="ot-card"><h2>' + (P.tot.length < 2 ? 'Your history starts here' : 'Nothing to compare in this period') + '</h2><p class="ot-note">' + (P.tot.length < 2 ? 'There is one saved point so far, ' + gbp(P.tot[0].v) + ' on ' + esc(dayLong(P.tot[0].d)) + '. A second one, from your next check-in, lets this page show the change.' : 'Pick a longer period, or other dates, to see the change.') + '</p></section>';
    const T = trades(c, P, X);
    const bar = X.paid !== 0 || X.market !== 0 ? '<div class="ot-split" role="img" aria-label="Paid in ' + gbp(X.paid) + ', market movement ' + signed(X.market) + '"><i class="a" style="width:' + (Math.abs(X.paid) / (Math.abs(X.paid) + Math.abs(X.market) || 1) * 100) + '%"></i><i class="b" style="width:' + (Math.abs(X.market) / (Math.abs(X.paid) + Math.abs(X.market) || 1) * 100) + '%"></i></div>' : '';
    const gapNote = X.gaps.length ? '<p class="ot-note">' + X.gaps.map(monthName).join(' and ') + (X.gaps.length > 1 ? ' have' : ' has') + ' no figures, so anything paid in ' + (X.gaps.length > 1 ? 'those months' : 'that month') + ' sits in market movement.</p>' : '';
    return head + chips(false) +
      '<section class="ot-hero" aria-label="Headline"><div class="ot-trio"><div><p class="ot-sub">' + esc(dayLong(X.s.d)) + '</p><p class="ot-fig num">' + gbp(X.s.v) + '</p></div><div><p class="ot-sub">' + esc(dayLong(X.e.d)) + '</p><p class="ot-fig num">' + gbp(X.e.v) + '</p></div><div><p class="ot-sub">Change</p><p class="ot-fig num ' + cls(X.chg) + '">' + signed(X.chg) + '</p></div></div>' +
      bar + '<p class="ot-key"><span class="a">Paid in <b class="num">' + gbp(X.paid) + '</b></span><span class="b">Market movement <b class="num ' + cls(X.market) + '">' + signed(X.market) + '</b></span></p>' + gapNote + '</section>' +
      highlights(c, X, T) + words(c, P, X, T) + rates(c, X) + detail(c, X, R) +
      '<p class="ot-legal">TEI provides financial coaching and education, not regulated financial advice. Figures are what you and your accounts have recorded.</p>';
  }

  function wire(root, c){
    root.querySelectorAll('[data-ot-hl]').forEach(b=>{ b.onclick = ()=>{ const hl = b.closest('.ot-hl'), on = hl.classList.toggle('is-open'); b.setAttribute('aria-expanded', on); b.textContent = on ? 'Show fewer' : b.dataset.more; }; b.dataset.more = b.textContent; });
    root.querySelectorAll('[data-ot-period]').forEach(b=>{ b.onclick = ()=>{ ST.period = b.dataset.otPeriod; if(ST.period === 'custom' && !ST.from){ const d = new Date(); d.setMonth(d.getMonth() - 6); ST.from = iso(d); ST.to = iso(new Date()); } paint(c); }; });
    const f = root.querySelector('#otFrom'), t = root.querySelector('#otTo');
    if(f) f.onchange = ()=>{ ST.from = f.value; paint(c); };
    if(t) t.onchange = ()=>{ ST.to = t.value; paint(c); };
    root.querySelectorAll('[data-ot-page]').forEach(a=>{ a.onclick = e=>{ e.preventDefault(); TEI.app.showPage(a.dataset.otPage); }; });
  }
  function paint(c){
    const root = document.getElementById('otRoot'); if(!root) return;
    const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.otPeriod || document.activeElement.id : null;
    root.innerHTML = html(c); wire(root, c);
    if(focus){ const el = root.querySelector('[data-ot-period="' + focus + '"]') || root.querySelector('#' + focus); if(el) el.focus(); }
  }
  document.addEventListener('click', e=>{ const a = e.target.closest && e.target.closest('[data-page-link]'); if(a){ e.preventDefault(); TEI.app.showPage(a.dataset.pageLink); } });
  TEI.render = TEI.render || {};
  TEI.render.overtime = function(c){ paint(c); };
  TEI.overTime = {compute, pointsOf, range, html};
})();
