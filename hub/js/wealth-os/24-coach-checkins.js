window.TEI = window.TEI || {};

/* ================================================================
   COACH VIEW OF CHECK-INS (Dec 2026)
   In the coach's view of a client: "Before your next session" shows the
   latest self check-in that is newer than the last check-in with the
   coach, with the client's answers and figures; "Earlier check-ins" lists
   every check-in, marks each as with the coach or self, and shows a skipped
   month as a gap, never a zero. Read only: a self check-in publishes
   nothing to the Library or the client's pages. Styles: wos-overtime.css.
   ================================================================ */
(function(){
  'use strict';
  const {esc} = TEI.v2;
  const MON = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const gbp = n=> (n < 0 ? '-' : '') + '£' + Math.abs(Math.round(n)).toLocaleString('en-GB');
  const dayFull = s=>{ const p = String(s).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'}); };
  const monthName = k=> MON[Number(k.split('-')[1]) - 1];
  const Q = [['pleased', 'What are you pleased with this month?'], ['tougher', 'What felt tougher than you expected?'], ['help', 'Is there anything you would like help thinking through?']];
  const pct = v=> v == null ? 'Not enough information' : Math.round(v) + '%';

  function nextCard(c, list){
    const lastCoach = list.filter(k=> k.mode === 'adviser').slice(-1)[0];
    const self = list.filter(k=> k.mode === 'self' && (!lastCoach || k.finishedAt > lastCoach.finishedAt)).slice(-1)[0];
    if(!self) return '<section class="ck-card" aria-labelledby="ckNx"><h2 id="ckNx">Before your next session</h2><p class="ot-note">No self check-in since your last session together.</p></section>';
    const s = self.summary || {}, r = self.reflection || {};
    const answered = Q.filter(q=> (r[q[0]] || '').trim());
    return '<section class="ck-card" aria-labelledby="ckNx"><h2 id="ckNx">Before your next session</h2>' +
      '<div class="ck-head"><p class="ck-t">Self check-in, ' + esc(dayFull(self.finishedAt)) + '</p><span class="ck-chip">Client ran this alone</span></div>' +
      '<div class="ck-fig"><div><p class="ot-sub">Net worth</p><p class="ot-fig num">' + (s.netWorth != null ? gbp(s.netWorth) : 'Not recorded') + '</p></div>' +
      '<div><p class="ot-sub">Wealth Conversion</p><p class="ot-fig num">' + pct(s.wealthConversion) + '</p></div>' +
      '<div><p class="ot-sub">Total savings rate</p><p class="ot-fig num">' + pct(s.totalSavingsRate) + '</p></div></div>' +
      (answered.length ? '<div class="ck-qa">' + answered.map(q=> '<div class="qa"><h3>' + esc(q[1]) + '</h3><p>' + esc(r[q[0]].trim()) + '</p></div>').join('') + '</div>' : '<p class="ot-note">They did not write a reflection this time.</p>') +
      '</section>';
  }
  function history(list){
    if(!list.length) return '<section class="ck-card"><h2>Earlier check-ins</h2><p class="ot-note">No check-ins yet.</p></section>';
    const byMonth = {}; list.forEach(k=>{ byMonth[k.monthKey] = k; });
    const keys = Object.keys(byMonth).sort(), rows = [];
    let y = Number(keys[0].split('-')[0]), m = Number(keys[0].split('-')[1]);
    const last = keys[keys.length - 1];
    for(let i = 0; i < 120; i++){
      const k = y + '-' + String(m).padStart(2, '0'); if(k > last) break;
      rows.push(k); m++; if(m > 12){ m = 1; y++; }
    }
    return '<section class="ck-card" aria-labelledby="ckHist"><h2 id="ckHist">Earlier check-ins</h2><ul class="ck-list">' + rows.reverse().map(k=>{
      const x = byMonth[k];
      if(!x) return '<li class="gap"><span class="d1">' + esc(monthName(k)) + '</span><span class="who none">No check-in</span><span class="r">Shown as a gap, not as zero.</span></li>';
      const s = x.summary || {};
      return '<li><span class="d1">' + esc(dayFull(x.finishedAt)) + '</span><span class="who' + (x.mode === 'self' ? ' self' : '') + '">' + (x.mode === 'self' ? 'Self check-in' : 'With you') + '</span>' +
        '<span class="r">Wealth Conversion ' + esc(pct(s.wealthConversion)) + '</span><span class="r">Total savings rate ' + esc(pct(s.totalSavingsRate)) + '</span></li>';
    }).join('') + '</ul></section>';
  }
  TEI.render = TEI.render || {};
  TEI.render.checkins = function(c){
    const root = document.getElementById('ckRoot'); if(!root) return;
    const list = (c.checkins || []).slice().sort((a, b)=> a.finishedAt < b.finishedAt ? -1 : 1);
    const fn = (c.personal && c.personal.firstName) || 'Client';
    root.innerHTML = '<p class="ot-crumb">' + esc(fn) + ' › Check-ins</p><h1>Check-ins</h1>' + nextCard(c, list) + history(list) +
      '<p class="ot-legal">This is education, not personal financial advice.</p>';
  };
})();
