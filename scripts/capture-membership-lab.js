/* Portfolio Lab part of scripts/capture-membership.js. Walks the five stages
   with the demo client's sample portfolio (Equal weight on the Optimise
   stage) and writes, to assets/img/membership/:
     lab-<stage>-desk.jpg          the Lab card, 995px wide at 2x
     lab-<stage>-phone-top.png     the full-screen Lab's head, 390x81 at 2x
     lab-<stage>-phone.jpg         the stage body between head and button, 390 wide at 2x
     lab-<stage>-phone-bar.png     the stage's button bar
   stages: analyse, optimise, compare, implement, results */
'use strict';
const fs = require('fs');
const path = require('path');

const STAGES = ['analyse', 'optimise', 'compare', 'implement', 'results'];
const HIDE_ALL = '.feedback-fab,#toast,#mTabs,#woTop,.hm-head{display:none!important}';

async function advance(page, to){
  if(to === 'optimise'){
    await page.click('[data-goto="optimise"]');
    await page.waitForTimeout(500);
    await page.click('#labStageBody [data-preset="equal"]');
    await page.waitForTimeout(700);
  } else {
    await page.click('.lab-stage-actions [data-goto="' + to + '"]');
    await page.waitForTimeout(700);
  }
}

module.exports = async function lab(browser, base, {open, save, TMP}){
  // Desktop: the card is the viewport minus 40px each side.
  let {ctx, page} = await open(browser, base, 1075, 800);
  await page.goto(base + '/hub/wealth-os.html?demo=goals', {waitUntil:'networkidle'});
  await page.evaluate(()=> TEI.app.showPage('lab'));
  await page.waitForTimeout(1200);
  await page.addStyleTag({content:HIDE_ALL});
  for(const st of STAGES){
    if(st !== 'analyse') await advance(page, st);
    await page.evaluate(()=> document.activeElement && document.activeElement.blur());
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    fs.writeFileSync(path.join(TMP, `lab-${st}-desk.png`), await page.locator('#wlLab').screenshot());
  }
  await ctx.close();

  // Phone: the Lab opens full screen from "Open the Lab".
  ({ctx, page} = await open(browser, base, 390, 844));
  await page.goto(base + '/hub/wealth-os.html?demo=goals', {waitUntil:'networkidle'});
  await page.evaluate(()=> TEI.app.showPage('lab'));
  await page.waitForTimeout(800);
  await page.addStyleTag({content:HIDE_ALL});
  await page.click('#labCta');
  await page.waitForTimeout(900);
  for(const st of STAGES){
    if(st !== 'analyse') await advance(page, st);
    await page.evaluate(()=> document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(300);
    fs.writeFileSync(path.join(TMP, `lab-${st}-top.png`), await page.locator('.m-lab-head').screenshot());
    fs.writeFileSync(path.join(TMP, `lab-${st}-bar.png`), await page.locator('.lab-stage-actions').screenshot());
    // The body, full length: grow the viewport to the scrolled height, drop the
    // head (81px) and button bar (69px) and shoot what is left.
    const S = await page.evaluate(()=> document.querySelector('.lab-stepper-wrap.open').scrollHeight);
    const head = await page.locator('.m-lab-head').evaluate(e=> e.getBoundingClientRect().height);
    const bar = await page.locator('.lab-stage-actions').evaluate(e=> e.getBoundingClientRect().height);
    await page.setViewportSize({width:390, height:Math.max(844, S + 60)});
    const h = await page.addStyleTag({content:'.m-lab-head,.lab-stage-actions{display:none!important}'});
    await page.waitForTimeout(400);
    fs.writeFileSync(path.join(TMP, `lab-${st}-phone.png`), await page.screenshot({clip:{x:0, y:0, width:390, height:Math.round(S - head - bar)}}));
    await h.evaluate(e=> e.remove());
    await page.setViewportSize({width:390, height:844});
    await page.waitForTimeout(300);
  }
  await ctx.close();

  for(const st of STAGES){
    save(path.join(TMP, `lab-${st}-desk.png`), `lab-${st}-desk.jpg`, {jpg:true});
    save(path.join(TMP, `lab-${st}-top.png`), `lab-${st}-phone-top.png`, {});
    save(path.join(TMP, `lab-${st}-phone.png`), `lab-${st}-phone.jpg`, {jpg:true});
    save(path.join(TMP, `lab-${st}-bar.png`), `lab-${st}-phone-bar.png`, {});
  }
};
