/* Mock-up only: theme and mode switches. Not part of the product. */
(function(){
  var q = new URLSearchParams(location.search);
  var app = document.getElementById('clientApp');
  function theme(t){ app.setAttribute('data-theme', t); document.documentElement.setAttribute('data-theme', t); document.querySelectorAll('[data-theme-set]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.themeSet === t)); }); }
  function mode(m){ document.querySelectorAll('.only-self').forEach(function(e){ e.hidden = m !== 'self'; }); document.querySelectorAll('.only-adv').forEach(function(e){ e.hidden = m !== 'adviser'; }); document.querySelectorAll('[data-mode-set]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.modeSet === m)); }); }
  theme(q.get('theme') === 'dark' ? 'dark' : 'light'); mode(q.get('mode') === 'self' ? 'self' : 'adviser');
  document.addEventListener('click', function(e){
    var t = e.target.closest('[data-theme-set]'); if(t) theme(t.dataset.themeSet);
    var m = e.target.closest('[data-mode-set]'); if(m) mode(m.dataset.modeSet);
  });
  /* Phone only (mock of the build): fold the detail bands, and fold the optional page notes behind a button */
  if(window.matchMedia('(max-width:860px)').matches){
    document.querySelectorAll('.more7 > details, .more7 .pair details').forEach(function(d){ if(!d.hasAttribute('data-keep')) d.removeAttribute('open'); });
    document.querySelectorAll('.cn7 .nb').forEach(function(nb){
      var pg = nb.querySelector('.pg7'); if(!pg) return;
      var b = document.createElement('button'); b.type='button'; b.className='mf-b'; b.setAttribute('aria-expanded','false'); b.textContent='Add notes for their pages (optional)';
      pg.parentNode.insertBefore(b, nb.querySelector('.note') || pg);
      b.addEventListener('click', function(){ var o = nb.classList.toggle('mf-open'); b.setAttribute('aria-expanded', String(o)); b.textContent = o ? 'Hide the page notes' : 'Add notes for their pages (optional)'; });
    });
  }
})();
