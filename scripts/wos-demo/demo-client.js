/* Test-only demo client for Wealth OS: sample figures, never a real
   client record. Read by scripts/wos-demo/fake-supabase.js. The page's
   ?demo= query picks a state, comma separated:
     nonote    no coach's notes written
     behind    a client behind plan (lower saving, higher spending)
     nodebts   no debts recorded
     noflags   no set-and-forget or earmarked accounts
     added     the Forecast and Cashflow topics are already added to the next session
     nosession no Cal.com session booked
     stale     the plan and this month were changed after the notes were written
     light     light theme
     newacct   an account added this month (Wealth shows "–" for its return)
     coach     the coach's view, with a pension contribution rule and manual pricing
     checkin   a month ready for the monthly check-in: this month's balances and cashflow not yet
               confirmed, an auto-priced share holding, a Lifetime ISA balance a contribution rule
               has already topped up this month, and no figures for the month before last
     goals     several goals: linked accounts, one behind, one done-or-not, one far off, start dates for pace
     history   saved data (migration 034) and check-in records (035): six months of points with one skipped month,
               share units on two holdings, debts, three check-ins (two with the coach, one self) and a meeting note
     onesnap   a new client: one saved point only
     notakehome  no take-home pay recorded, so the savings rates read "Not enough information"
     persist   keep the demo database in this browser (localStorage) so a reload keeps what was saved
   Today is taken from the browser clock. */
