const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const {games, ui} = require('./catalog.js');
const guides = require('./guides.js');
const e = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const tx = (key, tag = 'span', extra = '') => `<${tag} data-mt-i18n="${key}"${extra}>${e(ui.ja[key].replace('{total}', String(games.length)))}</${tag}>`;
const categories = ['all', 'puzzle', 'party', 'learn', 'casual'];
const logo = (id, loading = 'lazy') => `<img class="mt-game-logo" src="https://minnapark.github.io/apps/games/portal/logos/${id}.${fs.existsSync(path.join(__dirname, 'logos', id + '.svg')) ? 'svg' : 'webp'}" alt="" width="256" height="256" loading="${loading}" decoding="async">`;
const html = `<div class="mt-portal" id="mt-portal" lang="ja">
  <div class="mt-indexline"><span>MAINICHI TOOLBOX / PLAY &amp; LEARN</span>${tx('total')}</div>
  <section class="mt-hero" aria-labelledby="mt-hero-title">
    <div class="mt-hero-copy">
      ${tx('kicker','p',' class="mt-eyebrow"')}
      <h2 id="mt-hero-title">${tx('heroFirst')}${tx('heroLast')}</h2>
      ${tx('intro','p',' class="mt-intro"')}
      <a class="mt-primary" href="#games">${tx('browse')}<span aria-hidden="true">↘</span></a>
      <div class="mt-facts">${tx('free')}${tx('browser')}</div>
    </div>
    <a class="mt-feature" data-mt-game="WaterSortPuzzle" href="https://minnapark.github.io/apps/games/WaterSortPuzzle/">
      <div class="mt-feature-top">${tx('featured')}</div>
      <div class="mt-feature-visual">${logo('WaterSortPuzzle', 'eager')}</div>
      ${tx('featureDetail','h3')}${tx('featureCopy','p')}
      <div class="mt-feature-bottom">${tx('featurePlay')}<span aria-hidden="true">↗</span></div>
    </a>
  </section>
  <section class="mt-exam-panel" aria-label="高校入試の勉強アプリ">
    <div class="mt-exam-copy">
      <span class="mt-exam-label">神奈川県 公立高校入試</span>
      <h2>高校入試 <strong>勉強BOX</strong></h2>
      <p>社会・理科・数学・英語・国語・漢字。勉強用アプリはここにひとまとめ。</p>
    </div>
    <a class="mt-exam-open" href="https://minnapark.github.io/apps/games/kanagawa-exam/">教科を選んで勉強 <span aria-hidden="true">↗</span></a>
  </section>
  <section class="mt-library" id="games" aria-labelledby="mt-library-title">
    <div class="mt-section-heading"><div>${tx('library','h2',' id="mt-library-title"')}${tx('libraryIntro','p')}</div><span id="mt-results" class="mt-result" role="status" aria-live="polite">${games.length}本のゲーム</span></div>
    <div class="mt-controls">
      <div class="mt-filters" role="group" aria-label="Categories">${categories.map((cat, i) => `<button type="button" data-mt-category="${cat}" aria-pressed="${i===0}">${tx(cat)}<span class="mt-count">${cat==='all'?games.length:games.filter(g=>g.groups.includes(cat)).length}</span></button>`).join('')}</div>
      <div class="mt-searchbox"><label for="mt-search" class="mt-sr" data-mt-i18n="search">${e(ui.ja.search)}</label><input type="search" id="mt-search" autocomplete="off" placeholder="${e(ui.ja.search)}" aria-label="${e(ui.ja.search)}"><button id="mt-clear" type="button" aria-label="${e(ui.ja.clear)}" hidden>×</button></div>
    </div>
    <div class="mt-gamegrid">${games.map(g => `<article class="mt-game" data-mt-card="${g.id}">
      <h3 class="mt-card-heading">
        <a class="mt-card-art mt-${g.color}" href="${g.url}" data-mt-game="${g.id}">
          ${logo(g.id)}
          <span class="mt-card-wordmark" data-mt-title="${g.id}">${e(g.title.ja)}</span>
        </a>
      </h3>
      <div class="mt-card-body"><div class="mt-card-tag">${tx(g.groups[0])}</div><div class="mt-original-title" data-mt-original-title="${g.id}" lang="ja" hidden>${e(g.title.ja)}</div><p class="mt-card-description" data-mt-description="${g.id}">${e(g.description.ja)}</p><details class="mt-howto"><summary data-mt-i18n="how">${e(ui.ja.how)}</summary><p data-mt-steps="${g.id}">${e(guides[g.id].ja.steps)}</p><p data-mt-tip="${g.id}">${e(guides[g.id].ja.tip)}</p></details><div class="mt-card-bottom">${tx(g.localizedGame ? 'original' : 'japaneseGame','span',' class="mt-card-language"')}<a class="mt-playlink" href="${g.url}" data-mt-game="${g.id}">${tx('play')}<span aria-hidden="true">↗</span></a></div></div>
    </article>`).join('')}</div>
    <div id="mt-empty" class="mt-empty" hidden>${tx('empty','p')}<button id="mt-reset" type="button" data-mt-i18n="reset">${e(ui.ja.reset)}</button></div>
    ${tx('originalNote','p',' class="mt-language-note"')}
  </section>
  <section class="mt-help" aria-labelledby="mt-help-title">${tx('helpTitle','h2',' id="mt-help-title"')}<div class="mt-helpgrid">${[1,2,3].map(n=>`<div><div class="mt-step">0${n}</div>${tx('help'+n,'h3')}${tx('help'+n+'p','p')}</div>`).join('')}</div></section>
  <footer class="mt-footer"><div>${tx('brand','div',' class="mt-footer-brand"')}${tx('footer','p')}</div><nav class="mt-footer-links" aria-label="Site information">${[['guides','topics'],['about','about'],['contact','contact'],['privacy','privacy'],['advertising','advertising']].map(([key,slug])=>`<a data-mt-i18n="${key}" href="https://everydayjapanlab.blogspot.com/p/${slug}.html">${e(ui.ja[key].replace('{total}', String(games.length)))}</a>`).join('')}</nav></footer>
  ${tx('made','p',' class="mt-made"')}
  <dialog id="mt-player" aria-labelledby="mt-player-title" aria-describedby="mt-frame-hint">
    <div class="mt-player-header"><div><h2 id="mt-player-title"></h2><p id="mt-player-description"></p></div><button id="mt-close" type="button" aria-label="${e(ui.ja.close)}">×</button></div>
    <div class="mt-player-tools"><a id="mt-new-tab" target="_blank" rel="noopener noreferrer" data-mt-i18n="newTab">${e(ui.ja.newTab)}</a><button id="mt-fullscreen" type="button" data-mt-i18n="fullscreen">${e(ui.ja.fullscreen)}</button>${tx('original','span',' id="mt-player-language"')}</div>
    <p id="mt-road-note" data-mt-i18n="road" hidden></p>
    <div id="mt-frame-wrap"><div id="mt-loading" role="status" data-mt-i18n="loading"></div></div>
    <p id="mt-frame-hint" data-mt-i18n="frameHint">${e(ui.ja.frameHint)}</p>
  </dialog>
</div>`;
fs.writeFileSync(path.join(__dirname, 'portal.html'), html+'\n');
const css = fs.readFileSync(path.join(__dirname,'portal.css'),'utf8');
const catalog = fs.readFileSync(path.join(__dirname,'catalog.js'),'utf8');
const guideScript = fs.readFileSync(path.join(__dirname,'guides.js'),'utf8');
const script = fs.readFileSync(path.join(__dirname,'portal.js'),'utf8');
const standalone = `<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f8f6ef"><meta name="description" content="まいにち道具箱。パズル・家族ゲーム・学びのクイズなど、${games.length}本の無料ブラウザーゲーム。日本語・English・中文・Españolでゲームを探せます。"><title>まいにち道具箱 | 暮らしと学びの無料アプリ</title><link rel="stylesheet" href="./portal/portal.css?v=20261118.1"><script src="./portal/catalog.js?v=20261118.1" defer></script><script src="./portal/guides.js?v=20261118.1" defer></script><script src="./portal/portal.js?v=20261118.1" defer></script></head>
<body class="mt-standalone"><header id="mt-site-header"><h1>まいにち道具箱</h1><p>暮らしと学びの無料アプリ</p></header>${html}<noscript><p style="padding:20px;text-align:center">ゲーム名のリンクから直接開けます。言語切り替えと検索にはJavaScriptが必要です。</p></noscript></body></html>`;
fs.writeFileSync(path.join(root,'index.html'), standalone);
const oldWidgetPath = path.join(root,'deployment/blogger-widget-before-20261104.html');
if (fs.existsSync(oldWidgetPath)) {
  const before = fs.readFileSync(oldWidgetPath,'utf8');
  const styleEnd = before.indexOf('</style>');
  if (styleEnd<0) throw new Error('Original widget stylesheet not found');
  const originalStyles = before.slice(0,styleEnd+8);
  const scripts = [...before.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
  if (scripts.length!==1) throw new Error('Unexpected original widget script layout');
  const marker = '// The homepage markup is inert on article/tool pages;';
  const split = scripts[0][1].indexOf(marker);
  if (split<0) throw new Error('Original homepage mount marker not found');
  const toolsScript = scripts[0][1].slice(0,split);
  // Blogger rewrites raw Unicode punctuation in raw-text nodes as HTML entities.
  // JS/CSS escapes keep the source ASCII while retaining the intended Unicode UI.
  const asciiJS = source => source.replace(/[^\x00-\x7f]/gu, char => {
    const cp = char.codePointAt(0);
    if (cp <= 0xffff) return '\\u' + cp.toString(16).padStart(4,'0');
    const n = cp - 0x10000;
    return '\\u' + (0xd800 + (n >> 10)).toString(16) + '\\u' + (0xdc00 + (n & 0x3ff)).toString(16);
  });
  const asciiCSS = css.replace(/[^\x00-\x7f]/gu, char => '\\' + char.codePointAt(0).toString(16) + ' ');
  const widget = originalStyles + '\n<style>\n' + asciiCSS + '\n</style>\n<template id="mt-portal-template">'+html+'</template>\n<script>\n'+asciiJS(toolsScript+'\n'+catalog+'\n'+guideScript+'\n'+script)+'\n</script>\n';
  fs.writeFileSync(path.join(root,'deployment/blogger-widget.html'),widget);
}
console.log(JSON.stringify({games:games.length,languages:Object.keys(ui),htmlBytes:Buffer.byteLength(html),indexBytes:Buffer.byteLength(standalone),bloggerWidget:fs.existsSync(path.join(root,'deployment/blogger-widget.html'))}));

