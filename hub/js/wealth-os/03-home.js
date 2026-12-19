window.TEI = window.TEI || {};
TEI.render = TEI.render || {};

/* ================================================================
   WEALTH OS -- HOME (redesign B12.3, spec B4)
   Ten tiles. Every figure comes from the client record through the
   shared TEI.calc helpers, so Home agrees with Wealth, Goals, Forecast
   and Cashflow (wealth conversion and the safety net use the exact
   functions the Cashflow page uses).
   ================================================================ */
TEI.render = TEI.render || {};

(function(){
  const {fmtGBP, monthLabel, acctLabel, currentMonthKey} = TEI.data;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function setText(id, text){ const el = document.getElementById(id); if(el) el.textContent = text; }
  function fmtDate(v, opts){
    if(!v) return '';
    const d = new Date(v);
    return isNaN(d) ? '' : d.toLocaleDateString('en-GB', opts || {day:'numeric', month:'short', year:'numeric'});
  }
  function show(id, on){ const el = document.getElementById(id); if(el) el.hidden = !on; }

  /* financialFreedomPct, nextMilestone and journey stages live in TEI.calc --
     shared with the Wealth page so both read the same source of truth. */
  function financialFreedomPct(client){ return TEI.calc.financialFreedomPct(client); }
  function nextMilestone(client){ return TEI.calc.nextMilestone(client); }

  function passiveIncomeMonthly(client){
    return (client.dividendHoldings||[]).reduce((s,h)=> s + (Number(h.amount)||0)*(Number(h.yield)||0)/100/12, 0);
  }

  /* Shared ETA text used by Financial Freedom and Next Milestone.
     Caps long horizons so the message stays reassuring rather than jarring. */
  function estimateCompletionText(remaining, monthlyContrib){
    if(remaining<=0) return 'Reached';
    if(monthlyContrib<=0) return 'Add regular contributions to see an estimated date';
    const monthsNeeded = Math.ceil(remaining/monthlyContrib);
    if(monthsNeeded > 600) return 'A long-term horizon at current contributions. Increasing them will bring it closer';
    const d = new Date(); d.setMonth(d.getMonth()+monthsNeeded);
    return 'Estimated ' + d.toLocaleDateString('en-GB',{month:'short',year:'numeric'});
  }

  /* The goal the headline tracks: an explicit override, else a goal matching
     the override label, else the client's first active goal. */
  function northStarGoalRef(client){
    const ns = client.northStar || {};
    const goals = client.goals || [];
    if(ns.goalLabel){
      const match = goals.find(g=>g.name===ns.goalLabel);
      if(match) return match;
    }
    return goals.find(g=> g.status !== 'completed') || goals[0] || null;
  }
  // Shared with the Goals page, so both show the same headline goal.
  TEI.calc.northStarGoalRef = northStarGoalRef;

  /* Smooth path through points: a cubic per segment with its control
     points at the horizontal midpoint, so the line never overshoots. */
  function smoothPath(pts){
    if(!pts.length) return '';
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for(let i=1; i<pts.length; i++){
      const [x0,y0] = pts[i-1], [x1,y1] = pts[i], mx = (x0+x1)/2;
      d += ` C ${mx.toFixed(1)} ${y0.toFixed(1)}, ${mx.toFixed(1)} ${y1.toFixed(1)}, ${x1.toFixed(1)} ${y1.toFixed(1)}`;
    }
    return d;
  }

  /* ---------------- Header and setup ---------------- */
  function renderHeader(client){
    const first = client.personal.firstName;
    // One quiet line, as in the design: "Hi, Sam · Thursday 10 December".
    const day = fmtDate(new Date(), {weekday:'long', day:'numeric', month:'long'});
    document.getElementById('heroTitle').innerHTML = (first ? `<b class="hm-hi">Hi, ${esc(first)}</b>` : '<b class="hm-hi">Welcome to your Wealth OS</b>')
      + `<span class="hm-day"> · ${esc(day)}</span>`;
    setText('whDate', '');
  }

  /* Headline figures count up over 1.1s (B1.4); under reduced motion they
     show their final value at once. Shared with Wealth (TEI.ui.countUp). */
  const reducedMotion = ()=> !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function countUp(el, value, fmt){
    if(!el) return;
    if(el._countRaf) cancelAnimationFrame(el._countRaf);
    if(reducedMotion() || !isFinite(value) || value === 0){ el.textContent = fmt(value); return; }
    const t0 = performance.now(), dur = 1100;
    const step = now=>{
      const p = Math.min(1, (now - t0)/dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(p < 1 ? value*e : value);
      if(p < 1) el._countRaf = requestAnimationFrame(step); else el._countRaf = null;
    };
    el._countRaf = requestAnimationFrame(step);
  }
  TEI.ui = TEI.ui || {};
  TEI.ui.countUp = countUp;

  /* "Finish setting up" sits first while there is something to finish: the
     coach's setup request, or the client's own gaps before setup is done.
     The button opens the set up flow (hub/js/wealth-setup.js). */
  function renderSideSetup(client){
    const btn = document.getElementById('sideSetupBtn');
    if(!btn) return;
    const n = TEI.setup ? (TEI.setup.nudgeCount ? TEI.setup.nudgeCount(client) : TEI.setup.leftToDo(client)) : 0;
    btn.hidden = !n;
    if(n){
      document.getElementById('sideSetupSub').textContent = n + (n === 1 ? ' thing left' : ' things left');
      btn.onclick = ()=> TEI.setup.open();
    }
  }
  TEI.render = TEI.render || {};
  TEI.render.sideSetup = renderSideSetup;
  function renderSetup(client){
    renderSideSetup(client);
    // A coach's setup request (B13) takes over the tile while it is open.
    if(TEI.setup && TEI.setup.homeTile(client, {
      show: v=> show('whSetup', v), title: t=> setText('whSetupTitle', t), text: t=> setText('whSetupText', t),
      bar: pct=> { document.getElementById('whSetupBar').style.width = pct + '%'; },
      button: fn=> { document.getElementById('whSetupBtn').onclick = (e)=>{ e.preventDefault(); fn(); }; }
    })) return;
    show('whSetup', false);
  }

  /* ---------------- Total wealth (feature) ---------------- */
  const COMP_GROUPS = [
    {key:'pension',  label:'Pensions',           col:'#E8D6A8', types:['pension']},
    {key:'isa',      label:'ISAs',               col:'#B9CAE6', types:['isa']},
    {key:'lisa',     label:'Lifetime ISA',       col:'#F7F4ED', types:['lisa','cash_lisa']},
    {key:'cash',     label:'Cash',               col:'#AAB6C8', types:['cash','cash_isa']},
    {key:'gia',      label:'General investment', col:'#6FB3AE', types:['gia']},
    {key:'crypto',   label:'Crypto',             col:'#9DB59F', types:['crypto']},
    {key:'property', label:'Property',           col:'#6F86A8', types:[]},
    {key:'other',    label:'Other',              col:'#D9C9A0', types:[]}
  ];
  function groupOfType(type){ return (COMP_GROUPS.find(g=> g.types.includes(type)) || COMP_GROUPS[COMP_GROUPS.length-1]).key; }

  /* The hero (quiet design): the figure with a small £, three stats on
     desktop (since last month, over the whole record, debts), the line for
     the chosen range with its first and last month under it, range tabs on
     phones, and the composition bar. History is accounts only, so property
     and debts apply the same offset to every month, as on Wealth. */
  const RANGES = [['1M',2],['3M',4],['YTD','ytd'],['1Y',13],['3Y',37],['All',0]];
  let heroRange = '1Y';
  function arrowGBP(v){ return `<span class="${v<0?'hm-neg':'hm-up'}"><i class="hq-arr">${v<0?'▼':'▲'}</i>${fmtGBP(Math.abs(Math.round(v)))}</span>`; }
  function spanWords(n){ return n < 12 ? n + (n === 1 ? ' month' : ' months') : Math.round(n/12) + (Math.round(n/12) === 1 ? ' year' : ' years'); }
  function rangeKeys(keys, r){
    const def = RANGES.find(x=> x[0] === r) || RANGES[3];
    if(def[1] === 0) return keys;
    if(def[1] === 'ytd'){ const y = new Date().getFullYear() + '-01'; const i = keys.findIndex(k=> k >= y); return i < 0 ? [] : keys.slice(i); }
    return keys.slice(-def[1]);
  }
  function renderWealth(client){
    const months = TEI.calc.buildMergedMonths(client);
    const keys = Object.keys(months).sort();
    const total = TEI.calc.netWorth(client);
    const offset = total - TEI.calc.latestNetWorth(client);
    const val = k=> months[k].total + offset;
    setText('whWealthCur', total < 0 ? '−£' : '£');
    countUp(document.getElementById('whWealthTotal'), Math.abs(total), v=> fmtGBP(Math.round(v)).replace(/^-?£/, ''));

    // Desktop stats
    const fact = TEI.calc.computeNetWorthFact(client);
    const stats = [];
    if(fact.netWorthChange != null) stats.push(['Since last month', arrowGBP(fact.netWorthChange)]);
    if(keys.length >= 3){
      const [y0, m0] = keys[0].split('-').map(Number), [y1, m1] = keys[keys.length-1].split('-').map(Number);
      stats.push(['Over ' + spanWords((y1-y0)*12 + m1 - m0), arrowGBP(total - val(keys[0]))]);
    }
    const liabs = ((client.wealth||{}).liabilities||[]).filter(l=> Number(l.balance) > 0);
    if(liabs.length){
      const owed = liabs.reduce((t,l)=> t + Number(l.balance), 0);
      stats.push([liabs.every(l=> l.type === 'mortgage') ? 'Mortgage' : 'Debts', '<span>−' + fmtGBP(owed) + '</span>']);
    }
    document.getElementById('whStats').innerHTML = stats.length ? stats.map(x=> `<div><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')
      : `<div><small>${keys.length ? 'Log a second month to see the change' : 'Add your accounts to see your total'}</small></div>`;

    // Range tabs (phones): only the ranges that add something.
    // YTD sits between 3M and 1Y by date, so lengths are compared with the last range kept, skipping YTD itself.
    const avail = []; let lastN = 0;
    RANGES.forEach(r=>{ const n = rangeKeys(keys, r[0]).length; if(n < 2) return; if(r[0] === 'YTD'){ if(n > 1) avail.push(r); return; } if(n > lastN){ avail.push(r); lastN = n; } });
    if(!avail.find(r=> r[0] === heroRange)) heroRange = avail.length ? (avail.find(r=> r[0] === '1Y') || avail[avail.length-1])[0] : '1Y';
    const tabs = document.getElementById('whRanges');
    tabs.innerHTML = avail.length > 1 ? avail.map(r=> `<button type="button" data-range="${r[0]}" aria-pressed="${r[0] === heroRange}">${r[0]}</button>`).join('') : '';
    tabs.onclick = e=>{ const b = e.target.closest('[data-range]'); if(!b) return; heroRange = b.dataset.range; renderWealth(client); };

    const shown = rangeKeys(keys, heroRange);
    const chg = document.getElementById('whWealthChange');
    if(shown.length >= 2){
      const first = val(shown[0]), diff = total - first;
      const pct = first > 0 ? ' <span class="' + (diff<0?'hm-neg':'hm-up') + '">' + (Math.abs(diff)/first*100).toFixed(1) + '%</span>' : '';
      const [y0, m0] = shown[0].split('-').map(Number), [y1, m1] = shown[shown.length-1].split('-').map(Number);
      chg.innerHTML = arrowGBP(diff) + pct + ' <span class="hq-over">over ' + (heroRange === 'YTD' ? 'this year' : spanWords((y1-y0)*12 + m1 - m0)) + '</span>';
    } else chg.textContent = keys.length ? 'Log a second month to see the change' : 'Add your accounts to see your total';

    // The line
    const spark = document.getElementById('whSpark'), dot = document.getElementById('whSparkDot'), axis = document.getElementById('whAxis');
    if(shown.length >= 2){
      const vals = shown.map(val);
      const lo = Math.min(...vals), hi = Math.max(...vals), span = (hi-lo) || Math.abs(hi) || 1;
      const pts = vals.map((v,i)=> [i*600/(vals.length-1), 150 - (v-lo)/span*136]);
      const line = smoothPath(pts);
      spark.innerHTML = `<defs><linearGradient id="whSparkGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="hq-g0"></stop><stop offset="1" class="hq-g1"></stop></linearGradient></defs>`
        + `<path class="hm-spark-fill" d="${line} L 600 160 L 0 160 Z" fill="url(#whSparkGrad)"></path>`
        + `<path class="hm-spark-line hm-draw" d="${line}" pathLength="900" vector-effect="non-scaling-stroke"></path>`;
      document.getElementById('whChart').hidden = false;
      const p = pts[pts.length-1];
      dot.style.left = (p[0]/600*100).toFixed(2) + '%';
      dot.style.top = (p[1]/160*100).toFixed(2) + '%';
      dot.hidden = false;
      axis.innerHTML = `<span>${esc(monthLabel(shown[0]))}</span><span>${esc(monthLabel(shown[shown.length-1]))}</span>`;
    } else {
      spark.innerHTML = ''; dot.hidden = true; axis.innerHTML = '';
      document.getElementById('whChart').hidden = true;
    }

    // Composition of everything owned (debts are left out of the bar).
    const b = TEI.calc.latestBreakdown(months);
    const sums = {};
    (client.accounts||[]).forEach(a=>{ const v = Number(b[a.id])||0; if(v>0){ const g = groupOfType(a.type); sums[g] = (sums[g]||0) + v; } });
    ((client.wealth||{}).assets||[]).forEach(a=>{ const v = Number(a.value)||0; if(v>0){ const g = a.type==='property' ? 'property' : 'other'; sums[g] = (sums[g]||0) + v; } });
    const gross = Object.values(sums).reduce((t,v)=>t+v, 0);
    const parts = COMP_GROUPS.filter(g=> sums[g.key] > 0).map(g=>{
      const p = sums[g.key]/gross*100;
      return Object.assign({value:sums[g.key], pct: p < 1 ? 'under 1' : Math.round(p)}, g);
    }).sort((x, y)=> y.value - x.value);
    document.getElementById('whComp').innerHTML = parts.length
      ? `<div class="hm-comp-bar" role="img" aria-label="${esc(parts.map(p=>p.label+' '+p.pct+'%').join(', '))}">${parts.map(p=>`<span class="hq-c-${p.key}" style="flex:${p.value} 1 0;"></span>`).join('')}</div>`
        + `<div class="hm-comp-key">${parts.map(p=>`<span><i class="hq-c-${p.key}"></i>${p.pct}% ${esc(p.label.toLowerCase())}</span>`).join('')}</div>`
      : '';
  }

  /* ---------------- Next step from your coach ----------------
     computeNextBestAction honours the coach's own entry
     (client.insights.nextBestAction) before its automatic suggestion.
     Mark as done records the step as a win for this month on the client
     record (clients.monthly_wins), so the coach sees it too. */
  function stepId(text){ return 'step:' + String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''); }

  /* The steps for this month, in order (Paddy, 20 Oct 2026: "Mark as done
     needs to actually do something"). The coach's own step comes first,
     then what the record shows is still to do. Each has a target
     {page, section, open} that its link opens (21-step-links.js); Mark as done records it (clients.monthly_wins) and moves on to the
     next. A month carried forward by the auto-snapshot does not count as
     updated. */
  function homeSteps(client){
    const key = (TEI.checkIn && TEI.checkIn.targetKey) ? TEI.checkIn.targetKey(client) : currentMonthKey(), out = [];
    const coach = client.insights && client.insights.nextBestAction;
    if(coach && coach.text) out.push(Object.assign({id: stepId(coach.text), coach: true}, coach));
    const accts = client.accounts || [];
    if(!accts.length){
      out.push({id:'step:first-account', text:'Add your first account', why:'Start with the account you check most often.',
        target:{page:'mydetails', section:'settings', open:'settings-accounts'}});
    } else {
      // One step for the month's balances and cashflow: the monthly check-in (22-check-in.js).
      // It drops away once every account and the month have this month's figures.
      const ci = TEI.checkIn ? TEI.checkIn.status(client) : null;
      if(!ci || !ci.complete) out.push({id:'step:checkin:' + key, text: key === currentMonthKey() ? "Do this month's check-in" : 'Do ' + TEI.checkIn.monthName(key) + "'s check-in",
        why: ci && ci.missing.length && ci.missing.length < accts.length ? ci.missing.length + (ci.missing.length === 1 ? ' account has' : ' accounts have') + ' not been updated this month.'
          : 'Balances, share counts and how the month went. It keeps your numbers, and your projections, current.',
        target:{page:'home', open:'check-in'}});
    }
    const sn = TEI.calc.safetyNet(client);
    if(!sn.linked && accts.some(a=> a.type === 'cash' || a.type === 'cash_isa')){
      out.push({id:'step:safety-account', text:'Choose where your safety net is kept',
        why:'Pick the cash account that holds it, so Home and Cashflow can track it.', target:{page:'mydetails', section:'settings', open:'settings-plan'}});
    } else if(sn.linked && sn.stage !== 'full' && sn.monthlySpend > 0){
      const gap = Math.max(0, sn.fullMonths * sn.monthlySpend - sn.current);
      out.push({id:'step:safety:' + key, text:'Build your safety net',
        why: fmtGBP(gap) + ' more would cover ' + sn.fullMonths + ' months of spending.', target:{page:'cashflow', section:'safety-net'}});
    }
    // Setting up is not repeated here: Home has its own Finish setting up tile.
    const behind = (client.goals||[]).filter(g=> g.status !== 'completed').find(g=> TEI.calc.goalStatus(client, g).key === 'behind');
    if(behind) out.push({id:'step:goal:' + behind.id + ':' + key, text:'Look at your ' + behind.name + ' goal',
      why:'It is behind for its target date. Goals shows what a month would close the gap.', target:{page:'goals', section:'goals', open:'goal:' + behind.id}});
    if(TEI.calc.computeBudgetAndFI(client).savings < 0) out.push({id:'step:budget:' + key, text:'Review your spending',
      why:'Spending and saving commitments are more than your take-home pay.', target:{page:'cashflow', section:'month-update'}});
    const doneIds = new Set((client.monthlyWins||[]).filter(w=> w && w.month === key).map(w=> w.id));
    return out.filter(s=> !doneIds.has(s.id));
  }

  TEI.homeSteps = homeSteps; // the Library's Agreed next steps (spec B10)

  /* ---------------- Next steps ----------------
     Up to three steps in columns on desktop, each with its link and Mark as
     done; phones show the first as one row. The check-in step is left out
     while the check-in strip above is showing it. Mark as done records the
     step for this month (clients.monthly_wins), so the coach sees it too. */
  async function markDone(client, step, left){
    const monthKey = currentMonthKey();
    const win = {id: step.id || stepId(step.text), label: step.text, source: client.meta.role === 'adviser' ? 'adviser' : 'client', month: monthKey, doneAt: new Date().toISOString()};
    const next = (client.monthlyWins||[]).concat([win]);
    try{
      if(TEI.wealthOS && TEI.wealthOS.saveMonthlyWins && TEI.data.isRealId(client.meta.clientId)){
        await TEI.wealthOS.saveMonthlyWins(client.meta.clientId, next);
      }
      client.monthlyWins = next;
      renderSteps(client);
      TEI.app.showToast(left > 1 ? 'Done. Here is your next step.' : 'Done. You are up to date.');
      return true;
    }catch(e){
      console.error('Wealth OS: could not save the done step', e);
      TEI.app.showToast('That did not save. Please try again.');
      return false;
    }
  }
  function renderSteps(client){
    const ci = document.getElementById('whCi');
    const all = homeSteps(client).filter(s=> !(ci && !ci.hidden && s.target && s.target.open === 'check-in'));
    const steps = all.slice(0, 3);
    const month = new Date().toLocaleDateString('en-GB', {month:'long'});
    const list = document.getElementById('whStepList');
    if(!steps.length){
      list.innerHTML = `<p class="hq-none">You are up to date for ${esc(month)}. Nothing needs doing right now.</p>`;
    } else {
      list.innerHTML = steps.map((st, i)=>{
        const t = TEI.stepLinks ? TEI.stepLinks.resolve(st.target, client) : null;
        const agreed = st.agreedAt ? ' Agreed ' + fmtDate(st.agreedAt, {day:'numeric', month:'long'}) + '.' : '';
        return `<div class="hq-st"><span class="hq-n" aria-hidden="true">${i+1}</span><div><b>${esc(st.text)}</b>${st.coach ? '<em>From your coach</em>' : ''}<small>${esc((st.why || '') + agreed)}</small>`
          + `<span class="hq-sa">${t ? TEI.stepLinks.linkHTML(t) : ''}<button type="button" class="hq-done" data-step-done="${i}">Mark as done</button></span></div></div>`;
      }).join('');
      list.onclick = async e=>{
        const b = e.target.closest('[data-step-done]'); if(!b) return;
        b.disabled = true;
        if(!await markDone(client, steps[Number(b.dataset.stepDone)], all.length)) b.disabled = false;
      };
    }
    // Phones: the first step as one row.
    const one = document.getElementById('whStep1'), first = all[0];
    one.hidden = !first;
    if(first){
      setText('whStep1L', (first.coach ? 'From your coach' : 'Next step') + (all.length > 1 ? ' · 1 of ' + all.length : ''));
      setText('whStep1T', first.text);
      one.onclick = ()=>{ if(TEI.stepLinks && first.target) TEI.stepLinks.go(first.target); };
    }
  }

  /* ---------------- The check-in strip ---------------- */
  function renderCheckin(client){
    const box = document.getElementById('whCi');
    const st = TEI.checkIn && (client.accounts||[]).length ? TEI.checkIn.status(client) : null;
    box.hidden = !st || st.complete;
    if(box.hidden) return;
    const name = TEI.checkIn.monthName(TEI.checkIn.targetKey(client));
    setText('whCiTitle', st.partial ? 'Continue your ' + name + ' check\u2011in' : 'Your ' + name + ' check\u2011in is ready');
    setText('whCiSub', st.partial && st.total ? st.done + ' of ' + st.total + ' done' : 'Five short steps · about 5 minutes');
    const go = document.getElementById('whCiGo');
    go.textContent = st.partial ? 'Continue' : 'Start';
    go.onclick = ()=>{ if(TEI.stepLinks) TEI.stepLinks.go({page:'home', open:'check-in'}); else TEI.checkIn.open({step:'balances'}); };
  }

  /* ---------------- Your plan: headline goal ----------------
     Status comes from TEI.calc.goalStatus, the rule the Goals page uses. */
  function renderGoal(client){
    const g = northStarGoalRef(client);
    let pct = 0;
    if(!g){
      setText('whGoalName', 'No goals yet');
      setText('whGoalStatus', 'Your coach sets your first goal with you');
    } else {
      const gp = TEI.calc.goalProgress(client, g);
      pct = Math.max(0, Math.min(100, gp.pct || (gp.isComplete ? 100 : 0)));
      const year = g.targetDate ? new Date(g.targetDate).getFullYear() : null;
      setText('whGoalName', g.name + (year ? ' by ' + year : ''));
      const st = TEI.calc.goalStatus(client, g);
      const state = st.key === 'complete' ? 'Reached' : st.past ? 'Past its target date' : st.label;
      const isMoney = gp.target > 0 && gp.current != null && g.progressType !== 'income';
      setText('whGoalStatus', isMoney ? fmtGBP(gp.current) + ' of ' + fmtGBP(gp.target) + ' · ' + state : state);
    }
    document.getElementById('whGoalPct').innerHTML = Math.round(pct) + '<small>%</small>';
    document.getElementById('whGoalRing').setAttribute('stroke-dashoffset', (131.9 * (1 - pct/100)).toFixed(1));
    document.getElementById('whGoalRingSvg').setAttribute('aria-label', (g ? g.name : 'Headline goal') + ', ' + Math.round(pct) + ' percent complete');
  }

  /* ---------------- Your plan: Wealth Plan ---------------- */
  function renderPlanDoc(client){
    const plan = (client.documents||[]).filter(d=> d.type === 'forecast' && d.storagePath)
      .sort((a,b)=> String(b.uploadedAt||'').localeCompare(String(a.uploadedAt||'')))[0];
    const row = document.getElementById('whPlanRow');
    if(plan){
      setText('whPlanSub', 'Updated ' + fmtDate(plan.uploadedAt || plan.date, {day:'numeric', month:'short', year:'numeric'}));
      row.setAttribute('data-forecast-open', plan.id);
      row.onclick = null;
    } else {
      setText('whPlanSub', 'Your coach adds it after your plan session');
      row.removeAttribute('data-forecast-open');
      row.onclick = ()=> TEI.settings ? TEI.settings.open('documents') : TEI.app.showPage('mydetails');
    }
  }

  /* ---------------- Your plan: safety net ----------------
     TEI.calc.safetyNet is the same calculation the Cashflow page shows. */
  const SAFETY_STAGE = {full:'Complete', stage2:'Stage 2', buffer:'Working buffer', none:'Building'};
  /* No safety net account linked (Cashflow uses this too): a warning and a
     button to Plan settings, where the account is chosen, or to Accounts
     when there is no cash account to choose yet. */
  function renderSafetyLink(client, ids){
    const box = document.getElementById(ids.box);
    if(!box) return;
    const linked = TEI.calc.safetyNet(client).linked;
    box.hidden = linked;
    if(linked) return;
    const hasCash = (client.accounts||[]).some(a=> a.type === 'cash' || a.type === 'cash_isa');
    setText(ids.msg, hasCash ? 'No account is linked, so your safety net is not being tracked.'
      : 'There is no cash account yet, so your safety net is not being tracked.');
    const btn = document.getElementById(ids.btn);
    btn.textContent = hasCash ? 'Link an account' : 'Add a cash account';
    btn.onclick = ()=> TEI.settings.open(hasCash ? 'plan' : 'accounts');
  }
  TEI.render.safetyLink = renderSafetyLink;
  function renderSafety(client){
    const sn = TEI.calc.safetyNet(client);
    const row = document.getElementById('whSafetyRow');
    const hasCash = (client.accounts||[]).some(a=> a.type === 'cash' || a.type === 'cash_isa');
    const spend = sn.monthlySpend || 0;
    setText('whSafetyStage', sn.linked && sn.months != null ? SAFETY_STAGE[sn.stage] : '');
    let sub;
    if(!sn.linked) sub = hasCash ? 'No account linked yet' : 'Add a cash account to track it';
    else if(sn.months == null) sub = 'Add your spending to measure it';
    else if(sn.stage === 'full') sub = sn.months.toFixed(1) + ' months covered · complete';
    else sub = sn.months.toFixed(1) + ' of ' + sn.fullMonths + ' months · ' + fmtGBP(Math.max(0, sn.fullMonths * spend - sn.current)) + ' to go';
    setText('whSafetyMonths', sub);
    // Three stages: the client's own buffer and stage 2 months, then the full net, each filled by how far it is reached.
    const m = sn.months || 0, segs = [[0,sn.bufferMonths],[sn.bufferMonths,sn.stage2Months],[sn.stage2Months,sn.fullMonths]];
    document.getElementById('whSafetyBars').innerHTML = sn.linked && sn.months != null
      ? segs.map(([lo, hi])=> `<i style="flex:${Math.max(.5, hi-lo)} 1 0"><b style="width:${(Math.max(0, Math.min(1, (m-lo)/((hi-lo)||1)))*100).toFixed(0)}%"></b></i>`).join('') : '';
    row.onclick = ()=>{
      if(!sn.linked){ TEI.settings.open(hasCash ? 'plan' : 'accounts'); return; }
      if(TEI.stepLinks) TEI.stepLinks.go({page:'cashflow', section:'safety-net'}); else TEI.app.showPage('cashflow');
    };
  }

  /* ---------------- Your plan: next session ----------------
     The next Cal.com booking (wealth_os.sessions, migration 022). The row
     opens booking (data-wo-request="book", handled in 10-settings-library.js). */
  const MON3 = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function renderSession(client){
    const next = TEI.v2 && TEI.v2.nextSession(client);
    const title = document.getElementById('whSessionTitle'), cal = document.getElementById('whSessionCal');
    if(!title) return;
    const qs = TEI.v2 && TEI.v2.sessionQuestions ? TEI.v2.sessionQuestions(client).length : 0;
    const q = document.getElementById('whSessionQ');
    q.hidden = !qs; q.textContent = qs ? qs + (qs === 1 ? ' question saved' : ' questions saved') : '';
    if(next){
      const d = new Date(next.startAt);
      title.textContent = 'Next session';
      const time = d.toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit', timeZone:'Europe/London'});
      const name = TEI.v2.sessionTitle(next);
      setText('whSessionText', d.toLocaleDateString('en-GB', {weekday:'long', timeZone:'Europe/London'}) + ' · ' + time + (name ? ' · ' + name : ''));
      cal.classList.add('hq-date');
      cal.innerHTML = `<i>${MON3[d.getMonth()]}</i><b>${d.getDate()}</b>`;
      document.getElementById('whSessionBtn').setAttribute('aria-label', 'Next session ' + TEI.v2.sessionWhen(next, true) + '. Book another session');
    } else if(title.textContent !== 'Request sent'){
      title.textContent = 'Book a session';
      setText('whSessionText', 'Nothing booked yet');
      cal.classList.remove('hq-date');
      cal.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
      document.getElementById('whSessionBtn').removeAttribute('aria-label');
    }
  }

  /* ---------------- This month ----------------
     Where this month's take-home went (TEI.calc.cashflowMonth, as on
     Cashflow): into wealth, essentials, lifestyle and what is left. Into
     wealth carries its share of pay against last month and a small line of
     the last logged months; phones show conversion and surplus with bars. */
  const MONTHS_LONG = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  function monthFigures(m){
    const rest = m.takeHome - m.wealthBuilding - m.essentials - m.lifestyle;
    return {rate: m.takeHome > 0 ? m.wealthBuilding/m.takeHome*100 : null, rest};
  }
  function prevKeyOf(key, n){ const [y, mo] = String(key).split('-').map(Number); const d = new Date(y, mo - 1 - n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function minis(vals, cls){
    if(vals.length < 2) return '';
    const hi = Math.max(...vals.map(v=> Math.abs(v)), 1);
    return `<span class="hq-mini ${cls||''}" aria-hidden="true">${vals.map(v=> `<i style="height:${Math.max(12, Math.abs(v)/hi*100).toFixed(0)}%"></i>`).join('')}</span>`;
  }
  function renderMonth(client){
    const m = TEI.calc.cashflowMonth(client);
    const box = document.getElementById('whMonth');
    const name = MONTHS_LONG[Number(String(m.key).split('-')[1]) - 1];
    if(!(m.takeHome > 0)){
      setText('whMonthSub', name);
      box.innerHTML = '<p class="hq-none">Add your take-home pay in Cashflow to see where each month goes.</p>';
      return;
    }
    setText('whMonthSub', name + ' · ' + fmtGBP(m.takeHome) + ' take-home' + (m.logged ? '' : ' · planned'));
    const f = monthFigures(m);
    const prevKey = prevKeyOf(m.key, 1), p = TEI.calc.cashflowMonth(client, prevKey), pf = p.logged ? monthFigures(p) : null;
    const prevName = MONTHS_LONG[Number(prevKey.split('-')[1]) - 1].slice(0, 3);
    const rate = Math.round(f.rate), dRate = pf && pf.rate != null ? rate - Math.round(pf.rate) : null;
    const dRest = pf ? Math.round(f.rest) - Math.round(pf.rest) : null;
    const pts = d=> d == null ? '' : (d === 0 ? 'Same as ' + prevName : (d > 0 ? '+' : '−') + Math.abs(d) + ' pts on ' + prevName);
    const gbpd = d=> d == null ? '' : (d === 0 ? 'Same as ' + prevName : (d > 0 ? '+' : '−') + fmtGBP(Math.abs(d)) + ' on ' + prevName);
    // The last six logged months, oldest first, ending with this one.
    const hist = [];
    for(let i = 5; i >= 1; i--){ const k = prevKeyOf(m.key, i); if((client.cashflowMonths||{})[k]) hist.push(monthFigures(TEI.calc.cashflowMonth(client, k))); }
    hist.push(f);
    const rates = hist.map(h=> h.rate || 0), rests = hist.map(h=> h.rest);
    let line = '';
    if(rates.length >= 2){
      const lo = Math.min(...rates), hi = Math.max(...rates), sp = (hi - lo) || 1;
      line = `<svg class="hq-tiny" viewBox="0 0 50 12" aria-hidden="true"><path d="${rates.map((r, i)=> (i ? 'L' : 'M') + (i*50/(rates.length-1)).toFixed(1) + ' ' + (10 - (r-lo)/sp*8).toFixed(1)).join(' ')}"/></svg>`;
    }
    const gbp = v=> (v < 0 ? '−' : '') + fmtGBP(Math.abs(Math.round(v)));
    const segs = [['w','Into wealth', m.wealthBuilding], ['e','Essentials', m.essentials], ['l','Lifestyle', m.lifestyle], ['s', f.rest < 0 ? 'Overspent' : 'Surplus', f.rest]];
    const flex = v=> Math.max(Math.abs(v), m.takeHome * .02);
    const sr = TEI.calc.savingsRates(client, m.key), psr = p.logged ? TEI.calc.savingsRates(client, prevKey) : null;
    const rt = v=> v == null ? null : Math.round(v);
    const mv = (cur, old)=> { const a = rt(cur), b = rt(old); return a == null || b == null ? '' : (a === b ? 'Same as ' + prevName : (a > b ? 'Up ' : 'Down ') + Math.abs(a - b) + '% on ' + prevName); };
    const ringSvg = (a, b)=>{ const C = 2 * Math.PI * 28, arc = (len, rot, k)=> len > 0 ? `<circle class="${k}" cx="36" cy="36" r="28" stroke-dasharray="${(C * len / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(${rot} 36 36)"/>` : ''; const A = Math.max(0, Math.min(100, a)), B = Math.max(A, Math.min(100, b == null ? a : b)); return `<svg class="hq-rg" viewBox="0 0 72 72" aria-hidden="true"><circle class="t" cx="36" cy="36" r="28"/>${arc(B, -90, 'b')}${arc(A, -90, 'a')}</svg>`; };
    const histKeys = [];
    for(let i = 5; i >= 1; i--){ const k = prevKeyOf(m.key, i); if((client.cashflowMonths||{})[k]) histKeys.push(k); }
    histKeys.push(m.key);
    const sh = k=> MONTHS_LONG[Number(k.split('-')[1]) - 1].slice(0, 3);
    const barsHtml = key=> { if(histKeys.length < 2) return ''; const vals = histKeys.map(k=> TEI.calc.savingsRates(client, k)[key] || 0), hi = Math.max(...vals, 1); return `<div class="hq-bw" role="img" aria-label="${esc(histKeys.map((k, i)=> sh(k) + ' ' + Math.round(vals[i]) + '%').join(', '))}"><div class="hq-bars">${vals.map((v, i)=> `<i${i === vals.length - 1 ? ' class="n"' : ''} style="height:${Math.max(8, v / hi * 100).toFixed(0)}%"></i>`).join('')}</div><div class="hq-bl"><span>${sh(histKeys[0])}</span><span>${sh(histKeys[histKeys.length - 1])}</span></div></div>`; };
    const stat = (label, v, move, ringA, ringB, detail, key)=> `<div class="hq-rt"><div class="hq-rr"><div class="hq-rx"><small>${label}</small>${v == null ? '<b class="hq-ni">Not enough information</b>' : `<b>${v}%</b>`}${move ? `<span class="hq-mv">${esc(move)}</span>` : ''}</div>${v == null ? '' : ringSvg(ringA, ringB)}</div>${v == null || !detail ? '' : `<div class="hq-rd"><span>${detail}</span>${barsHtml(key)}</div>`}</div>`;
    const wcDet = sr.takeHome > 0 ? `<b>${gbp(sr.invested)}</b> of your ${gbp(sr.takeHome)} take-home went into investment accounts.` : '';
    const tsDet = sr.takeHome > 0 ? `<b>${gbp(sr.invested + sr.cash)}</b> was invested or saved` + (sr.cash > 0 ? `, <b>${gbp(sr.cash)}</b> of it in cash.` : '.') : '';
    const msHtml = `<div class="hq-ms">`
      + stat('Wealth Conversion', rt(sr.wealthConversion), mv(sr.wealthConversion, psr && psr.wealthConversion), sr.wealthConversion || 0, null, wcDet, 'wealthConversion')
      + stat('Total savings rate', rt(sr.totalSavings), mv(sr.totalSavings, psr && psr.totalSavings), sr.wealthConversion || 0, sr.totalSavings || 0, tsDet, 'totalSavings')
      + `</div><p class="hq-rn">These show how the month went. They are not targets. <a href="#" data-hm-page="overtime">See your wealth over time</a></p>`;
    box.innerHTML = `<div class="hq-flow" role="img" aria-label="${esc(segs.map(x=> x[1] + ' ' + gbp(x[2])).join(', '))}">${segs.map(x=> `<i class="hq-f${x[0]}${x[2] < 0 ? ' hq-neg' : ''}" style="flex:${flex(x[2])} 1 0"></i>`).join('')}</div>`
      + `<div class="hq-cols">${segs.map(x=> `<div class="hq-col hq-c${x[0]}" style="flex:${Math.max(Math.abs(x[2]), m.takeHome * .1)} 1 0"><small>${x[1]}</small><b>${gbp(x[2])}</b>${x[0] === 'w' ? `<span class="hq-note">${rate}% of pay${dRate != null ? ' · ' + pts(dRate) : ''}${line}</span>` : ''}</div>`).join('')}</div>`
      + `<p class="hq-into"><b>${fmtGBP(Math.round(m.wealthBuilding))}</b> into wealth · ${f.rest < 0 ? 'Overspent' : 'Surplus'} <b class="hq-sp">${gbp(f.rest)}</b></p>`
      + msHtml;
  }

  TEI.render.home = function(client){
    renderHeader(client);
    renderSetup(client);
    renderWealth(client);
    renderGoal(client);
    renderPlanDoc(client);
    renderSafety(client);
    renderSession(client);
    renderCheckin(client);
    renderMonth(client);
    renderSteps(client);
    document.querySelectorAll('#page-home [data-hm-page]').forEach(a=>{
      a.onclick = (e)=>{ e.preventDefault(); TEI.app.showPage(a.dataset.hmPage); };
    });
  };
})();
