/* Tools captures for the Membership mock-up: the Portfolio Lab's five
   stages, from the live Wealth OS code run on
   the test-only demo client (scripts/wos-demo: Sam Taylor, sample figures,
   never a real record). No login and no live database.

   Run from the repo root, with the repo served on :8080:
     node mock/membership/capture-tools.js
   Writes mock/membership/img/lab-<stage>-{desk,phone}.jpg, and for phones
   lab-<stage>-phone-{top,bar}.png. Desktop is
   captured in a 1920px window, so the Lab spreads out and more of each
   stage fits the page's frame (Paddy, 22 Nov 2026). Reduced motion, so every chart is at its end state.
   The Lab works through the Equal weight preset so Compare, Implement and
   Results show a real scenario. */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(__dirname, 'img');
const BASE = process.argv[2] || 'http://localhost:8080';
const DEMO = fs.readFileSync(path.join(ROOT, 'scripts/wos-demo/demo-client.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(ROOT, 'scripts/wos-demo/fake-supabase.js'), 'utf8');
const STAGES = ['Analyse', 'Optimise', 'Compare', 'Implement', 'Results'];
const BANNED = /Paddy|Iveson/;
// Not part of the screens: the feedback button, toasts, footers, the phone tab bar.
const HIDE = '.feedback-fab,#toast,#disclaimerBar,.tei-boundary-footer,.tei-boundary,#sideSetupBtn,#clientApp .m-tabs{display:none!important}' +
  '#page-lab .hm-head{display:none!important}';

async function swapNames(page) {
  await page.evaluate(() => {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (/Paddy Iveson, your coach/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Paddy Iveson, your coach/g, 'Your coach');
      if (/Paddy|Iveson/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Paddy Iveson|Paddy|Iveson/g, 'your coach');
    }
  });
  const t = await page.evaluate(() => document.body.innerText);
  if (BANNED.test(t)) throw new Error('a real name is still on the page');
}

async function shot(el, file) {
  await el.screenshot({ path: file, type: 'jpeg', quality: 82, animations: 'disabled' });
  console.log('saved', path.relative(ROOT, file));
}

// Phone: the wizard in three parts, so the page can frame it like the app.
// The header (Close hidden) and the Back and Next bar are captured as they
// sit; the stage itself is captured whole, with the panel let out to its
// full height, and scrolls between them inside the phone frame.
async function phoneParts(page, st) {
  await page.evaluate(() => {
    const c = [...document.querySelectorAll('.m-lab-head button')].find((x) => /Close/.test(x.textContent));
    if (c) c.style.visibility = 'hidden';
    document.getElementById('labStepperWrap').scrollTop = 0;
  });
  await page.waitForTimeout(300);
  await (await page.$('#labStepperWrap .m-lab-head')).screenshot({ path: path.join(OUT, 'lab-' + st + '-phone-top.png'), animations: 'disabled' });
  await (await page.$('#labStepperWrap .lab-stage-actions')).screenshot({ path: path.join(OUT, 'lab-' + st + '-phone-bar.png'), animations: 'disabled' });
  const tag = await page.addStyleTag({ content: '#labStepperWrap{position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:390px!important;height:auto!important;max-height:none!important;overflow:visible!important}' +
    '#labStepperWrap .m-lab-head,#labStepperWrap .lab-stage-actions{display:none!important}' });
  await page.waitForTimeout(300);
  await shot(await page.$('#labStepperWrap'), path.join(OUT, 'lab-' + st + '-phone.jpg'));
  await tag.evaluate((t) => t.remove());
  await page.waitForTimeout(300);
  console.log('saved lab-' + st + '-phone-{top,bar}.png');
}

async function run(browser, dev) {
  const desk = dev === 'desk';
  const ctx = await browser.newContext({ viewport: desk ? { width: 1920, height: 1200 } : { width: 390, height: 844 },
    deviceScaleFactor: desk ? 1.25 : 2, reducedMotion: 'reduce', colorScheme: 'dark' });
  await ctx.route(/\/hub\/js\/supabase-config\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: DEMO }));
  const page = await ctx.newPage();
  await page.goto(BASE + '/hub/wealth-os.html', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: HIDE });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // The Lab, stage by stage. Desktop: Analyse shows the whole tile (treemap
  // first) and the others start at the row of stage tabs. Phone: the Lab
  // opens as a wizard, stepped forward with its own Next buttons.
  await page.evaluate(() => TEI.app.showPage('lab'));
  await page.waitForTimeout(1200);
  if (!desk) {
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Open the Lab/.test(x.textContent)).click());
    await page.waitForTimeout(1000);
  }
  for (const st of STAGES) {
    if (st !== 'Analyse') {
      await page.evaluate(({ st, desk }) => {
        const vis = (e) => e.getBoundingClientRect().height > 0;
        const all = [...document.querySelectorAll('#page-lab button')].filter(vis);
        const b = desk ? all.find((x) => x.textContent.replace(/\d/g, '').trim() === st)
          : all.filter((x) => /\u2192\s*$/.test(x.textContent.trim())).pop();
        b.click();
      }, { st, desk });
      await page.waitForTimeout(900);
      if (st === 'Optimise') {
        await page.evaluate(() => [...document.querySelectorAll('#page-lab button')].find((x) => x.textContent.trim() === 'Equal weight').click());
        await page.waitForTimeout(900);
      }
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await swapNames(page);
    const file = path.join(OUT, 'lab-' + st.toLowerCase() + '-' + dev + '.jpg');
    if (!desk) { await phoneParts(page, st.toLowerCase()); continue; }
    if (st === 'Analyse') { await shot(await page.$(desk ? '#wlLab' : '#page-lab'), file); continue; }
    const box = await page.evaluate(() => {
      const l = document.getElementById('wlLab').getBoundingClientRect();
      const tab = [...document.querySelectorAll('#wlLab button')].find((x) => /Analyse/.test(x.textContent));
      const top = tab.getBoundingClientRect().top - 16;
      return { x: l.left + scrollX, y: top + scrollY, width: l.width, height: l.bottom - top };
    });
    await page.screenshot({ path: file, type: 'jpeg', quality: 82, clip: box, fullPage: true, animations: 'disabled' });
    console.log('saved', path.relative(ROOT, file));
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await run(browser, 'desk');
  await run(browser, 'phone');
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
