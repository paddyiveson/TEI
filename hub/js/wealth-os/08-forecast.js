window.TEI = window.TEI || {};
TEI.render = TEI.render || {};

(function(){
  /* ================================================================
     FORECAST in the quiet design (the mockup)
     Hero card: the pot at retirement, Above your number, Free at, Your
     number, and the path to 90. Your plan: growth 2/5/8% and three
     sliders (moving one makes a what if, saved or reset there); More
     settings opens the full inputs (a bottom sheet on phones). How it
     could go: Range (500 paths) or Order (bad or good years first).
     What would move it; From your coach; the assumptions behind a link.
     The maths follows the locked mock-up: yearly steps, growth "a year
     after costs and inflation" (so today's money needs no deflating;
     future money adds 2.5% a year back), 500 market paths with a 13%
     spread, your number = 25 times yearly spending in retirement (or the
     coach's own figure). Saved plan: retirement age and yearly spending
     (migration 009) plus saving rise, one-offs and money view (020).
     ================================================================ */
  const V = TEI.v2;
  const {esc, fmt, fk, sk, CHEV, RM, PHONE, countUp} = V;
  const EXPECTED_RATE = 0.05;
  TEI.calc.EXPECTED_RATE = EXPECTED_RATE; // Home's actual-vs-plan line uses the same middle case
  const END = 90, INFL = 0.025, DEFAULT_RETIRE_AGE = 60, NO_DOB_AGE = 40;
  const $ = id=> document.getElementById(id);
  const root = ()=> document.querySelector('.wo2-fc');
  const q = s=> root().querySelector(s);
  const r1k = n=> Math.round(n/1000)*1000;
  const clone = o=> JSON.parse(JSON.stringify(o));
  const same = (a, b)=> JSON.stringify(a) === JSON.stringify(b);

  /* ---------- the client's plan ---------- */
  function planOf(client){
    const prefs = client.preferences || {};
    const age = V.ageNow(client);
    const AGE0 = age != null ? age : NO_DOB_AGE;
    const budget = TEI.calc.computeBudgetAndFI(client);
    let R = prefs.retirementAge != null ? Number(prefs.retirementAge) : DEFAULT_RETIRE_AGE;
    R = Math.min(Math.max(R, Math.max(55, AGE0 + 1)), Math.max(68, AGE0 + 1));
    return {AGE0, hasAge: age != null,
      plan: {p0: Math.round(TEI.calc.latestNetWorth(client)), pmt: Math.round(TEI.calc.actualTotalSavingInvesting(client)),
        rise: prefs.planSavingRise != null ? Number(prefs.planSavingRise)/100 : 0, R,
        sn: (Number(prefs.planSpendNow)||0)/100, sr: (Number(prefs.planSpendRet)||0)/100,
        sp: Number(prefs.planStatePension)||0, spAge: Number(prefs.planStatePensionAge)||67,
        ys: prefs.yearlySpending != null ? Number(prefs.yearlySpending) : r1k(budget.annualSpend || 0),
        oo: (prefs.planOneOffs || []).map(o=> ({age: Number(o.at != null ? o.at : o.age), amt: Number(o.amt)})).filter(o=> o.age > AGE0 && o.amt)},
      real: true,
      fiOverride: prefs.fiOverride != null ? Number(prefs.fiOverride) : null, mult: Number(prefs.fiMultiple) || 25};
  }

  /* ---------- the model (as the mock-up) ---------- */
  let S = null; // session state: {clientId, AGE0, PLAN, draft, mode, rate, real, ...}
  const cur = ()=> S.mode === 'whatif' ? S.draft : S.PLAN;
  const contrib = (p, a)=> a < p.R ? p.pmt*12*Math.pow(1 + p.rise, a - S.AGE0) : 0;
  // Yearly spending: today's figure moves by sn a year until you retire, then by sr a year after.
  const spendAt = (p, a)=> a < p.R ? 0 : p.ys*Math.pow(1 + (p.sn||0), p.R - S.AGE0)*Math.pow(1 + (p.sr||0), a - p.R);
  // What the pot has to pay for in a year: spending less the State Pension once it has started.
  const needAt = (p, a)=> Math.max(0, spendAt(p, a) - (a >= (p.spAge||67) ? (p.sp||0) : 0));
  const ooAt = (p, a)=> p.oo.filter(o=> o.age === a).reduce((s, o)=> s + o.amt, 0);
  function proj(p, r){
    const out = [p.p0]; let v = p.p0;
    for(let a=S.AGE0; a<END; a++){ v = v*(1 + r) + contrib(p, a) - needAt(p, a) + ooAt(p, a + 1); if(v < 0) v = 0; out.push(v); }
    return out;
  }
  const atR = (p, r)=> proj(p, r)[p.R - S.AGE0];
  const fiNum = p=> S.fiOverride != null ? S.fiOverride : S.mult*p.ys*Math.pow(1 + (p.sn||0), p.R - S.AGE0);
  function fiAge(p, r){
    const F = fiNum(p); if(!(F > 0)) return null;
    let v = p.p0;
    for(let a=S.AGE0; a<=p.R; a++){ if(v >= F) return a; v = v*(1 + r) + contrib(p, a) + ooAt(p, a + 1); }
    return null;
  }
  function mc(p, r){
    let s = 11; const rnd = ()=>{ s = (s*16807) % 2147483647; return s/2147483647; };
    const res = [];
    for(let i=0; i<500; i++){
      let v = p.p0;
      for(let a=S.AGE0; a<p.R; a++){ const z = Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd()); v = Math.max(0, v*(1 + r + 0.13*z) + contrib(p, a) + ooAt(p, a + 1)); }
      res.push(v);
    }
    res.sort((a, b)=> a - b);
    return {p10:res[49], p50:res[249], p90:res[449], res};
  }
  // How often the money lasts to END: the same 500 market paths, run through retirement as well.
  function lifeOdds(p, r){
    let s = 11; const rnd = ()=>{ s = (s*16807) % 2147483647; return s/2147483647; };
    let ok = 0;
    for(let i=0; i<500; i++){
      let v = p.p0, dead = false;
      for(let a=S.AGE0; a<END; a++){
        const z = Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
        v = v*(1 + r + 0.13*z) + contrib(p, a) - needAt(p, a) + ooAt(p, a + 1);
        if(v < 0){ if(a >= p.R){ dead = true; break; } v = 0; }
      }
      if(!dead) ok++;
    }
    return ok/500;
  }
  const SEQ = [-.20, -.12, -.04, .04, .08, .10, .12, .06, 0, -.04];
  function orderPaths(p, r){
    const base = proj(p, r);
    const run = offs=>{ const out = []; let v = base[p.R - S.AGE0];
      for(let a=p.R; a<=END; a++){ out.push(v); const k = a - p.R, ret = r + (k < offs.length ? offs[k] : 0); v = Math.max(0, v*(1 + ret) - needAt(p, a)); }
      return out; };
    return {bad: run(SEQ), good: run(SEQ.slice().reverse())};
  }
  const dv = v=> v; // every figure is in today's money
  const moneyWord = ()=> "in today's money";

  /* ---------- hero: figure at retirement, three stats, the path to 90 ---------- */
  let cd = null, intro = true;
  const nfmt = n=> Math.abs(Math.round(n)).toLocaleString('en-GB');
  function drawHero(){
    const p = cur(), m = proj(p, S.rate), pl = proj(S.PLAN, S.rate);
    const ages = m.map((_, i)=> S.AGE0 + i), wi = S.mode === 'whatif' && !same(S.draft, S.PLAN);
    const series = [{v: m.map((x, i)=> dv(x, S.AGE0 + i)), main:1}];
    if(wi) series.push({v: pl.map((x, i)=> dv(x, S.AGE0 + i)), ghost:1});
    const F = fiNum(p), vR = dv(m[p.R - S.AGE0], p.R);
    const big = q('.x-big');
    big.innerHTML = '<span class="fz-cur">£</span><span class="x-bign"></span>';
    if(intro) countUp(q('.x-bign'), r1k(vR), nfmt, 900); else q('.x-bign').textContent = nfmt(r1k(vR));
    q('.x-at').textContent = 'at ' + p.R;
    const fa = fiAge(p, S.rate), st = (k, v, c)=> '<span><small>' + k + '</small><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b></span>';
    const sFree = st('Free at', !(F > 0) ? '–' : fa != null ? fa : 'Not by ' + p.R), sNum = st('Your number', F > 0 ? sk(dv(F, p.R)) : '–');
    let stats;
    if(!(F > 0)) stats = '<span class="fz-none">Add your yearly spending to see your number</span>';
    else if(!wi){ const gap = dv(m[p.R - S.AGE0] - F, p.R);
      stats = st(gap >= 0 ? 'Above your number' : 'Short of your number', (gap >= 0 ? '<i class="fz-tri">▲</i>' : '<i class="fz-tri">▼</i>') + fk(Math.abs(gap)), gap >= 0 ? 'up' : 'dn') + sFree + sNum; }
    else { const d = vR - dv(pl[p.R - S.AGE0], p.R); // against your plan at the same age
      stats = st('On your plan', (d >= 0 ? '+' : '−') + fk(Math.abs(d)), d >= 0 ? 'up' : 'dn') + sFree + sNum; }
    q('.x-stats').innerHTML = stats;
    {
      const s0 = spendAt(p, p.R), vr = m[p.R - S.AGE0], gr = vr*S.rate, pc = Math.round(S.rate*100) + '%';
      let why = '';
      if(s0 > 0){
        const dead = m.findIndex((x, i)=> i > p.R - S.AGE0 && x <= 0);
        const at = 'At ' + p.R + ' you would spend about ' + sk(s0) + ' a year. ';
        if(gr >= s0) why = at + 'On steady returns the pot earns about ' + sk(gr) + ' a year, so it keeps growing.';
        else if(dead > 0) why = at + 'On steady returns the pot only earns about ' + sk(gr) + ', so the money runs out at ' + ages[dead] + '.';
        else why = at + 'On steady returns the pot earns about ' + sk(gr) + ', so the money lasts to ' + END + '.';
      }
      const cl = TEI.app.state.client;
      if(why && cl && S.hasAge){
        const acc = TEI.calc.pensionAccessAge(cl), pen = Math.max(0, Math.round(TEI.calc.latestPensionValue(cl)));
        if(p.R < acc && pen > 0){
          // Grow today's pension value to the retirement age: steady return plus current pension contributions.
          const yrs = Math.max(0, p.R - S.AGE0), g = EXPECTED_RATE;
          const pc = cl.accounts.filter(a=>a.type==='pension').reduce((s,a)=> s + (Number(a.contributionPersonal)||0) + (Number(a.contributionSacrifice)||0), 0) * 12;
          let pv = pen; for(let i = 0; i < yrs; i++) pv = pv * (1 + g) + pc;
          why += ' About ' + sk(Math.round(pv)) + ' of your pot at ' + p.R + ' is in pensions (' + sk(pen) + ' today, growing, with your pension payments), which cannot be used until ' + acc + '.';
        }
      }
      q('.x-why').textContent = why; q('.x-why').hidden = !why;
    }
    cd = {ages, series, F: F > 0 ? dv(F, p.R) : null, R: p.R};
    /* The scale follows the what if, your number and where your plan sits at its own retirement age.
       Your plan line can compound far past all of that (65 years at 5%), so it is cut at the top and labelled. */
    const gR = wi ? series[1].v[Math.max(0, ages.indexOf(S.PLAN.R))] : 0;
    const all = series[0].v.concat(cd.F ? [cd.F] : [], wi ? [gR] : []), mx = Math.max(...all)*1.06 || 1, n = ages.length;
    const X = i=> i/(n - 1)*800, Y = v=> 198 - v/mx*170;
    const path = v=> v.map((x, i)=> (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x).toFixed(1)).join('');
    const ri = ages.indexOf(cd.R), mv = series[0].v;
    let h = '<defs><linearGradient id="fzga" x1="0" y1="0" x2="0" y2="1"><stop class="s0" offset="0"/><stop class="s1" offset="1"/></linearGradient></defs>';
    h += '<path class="fz-a" d="' + path(mv) + 'L800 200L0 200Z"/>';
    h += '<line class="fz-rl" x1="' + X(ri) + '" y1="0" x2="' + X(ri) + '" y2="200" vector-effect="non-scaling-stroke"/>';
    if(cd.F) h += '<line class="fz-nl" x1="0" y1="' + Y(cd.F) + '" x2="800" y2="' + Y(cd.F) + '" vector-effect="non-scaling-stroke"/>';
    let ghostTop = null;
    if(wi){
      let d = '';
      for(let i=0; i<series[1].v.length; i++){
        const v = series[1].v[i];
        if(v > mx){ d += (i ? 'L' : 'M') + X(i).toFixed(1) + ' 0'; ghostTop = {i, end: series[1].v[series[1].v.length - 1]}; break; }
        d += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1);
      }
      h += '<path class="fz-gh" d="' + d + '" vector-effect="non-scaling-stroke"/>';
    }
    h += '<path class="fz-l" d="' + path(mv) + '" vector-effect="non-scaling-stroke"/>';
    const fi = cd.F ? mv.findIndex(x=> x >= cd.F) : -1, pc = (i, v)=> 'left:' + (X(i)/8) + '%;top:' + (Y(v)/2) + '%';
    let labels = '';
    if(fi > 0 && fi <= ri) labels += '<span class="fz-dot" style="' + pc(fi, mv[fi]) + '"></span><span class="fz-lb" style="' + pc(fi, mv[fi]) + '">Free at ' + ages[fi] + '</span>';
    if(ghostTop) labels += '<span class="fz-lb ghost top" style="left:' + (X(ghostTop.i)/8) + '%;top:0">Your plan keeps climbing, to ' + sk(series[1].v[series[1].v.length - 1]) + ' by ' + END + '</span>';
    // The dashed plan keeps building until its own retirement age, so mark where that is.
    if(wi && S.PLAN.R !== p.R){ const gi = ages.indexOf(S.PLAN.R); if(gi >= 0) labels += '<span class="fz-dot ghost" style="' + pc(gi, series[1].v[gi]) + '"></span><span class="fz-lb ghost" style="' + pc(gi, series[1].v[gi]) + '">Your plan retires at ' + S.PLAN.R + '</span>'; }
    if(cd.F) labels += '<span class="fz-nlb" style="top:' + (Y(cd.F)/2) + '%">Your number <b>' + sk(cd.F) + '</b></span>';
    q('.x-csvg').innerHTML = h; q('.x-clabs').innerHTML = labels;
    q('.x-ckey').innerHTML = wi ? '<span><i></i>What if</span><span><i class="dash"></i>Your plan</span>' : '';
    const ticks = [ages[0], cd.R, END].filter((t, i, a)=> a.indexOf(t) === i);
    q('.x-axis').innerHTML = ticks.map(t=> '<span style="left:' + ((t - ages[0])/(n - 1)*100) + '%">' + t + '</span>').join('');
    const chart = q('.x-chart');
    if(intro && !RM()){ chart.classList.remove('drawin'); void chart.offsetWidth; chart.classList.add('drawin'); }
    q('.x-csvg').setAttribute('aria-label', 'Projected wealth from age ' + ages[0] + ' to ' + END + ", in today's money");
    q('.x-adjend').textContent = fk(dv(atR(S.draft, S.rate), S.draft.R)) + ' at ' + S.draft.R;
  }

  /* ---------- Your plan: growth, three sliders ---------- */
  function drawClose(){
    const p = cur();
    const sv = q('.x-sav'); sv.max = String(Math.max(3000, Math.ceil(p.pmt/500)*500)); sv.value = p.pmt; sv.style.setProperty('--p', (p.pmt/sv.max*100) + '%'); q('.x-sval').textContent = fmt(p.pmt);
    const sp = q('.x-spd'); sp.max = String(Math.max(80000, Math.ceil(p.ys/10000)*10000)); sp.value = p.ys; sp.style.setProperty('--p', ((p.ys - sp.min)/(sp.max - sp.min)*100) + '%'); q('.x-spval').textContent = fmt(p.ys) + ' a year';
    q('.x-lsn').textContent = 'Yearly change to ' + p.R; q('.x-lsr').textContent = 'Yearly change after ' + p.R;
    q('.x-spret').textContent = fmt(Math.round(spendAt(p, p.R))) + ' at ' + p.R;
    const rg = q('.x-ret'); rg.min = String(Math.max(55, S.AGE0 + 1)); rg.max = String(Math.max(68, S.AGE0 + 1)); rg.value = p.R;
    rg.style.setProperty('--p', ((p.R - rg.min)/Math.max(1, rg.max - rg.min)*100) + '%'); q('.x-retval').textContent = p.R;
    q('.x-try').hidden = S.mode !== 'whatif' || same(S.draft, S.PLAN);
    q('.x-act').hidden = same(S.draft, S.PLAN);
  }

  /* ---------- How it could go (Range | Order) and What would move it ---------- */
  const STEPS = [
    {n:()=> 'Save £100 more a month', f:x=>{ x.pmt += 100; }},
    {n:()=> 'Raise your saving 1% a year', f:x=>{ x.rise = Math.round((x.rise + 0.01)*1000)/1000; }},
    {n:()=> 'Add a £5,000 bonus at ' + Math.max(40, S.AGE0 + 1), f:x=>{ x.oo.push({age: Math.max(40, S.AGE0 + 1), amt:5000}); }}];
  function drawRange(p){
    const R = p.R, F = fiNum(p), qq = mc(p, S.rate);
    const P10 = dv(qq.p10, R), P50 = dv(qq.p50, R), P90 = dv(qq.p90, R), Fd = dv(F, R);
    const vals = qq.res.map(v=> dv(v, R));
    /* The scale is set by the latest retirement age on the slider, so it holds still while Retire at
       moves: the hill slides past your number instead of the number sliding along a rescaled axis. */
    const RMAX = Math.max(68, S.AGE0 + 1), top = R === RMAX ? qq : mc(Object.assign({}, p, {R: RMAX}), S.rate);
    const mx = Math.max(dv(top.res[484], RMAX), vals[484], F > 0 ? Fd*1.08 : 0, 1);
    if(F > 0){ const ok = vals.filter(v=> v >= Fd).length/vals.length; q('.x-rnglead').innerHTML = '<b>' + Math.round(ok*100) + '%</b><span>of 500 paths reach your number</span>'; }
    else q('.x-rnglead').innerHTML = '9 in 10 paths reach <b>' + fk(P10) + '</b>';
    { const lo = lifeOdds(p, S.rate); q('.x-life').textContent = F > 0 || p.ys > 0 ? 'The money lasts to ' + END + ' in ' + Math.round(lo*100) + '% of the 500 paths.' : ''; }
    const NB = 48, bins = new Array(NB).fill(0); vals.forEach(v=>{ if(v > mx) return; bins[Math.min(NB - 1, Math.floor(v/mx*NB))]++; });
    const sm = bins.map((_, i)=> (bins[i-1]||0)*.25 + bins[i]*.5 + (bins[i+1]||0)*.25), bm = Math.max(...sm, 1);
    const pts = sm.map((c, i)=> [((i + .5)/NB*800), 110 - c/bm*100]);
    const d = 'M0 110 ' + pts.map(pp=> 'L' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1)).join(' ') + ' L800 110 Z';
    const x10 = Math.min(P10, mx)/mx*800, x90 = Math.min(P90, mx)/mx*800;
    q('.x-dens').innerHTML = '<svg viewBox="0 0 800 110" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="fzmid"><rect x="' + x10 + '" y="0" width="' + (x90 - x10) + '" height="110"/></clipPath></defs>' +
      '<path class="fd-all" d="' + d + '"/><path class="fd-mid" d="' + d + '" clip-path="url(#fzmid)"/></svg>' +
      (F > 0 ? '<span class="fz-num' + (Math.min(Fd, mx)/mx > .8 ? ' flip' : '') + '" style="left:' + (Math.min(Fd, mx)/mx*100).toFixed(2) + '%"><span>Your number</span></span>' : '');
    q('.x-dmk').innerHTML = '<div><b>' + sk(P10) + '</b><span>1 in 10 do worse</span></div><div class="m"><b>' + sk(P50) + '</b><span>Middle path</span></div><div><b>' + sk(P90) + '</b><span>1 in 10 do better</span></div>';
  }
  function drawOrder(p){
    const o = orderPaths(p, S.rate), ages = o.bad.map((_, i)=> p.R + i), n = ages.length;
    const bad = o.bad.map((x, i)=> dv(x, ages[i])), good = o.good.map((x, i)=> dv(x, ages[i]));
    const ob = o.bad.findIndex(x=> x <= 0), og = o.good.findIndex(x=> x <= 0);
    if(ob >= 0 && og < 0) q('.x-ordlead').innerHTML = 'Bad years first runs out at <b>' + ages[ob] + '</b>';
    else { const i75 = Math.max(0, Math.min(n - 1, 75 - p.R)); q('.x-ordlead').innerHTML = '<b>' + fk(Math.abs(good[i75] - bad[i75])) + '</b> apart at ' + ages[i75]; }
    const mx = Math.max(...bad, ...good)*1.06 || 1, X = i=> i/Math.max(1, n - 1)*800, Y = v=> 118 - v/mx*112;
    const path = v=> v.map((x, i)=> (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x).toFixed(1)).join('');
    const i75 = 75 - p.R;
    q('.x-och').innerHTML = '<svg viewBox="0 0 800 120" preserveAspectRatio="none" aria-hidden="true"><path class="fo-gr" d="M0 1H800M0 40H800M0 80H800M0 119H800" vector-effect="non-scaling-stroke"/>' +
      (i75 > 0 && i75 < n - 1 ? '<path class="fo-75" d="M' + X(i75) + ' 0V120" vector-effect="non-scaling-stroke"/>' : '') +
      '<path class="fo-b" d="' + path(bad) + '" vector-effect="non-scaling-stroke"/><path class="fo-g" d="' + path(good) + '" vector-effect="non-scaling-stroke"/></svg>' +
      '<span class="fo-e g" style="left:100%;top:' + (Y(good[n - 1])/1.2) + '%"></span><span class="fo-e" style="left:100%;top:' + (Y(bad[n - 1])/1.2) + '%"></span>';
    const ticks = [p.R, p.R + 10, 75, END].filter((t, i, a)=> t >= p.R && t <= END && a.indexOf(t) === i && (t === p.R || t === END || (END - t > 4 && t - p.R > 4))).sort((a, b)=> a - b);
    q('.x-oax').innerHTML = ticks.map(t=> '<span style="left:' + ((t - p.R)/Math.max(1, n - 1)*100) + '%">' + t + '</span>').join('');
  }
  function drawBand(){
    const p = cur(), R = p.R;
    q('.x-rg').hidden = S.ord === 'o'; q('.x-or').hidden = S.ord !== 'o';
    q('.x-tog').querySelectorAll('button').forEach(b=> b.setAttribute('aria-pressed', b.dataset.o === S.ord ? 'true' : 'false'));
    if(S.ord === 'o') drawOrder(p); else drawRange(p);
    q('.x-know').innerHTML = [
      ['Growth a year, after costs and inflation', Math.round(S.rate*100) + '%'],
      ['Money values', "Today's money, so inflation is already taken out"],
      ['Saving', 'Stops the year you retire'],
      ['Spending change until you retire', (p.sn ? (p.sn > 0 ? '+' : '−') + Math.abs(+(p.sn*100).toFixed(1)) + '% a year' : 'No change')],
      ['Spending change in retirement', (p.sr ? (p.sr > 0 ? '+' : '−') + Math.abs(+(p.sr*100).toFixed(1)) + '% a year' : 'No change')],
      ['State Pension', p.sp ? fmt(p.sp) + ' a year from ' + p.spAge : 'Not included'],
      ['Starting pot', 'Your accounts, pensions included, property left out'],
      ].concat(((TEI.app.state.client || {}).wealth || {}).liabilities && TEI.app.state.client.wealth.liabilities.some(l=> (Number(l.balance)||0) > 0) ? [['Your debts', 'Not taken off the pot. Repayments inside your spending carry on every year, so lower your spending if they will be cleared before you retire']] : []).concat([
      ['Each year in retirement', 'Pot grows by the rate, then spending comes out'],
      ['Range of outcomes', '500 market paths'],
      ['Your number', '25 times spending at retirement, before any State Pension']]).map(k=> '<li><span>' + k[0] + '</span><b>' + k[1] + '</b></li>').join('');
    const base = atR(p, S.rate);
    q('.x-steps').innerHTML = '<h2 class="fz-lab">What would move it<span class="fz-hs">at ' + Math.round(S.rate*100) + '%</span></h2>' + STEPS.map((s, i)=>{
      const q2 = clone(p); s.f(q2); const dd = dv(atR(q2, S.rate), R) - dv(base, R);
      return '<button type="button" class="fz-lv" data-i="' + i + '"><span>' + s.n() + '</span><b>' + (dd >= 0 ? '+' : '−') + sk(Math.abs(dd)) + '<small> at ' + R + '</small></b>' + CHEV + '</button>'; }).join('');
    q('.x-steps').querySelectorAll('.fz-lv').forEach(b=> b.onclick = ()=>{
      S.draft = clone(cur()); STEPS[+b.dataset.i].f(S.draft); setMode('whatif', true);
      q('.fz-hero').scrollIntoView({behavior: RM() ? 'auto' : 'smooth', block:'start'}); TEI.app.showToast('Showing it as a what if. Save it or reset in Your plan.'); });
  }

  /* ---------- From your coach ---------- */
  function drawNote(client){
    const n = V.note(client, 'forecast');
    const doc = TEI.forecastView && TEI.forecastView.latest ? TEI.forecastView.latest(client) : null;
    const saved = (client.preferences||{}).planSavedAt || S.savedAt;
    const stale = n ? V.staleLine(n, saved) : '';
    const txt = n ? '<p class="fz-ct">' + esc(n.text) + '</p><p class="fz-sig">' + V.coachName() + (n.dateTxt ? ' · ' + n.dateTxt : '') + (stale ? ' · ' + stale : '') + '</p>' + V.noteMore(client, 'forecast')
      : '<p class="fz-ct">Your coach adds a detailed forecast after your plan session.</p>';
    const link = doc ? '<button type="button" class="fz-link x-opendoc"><span>Open your detailed forecast</span>' + CHEV + '</button>'
      : '<button type="button" class="fz-link x-ask"><span>Ask your coach</span>' + CHEV + '</button>';
    const slot = q('.x-noteslot');
    slot.innerHTML = '<h2 class="fz-lab">From your coach</h2><div class="fz-cb">' + txt + '</div>' + link;
    V.bindNoteMore(slot);
    const od = slot.querySelector('.x-opendoc'); if(od) od.onclick = ()=> TEI.forecastView.open(doc.id, 'planning');
    const ask = slot.querySelector('.x-ask'); if(ask) ask.onclick = ()=>{ const f = document.getElementById('feedbackFabBtn'); if(f) f.click(); else TEI.app.showPage('mydetails'); };
  }

  /* ---------- controls ---------- */
  function setMode(m, keep){
    S.mode = m;
    if(m === 'whatif' && !keep && same(S.draft, S.PLAN)) openAdj(true);
    render();
  }
  function openAdj(o){
    const adj = q('.adj'), ab = q('.x-more'), scrim = q('.scrim');
    adj.hidden = !o; ab.setAttribute('aria-expanded', o ? 'true' : 'false'); scrim.hidden = !(o && PHONE()); root().classList.toggle('sheet-open', !!(o && PHONE()));
    if(o){ fillAdj(); if(PHONE()){ const f = adj.querySelector('input'); if(f) f.focus(); } }
  }
  function fillAdj(){
    q('.x-inpmt').value = S.draft.pmt; q('.x-inp0').value = S.draft.p0; q('.x-inys').value = S.draft.ys; q('.x-inrise').value = +(S.draft.rise*100).toFixed(1);
    q('.x-insp').value = S.draft.sp || 0; q('.x-inspa').value = S.draft.spAge || 67; q('.x-insn').value = +(S.draft.sn*100).toFixed(1); q('.x-insr').value = +(S.draft.sr*100).toFixed(1);
    const ooAge = q('.x-ooage'); ooAge.min = String(S.AGE0 + 1); ooAge.max = String(END - 1); if(!ooAge.value) ooAge.value = String(Math.min(END - 1, S.AGE0 + 6)); sizeInputs();
    q('.x-oolist').innerHTML = S.draft.oo.map((o, i)=> '<span class="oo"><span class="fig">' + (o.amt < 0 ? '−' : '+') + fmt(Math.abs(o.amt)) + '</span> at ' + o.age + '<button type="button" data-i="' + i + '" aria-label="Remove this one-off"><svg viewBox="0 0 12 12" width="10" height="10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6"/></svg></button></span>').join('');
    q('.x-oolist').querySelectorAll('button').forEach(b=> b.onclick = ()=>{ S.draft.oo.splice(+b.dataset.i, 1); edited(); });
  }
  // Each underline is only as long as the number it sits under.
  function sizeInputs(){ q('.adj').querySelectorAll('.money input[type="number"]').forEach(i=>{ i.style.width = Math.max(3, String(i.value).length + 2) + 'ch'; }); }
  function edited(){ S.mode = 'whatif'; fillAdj(); render(); }
  async function savePlan(){
    const client = TEI.app.state.client; if(!client) return;
    const prefs = client.preferences = client.preferences || {};
    const before = Object.assign({}, prefs);
    if(S.hasAge) prefs.retirementAge = S.draft.R;
    prefs.yearlySpending = S.draft.ys;
    prefs.planSavingRise = Math.round(S.draft.rise*1000)/10;
    prefs.planOneOffs = S.draft.oo.map(o=> ({at:o.age, amt:o.amt}));
    prefs.planSpendNow = Math.round(S.draft.sn*1000)/10; prefs.planSpendRet = Math.round(S.draft.sr*1000)/10;
    prefs.planStatePension = S.draft.sp || 0; prefs.planStatePensionAge = S.draft.spAge || 67;
    prefs.planReal = true;
    prefs.planSavedAt = new Date().toISOString();
    const btns = [q('.x-save'), q('.x-save2')]; btns.forEach(b=> b.disabled = true);
    try{ await TEI.wealthOS.saveCashflowSettings(client.meta.clientId, client); }
    catch(err){
      console.error('Wealth OS: could not save the plan', err);
      Object.keys(prefs).forEach(k=> delete prefs[k]); Object.assign(prefs, before);
      btns.forEach(b=> b.disabled = false); TEI.app.showToast('That did not save. Please try again.'); return;
    }
    btns.forEach(b=> b.disabled = false);
    S.savedAt = prefs.planSavedAt;
    S.PLAN = clone(S.draft);
    drawNote(client); setMode('plan', true); openAdj(false); TEI.app.showToast('Saved as your plan');
  }
  function render(){
    q('.x-dirty').hidden = same(S.draft, S.PLAN);
    drawHero(); drawClose(); drawBand();
  }

  let wired = false;
  function wireOnce(){
    if(wired) return; wired = true;
    q('.x-tog').querySelectorAll('button').forEach(b=> b.onclick = ()=>{ S.ord = b.dataset.o; drawBand(); });
    q('.x-rates').querySelectorAll('button').forEach(b=> b.onclick = ()=>{ S.rate = +b.dataset.r; q('.x-rates').querySelectorAll('button').forEach(x=> x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); render(); });
    const slide = (k, v)=>{ S.draft[k] = v; S.mode = 'whatif'; if(!q('.adj').hidden) fillAdj(); render(); };
    q('.x-sav').addEventListener('input', e=> slide('pmt', +e.target.value));
    q('.x-spd').addEventListener('input', e=> slide('ys', +e.target.value));
    q('.x-save2').onclick = savePlan;
    q('.x-reset2').onclick = ()=>{ S.draft = clone(S.PLAN); if(!q('.adj').hidden) fillAdj(); setMode('plan', true); TEI.app.showToast('Back to your figures'); };
    q('.x-ret').addEventListener('input', e=>{ const v = +e.target.value; if(S.mode === 'whatif') S.draft.R = v; else { S.PLAN.R = v; S.draft.R = v; } render(); });
    q('.adj').addEventListener('input', sizeInputs);
    q('.x-more').onclick = ()=> openAdj(q('.adj').hidden);
    q('.scrim').onclick = ()=> openAdj(false);
    q('.x-done').onclick = ()=> openAdj(false);
    [['x-inpmt', 'pmt', 1], ['x-inp0', 'p0', 1], ['x-inys', 'ys', 1], ['x-inrise', 'rise', .01]].forEach(([c, k, m])=> q('.' + c).addEventListener('input', e=>{
      const v = parseFloat(e.target.value); if(isNaN(v) || v < 0) return;
      S.draft[k] = Math.round(v*m*10000)/10000; S.mode = 'whatif'; render(); }));
    let ooDir = 'out';
    q('.dir').querySelectorAll('button').forEach(b=> b.onclick = ()=>{ ooDir = b.dataset.d; q('.dir').querySelectorAll('button').forEach(x=> x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); });
    q('.x-ooadd').onclick = ()=>{
      const a = parseInt(q('.x-ooage').value, 10), m = parseFloat(q('.x-ooamt').value);
      if(!(a > S.AGE0 && a < END) || !(m > 0)){ TEI.app.showToast('Enter an age from ' + (S.AGE0 + 1) + ' to ' + (END - 1) + ' and an amount'); return; }
      S.draft.oo.push({age:a, amt: ooDir === 'out' ? -m : m}); edited(); };
    [['x-insp', 'sp'], ['x-inspa', 'spAge']].forEach(([c, k])=> q('.' + c).addEventListener('input', e=>{ const v = parseFloat(e.target.value); if(isNaN(v) || v < 0) return; S.draft[k] = k === 'spAge' ? Math.min(80, Math.max(55, Math.round(v))) : v; S.mode = 'whatif'; render(); }));
    [['x-insn', 'sn'], ['x-insr', 'sr']].forEach(([c, k])=> q('.' + c).addEventListener('input', e=>{ const v = parseFloat(e.target.value); if(isNaN(v)) return; S.draft[k] = Math.max(-10, Math.min(10, v))/100; S.mode = 'whatif'; render(); }));
    q('.x-reset').onclick = ()=>{ S.draft = clone(S.PLAN); fillAdj(); render(); TEI.app.showToast('Back to your figures'); };
    q('.x-save').onclick = savePlan;
    q('.x-asm').onclick = ()=>{ const k = q('.x-know'), o = k.hidden; k.hidden = !o; q('.x-asm').setAttribute('aria-expanded', o ? 'true' : 'false'); };
    document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && root() && !q('.adj').hidden && PHONE()) openAdj(false); });
    const chart = q('.x-chart'), tip = q('.x-tip'), vl = q('.x-vline');
    chart.addEventListener('pointermove', e=>{
      if(!cd) return;
      const r = chart.getBoundingClientRect(), n = cd.ages.length; let i = Math.round((e.clientX - r.left)/r.width*(n - 1)); i = Math.max(0, Math.min(n - 1, i));
      const x = i/(n - 1)*100; vl.style.display = tip.style.display = 'block'; vl.style.left = x + '%'; tip.style.left = Math.min(Math.max(x, 12), 88) + '%';
      tip.innerHTML = '<span>Age ' + cd.ages[i] + '</span>' + cd.series.map(s=> '<i class="' + (s.ghost ? 'gh' : '') + '"></i><b>' + fk(s.v[i]) + '</b>').join('');
    });
    chart.addEventListener('pointerleave', ()=>{ vl.style.display = tip.style.display = 'none'; });
    window.addEventListener('resize', ()=>{ if(root() && !q('.adj').hidden) q('.scrim').hidden = !PHONE(); });
  }

  /* Forecast's model for other pages (Cashflow's Scenario corner): the
     client's own plan at 5% a year after inflation, with a different
     monthly saving. Same maths as this page. */
  function withPlan(client, fn){
    const keep = S;
    const P = planOf(client);
    S = {AGE0:P.AGE0, fiOverride:P.fiOverride, mult:P.mult, real:true, PLAN:P.plan, draft:P.plan, mode:'plan', rate:EXPECTED_RATE};
    try{ return fn(P); } finally { S = keep; }
  }
  TEI.forecast = {
    project(client, monthly){
      return withPlan(client, P=>{
        const p = Object.assign({}, P.plan, {pmt: monthly});
        const fa = fiAge(p, EXPECTED_RATE);
        return {age:P.AGE0, retireAge:p.R, atRetire: atR(p, EXPECTED_RATE), fiAge: fa, fiLabel: fa != null ? 'Free at ' + fa : 'Not by ' + p.R};
      });
    },
    /* Opens Forecast in What if with the monthly saving raised (Cashflow's "See it on Forecast"). */
    whatIf(extraMonthly){ pendingWhatIf = extraMonthly; TEI.app.showPage('planning'); }
  };
  let pendingWhatIf = null;

  TEI.render.planning = function(client){
    if(!S || S.clientId !== client.meta.clientId){
      const P = planOf(client);
      S = {clientId: client.meta.clientId, AGE0:P.AGE0, hasAge:P.hasAge, fiOverride:P.fiOverride, mult:P.mult, real:P.real,
        PLAN: clone(P.plan), draft: clone(P.plan), mode:'plan', ord:'r', rate:EXPECTED_RATE, savedAt:null};
    }
    wireOnce();
    V.syncEye();
    q('.x-noage').hidden = S.hasAge;
    if(pendingWhatIf){ S.draft = clone(S.PLAN); S.draft.pmt += pendingWhatIf; pendingWhatIf = null; setMode('whatif', true); openAdj(true); }
    else render();
    drawNote(client);
    intro = false;
  };
})();
