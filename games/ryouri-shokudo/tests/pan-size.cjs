// Playwright の WebKit と Chromium をインストールして node --test tests/pan-size.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const { webkit, chromium } = require('playwright');

for (const engine of [webkit, chromium]) {
  test(engine.name() + ' で焼く前と焼いている間の料理がフライパンに収まる', async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage({ isMobile:true, hasTouch:true, colorScheme:'dark', locale:'ja-JP' });
      await page.route(/^https?:/, route => route.abort());
      await page.goto(pathToFileURL(path.join(__dirname, '../index.html')).href);
      await page.evaluate(() => {
        save.day = 23;
        save.sound = false;
        startDay();
        S.phase = 'cook';
      });
      for (const [width, height] of [[430, 770], [320, 568]]) {
        await page.setViewportSize({ width, height });
        for (const id of ['pancake', 'toast', 'hamburg']) {
          const frames = await page.evaluate(id => {
            S.cust.r = RID[id];
            runStep(S.cust.r.steps.findIndex(step => step.t === 'heat'));
            const pan = document.querySelector('#pan ellipse').getBoundingClientRect();
            function measure() {
              return [...document.querySelectorAll('#hf svg')].map(tile => {
                // CSS の宣言値でなく、実際の描画座標で画像の切り出し枠を調べる。
                const box = tile.viewBox.baseVal, matrix = tile.getScreenCTM();
                const point = (x,y) => new DOMPoint(box.x + x*box.width, box.y + y*box.height).matrixTransform(matrix);
                const a = point(0,0), b = point(1,1);
                return [(a.x-pan.left)/pan.width, (a.y-pan.top)/pan.height,
                        (b.x-pan.left)/pan.width, (b.y-pan.top)/pan.height];
              });
            }
            const result = [measure()];
            document.querySelector('#hb').click();
            for (let i=1; i<=60; i++) {
              S.upd(.04);
              if (i===20 || i===60) result.push(measure());
            }
            return result;
          }, id);
          for (const tiles of frames) {
            assert.ok(tiles.length, id + ' の料理の絵がない');
            for (const [x,y,right,bottom] of tiles) {
              assert.ok(x>=0 && y>=0 && right<=1 && bottom<=1 && right-x>.4 && bottom-y>.4,
                id+' @'+width+'px '+JSON.stringify([x,y,right,bottom]));
            }
          }
        }
      }
    } finally {
      await browser.close();
    }
  });
}
