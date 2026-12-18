/* Renders the three data and check-ins mock-ups at 1440x900 and 390x844, light and dark. */
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), OUT = path.join(__dirname, 'data-checkins-shots');
const T = {'.html':'text/html','.css':'text/css','.js':'text/javascript'};
fs.mkdirSync(OUT, {recursive:true});
const srv = http.createServer((q, r)=>{ const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d)=>{ if(e){ r.writeHead(404); r.end(); return; } r.writeHead(200, {'Content-Type': T[path.extname(f)]||'text/plain'}); r.end(d); }); });
srv.listen(0, async ()=>{
  const port = srv.address().port, b = await chromium.launch();
  const pages = (process.argv[2] ? [[process.argv[2], process.argv[3]||'']] : [['summary-richer','adviser'],['summary-richer','self'],['look-back',''],['reflection-step','']]);
  const res = [];
  for(const [name, mode] of pages) for(const th of (process.env.THEMES ? process.env.THEMES.split(',') : ['light','dark'])) for(const [w,h,tag] of (process.env.WIDTHS ? process.env.WIDTHS.split(',').map(x=>{const [a,c]=x.split('x');return [+a,+c,a];}) : process.env.W390 ? [[1440,900,'1440'],[390,844,'390']] : [[1440,900,'1440']])){
    const ctx = await b.newContext({viewport:{width:w,height:h}, deviceScaleFactor: 1.5, reducedMotion:'reduce'});
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r=> r.abort());
    const p = await ctx.newPage(); const errs = [];
    p.on('console', m=>{ if(m.type()==='error' && !/fonts|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    p.on('pageerror', e=> errs.push(String(e)));
    await p.goto(`http://localhost:${port}/mock/wealth-os/${name}.html?theme=${th}${mode?'&mode='+mode:''}${process.env.QS||''}`);
    await p.addStyleTag({content:'.ci-foot,.mtabs{position:static!important}'}); await p.waitForTimeout(+(process.env.WAIT||200));
    if(process.env.OPEN){ await p.evaluate(()=>{ document.querySelectorAll('details').forEach(d=>d.open=true); document.querySelectorAll('.mf-b').forEach(x=>{ if(x.getAttribute('aria-expanded')!=='true') x.click(); }); }); await p.waitForTimeout(200); }
    const over = await p.evaluate(()=> document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const small = await p.evaluate(()=> Array.from(document.querySelectorAll('a,button,textarea')).filter(e=>{ const r = e.getBoundingClientRect(); return r.width && (r.height < 43.5 && !e.closest('.mk-links')); }).map(e=> (e.textContent||e.id).trim().slice(0,20)));
    const file = `${name}${mode?'-'+mode:''}${process.env.TAG?'-'+process.env.TAG:''}-${tag}-${th}.png`;
    await p.screenshot({path: path.join(OUT, file), fullPage:true});
    res.push([file, 'overflow '+over, errs.length?errs.join('|'):'no errors', small.length?'small: '+small.join(','):'targets ok']);
    await ctx.close();
  }
  res.forEach(x=> console.log(x.join('  ')));
  await b.close(); srv.close();
});
