#!/usr/bin/env node
/* Rebuilds the membership page's Wealth OS screenshots from the live
   Wealth OS pages, with the test-only demo client (scripts/wos-demo,
   sample figures, never a real client record). Run from the repo root
   after Wealth OS changes:

     node scripts/capture-membership.js [wos|lab|rings|teaser|all]

   Needs playwright (`require('playwright')`) and python3 with Pillow.

   Writes to assets/img/membership/, all dark, reduced motion, so every count
   and chart is at its end state. The page layers the pieces itself:
     wos-<screen>-desk-nav.png    the top bar, 1280x64 at 2x
     wos-<screen>-desk.jpg        the page below it, 1280 wide at 2x, full height
     wos-<screen>-phone.jpg       390 wide at 2x, full height, without the tab bar
     wos-<screen>-phone-bar.png   the phone tab bar, with the home indicator
   screens: home, wealth, goals, forecast, cashflow
   Then prints the width and height attributes membership.html should carry. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'assets', 'img', 'membership');
const TMP = process.env.CAPTURE_TMP || fs.mkdtempSync(path.join(require('os').tmpdir(), 'mm-'));
const DEMO = fs.readFileSync(path.join(__dirname, 'wos-demo', 'demo-client.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(__dirname, 'wos-demo', 'fake-supabase.js'), 'utf8');
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg'};
const SCREENS = [['home', 'home'], ['wealth', 'progress'], ['goals', 'goals'], ['forecast', 'planning'], ['cashflow', 'cashflow']];
// The feedback button and toasts are not part of the screens. The top bar and
// the phone tab bar are shot on their own, and the page layers them back.
const HIDE = '.feedback-fab,#toast,#woTop,#mTabs{display:none!important}';
const sizes = {};

function serve(){
  return new Promise(res=>{
    const srv = http.createServer((req, out)=>{
      let p = decodeURIComponent(req.url.split('?')[0]);
      if(p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, p);
      if(!f.startsWith(ROOT)){ out.writeHead(403); out.end(); return; }
      fs.readFile(f, (e, d)=>{ if(e){ out.writeHead(404); out.end(); return; } out.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); out.end(d); });
    }).listen(0, ()=> res(srv));
  });
}

async function open(browser, base, w, h){
  const ctx = await browser.newContext({viewport:{width:w, height:h}, deviceScaleFactor:2, reducedMotion:'reduce', colorScheme:'dark'});
  await ctx.route(/\/hub\/js\/supabase-config\.js/, r=> r.fulfill({contentType:'text/javascript', body:DEMO}));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r=> r.abort());
  const page = await ctx.newPage();
  await page.goto(base + '/hub/wealth-os.html?demo=goals', {waitUntil:'networkidle'});
  await page.evaluate(()=> document.fonts && document.fonts.ready);
  return {ctx, page};
}

// PNG in TMP -> file in OUT (JPEG for bodies, PNG for strips), via Pillow.
function save(tmpPng, outName, opts){
  const out = path.join(OUT, outName);
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image, ImageDraw
src, out, mode, bar = sys.argv[1:5]
im = Image.open(src).convert('RGB')
if bar == '1':
    # the tab bar, extended with the home indicator under it, as on a phone
    w, h = im.size
    bg = im.getpixel((w // 2, h - 2))
    full = Image.new('RGB', (w, h + 36), bg)
    full.paste(im, (0, 0))
    d = ImageDraw.Draw(full)
    iw = int(w * .344)
    d.rounded_rectangle([(w - iw) // 2, h + 14, (w + iw) // 2, h + 22], radius=4, fill=(255, 255, 255))
    im = full
if mode == 'jpg': im.save(out, 'JPEG', quality=86, optimize=True, progressive=True)
else: im.save(out, 'PNG', optimize=True)
print(out.split('/')[-1], im.size[0], im.size[1])
`, tmpPng, out, opts.jpg ? 'jpg' : 'png', opts.bar ? '1' : '0'], {stdio:'inherit'});
  const m = /(\d+)x(\d+)/;
  void m;
}

async function wos(browser, base){
  // Desktop: 1280 wide.
  let {ctx, page} = await open(browser, base, 1280, 800);
  for(const [name, id] of SCREENS){
    await page.evaluate(()=>{ const s = document.getElementById('hideStyle'); if(s) s.remove(); });
    await page.evaluate(i=> TEI.app.showPage(i), id);
    await page.waitForTimeout(1100);
    const nav = await page.locator('#woTop').screenshot();
    fs.writeFileSync(path.join(TMP, name + '-nav.png'), nav);
    await page.addStyleTag({content:HIDE}).then(h=> h.evaluate(e=> e.id = 'hideStyle'));
    await page.evaluate(()=> document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(250);
    fs.writeFileSync(path.join(TMP, name + '-desk.png'), await page.screenshot({fullPage:true}));
  }
  await ctx.close();
  // Phone: 390 wide.
  ({ctx, page} = await open(browser, base, 390, 844));
  for(const [name, id] of SCREENS){
    await page.evaluate(()=>{ const s = document.getElementById('hideStyle'); if(s) s.remove(); });
    await page.evaluate(i=> TEI.app.showPage(i), id);
    await page.waitForTimeout(1100);
    fs.writeFileSync(path.join(TMP, name + '-bar.png'), await page.locator('#mTabs').screenshot());
    await page.addStyleTag({content:HIDE}).then(h=> h.evaluate(e=> e.id = 'hideStyle'));
    await page.evaluate(()=> document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(250);
    fs.writeFileSync(path.join(TMP, name + '-phone.png'), await page.screenshot({fullPage:true}));
  }
  await ctx.close();
  for(const [name] of SCREENS){
    save(path.join(TMP, name + '-nav.png'), `wos-${name}-desk-nav.png`, {});
    save(path.join(TMP, name + '-desk.png'), `wos-${name}-desk.jpg`, {jpg:true});
    save(path.join(TMP, name + '-phone.png'), `wos-${name}-phone.jpg`, {jpg:true});
    save(path.join(TMP, name + '-bar.png'), `wos-${name}-phone-bar.png`, {bar:true});
  }
}

// The 760x428 teaser on the guides (assets/wealth-os-teaser.jpg): Home at 16:9.
async function teaser(browser, base){
  const {ctx, page} = await open(browser, base, 1280, 720);
  await page.evaluate(i=> TEI.app.showPage(i), 'home');
  await page.waitForTimeout(1100);
  await page.addStyleTag({content:'.feedback-fab,#toast{display:none!important}'});
  await page.evaluate(()=> document.activeElement && document.activeElement.blur());
  await page.waitForTimeout(250);
  const png = path.join(TMP, 'teaser.png');
  fs.writeFileSync(png, await page.screenshot());
  await ctx.close();
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB').resize((1520, 856), Image.LANCZOS)
im.save(sys.argv[2], 'JPEG', quality=84, optimize=True, progressive=True)
`, png, path.join(ROOT, 'assets', 'wealth-os-teaser.jpg')], {stdio:'inherit'});
  console.log('wrote assets/wealth-os-teaser.jpg 1520x856 (shown at 760x428)');
}

// The hero strip's tiles are crops of the screens above: the top left 240x300
// of each phone screen, and the bottom strip of the Lab's treemap.
function rings(){
  execFileSync('python3', ['-I', '-c', `
from PIL import Image
import os
out = sys.argv[1]
for n in ('home', 'goals', 'cashflow', 'forecast'):
    im = Image.open(os.path.join(out, 'wos-%s-phone.jpg' % n)).convert('RGB')
    im.crop((0, 0, 480, 600)).save(os.path.join(out, 'ring-%s.jpg' % n), 'JPEG', quality=86, optimize=True)
lab = Image.open(os.path.join(out, 'lab-analyse-desk.jpg')).convert('RGB')
# the treemap host sits 27px in and 252px down in the card, 941x340 CSS px; take its bottom 206px
strip = lab.crop((54, (252 + 340 - 206) * 2, 54 + 1882, (252 + 340) * 2)).resize((480, 105), Image.LANCZOS)
strip.save(os.path.join(out, 'ring-treemap.jpg'), 'JPEG', quality=86, optimize=True)
print('ring tiles written')
`.replace('import os', 'import os, sys'), OUT], {stdio:'inherit'});
}

(async ()=>{
  const what = process.argv[2] || 'all';
  const srv = await serve();
  const base = 'http://localhost:' + srv.address().port;
  const browser = await chromium.launch();
  if(what === 'wos' || what === 'all') await wos(browser, base);
  if(what === 'lab' || what === 'all') await require('./capture-membership-lab.js')(browser, base, {open, save, TMP, HIDE});
  if(what === 'teaser' || what === 'all') await teaser(browser, base);
  if(what === 'rings' || what === 'all') rings();
  await browser.close();
  srv.close();
})().catch(err=>{ console.error(err); process.exit(1); });
