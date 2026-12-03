/* Checks for the Hub Research pages (hub/research/*). Run: node scripts/check-research.js [outdir]
   Serves the repo statically, stubs the sign-in gate and Supabase, then for each page runs
   390x844 and 1440x900, light and dark, reduced motion, and asserts: no horizontal overflow,
   no console or page errors, content rendered. Also validates the data fields. */
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || '';
const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); };
/* data */
const A = JSON.parse(fs.readFileSync(ROOT + '/hub/members-articles.json')), N = JSON.parse(fs.readFileSync(ROOT + '/hub/suite/notes/manifest.json'));
A.forEach(a => { ['group', 'hook', 'lsum', 'sum', 'readIf', 'ac'].forEach(k => { if (!a[k]) bad('article ' + a.slug + ' missing ' + k); }); if (a.follows && !A.some(b => b.slug === a.follows)) bad(a.slug + ' follows unknown ' + a.follows); [a.hook, a.lsum, a.sum, a.readIf].forEach(t => { if (/—|“|”/.test(t || '')) bad(a.slug + ' has em dash or curly quote'); }); });
N.forEach(n => { if (!n.overlay) bad(n.slug + ' has no overlay'); if (n.overlay && (!!n.overlay.bull !== !!n.overlay.bear)) bad(n.slug + ' one-sided'); }); const ov = N.filter(n => n.overlay); ov.forEach(n => { (n.overlay.lite ? ['links', 'view', 'viewTitle'] : ['links', 'view', 'rev']).forEach(k => { if (!n.overlay[k]) bad(n.slug + ' overlay missing ' + k); }); });
const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
const PAGES = ['/hub/research/index.html', '/hub/research/deep-dives.html', '/hub/research/notes.html', '/hub/research/group.html?c=Growth%20Portfolio', '/hub/research/group.html?c=Watchlist', '/hub/research/note.html?n=onds', '/hub/research/note.html?n=nbis','/hub/research/note.html?n=grab','/hub/research/note.html?n=xsop','/hub/research/note.html?n=tsla','/hub/research/note.html?n=grab','/hub/research/note.html?n=xsop','/hub/research/note.html?n=tsla'];
const ROWS = { note_prices: [{ ticker: 'ONDS', price: 9.84, change: 0.21, change_pct: 2.2, fetched_at: new Date().toISOString() }], holdings: [{ ticker: 'ONDS' }], article_reads: [] };
const STUB = 'var __ROWS=' + JSON.stringify(ROWS) + ';window.TeiAuth={waitForReady:function(){return Promise.resolve({schema:function(){return{from:function(t){var q=Promise.resolve({data:__ROWS[t]||[],error:null});q.select=function(){return q};q.insert=q.upsert=function(){return Promise.resolve({error:null})};return q}}}})}};';
srv.listen(0, async () => {
  const port = srv.address().port, b = await chromium.launch();
  for (const [vp, mob] of [[{ width: 390, height: 844 }, 1], [{ width: 1440, height: 900 }, 0]]) for (const th of ['dark', 'light']) {
    const c = await b.newContext({ viewport: vp, reducedMotion: 'reduce', ...(mob ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    for (const pg of PAGES) {
      const p = await c.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errs.push(m.text()); });
      await p.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'localhost') return r.abort(); if (/supabase-(config|client)\.js|hub-gate\.js/.test(u.pathname)) return r.fulfill({ contentType: 'text/javascript', body: /client/.test(u.pathname) ? STUB : '' }); r.continue(); });
      await p.addInitScript(t => { try { localStorage.setItem('tei-theme', t); } catch (e) {} }, th);
      await p.goto('http://localhost:' + port + pg); await p.waitForTimeout(1200);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), h1 = await p.evaluate(() => (document.querySelector('h1') || {}).textContent || ''), n = await p.evaluate(() => document.querySelectorAll('a[href]').length);
      const tag = (mob ? 'phone ' : 'desktop ') + th + ' ' + pg;
      if (ov > 0) bad(tag + ' horizontal overflow ' + ov); if (errs.length) bad(tag + ' errors: ' + errs.join(' | ')); if (/note\.html\?n=onds/.test(pg) && !(await p.evaluate(() => /\$9\.84/.test(document.body.textContent)))) bad(tag + ' price not shown'); if (/notes\.html|group\.html\?c=Growth/.test(pg) && false) {} if (!h1.trim()) bad(tag + ' no h1'); if (n < 5) bad(tag + ' too few links');
      if (OUT && th === 'dark' || OUT && th === 'light') await p.screenshot({ path: `${OUT}/${(mob ? 'p' : 'd')}-${th}-${pg.replace(/[^a-z0-9]+/gi, '_')}.png`, fullPage: true });
      await p.close();
    }
    await c.close();
  }
  await b.close(); srv.close(); console.log(fail ? fail + ' failures' : 'all checks passed'); process.exit(fail ? 1 : 0);
});
