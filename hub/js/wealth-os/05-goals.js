window.TEI = window.TEI || {};
TEI.render = TEI.render || {};

(function(){
  /* Goals (redesign B12.6, spec B6, boards Goals and GoalsMobile).
     Headline goal, What if?, one card per goal, Add a goal, Milestones and
     Coach's corner. Progress is TEI.calc.goalProgress, status is
     TEI.calc.goalStatus (shared with Home) and every projection is
     TEI.calc.projectSeries at 5% a year, as the What if? tile says. */
  const {fmtGBP} = TEI.data;
  const MAX_MONTHS = 600;
  const $ = id => document.getElementById(id);
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function setText(id, t){ const el = $(id); if(el) el.textContent = t; }

  function monthDate(offset){ const n = new Date(); return new Date(n.getFullYear(), n.getMonth()+offset, 1); }
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function monLabel(d){ return MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function dateLabel(str){ const d = new Date(str); return isNaN(d) ? '' : monLabel(d); }
  function span(n){
    if(n < 24) return n + (n === 1 ? ' month' : ' months');
    const y = Math.floor(n/12), m = n % 12;
    return y + ' years' + (m ? ' ' + m + (m === 1 ? ' month' : ' months') : '');
  }
  function hitLabel(hit){
    if(hit === 0) return 'Reached';
    return hit == null ? 'after ' + monthDate(MAX_MONTHS).getFullYear() : monLabel(monthDate(hit));
  }

  /* ---------------- Headline goal + What if? ----------------
     The slider starts at what goes into wealth each month
     (actualTotalSavingInvesting) and runs £500 to £2,500 in £50 steps; the
     top end stretches when the client already puts away more, so the
     starting point is always their real figure. The chart's length is set
     from the target date and today's pace, so it holds still while the
     slider moves. */
  /* pick: the goal chosen in What if? (Paddy, 20 Oct 2026: "what goal is
     that linking to? Can we select a goal?"). Empty means the headline goal.
     The slider starts at what goes into the goal's linked accounts each
     month (or everything put away, for a goal with no linked accounts) and
     its range is sized to the goal. */
  const whatIf = {goalId:null, pmt:null, actual:0, pick:null, mode:'m', lump:0};
  function chartableGoal(client, g){
    const st = TEI.calc.goalStatus(client, g);
    return st.monetary && st.gp.target > 0 && st.key !== 'complete';
  }

  /* What if (the quiet design): a monthly amount or a one-off sum, the date
     it reaches the target, and the path drawn against the target, the plan
     date and the path at today's pace. */
  function headlineFigures(client, g, st){
    const gp = st.gp;
    const P = gp.current || 0, T = gp.target || 0;
    const gr = TEI.calc.goalRate(client, g), r = gr.monthly;
    const lump = whatIf.mode === 'l' ? whatIf.lump : 0;
    const pmt = whatIf.mode === 'l' ? whatIf.actual : whatIf.pmt;
    const hit = TEI.calc.goalMonthsToTarget(P + lump, pmt, T, MAX_MONTHS, r);
    const hitActual = TEI.calc.goalMonthsToTarget(P, whatIf.actual, T, MAX_MONTHS, r);
    const plan = st.monthsLeft != null && st.monthsLeft >= 0 ? st.monthsLeft : null;
    /* One rule for any length of goal. The horizon is the plan date (else today's pace, else 10
       years); the window is that horizon plus headroom, so the target lands about two thirds of the
       way along. Short goals get more headroom and whole months, long ones less and whole years. */
    // When today's pace gets there well before the plan date, the pace sets the window (the plan date can sit off the end).
    const H = plan != null && !(hitActual != null && hitActual < plan*0.6) ? Math.max(plan, 1) : hitActual != null ? Math.max(hitActual, 1) : 120;
    const k = H <= 12 ? 2 : H <= 36 ? 1.6 : H <= 120 ? 1.3 : 1.2, unit = H <= 12 ? 1 : H <= 48 ? 3 : 12;
    const M = Math.min(480, Math.max(6, Math.ceil(H*k/unit)*unit));
    return {P, T, r, gr, pmt, lump, hit, hitActual, plan, M};
  }

  let chartKey = '', chartState = null;
  /* Touch or hover the chart: the date and value under the finger, for the what if and for today's pace. */
  function wireChartReadout(){
    const box = $('glPl'), tip = $('glTip'), cur = $('glCur');
    if(!box || box.dataset.wired) return; box.dataset.wired = '1';
    const hide = ()=>{ tip.hidden = cur.hidden = true; };
    const move = e=>{
      const c = chartState; if(!c) return;
      const r = box.getBoundingClientRect(), fx = Math.max(0, Math.min(1, (e.clientX - r.left)/r.width));
      const m = Math.round(fx*c.W - c.hh);
      const val = (a, end)=> m < 0 ? Math.min(c.vPast(m), c.f.T) : m > end ? c.f.T : Math.min(a[m], c.f.T);
      const lab = m === 0 ? 'Today' : (()=>{ const d = monthDate(m); return MON[d.getMonth()] + ' ' + d.getFullYear(); })();
      let h = '<b>' + lab + '</b>';
      if(m < 0) h += '<span>' + fmtGBP(Math.round(val(c.pts, c.endA))) + '</span>';
      else {
        h += '<span><i class="gl-k-line"></i>' + fmtGBP(Math.round(val(c.pts, c.endA))) + '</span>';
        if(!c.same) h += '<span><i class="gl-k-now"></i>' + fmtGBP(Math.round(val(c.now, c.endN))) + '</span>';
      }
      tip.innerHTML = h; tip.hidden = cur.hidden = false;
      const x = ((m + c.hh)/c.W*100);
      cur.style.left = x + '%'; tip.style.left = x + '%'; tip.classList.toggle('r', x > 62);
    };
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move);
    box.addEventListener('pointerleave', hide); box.addEventListener('pointercancel', hide);
    box.addEventListener('pointerup', e=>{ if(e.pointerType !== 'mouse') hide(); });
  }
  function drawHeadline(client, g, st){
    wireChartReadout();
    const f = headlineFigures(client, g, st);
    { const rn = $('glRateNote'), a = f.gr.annual, pc = (Math.round(a*1000)/10) + '%';
      if(rn) rn.textContent = f.gr.kind === 'cash' ? (a > 0 ? 'Illustrative. Assumes ' + pc + ' a year interest, from the rates on your cash accounts.' : 'Illustrative. Assumes no interest, as no rate is set on your cash accounts.')
        : f.gr.kind === 'mixed' ? 'Illustrative. Assumes ' + pc + ' a year, mixing your cash accounts\' rates with 5% on the rest. Real returns vary.'
        : 'Illustrative. Assumes 5% a year growth. Real returns vary.'; }
    /* The line stops where it meets the target: after that the goal is done,
       so nothing more is drawn (the old chart kept climbing, as if saving
       carried on). The axis is capped just above the target. */
    const pts = TEI.calc.projectSeries(f.P + f.lump, f.pmt, f.r, f.M);
    const now = TEI.calc.projectSeries(f.P, whatIf.actual, f.r, f.M);
    const endA = f.hit != null && f.hit <= f.M ? Math.max(f.hit, 1) : f.M;
    const endN = f.hitActual != null && f.hitActual <= f.M ? Math.max(f.hitActual, 1) : f.M;
    /* The past: from the start date and amount to today, when the goal has them. The axis then
       reaches back to the start, and the value scale begins just under the lowest point, not at zero. */
    const sv = g.startValue != null && g.startValue !== '' ? Number(g.startValue) : null;
    const hFull = g.startDate && sv != null && !isNaN(sv) ? Math.round((Date.now() - new Date(g.startDate).getTime())/2629800000) : 0;
    const hh = hFull >= 1 ? Math.min(hFull, f.M) : 0;
    // The past follows the same rules as the future: steady growth plus an even monthly saving that explains the rise from start to today.
    const gf = Math.pow(1 + f.r, hFull || 1), pastSave = hFull ? (f.P - sv*gf)*f.r/(gf - 1) : 0;
    const vPast = m => { const k = hFull + m; return sv*Math.pow(1 + f.r, k) + pastSave*(Math.pow(1 + f.r, k) - 1)/f.r; };   // m is 0 or negative
    const W = f.M + hh;
    const lo = Math.min(f.P, hh ? sv : f.P);
    const ymin = f.T > lo ? Math.max(0, lo - (f.T - lo)*0.08) : 0;
    const mx = ymin + Math.max(f.T - ymin, 1)*1.14;
    const Y = v => (196 - (Math.max(ymin, Math.min(v, f.T)) - ymin)/(mx - ymin)*186).toFixed(1);
    const X = m => ((m + hh)/W*600).toFixed(1), xp = m => (m + hh)/W*100;
    const step = Math.max(1, Math.floor(f.M/120));
    const path = (a, end, from)=>{ let l = ''; for(let m = from || 0; m<=end; m+=step) l += (l ? ' L' : 'M') + X(m) + ' ' + Y(a[m]); if(end % step) l += ' L' + X(end) + ' ' + Y(a[end]); return l; };
    const kj = hh && endA > 6 ? Math.max(1, Math.round(endA*0.12)) : 0;   // months either side of Today that are eased into a curve
    const line = path(pts, endA, kj), same = f.lump === 0 && f.pmt === whatIf.actual;
    const planLine = f.plan != null && f.plan <= f.M
      ? `<line class="gl-c-plan" x1="${X(f.plan)}" y1="0" x2="${X(f.plan)}" y2="200"></line>` : '';
    // Value labels down the side: a few round figures and the target, each with a faint guide line.
    const short = v => v >= 1e6 ? '£' + (Math.round(v/1e5)/10) + 'm' : v >= 1e4 ? '£' + Math.round(v/1e3) + 'k' : v >= 1e3 ? '£' + (Math.round(v/100)/10) + 'k' : '£' + Math.round(v);
    const rawStep = (f.T - ymin)/3, pw = Math.pow(10, Math.floor(Math.log10(Math.max(rawStep, 1)))), stp = [1, 2, 2.5, 5, 10].map(x=>x*pw).find(x=> x >= rawStep) || pw*10;
    const ticks = []; for(let v = Math.ceil(ymin/stp)*stp; v < f.T - (f.T - ymin)*0.1; v += stp) ticks.push(v);
    ticks.push(f.T);
    const grid = ticks.slice(0, -1).map(v=> `<line class="gl-c-grid" x1="0" y1="${Y(v)}" x2="600" y2="${Y(v)}"></line>`).join('');
    const ya = $('glYa'); if(ya) ya.innerHTML = ticks.map(v=> `<span class="${v === f.T ? 'gl-ya-t' : ''}" style="top:${(Y(v)/2).toFixed(1)}%">${short(v)}</span>`).join('');
    let pl = ''; if(hh){ const ps = Math.max(1, Math.floor(hh/60)); for(let m=-hh; m<(kj ? -kj : 0); m+=ps) pl += (pl ? ' L' : 'M') + X(m) + ' ' + Y(vPast(m)); if(kj){ pl += ' L' + X(-kj) + ' ' + Y(vPast(-kj)) + ' Q' + X(0) + ' ' + Y(f.P) + ' ' + X(kj) + ' ' + Y(pts[kj]); } else pl += ' L' + X(0) + ' ' + Y(f.P); }
    const past = hh ? `<path class="gl-c-past" d="${pl}"></path>` : '';
    const key = g.id + '|' + whatIf.mode, fresh = chartKey !== key; chartKey = key;
    $('glChart').innerHTML = grid +
      `<line class="gl-c-target" x1="0" y1="${Y(f.T)}" x2="600" y2="${Y(f.T)}"></line>` + planLine +
      `<path class="gl-c-area" d="${line} L${X(endA)} 200 L${X(kj)} 200 Z"></path>` +
      (same ? '' : `<path class="gl-c-now" d="${path(now, endN)}"></path>`) + past +
      `<path class="gl-c-line"  d="${line}"></path>`;
    { const ch = $('glChart'); ch.classList.remove('reveal'); if(fresh && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)){ void ch.getBoundingClientRect(); ch.classList.add('reveal'); } }
    $('glChart').setAttribute('aria-label', 'Projected path from ' + fmtGBP(f.P) + ' to the ' + fmtGBP(f.T) + ' target: ' + hitLabel(f.hit));
    const dot = $('glDot'), dl = $('glDotL');
    if(f.hit != null && f.hit > 0 && f.hit <= f.M){
      const x = xp(f.hit), y = Y(f.T)/2;
      dot.hidden = dl.hidden = false; dot.style.left = dl.style.left = x + '%'; dot.style.top = dl.style.top = y + '%';
      dl.textContent = 'Target hit ' + hitLabel(f.hit); dl.classList.toggle('r', x > 80);
      if(fresh){ dot.classList.remove('pop'); void dot.offsetWidth; } dot.classList.add('pop');
    } else { dot.hidden = dl.hidden = true; }
    chartState = {f, pts, now, hh, W, same, endA, endN, hFull, sv, vPast, Y, xp};
    // Axis labels at real month positions: a step that keeps them to about six.
    const tstep = [1, 2, 3, 6, 12, 24, 60].find(s=> W/s <= (window.innerWidth < 600 ? 4 : 6)) || 60;
    let ax = '';
    if(hh && xp(0) > 14){
      const sd = new Date(g.startDate);
      ax += `<span style="left:0;transform:translateX(0)">${MON[sd.getMonth()]} '${String(sd.getFullYear()).slice(2)}</span>`;
    }
    for(let m=0; m<=f.M; m+=tstep){
      const d = monthDate(m), x = xp(m);
      const t = !m ? 'Today' : tstep < 12 ? MON[d.getMonth()] + " '" + String(d.getFullYear()).slice(2) : String(d.getFullYear());
      ax += `<span style="left:${x.toFixed(2)}%;transform:translateX(${!m ? '0' : x > 92 ? '-100%' : '-50%'})">${t}</span>`;
    }
    $('glAxis').innerHTML = ax;
    $('glLegend').innerHTML = `<span><i class="gl-k-target"></i>Target ${fmtGBP(f.T)}</span>` +
      (hh ? `<span><i class="gl-k-past"></i>Start to today</span>` : '') +
      (same ? `<span><i class="gl-k-line"></i>At today's pace</span>` : `<span><i class="gl-k-now"></i>As now</span><span><i class="gl-k-line"></i>What if</span>`) +
      (g.targetDate ? `<span><i class="gl-k-plan"></i>Plan ${esc(dateLabel(g.targetDate))}</span>` : '');
    $('glChartT').innerHTML = `<b>${esc(g.name)}</b> · target ${fmtGBP(f.T)}${g.targetDate ? ' · plan ' + esc(dateLabel(g.targetDate)) : ''}`;
    if(whatIf.mode === 'l') $('glQ').innerHTML = `If I add <strong id="glPmtFmt">${fmtGBP(f.lump)}</strong> now`;
    else $('glQ').innerHTML = `If I put away <strong id="glPmtFmt">${fmtGBP(f.pmt)}</strong> a month`;
    const sn = $('glStartNote');
    if(sn){
      if(g.startDate) sn.innerHTML = `Started ${esc(dateLabel(g.startDate))}${g.startValue != null ? ' from ' + fmtGBP(g.startValue) : ''}. If this does not look right, <button type="button" class="gl-lk" data-gl-edit="${esc(g.id)}">change the start date</button>.`;
      else sn.innerHTML = `No start date yet. <button type="button" class="gl-lk" data-gl-edit="${esc(g.id)}">Add one</button> to see whether you are on pace.`;
    }
    setText('glHit', hitLabel(f.hit));
    let diff = '';
    if(f.hit === 0) diff = 'Already there';
    else if(f.hit == null) diff = 'Not reached within ' + (MAX_MONTHS/12) + ' years';
    else if(f.plan != null){
      const d = f.plan - f.hit;
      diff = d > 0 ? span(d) + ' ahead of plan' : d < 0 ? span(-d) + ' behind plan' : 'Right on plan';
    } else if(f.hitActual != null){
      const d = f.hitActual - f.hit;
      diff = d > 0 ? span(d) + ' sooner than today' : d < 0 ? span(-d) + ' later than today' : 'The same as today';
    }
    setText('glDiff', diff);
  }

  function renderPicker(client, head, g){
    const opts = (client.goals||[]).filter(x=> chartableGoal(client, x));
    const sel = $('glPick');
    sel.innerHTML = opts.map(x=> `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
    sel.value = g ? g.id : '';
    $('glPickWrap').hidden = opts.length < 2;
  }
  /* Slider fill: the track is painted up to the thumb via --p. */
  function paintRange(r){ const lo = +r.min || 0, hi = +r.max || 0; r.style.setProperty('--p', (hi > lo ? (r.value - lo) / (hi - lo) * 100 : 0) + '%'); }
  function setRange(){
    const range = $('glPmt');
    if(whatIf.mode === 'l'){ range.max = String(whatIf.lmax); range.step = String(whatIf.lstep); range.value = String(whatIf.lump); setText('glMaxFmt', fmtGBP(whatIf.lmax)); }
    else { range.max = String(whatIf.max); range.step = String(whatIf.step); range.value = String(whatIf.pmt); setText('glMaxFmt', fmtGBP(whatIf.max)); }
    $('glWhatIf').querySelectorAll('[data-gw]').forEach(b=> b.setAttribute('aria-pressed', b.dataset.gw === whatIf.mode ? 'true' : 'false'));
    paintRange(range);
  }

  /* The headline banner: ring, name, where it stands, and three figures. */
  function renderBanner(client, head){
    const hero = $('glHero');
    let pct = 0;
    if(!head){
      setText('glHeroName', 'No goals yet');
      setText('glHeroSub', 'Add a goal and it shows here.');
      $('glHeroStats').innerHTML = '';
    } else {
      const st = TEI.calc.goalStatus(client, head), gp = st.gp;
      pct = Math.max(0, Math.min(100, gp.pct || (st.key === 'complete' ? 100 : 0)));
      setText('glHeroName', head.name);
      const money = st.monetary && gp.target > 0;
      const plan = head.targetDate ? 'plan ' + dateLabel(head.targetDate) : '';
      let sub;
      if(st.key === 'complete') sub = 'Reached' + (TEI.calc.goalCompletedDate(head) ? ' ' + dateLabel(TEI.calc.goalCompletedDate(head)) : '') + '. Well done.';
      else if(money) sub = `${fmtGBP(gp.current||0)} of ${fmtGBP(gp.target)}<br><span class="gl-st gl-st--${st.key}"><i></i>${esc(st.label)}</span>${plan ? ' · ' + esc(plan) : ''}`;
      else if(head.progressType === 'income') sub = fmtGBP(gp.current) + ' a year of ' + fmtGBP(gp.target) + ' a year';
      else if(head.progressType === 'completion') sub = 'Tracked as done or not done' + (plan ? ' · ' + esc(plan) : '');
      else sub = 'Add a target amount to see the path to it.';
      $('glHeroSub').innerHTML = sub;
      let stats = '';
      if(money && st.key !== 'complete'){
        const linked = (head.linkedAccountIds||[]).length ? TEI.calc.goalLinkedMonthly(client, head) : null;
        const mo = Math.max(0, linked != null ? linked : (st.monthly || 0));
        const hit = TEI.calc.goalMonthsToTarget(gp.current||0, mo, gp.target, MAX_MONTHS, TEI.calc.goalRate(client, head).monthly);
        const ahead = hit != null && st.monthsLeft != null && hit <= st.monthsLeft;
        const S = (k, v, c)=> `<div><small>${k}</small><b class="${c||''}">${v}</b></div>`;
        stats = S('To go', fmtGBP(Math.max(0, gp.target - (gp.current||0)))) + S('Each month', mo > 0 ? fmtGBP(mo) : '–') +
          S('Projected', (hit != null && st.monthsLeft != null ? (ahead ? '▲ ' : '▼ ') : '') + esc(hitLabel(hit)), hit != null && st.monthsLeft != null ? (ahead ? 'up' : 'dn') : '');
      }
      $('glHeroStats').innerHTML = stats;
    }
    setText('glRingPct', Math.round(pct) + '%');
    $('glRing').setAttribute('stroke-dashoffset', (301.6 * (1 - pct/100)).toFixed(1));
    $('glRingSvg').setAttribute('aria-label', (head ? head.name : 'Headline goal') + ', ' + Math.round(pct) + ' percent of target');
    hero.dataset.goalId = head ? head.id : '';
  }

  function renderHeadline(client){
    const head = TEI.calc.northStarGoalRef ? TEI.calc.northStarGoalRef(client) : null;
    renderBanner(client, head);
    const picked = whatIf.pick && (client.goals||[]).find(x=> x.id === whatIf.pick);
    const g = picked && chartableGoal(client, picked) ? picked : head && chartableGoal(client, head) ? head : (client.goals||[]).find(x=> chartableGoal(client, x));
    const wi = $('glWhatIf');
    if(!g){ wi.hidden = true; return; }
    const st = TEI.calc.goalStatus(client, g);
    if(whatIf.goalId !== g.id){
      whatIf.goalId = g.id;
      const linked = (g.linkedAccountIds||[]).length ? TEI.calc.goalLinkedMonthly(client, g) : null;
      whatIf.actual = Math.max(0, linked != null ? linked : TEI.calc.actualTotalSavingInvesting(client));
      const base = Math.max(whatIf.actual, st.needed || 0, 50);
      whatIf.max = Math.max(500, Math.ceil(base*2/50)*50);
      whatIf.step = whatIf.max <= 1000 ? 10 : 50;
      whatIf.pmt = Math.round(whatIf.actual/whatIf.step)*whatIf.step;
      const gap = Math.max(1000, (st.gp.target || 0) - (st.gp.current || 0));
      whatIf.lstep = gap > 20000 ? 500 : 100;
      whatIf.lmax = Math.ceil(gap/whatIf.lstep)*whatIf.lstep;
      whatIf.lump = Math.min(whatIf.lmax, Math.round(gap/4/whatIf.lstep)*whatIf.lstep);
    }
    setRange();
    renderPicker(client, head, g);
    wi.hidden = false;
    drawHeadline(client, g, st);
  }

  /* Next milestone: the nearest open goal with a date. */
  function renderNext(client, goals, sts){
    const now = Date.now();
    const n = goals.filter(g=> sts[g.id].key !== 'complete' && g.targetDate && new Date(g.targetDate).getTime() >= now)
      .sort((a,b)=> a.targetDate.localeCompare(b.targetDate))[0];
    const el = $('glNext');
    if(!n){ el.hidden = true; return; }
    el.hidden = false;
    const st = sts[n.id], days = Math.round((new Date(n.targetDate).getTime() - now)/864e5);
    const w = days < 70 ? [Math.max(1, Math.round(days/7)), 'week'] : days < 730 ? [Math.round(days/30.44), 'month'] : [Math.round(days/365.25), 'year'];
    setText('glNextName', n.name);
    $('glNextWhen').innerHTML = `<b>${w[0]}</b> ${w[1]}${w[0] === 1 ? '' : 's'}`;
    const gp = st.gp, left = st.monetary && gp.target > 0 ? Math.max(0, gp.target - (gp.current||0)) : null;
    $('glNextState').innerHTML = `<span class="gl-st gl-st--${st.key}"><i></i>${esc(g_label(n, st))}</span>${left ? ' · ' + fmtGBP(left) + ' to go' : ''}`;
  }
  const g_label = (g, st)=> g.progressType === 'completion' && st.key !== 'complete' ? 'Not yet' : st.label;

  /* Into goals each month: what each open goal gets, as one split bar. */
  function renderInto(client, goals, sts){
    const items = goals.filter(g=> sts[g.id].key !== 'complete' && sts[g.id].monthly > 0).map(g=> ({g, v: sts[g.id].monthly})).sort((a,b)=> b.v - a.v);
    const el = $('glInto'), tot = items.reduce((t, x)=> t + x.v, 0);
    if(!(tot > 0)){ el.hidden = true; return; }
    el.hidden = false;
    setText('glIntoV', fmtGBP(tot));
    $('glIntoBar').innerHTML = items.map((x, i)=> `<i class="gi${i % 5}" style="flex:${x.v} 1 0"></i>`).join('');
    $('glIntoL').innerHTML = items.map((x, i)=> `<span><i class="gi${i % 5}"></i>${esc(x.g.name)} <b>${fmtGBP(x.v)}</b></span>`).join('');
  }

  /* ---------------- Goal cards ----------------
     Complete first (as on the board), then by target date, undated last. */
  function cardNote(client, g, st){
    const gp = st.gp;
    if(st.key === 'complete') return g.progressType === 'completion' ? 'Done.' : (gp.isComplete ? 'Target reached.' : 'Marked complete.');
    if(st.past) return 'Past its target date. Worth a look at your next session.';
    if(g.progressType === 'completion') return 'Tracked as done or not done.';
    if(g.progressType === 'income'){
      const inc = g.linkedIncomeId && (client.cashflow.income||[]).find(i=> i.id === g.linkedIncomeId);
      return 'Tracks ' + (inc ? inc.type : 'household') + ' income.';
    }
    if(!(gp.target > 0)) return 'Add a target amount to track this.';
    if(st.needed != null){
      if(st.key === 'behind') return fmtGBP(Math.max(1, st.needed - st.monthly)) + ' more a month would close the gap by ' + dateLabel(g.targetDate) + '.';
      return st.needed < 1 ? 'Growth on what is there already gets this to target.' : fmtGBP(st.needed) + ' a month keeps this on track.';
    }
    const monthly = TEI.calc.goalLinkedMonthly(client, g);
    const hit = monthly > 0 ? TEI.calc.goalMonthsToTarget(gp.current||0, monthly, gp.target, MAX_MONTHS, TEI.calc.goalRate(client, g).monthly) : null;
    return hit != null ? 'At ' + fmtGBP(monthly) + ' a month, reached around ' + hitLabel(hit) + '.' : 'Add a target date to see what it needs each month.';
  }

  /* ---------------- Your goals (the quiet design, Dec 2026) ----------------
     One card of rings, a ring per goal: share of target, status and date,
     what goes in a month. "Progress and pace" opens a bar per goal with a
     marker for where it should be by now. The marker needs the date and
     amount the goal started from (startDate, startValue); without them the
     row says so rather than guessing. Complete first, then by date. */
  let paceOpen = false;
  function paceOf(g, st){
    const gp = st.gp;
    if(!st.monetary || !(gp.target > 0) || !g.startDate || !g.targetDate || st.key === 'complete') return null;
    const t0 = new Date(g.startDate).getTime(), t1 = new Date(g.targetDate).getTime(), now = Date.now();
    if(!(t1 > t0)) return null;
    const f = Math.max(0, Math.min(1, (now - t0)/(t1 - t0)));
    const v0 = Number(g.startValue) || 0;
    const want = v0 + (gp.target - v0)*f;
    return {want, pct: Math.max(0, Math.min(100, want/gp.target*100))};
  }
  function ringSvg(pct, key){
    const C = 2*Math.PI*30, off = C*(1 - pct/100);
    return `<svg viewBox="0 0 72 72" aria-hidden="true"><circle class="gr-t" cx="36" cy="36" r="30"></circle>` +
      (pct > 0 ? `<circle class="gr-f gr-f--${key}" cx="36" cy="36" r="30" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 36 36)"></circle>` : '') + `</svg>`;
  }
  function renderCards(client, goals, sts){
    const order = goals.slice().sort((a,b)=>{
      const ca = sts[a.id].key === 'complete', cb = sts[b.id].key === 'complete';
      if(ca !== cb) return ca ? -1 : 1;
      if(ca) return String(TEI.calc.goalCompletedDate(a)||'').localeCompare(String(TEI.calc.goalCompletedDate(b)||''));
      return (a.targetDate||'9999').localeCompare(b.targetDate||'9999');
    });
    const box = $('glCards');
    if(!order.length){ box.innerHTML = ''; box.hidden = true; $('glAddCard').hidden = false; return; }
    box.hidden = false; $('glAddCard').hidden = true;
    const rings = order.map(g=>{
      const st = sts[g.id], gp = st.gp;
      const pct = Math.max(0, Math.min(100, gp.pct || (st.key === 'complete' ? 100 : 0)));
      const money = st.monetary && gp.target > 0;
      const mid = g.progressType === 'completion' ? (st.key === 'complete' ? '✓' : '–') : `<span>${Math.round(pct)}<small>%</small></span>`;
      const when = st.key === 'complete' ? 'Done' : (g.targetDate ? dateLabel(g.targetDate).replace(/^(\w{3}) \d\d(\d\d)$/, '$1 $2') : 'No date');
      const mo = st.monthly > 0 ? fmtGBP(st.monthly) + ' a month' : '';
      const notYet = g.progressType === 'completion' && st.key !== 'complete';
      return `<button type="button" class="gr gr--${st.key}${notYet ? ' gr--todo' : ''}" data-gl-edit="${esc(g.id)}" aria-label="${esc(g.name)}: ${money ? Math.round(pct) + ' percent of ' + fmtGBP(gp.target) + ', ' : ''}${esc(st.label)}${g.targetDate ? ', ' + esc(dateLabel(g.targetDate)) : ''}. Edit">
        <span class="gr-ring">${ringSvg(notYet ? 0 : pct, st.key)}<span class="gr-mid">${mid}</span></span>
        <span class="gr-n">${esc(g.name)}</span>
        <span class="gr-s"><i></i>${esc(notYet ? 'Not yet' : st.label)} · ${esc(when)}</span>
        ${mo ? `<span class="gr-m">${esc(mo)}</span>` : ''}
      </button>`;
    }).join('') + `<button type="button" class="gr gr--add" data-gl-add><span class="gr-ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="gr-a" cx="36" cy="36" r="30"></circle></svg><span class="gr-mid">+</span></span><span class="gr-n">Add a goal</span></button>`;
    const rows = order.filter(g=> sts[g.id].monetary && sts[g.id].gp.target > 0).map(g=>{
      const st = sts[g.id], gp = st.gp, pc = paceOf(g, st);
      const pct = Math.max(0, Math.min(100, gp.pct || (st.key === 'complete' ? 100 : 0)));
      const side = pc && pc.pct > 70 ? ' e-r' : pc && pc.pct < 18 ? ' e-l' : '';
      return `<div class="gpr gpr--${st.key}">
        <div class="gpr-h"><span class="gpr-n">${esc(g.name)}</span><span class="gpr-v"><b>${fmtGBP(gp.current||0)}</b> of ${fmtGBP(gp.target)}</span></div>
        <div class="gpr-bar"><span class="gpr-fill" style="width:${pct.toFixed(1)}%"></span>${pc ? `<span class="gpm${side}" style="left:${pc.pct.toFixed(1)}%"><em>${fmtGBP(pc.want)} by now</em></span>` : ''}</div>
        <p class="gpr-note">${st.key === 'complete' ? 'Reached.' : (g.startDate ? `Started ${esc(dateLabel(g.startDate))}${g.startValue != null ? ' from ' + fmtGBP(g.startValue) : ''}. If this does not look right, <button type="button" class="gl-lk" data-gl-edit="${esc(g.id)}">change the start date</button>.` : `Pace shows once the goal has a start date. <button type="button" class="gl-lk" data-gl-edit="${esc(g.id)}">Add one</button>.`)}</p>
      </div>`;
    }).join('');
    box.innerHTML = `<section class="hm-tile gl-board" aria-labelledby="glBoardT">
      <p class="hm-label" id="glBoardT">Your goals</p>
      <div class="gl-rings">${rings}</div>
      ${rows ? `<button type="button" class="gl-pt" aria-expanded="${paceOpen}" aria-controls="glPace">Progress and pace<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></button>
      <div class="gl-pace" id="glPace"${paceOpen ? '' : ' hidden'}>${rows}</div>` : ''}
    </section>`;
  }

  /* ---------------- Timeline ----------------
     To scale: Today on the left, each dated goal at its date, years marked
     underneath. Labels sit above and below in turn so neighbours do not
     collide; on phones it becomes a list. A goal more than ten years out
     sits after a break at the right-hand end. */
  function renderMilestones(client, goals, sts, head){
    const tile = $('glMiles');
    const now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const ahead = goals.filter(g=> sts[g.id].key !== 'complete' && g.targetDate && !sts[g.id].past)
      .map(g=> ({g, t:new Date(g.targetDate).getTime(), k: head && g.id === head.id ? 'head' : (sts[g.id].key === 'behind' ? 'behind' : 'next')}))
      .filter(m=> !isNaN(m.t)).sort((a,b)=> a.t - b.t);
    if(!ahead.length){ tile.hidden = true; return; }
    tile.hidden = false;
    /* Goals due in the same month share one point ("Thailand · Pass J10").
       Points keep their date order but are pushed at least a set gap apart,
       Today included, so near-term goals never sit on top of each other. */
    const YR = 365.25*864e5, rank = {head:2, behind:1, next:0};
    const groups = [];
    ahead.forEach(m=>{
      const d = new Date(m.t), key = d.getFullYear() * 12 + d.getMonth(), last = groups[groups.length-1];
      if(last && last.key === key){ last.ms.push(m); if(rank[m.k] > rank[last.k]) last.k = m.k; }
      else groups.push({key, t:m.t, k:m.k, ms:[m]});
    });
    groups.forEach(gp=>{ const n = gp.ms.map(m=> m.g.name); gp.name = n.length > 3 ? n.slice(0, 2).join(' · ') + ' +' + (n.length - 2) : n.join(' · '); gp.when = dateLabel(gp.ms[0].g.targetDate); });
    const near = groups.filter(m=> m.t - t0 <= 10*YR), far = groups.filter(m=> m.t - t0 > 10*YR);
    const gap = Math.min(14, 92 / Math.max(1, groups.length));
    const brk = far.length > 0, W = brk ? 100 - far.length*gap - 4 : 100;
    const tEnd = near.length ? Math.max(near[near.length-1].t, t0 + YR) : t0 + YR;
    const X = t=> (t - t0)/(tEnd - t0)*W;
    const xs = near.map(m=> X(m.t));
    for(let i = 0; i < xs.length; i++) xs[i] = Math.max(xs[i], (i ? xs[i-1] : 0) + gap);
    if(xs.length && xs[xs.length-1] > W){ xs[xs.length-1] = W; for(let i = xs.length - 2; i >= 0; i--) xs[i] = Math.min(xs[i], xs[i+1] - gap); }
    const lastD = ahead[ahead.length-1].g.targetDate;
    setText('glMilesTitle', 'Timeline');
    $('glMilesRange').textContent = monLabel(now) + ' to ' + new Date(lastD).getFullYear();
    const years = '';
    let up = true;
    const pt = (m, x)=>{ const s = `<span class="gt-p gt-p--${m.k} ${up ? 'gt-up' : 'gt-dn'}${x > 82 ? ' gt-r' : x < 8 ? ' gt-l' : ''}" style="left:${x.toFixed(2)}%"><i></i><span class="gt-lb"><b>${esc(m.name)}</b><small>${esc(m.when)}</small></span></span>`; up = !up; return s; };
    const pts = near.map((m, i)=> pt(m, xs[i])).join('') + (brk ? `<span class="gt-brk" style="left:${(W + 2).toFixed(1)}%" aria-hidden="true">//</span>` + far.map((m, i)=> pt(m, 100 - (far.length - 1 - i)*gap)).join('') : '');
    $('glTl').innerHTML = `<div class="gt-h" aria-hidden="true"><span class="gt-line"></span><span class="gt-p gt-p--today gt-dn gt-l" style="left:0%"><i></i><span class="gt-lb"><b>Today</b><small>${esc(monLabel(now))}</small></span></span>${pts}${years}</div>
      <ol class="gt-v">${[`<li class="gt-p--today"><i></i><b>Today</b><small>${esc(monLabel(now))}</small></li>`].concat(ahead.map(m=> `<li class="gt-p--${m.k}"><i></i><b>${esc(m.g.name)}</b><small>${esc(dateLabel(m.g.targetDate))}</small></li>`)).join('')}</ol>`;
    $('glTl').setAttribute('aria-label', 'Timeline: ' + ahead.map(m=> m.g.name + ' ' + dateLabel(m.g.targetDate)).join(', '));
  }

  /* ---------------- Coach's corner ----------------
     The top Goals signal from the shared engine (the same one Wealth and
     Forecast use), with a plain fallback. */
  function renderCoach(client){
    const s = TEI.calc.pickTopSignal(client, 'goals');
    setText('glCoachMsg', s && s.relevant !== false ? s.message : 'Bring your goals to your next session: what to focus on first, and what each one needs a month.');
  }

  /* ---------------- Goal panel ---------------- */
  let lastFocus = null;
  function openPanel(goalId){
    const client = TEI.app.state.client;
    if(!client || !TEI.goalForm) return;
    TEI.goalForm.open(client, goalId || null);
    lastFocus = document.activeElement;
    $('glPanelScrim').hidden = false;
    const panel = $('glPanel');
    panel.hidden = false;
    panel.scrollTop = 0;
    const first = $('clNewGoalName');
    if(first) first.focus();
  }
  function closePanel(){
    const panel = $('glPanel');
    if(panel.hidden) return;
    panel.hidden = true;
    $('glPanelScrim').hidden = true;
    if(lastFocus && document.body.contains(lastFocus) && lastFocus.offsetParent) lastFocus.focus(); else $('glAddBtn').focus();
  }

  let wired = false;
  function wireOnce(){
    if(wired) return;
    wired = true;
    $('glAddBtn').addEventListener('click', ()=> openPanel(null));
    $('glAddCard').addEventListener('click', ()=> openPanel(null));
    $('glCards').addEventListener('click', e=>{
      if(e.target.closest('[data-gl-add]')){ openPanel(null); return; }
      const pt = e.target.closest('.gl-pt');
      if(pt){ paceOpen = !paceOpen; pt.setAttribute('aria-expanded', paceOpen); $('glPace').hidden = !paceOpen; return; }
      const b = e.target.closest('[data-gl-edit]');
      if(b) openPanel(b.dataset.glEdit);
    });
    $('glPanelClose').addEventListener('click', closePanel);
    $('glPanelScrim').addEventListener('click', closePanel);
    document.addEventListener('keydown', e=>{ if(e.key === 'Escape') closePanel(); });
    $('glPanel').addEventListener('keydown', e=>{
      if(e.key !== 'Tab') return;
      const f = Array.from(e.currentTarget.querySelectorAll('input, select, button, a[href]')).filter(el=> !el.disabled && el.offsetParent);
      if(!f.length) return;
      if(e.shiftKey && document.activeElement === f[0]){ e.preventDefault(); f[f.length-1].focus(); }
      else if(!e.shiftKey && document.activeElement === f[f.length-1]){ e.preventDefault(); f[0].focus(); }
    });
    if(TEI.goalForm) TEI.goalForm.onDone = closePanel;
    $('glStartNote').addEventListener('click', e=>{ const b = e.target.closest('[data-gl-edit]'); if(b) openPanel(b.dataset.glEdit); });
    $('glPick').addEventListener('change', e=>{
      const client = TEI.app.state.client; if(!client) return;
      whatIf.pick = e.target.value || null;
      whatIf.goalId = null;
      renderHeadline(client);
    });
    $('glWhatIf').querySelectorAll('[data-gw]').forEach(b=> b.addEventListener('click', ()=>{
      const client = TEI.app.state.client; if(!client) return;
      whatIf.mode = b.dataset.gw; setRange();
      const g = (client.goals||[]).find(x=> x.id === whatIf.goalId);
      if(g) drawHeadline(client, g, TEI.calc.goalStatus(client, g));
    }));
    $('glPmt').addEventListener('input', e=>{
      paintRange(e.target);
      const client = TEI.app.state.client;
      const g = client && (client.goals||[]).find(x=> x.id === whatIf.goalId);
      if(!g) return;
      if(whatIf.mode === 'l') whatIf.lump = parseInt(e.target.value, 10) || 0; else whatIf.pmt = parseInt(e.target.value, 10) || 0;
      drawHeadline(client, g, TEI.calc.goalStatus(client, g));
    });
  }

  // Settings > Goals opens the same panel (B9.2).
  TEI.goalsPage = { open(goalId){ wireOnce(); openPanel(goalId || null); } };

  TEI.render.goals = async function(client){
    wireOnce();
    // Catches anything that crossed its target (either direction) via a
    // path that did not already call checkGoalAutoComplete itself (data
    // edited elsewhere in the session, or a fresh load). No-op fast when
    // nothing changed.
    const changes = await TEI.calc.checkGoalAutoComplete(client);
    changes.completed.forEach(g=> TEI.app.showToast('"' + g.name + '" reached. Well done.'));
    changes.reopened.forEach(g=> TEI.app.showToast('"' + g.name + '" is below its target again, so it is open again.'));

    const goals = client.goals || [];
    const sts = {};
    goals.forEach(g=>{ sts[g.id] = TEI.calc.goalStatus(client, g); });
    const head = TEI.calc.northStarGoalRef ? TEI.calc.northStarGoalRef(client) : null;
    renderHeadline(client);
    (function(){
      const V = TEI.v2, el = $('glNote'); if(!V || !el) return;
      const n = V.note(client, 'goals');
      if(!n){ el.hidden = true; el.innerHTML = ''; return; }
      el.hidden = false;
      el.innerHTML = `<p class="hm-label">From your coach</p><blockquote>${esc(n.text)}</blockquote><p class="gl-note-sig">${esc(V.coachName())}${n.dateTxt ? ' · ' + esc(n.dateTxt) : ''}</p>` + V.noteMore(client, 'goals');
      V.bindNoteMore(el);
    })();
    renderNext(client, goals, sts);
    renderInto(client, goals, sts);
    renderCards(client, goals, sts);
    renderMilestones(client, goals, sts, head && sts[head.id] && sts[head.id].key !== 'complete' ? head : null);
    renderCoach(client);
  };
})();