(function(){
  'use strict';
  var q = new URLSearchParams(location.search).get('demo') || '';
  var has = function(k){ return q.split(',').indexOf(k) >= 0; };
  var behind = has('behind'), noDebts = has('nodebts'), noFlags = has('noflags');
  if(has('light')){ try{ localStorage.setItem('tei-theme', 'light'); }catch(e){} }

  var DIV1 = 'dddddddd-0000-4000-8000-000000000001', DIV2 = 'dddddddd-0000-4000-8000-000000000002', DIV3 = 'dddddddd-0000-4000-8000-000000000003';
  var CID = '11111111-2222-4333-8444-555555555555', UID = '99999999-8888-4777-8666-555555555555';
  var now = new Date();
  var mk = function(back){ var d = new Date(now.getFullYear(), now.getMonth() - back, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  var iso = function(daysBack){ return new Date(now.getTime() - daysBack*864e5).toISOString(); };
  var dateIn = function(months){ var d = new Date(now.getFullYear(), now.getMonth() + months, 1); return d.toISOString().slice(0, 10); };
  var n = 0, id = function(){ n++; return 'aaaaaaaa-0000-4000-8000-' + String(100000000000 + n); };

  var acc = function(o){ return Object.assign({id: id(), client_id: CID, created_at: '2023-06-01T09:00:00Z', return_pct: null, contribution: 0,
    cash_balance: 0, opening_contributions: 0, is_joint: false, is_manual_priced: false, has_contribution_rule: false, set_and_forget: false, earmarked: false}, o); };
  var pension = acc({provider: 'Aviva', type: 'pension', value: behind ? 21400 : 48200, contribution: behind ? 180 : 420, set_and_forget: !noFlags});
  var isa = acc({provider: 'Trading 212', type: 'isa', value: behind ? 6100 : 18750, contribution: behind ? 100 : 300});
  var gia = acc({provider: 'eToro', type: 'gia', value: behind ? 2200 : 7400, cash_balance: behind ? 140 : 380});
  var lisa = acc({provider: 'Hargreaves Lansdown', type: 'lisa', value: behind ? 2600 : 5200, contribution: behind ? 50 : 100, set_and_forget: !noFlags});
  var cash = acc({provider: 'HSBC', type: 'cash', value: behind ? 1500 : 4200});
  var cisa = acc({provider: 'Trading 212', type: 'cash_isa', value: behind ? 600 : 3300, earmarked: !noFlags, interest_rate: 4.2});
  var accounts = [pension, isa, gia, lisa, cash, cisa];
  /* ?demo=goals: several goals, for the Goals board, pace and timeline. */
  var manyGoals = [], goalAccounts = [];
  if(has('goals')){
    var g = function(o, accs){ var x = Object.assign({id: id(), client_id: CID, type: 'savings', status: 'active', progress_type: 'monetary', completed: false, status_history: []}, o);
      manyGoals.push(x); (accs || []).forEach(function(a){ goalAccounts.push({goal_id: x.id, account_id: a.id}); }); return x; };
    g({name: 'House deposit', target_value: 30000, target_date: dateIn(30), start_date: dateIn(-18), start_value: 9000}, [isa, lisa]);
    g({name: 'Safety net', target_value: 10800, target_date: dateIn(14), start_date: dateIn(-6), start_value: 1500}, [cash]);
    g({name: 'Thailand', target_value: 4000, target_date: dateIn(5), start_date: dateIn(-10), start_value: 0}, [cisa]);
    g({name: 'Pass driving test', type: 'other', progress_type: 'completion', target_value: null, target_date: dateIn(4)});
    g({name: 'Free at 50', type: 'retirement', target_value: 600000, target_date: dateIn(12*19)}, [pension]);
  }
  // Money paid in before tracking began, so returns look like a real history.
  [pension, isa, gia, lisa].forEach(function(a){ a.opening_contributions = Math.round(a.value*0.3); });

  var hold = function(a, o){ return Object.assign({id: id(), account_id: a.id, units: null, avg_open: null, created_at: '2023-06-01T09:00:00Z',
    price_source: 'manual', asset_class: null}, o); };
  var k = behind ? 0.34 : 1;
  var holdings = [
    hold(pension, {name: 'Global Equity Tracker', ticker: '', value: pension.value, cost_basis: Math.round(pension.value*0.82)}),
    hold(isa, {name: 'Vanguard FTSE All-World', ticker: 'VWRP', value: Math.round(9800*k), cost_basis: Math.round(8100*k)}),
    hold(isa, {name: 'iShares Core S&P 500', ticker: 'CSPX', value: Math.round(5200*k), cost_basis: Math.round(4300*k)}),
    hold(isa, {name: 'Nvidia', ticker: 'NVDA', value: Math.round(2150*k), cost_basis: Math.round(1300*k)}),
    hold(isa, {name: 'Vanguard FTSE Emerging Markets', ticker: 'VFEG', value: Math.round(1600*k), cost_basis: Math.round(1450*k)}),
    hold(gia, {name: 'Tesla', ticker: 'TSLA', value: Math.round(3100*k), cost_basis: Math.round(2800*k)}),
    hold(gia, {name: 'Aviva plc', ticker: 'AV.', value: Math.round(2400*k), cost_basis: Math.round(2050*k)}),
    hold(gia, {name: 'HSBC Holdings', ticker: 'HSBA', value: Math.round(1520*k), cost_basis: Math.round(1280*k)}),
    hold(lisa, {name: 'Global tracker fund', ticker: '', value: lisa.value, cost_basis: Math.round(lisa.value*0.88)})
  ];
  // Account values match their holdings plus uninvested cash.
  accounts.forEach(function(a){
    var hs = holdings.filter(function(h){ return h.account_id === a.id; });
    if(hs.length) a.value = hs.reduce(function(s, h){ return s + h.value; }, 0) + (Number(a.cash_balance) || 0);
  });

  // 36 months of history: steady saving plus growth with a little noise.
  var account_months = [], account_deposits = [];
  var seed = behind ? 11 : 7, rnd = function(){ seed = (seed*16807) % 2147483647; return seed/2147483647; };
  accounts.forEach(function(a){
    var monthly = Number(a.contribution) || (a.type === 'cash' ? 40 : a.type === 'cash_isa' ? 60 : 50);
    for(var b = 35; b >= 0; b--){
      var t = (35 - b)/35, wobble = 1 + 0.03*Math.sin(b/3.1) + (rnd() - 0.5)*0.02;
      var v = a.value*(0.42 + 0.58*t)*(b === 0 ? 1 : wobble);
      account_months.push({id: id(), account_id: a.id, month_key: mk(b), value: Math.round(v), carried_forward: false, last_edited_at: iso(b*30)});
      if(b < 35) account_deposits.push({id: id(), account_id: a.id, month_key: mk(b), amount: monthly, sacrifice_amount: 0, relief_amount: a.type === 'pension' ? Math.round(monthly*0.25) : 0});
    }
  });

  // newacct: an account added this month (one balance, nothing paid in yet),
  // so the Wealth page shows its "not enough history yet" return.
  if(has('newacct')){
    var fresh = acc({provider: 'Freetrade', type: 'gia', value: 1500});
    accounts.push(fresh);
    account_months.push({id: id(), account_id: fresh.id, month_key: mk(0), value: 1500, carried_forward: false, last_edited_at: iso(2)});
  }
  // coach: the coach's view, with a salary-derived pension rule and manual
  // pricing on the pension (Settings > Accounts > Aviva).
  var rules = [], ruleAllocs = [], ruleState = [], ruleRuns = [];
  if(has('coach')){
    var penHolding = holdings.filter(function(h){ return h.account_id === pension.id; })[0];
    Object.assign(pension, {has_contribution_rule: true, is_manual_priced: true, contribution: 0, contribution_personal: 0, contribution_sacrifice: 350});
    if(penHolding) penHolding.value_checked_at = iso(40).slice(0, 10);
    var ruleId = id();
    rules.push({id: ruleId, account_id: pension.id, version: 1, effective_from: dateIn(-6), effective_to: null, basis: 'salary_derived',
      allocation_method: 'percentage', total_amount: null, day_of_month: 28, annual_uplift_pct: 3, linked_income_id: null,
      gross_annual_salary: 42000, pensionable_basis: 'full_salary', employee_pct: 5, employer_pct: 5, employer_match_cap_pct: 5,
      contribution_method: 'salary_sacrifice', employer_ni_passon_pct: 0, change_reason: 'created', created_at: iso(180), created_by: UID});
    if(penHolding) ruleAllocs.push({id: id(), rule_id: ruleId, holding_id: penHolding.id, weight_pct: 100, amount: null, sort_order: 0});
    ruleState.push({account_id: pension.id, start_date: dateIn(-6), next_uplift_date: dateIn(6), last_reviewed_at: dateIn(-6), last_review_source: 'created'});
    // The page reads a rule's funds through a nested select, which the fake
    // database does not do, so they ride on the rule row as the real one returns them.
    rules[0].contribution_rule_allocations = ruleAllocs.slice();

    // A workplace pension held as a balance only (no funds), with a rule
    // that pays into the balance (migration 027) and three months of runs.
    var wp = acc({provider: 'Scottish Widows', type: 'pension', value: 22400, contribution: 0, contribution_personal: 0, contribution_sacrifice: 300, has_contribution_rule: true});
    accounts.push(wp);
    for(var wb = 35; wb >= 0; wb--){
      account_months.push({id: id(), account_id: wp.id, month_key: mk(wb), value: Math.round(22400*(0.5 + 0.5*(35 - wb)/35)), carried_forward: false,
        last_edited_by: wb > 3 ? 'client' : 'system:contribution-engine', last_edited_at: iso(wb*30)});
      if(wb < 35) account_deposits.push({id: id(), account_id: wp.id, month_key: mk(wb), amount: 0, sacrifice_amount: 300, relief_amount: 0});
    }
    var wpRule = id();
    rules.push({id: wpRule, account_id: wp.id, version: 1, effective_from: dateIn(-4), effective_to: null, basis: 'fixed',
      allocation_method: 'percentage', total_amount: 300, day_of_month: 15, annual_uplift_pct: 0, linked_income_id: null,
      gross_annual_salary: null, pensionable_basis: null, employee_pct: null, employer_pct: null, employer_match_cap_pct: null,
      contribution_method: 'salary_sacrifice', employer_ni_passon_pct: 0, change_reason: 'created', created_at: iso(120), created_by: UID,
      contribution_rule_allocations: []});
    ruleState.push({account_id: wp.id, start_date: dateIn(-4), next_uplift_date: dateIn(8), last_reviewed_at: dateIn(-4), last_review_source: 'created'});
    // A S&S LISA holding only auto-priced US shares: a rule with no funds
    // pays into its cash (migration 027).
    var aj = acc({provider: 'AJ Bell', type: 'lisa', value: 4200, cash_balance: 0});
    accounts.push(aj);
    holdings.push(hold(aj, {name: 'Tesla', ticker: 'TSLA', value: 2100, cost_basis: 1900, price_source: 'auto_us'}),
      hold(aj, {name: 'Alphabet', ticker: 'GOOG', value: 1300, cost_basis: 1100, price_source: 'auto_us'}),
      hold(aj, {name: 'Microsoft', ticker: 'MSFT', value: 800, cost_basis: 700, price_source: 'auto_us'}));
    for(var ab = 11; ab >= 0; ab--) account_months.push({id: id(), account_id: aj.id, month_key: mk(ab), value: Math.round(4200*(0.7 + 0.3*(11 - ab)/11)), carried_forward: false, last_edited_at: iso(ab*30)});
    // Its rule pays £200 a month into cash; the 25% bonus lands about six weeks later.
    Object.assign(aj, {has_contribution_rule: true, contribution: 200, cash_balance: 450});
    var ajRule = id();
    rules.push({id: ajRule, account_id: aj.id, version: 1, effective_from: dateIn(-3), effective_to: null, basis: 'fixed',
      allocation_method: 'percentage', total_amount: 200, day_of_month: 18, annual_uplift_pct: 0, linked_income_id: null,
      gross_annual_salary: null, pensionable_basis: null, employee_pct: null, employer_pct: null, employer_match_cap_pct: null,
      contribution_method: null, employer_ni_passon_pct: 0, change_reason: 'created', created_at: iso(90), created_by: UID,
      contribution_rule_allocations: []});
    ruleState.push({account_id: aj.id, start_date: dateIn(-3), next_uplift_date: dateIn(9), last_reviewed_at: dateIn(-3), last_review_source: 'created'});
    [2, 1].forEach(function(b){
      var d = new Date(now.getFullYear(), now.getMonth() - b, 18), landed = new Date(d.getTime() + 42*864e5);
      ruleRuns.push({id: id(), account_id: aj.id, rule_id: ajRule, run_date: d.toISOString().slice(0, 10), month_key: mk(b), total_amount: 200,
        employee_amount: null, employer_amount: 0, sacrifice_amount: 0, relief_amount: 0, allocations: [], status: 'applied',
        bonus_amount: 50, bonus_applied_at: landed <= now ? landed.toISOString().slice(0, 10) : null, applied_at: iso(b*30)});
      account_deposits.push({id: id(), account_id: aj.id, month_key: mk(b), amount: 200, sacrifice_amount: 0, relief_amount: 50});
    });
    [3, 2, 1].forEach(function(b){
      var d = new Date(now.getFullYear(), now.getMonth() - b, 15).toISOString().slice(0, 10);
      ruleRuns.push({id: id(), account_id: wp.id, rule_id: wpRule, run_date: d, month_key: mk(b), total_amount: 300, employee_amount: 300,
        employer_amount: 0, sacrifice_amount: 300, relief_amount: 0, allocations: [], status: 'applied', applied_at: iso(b*30)});
    });
  }

  // checkin: a month ready for the monthly check-in (master list item 15).
  var checkinRuns = [];
  if(has('checkin')){
    // Tesla is priced automatically, in whole shares; the Aviva line holds a part share.
    var tsla = holdings.filter(function(h){ return h.account_id === gia.id && h.ticker === 'TSLA'; })[0];
    Object.assign(tsla, {price_source: 'auto_us', units: 12, last_price: 330, last_priced_at: iso(0.2), avg_open: 300});
    var avv = holdings.filter(function(h){ return h.account_id === gia.id && h.ticker === 'AV.'; })[0];
    Object.assign(avv, {price_source: 'auto_us', units: 3.5, last_price: 870, last_priced_at: iso(0.2)});
    // The Lifetime ISA is one balance with a rule that paid in on the 1st of this month.
    holdings = holdings.filter(function(h){ return h.account_id !== lisa.id; });
    Object.assign(lisa, {has_contribution_rule: true, contribution: 333});
    var lisaRule = id();
    rules.push({id: lisaRule, account_id: lisa.id, version: 1, effective_from: dateIn(-5), effective_to: null, basis: 'fixed',
      allocation_method: 'percentage', total_amount: 333, day_of_month: 1, annual_uplift_pct: 0, linked_income_id: null,
      gross_annual_salary: null, pensionable_basis: null, employee_pct: null, employer_pct: null, employer_match_cap_pct: null,
      contribution_method: null, employer_ni_passon_pct: 0, change_reason: 'created', created_at: iso(150), created_by: UID, contribution_rule_allocations: []});
    ruleState.push({account_id: lisa.id, start_date: dateIn(-5), next_uplift_date: dateIn(7), last_reviewed_at: dateIn(-5), last_review_source: 'created'});
    var first = new Date(now.getFullYear(), now.getMonth(), 1);
    checkinRuns.push({id: id(), account_id: lisa.id, rule_id: lisaRule, run_date: first.getFullYear() + '-' + String(first.getMonth() + 1).padStart(2, '0') + '-01', month_key: mk(0),
      total_amount: 333, employee_amount: 333, employer_amount: 0, sacrifice_amount: 0, relief_amount: 0, allocations: [], status: 'applied', applied_at: first.toISOString()});
    // This month: nothing confirmed yet. The Lifetime ISA carries the engine's figure, flagged to confirm.
    account_months = account_months.filter(function(m){ return m.month_key !== mk(0) && m.month_key !== mk(2); });
    var lisaPrev = account_months.filter(function(m){ return m.account_id === lisa.id && m.month_key === mk(1); })[0];
    account_months.push({id: id(), account_id: lisa.id, month_key: mk(0), value: (lisaPrev ? lisaPrev.value : 5200) + 333, carried_forward: true,
      last_edited_by: 'system:contribution-engine', last_edited_at: first.toISOString()});
    account_deposits = account_deposits.filter(function(d){ return !(d.account_id === lisa.id && d.month_key === mk(0)); });
    account_deposits.push({id: id(), account_id: lisa.id, month_key: mk(0), amount: 333, sacrifice_amount: 0, relief_amount: 83});
    // Money paid in this month elsewhere, so the Summary can split paid in from market movement.
    account_deposits.push({id: id(), account_id: isa.id, month_key: mk(0), amount: 300, sacrifice_amount: 0, relief_amount: 0});
  }

  // Cashflow: twelve logged months of take-home, essentials, lifestyle and wealth building.
  var cashflow_months = [];
  for(var c = 11; c >= 0; c--){
    var th = behind ? 2600 : 3000, es = behind ? 1350 : 1200;
    var li = behind ? 960 + Math.round((rnd() - 0.4)*120) : 560 + (c < 4 ? (4 - c)*45 : Math.round(rnd()*80));
    var we = behind ? 210 + Math.round(rnd()*90) : 860 + Math.round(rnd()*110);
    cashflow_months.push({id: id(), client_id: CID, month_key: mk(c), actual_income: th, actual_expenses: es + li, essentials: es, lifestyle: li,
      wealth_building: we, last_edited_by: 'client', last_edited_at: c === 0 ? (has('stale') ? iso(1) : iso(9)) : iso(c*30 + 6)});
  }

  if(has('checkin')) cashflow_months = cashflow_months.filter(function(r){ return r.month_key !== mk(0); });

  var noteDate = iso(7);
  var note = function(text){ return has('nonote') ? {mode: 'auto'} : {mode: 'manual', message: text, updatedAt: noteDate}; };
  var client = {
    id: CID, user_id: UID, first_name: 'Sam', last_name: 'Taylor', dob: '1992-03-14', employment_status: 'employed',
    relationship_status: 'single', risk_profile: 'balanced', email: 'demo@example.invalid', notes: null, currency: 'GBP',
    onboarding_complete: true, tier: 'momentum', member_since: '2023-06-01', theme: has('light') ? 'light' : 'dark',
    created_at: '2023-06-01T09:00:00Z', last_updated: iso(2), last_viewed_at: iso(1),
    coach_corner: {mode: 'auto'},
    portfolio_coach: note(behind
      ? 'A steady month. The thing worth talking about is the safety net: it is still under one month of spending, so new money goes there first for now. Bring your questions to our next session.'
      : 'Good month for the pension. The thing I want us to talk about is how much now rides on a few US names: they have done well, but it is a lot of eggs in one basket for money you might want for the house. Bring your questions to our next session.'),
    forecast_coach: note(behind
      ? 'At today\'s saving you reach your number a few years after you plan to stop. The quickest lever is the monthly amount: even £100 more makes a visible difference. Let us look at where it could come from.'
      : 'You are on course to be free before you plan to stop work. The order of returns view is the one to keep in mind: a bad few years just after you stop matters most, so we will plan the first years of drawing carefully.'),
    cashflow_coach: note(behind
      ? 'You are spending a little more than you can turn into wealth right now. Let us pick one lifestyle cost to trim and point it straight at the card.'
      : 'This month is solid, but lifestyle has crept up three months in a row. Let us set a lifestyle ceiling at our next session, and plan to clear the card before the 0% ends.'),
    wealth_insights: {mode: 'auto'}, wealth_next_steps: null, dividend_history: [{year: now.getFullYear() - 2, amount: behind ? 120 : 410}, {year: now.getFullYear() - 1, amount: behind ? 150 : 520}],
    investor_stage: null, north_star: null, monthly_wins: null, weekly_focus: null, journey_overrides: null, estate_planning: null,
    notification_prefs: null, dependants: null, state_pension: null, protection: null, investor_profile: null, setup_request: null
  };

  var liab = function(o){ return Object.assign({id: id(), client_id: CID, linked_asset_id: null, name: null, apr: null, min_pay: null, term_months: null,
    end_date: null, rate_type: null, change_date: null, new_apr: null}, o); };
  var home = {id: id(), client_id: CID, type: 'property', value: behind ? 0 : 250000, notes: 'Home'};
  var liabilities = noDebts ? [] : (behind ? [
    liab({type: 'loan', name: 'Car finance', balance: 9800, apr: 9.4, min_pay: 310, rate_type: 'fixed'}),
    liab({type: 'credit', name: 'Credit card', balance: 3200, apr: 22.9, min_pay: 96, rate_type: 'variable'}),
    liab({type: 'other', name: 'Overdraft', balance: 600, apr: 39.9, min_pay: 40, rate_type: 'variable'})
  ] : [
    liab({type: 'mortgage', name: 'Mortgage', balance: 160000, apr: 4.2, min_pay: 860, term_months: 276, rate_type: 'fixed', change_date: dateIn(16), new_apr: 4.9, linked_asset_id: home.id}),
    liab({type: 'loan', name: 'Car finance', balance: 6900, apr: 7.9, min_pay: 260, rate_type: 'fixed'}),
    liab({type: 'credit', name: 'Credit card', balance: 1500, apr: 0, min_pay: 45, rate_type: 'promo', change_date: dateIn(7), new_apr: 24.9})
  ]);

  /* history: what migration 034 and 035 would hold. September-style gap: the month three back has no figures. */
  var snapshots = [], checkins = [], noteDocs = [];
  var dstr = function(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var endOf = function(back){ var e = new Date(now.getFullYear(), now.getMonth() - back + 1, 0); return back === 0 ? dstr(now) : dstr(e); };
  if(has('history') || has('onesnap')){
    var gapBack = 3, fixedAssets = home && !behind ? home.value : 0;
    var liabNow = liabilities.reduce(function(t, l){ return t + l.balance; }, 0);
    var back0 = has('onesnap') ? 0 : 5;
    for(var sb = back0; sb >= 0; sb--){
      if(sb === gapBack && !has('onesnap')){ account_months = account_months.filter(function(m){ return m.month_key !== mk(sb); }); continue; }
      var day = endOf(sb), tot = 0, src = sb === 0 ? 'daily' : 'backfill';
      accounts.forEach(function(a){
        var m = account_months.filter(function(x){ return x.account_id === a.id && x.month_key === mk(sb); })[0];
        var v = sb === 0 ? a.value : (m ? m.value : null); if(v == null) return;
        tot += v; snapshots.push({id: id(), client_id: CID, snapshot_date: day, scope: 'account', account_id: a.id, holding_id: null, liability_id: null, value: v, units: null, avg_cost: null, source: src, month_key: mk(sb)});
      });
      liabilities.forEach(function(l){ snapshots.push({id: id(), client_id: CID, snapshot_date: day, scope: 'liability', account_id: null, holding_id: null, liability_id: l.id,
        value: l.balance + (l.type === 'credit' ? sb*180 : l.type === 'loan' ? sb*260 : 0), units: null, avg_cost: null, source: src, month_key: mk(sb)}); });
      var liabThen = liabilities.reduce(function(t, l){ return t + l.balance + (l.type === 'credit' ? sb*180 : l.type === 'loan' ? sb*260 : 0); }, 0);
      snapshots.push({id: id(), client_id: CID, snapshot_date: day, scope: 'total', account_id: null, holding_id: null, liability_id: null, value: tot + fixedAssets - liabThen, units: null, avg_cost: null, source: src, month_key: mk(sb)});
    }
    // Two holdings with units, so Wealth over time can show shares bought and sold.
    var msft = holdings.filter(function(h){ return h.ticker === 'NVDA'; })[0], tsl = holdings.filter(function(h){ return h.ticker === 'TSLA'; })[0];
    [[msft, [4, 6], 300], [tsl, [9, 7], 260]].forEach(function(x){
      if(!x[0]) return;
      [[5, x[1][0]], [0, x[1][1]]].forEach(function(p){ if(has('onesnap') && p[0] > 0) return;
        snapshots.push({id: id(), client_id: CID, snapshot_date: endOf(p[0]), scope: 'holding', account_id: x[0].account_id, holding_id: x[0].id, liability_id: null,
          value: Math.round(p[1]*x[2]*(p[0] === 0 ? 1.1 : 1)), units: p[1], avg_cost: x[2], source: p[0] === 0 ? 'daily' : 'backfill', month_key: mk(p[0])}); });
    });
    if(has('history')){
      [[4, 'adviser'], [2, 'adviser'], [1, 'self']].forEach(function(c){
        checkins.push({id: id(), client_id: CID, month_key: mk(c[0]), mode: c[1], run_by: UID, started_at: null, finished_at: new Date(now.getFullYear(), now.getMonth() - c[0] + 1, 0, 18, 0).toISOString(),
          summary: {netWorth: 160000 + (5 - c[0])*1900, paidIn: 1100, takeHome: 3000, wealthConversion: 24 + (5 - c[0]), totalSavingsRate: 31 + (5 - c[0])}, reflection: c[1] === 'self' ? {pleased: 'Paid into the ISA every week.', tougher: 'The car insurance renewal.', help: 'How to think about the credit card.'} : null, document_id: null, created_at: now.toISOString()});
      });
      noteDocs.push({id: id(), client_id: CID, name: 'Meeting notes', type: 'note', storage_path: null, uploaded_at: new Date(now.getFullYear(), now.getMonth() - 2 + 1, 0, 18, 30).toISOString()});
    }
  }
  if(has('notakehome')){ cashflow_months = []; }

  var feedback = has('added') ? ['planning', 'cashflow'].map(function(p, i){
    return {id: id(), client_id: CID, area: 'session', page_context: p, message: 'Would like to talk about this at the next session.', status: 'new', submitted_by: 'client', created_at: iso(1 + i)};
  }) : [];

  window.WOS_DEMO = {
    user: {id: UID, email: 'demo@example.invalid'},
    tables: {
      profiles: [{user_id: UID, role: has('coach') ? 'adviser' : 'client', first_name: 'Sam'}],
      clients: [client],
      accounts: accounts, holdings: holdings, account_months: account_months, account_deposits: account_deposits, holding_months: [],
      goals: manyGoals.length ? manyGoals : [{id: id(), client_id: CID, name: 'House deposit', type: 'savings', target_value: 30000, target_date: dateIn(30), status: 'active',
        progress_type: 'accounts', completed: false, status_history: []}],
      goal_accounts: goalAccounts, goal_months: [],
      income: has('notakehome') ? [] : [{id: id(), client_id: CID, owner: 'client', type: 'salary', amount: behind ? 2600 : 3000, frequency: 'monthly'}],
      expenses: [
        {id: id(), client_id: CID, category: 'fixed', label: 'Rent or mortgage', amount: behind ? 750 : 860, owner: 'client', spend_category: 'essential'},
        {id: id(), client_id: CID, category: 'fixed', label: 'Bills', amount: behind ? 600 : 340, owner: 'client', spend_category: 'essential'},
        {id: id(), client_id: CID, category: 'variable', label: 'Lifestyle', amount: behind ? 950 : 600, owner: 'client', spend_category: 'lifestyle'}],
      cashflow_settings: [{client_id: CID, monthly_savings: 0, monthly_investing: 0, emergency_fund_target: null, emergency_fund_current: null,
        emergency_fund_account_id: cash.id, wealth_conversion_target: behind ? 20 : 25, retirement_age: 60, yearly_spending: behind ? 30000 : 21600,
        safety_net_months: 6, fi_multiple: null, fi_override: null, one_offs: null, savings_goals: null,
        plan_saved_at: has('stale') ? iso(2) : null}],
      cashflow_months: cashflow_months,
      dividend_holdings: behind ? [] : [
        {id: DIV1, client_id: CID, name: 'Aviva plc', yield: 7.1, growth: 4, amount: 2400, frequency: 'semiannual', pay_months: [5, 9]},
        {id: DIV2, client_id: CID, name: 'HSBC Holdings', yield: 6.2, growth: 3, amount: 1520, frequency: 'semiannual', pay_months: [4, 12]},
        {id: DIV3, client_id: CID, name: 'Vanguard FTSE All-World', yield: 1.6, growth: 5, amount: 9800, frequency: 'quarterly', pay_months: [3, 6, 9, 12]}],
      dividend_payments: behind ? [] : [
        {id: id(), client_id: CID, dividend_holding_id: DIV3, paid_on: now.getFullYear() + '-03-26', amount: 38, source: 'manual'},
        {id: id(), client_id: CID, dividend_holding_id: DIV2, paid_on: now.getFullYear() + '-04-24', amount: 47, source: 'manual'},
        {id: id(), client_id: CID, dividend_holding_id: DIV1, paid_on: now.getFullYear() + '-05-20', amount: 84, source: 'manual'},
        {id: id(), client_id: CID, dividend_holding_id: DIV3, paid_on: now.getFullYear() + '-06-25', amount: 39, source: 'manual'},
        {id: id(), client_id: CID, dividend_holding_id: DIV1, paid_on: now.getFullYear() + '-09-24', amount: 86, source: 'manual'},
        {id: id(), client_id: CID, dividend_holding_id: DIV3, paid_on: now.getFullYear() + '-09-25', amount: 40, source: 'manual'}],
      sessions: has('nosession') ? [] : [
        {id: id(), client_id: CID, cal_uid: 'demo-1', title: 'Plan review', start_at: new Date(now.getTime() + 11*864e5).toISOString().slice(0, 10) + 'T18:30:00Z',
          end_at: new Date(now.getTime() + 11*864e5).toISOString().slice(0, 10) + 'T19:30:00Z', status: 'booked'}],
      wealth_assets: behind ? [] : [home],
      wealth_liabilities: liabilities,
      insurance: [], documents: noteDocs, feedback: feedback, wealth_snapshots: snapshots, checkins: checkins, households: [],
      boundary_acknowledgements: [{user_id: UID, acknowledged_at: '2023-06-01T09:00:00Z'}],
      contribution_rules: rules, contribution_rule_allocations: ruleAllocs, contribution_rule_state: ruleState, contribution_runs: ruleRuns.concat(checkinRuns), contribution_flags: [],
      forecast_state: [], portfolio_scenarios: [], members_content: [], price_cache: [], education_progress: []
    }
  };
})();
