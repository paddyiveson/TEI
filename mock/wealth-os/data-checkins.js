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
})();
