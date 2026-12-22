/* TEI articles -- shared by the Articles list (/articles.html) and every
   article page. /articles.json is the single source for titles, categories,
   dates, read times, teasers, the featured article, related articles and
   series, so none of that is typed into the pages themselves.
     - article pages: fills the header line and builds "Keep reading" (cards with their picture)
     - a [data-ar-milestones] figure: the milestone toggle
   The list page has its own inline script and uses TeiArticles.load(). */
(function () {
  'use strict';

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var loading = null;

  function load() {
    if (!loading) {
      loading = fetch('/articles.json').then(function (response) {
        if (!response.ok) throw new Error('articles.json: ' + response.status);
        return response.json();
      });
    }
    return loading;
  }

  // "2026-09-20" to "20 Sep 2026"
  function formatDate(iso) {
    var parts = String(iso || '').split('-');
    if (parts.length !== 3) return '';
    return Number(parts[2]) + ' ' + MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
  }

  function readTime(minutes) { return minutes + ' min read'; }

  function escapeHtml(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* Opened from the Client Hub (?from=hub): related links keep it. The Hub
     header and the back link to the Library come from /assets/content.js. */
  var fromHub = /(?:^|[?&])from=hub(?:&|$)/.test(window.location.search);
  function urlFor(article) { return '/articles/' + article.slug + '.html' + (fromHub ? '?from=hub' : ''); }

  window.TeiArticles = { load: load, formatDate: formatDate, readTime: readTime, escapeHtml: escapeHtml, urlFor: urlFor };

  /* ---------------- article page ---------------- */
  // The small picture on each Keep reading card: the same set as the Articles page (/assets/tei-art.js).
  // The "bars" picture carries wrapper labels, so cards use the plain "steps" bars instead.
  function artName(name) { return name === 'bars' || !name ? 'steps' : name; }
  function drawArt(scope) {
    Array.prototype.forEach.call(scope.querySelectorAll('[data-art]'), function (el) {
      var draw = window.TeiArt && window.TeiArt.ART[el.getAttribute('data-art')];
      if (draw) el.innerHTML = draw(false);
    });
  }

  function fillArticle(root, articles) {
    var slug = root.getAttribute('data-slug');
    var bySlug = {};
    articles.forEach(function (a) { bySlug[a.slug] = a; });
    var article = bySlug[slug];
    if (!article) return;

    var meta = root.querySelector('.ar-meta');
    if (meta) {
      var html = '<span class="ar-cat">' + escapeHtml(article.category) + '</span>' +
        '<span>' + escapeHtml(formatDate(article.date)) + ' &middot; ' + escapeHtml(readTime(article.readTime)) + '</span>';
      if (article.series) {
        html += '<span aria-hidden="true">&middot;</span><a class="ar-series" href="/articles.html?series=' +
          encodeURIComponent(article.series.slug) + '">' + escapeHtml(article.series.name) + ' series</a>';
      }
      meta.innerHTML = html;
    }

    var related = root.querySelector('.ar-related');
    if (related) {
      var cards = (article.related || []).map(function (s) { return bySlug[s]; }).filter(Boolean).slice(0, 3);
      // The cards written into the page stay unless there are fresh ones to
      // show; with neither, the section is hidden.
      if (cards.length) {
        related.innerHTML = cards.map(function (r) {
          return '<a href="' + urlFor(r) + '"><span class="ar-art" data-art="' + artName(r.art) + '" aria-hidden="true"></span><span class="ar-related-cat">' + escapeHtml(r.category) + '</span>' +
            '<h3>' + escapeHtml(r.title) + '</h3>' +
            '<span class="ar-related-time">' + escapeHtml(readTime(r.readTime)) + '</span></a>';
        }).join('');
      }
      drawArt(related);
      var section = root.querySelector('.ar-more-head');
      if (!related.children.length && section) { section.hidden = true; related.hidden = true; }
    }
  }

  /* ---------------- milestone figure ---------------- */
  // What a regular monthly amount at a steady yearly rate takes to reach each
  // target: money put in, growth added, time taken and growth's share.
  function pounds(n) {
    return '£' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function milestone(target, monthly, yearlyRate) {
    var rate = yearlyRate / 100 / 12, pot = 0, months = 0;
    while (pot < target && months < 1200) { pot = pot * (1 + rate) + monthly; months++; }
    var paid = monthly * months;
    return { paid: paid, growth: pot - paid, pot: pot, months: months };
  }

  function setUpMilestones(figure) {
    var monthly = Number(figure.getAttribute('data-monthly'));
    var rate = Number(figure.getAttribute('data-rate'));
    var buttons = figure.querySelectorAll('.ar-seg button');
    var bar = figure.querySelector('.ar-bar');
    function out(name) { return figure.querySelector('[data-ar-out="' + name + '"]'); }

    function show(target) {
      var m = milestone(target, monthly, rate);
      Array.prototype.forEach.call(buttons, function (b) {
        b.setAttribute('aria-pressed', Number(b.getAttribute('data-target')) === target ? 'true' : 'false');
      });
      figure.querySelector('.ar-bar-you').style.width = (m.paid / m.pot * 100).toFixed(1) + '%';
      figure.querySelector('.ar-bar-growth').style.width = (m.growth / m.pot * 100).toFixed(1) + '%';
      bar.setAttribute('aria-label', 'You put in ' + pounds(m.paid) + ', growth added ' + pounds(m.growth));
      out('paid').textContent = pounds(m.paid);
      out('growth').textContent = pounds(m.growth);
      out('time').textContent = Math.floor(m.months / 12) + 'y ' + (m.months % 12) + 'm';
      out('share').textContent = Math.round(m.growth / m.pot * 100) + '%';
    }

    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () { show(Number(b.getAttribute('data-target'))); });
    });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ar-milestones]'), setUpMilestones);
    var root = document.querySelector('.tei-article[data-slug]');
    if (root) drawArt(root);
    if (root) load().then(function (articles) { fillArticle(root, articles); }).catch(function () {});
  }


  /* Screen fit. Each section is read a screen at a time: when the heading, text and figure do not fit in one screen,
     the figure gets a screen of its own (class ar-two); the hero and intro always fill the first screen. */
  /* Disclaimers and working notes become a footnote directly under the figure they qualify, outside the stat card. */
  function footnotes() {
    document.querySelectorAll('.article-body > .ar-split').forEach(function (sec) {
      var notes = sec.querySelector('.ar-notes'); if (!notes) return;
      var caps = notes.querySelectorAll('.visual-caption'); if (!caps.length) return;
      var foot = document.createElement('div'); foot.className = 'ar-foot';
      caps.forEach(function (c) { var p = document.createElement('p'); p.innerHTML = (c.querySelector('.tc-cap-full') || c).innerHTML; foot.appendChild(p); c.parentNode.removeChild(c); });
      var host = sec.querySelector(':scope > .ar-v') || sec.querySelector(':scope > .ar-t') || sec;
      host.appendChild(foot);
      if (!notes.children.length) notes.parentNode.removeChild(notes);
    });
  }
  function screenFit() {
    var vh = window.innerHeight;
    var hero = document.querySelector('.tei-article .ar-hero');
    var intro = document.querySelector('.tei-article .ar-intro');
    if (hero && intro) {
      intro.style.minHeight = '';
      /* A long title or lede that would push the date line below the first screen gets a wider measure. */
      var art = document.querySelector('.tei-article'), meta = intro.querySelector('.ar-meta');
      if (art && meta && window.innerWidth > 860) {
        art.classList.remove('ar-wide-hero');
        var h1 = hero.querySelector('h1'), lh = h1 ? parseFloat(getComputedStyle(h1).lineHeight) : 0;
        if (meta.getBoundingClientRect().bottom + window.pageYOffset > vh || (h1 && lh && h1.getBoundingClientRect().height > lh * 2.5)) art.classList.add('ar-wide-hero');
      } else if (art) art.classList.remove('ar-wide-hero');
      var r = intro.getBoundingClientRect(), room = vh - (r.bottom + window.pageYOffset + (parseFloat(getComputedStyle(intro).marginBottom) || 0));
      if (room > 0) intro.style.minHeight = (r.height + room) + 'px';
    }
    var secs = document.querySelectorAll('.tei-article .article-body > .ar-split');
    Array.prototype.forEach.call(secs, function (sec, idx) {
      sec.style.minHeight = ''; sec.style.paddingTop = ''; sec.style.paddingBottom = '';
      sec.classList.remove('ar-two', 'ar-cols3', 'ar-short');
      var h = sec.querySelector('.ar-h'), t = sec.querySelector('.ar-t'), v = sec.querySelector('.ar-v');
      if (!h || !t) return;
      t.style.minHeight = '';
      /* About 60 words or fewer with no stat: centred under the heading. Longer text stays left-aligned in columns. */
      if (!sec.querySelector('.ar-notes') && (t.textContent.trim().split(/\s+/).length <= 60)) sec.classList.add('ar-short');
      var wide = window.innerWidth > 860;
      /* Long text: a third column, so the heading and the text still fit one screen. */
      if (wide && window.innerWidth > 1100 && (t.getBoundingClientRect().bottom - sec.getBoundingClientRect().top) > vh * 0.94) sec.classList.add('ar-cols3');
      if (!v) return;
      var cs = getComputedStyle(sec);
      var need = (v.getBoundingClientRect().bottom - h.getBoundingClientRect().top) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      if (need > vh * 1.02 && v.getBoundingClientRect().height > vh * 0.45) {
        sec.classList.add('ar-two');
      }
    });
    /* Each section starts on its own screen: pad it to a whole number of screens; the figure sits just under its text and scrolls into view. */
    if (window.innerWidth > 860) {
      Array.prototype.forEach.call(secs, function (sec, idx) {
        if (idx === secs.length - 1) return;
        var cs = getComputedStyle(sec), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
        var h = sec.getBoundingClientRect().height, content = h - pt - pb;
        /* Whole screens, keeping at least 56px above and 24px below the content; if the content only just spills over, the padding gives way. */
        var k = Math.max(1, Math.ceil((content + 80) / vh));
        /* If padding would leave more than 40% of a screen empty, the section keeps its natural height instead. */
        if (k * vh - content > vh * 0.4) return;
        sec.style.minHeight = (k * vh) + 'px';
        if (h > k * vh) {
          var avail = k * vh - content;
          /* The first section keeps its full top padding so its heading clears the fade at the foot of the hero. */
          sec.style.paddingTop = (idx === 0 ? Math.max(pt, avail * 0.7) : avail * 0.7) + 'px';
          sec.style.paddingBottom = (avail * 0.3) + 'px';
        }
      });
    }
  }
  /* Each section comes into focus as it rises into the screen and softens again as it leaves: its heading, text, card and figure
     fade and blur together. The section's own band stays put. Reduced motion skips it. */
  function sectionFade() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var secs = document.querySelectorAll('.tei-article .article-body > .ar-split, .tei-article .article-body > .ar-end');
    if (!secs.length) return;
    var ticking = false;
    function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    function apply() {
      ticking = false;
      var vh = window.innerHeight, off = document.documentElement.classList.contains('ar-nofx');
      Array.prototype.forEach.call(secs, function (sec) {
        var r = sec.getBoundingClientRect(), o = 1, rise = 0;
        if (!off) {
          var tin = clamp((vh * 0.92 - r.top) / (vh * 0.34)), tout = clamp((r.bottom - vh * 0.1) / (vh * 0.34));
          o = Math.min(tin, tout); rise = (1 - tin) * 28;
        }
        Array.prototype.forEach.call(sec.children, function (c) {
          if (o > 0.995) { c.style.opacity = ''; c.style.filter = ''; c.style.transform = ''; c.style.willChange = ''; return; }
          c.style.opacity = o.toFixed(3);
          c.style.filter = 'blur(' + ((1 - o) * 8).toFixed(1) + 'px)';
          c.style.transform = rise > 0.5 ? 'translateY(' + rise.toFixed(1) + 'px)' : '';
          c.style.willChange = 'opacity, filter, transform';
        });
      });
    }
    function queue() { if (!ticking) { ticking = true; window.requestAnimationFrame(apply); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('ar-fade', apply);
    apply();
  }
  var fitTimer;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(screenFit, 150); });
  window.addEventListener('load', function () { footnotes(); screenFit(); setTimeout(screenFit, 600); sectionFade(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
