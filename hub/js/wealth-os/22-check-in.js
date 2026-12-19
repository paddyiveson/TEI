window.TEI = window.TEI || {};

/* ================================================================
   MONTHLY CHECK-IN (master list item 15, 2 Dec 2026)
   One full-screen flow for the month's update: Balances, The month,
   Summary. Same flow for the client and the coach; in the coach's view
   it also carries the meeting notes box and the next step on the
   Summary. Everything saves as it is typed (same saves as the old
   panels: persistAccountBalances, persistHoldingValues, saveHolding,
   saveWealthLiability, saveCashflowMonth, saveIncome), so closing never
   loses work. The Update balances panel keeps Debts and Dividends.
   Styles: /hub/css/wos2-checkin.css (shared tokens only).
   ================================================================ */
(function(){
  'use strict';
  const V = TEI.v2;
  const {esc, RM} = V;
  const D = TEI.data;
  const MON_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  /* The quiz flow: pay first, then the balances by section, then the summary. */
  const STEPS = [['month', 'Your month'], ['cash', 'Cash'], ['invest', 'Investments'], ['debts', 'Debts'], ['reflect', 'Reflection'], ['summary', 'Summary']];
  const SHORT = {month: 'Month', cash: 'Cash', invest: 'Invest', debts: 'Debts', reflect: 'Reflect', summary: 'Summary'};
  const stepAlias = st=> (st === 'balances' || !st) ? 'month' : st;
  const CF = [['th', 'Take-home', 'takeHome'], ['es', 'Essentials', 'essentials'], ['li', 'Lifestyle', 'lifestyle'], ['we', 'Wealth building', 'wealthBuilding']];
  const NOT_ADVICE = 'Figures are what you enter each month. TEI provides financial coaching and education, not regulated financial advice.';
  const TYPO_PCT = 0.25, TYPO_GBP = 1000;
  const wide = ()=> !!(window.matchMedia && matchMedia('(min-width:1100px)').matches);
  const phone = ()=> !!(window.matchMedia && matchMedia('(max-width:860px)').matches);
  const client = ()=> TEI.app && TEI.app.state && TEI.app.state.client;
  /* The month being checked in: fixed while the flow is open, else the one that is due (see targetKey). */
  const cur = ()=> S.month || targetKey(client());
  const isCoach = c=> !!c && c.meta && c.meta.role === 'adviser';
  const W = ()=> TEI.wealthCalc;

  /* ---------- small helpers ---------- */
  const keyYM = k=>{ const p = k.split('-').map(Number); return {y: p[0], m: p[1]}; };
  const monthName = k=> MON_LONG[keyYM(k).m - 1];
  const monthTitle = k=> monthName(k) + ' ' + keyYM(k).y;
  const gbp = n=> (n < 0 ? '-' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
  const gbp2 = n=> '£' + Number(n).toLocaleString('en-GB', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const signed = n=> n > 0 ? '+' + gbp(n) : n < 0 ? gbp(n) : '£0';
  const num = (n, dp)=> Number(n).toLocaleString('en-GB', {maximumFractionDigits: dp == null ? 2 : dp});
  const shares = n=> num(n, 4) + (Number(n) === 1 ? ' share' : ' shares');
  const sharesSigned = n=> (n > 0 ? '+' : n < 0 ? '-' : '') + num(Math.abs(n), 4) + (Math.abs(n) === 1 ? ' share' : ' shares');
  const longDay = iso=>{ const p = String(iso).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'}); };
  const today = ()=> new Date().toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});
  const $ = id=> document.getElementById(id);
  const lsGet = k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const lsSet = (k, v)=>{ try{ localStorage.setItem(k, v); }catch(e){} };
  const lsDel = k=>{ try{ localStorage.removeItem(k); }catch(e){} };
  const ssGet = k=>{ try{ return sessionStorage.getItem(k); }catch(e){ return null; } };
  const ssSet = (k, v)=>{ try{ sessionStorage.setItem(k, v); }catch(e){} };
  const ssDel = k=>{ try{ sessionStorage.removeItem(k); }catch(e){} };
  const jget = (g, k, d)=>{ try{ const v = JSON.parse(g(k)); return v == null ? d : v; }catch(e){ return d; } };
  const skey = (p, c)=> 'tei-ci-' + p + ':' + ((c || client()).meta.clientId) + ':' + cur();

  /* Forgiving input: "40k", "£40,000", "40000", "40,000.50", "1.2m". NaN when it is not a number. */
  function parseAmount(s){
    s = String(s == null ? '' : s).trim().toLowerCase().replace(/[£$,\s]/g, '');
    if(!s) return NaN;
    const m = /^(-?\d*\.?\d+)(k|m)?$/.exec(s);
    if(!m) return NaN;
    const n = parseFloat(m[1]) * (m[2] === 'k' ? 1e3 : m[2] === 'm' ? 1e6 : 1);
    return Math.round(n * 10000) / 10000;
  }
  const fmtIn = (row, v)=> v == null || isNaN(v) ? '' : (row.kind === 'units' ? showAmount(v, 4) : '£' + showAmount(v, 2));
  const showAmount = (n, dp)=> n == null || isNaN(n) ? '' : Number(n).toLocaleString('en-GB', {minimumFractionDigits: dp === 2 && Math.round(n * 100) % 100 !== 0 ? 2 : 0, maximumFractionDigits: dp == null ? 2 : dp});

  /* ---------- state ---------- */
  const S = {open: false, step: 'month', rowKey: null, snap: null, dirty: false, queue: Promise.resolve(),
    dep: {}, month: null, lastFocus: null, notesOpen: false, shareNotes: true, hist: false, closing: false, undo: {}, prev: {}, cfp: {}, last: {}, rows: []};

  /* ---------- done / last month stores (this client and month) ---------- */
  const doneSet = ()=> Object.assign({units: [], debts: [], cf: [], dep: [], cb: [], sac: [], out: []}, jget(lsGet, skey('done'), {}));
  function markDone(kind, id){ const d = doneSet(); if(d[kind].indexOf(id) < 0){ d[kind].push(id); lsSet(skey('done'), JSON.stringify(d)); } }
  function unmarkDone(kind, id){ const d = doneSet(); d[kind] = d[kind].filter(x=> x !== id); lsSet(skey('done'), JSON.stringify(d)); }
  /* Share counts and debts have no month history, so "last month" is what
     they held when the month's first check-in opened. Kept for the month. */
  function baseline(c){
    let b = jget(lsGet, skey('base', c), null);
    if(b) return b;
    b = {units: {}, debts: {}, cash: {}};
    (c.holdings || []).forEach(h=>{ if((h.priceSource || 'manual') !== 'manual' && h.units != null) b.units[h.id] = Number(h.units) || 0; });
    ((c.wealth || {}).liabilities || []).forEach(l=>{ b.debts[l.id] = Number(l.balance) || 0; });
    (c.accounts || []).forEach(a=>{ if(TEI.calc.accountHasHoldings(c, a.id)) b.cash[a.id] = Number(a.cashBalance) || 0; });
    b.goals = {};
    (c.goals || []).forEach(g=>{ if(isMoneyGoal(g)){ const p = TEI.calc.goalProgress(c, g); b.goals[g.id] = {pct: p.pct, current: p.current}; } });
    lsSet(skey('base', c), JSON.stringify(b));
    return b;
  }

  /* A goal measured in money held in its linked accounts (not income, not a tick-box). */
  const isMoneyGoal = g=> g.status !== 'completed' && g.progressType !== 'completion' && g.progressType !== 'income' && Number(g.targetAmount) > 0;

  /* ---------- data: months ---------- */
  function mergedMonths(c){ return TEI.calc.buildMergedMonths(c); }
  function prevMonthKey(c){
    const ks = Object.keys(c.months || {}).filter(k=> k < cur()).sort();
    return ks.length ? ks[ks.length - 1] : null;
  }
  function acctLast(c, id){
    const m = mergedMonths(c), pk = prevMonthKey(c);
    return pk && m[pk] && m[pk][id] != null ? Number(m[pk][id]) : null;
  }
  function holdLast(c, id){
    const ks = Object.keys(c.holdingsMonths || {}).filter(k=> k < cur() && (c.holdingsMonths[k] || {})[id] != null).sort();
    return ks.length ? Number(c.holdingsMonths[ks[ks.length - 1]][id]) : null;
  }
  const flag = (c, mk, id)=> ((c[mk] || {})[cur()] || {})[id];

  /* ---------- rows ---------- */
  function buildRows(c){
    const out = [];
    (c.accounts || []).forEach(a=>{
      const hs = (c.holdings || []).filter(h=> h.accountId === a.id);
      if(!hs.length){ out.push({key: 'a:' + a.id, kind: 'acct', id: a.id, accId: a.id, label: D.acctLabel(a)}); return; }
      hs.forEach((h, i)=>{
        const auto = (h.priceSource || 'manual') !== 'manual';
        out.push({key: (auto ? 'u:' : 'h:') + h.id, kind: auto ? 'units' : 'hold', id: h.id, accId: a.id, label: h.name || h.ticker || 'Holding', head: i === 0 ? {t: D.acctLabel(a), accId: a.id} : null});
      });
    });
    ((c.wealth || {}).liabilities || []).forEach((l, i)=>{
      out.push({key: 'd:' + l.id, kind: 'debt', id: l.id, label: l.name || ({mortgage: 'Mortgage', loan: 'Loan', credit: 'Credit card'})[l.type] || 'Debt', head: i === 0 ? {t: 'Debts', debts: true} : null});
    });
    return out;
  }
  /* Which quiz section a row belongs to. */
  const CASH_TYPES = ['cash', 'cash_isa', 'cash_lisa'];
  const isCash = (c, row)=> row.kind === 'acct' && !!(c.accounts || []).find(a=> a.id === row.id && CASH_TYPES.indexOf(a.type) >= 0);
  const secOf = (c, row)=> row.kind === 'debt' ? 'debts' : (isCash(c, row) ? 'cash' : 'invest');
  function stepsFor(c){
    const rows = buildRows(c);
    return STEPS.filter(([id])=> id === 'month' || id === 'summary' || (id === 'reflect' && !isCoach(c)) || rows.some(r=> secOf(c, r) === id));
  }
  /* "Where it went": money paid into each account this month (the deposits log). */
  function depRows(c){
    return (c.accounts || []).map(a=> ({key: 'p:' + a.id, kind: 'dep', id: a.id, accId: a.id, label: D.acctLabel(a)}));
  }
  /* Pension rows get a second line for employer and salary-sacrifice money; cash accounts get "taken out". */
  function sacRows(c){
    return (c.accounts || []).filter(a=> a.type === 'pension').map(a=> ({key: 's:' + a.id, kind: 'sac', id: a.id, accId: a.id, label: 'Employer and salary sacrifice'}));
  }
  function outRows(c){
    return (c.accounts || []).filter(a=> CASH_TYPES.indexOf(a.type) >= 0 && !TEI.calc.accountHasHoldings(c, a.id)).map(a=> ({key: 'o:' + a.id, kind: 'out', id: a.id, accId: a.id, label: D.acctLabel(a)}));
  }
  /* Money taken out of a cash account this month: the database figure (migration 030) or, until it exists, what this device kept. */
  const outKey = ()=> 'tei-ci-out:' + client().meta.clientId + ':' + cur();
  const outLocal = ()=> jget(lsGet, outKey(), {});
  function outGet(c, id){
    const e = depGet(c, id);
    if(e && e.withdrawnAmount != null) return Number(e.withdrawnAmount) || 0;
    const v = outLocal()[id]; return v != null ? Number(v) || 0 : null;
  }
  function moneyOut(c){ return outRows(c).reduce((t, r)=> t + (outGet(c, r.id) || 0), 0); }
  function prevSac(c, id){
    const ks = Object.keys(c.contribLog || {}).filter(k=> k < cur()).sort();
    for(let n = ks.length - 1; n >= 0; n--){ const e = c.contribLog[ks[n]][id]; if(e && Number(e.sacrificeAmount) > 0) return Number(e.sacrificeAmount); }
    return null;
  }
  /* The cash held inside an account that also holds funds or shares: part of the account's total. */
  function cashRows(c){
    return (c.accounts || []).filter(a=> TEI.calc.accountHasHoldings(c, a.id)).map(a=> ({key: 'k:' + a.id, kind: 'cashbal', id: a.id, accId: a.id, label: 'Cash in this account'}));
  }
  function prevDeposit(c, id){
    const ks = Object.keys(c.contribLog || {}).filter(k=> k < cur()).sort();
    for(let n = ks.length - 1; n >= 0; n--){ const e = c.contribLog[ks[n]][id]; if(e && Number(e.amount) > 0) return Number(e.amount); }
    return null;
  }
  const depGet = (c, id)=> ((c.contribLog || {})[cur()] || {})[id];
  const depTotal = e=>{ const p = TEI.calc.depositParts(e); return p.paidIn + p.sacrifice + p.relief; };
  function holdingOf(c, id){ return (c.holdings || []).find(h=> h.id === id); }
  function debtOf(c, id){ return ((c.wealth || {}).liabilities || []).find(l=> l.id === id); }
  function perShare(h){ const u = Number(h.units), v = Number(h.value); return u > 0 && v > 0 ? v / u : null; }

  const infoOf = (c, row)=> row.kind === 'cf' ? cfInfo(c, row.code, row.field) : info(c, row);
  /* What a row holds now: last month, this month's saved figure, whether it is
     confirmed, and what the box opens with. */
  function info(c, row){
    const key = cur(), b = baseline(c);
    if(row.kind === 'acct'){
      const v = (c.months[key] || {})[row.id], conf = v != null && flag(c, 'monthsMeta', row.id) !== true;
      const last = acctLast(c, row.id);
      let top = null;
      const runs = ((c.contrib || {}).runs || []).filter(r=> r.account_id === row.id && r.month_key === key && (!r.status || r.status === 'applied') && Number(r.total_amount) > 0);
      if(runs.length && !conf && !TEI.calc.accountHasHoldings(c, row.id)) top = {amount: runs.reduce((s, r)=> s + Number(r.total_amount), 0), date: runs[runs.length - 1].run_date};
      const dp = depGet(c, row.id), add = dp ? depTotal(dp) : 0, taken = outGet(c, row.id) || 0, exp = last != null && (add > 0 || taken > 0) ? Math.round((last + add - taken) * 100) / 100 : null;
      return {last, saved: conf ? Number(v) : null, conf, prefill: conf ? Number(v) : (top ? (v != null ? Number(v) : last) : (exp != null ? exp : (v != null ? Number(v) : last))), top, exp};
    }
    if(row.kind === 'hold'){
      const h = holdingOf(c, row.id) || {}, v = (c.holdingsMonths[key] || {})[row.id], conf = v != null && flag(c, 'holdingsMonthsMeta', row.id) !== true;
      let last = holdLast(c, row.id);
      if(last == null && !conf && h.value != null) last = Number(h.value);
      return {last, saved: conf ? Number(v) : null, conf, prefill: v != null ? Number(v) : last};
    }
    if(row.kind === 'units'){
      const h = holdingOf(c, row.id) || {}, u = Number(h.units) || 0, conf = doneSet().units.indexOf(row.id) >= 0;
      return {last: b.units[row.id] != null ? b.units[row.id] : u, saved: conf ? u : null, conf, prefill: u, ps: perShare(h)};
    }
    if(row.kind === 'debt'){
      const l = debtOf(c, row.id) || {}, bal = Number(l.balance) || 0, conf = doneSet().debts.indexOf(row.id) >= 0;
      return {last: b.debts[row.id] != null ? b.debts[row.id] : bal, saved: conf ? bal : null, conf, prefill: bal};
    }
    if(row.kind === 'sac'){
      const e = depGet(c, row.accId), v = e && e.sacrificeAmount != null ? Number(e.sacrificeAmount) || 0 : null, conf = doneSet().sac.indexOf(row.id) >= 0 || (v != null && v > 0), last = prevSac(c, row.accId);
      return {last, saved: conf ? (v || 0) : null, conf, prefill: conf ? (v || 0) : (last != null ? last : 0)};
    }
    if(row.kind === 'out'){
      const v = outGet(c, row.accId), conf = doneSet().out.indexOf(row.id) >= 0 || (v != null && v > 0);
      return {last: null, saved: conf ? (v || 0) : null, conf, prefill: conf ? (v || 0) : 0};
    }
    if(row.kind === 'cashbal'){
      const a = (c.accounts || []).find(x=> x.id === row.id) || {}, cash = Number(a.cashBalance) || 0, conf = doneSet().cb.indexOf(row.id) >= 0;
      return {last: b.cash && b.cash[row.id] != null ? b.cash[row.id] : null, saved: conf ? cash : null, conf, prefill: cash};
    }
    if(row.kind === 'dep'){
      const e = depGet(c, row.id), amt = e ? Number(e.amount) || 0 : null, conf = doneSet().dep.indexOf(row.id) >= 0 || (amt != null && amt > 0), last = prevDeposit(c, row.id);
      return {last, saved: conf ? (amt || 0) : null, conf, prefill: conf ? (amt || 0) : (last != null ? last : 0)};
    }
    return {};
  }

  /* ---------- the month (step 2) ---------- */
  const PLAN_KEY = '1900-01';
  function planned(c){ return TEI.calc.cashflowMonth(c, PLAN_KEY); }
  function lastCf(c){
    const ks = Object.keys(c.cashflowMonths || {}).filter(k=> k < cur()).sort();
    return ks.length ? TEI.calc.cashflowMonth(c, ks[ks.length - 1]) : null;
  }
  function cfInfo(c, code, field){
    const rec = (c.cashflowMonths || {})[cur()], pl = planned(c)[field], lm = lastCf(c);
    const conf = doneSet().cf.indexOf(code) >= 0 && !!rec;
    const saved = conf ? Math.round(Number(TEI.calc.cashflowMonth(c, cur())[field])) : null;
    const last = lm ? Math.round(lm[field]) : null;
    const prefill = conf ? saved : (last != null ? last : Math.round(pl));
    return {planned: Math.round(pl), last, saved, conf, prefill};
  }
  function cfValues(c){
    const o = {};
    CF.forEach(([code, , field])=>{ const i = cfInfo(c, code, field); o[code] = i.conf ? i.saved : i.prefill; });
    return o;
  }
  async function saveCf(c, code, v){
    const vals = cfValues(c); vals[code] = Math.max(0, Math.round(v));
    const key = cur();
    await TEI.wealthOS.saveCashflowMonth(c.meta.clientId, key, vals.th, vals.es + vals.li, c.meta.role, {essentials: vals.es, lifestyle: vals.li, wealthBuilding: vals.we});
    c.cashflowMonths = c.cashflowMonths || {};
    c.cashflowMonths[key] = Object.assign({}, c.cashflowMonths[key] || {}, {actualIncome: vals.th, actualExpenses: vals.es + vals.li, essentials: vals.es, lifestyle: vals.li, wealthBuilding: vals.we, lastEditedAt: new Date().toISOString()});
    markDone('cf', code);
  }
  function mainIncome(c){
    const inc = (c.cashflow.income || []).slice().sort((a, b)=> TEI.calc.toMonthlyAmount(b.amount, b.frequency) - TEI.calc.toMonthlyAmount(a.amount, a.frequency));
    return inc[0] || null;
  }

  /* ---------- which month ---------- */
  function hasFigures(c, key){
    const ms = (c.months || {})[key] || {}, meta = (c.monthsMeta || {})[key] || {};
    return !!(c.cashflowMonths || {})[key] || (c.accounts || []).some(a=> ms[a.id] != null && meta[a.id] !== true);
  }
  /* With a pay cycle, the cycle that has just closed is the one to check in, until it has figures
     (or twenty days have gone). Everyone else gets the current month. */
  function targetKey(c){
    const now = D.currentMonthKey();
    if(!c || D.monthStartDay() <= 1 || !Object.keys(c.months || {}).length) return now;
    const pk = D.shiftMonthKey(now, -1), days = (Date.now() - D.cycleRange(pk).to.getTime()) / 864e5;
    return !hasFigures(c, pk) && days <= 20 ? pk : now;
  }
  /* The other month this check-in could be for (this one or the one before it), if it is open to choose. */
  function otherKey(c){
    const now = D.currentMonthKey(), pk = D.shiftMonthKey(now, -1);
    if(cur() === now) return Object.keys(c.months || {}).length && !hasFigures(c, pk) ? pk : null;
    return cur() === pk ? now : null;
  }
  const ordinal = n=> n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({1: 'st', 2: 'nd', 3: 'rd'})[n % 10] || 'th');
  const dayMon = d=> d.getDate() + ' ' + MON_LONG[d.getMonth()].slice(0, 3);

  /* ---------- status (Home, Wealth) ---------- */
  function status(c){
    c = c || client();
    if(!c) return {total: 0, done: 0, complete: true, partial: false, missing: []};
    const rows = buildRows(c), key = cur();
    const need = rows.filter(r=> r.kind === 'acct' || r.kind === 'hold');
    const missing = need.filter(r=> !info(c, r).conf);
    const monthLogged = !!(c.cashflowMonths || {})[key];
    const complete = !!(c.accounts || []).length && !missing.length && monthLogged;
    const all = rows.filter(r=> r.kind !== 'debt').length + CF.length;
    const doneN = rows.filter(r=> r.kind !== 'debt' && info(c, r).conf).length + CF.filter(x=> cfInfo(c, x[0], x[2]).conf).length;
    const touched = !!ssGet(skey('pos', c)) || doneN > 0;
    return {total: all, done: doneN, complete, partial: !complete && touched, missing, monthLogged};
  }

  /* ---------- the watch side ---------- */
  function paidIn(c){
    const e = (c.contribLog || {})[cur()] || {};
    return Object.keys(e).reduce((s, id)=>{ const p = TEI.calc.depositParts(e[id]); return s + p.paidIn + p.sacrifice + p.relief; }, 0);
  }
  function previewDelta(){ return Object.keys(S.prev).reduce((s, k)=> s + (S.prev[k] || 0), 0); }
  function netWorth(c){ return W().totalNetWorth(c) + previewDelta(); }
  function lastNetWorth(c){
    const pk = prevMonthKey(c); if(!pk) return null;
    const s = W().totalNetWorthSeries(c);
    return s[pk] != null ? s[pk] : null;
  }
  function movers(c){
    const m = mergedMonths(c), pk = prevMonthKey(c), out = [];
    if(pk) (c.accounts || []).forEach(a=>{
      const now = Number(a.value) || 0, then = m[pk] && m[pk][a.id];
      const cm = (m[cur()] || {})[a.id];
      const nowV = TEI.calc.accountHasHoldings(c, a.id) ? now : (cm != null ? Number(cm) : now);
      if(then == null) return;
      const d = nowV - Number(then);
      if(Math.round(d) !== 0) out.push({n: D.acctLabel(a), d});
    });
    // Holdings: a share count that changed (with the change beside it), or a fund valued against last month.
    const b = baseline(c);
    buildRows(c).forEach(r=>{
      if(r.kind === 'units'){
        const h = holdingOf(c, r.id) || {}, u0 = b.units[r.id], u = Number(h.units) || 0, ps = perShare(h);
        if(u0 != null && u !== u0 && ps) out.push({n: r.label + ' (' + sharesSigned(u - u0) + ')', d: (u - u0) * ps, share: true});
      } else if(r.kind === 'hold'){
        const i = info(c, r);
        if(i.conf && i.last != null && Math.round(i.saved - i.last) !== 0) out.push({n: r.label, d: i.saved - i.last});
      }
    });
    return out.sort((x, y)=> Math.abs(y.d) - Math.abs(x.d));
  }
  /* A trend line under the net worth: the last twelve months, ending on the live figure. */
  function paintSpark(c, nw){
    const s = W().totalNetWorthSeries(c), ks = Object.keys(s).filter(k=> k < cur()).sort().slice(-11);
    const v = ks.map(k=> s[k]).concat([nw]); if(v.length < 2) return;
    const lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), span = (hi - lo) || 1;
    const y = n=> 50 - (n - lo) / span * 42;
    const xy = v.map((n, i)=> (i * 200 / (v.length - 1)).toFixed(1) + ' ' + y(n).toFixed(1));
    const root = $('ciFlow');
    root.querySelectorAll('.ci-spark').forEach(sv=>{
      sv.querySelector('.ci-sl').setAttribute('d', 'M' + xy.join(' L'));
      sv.querySelector('.ci-sa').setAttribute('d', 'M' + xy.join(' L') + ' L200 56 L0 56Z');
    });
    root.querySelectorAll('.ci-spdot').forEach(d=>{ d.style.top = (y(v[v.length - 1]) / 56 * 100) + '%'; });
    const k0 = keyYM(ks[0] || cur());
    root.querySelectorAll('.ci-sx0').forEach(x=>{ x.textContent = MON_LONG[k0.m - 1].slice(0, 3) + ' ' + k0.y; });
  }
  let nwShown = null;
  function countTo(el, to){
    if(!el) return;
    el.dataset.to = String(Math.round(to));
    const text = n=> (n < 0 ? '-' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
    if(el._raf) cancelAnimationFrame(el._raf);
    const from = el._v == null ? to : el._v;
    if(RM() || from === to || document.documentElement.classList.contains('wo-hide-figs')){ el._v = to; el.textContent = text(to); return; }
    const t0 = performance.now();
    (function step(t){
      const p = Math.min(Math.max((t - t0) / 700, 0), 1), e = 1 - Math.pow(1 - p, 3);
      el._v = from + (to - from) * e; el.textContent = text(el._v);
      if(p < 1) el._raf = requestAnimationFrame(step); else { el._v = to; el.textContent = text(to); }
    })(t0);
  }
  function stepCounts(c){
    const rows = buildRows(c).filter(r=> r.kind !== 'debt');
    return {b: rows.filter(r=> info(c, r).conf).length, bt: rows.length, m: CF.filter(x=> cfInfo(c, x[0], x[2]).conf).length, mt: CF.length};
  }
  function paintWatch(){
    const c = client(); if(!c || !S.open) return;
    const root = $('ciFlow'), nw = netWorth(c), last = lastNetWorth(c), pk = prevMonthKey(c);
    const st = status(c), mvs = movers(c), mv = mvs[0], sc = stepCounts(c);
    root.querySelectorAll('.ci-nw').forEach(el=> countTo(el, nw));
    paintSpark(c, nw);
    const chg = last == null ? null : nw - last;
    const txt = chg == null ? 'First check-in' : signed(Math.round(chg)) + ' since ' + monthName(pk);
    root.querySelectorAll('.ci-chg-since').forEach(el=>{ el.textContent = txt; el.className = 'ci-chg-since num ' + (chg == null ? '' : chg > 0 ? 'up' : chg < 0 ? 'dn' : ''); });
    const pin = paidIn(c);
    root.querySelectorAll('.ci-paid').forEach(el=>{ el.textContent = gbp(pin); });
    const took = moneyOut(c);
    root.querySelectorAll('.ci-mkt').forEach(el=>{ const mk = chg == null ? null : chg - pin + took; el.textContent = mk == null ? '-' : signed(Math.round(mk)); el.className = 'num ci-mkt ' + (mk == null ? '' : mk > 0 ? 'up' : mk < 0 ? 'dn' : ''); });
    root.querySelectorAll('.ci-chg-short').forEach(el=>{ el.textContent = (chg == null ? '' : signed(Math.round(chg))); });
    root.querySelectorAll('.ci-prog').forEach(el=>{ el.textContent = st.done + ' of ' + st.total + ' done'; });
    root.querySelectorAll('.ci-big').forEach(el=>{ el.textContent = mv ? 'Biggest move: ' + mv.n + ' ' + signed(Math.round(mv.d)) : 'No moves yet'; });
    root.querySelectorAll('.ci-bar i, .ci-hline i').forEach(b=>{ b.style.width = (st.total ? st.done / st.total * 100 : 0) + '%'; });
    const stepLi = (id, done, total)=>{ root.querySelectorAll('.ci-stl li[data-s="' + id + '"]').forEach(li=>{ li.classList.toggle('is-done', total > 0 && done === total); li.classList.toggle('is-on', S.step === id); li.querySelector('b').textContent = done + ' of ' + total; }); };
    stepLi('balances', sc.b, sc.bt); stepLi('month', sc.m, sc.mt);
    const pl = root.querySelector('.ci-plan-line'); if(pl) pl.textContent = (c.cashflowMonths || {})[cur()] ? planLine(summaryData(c)) : 'The month is not entered yet.';
    const ml = root.querySelector('.ci-mvl'); if(ml) ml.innerHTML = mvs.slice(0, 3).map(m=> '<li><span>' + esc(m.n) + '</span><b class="num ' + (m.d > 0 ? 'up' : 'dn') + '">' + signed(Math.round(m.d)) + '</b></li>').join('') || '<li class="is-none">Nothing has moved yet.</li>';
    paintCmp(); paintSection();
  }

  /* ---------- row rendering ---------- */
  const TICK = '<svg class="ci-tk" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  /* The extra detail behind a row's "i": last month, price per share, an engine top-up. Never under the name. */
  function infoLines(c, row, i){
    const L = ['<b class="ci-pn">' + esc(row.label) + '</b>'];
    if(row.kind === 'cf'){
      L.push('Planned ' + gbp(i.planned)); if(i.last != null) L.push('Last month ' + gbp(i.last));
      if(row.code === 'es') L.push('Bills and costs you cannot skip: housing, utilities, food, transport, insurance, minimum debt payments.');
      if(row.code === 'li') L.push('What you choose to spend on: eating out, subscriptions, holidays, shopping, gifts.');
      return L;
    }
    if(i.last != null) L.push('Last month ' + (row.kind === 'units' ? shares(i.last) : gbp(i.last)));
    if(row.kind === 'acct' && i.exp != null) L.push('Expect ' + gbp(i.exp) + ' with what you paid in');
    if(row.kind === 'units') L.push('<span class="ci-auto"></span>');
    if(row.kind === 'acct' && i.top) L.push('<b class="ci-topline">Includes ' + gbp(i.top.amount) + ' added on ' + longDay(i.top.date) + '</b>');
    return L;
  }
  /* Cash accounts take money paid in as well as a new balance: "+500" adds to the balance and logs it as paid in. */
  const unitHtml = n=> num(n, 4) + ' <small class="ci-u">' + (Number(n) === 1 ? 'share' : 'shares') + '</small>';
  function rowHtml(c, row){
    const i = infoOf(c, row), id = 'ci-in-' + row.key.replace(/[^a-z0-9]/gi, '');
    const isU = row.kind === 'units', isCf = row.kind === 'cf';
    const val = i.prefill, suffix = isU ? '<span class="ci-sfx" aria-hidden="true">shares</span>' : '';
    const lines = infoLines(c, row, i), top = row.kind === 'acct' && i.top;
    const lastTxt = i.last == null ? '' : isU ? unitHtml(i.last) : esc(gbp(i.last));
    const wrap = row.head && !isCf ? headHtml(c, row.head) : '';
    return wrap + '<div class="ci-row' + (i.conf ? ' is-done' : '') + (isU ? ' is-units' : '') + (isCf ? ' is-cf' : '') + '" data-key="' + esc(row.key) + '">' +
      '<div class="ci-rl"><label for="' + id + '"><span class="ci-done" aria-hidden="true">' + TICK + '</span><span class="ci-nm">' + esc(row.label) + '</span></label>' +
      (lines.length ? '<span class="ci-ib"><button type="button" class="ci-i" aria-expanded="false" aria-label="More about ' + esc(row.label) + '"><span aria-hidden="true">i</span>' + (top ? '<i class="ci-idot"></i>' : '') + '</button>' +
        '<span class="ci-pop" role="tooltip" hidden>' + lines.map(l=> '<span>' + (l.charAt(0) === '<' ? l : esc(l)) + '</span>').join('') + (isCf ? '<button type="button" class="ci-undo ci-popundo" hidden>Undo this figure</button>' : '') + '</span></span>' : '') +
      '<span class="ci-sub">' + esc(isCf ? 'Plan ' + gbp(i.planned) + (i.last != null ? ' · Last month ' + gbp(i.last) : '') : (i.last == null ? '' : 'Last month ' + (isU ? shares(i.last) : gbp(i.last)) + (i.exp != null ? ' · expect ' + gbp(i.exp) : ''))) + '</span></div>' +
      (isCf ? '<span class="ci-col ci-plan num">' + gbp(i.planned) + '</span>' : '') +
      '<span class="ci-col ci-last num">' + lastTxt + '</span>' +
      '<div class="ci-rc"><span class="ci-box">' +
      '<input class="ci-in" id="' + id + '" type="text" inputmode="decimal" enterkeyhint="next" autocomplete="off" autocapitalize="off" spellcheck="false" data-key="' + esc(row.key) + '" value="' + esc(fmtIn(row, val)) + '">' + suffix + '</span>' +
      '</div>' +
      (isCf ? '<span class="ci-mini" aria-hidden="true"><i class="ci-mf"></i><u class="ci-mpl"></u></span>' : '') +
      '<span class="ci-delta num" aria-live="polite"></span>' +
      '<div class="ci-act"><button type="button" class="ci-circ" data-key="' + esc(row.key) + '" aria-label="Same" aria-pressed="false">' + TICK + '</button><button type="button" class="ci-same" data-key="' + esc(row.key) + '">' + TICK + '<span>Same</span></button>' +
      '<span class="ci-rs"><span class="ci-state wl-upd-state" aria-live="polite"></span><button type="button" class="ci-undo" hidden>Undo</button></span></div>' +
      '<p class="ci-bad" role="alert" hidden></p><p class="ci-typo" role="status" hidden></p></div>';
  }
  const CHEV = '<svg class="ci-gchev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
  function headHtml(c, h){
    if(h.debts) return '<button type="button" class="ci-gh" data-g="debts" aria-expanded="true"><span class="ci-gn"><i class="ci-dot" style="background:var(--w-warn)"></i>Debts</span><span class="ci-gc"></span>' + CHEV + '</button>';
    const a = (c.accounts || []).find(x=> x.id === h.accId) || {};
    const dot = ({pension: 'pension', isa: 'isa', lisa: 'lisa', cash_lisa: 'lisa', gia: 'gia', crypto: 'gia', cash: 'cash', cash_isa: 'cash'})[a.type] || 'cash';
    return '<button type="button" class="ci-gh" data-g="' + esc(h.accId) + '" aria-expanded="true"><span class="ci-gn"><i class="ci-dot" style="background:var(--w-acc-' + dot + ')"></i>' + esc(h.t) + '</span><span class="ci-gc"></span>' + CHEV + '</button>';
  }
  function accountValue(c, id){
    const a = (c.accounts || []).find(x=> x.id === id) || {};
    return TEI.calc.accountHasHoldings(c, id) ? TEI.calc.holdingsTotalForAccount(c, id) + (Number(a.cashBalance) || 0) : Number(a.value) || 0;
  }

  /* Change and notes under a row, from what is typed or saved. */
  function paintRow(row, typed){
    const c = client(), el = $('ciFlow').querySelector('.ci-row[data-key="' + CSS.escape(row.key) + '"]'); if(!el) return;
    const i = infoOf(c, row), inp = el.querySelector('.ci-in');
    const v = typed != null ? typed : (i.conf ? i.saved : null);
    const base = i.last;
    const delta = el.querySelector('.ci-delta'), typo = el.querySelector('.ci-typo');
    if(v != null && !isNaN(v) && base != null){
      const d = v - base;
      if(row.kind === 'units'){
        delta.innerHTML = d === 0 ? '' : (d > 0 ? '+' : '-') + num(Math.abs(d), 4) + ' <small class="ci-u">' + (Math.abs(d) === 1 ? 'share' : 'shares') + '</small>' + (i.ps ? ' · ' + esc(signed(Math.round(d * i.ps))) : '');
      } else delta.textContent = Math.round(d) === 0 ? '' : signed(Math.round(d));
      delta.className = 'ci-delta num ' + (d > 0 ? 'up' : d < 0 ? 'dn' : '');
    } else { delta.textContent = ''; delta.className = 'ci-delta num'; }
    if(row.kind === 'cf'){
      if(v != null && !isNaN(v)){ const d = Math.round(v - i.planned); delta.textContent = d === 0 ? 'On plan' : gbp(Math.abs(d)) + (d > 0 ? ' over plan' : ' under plan'); delta.className = 'ci-delta num'; }
    }
    el.classList.toggle('has-delta', !!delta.textContent.trim());
    // Typo check: more than 25% and more than £1,000 from last month (share counts: more than 25%).
    let show = false;
    if(v != null && !isNaN(v) && base != null && base !== 0){
      const d = Math.abs(v - base);
      show = d / Math.abs(base) > TYPO_PCT && (row.kind === 'units' || d > TYPO_GBP);
    }
    typo.hidden = !show;
    if(show) typo.textContent = 'Is that right? Last month was ' + (row.kind === 'units' ? shares(base) : gbp(base)) + '.';
    el.classList.toggle('is-done', i.conf && typed == null);
    if(row.kind === 'units'){
      const h = holdingOf(c, row.id), ps = i.ps, auto = el.querySelector('.ci-auto') || document.createElement('i'), n = typed != null && !isNaN(typed) ? typed : (Number(h.units) || 0);
      auto.textContent = ps ? 'Priced automatically · ' + gbp2(ps) + ' a share · ' + gbp(n * ps) : 'Priced automatically · price to follow';
    }
    if(row.kind === 'cf'){
      const mf = el.querySelector('.ci-mf'), mp = el.querySelector('.ci-mpl');
      const vv = v != null && !isNaN(v) ? v : i.prefill, mx = Math.max(i.planned, vv, 1) * 1.08;
      if(mf){ mf.style.width = (vv / mx * 100) + '%'; mp.style.left = (i.planned / mx * 100) + '%'; }
    }
    el.querySelectorAll('.ci-undo').forEach(u=>{ u.hidden = !(S.undo && S.undo[row.key]); });
    const circ = el.querySelector('.ci-circ');
    if(circ){ const done = el.classList.contains('is-done'); circ.setAttribute('aria-pressed', done ? 'true' : 'false'); circ.setAttribute('aria-label', done ? 'Undo' : 'Same'); circ.disabled = done && !(S.undo && S.undo[row.key]); }
    syncAct(el); groupCounts();
    // Total next to the account name.
  }
  /* The action cell shows Same until the row has a state (Saving, Saved, Not saved) or an Undo. */
  function syncAct(el){
    const st = el.querySelector('.ci-state'), un = el.querySelector('.ci-rs .ci-undo');
    el.classList.toggle('has-state', !!st.textContent.trim() || !un.hidden);
  }
  function setState(row, kind, text){
    const el = $('ciFlow').querySelector('.ci-row[data-key="' + CSS.escape(row.key) + '"] .ci-state'); if(!el) return;
    el.className = 'ci-state wl-upd-state' + (kind ? ' ' + kind : '');
    const rowEl = el.closest('.ci-row'), bad = rowEl.querySelector('.ci-bad');
    if(kind === 'bad'){ el.textContent = ''; bad.innerHTML = '<button type="button" class="ci-retry" data-key="' + esc(row.key) + '">' + esc(text) + '</button>'; bad.hidden = false; }
    else { el.textContent = text || ''; bad.hidden = true; bad.textContent = ''; }
    syncAct(rowEl);
  }

  /* ---------- saving one row ---------- */
  function rowByKey(key){ return (S.rows || []).find(r=> r.key === key); }
  function previewFor(c, row, v){
    if(isNaN(v)) return 0;
    if(row.kind === 'acct'){ const a = (c.accounts || []).find(x=> x.id === row.id), cm = (c.months[cur()] || {})[row.id], now = cm != null ? Number(cm) : (Number(a && a.value) || 0); return v - now; }
    if(row.kind === 'hold'){ const h = holdingOf(c, row.id); return v - (Number(h.value) || 0); }
    if(row.kind === 'units'){ const h = holdingOf(c, row.id), ps = perShare(h); return ps ? (v - (Number(h.units) || 0)) * ps : 0; }
    if(row.kind === 'debt'){ const l = debtOf(c, row.id); return -(v - (Number(l.balance) || 0)); }
    if(row.kind === 'cashbal'){ const a = (c.accounts || []).find(x=> x.id === row.id) || {}; return v - (Number(a.cashBalance) || 0); }
    return 0;
  }
  /* A check-in for the cycle that just closed saves today's figures. If the new cycle already holds an
     unconfirmed copy of the old balance, bring it up to date so net worth is not left on the old number. */
  async function refreshLater(c, row, v){
    const key = cur(), nowKey = D.currentMonthKey(); if(key >= nowKey) return;
    if(row.kind === 'acct'){
      const has = ((c.months || {})[nowKey] || {})[row.id] != null, carried = (((c.monthsMeta || {})[nowKey] || {})[row.id]) === true;
      if(has && carried) await TEI.update.persistAccountBalances(c, nowKey, [{id: row.id, v, carriedForward: true}]);
    } else {
      const has = ((c.holdingsMonths || {})[nowKey] || {})[row.id] != null, carried = (((c.holdingsMonthsMeta || {})[nowKey] || {})[row.id]) === true;
      if(has && carried) await TEI.update.persistHoldingValues(c, nowKey, [{id: row.id, v, carriedForward: true}], true);
    }
  }
  async function persist(c, row, v, restore){
    const key = cur();
    if(row.kind === 'acct'){
      await TEI.update.persistAccountBalances(c, key, [{id: row.id, v, carriedForward: restore ? restore.carried : false}]);
      await refreshLater(c, row, v);
    } else if(row.kind === 'hold'){
      const h = holdingOf(c, row.id), acc = (c.accounts || []).find(a=> a.id === h.accountId);
      await TEI.update.persistHoldingValues(c, key, [{id: row.id, v, carriedForward: restore ? restore.carried : false}], true);
      await refreshLater(c, row, v);
      // A fund in an account that is not manually priced keeps its value on the holding itself.
      if(acc && !acc.isManualPriced && Number(h.value) !== Number(v)){
        const merged = Object.assign({}, h, {value: v}); TEI.calc.stampEdit(merged, c.meta.role);
        await TEI.wealthOS.saveHolding(h.accountId, h.id, merged); Object.assign(h, merged);
      }
      TEI.calc.syncAccountValueFromHoldings(c, row.accId);
    } else if(row.kind === 'units'){
      const h = holdingOf(c, row.id), ps = perShare(h), merged = Object.assign({}, h, {units: v});
      if(ps){
        merged.value = Math.round(v * ps * 100) / 100;
        if(h.avgOpen != null && h.lastPrice > 0){ merged.costBasis = h.avgOpen * (ps / h.lastPrice) * v; }
      }
      TEI.calc.stampEdit(merged, c.meta.role);
      await TEI.wealthOS.saveHolding(h.accountId, h.id, merged);
      Object.assign(h, merged);
      TEI.calc.seedMonthlyValue(c.holdingsMonths, key, h.id, h.value);
      TEI.calc.syncAccountValueFromHoldings(c, row.accId);
    } else if(row.kind === 'debt'){
      const l = debtOf(c, row.id), merged = Object.assign({}, l, {balance: v});
      await TEI.wealthOS.saveWealthLiability(c.meta.clientId, l.id, merged);
      Object.assign(l, merged);
    } else if(row.kind === 'cf'){
      await saveCf(c, row.code, v);
    } else if(row.kind === 'cashbal'){
      const a = (c.accounts || []).find(x=> x.id === row.id), merged = Object.assign({}, a, {cashBalance: v});
      merged.value = TEI.calc.holdingsTotalForAccount(c, a.id) + v; TEI.calc.stampEdit(merged, c.meta.role);
      await TEI.wealthOS.saveAccount(c.meta.clientId, a.id, merged); Object.assign(a, merged);
      TEI.calc.syncAccountValueFromHoldings(c, row.accId);
    } else if(row.kind === 'dep'){
      const a = (c.accounts || []).find(x=> x.id === row.id), prev = depGet(c, row.id) || {};
      const rel = TEI.calc.isReliefEligible(a) ? Math.round(v * TEI.calc.RELIEF_RATE * 100) / 100 : null;
      const sac = prev.sacrificeAmount != null ? prev.sacrificeAmount : null;
      await TEI.wealthOS.saveAccountDeposit(row.id, key, v, sac, rel, c.meta.role);
      c.contribLog = c.contribLog || {}; c.contribLog[key] = Object.assign({}, c.contribLog[key] || {});
      c.contribLog[key][row.id] = Object.assign({}, prev, {amount: v, sacrificeAmount: sac, reliefAmount: rel});
    } else if(row.kind === 'sac'){
      const prev = depGet(c, row.accId) || {}, amt = Number(prev.amount) || 0, rel = prev.reliefAmount != null ? prev.reliefAmount : null;
      await TEI.wealthOS.saveAccountDeposit(row.accId, key, amt, v, rel, c.meta.role);
      c.contribLog = c.contribLog || {}; c.contribLog[key] = Object.assign({}, c.contribLog[key] || {});
      c.contribLog[key][row.accId] = Object.assign({}, prev, {amount: amt, sacrificeAmount: v, reliefAmount: rel});
    } else if(row.kind === 'out'){
      const prev = depGet(c, row.accId) || {}, amt = Number(prev.amount) || 0;
      const m = outLocal(); m[row.accId] = v; lsSet(outKey(), JSON.stringify(m));
      try{
        await TEI.wealthOS.saveAccountDeposit(row.accId, key, amt, prev.sacrificeAmount != null ? prev.sacrificeAmount : null, prev.reliefAmount != null ? prev.reliefAmount : null, c.meta.role, v);
      }catch(e){
        if(!/withdrawn_amount|column|schema cache/i.test(String(e && (e.message || e.details || e.code)))) throw e;
        console.warn('Wealth OS: taken-out figure kept on this device until migration 030 is applied');
      }
      c.contribLog = c.contribLog || {}; c.contribLog[key] = Object.assign({}, c.contribLog[key] || {});
      c.contribLog[key][row.accId] = Object.assign({}, prev, {amount: amt, withdrawnAmount: v});
    }
  }
  function commit(row, opts){
    opts = opts || {};
    const c = client(), el = $('ciFlow').querySelector('.ci-row[data-key="' + CSS.escape(row.key) + '"]'); if(!el) return Promise.resolve(false);
    const inp = el.querySelector('.ci-in'), i = infoOf(c, row);
    const raw = String(inp.value).trim(), adding = !opts.restore && !opts.same && row.kind === 'acct' && raw.charAt(0) === '+';
    let addAmt = 0;
    if(adding && raw.length === 1){ inp.value = fmtIn(row, i.prefill); return Promise.resolve(false); }
    let v = opts.restore ? opts._v : opts.same ? (i.exp != null ? i.exp : i.last) : adding ? NaN : parseAmount(inp.value);
    if(adding){
      addAmt = parseAmount(raw.slice(1));
      if(!isNaN(addAmt) && addAmt > 0){ v = Math.round(((i.conf ? Number(i.saved) : (i.last != null ? i.last : Number(i.prefill) || 0)) + addAmt) * 100) / 100; }
      else addAmt = 0;
    }
    if(opts.same && v == null) v = i.prefill;
    if(v == null || isNaN(v)){
      if(!String(inp.value).trim()) inp.value = fmtIn(row, i.prefill);
      else setState(row, 'bad', 'Not saved. Try again.');
      return Promise.resolve(false);
    }
    if(v < 0) v = 0;
    inp.value = fmtIn(row, v);
    if(!opts.force && ((i.conf && Number(i.saved) === v) || S.last[row.key] === v)){ delete S.prev[row.key]; delete S.cfp[row.key]; paintRow(row); paintWatch(); if(i.conf && Number(i.saved) === v && !$('ciFlow').querySelector('.ci-row[data-key="' + CSS.escape(row.key) + '"] .ci-state').textContent) setState(row, 'ok', 'Saved'); return Promise.resolve(true); }
    S.last[row.key] = opts.restore ? undefined : v;
    if(row.kind === 'cf') S.cfp[row.key] = v; else S.prev[row.key] = previewFor(c, row, v);
    paintRow(row, v); paintWatch();
    // What it held when the flow opened, for Undo (the first save only).
    if(!S.undo[row.key] && !opts.restore) S.undo[row.key] = origOf(c, row);
    setState(row, '', 'Saving');
    S.queue = S.queue.then(async ()=>{
      try{
        await persist(c, row, v, opts.restore);
        if(addAmt > 0) await logDeposit(c, row, addAmt);
        if(opts.restore && S.dep[row.key]){ await restoreDeposit(c, row); }
        if(row.kind === 'units') markDone('units', row.id);
        if(row.kind === 'debt') markDone('debts', row.id);
        if(row.kind === 'dep') markDone('dep', row.id);
        if(row.kind === 'cashbal') markDone('cb', row.id);
        if(row.kind === 'sac') markDone('sac', row.id);
        if(row.kind === 'out') markDone('out', row.id);
        delete S.prev[row.key]; delete S.cfp[row.key]; S.dirty = true;
        if(opts.restore){
          delete S.undo[row.key];
          if(!opts.restore.conf){ if(row.kind === 'units') unmarkDone('units', row.id); if(row.kind === 'debt') unmarkDone('debts', row.id); if(row.kind === 'dep') unmarkDone('dep', row.id); if(row.kind === 'cashbal') unmarkDone('cb', row.id); if(row.kind === 'sac') unmarkDone('sac', row.id); if(row.kind === 'out') unmarkDone('out', row.id); if(row.kind === 'cf') unmarkDone('cf', row.code); }
        }
        setState(row, 'ok', opts.restore ? 'Put back' : 'Saved');
        if(opts.restore){ inp.value = fmtIn(row, v); }
        paintRow(row); paintWatch(); saveProgress();
        return true;
      }catch(err){
        console.error('Wealth OS: check-in save failed', err);
        delete S.last[row.key]; if(!opts.restore) delete S.undo[row.key];
        paintRow(row, v);
        setState(row, 'bad', 'Not saved. Try again.'); return false;
      }
    });
    return S.queue;
  }
  function origOf(c, row){
    const i = infoOf(c, row);
    if(row.kind === 'acct') return {v: (c.months[cur()] || {})[row.id] != null ? Number((c.months[cur()] || {})[row.id]) : (i.last != null ? i.last : 0), carried: !i.conf};
    if(row.kind === 'hold') return {v: (c.holdingsMonths[cur()] || {})[row.id] != null ? Number(c.holdingsMonths[cur()][row.id]) : (i.last != null ? i.last : Number((holdingOf(c, row.id) || {}).value) || 0), carried: !i.conf};
    if(row.kind === 'units') return {v: Number((holdingOf(c, row.id) || {}).units) || 0, carried: !i.conf, conf: i.conf};
    if(row.kind === 'debt') return {v: Number((debtOf(c, row.id) || {}).balance) || 0, carried: !i.conf, conf: i.conf};
    if(row.kind === 'dep'){ const e = depGet(c, row.id); return {v: e ? Number(e.amount) || 0 : 0, carried: !i.conf, conf: i.conf}; }
    if(row.kind === 'cashbal'){ const a = (c.accounts || []).find(x=> x.id === row.id) || {}; return {v: Number(a.cashBalance) || 0, carried: !i.conf, conf: i.conf}; }
    if(row.kind === 'sac'){ const e = depGet(c, row.accId); return {v: e && e.sacrificeAmount != null ? Number(e.sacrificeAmount) || 0 : 0, carried: !i.conf, conf: i.conf}; }
    if(row.kind === 'out'){ return {v: outGet(c, row.accId) || 0, carried: !i.conf, conf: i.conf}; }
    return {v: i.conf ? i.saved : i.prefill, carried: !i.conf, conf: i.conf};
  }
  /* Money added to a cash account counts as paid in this month (the same deposits log as Settings > Accounts). */
  async function logDeposit(c, row, amt){
    const key = cur(), prev = ((c.contribLog || {})[key] || {})[row.id] || {};
    const total = Math.round(((Number(prev.amount) || 0) + amt) * 100) / 100;
    await TEI.wealthOS.saveAccountDeposit(row.id, key, total, prev.sacrificeAmount != null ? prev.sacrificeAmount : null, prev.reliefAmount != null ? prev.reliefAmount : null, c.meta.role);
    c.contribLog = c.contribLog || {}; c.contribLog[key] = Object.assign({}, c.contribLog[key] || {});
    c.contribLog[key][row.id] = Object.assign({}, prev, {amount: total, sacrificeAmount: prev.sacrificeAmount != null ? prev.sacrificeAmount : null, reliefAmount: prev.reliefAmount != null ? prev.reliefAmount : null});
    if(!S.dep[row.key]) S.dep[row.key] = {prev: prev.amount != null ? Number(prev.amount) : null, sac: prev.sacrificeAmount != null ? prev.sacrificeAmount : null, rel: prev.reliefAmount != null ? prev.reliefAmount : null};
  }
  async function restoreDeposit(c, row){
    const d = S.dep[row.key], key = cur(); delete S.dep[row.key];
    await TEI.wealthOS.saveAccountDeposit(row.id, key, d.prev != null ? d.prev : 0, d.sac, d.rel, c.meta.role);
    c.contribLog = c.contribLog || {}; c.contribLog[key] = Object.assign({}, c.contribLog[key] || {});
    c.contribLog[key][row.id] = {amount: d.prev != null ? d.prev : 0, sacrificeAmount: d.sac, reliefAmount: d.rel};
  }
  function undo(row){
    const o = S.undo[row.key]; if(!o) return;
    commit(row, {restore: {carried: o.carried, conf: o.conf != null ? o.conf : !o.carried}, force: true, _v: o.v});
  }

  /* ---------- views ---------- */
  function railHtml(c){
    return '<ol class="ci-rail" aria-label="Steps">' + stepsFor(c).map(([id, name], n)=>
      '<li><button type="button" class="ci-stp" data-step="' + id + '"' + (S.step === id ? ' aria-current="step"' : '') + '><i class="num">' + (n + 1) + '</i><span>' + name + '</span></button></li>').join('') + '</ol>';
  }
  function watchHtml(c, coach){
    return '<div class="ci-watch" aria-label="Where this month stands"><p class="ci-mo">' + esc(monthTitle(cur())) + '</p><button type="button" class="ci-hi" aria-label="More about this month"><span aria-hidden="true">i</span></button>' +
      '<p class="ci-nwrow"><span class="ci-nw num fig" data-to="0">£0</span></p>' +
      '<div class="ci-sparkwrap"><svg class="ci-spark" viewBox="0 0 200 56" preserveAspectRatio="none" aria-hidden="true"><path class="ci-sa" d=""/><path class="ci-sl" d=""/></svg><i class="ci-spdot"></i></div>' +
      '<div class="ci-sparkx" aria-hidden="true"><span class="ci-sx0"></span><span>Now</span></div>' +
      '<p class="ci-chg-since num"></p>' +
      '<div class="ci-split"><div><b class="num ci-paid"></b><span>paid in</span></div><div><b class="num ci-mkt"></b><span>market movement</span></div></div>' +
      '<p class="ci-prog"></p><span class="ci-bar" aria-hidden="true"><i></i></span>' +
      '<ul class="ci-stl"><li data-s="balances"><span>Balances</span><b class="num"></b></li><li data-s="month"><span>Your month</span><b class="num"></b></li></ul>' +
      '<p class="ci-plan-line"></p>' +
      '<div class="ci-mvw"><p class="ci-lab">Biggest moves</p><ul class="ci-mvl"></ul></div><p class="ci-big"></p>' +
      (coach ? notesHtml('ciNotesSide') : '') + '</div>';
  }
  function notesHtml(id, grown){
    return '<div class="ci-notes' + (grown ? ' is-wide' : '') + '"><div class="ci-nh"><label for="' + id + '">Notes</label><span class="ci-ds" aria-live="polite"></span></div>' +
      '<textarea id="' + id + '" class="ci-ta" rows="4" spellcheck="true" placeholder="Typed as we talk."></textarea></div>';
  }
  function build(){
    let el = $('ciFlow');
    if(el) return el;
    el = document.createElement('div');
    el.id = 'ciFlow'; el.className = 'ci'; el.hidden = true;
    // Step headings in the house sans (default) or a serif italic, to compare: ?serif=on|off, remembered on the device.
    const sf = new URLSearchParams(location.search).get('serif'); if(sf) lsSet('tei-ci-serif', sf === 'on' ? 'on' : 'off');
    el.dataset.serif = lsGet('tei-ci-serif') === 'on' ? 'on' : 'off';
    // The phone's row control: one round tick (default) or text actions, to compare: ?ctl=round|text.
    const ct = new URLSearchParams(location.search).get('ctl'); if(ct) lsSet('tei-ci-ctl', ct === 'round' ? 'round' : 'text');
    el.dataset.ctl = lsGet('tei-ci-ctl') === 'text' ? 'text' : 'round';
    // Phone Balances as flat sections on the sheet (default) or one card per account, to compare: ?cards=flat|cards.
    const cd = new URLSearchParams(location.search).get('cards'); if(cd) lsSet('tei-ci-cards', cd === 'cards' ? 'cards' : 'flat');
    el.dataset.cards = lsGet('tei-ci-cards') === 'flat' ? 'flat' : 'cards';
    // The design reset (one family, five sizes, three surfaces, one accent) or the previous look, to compare: ?look=spec|current.
    const lk = new URLSearchParams(location.search).get('look'); if(lk) lsSet('tei-ci-look', lk === 'current' ? 'current' : 'spec');
    el.dataset.look = lsGet('tei-ci-look') === 'current' ? 'current' : 'spec';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'ciTitle');
    el.innerHTML = '<header class="ci-top"><h2 id="ciTitle" class="ci-title">Monthly check-in</h2><div class="ci-railwrap"></div>' +
      '<div class="ci-acts"><button type="button" class="ci-notesbtn" id="ciNotesBtn" hidden>Notes</button>' +
      '<button type="button" class="ci-x" id="ciClose" aria-label="Close the check-in"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg></button></div><span class="ci-hline" aria-hidden="true"><i></i></span></header>' +
      '<div class="ci-strip"><span class="ci-nw num fig" data-to="0">£0</span><span class="ci-chg-short num"></span></div>' +
      '<div class="ci-body" id="ciBody"><aside class="ci-side"><div class="ci-sidein"></div></aside><main class="ci-main" id="ciMain"></main></div>' +
      '<footer class="ci-foot"><nav class="ci-stepnav" aria-label="Steps"></nav><div class="ci-footin"><span class="ci-fl"></span><span class="ci-err" role="alert" hidden></span><button type="button" class="hm-btn hm-btn-primary ci-next" id="ciNext"></button></div></footer>' +
      '<div class="ci-sheet" id="ciInfoSheet" hidden><div class="ci-sheetin" role="dialog" aria-label="This month"><div class="ci-sh-h"><b>This month</b><button type="button" class="ci-x" id="ciInfoClose" aria-label="Close the detail"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg></button></div>' +
      '<div class="ci-infobody"><p class="ci-chg-since num"></p><div class="ci-split"><div><b class="num ci-paid"></b><span>paid in</span></div><div><b class="num ci-mkt"></b><span>market movement</span></div></div>' +
      '<ul class="ci-stl"><li data-s="balances"><span>Balances</span><b class="num"></b></li><li data-s="month"><span>Your month</span><b class="num"></b></li></ul><p class="ci-plan-line"></p>' +
      '<div class="ci-mvw"><p class="ci-lab">Biggest moves</p><ul class="ci-mvl"></ul></div></div></div></div>' +
      '<div class="ci-sheet" id="ciSheet" hidden><div class="ci-sheetin" role="dialog" aria-label="Meeting notes"><div class="ci-sh-h"><b>Notes</b><button type="button" class="ci-x" id="ciSheetClose" aria-label="Close the notes">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg></button></div><div class="ci-sheetbody"></div></div></div>' +
      '<div class="ci-sheet" id="ciHold" hidden><div class="ci-sheetin" role="dialog" aria-label="Add a holding"><div class="ci-sh-h"><b id="ciHoldTitle">Add a holding</b><button type="button" class="ci-x" id="ciHoldClose" aria-label="Close without adding">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6l-12 12"/><path d="M6 6l12 12"/></svg></button></div><div class="ci-sheetbody ci-hold">' +
      '<label class="ci-hf" for="ciHoldName"><span>Name</span><input id="ciHoldName" type="text" autocomplete="off" placeholder="e.g. Vanguard FTSE All-World"></label>' +
      '<label class="ci-hf" for="ciHoldPricing"><span>How is it priced?</span><select id="ciHoldPricing"><option value="manual">I will enter its value</option><option value="auto_us">Priced automatically (US shares)</option></select></label>' +
      '<label class="ci-hf" id="ciHoldTickerF" for="ciHoldTicker" hidden><span>US ticker</span><input id="ciHoldTicker" type="text" autocomplete="off" autocapitalize="characters" placeholder="e.g. AAPL"></label>' +
      '<label class="ci-hf" id="ciHoldUnitsF" for="ciHoldUnits" hidden><span>Shares held</span><input id="ciHoldUnits" type="text" inputmode="decimal" autocomplete="off" placeholder="0"></label>' +
      '<label class="ci-hf" id="ciHoldValueF" for="ciHoldValue"><span>Worth today</span><input id="ciHoldValue" type="text" inputmode="decimal" autocomplete="off" placeholder="£0"></label>' +
      '<p class="ci-note ci-holdmsg" id="ciHoldMsg" role="alert"></p>' +
      '<div class="ci-holdacts"><button type="button" class="ci-btn2" id="ciHoldCancel">Cancel</button><button type="button" class="hm-btn hm-btn-primary" id="ciHoldSave">Add holding</button></div>' +
      '</div></div></div>';
    const sc = document.createElement('div'); sc.id = 'ciScrim'; sc.className = 'ci-scrim'; sc.hidden = true;
    $('clientApp').appendChild(sc);
    $('clientApp').appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', onInput);
    el.addEventListener('change', onChange);
    el.addEventListener('focusin', onFocusIn);
    return el;
  }

  function render(){
    const c = client(), el = $('ciFlow'); if(!c || !el) return;
    S.rows = buildRows(c).concat(depRows(c), cashRows(c), sacRows(c), outRows(c));
    const steps = stepsFor(c); if(S.step !== 'intro' && !steps.some(x=> x[0] === S.step)) S.step = 'month';
    el.querySelector('.ci-railwrap').innerHTML = railHtml(c);
    // Phones: the steps live at the bottom, above the Next button (three tappable segments).
    const cur0 = steps.findIndex(x=> x[0] === S.step);
    el.querySelector('.ci-stepnav').innerHTML = steps.map(([id, name], n)=>
      '<button type="button" class="ci-sn' + (n < cur0 ? ' is-past' : '') + '" data-step="' + id + '"' + (S.step === id ? ' aria-current="step"' : '') + '><i></i><span>' + (SHORT[id] || name) + '</span></button>').join('');
    const coach = isCoach(c);
    const sidein = el.querySelector('.ci-sidein');
    sidein.innerHTML = watchHtml(c, coach);
    el.dataset.view = S.step;
    $('ciNotesBtn').hidden = !coach;
    el.querySelector('.ci-sheetbody').innerHTML = coach ? notesHtml('ciNotesSheet') : '';
    el.classList.toggle('is-coach', coach);
    const main = $('ciMain');
    if(S.step === 'intro') main.innerHTML = introHtml(c);
    else if(S.step === 'month') main.innerHTML = monthHtml(c);
    else if(S.step === 'reflect') main.innerHTML = reflectHtml(c);
    else if(S.step === 'summary') main.innerHTML = summaryHtml(c);
    else main.innerHTML = sectionHtml(c, S.step);
    main.dataset.view = S.step;
    footer(c);
    if(S.step !== 'month' && S.step !== 'summary' && S.step !== 'intro' && S.step !== 'reflect') applyGroups();
    watchStrip();
    if(coach) loadDraft();
    S.rows.forEach(r=> paintRow(r));
    if(S.step === 'month') cfRows(c).forEach(r=> paintRow(r));
    if(S.step === 'summary') wireSummary(c);
    if(S.step === 'reflect') wireReflect();
    paintWatch();
    V.bindInfo && V.bindInfo(main);
  }
  function footer(c){
    const next = $('ciNext'), fl = el$('.ci-fl');
    if(S.step === 'intro'){ next.textContent = 'Start'; fl.innerHTML = ''; next.disabled = false; const e0 = el$('.ci-err'); e0.hidden = true; e0.textContent = ''; return; }
    const steps = stepsFor(c), i = steps.findIndex(x=> x[0] === S.step), prev = steps[i - 1], nxt = steps[i + 1];
    next.textContent = nxt ? 'Next: ' + nxt[1].toLowerCase() : 'Finish';
    fl.innerHTML = prev ? '<button type="button" class="ci-btn2" data-step="' + prev[0] + '">Back</button>' : '';
    next.disabled = false;
    const err = el$('.ci-err'); err.hidden = true; err.textContent = '';
  }
  const el$ = s=> $('ciFlow').querySelector(s);

  /* A step heading. On phones the line under it (and the price time) sits behind an "i" next to the heading. */
  function headHtml2(title, intro, extra){
    const lines = [intro].concat(extra ? [extra] : []).filter(Boolean);
    return '<div class="ci-hd"><h2 class="ci-h">' + esc(title) + '</h2><span class="ci-ib ci-hib"><button type="button" class="ci-i" aria-expanded="false" aria-label="About ' + esc(title) + '"><span aria-hidden="true">i</span></button>' +
      '<span class="ci-pop" role="tooltip" hidden>' + lines.map(l=> '<span>' + esc(l) + '</span>').join('') + '</span></span></div>';
  }
  const SEC_TITLE = {cash: 'What is in your cash?', invest: 'What are they worth now?', debts: 'What do you owe?'};
  function listHtml(c, rows){
    let h = '<div class="ci-colhead" aria-hidden="true"><span></span><span>Last month</span><span>This month</span><span>Change</span><span></span></div><div class="ci-list">', open = false;
    rows.forEach(r=>{
      if(r.head){ if(open) h += '</div>'; h += '<div class="ci-grp" data-g="' + esc(r.head.debts ? 'debts' : r.head.accId) + '">'; open = true; }
      else if(!open || r.kind === 'acct'){ if(open) h += '</div>'; h += '<div class="ci-grp">'; open = true; }
      h += rowHtml(c, r);
      if(r.kind === 'cashbal' && rows.some(x=> x.kind === 'units' && x.accId === r.accId)) h += '<p class="ci-flag" data-flag="' + esc(r.accId) + '" role="status" hidden></p>';
      if(r.kind === 'cashbal') h += '<p class="ci-addh"><button type="button" class="ci-linkbtn" data-add-holding="' + esc(r.accId) + '">Add a holding</button></p>';
      if(r.kind === 'acct' && isCash(c, r)) h += '<p class="ci-flag ci-cashhint" data-hint="' + esc(r.accId) + '" role="status" hidden></p>';
    });
    if(open) h += '</div>';
    return h + '</div>';
  }
  /* One quiz section: a question, one line on what to expect, the rows, then what the section added up to. */
  function sectionHtml(c, sec){
    const rows = secRows(c, sec);
    const priced = sec === 'invest' && rows.some(r=> r.kind === 'units') ? '<p class="ci-note ci-priced">' + esc(TEI.calc.usPricesAsOfText(c)) + '</p>' : '';
    return '<div class="ci-hd"><h2 class="ci-h">' + esc(SEC_TITLE[sec]) + '</h2></div><p class="ci-say" id="ciSay"></p>' + listHtml(c, rows) + priced +
      '<p class="ci-sameall"><button type="button" class="ci-linkbtn" data-same-all>Same for all</button></p>' +
      (sec === 'debts' ? '<p class="ci-sameall"><button type="button" class="ci-linkbtn" id="ciDebts">Edit debts and dividends</button></p>' : '') +
      '<div id="ciRes"></div>';
  }
  const secRows = (c, sec)=>{
    const base = S.rows.filter(r=> r.kind !== 'dep' && r.kind !== 'cashbal' && r.kind !== 'sac' && r.kind !== 'out' && secOf(c, r) === sec);
    const out = [];
    base.forEach((r, i)=>{
      out.push(r);
      if(sec === 'invest'){
        const nx = base[i + 1];
        if(!nx || nx.accId !== r.accId){ const cb = S.rows.find(x=> x.kind === 'cashbal' && x.accId === r.accId); if(cb) out.push(cb); }
      }
    });
    return out;
  };
  function secPaid(c, sec){
    const ids = {}; secRows(c, sec).forEach(r=>{ if(r.accId) ids[r.accId] = 1; });
    return Object.keys(ids).reduce((t, id)=>{ const e = depGet(c, id); return t + (e ? depTotal(e) : 0); }, 0);
  }
  function cfRows(c){
    return CF.map(([code, label, field])=> ({key: 'c:' + code, kind: 'cf', code, field, label, id: code}));
  }
  function monthHtml(c){
    const rows = cfRows(c), i = cfValues(c), u = i.th - i.es - i.li - i.we;
    const inc = mainIncome(c);
    return '<div class="ci-hd"><h2 class="ci-h">How did ' + esc(monthName(cur())) + ' go?</h2></div><p class="ci-say" id="ciSay"></p>' +
      '<div class="ci-colhead is-cf" aria-hidden="true"><span></span><span>Plan</span><span>Last month</span><span>This month</span><span>Difference</span><span></span></div>' +
      '<div class="ci-list is-cf"><div class="ci-grp">' + rows.map(r=> rowHtml(c, r)).join('') + '</div></div>' +
      '<div class="ci-pillrow"><span class="ci-pill' + (u < 0 ? ' is-over' : '') + '" id="ciUnPill"><span id="ciUnLabel">' + (u < 0 ? 'Over by' : 'Not yet allocated') + '</span><b class="num" id="ciUnalloc">' + gbp(Math.abs(u)) + '</b></span></div>' +
      '<p class="ci-note ci-defs">Essentials are the bills and costs you cannot skip. Lifestyle is what you choose to spend on. Debt repayments sit inside whichever they belong to.</p>' +
      '<h3 class="ci-h2">Where it went</h3><p class="ci-say ci-say2">Optional, but it keeps your balances honest. Salary sacrifice comes off before your take-home pay, so it is not counted against Wealth building.</p>' +
      '<div class="ci-colhead" aria-hidden="true"><span></span><span>Last month</span><span>This month</span><span>Change</span><span></span></div>' +
      '<div class="ci-list"><div class="ci-grp">' + S.rows.filter(r=> r.kind === 'dep').map(r=> rowHtml(c, r) + (S.rows.filter(x=> x.kind === 'sac' && x.accId === r.accId).map(x=> rowHtml(c, x)).join(''))).join('') + '</div></div>' +
      '<div class="ci-pillrow"><span class="ci-pill" id="ciSplitPill"><span id="ciSplitLabel">Not yet placed</span><b class="num" id="ciSplit">£0</b></span></div><p class="ci-note" id="ciSplitNote"></p>' +
      (S.rows.some(r=> r.kind === 'out') ? '<h3 class="ci-h2">Spent from savings</h3><p class="ci-say ci-say2">Optional. Money you took out of a cash account this month. The next page uses it to work out what should be in each account.</p>' +
        '<p class="ci-flag" id="ciOverHint" role="status" hidden></p>' +
        '<div class="ci-colhead" aria-hidden="true"><span></span><span>Last month</span><span>This month</span><span>Change</span><span></span></div>' +
        '<div class="ci-list"><div class="ci-grp">' + S.rows.filter(r=> r.kind === 'out').map(r=> rowHtml(c, r)).join('') + '</div></div>' : '') +
      '<div class="ci-stack"><details class="ci-card ci-pay"' + (S.payOpen ? ' open' : '') + '><summary>Pay has changed</summary>' + (inc
        ? '<div class="ci-payrow"><label for="ciPayIn">Take-home pay a month</label><span class="ci-box"><input class="ci-payin" id="ciPayIn" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="' + esc('£' + showAmount(Math.round(TEI.calc.toMonthlyAmount(inc.amount, inc.frequency)), 0)) + '"></span><em class="ci-state wl-upd-state" id="ciPayState" aria-live="polite"></em></div><p class="ci-note">This is the standing figure the plan uses. Nothing else from Settings comes in here.</p>'
        : '<p class="ci-note">No pay is set up yet. Add it in Settings, under Plan.</p>') + '</details></div>';
  }
  function introHtml(c){
    const coach = isCoach(c), fn = (c.personal && c.personal.firstName) || '', ns = c.insights && c.insights.nextBestAction;
    const names = stepsFor(c).map(x=> x[1]);
    return '<div class="ci-intro-screen"><p class="ci-greet">' + (coach ? 'Check-in with ' + esc(fn || 'your client') : fn ? 'Welcome back, ' + esc(fn) : esc(monthTitle(cur()))) + '</p>' +
      '<h2 class="ci-h">' + esc(monthName(cur())) + ' check-in</h2>' +
      '<p class="ci-say">' + (coach ? '<span class="ci-d">A short guided look at ' + esc(fn || 'the client') + "'s month, with notes at the end.</span><span class=\"ci-p\">A short, guided look at " + esc(fn || 'their') + (fn ? "'s" : '') + ' month.</span>' : '<span class="ci-d">It keeps your numbers, and your plan, up to date.</span>') + '</p>' +
      '<ol class="ci-path" aria-label="What is in the check-in">' + names.map(n=> '<li><i aria-hidden="true"></i><span>' + esc(n) + '</span></li>').join('') + '</ol>' +
      '<p class="ci-cycle">' + esc(dayMon(D.cycleRange(cur()).from) + ' to ' + dayMon(D.cycleRange(cur()).to)) + ' <button type="button" class="ci-linkbtn" data-cycle-edit>Month starts on the ' + esc(ordinal(D.monthStartDay())) + '</button></p>' +
      '<div class="ci-cycle-edit" hidden><label for="ciMsd">My month starts on day</label><select id="ciMsd">' + Array.from({length: 28}, (_, k)=> '<option value="' + (k + 1) + '"' + (k + 1 === D.monthStartDay() ? ' selected' : '') + '>' + (k + 1) + '</option>').join('') + '</select><button type="button" class="ci-linkbtn" data-cycle-save>Save</button><p class="ci-note ci-cycle-note" role="status"></p></div>' +
      (otherKey(c) ? '<p class="ci-switch"><button type="button" class="ci-linkbtn" data-switch-month="' + esc(otherKey(c)) + '">Check in for ' + esc(monthName(otherKey(c))) + ' instead</button></p>' : '') +
      '<p class="ci-hand"><b>Have to hand</b> <span class="ci-d">Your provider apps or statements, and your pay and spending for the month.</span><span class="ci-p">Your provider apps and pay figures.</span></p>' +
      (ns && ns.text ? '<blockquote class="ci-lastq"><small>' + (coach ? 'Last time' : 'Your next step') + (ns.agreedAt ? ', agreed ' + esc(longDay(ns.agreedAt)) : '') + '</small><span>' + esc(ns.text) + '</span></blockquote>' : '') +
      '<p class="ci-legal">' + esc(NOT_ADVICE) + '</p></div>';
  }
  /* The one line under each question, and what each section added up to. Descriptive, never advice. */
  function sayFor(c, sec){
    if(sec === 'month'){ const w = cfInfo(c, 'we', 'wealthBuilding'); return 'Plan was ' + gbp(w.planned) + ' into wealth.' + (w.last != null ? ' Last month ' + gbp(w.last) + '.' : ''); }
    const rows = secRows(c, sec).filter(r=> r.kind !== 'out'), paid = secPaid(c, sec);
    if(sec === 'cash'){
      const exp = rows.reduce((t, r)=>{ const i = info(c, r); return t + (i.exp != null ? i.exp : (i.last || 0)); }, 0);
      const spent = moneyOut(c);
      return paid > 0 || spent > 0 ? (paid > 0 ? gbp(paid) + ' paid in' : '') + (spent > 0 ? (paid > 0 ? ', ' : '') + gbp(spent) + ' spent' : '') + ', so about ' + gbp(exp) + ' expected.' : 'Enter what you see in each account.';
    }
    if(sec === 'invest') return paid > 0 ? gbp(paid) + ' paid in. Anything above that is growth.' : 'Enter what you see in each account and holding.';
    const tot = rows.reduce((t, r)=> t + (info(c, r).last || 0), 0);
    return rows.length + (rows.length === 1 ? ' debt, ' : ' debts, ') + gbp(tot) + ' last month.';
  }
  function resultHtml(c, sec){
    if(sec !== 'cash' && sec !== 'invest' && sec !== 'debts') return '';
    const rows = secRows(c, sec).filter(r=> r.kind !== 'out'); let chg = 0, n = 0, nowTot = 0, comparable = 0;
    rows.forEach(r=>{
      const i = info(c, r), t = i.conf ? i.saved : (S.last[r.key] != null ? S.last[r.key] : null), k = r.kind === 'units' ? (i.ps || 0) : 1;
      const last = i.last == null ? null : i.last * k, now = t == null ? null : t * k;
      if(last != null) comparable++;
      if(now != null && last != null){ chg += now - last; n++; }
      nowTot += now != null ? now : (last || 0);
    });
    if(!n) return '';
    const paid = secPaid(c, sec), up = v=> v > 0 ? ' up' : v < 0 ? ' dn' : '';
    let big = '', sub = '', bar = '', chips = [];
    if(sec === 'cash'){
      const sn = TEI.calc.safetyNet && TEI.calc.safetyNet(c);
      big = signed(Math.round(chg)); sub = paid > 0 ? gbp(paid) + ' paid in' : 'since last month';
      const took = outRows(c).reduce((t, r)=> t + (outGet(c, r.id) || 0), 0);
      chips = [[gbp(nowTot), 'in cash']].concat(took > 0 ? [[gbp(took), 'taken out']] : []).concat(sn && sn.months != null ? [[sn.months.toFixed(1) + ' months', 'safety net']] : []);
    } else if(sec === 'invest'){
      const mk = chg - paid;
      big = signed(Math.round(chg)); sub = 'this section';
      if(chg > 0 && paid > 0 && paid <= chg) bar = '<div class="ci-bar2"><i class="a" style="width:' + (paid / chg * 100) + '%"></i><i class="b" style="width:' + ((chg - paid) / chg * 100) + '%"></i></div>';
      chips = [[gbp(paid), 'paid in']].concat(n >= comparable ? [[signed(Math.round(mk)), 'market movement', up(mk)]] : []);
    } else {
      big = signed(Math.round(chg)); sub = 'owed since last month';
      chips = [[gbp(nowTot), 'owed now'], [rows.length + (rows.length === 1 ? ' debt' : ' debts'), 'tracked']];
    }
    return '<section class="ci-card is-lift ci-res" aria-live="polite"><p class="ci-rbig num' + (sec === 'debts' ? up(-chg) : up(chg)) + '">' + big + ' <span>' + esc(sub) + '</span></p>' + bar +
      '<div class="ci-split">' + chips.map(x=> '<div><b class="num' + (x[2] || '') + '">' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></div>').join('') + '</div></section>';
  }
  /* What each part of the balance sheet moved this month, for the Summary. */
  function secChange(c, sec){
    let chg = 0, n = 0;
    secRows(c, sec).forEach(r=>{
      const i = info(c, r), k = r.kind === 'units' ? (i.ps || 0) : 1, t = i.conf ? i.saved : null;
      if(t != null && i.last != null){ chg += t * k - i.last * k; n++; }
    });
    return {chg, n, paid: secPaid(c, sec)};
  }
  function paintSplit(c){
    const lab = $('ciSplitLabel'), amt = $('ciSplit'), note = $('ciSplitNote'), pl = $('ciSplitPill'); if(!amt) return;
    const v = cfValues(c); Object.keys(S.cfp).forEach(k=>{ v[k.slice(2)] = S.cfp[k]; });
    const placed = S.rows.filter(r=> r.kind === 'dep').reduce((t, r)=>{ const i = info(c, r); return t + (i.conf ? i.saved : 0); }, 0), left = Math.round(v.we - placed);
    lab.textContent = left < 0 ? 'Over by' : 'Not yet placed'; amt.textContent = gbp(Math.abs(left)); pl.classList.toggle('is-over', left < 0);
    note.textContent = left > 0 ? 'Place it and the next screens will know what to expect in each account.' : left < 0 ? 'That is more than the wealth building figure above.' : (placed > 0 ? 'All of it is placed.' : '');
  }
  /* Share counts that rose by more than the money paid into the account (and its cash) can explain. */
  function fundingGap(c, accId){
    const a = (c.accounts || []).find(x=> x.id === accId); if(!a) return null;
    const b = baseline(c); let bought = 0;
    S.rows.filter(r=> r.kind === 'units' && r.accId === accId).forEach(r=>{
      const h = holdingOf(c, r.id) || {}, ps = perShare(h), u0 = b.units[r.id], u = Number(h.units) || 0;
      if(ps && u0 != null && u > u0) bought += (u - u0) * ps;
    });
    if(bought < 1) return null;
    const e = depGet(c, accId), paid = e ? depTotal(e) : 0;
    const cash0 = b.cash && b.cash[accId] != null ? b.cash[accId] : null, dCash = cash0 == null ? 0 : (Number(a.cashBalance) || 0) - cash0;
    const funded = paid - dCash;
    if(bought <= funded + Math.max(50, bought * 0.05)) return null;
    return {bought, paid, dCash};
  }
  function paintFlags(c){
    $('ciMain').querySelectorAll('.ci-flag').forEach(el=>{
      const g = fundingGap(c, el.dataset.flag);
      if(!g){ el.hidden = true; el.textContent = ''; return; }
      const cashTxt = Math.round(g.dCash) !== 0 ? ' and its cash ' + (g.dCash > 0 ? 'rose' : 'fell') + ' by ' + gbp(Math.abs(g.dCash)) : '';
      el.innerHTML = 'Share counts are up by about ' + esc(gbp(g.bought)) + ', but ' + (g.paid > 0 ? 'only ' + esc(gbp(g.paid)) + ' was paid into this account' : 'nothing was paid into this account') + esc(cashTxt) + '. Is that right? <button type="button" class="ci-linkbtn ci-flaglink" data-go-step="month">Check what was paid in</button>';
      el.hidden = false;
    });
  }
  /* Under each cash account's taken-out row: what the balance implies, with a one-tap way to use it. */
  function paintHints(c){
    $('ciMain').querySelectorAll('[data-hint]').forEach(el=>{
      const id = el.dataset.hint, arow = S.rows.find(r=> r.kind === 'acct' && r.id === id); if(!arow){ el.hidden = true; return; }
      const i = info(c, arow), dp = depGet(c, id), paid = dp ? depTotal(dp) : 0, taken = outGet(c, id) || 0;
      if(!i.conf || i.last == null){ el.hidden = true; el.textContent = ''; return; }
      const expected = i.last + paid - taken, gap = Math.round(expected - i.saved);
      if(gap > Math.max(5, expected * 0.01)){
        el.innerHTML = esc(gbp(gap)) + ' less than expected. Was it spent? <button type="button" class="ci-linkbtn ci-flaglink" data-use-out="' + esc(id) + ':' + gap + '">Count it as spent</button>'; el.hidden = false;
      } else if(gap < -Math.max(5, expected * 0.01)){
        el.textContent = gbp(-gap) + ' more than expected, probably interest.'; el.hidden = false;
      } else { el.hidden = true; el.textContent = ''; }
    });
  }
  /* On the first page: spending above pay is the likeliest thing taken out of savings. */
  function paintOverHint(c){
    const el = $('ciOverHint'); if(!el) return;
    const v = cfValues(c); Object.keys(S.cfp).forEach(k=>{ v[k.slice(2)] = S.cfp[k]; });
    const over = Math.round(v.es + v.li + v.we - v.th), outs = S.rows.filter(r=> r.kind === 'out');
    const target = outs.find(r=> !(outGet(c, r.id) > 0)) || outs[0];
    if(over > 0 && target && !(moneyOut(c) >= over)){
      const a = (c.accounts || []).find(x=> x.id === target.accId);
      el.innerHTML = 'You are ' + esc(gbp(over)) + ' over your pay this month. Was it spent from savings? <button type="button" class="ci-linkbtn ci-flaglink" data-use-out="' + esc(target.accId) + ':' + (over - moneyOut(c)) + '">Use it for ' + esc(a ? D.acctLabel(a) : 'savings') + '</button>';
      el.hidden = false;
    } else { el.hidden = true; el.textContent = ''; }
  }
  function paintSection(){
    const c = client(); if(!c || !S.open) return;
    const say = $('ciSay'); if(say) say.textContent = sayFor(c, S.step);
    const res = $('ciRes'); if(res) res.innerHTML = resultHtml(c, S.step);
    paintSplit(c); paintFlags(c); paintHints(c); paintOverHint(c);
  }
  /* Planned against this month, one thin bar a figure: updates as you type. */
  function paintCmp(){
    const box = $('ciCmp'); if(!box) return;
    const c = client();
    box.innerHTML = CF.map(([code, label, field])=>{
      const i = cfInfo(c, code, field), v = S.cfp['c:' + code] != null ? S.cfp['c:' + code] : (i.conf ? i.saved : i.prefill);
      const max = Math.max(i.planned, v, 1) * 1.08;
      return '<div class="ci-cm"><span class="ci-cn">' + label + '</span><span class="ci-ct"><i class="ci-cf" style="width:' + (v / max * 100) + '%"></i><u class="ci-cp" style="left:' + (i.planned / max * 100) + '%" title="Plan ' + gbp(i.planned) + '"></u></span><b class="num">' + gbp(v) + '</b></div>';
    }).join('') + '<p class="ci-note">The line marks the plan.</p>';
  }
  function unalloc(){
    const c = client(), el = $('ciUnalloc'); if(!el) return;
    const v = cfValues(c);
    Object.keys(S.cfp).forEach(k=>{ v[k.slice(2)] = S.cfp[k]; });
    const u = v.th - v.es - v.li - v.we; el.textContent = gbp(Math.abs(u)); el.className = 'num';
    const lb = $('ciUnLabel'), pl = $('ciUnPill'); if(lb) lb.textContent = u < 0 ? 'Over by' : 'Not yet allocated'; if(pl) pl.classList.toggle('is-over', u < 0);
  }

  /* ---------- reflection (self check-in only) ----------
     Three optional questions. Saved on the device as typed, then on the
     check-in record when the client finishes. The coach reads it on their
     next session card. Nothing here is published to the Library or pages. */
  const REFLECT_Q = [['pleased', 'What are you pleased with this month?', 'Anything that went well, large or small.'],
    ['tougher', 'What felt tougher than you expected?', 'A bill, a habit, a decision.'],
    ['help', 'Is there anything you would like help thinking through?', 'Your coach will see this before your next session.']];
  const reflectKey = ()=> skey('reflect');
  const reflectGet = ()=> Object.assign({pleased: '', tougher: '', help: ''}, jget(lsGet, reflectKey(), {}));
  function reflectHtml(c){
    const v = reflectGet();
    return headHtml2('Reflection', 'Three optional questions. Your coach reads your answers before your next session.') +
      '<div class="ci-grid"><section class="ci-card ci-span2 ci-reflect">' + REFLECT_Q.map(q=>
        '<div class="ci-pnf"><label for="ciRf_' + q[0] + '">' + esc(q[1]) + '</label><textarea id="ciRf_' + q[0] + '" class="ci-rf" data-rf="' + q[0] + '" rows="3" maxlength="1200" spellcheck="true" placeholder="' + esc(q[2]) + '">' + esc(v[q[0]]) + '</textarea></div>').join('') +
        '<p class="ci-note">You can skip any of these. They are for you and your coach, not advice.</p></section></div>';
  }
  function wireReflect(){
    $('ciFlow').querySelectorAll('.ci-rf').forEach(t=>{ t.oninput = ()=>{ const v = reflectGet(); v[t.dataset.rf] = t.value; lsSet(reflectKey(), JSON.stringify(v)); }; });
  }
  const reflectFilled = ()=>{ const v = reflectGet(); return REFLECT_Q.some(q=> (v[q[0]] || '').trim()); };

  /* ---------- summary ---------- */
  function summaryData(c){
    const nw = netWorth(c), last = lastNetWorth(c), pk = prevMonthKey(c);
    const pin = paidIn(c), chg = last == null ? null : nw - last, out = moneyOut(c);
    const allMv = movers(c), topMv = allMv.slice(0, 4);
    const mv = topMv.concat(allMv.filter(m=> m.share && topMv.indexOf(m) < 0)).slice(0, 6);
    const cf = TEI.calc.cashflowMonth(c, cur()), pl = planned(c), logged = !!(c.cashflowMonths || {})[cur()];
    return {nw, last, pk, pin, out, chg, mv, cf, pl, logged};
  }
  function planLine(d){
    if(!d.logged) return 'No figures for this month yet.';
    const sp = (d.cf.essentials + d.cf.lifestyle) - (d.pl.essentials + d.pl.lifestyle), wb = d.cf.wealthBuilding - d.pl.wealthBuilding;
    const part = (n, v)=> Math.round(v) === 0 ? n + ' on plan.' : n + ' ' + gbp(Math.abs(v)) + (v > 0 ? ' over plan.' : ' under plan.');
    return part('Spending', sp) + ' ' + part('Wealth building', wb);
  }
  function missingLines(c){
    const out = [], byAcc = {};
    S.rows.filter(r=> r.kind === 'acct' || r.kind === 'hold').forEach(r=>{
      if(info(c, r).conf) return;
      const g = byAcc[r.accId] || (byAcc[r.accId] = {n: 0, key: r.key, name: r.kind === 'acct' ? r.label : ((buildRows(c).find(x=> x.accId === r.accId && x.head) || {}).head || {t: r.label}).t, plain: r.kind === 'acct', sec: secOf(c, r)});
      g.n++;
    });
    Object.keys(byAcc).forEach(id=>{ const g = byAcc[id]; out.push({t: g.name, right: g.plain ? 'Not updated' : g.n + ' not updated', step: g.sec, key: g.key}); });
    const cfLeft = CF.filter(x=> !cfInfo(c, x[0], x[2]).conf).length;
    if(cfLeft) out.push({t: 'The month', right: cfLeft === CF.length ? 'Not entered' : cfLeft + ' to confirm', step: 'month'});
    const ks = Object.keys(c.months || {}).sort();
    if(ks.length){
      let y = keyYM(ks[0]).y, m = keyYM(ks[0]).m;
      const gaps = [];
      for(let n = 0; n < 240; n++){
        const k = y + '-' + String(m).padStart(2, '0'); if(k >= cur()) break;
        if(!c.months[k] || !Object.keys(c.months[k]).length) gaps.push(k);
        m++; if(m > 12){ m = 1; y++; }
      }
      gaps.slice(-6).forEach(k=> out.push({t: 'No figures for ' + monthName(k), right: 'Earlier months', earlier: true}));
    }
    return out;
  }
  /* The numbers behind "where things stand": what moved it, over a year, and where the month went. */
  function stats(c, d){
    const T = [], pct = (v, base)=> base ? (v >= 0 ? '+' : '-') + Math.abs(v / base * 100).toFixed(1) + '%' : '';
    T.push({l: 'Paid in', v: gbp(d.pin), s: 'this month'});
    if(d.out > 0) T.push({l: 'Taken out of cash', v: gbp(d.out), s: 'spent this month'});
    if(d.chg != null){ const mk = d.chg - d.pin + d.out; T.push({l: 'Market movement', v: signed(Math.round(mk)), s: pct(mk, d.last) + ' on last month', c: mk > 0 ? 'up' : mk < 0 ? 'dn' : ''}); }
    const ser = W().totalNetWorthSeries(c), y = keyYM(cur()), ago = (y.y - 1) + '-' + String(y.m).padStart(2, '0');
    if(ser[ago] != null){ const dd = d.nw - ser[ago]; T.push({l: 'Over 12 months', v: signed(Math.round(dd)), s: pct(dd, ser[ago]), c: dd > 0 ? 'up' : dd < 0 ? 'dn' : ''}); }
    const sr = TEI.calc.savingsRates(c, cur());
    if(sr.takeHome > 0 && d.logged){
      T.push({l: 'Wealth Conversion', v: Math.round(sr.wealthConversion) + '%', s: 'invested, of take-home'});
      T.push({l: 'Total savings rate', v: Math.round(sr.totalSavings) + '%', s: 'invested and saved, of take-home'});
    } else if(d.logged) T.push({l: 'Savings rates', v: 'Not enough information', s: 'add take-home in Cashflow'});
    const sn = TEI.calc.safetyNet(c);
    if(sn && sn.months != null) T.push({l: 'Safety net', v: sn.months.toFixed(1) + ' months', s: 'of ' + sn.fullMonths + ' planned'});
    const owed = V.debts(c).reduce((a, x)=> a + x.bal, 0);
    if(owed > 0) T.push({l: 'Debts owed', v: gbp(owed), s: V.debts(c).length + (V.debts(c).length === 1 ? ' debt' : ' debts')});
    return T;
  }
  /* The coach's next step: a link target and a line of text (saved to the client's next steps on Finish). */
  function nextOptions(c){
    const o = [['', 'None'], ['check-in', 'Monthly check-in'], ['safety-net', 'Safety net'], ['what-if', 'What if'], ['forecast-inputs', 'Forecast inputs'], ['book', 'Book a session']];
    (c.goals || []).filter(g=> g.status !== 'completed').forEach(g=> o.push(['goal:' + g.id, 'Goal: ' + g.name]));
    return o;
  }
  const NEXT_TARGET = {
    'check-in': {page: 'home', open: 'check-in'}, 'safety-net': {page: 'cashflow', section: 'safety-net'},
    'what-if': {page: 'cashflow', section: 'what-if', open: 'what-if'}, 'forecast-inputs': {page: 'planning', section: 'forecast-inputs', open: 'forecast-inputs'},
    'book': {page: 'book'}
  };
  function targetOf(v){ if(!v) return null; if(v.indexOf('goal:') === 0) return {page: 'goals', section: 'goals', open: v}; return NEXT_TARGET[v] || null; }
  function optionOf(t){
    if(!t) return '';
    if(t.open && String(t.open).indexOf('goal:') === 0) return t.open;
    return Object.keys(NEXT_TARGET).find(k=> JSON.stringify(NEXT_TARGET[k]) === JSON.stringify({page: t.page, section: t.section, open: t.open}) || (k === 'book' && t.page === 'book') || (k === 'check-in' && t.open === 'check-in')) || '';
  }
  function nextStepHtml(c){
    const cur0 = (c.insights && c.insights.nextBestAction) || {};
    const opt = optionOf(cur0.target);
    return '<section class="ci-card ci-span2"><h3 class="ci-ch">Next step</h3><div class="ci-ns"><label class="ci-nsl"><span>Links to</span><select id="ciNsLink">' +
      nextOptions(c).map(o=> '<option value="' + esc(o[0]) + '"' + (o[0] === opt ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></label>' +
      '<label class="ci-nsl ci-nst"><span>The step</span><input id="ciNsText" type="text" maxlength="200" autocomplete="off" value="' + esc(cur0.text || '') + '" placeholder="One line the client can act on"></label></div></section>';
  }
  async function saveNextStep(c){
    const text = ($('ciNsText') || {value: ''}).value.trim(); if(!text) return;
    const target = targetOf(($('ciNsLink') || {value: ''}).value);
    const now = (c.insights && c.insights.nextBestAction) || {};
    if(now.text === text && JSON.stringify(now.target || null) === JSON.stringify(target)) return;
    const r = await TEI.wealthOS.saveCoachNextStep(c.meta.clientId, c.wealthNextSteps, {text, target});
    c.wealthNextSteps = r.list; c.insights = Object.assign({}, c.insights, {nextBestAction: r.step});
  }
  function summaryHtml(c){
    const d = summaryData(c), coach = isCoach(c), fn = (c.personal && c.personal.firstName) || 'the client';
    const miss = missingLines(c), sr = TEI.calc.savingsRates(c, cur()), psr = TEI.calc.savingsRates(c, prevMonthKey(c) || cur());
    const cls = n=> Math.round(n) > 0 ? 'up' : Math.round(n) < 0 ? 'dn' : '';
    const pctMove = (a, b)=> a == null || b == null || !prevMonthKey(c) ? '' : (Math.round(a) === Math.round(b) ? 'Same as last month' : '<b class="' + (a > b ? 'up' : 'dn') + '">' + (a > b ? 'Up ' : 'Down ') + Math.abs(Math.round(a) - Math.round(b)) + '%</b> on last month');
    const tag = (v, p)=> { const x = Math.round(v - p); return x === 0 ? 'On plan' : gbp(Math.abs(x)) + (x > 0 ? ' over plan' : ' under plan'); };
    const mk = d.chg == null ? null : d.chg - d.pin + d.out;
    const ser = W().totalNetWorthSeries(c), y = keyYM(cur()), ago = (y.y - 1) + '-' + String(y.m).padStart(2, '0');
    const yr = ser[ago] != null ? d.nw - ser[ago] : null;
    const det = (id, t, p, body, open)=> '<details class="sm-band"' + (open && !phone() ? ' open' : '') + '><summary><span class="t">' + t + '</span><span class="p">' + p + '</span></summary><div class="sm-inner">' + body + '</div></details>';
    let h = headHtml2('Summary', 'How the month looks once your figures are in. A summary of what you entered, not advice.') + '<div class="sm">';

    // The screen: net worth, then the rates.
    const tot = Math.abs(d.pin) + Math.abs(mk || 0);
    h += '<section class="sm-hero" aria-label="Headline"><p class="sm-cap">Net worth, ' + esc(today().replace(/ \d{4}$/, '')) + '</p><p class="sm-fig num">' + gbp(d.nw) + '</p>' +
      (d.chg == null ? '<p class="sm-note">This is the first month with figures, so there is no change to show yet.</p>'
        : '<p class="sm-chg num"><b class="' + cls(d.chg) + '">' + signed(d.chg) + '</b> on last month, from ' + gbp(d.last) + (yr != null ? '<span class="sm-yr"><b class="' + cls(yr) + '">' + signed(yr) + '</b> over 12 months</span>' : '') + '</p>' +
          (tot > 0 ? '<div class="sm-split" role="img" aria-label="Paid in ' + gbp(d.pin) + ', market movement ' + signed(mk) + '"><i class="a" style="width:' + (Math.abs(d.pin) / tot * 100) + '%"></i><i class="b" style="width:' + (Math.abs(mk) / tot * 100) + '%"></i></div><p class="sm-key"><span class="a">Paid in <b class="num">' + gbp(d.pin) + '</b></span><span class="b">Market movement <b class="num ' + cls(mk) + '">' + signed(mk) + '</b></span></p>' : '')) +
      '</section>';
    const rc = (nm, v, pv, sub)=> '<div class="sm-rc"><p class="sm-nm">' + nm + '</p>' + (v == null ? '<p class="sm-ni">Not enough information</p><p class="sm-sub">Add your take-home in Cashflow.</p>' : '<p class="sm-fig num">' + Math.round(v) + '%</p><p class="sm-chg num">' + pctMove(v, pv) + '</p><p class="sm-sub">' + sub + '</p>') + '</div>';
    const th = sr.takeHome, rest = Math.max(0, th - sr.invested - sr.cash);
    h += '<section class="sm-rates" aria-label="Savings rates"><div class="sm-rc3">' +
      rc('Wealth Conversion', sr.wealthConversion, psr.wealthConversion, gbp(sr.invested) + ' of ' + gbp(th) + ' take-home went into investment accounts.') +
      rc('Total savings rate', sr.totalSavings, psr.totalSavings, gbp(sr.invested + sr.cash) + ' of ' + gbp(th) + ' take-home was invested or saved in cash.') +
      '<div class="sm-rc"><p class="sm-nm">Safety net</p>' + (V.safetyHtml(TEI.calc.safetyNet(c)) || '<p class="sm-ni">Not enough information</p>') + '</div></div>' +
      (th > 0 ? '<div class="sm-tkb"><p class="sm-nm">Where the ' + gbp(th) + ' take-home went</p><div class="sm-split" role="img" aria-label="Of ' + gbp(th) + ' take-home: invested ' + gbp(sr.invested) + ', saved in cash ' + gbp(sr.cash) + ', the rest ' + gbp(rest) + '"><i class="a" style="width:' + (sr.invested / th * 100) + '%"></i><i class="c" style="width:' + (sr.cash / th * 100) + '%"></i><i class="r" style="width:' + (rest / th * 100) + '%"></i></div>' +
        '<p class="sm-key"><span class="a">Invested <b class="num">' + gbp(sr.invested) + '</b></span><span class="c">Saved in cash <b class="num">' + gbp(sr.cash) + '</b></span><span class="r">The rest <b class="num">' + gbp(rest) + '</b></span></p>' +
        '<p class="sm-note">These show how the month went. They are not targets. <button type="button" class="ci-link" data-ci-overtime>See your wealth over time ›</button></p></div>' : '') + '</section>';

    // Folded bands.
    h += '<div class="sm-more">';
    const log = (c.contribLog || {})[cur()] || {}, mv = movers(c).filter(m=> !m.share);
    const accRows = (c.accounts || []).map(a=>{ const m = mv.find(x=> x.n === D.acctLabel(a)); if(!m) return null; const p = TEI.calc.depositParts(log[a.id]), paid = p.paidIn + p.sacrifice + p.relief; return {n: D.acctLabel(a), chg: m.d, paid, mkt: m.d - paid}; }).filter(Boolean);
    if(accRows.length){
      const mx = Math.max.apply(null, accRows.map(r=> Math.abs(r.chg)).concat([1]));
      h += det('where', 'Where it went', accRows.length + ' ' + (accRows.length === 1 ? 'account' : 'accounts') + ', <b class="' + cls(d.chg || 0) + '">' + signed(accRows.reduce((t, r)=> t + r.chg, 0)) + '</b> in total',
        '<ul class="sm-abars">' + accRows.map(r=> '<li><span class="nm">' + esc(r.n) + '<small>paid in ' + gbp(r.paid) + ' · market ' + signed(r.mkt) + '</small></span><span class="tr" aria-hidden="true"><i style="width:' + (Math.abs(r.chg) / mx * 100) + '%"></i></span><b class="num ' + cls(r.chg) + '">' + signed(r.chg) + '</b></li>').join('') + '</ul>', true);
    }
    const b0 = baseline(c), trades = [];
    buildRows(c).forEach(r=>{ if(r.kind !== 'units') return; const hh = holdingOf(c, r.id) || {}, u0 = b0.units[r.id], u = Number(hh.units) || 0, ps = perShare(hh); if(u0 != null && u !== u0) trades.push({name: r.label, du: u - u0, amt: ps ? Math.abs(u - u0) * ps : null, ps}); });
    if(trades.length) h += det('trades', 'Shares bought and sold', trades.filter(t=> t.du > 0).length + ' buys, ' + trades.filter(t=> t.du < 0).length + ' sales',
      '<ul class="sm-trades">' + trades.map(t=> '<li><span class="tk ' + (t.du > 0 ? 'buy' : 'sell') + '" aria-hidden="true"></span><p>You ' + (t.du > 0 ? 'bought' : 'sold') + ' <b>' + esc(shares(Math.abs(t.du))) + '</b> of <b>' + esc(t.name) + '</b>' + (t.ps ? ' at £' + t.ps.toFixed(2) + ' each, <b>' + gbp(t.amt) + '</b> in total' : '') + '.</p></li>').join('') + '</ul>', true);
    const bar = (label, v, p)=>{ const mx = Math.max(v, p, 1) * 1.08; return '<div class="sm-pb"><div class="h"><span>' + label + '</span><span><b class="num">' + gbp(v) + '</b><small>' + esc(tag(v, p)) + '</small></span></div><span class="tr"><i style="width:' + (v / mx * 100) + '%"></i><u style="left:' + (p / mx * 100) + '%"></u></span></div>'; };
    h += det('plan', 'Against your plan', d.logged ? esc(planLine(d)) : 'No figures for this month yet', d.logged ? bar('Take-home', d.cf.takeHome, d.pl.takeHome) + bar('Spending', d.cf.essentials + d.cf.lifestyle, d.pl.essentials + d.pl.lifestyle) + bar('Invested and saved', d.cf.wealthBuilding, d.pl.wealthBuilding) + '<p class="sm-note">The marker shows the plan.</p>' : '<p class="sm-note">No figures for this month yet.</p>', true);
    const gb = baseline(c), gs = (c.goals || []).filter(g=> isMoneyGoal(g)).slice(0, 4);
    if(gs.length) h += det('goals', 'Your goals', gs.length + (gs.length === 1 ? ' goal' : ' goals'), '<ul class="sm-goals">' + gs.map(g=>{
      const p = TEI.calc.goalProgress(c, g), b1 = gb.goals && gb.goals[g.id], dm = b1 ? Math.round(p.current - b1.current) : null, pc = Math.max(0, Math.min(100, Math.round(p.pct)));
      return '<li><span class="ring" role="img" aria-label="' + esc((g.name || 'Goal') + ', ' + pc + '% of the target') + '"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="t" cx="18" cy="18" r="15.9155"/><circle class="p" cx="18" cy="18" r="15.9155" stroke-dasharray="' + pc + ' 100"/></svg><b class="num">' + pc + '%</b></span><span class="gt">' + esc(g.name || 'Goal') + '<small class="num">' + esc(gbp(p.current)) + ' of ' + esc(gbp(p.target)) + '</small></span>' + (dm ? '<b class="num ' + cls(dm) + '">' + signed(dm) + '</b>' : '') + '</li>';
    }).join('') + '</ul>', true);
    const owed = V.debts(c);
    h += '<div class="sm-pair">' + det('miss', 'Still to add', miss.length ? miss.length + (miss.length === 1 ? ' item' : ' items') : 'Nothing missing',
      miss.length ? '<ul class="sm-miss">' + miss.slice(0, 7).map(m=> '<li><span>' + esc(m.t) + '</span>' + (m.earlier ? '<button type="button" class="ci-link" data-earlier>' + esc(m.right) + ' ›</button>' : '<button type="button" class="ci-link" data-go-step="' + m.step + '"' + (m.key ? ' data-go-row="' + esc(m.key) + '"' : '') + '>' + esc(m.right) + ' ›</button>') + '</li>').join('') + '</ul>' + (miss.length > 7 ? '<p class="sm-note">And ' + (miss.length - 7) + ' more.</p>' : '') : '<p class="sm-note">Nothing is missing.</p>', true);
    if(owed.length) h += det('debts', 'Debts', gbp(owed.reduce((t, x)=> t + x.bal, 0)) + ' owed across ' + owed.length + (owed.length === 1 ? ' debt' : ' debts'), '<ul class="sm-debts">' + owed.map(x=>{
      const was = b0.debts[x.id], dn = was != null ? Math.round(was - x.bal) : 0, mo = x.pay > 0 && x.hasRate ? (()=>{ try{ return V.payoff(x).m; }catch(e){ return null; } })() : null;
      return '<li><div class="dh"><span>' + esc(x.name) + '</span><b class="num">' + gbp(x.bal) + ' <small>owed</small></b></div><div class="dm">' + (dn ? '<span>' + (dn > 0 ? 'Down' : 'Up') + ' <b class="' + (dn > 0 ? 'up' : 'dn') + '">' + gbp(Math.abs(dn)) + '</b> this month</span>' : '') + (x.pay ? '<span>Payment <b>' + gbp(x.pay) + '</b> a month</span>' : '') + (mo ? '<span>About ' + mo + ' months to go</span>' : '') + '</div></li>'; }).join('') + '</ul>', true);
    h += '</div>';
    if(!coach && reflectFilled()){
      const rv = reflectGet();
      h += det('refl', 'Your reflection', 'What you wrote in the last step', REFLECT_Q.filter(q=> (rv[q[0]] || '').trim()).map(q=> '<div class="sm-qa"><h3>' + esc(q[1]) + '</h3><p>' + esc(rv[q[0]].trim()) + '</p></div>').join(''), true);
    }
    h += '</div>';

    // The coach's cards, and what the client reads.
    h += '<div class="ci-grid">';
    if(coach){
      h += '<section class="ci-card ci-span2 ci-sec-notes"><h3 class="ci-ch">Meeting notes</h3>' + notesHtml('ciNotesSum', true) +
        '<label class="ci-share"><input type="checkbox" id="ciShare"' + (S.shareNotes ? ' checked' : '') + '> <span>Share these notes with ' + esc(fn) + '</span></label>' +
        '<p class="ci-note ci-sharenote" id="ciShareNote"></p></section>';
      h += '<section class="ci-card ci-span2 ci-sec-pn"><h3 class="ci-ch">Notes on their pages</h3><p class="ci-note">Optional. Each one shows on that page under From your coach, and the earlier ones stay behind a link. Added only when the notes above are shared.</p><div class="ci-pngrid">' +
        PAGE_NOTES.map(p=> '<div class="ci-pnf"><label for="ciPn_' + p[0] + '">' + p[1] + '</label><textarea id="ciPn_' + p[0] + '" class="ci-pgn" data-pn="' + p[0] + '" rows="3" maxlength="1200" spellcheck="true"></textarea></div>').join('') + '</div></section>';
      h += nextStepHtml(c);
    } else {
      h += '<section class="ci-card ci-span2 ci-notes-view"><h3 class="ci-ch">Meeting notes</h3><div id="ciNoteView"><p class="ci-note">Notes from each session appear here after it.</p></div></section>';
      h += nextStepReadHtml(c);
    }
    return h + '</div><p class="ci-legal">' + esc(NOT_ADVICE) + '</p>';
  }
  /* The client sees the coach's next step (with its link) and the latest shared meeting note, read-only. */
  function nextStepReadHtml(c){
    const n = c.insights && c.insights.nextBestAction, t = n && TEI.stepLinks ? TEI.stepLinks.resolve(n.target, c) : null;
    const when = n && n.agreedAt ? new Date(n.agreedAt).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
    return '<section class="ci-card ci-span2"><h3 class="ci-ch">Next step</h3>' + (n && n.text
      ? '<p class="ci-nstext">' + esc(n.text) + '</p>' + (when ? '<p class="ci-note">Agreed with your coach on ' + esc(when) + '.</p>' : '') + (t ? '<p class="ci-nslink">' + TEI.stepLinks.linkHTML(t) + '</p>' : '')
      : '<p class="ci-note">Your coach adds a next step after each session.</p>') + '</section>';
  }
  async function loadNoteView(c){
    const box = $('ciNoteView'); if(!box) return;
    const docs = (c.documents || []).filter(d=> d.type === 'note').sort((a, b)=> String(b.uploadedAt || b.date || '').localeCompare(String(a.uploadedAt || a.date || '')));
    const d = docs[0]; if(!d) return;
    const head = '<p class="ci-notehead"><b>' + esc(d.name || 'Meeting note') + '</b></p>';
    const open = '<p><button type="button" class="ci-link" data-forecast-open="' + esc(d.id) + '">Open the full note ›</button></p>';
    box.innerHTML = head + open;
    if(!d.storagePath) return;
    try{
      const html = await TEI.wealthOS.downloadDocumentText(d.storagePath);
      const m = /<h2>Notes<\/h2>([\s\S]*?)<h2>Figures<\/h2>/i.exec(html);
      const tmp = document.createElement('div'); tmp.innerHTML = (m ? m[1] : '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n');
      const text = tmp.textContent.trim();
      if(text && S.step === 'summary' && $('ciNoteView') === box) box.innerHTML = head + '<p class="ci-notebody">' + esc(text) + '</p>' + open;
    }catch(e){ /* the name and the Open link stay */ }
  }
  function shareNote(fn){
    const n = $('ciShareNote'); if(!n) return;
    n.textContent = S.shareNotes ? 'Will be added to ' + fn + "'s Library as \"Meeting notes, " + today() + '".' : 'Kept as a private draft on this device. Not shared.';
  }
  function wireSummary(c){
    const fn = (c.personal && c.personal.firstName) || 'the client';
    const sh = $('ciShare'); if(sh) sh.onchange = ()=>{ S.shareNotes = sh.checked; shareNote(fn); };
    shareNote(fn);
    if(isCoach(c)) loadPageNotes(); else loadNoteView(c);
  }

  /* ---------- notes (coach) ---------- */
  const PAGE_NOTES = [['wealth', 'Wealth'], ['cashflow', 'Cashflow'], ['forecast', 'Forecast'], ['goals', 'Goals']];
  const pnKey = p=> skey('pn-' + p);
  function loadPageNotes(){ $('ciFlow').querySelectorAll('.ci-pgn').forEach(t=>{ t.value = lsGet(pnKey(t.dataset.pn)) || ''; t.oninput = ()=> lsSet(pnKey(t.dataset.pn), t.value); }); }
  async function savePageNotes(c){
    for(const [p] of PAGE_NOTES){
      const t = $('ciPn_' + p), text = t ? t.value.trim() : (lsGet(pnKey(p)) || '').trim();
      if(!text) continue;
      const key = TEI.wealthOS.NOTE_KEY[p];
      c[key] = await TEI.wealthOS.saveCoachNote(c.meta.clientId, p, text, c[key]);
      lsDel(pnKey(p)); if(t) t.value = '';
    }
  }
  const notesKey = ()=> skey('notes');
  let draftTimer = null;
  function notesBoxes(){ return Array.from($('ciFlow').querySelectorAll('.ci-ta')); }
  function loadDraft(){
    const t = lsGet(notesKey()) || '';
    notesBoxes().forEach(b=>{ b.value = t; autosize(b); });
    if(t) draftState('Draft saved');
  }
  function draftState(txt){ $('ciFlow').querySelectorAll('.ci-ds').forEach(s=>{ s.textContent = txt; }); }
  function autosize(b){ if(b.closest('.ci-watch')){ b.style.height = ''; return; } b.style.height = 'auto'; b.style.height = Math.min(b.scrollHeight + 2, 12 * 24 + 24) + 'px'; }
  function onNotes(e){
    const v = e.target.value;
    autosize(e.target);
    notesBoxes().forEach(b=>{ if(b !== e.target) b.value = v; });
    draftState('');
    clearTimeout(draftTimer);
    draftTimer = setTimeout(()=>{ lsSet(notesKey(), v); draftState('Draft saved'); draftTimer = null; }, 500);
  }
  function flushDraft(){
    if(draftTimer == null) return;
    clearTimeout(draftTimer); draftTimer = null;
    const b = notesBoxes()[0]; if(b) lsSet(notesKey(), b.value);
  }
  const notesText = ()=>{ const b = notesBoxes()[0]; return b ? b.value.trim() : (lsGet(notesKey()) || '').trim(); };
  function noteHtml(c, text, d){
    const title = 'Meeting notes, ' + today();
    const e = s=> esc(s);
    /* Plain, readable structure: the notes first as short paragraphs and lists,
       then a small figures table. No bold-everything table of labels. */
    const blocks = String(text).split(/\n{2,}/).map(b=> b.trim()).filter(Boolean).map(b=>{
      const lines = b.split(/\n/).map(l=> l.trim()).filter(Boolean);
      if(lines.length > 1 && lines.every(l=> /^([-*•]|\d+[.)])\s+/.test(l))) return '<ul>' + lines.map(l=> '<li>' + e(l.replace(/^([-*•]|\d+[.)])\s+/, '')) + '</li>').join('') + '</ul>';
      return '<p>' + lines.map(e).join('<br>') + '</p>';
    }).join('');
    const mv = d.mv.map(m=> e(m.n) + ' ' + signed(Math.round(m.d))).join(', ');
    const rows = [
      ['Net worth', gbp(d.nw)],
      ['Change since ' + (d.pk ? monthName(d.pk) : 'the last check-in'), d.chg == null ? 'First check-in' : signed(Math.round(d.chg)) + ' (' + gbp(d.pin) + ' paid in)'],
      mv ? ['What moved most', mv] : null,
      ['The month against plan', planLine(d)]].filter(Boolean);
    return '<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>' + e(title) + '</title></head><body>' +
      '<h1>' + e(title) + '</h1><p><em>' + e(today()) + '</em></p><h2>What we covered</h2>' + (blocks || '<p>No notes were written.</p>') +
      '<h2>The figures</h2><table><thead><tr><th>Measure</th><th>Figure</th></tr></thead><tbody>' +
      rows.map(r=> '<tr><td>' + e(r[0]) + '</td><td>' + (r[0] === 'What moved most' ? r[1] : e(r[1])) + '</td></tr>').join('') + '</tbody></table>' +
      '<p><em>' + e(NOT_ADVICE) + '</em></p></body></html>';
  }
  async function publishNotes(c){
    const text = notesText(), d = summaryData(c);
    const name = 'Meeting notes, ' + today();
    const file = new File([noteHtml(c, text, d)], name + '.html', {type: 'text/html'});
    const prepared = await TEI.docView.prepare(file);
    const saved = await TEI.wealthOS.uploadDocument(c.meta.clientId, file, name, 'note', prepared);
    c.documents = c.documents || []; c.documents.push(saved);
  }

  /* ---------- pause and resume ---------- */
  function saveProgress(){
    const c = client(); if(!c || !S.open) return;
    if(S.step === 'intro') return;
    ssSet(skey('pos'), JSON.stringify({step: S.step, row: S.rowKey}));
  }
  function readProgress(){ return jget(ssGet, skey('pos'), null); }

  /* ---------- focus, scroll ---------- */
  function inputs(){ return Array.from($('ciMain').querySelectorAll('.ci-in')); }
  function focusNext(from){
    const list = inputs(), i = list.indexOf(from);
    if(i >= 0 && i < list.length - 1){
      const g = list[i + 1].closest('.ci-grp[data-g]');
      if(phone() && g && g.classList.contains('is-collapsed')) openGroup(g.dataset.g, false);
      list[i + 1].focus(); list[i + 1].select();
    }
    else $('ciNext').focus();
  }
  function onFocusIn(e){
    const t = e.target;
    if(t.classList && t.classList.contains('ci-in')){
      S.rowKey = t.dataset.key; saveProgress();
      if(phone()) requestAnimationFrame(()=> { const r = t.closest('.ci-row'); if(r) r.scrollIntoView({block: 'start', behavior: RM() ? 'auto' : 'smooth'}); });
      // Select the figure so typing replaces it. Safari ignores a select on focus, so try again
      // a moment later, but only if nothing has been typed in between.
      const v0 = t.value, plus = v0.charAt(0) === '+'; if(!plus) try{ t.select(); }catch(x){}
      setTimeout(()=>{ if(plus){ try{ t.setSelectionRange(t.value.length, t.value.length); }catch(x){} } else if(document.activeElement === t && t.value === v0){ try{ t.select(); }catch(x){} } }, 0);
    }
  }
  function onInput(e){
    const t = e.target;
    if(t.classList.contains('ci-ta')){ onNotes(e); return; }
    if(t.classList.contains('ci-in')){
      const row = rowByKeyAny(t.dataset.key), c = client(); if(!row) return;
      const v = parseAmount(t.value);
      const pv = row.kind === 'cf' ? S.cfp : S.prev;
      if(!isNaN(v)){ pv[row.key] = row.kind === 'cf' ? v : previewFor(c, row, v); }
      else delete pv[row.key];
      delete S.last[row.key];
      paintRow(row, isNaN(v) ? null : v);
      if(row.kind === 'cf'){ unalloc(); paintCmp(); } else paintWatch();
      setState(row, '', '');
    }
  }
  function rowByKeyAny(k){ return k.slice(0, 2) === 'c:' ? cfRows(client()).find(r=> r.key === k) : rowByKey(k); }
  function onChange(e){
    const t = e.target;
    if(t.classList.contains('ci-in')){ const row = rowByKeyAny(t.dataset.key); if(row) commit(row); }
    else if(t.id === 'ciPayIn'){ savePay(); }
    else if(t.id === 'ciHoldPricing'){ syncHoldForm(); }
  }
  async function savePay(){
    const c = client(), inp = $('ciPayIn'), st = $('ciPayState'), inc = mainIncome(c); if(!inp || !inc) return;
    const v = parseAmount(inp.value); if(isNaN(v) || v < 0){ st.className = 'ci-state wl-upd-state bad'; st.textContent = 'Not saved. Try again.'; return; }
    const old = TEI.calc.toMonthlyAmount(inc.amount, inc.frequency);
    if(Math.round(old) === Math.round(v)){ inp.value = '£' + showAmount(Math.round(v), 0); return; }
    st.className = 'ci-state wl-upd-state'; st.textContent = 'Saving';
    const merged = Object.assign({}, inc, {amount: old > 0 ? Math.round(Number(inc.amount) * v / old * 100) / 100 : v});
    TEI.calc.stampEdit(merged, c.meta.role);
    S.queue = S.queue.then(async ()=>{
      try{ await TEI.wealthOS.saveIncome(c.meta.clientId, inc.id, merged); Object.assign(inc, merged); S.dirty = true; inp.value = '£' + showAmount(Math.round(v), 0); st.className = 'ci-state wl-upd-state ok'; st.textContent = 'Saved'; refreshPlanned(c); }
      catch(err){ console.error('Wealth OS: check-in pay not saved', err); st.className = 'ci-state wl-upd-state bad'; st.textContent = 'Not saved. Try again.'; }
    });
  }
  /* A new standing pay figure changes the planned figures shown on each row. */
  function refreshPlanned(c){
    cfRows(c).forEach(r=>{
      const i = cfInfo(c, r.code, r.field), rowEl = $('ciFlow').querySelector('.ci-row[data-key="' + r.key + '"]');
      if(rowEl){
        const pl = rowEl.querySelector('.ci-plan'), la = rowEl.querySelector('.ci-last'), sb = rowEl.querySelector('.ci-sub');
        if(pl) pl.textContent = gbp(i.planned);
        if(la) la.textContent = i.last != null ? gbp(i.last) : '';
        if(sb) sb.textContent = 'Plan ' + gbp(i.planned) + (i.last != null ? ' · Last month ' + gbp(i.last) : '');
      }
      paintRow(r);
    });
    unalloc(); paintCmp();
  }
  function onKey(e){
    const t = e.target;
    if(e.key === 'Enter' && t.classList && t.classList.contains('ci-in')){
      e.preventDefault();
      const row = rowByKeyAny(t.dataset.key);
      if(row) commit(row);
      focusNext(t);
      return;
    }
    if(e.key === 'Enter' && t.id === 'ciPayIn'){ e.preventDefault(); savePay(); return; }
    if(e.key === 'Escape'){ e.stopPropagation(); const op = $('ciFlow').querySelector('.ci-pop:not([hidden])'); if(op){ op.hidden = true; op.parentNode.querySelector('.ci-i').setAttribute('aria-expanded', 'false'); return; } if(S.infoOpen) toggleInfo(false); else if(S.notesOpen) toggleSheet(false); else close(); return; }
    if(e.key === 'Tab') trap(e);
  }
  function trap(e){
    const root = S.infoOpen ? $('ciInfoSheet') : S.notesOpen ? $('ciSheet') : $('ciFlow');
    const f = Array.from(root.querySelectorAll('button, input, textarea, summary, a[href]')).filter(x=> !x.disabled && !x.hidden && x.offsetParent !== null && x.tabIndex >= 0);
    if(!f.length) return;
    if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); }
    else if(!e.shiftKey && document.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); }
  }
  function toggleSheet(o){
    S.notesOpen = o; const sh = $('ciSheet'); sh.hidden = !o;
    if(!o) flushDraft();
    if(o){ const ta = sh.querySelector('.ci-ta'); if(ta) ta.focus(); }
    else { $('ciNotesBtn').focus(); }
  }
  function setStep(step, row){
    step = stepAlias(step);
    if(step !== 'intro' && !stepsFor(client()).some(x=> x[0] === step)) step = 'month';
    if(S.open && step === S.step && !row){ return; }
    flushDraft();
    S.step = step; S.rowKey = row || null; render(); saveProgress();
    const main = $('ciMain'); main.scrollTop = 0; $('ciBody').scrollTop = 0;
    if(row){ const inp = main.querySelector('.ci-in[data-key="' + CSS.escape(row) + '"]'); if(inp) inp.focus(); }
  }
  /* Add to what was spent from a cash account (the row may be on the page or, from the Cash page, not). */
  async function useOut(accId, add){
    const c = client(), r = S.rows.find(x=> x.key === 'o:' + accId); if(!c || !r) return;
    const val = Math.round(((outGet(c, accId) || 0) + add) * 100) / 100, inp = $('ciFlow').querySelector('.ci-row[data-key="' + CSS.escape(r.key) + '"] .ci-in');
    if(inp){ inp.value = '£' + showAmount(val, 0); commit(r, {force: true}); return; }
    S.queue = S.queue.then(async()=>{
      try{ await persist(c, r, val); markDone('out', accId); S.dirty = true; render(); }
      catch(e){ console.error('Wealth OS: spent figure not saved', e); }
    });
  }
  /* Add a holding to an account without leaving the check-in. */
  function openHolding(accId){
    const c = client(), a = (c.accounts || []).find(x=> x.id === accId); if(!a) return;
    S.holdAcc = accId;
    $('ciHoldTitle').textContent = 'Add a holding to ' + D.acctLabel(a);
    ['ciHoldName', 'ciHoldTicker', 'ciHoldUnits', 'ciHoldValue'].forEach(id=>{ $(id).value = ''; });
    $('ciHoldPricing').value = 'manual'; syncHoldForm(); $('ciHoldMsg').textContent = '';
    $('ciHold').hidden = false; $('ciHoldName').focus();
  }
  function closeHolding(){ const h = $('ciHold'); if(h) h.hidden = true; S.holdAcc = null; }
  function syncHoldForm(){
    const auto = $('ciHoldPricing').value === 'auto_us';
    $('ciHoldTickerF').hidden = !auto; $('ciHoldUnitsF').hidden = !auto; $('ciHoldValueF').hidden = auto;
  }
  async function saveHolding(){
    const c = client(), msg = $('ciHoldMsg'), btn = $('ciHoldSave'), accountId = S.holdAcc; if(!c || !accountId) return;
    const name = $('ciHoldName').value.trim(), ps = $('ciHoldPricing').value, ticker = $('ciHoldTicker').value.trim().toUpperCase();
    const units = parseAmount($('ciHoldUnits').value), value = parseAmount($('ciHoldValue').value);
    if(!name){ msg.textContent = 'Give it a name.'; return; }
    if(ps === 'auto_us' && (!ticker || isNaN(units) || units <= 0)){ msg.textContent = 'Automatic pricing needs a US ticker and the number of shares.'; return; }
    if(ps === 'manual' && (isNaN(value) || value <= 0)){ msg.textContent = 'Add what it is worth today.'; return; }
    btn.disabled = true; msg.textContent = 'Adding';
    try{
      const h = TEI.calc.stampEdit({id: D.uid(), accountId, name, ticker: ticker || null, units: ps === 'auto_us' ? units : (isNaN(units) ? null : units), avgOpen: null, costBasis: null, sector: null, assetClass: null, theme: null, value: ps === 'manual' ? value : 0, priceSource: ps}, c.meta.role);
      h.id = await TEI.wealthOS.saveHolding(accountId, null, h);
      c.holdings.push(h);
      TEI.calc.seedMonthlyValue(c.holdingsMonths, cur(), h.id, h.value);
      if(ps === 'manual') await TEI.update.persistHoldingValues(c, cur(), [{id: h.id, v: value}], true);
      TEI.calc.syncAccountValueFromHoldings(c, accountId);
      S.dirty = true; closeHolding(); render();
      const inp = $('ciMain').querySelector('.ci-row[data-key="' + CSS.escape((ps === 'auto_us' ? 'u:' : 'h:') + h.id) + '"] .ci-in'); if(inp && !phone()) inp.focus();
    }catch(e){ console.error('Wealth OS: holding not added', e); msg.textContent = 'That did not save. Try again.'; }
    finally{ btn.disabled = false; }
  }
  /* Pick the other month for this check-in (intro only, before anything is entered). */
  function switchMonth(key){
    S.month = key; S.prev = {}; S.cfp = {}; S.last = {}; S.undo = {}; S.dep = {}; S.step = 'intro'; render();
  }
  async function saveCycle(){
    const c = client(), sel = $('ciMsd'), note = $('ciFlow').querySelector('.ci-cycle-note'); if(!c || !sel) return;
    const day = Number(sel.value);
    note.textContent = 'Saving';
    try{
      const r = await TEI.wealthOS.saveMonthStartDay(c.meta.clientId, day);
      c.monthStartDay = r.day;
      // The month may have changed (the cycle moves on at the start day), so pick the one that is due now.
      S.month = targetKey(c); S.step = 'intro'; render();
      const n2 = $('ciFlow').querySelector('.ci-cycle-note'), box = $('ciFlow').querySelector('.ci-cycle-edit');
      if(!r.saved && n2 && box){ box.hidden = false; n2.textContent = 'Kept on this device for now. It will be saved to your account once that is switched on.'; }
    }catch(e){ console.error('Wealth OS: month start not saved', e); note.textContent = 'Not saved. Try again.'; }
  }
  async function onNext(){
    if(S.step === 'intro'){ lsSet(skey('intro'), '1'); return setStep('month'); }
    const steps = stepsFor(client()), i = steps.findIndex(x=> x[0] === S.step);
    if(i >= 0 && i < steps.length - 1) return setStep(steps[i + 1][0]);
    return finish();
  }
  /* The saved data for this check-in: one dated point per scope (a catch-up for an
     earlier month is dated at that month's end), then the check-in record with the
     figures as they stood and, for a self check-in, the reflection. Both fail soft
     (migrations 034 and 035 not applied yet): finishing never fails for them. */
  async function recordCheckin(c){
    const key = cur(), nowKey = TEI.data.currentMonthKey(), id = c.meta && c.meta.clientId;
    if(!id || !TEI.wealthOS) return;
    let date = null;
    if(key < nowKey){ const y = keyYM(key); date = new Date(Date.UTC(y.y, y.m, 0)).toISOString().slice(0, 10); }
    try{ await TEI.wealthOS.recordSnapshot(id, date, 'checkin'); }catch(e){ console.warn('Wealth OS: saved data not recorded', e); }
    try{
      const d = summaryData(c), sr = TEI.calc.savingsRates(c, key);
      const summary = {netWorth: Math.round(d.nw), previous: d.last == null ? null : Math.round(d.last), paidIn: Math.round(d.pin), moneyOut: Math.round(d.out),
        takeHome: Math.round(d.cf.takeHome), wealthBuilding: Math.round(d.cf.wealthBuilding),
        wealthConversion: sr.wealthConversion == null ? null : Math.round(sr.wealthConversion * 10) / 10,
        totalSavingsRate: sr.totalSavings == null ? null : Math.round(sr.totalSavings * 10) / 10};
      const self = !isCoach(c);
      const row = await TEI.wealthOS.saveCheckin(id, {monthKey: key, mode: self ? 'self' : 'adviser', summary, reflection: self && reflectFilled() ? reflectGet() : null});
      c.checkins = (c.checkins || []).concat([{id: row.id, monthKey: row.month_key, mode: row.mode, finishedAt: row.finished_at, summary: row.summary || summary, reflection: row.reflection || null}]);
      if(self) lsDel(reflectKey());
    }catch(e){ console.warn('Wealth OS: check-in record not saved', e); }
  }
  async function finish(){
    const c = client(), btn = $('ciNext'), err = el$('.ci-err');
    flushDraft(); err.hidden = true;
    const text = notesText();
    if(isCoach(c) && text){
      if(S.shareNotes){
        btn.disabled = true; btn.textContent = 'Saving';
        try{ await publishNotes(c); lsDel(notesKey()); notesBoxes().forEach(b=>{ b.value = ''; }); }
        catch(e){ console.error('Wealth OS: check-in notes not saved', e); err.textContent = 'The notes did not save. Try again.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Finish'; return; }
        if(TEI.app && TEI.app.showToast) TEI.app.showToast('Meeting notes added to ' + ((c.personal && c.personal.firstName) || 'the client') + "'s library");
      } else if(TEI.app && TEI.app.showToast){ TEI.app.showToast('Notes kept on this device. Not shared.'); }
    }
    if(isCoach(c) && S.shareNotes){
      try{ await savePageNotes(c); }
      catch(e){ console.error('Wealth OS: page notes not saved', e); err.textContent = 'The notes for their pages did not save. Try again.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Finish'; return; }
    }
    if(isCoach(c)){
      try{ await saveNextStep(c); }
      catch(e){ console.error('Wealth OS: check-in next step not saved', e); err.textContent = 'The next step did not save. Try again.'; err.hidden = false; btn.disabled = false; btn.textContent = 'Finish'; return; }
    }
    await recordCheckin(c);
    ssDel(skey('pos')); S.snap = null; S.undo = {}; S.dep = {}; S.shareNotes = true;
    close(true);
  }

  function onClick(e){
    const t = e.target;
    // A link out of the flow (the full note, the next step) closes it first; it adds its own history entry, so ours is left in place.
    if(t.closest('[data-forecast-open], a[data-step-go]')){ S.hist = false; close(); return; }
    const gh = t.closest('.ci-gh'); if(gh && !gh.disabled){ openGroup(S.openGrp === gh.dataset.g ? null : gh.dataset.g, S.openGrp !== gh.dataset.g); return; }
    if(t.closest('.ci-hi')){ toggleInfo(true); return; }
    if(t.closest('#ciInfoClose') || t.id === 'ciInfoSheet'){ toggleInfo(false); return; }
    const ib = t.closest('.ci-i');
    document.querySelectorAll('#ciFlow .ci-pop:not([hidden])').forEach(p=>{ if(!ib || p !== ib.parentNode.querySelector('.ci-pop')){ p.hidden = true; p.parentNode.querySelector('.ci-i').setAttribute('aria-expanded', 'false'); } });
    if(ib){ const pop = ib.parentNode.querySelector('.ci-pop'); pop.hidden = !pop.hidden; ib.setAttribute('aria-expanded', pop.hidden ? 'false' : 'true'); if(!pop.hidden) placePop(pop); return; }
    const stp = t.closest('[data-step]'); if(stp && stp.closest('#ciFlow')){ setStep(stp.dataset.step); return; }
    const go = t.closest('[data-go-step]'); if(go){ setStep(go.dataset.goStep, go.dataset.goRow || null); return; }
    const addb = t.closest('.ci-add'); if(addb){ const inp = addb.closest('.ci-row').querySelector('.ci-in'); inp.value = '+'; inp.focus(); try{ inp.setSelectionRange(1, 1); }catch(_){} setTimeout(()=>{ try{ inp.setSelectionRange(inp.value.length, inp.value.length); }catch(_){} }, 0); return; }
    const uo = t.closest('[data-use-out]'); if(uo){ const p = uo.dataset.useOut.split(':'); useOut(p[0], Number(p[1])); return; }
    const ah = t.closest('[data-add-holding]'); if(ah){ openHolding(ah.dataset.addHolding); return; }
    const hc = t.closest('#ciHoldClose, #ciHoldCancel'); if(hc || t.id === 'ciHold'){ closeHolding(); return; }
    const hs = t.closest('#ciHoldSave'); if(hs){ saveHolding(); return; }
    const ce = t.closest('[data-cycle-edit]'); if(ce){ const box = $('ciFlow').querySelector('.ci-cycle-edit'); if(box) box.hidden = !box.hidden; return; }
    const cs = t.closest('[data-cycle-save]'); if(cs){ saveCycle(); return; }
    const sm = t.closest('[data-switch-month]'); if(sm){ switchMonth(sm.dataset.switchMonth); return; }
    const sa = t.closest('[data-same-all]'); if(sa){ const c = client(); secRows(c, S.step).forEach(r=>{ if(!info(c, r).conf) commit(r, {same: true, force: true}); }); return; }
    const circ = t.closest('.ci-circ');
    if(circ && !circ.disabled){ const r = rowByKeyAny(circ.dataset.key), re = circ.closest('.ci-row'); if(r){ if(re.classList.contains('is-done') && S.undo[r.key]) undo(r); else { commit(r, {same: true, force: true}); focusNext(re.querySelector('.ci-in')); } } return; }
    const same = t.closest('.ci-same'); if(same){ const r = rowByKeyAny(same.dataset.key); if(r){ commit(r, {same: true, force: true}); focusNext(same.closest('.ci-row').querySelector('.ci-in')); } return; }
    const un = t.closest('.ci-undo'); if(un){ const r = rowByKeyAny(un.closest('.ci-row').dataset.key); if(r) undo(r); return; }
    const rt = t.closest('.ci-retry'); if(rt){ const r = rowByKeyAny(rt.dataset.key); if(r) commit(r, {force: true}); return; }
    if(t.closest('#ciClose')){ close(); return; }
    if(t.closest('#ciNext')){ onNext(); return; }
    if(t.closest('#ciNotesBtn')){ toggleSheet(true); return; }
    if(t.closest('#ciSheetClose')){ toggleSheet(false); return; }
    if(t.id === 'ciSheet'){ toggleSheet(false); return; }
    if(t.closest('#ciDebts')){ openDebtsPanel(); return; }
    if(t.closest('[data-ci-overtime]')){ S.hist = false; close(); if(TEI.app) TEI.app.showPage('overtime'); return; }
    if(t.closest('[data-earlier]')){ close(); if(TEI.settings){ TEI.settings.fold('deposits'); TEI.settings.fold('months'); TEI.settings.open('accounts'); } return; }
    if(t.closest('[data-next-step]')){ close(); if(TEI.app && TEI.app.setMode) TEI.app.setMode('adviser'); return; }
  }

  /* Phones: one account open at a time. Collapsed, an account shows its name, total and how many rows are done. */
  function groupCounts(){
    const root = $('ciFlow'); if(!root) return;
    root.querySelectorAll('.ci-grp[data-g]').forEach(g=>{
      const rows = g.querySelectorAll('.ci-row'), done = g.querySelectorAll('.ci-row.is-done').length;
      const gc = g.querySelector('.ci-gc'); if(gc) gc.textContent = done + ' of ' + rows.length;
      g.classList.toggle('is-complete', rows.length > 0 && done === rows.length);
    });
  }
  function applyGroups(){
    const root = $('ciFlow'); if(!root) return;
    const gs = Array.from(root.querySelectorAll('.ci-grp[data-g]'));
    if(!gs.length) return;
    if(S.openGrp === undefined || (S.openGrp && !gs.some(g=> g.dataset.g === S.openGrp))){
      const first = gs.find(g=> g.querySelector('.ci-row:not(.is-done)')) || gs[0]; S.openGrp = first.dataset.g;
    }
    gs.forEach(g=>{
      const closed = phone() && S.openGrp !== g.dataset.g;
      g.classList.toggle('is-collapsed', closed);
      const b = g.querySelector('.ci-gh'); b.setAttribute('aria-expanded', closed ? 'false' : 'true'); b.disabled = !phone();
    });
    groupCounts();
  }
  function openGroup(g, scroll){
    S.openGrp = g; applyGroups();
    if(scroll){ const el = $('ciFlow').querySelector('.ci-grp[data-g="' + CSS.escape(g) + '"]'); if(el) el.scrollIntoView({block: 'start', behavior: RM() ? 'auto' : 'smooth'}); }
  }
  /* The detail behind the headline card on phones. */
  function toggleInfo(o){
    S.infoOpen = o; const sh = $('ciInfoSheet'); sh.hidden = !o;
    if(o){ const b = sh.querySelector('.ci-x'); if(b) b.focus(); } else { const h = $('ciFlow').querySelector('.ci-hi'); if(h) h.focus(); }
  }
  let stripObs = null;
  function watchStrip(){
    if(stripObs){ stripObs.disconnect(); stripObs = null; }
    const root = $('ciFlow'), card = root.querySelector('.ci-side .ci-watch');
    root.classList.remove('show-strip');
    if(!card || !phone() || !('IntersectionObserver' in window)) return;
    stripObs = new IntersectionObserver(es=>{ root.classList.toggle('show-strip', !es[0].isIntersecting); }, {root: $('ciBody'), threshold: 0});
    stripObs.observe(card);
  }

  /* The popover opens under its "i" and is shifted so it never runs off either edge of the screen. */
  function placePop(pop){
    pop.style.left = '0px'; pop.style.right = 'auto';
    const r = pop.getBoundingClientRect(), W = document.documentElement.clientWidth, m = 16;
    let dx = 0;
    if(r.right > W - m) dx = (W - m) - r.right;
    if(r.left + dx < m) dx = m - r.left;
    pop.style.left = dx + 'px';
  }

  /* "Debts and dividends": the existing panel (15-wealth-board.js), on top of the flow. It sits in the
     Wealth page, which is hidden when the flow was opened from elsewhere, so it moves to the app root. */
  function openDebtsPanel(){
    const panel = $('wlUpdPanel'), scrim = $('wlUpdScrim'), app = $('clientApp');
    if(!panel || !TEI.wealthPage) return;
    if(panel.parentNode !== app){ app.appendChild(scrim); app.appendChild(panel); }
    if(!panel._ciWatch){
      panel._ciWatch = true;
      // When it closes, draw the flow again so debt balances and totals are current.
      new MutationObserver(()=>{ if(panel.hidden && S.open){ const t = S.rowKey; render(); } }).observe(panel, {attributes: true, attributeFilter: ['hidden']});
    }
    TEI.wealthPage.openUpdate();
  }

  /* ---------- keyboard height (phone): the Next bar stays above it ---------- */
  function sizeToViewport(){
    const el = $('ciFlow'); if(!el || el.hidden) return;
    const vv = window.visualViewport;
    const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    el.style.setProperty('--ci-kb', kb + 'px');
    el.style.setProperty('--ci-vh', (vv ? vv.height : window.innerHeight) + 'px');
    el.style.setProperty('--ci-ot', (vv ? vv.offsetTop : 0) + 'px');
    el.classList.toggle('kb-open', kb > 80);
    const top = el.querySelector('.ci-top'), strip = el.querySelector('.ci-strip');
    const tb = top ? top.offsetHeight : 0, sb = strip && strip.offsetParent ? strip.offsetHeight : 0;
    el.style.setProperty('--ci-top', (tb + sb) + 'px');
    const fb = el.querySelector('.ci-foot');
    el.style.setProperty('--ci-hf', (tb + (fb ? fb.offsetHeight : 0)) + 'px');
  }

  /* ---------- open and close ---------- */
  function open(opts){
    opts = opts || {};
    const c = client(); if(!c) return;
    build();
    const was = S.open;
    if(!was) S.month = opts.month || targetKey(c); else if(opts.month) S.month = opts.month;
    S.lastFocus = was ? S.lastFocus : document.activeElement;
    const p = readProgress();
    let step = stepAlias(opts.step || (p && p.step)), row = opts.row || (!opts.step && p && p.row) || null;
    if(!S.snap) S.snap = true;
    baseline(c);
    // A calm first screen, once a month, when starting fresh. Resuming, or a link to a section, goes straight in.
    const fresh = !was && !p && !row && (!opts.step || opts.step === 'balances') && !lsGet(skey('intro', c)) && (status(c).done === 0 || new URLSearchParams(location.search).get('intro') === '1');
    if(fresh) step = 'intro';
    S.open = true; S.step = step; S.rowKey = row; S.prev = {}; S.cfp = {}; S.last = {};
    const el = $('ciFlow'); el.hidden = false; $('ciScrim').hidden = false;
    document.documentElement.classList.add('ci-lock');
    // Opened from a step link: that link already has its own history entry (21-step-links.js), whose Back
    // closes the flow and returns to Home. Otherwise the flow takes one entry, so Back closes it.
    S.viaLink = !!(history.state && history.state.wosFocus);
    if(!S.hist && !S.viaLink){ try{ history.pushState({wosCheckIn: true}, '', location.href); S.hist = true; }catch(e){} }
    render(); sizeToViewport(); saveProgress();
    const main = $('ciMain');
    let focusEl = null;
    if(row) focusEl = main.querySelector('.ci-in[data-key="' + CSS.escape(row) + '"]');
    if(!focusEl){
      const first = Array.from(main.querySelectorAll('.ci-row')).find(r=> !r.classList.contains('is-done'));
      focusEl = first ? first.querySelector('.ci-in') : main.querySelector('.ci-in');
    }
    if(!(S.step === 'summary') && focusEl && !phone()) focusEl.focus({preventScroll: true});
    if(focusEl && row) focusEl.scrollIntoView({block: 'start'});
    else if(focusEl && phone()) { /* leave the keyboard down until a row is tapped */ }
  }
  function close(fromFinish){
    if(!S.open) return;
    flushDraft(); if(!fromFinish) saveProgress();
    S.open = false; S.month = null; S.notesOpen = false; S.infoOpen = false; if(stripObs){ stripObs.disconnect(); stripObs = null; }
    const el = $('ciFlow'); if(el) el.hidden = true;
    const scr = $('ciScrim'); if(scr) scr.hidden = true;
    document.documentElement.classList.remove('ci-lock');
    const wasHist = S.hist; S.hist = false;
    // A link opened it with ?focus=check-in: take that off the address so a reload does not reopen it.
    if(S.viaLink){ S.viaLink = false; stripLinkParams(); }
    if(wasHist && history.state && history.state.wosCheckIn){ try{ S.closing = true; history.back(); }catch(e){} }
    if(S.lastFocus && document.body.contains(S.lastFocus) && S.lastFocus.offsetParent){ try{ S.lastFocus.focus(); }catch(e){} }
    if(S.dirty || fromFinish){ S.dirty = false; if(TEI.app && TEI.app.rerenderCurrentPage) TEI.app.rerenderCurrentPage(); }
    else refreshButtons();
  }
  function stripLinkParams(){
    try{
      const u = new URL(location.href), o = u.searchParams.get('open');
      if(o === 'check-in' || o === 'update-balances' || o === 'month-update'){ u.searchParams.delete('focus'); u.searchParams.delete('open'); history.replaceState(history.state, '', u.pathname + (u.search || '') + u.hash); }
    }catch(x){}
  }
  /* Back closes the flow and returns to where it was opened (called first by 16-app). */
  function onPopState(e){
    if(S.closing){
      S.closing = false;
      return true;
    }
    if(!S.open) return false;
    if(S.viaLink) return false; // the step link's own Back closes it and returns to Home
    S.hist = false;
    close();
    return true;
  }

  /* The Home and Wealth buttons read "Continue check-in" while one is part done. */
  function refreshButtons(){
    const c = client(); if(!c) return;
    const b = $('wlUpdateBtn');
    if(b) b.textContent = status(c).partial ? 'Continue check-in' : 'Update';
    const cb = $('startCheckInBtn');
    if(cb) cb.textContent = status(c).partial ? 'Continue check-in' : 'Start check-in';
  }

  /* ---------- wiring ---------- */
  function wire(){
    document.addEventListener('click', e=>{
      if(e.target.closest('#startCheckInBtn')){ open({step: 'month'}); }
      else if(e.target.closest('[data-ci-open]')){ e.preventDefault(); const b = e.target.closest('[data-ci-open]'); if(TEI.cashflowPage && TEI.cashflowPage.sheet) TEI.cashflowPage.sheet(false); open({step: b.dataset.ciOpen || 'balances'}); }
    });
    if(window.matchMedia) matchMedia('(max-width:860px)').addEventListener('change', ()=>{ if(S.open){ applyGroups(); watchStrip(); sizeToViewport(); } });
    if(window.visualViewport){ visualViewport.addEventListener('resize', sizeToViewport); visualViewport.addEventListener('scroll', sizeToViewport); }
    window.addEventListener('resize', sizeToViewport);
    window.addEventListener('beforeunload', ()=>{ flushDraft(); });
    window.addEventListener('pagehide', ()=>{ flushDraft(); });
    document.addEventListener('visibilitychange', ()=>{ if(document.hidden) flushDraft(); });
  }
  document.addEventListener('DOMContentLoaded', wire);

  TEI.checkIn = {targetKey, monthName,open, close, status, onPopState, refreshButtons, parseAmount, isOpen: ()=> S.open};
})();
