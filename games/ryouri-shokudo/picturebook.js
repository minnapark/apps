// 絵本の絵。料理、仕込み、食材、お客さん、道具をそれぞれ1枚の画像にまとめて配信する。
window.ShokudoArt = (() => {
  'use strict';
  const root = 'assets/picturebook/';
  const sheets = {
    menu: [4, 3, 120, 90], prep: [3, 2, 120, 90],
    pantry: [8, 5, 100, 100], guests: [4, 3, 100, 100], tools: [4, 4, 100, 100]
  };
  const menu = [
    'onigiri','medamayaki','misoshiru','pancake',
    'omurice','hamburg','curry','ramen',
    'toast','toast_strawberry','toast_blueberry','riceOnly'
  ];
  const pantry = [
    'しょくパン','いちごジャム','ブルーベリージャム','ごはん','しお','のり','たまご','あぶら',
    'しょうゆ','とうふ','ねぎ','みそ','だし','たまねぎ','ケチャップ','じゃがいも',
    'にんじん','おにく','カレールウ','ひきにく','パンこ','こむぎこ','ぎゅうにゅう','バター',
    'めん','スープ','チャーシュー','シロップ','いちご','バナナ','ぶどう','ピーマン',
    'きのこ','チーズ','ブロッコリー','りんご','とうもろこし','ソース','しおコショウ'
  ];
  // SVGの内側に小さい表示領域を切る。背景だけを差し替え、タッチ座標はそのまま使う。
  function tile(sheet, n, x=0, y=0, w=120, h=90, css='') {
    if (n < 0) return '';
    const [cols, rows, cw, ch] = sheets[sheet];
    const box = [n % cols * cw, Math.floor(n / cols) * ch, cw, ch].join(' ');
    // 内側の SVG は WebKit が親の幅・高さを使わないよう属性にも寸法を指定する。
    // CSS はショーケースなどの svg 用スタイルが切り出し枠に及ぶのを防ぐ。
    const attr = css ? 'class="'+css+'"' : 'x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" style="width:'+w+'px;height:'+h+'px;max-width:none" preserveAspectRatio="none"';
    return '<svg '+attr+' overflow="hidden" viewBox="'+box+'" aria-hidden="true" pointer-events="none">'+
      '<image href="'+root+sheet+'.webp" width="'+cols*cw+'" height="'+rows*ch+'" preserveAspectRatio="none"/></svg>';
  }
  function material(name) {
    return tile('pantry',pantry.indexOf(name),0,0,0,0,'ingredient-art illust-img');
  }
  function produce(name, size) {
    return tile('pantry',pantry.indexOf(name),-size/2,-size/2,size,size);
  }
  function guest(index) {
    return tile('guests',index,0,0,0,0,'guest-portrait');
  }
  const plate = id => tile('menu',menu.indexOf(id));
  const butter = '<g stroke-linejoin="round"><path d="M45 24L58 15L76 20V26L64 35L45 30Z" fill="#e59b23" stroke="#af6924"/>'+
    '<path d="M45 24L58 15L76 20L64 29Z" fill="#fff0a1" stroke="#fffbd4"/><path d="M45 24L64 29V35L45 30Z" fill="#ffd363"/></g>';
  const soy = '<path d="M68 53Q69 51 74 52Q82 43 90 50C97 56 86 63 78 61Q67 61 68 53Z" fill="#653013" opacity=".92"/>'+
    '<path d="M78 52Q84 49 87 52" stroke="#ffdaa1" stroke-width="1.4" stroke-linecap="round" fill="none"/><circle cx="63" cy="57" r="2" fill="#863d1b"/>';
  const sauce = '<path d="M29 42Q37 31 57 35T89 38Q99 49 74 52T41 53Q26 52 29 42Z" fill="#501e0d" opacity=".92"/>'+
    '<path d="M36 41Q44 35 59 39T82 41M78 47L84 46" stroke="#c57c3b" stroke-width="2" stroke-linecap="round" fill="none"/>';
  const wave = 'M28 46Q35 27 43 43T58 42T73 42T89 40';
  const ketchup = '<g fill="none" stroke-linecap="round"><path d="'+wave+'" stroke="#ad1c09" stroke-width="5.6"/>'+
    '<path d="'+wave+'" transform="translate(0 -1)" stroke="#ed3220" stroke-width="4.5"/>'+
    '<path d="'+wave+'" transform="translate(-.5 -2)" stroke="#ff9582" stroke-width="1"/></g>';

  function dish(id, bare=false) {
    if (id === 'medamayaki_shio') return plate('medamayaki') + (bare ? '' : grainsSVG(59,44,34,18,true,38,.4));
    if (id === 'medamayaki') return plate(id) + (bare ? '' : soy);
    // 絵の上の空きとソースの楕円を合わせる。提供時も同じ位置を使う。
    if (id === 'omurice' || id === 'hamburg') {
      const top = id === 'omurice' ? ketchup : sauce;
      return tile('menu',menu.indexOf(id),0,4,120,87) + (bare ? '' : top);
    }
    return plate(id);
  }
  // 調味料はかける前には描かない。判定と時間はゲーム本体に任せる。
  function seasoning(id, art) {
    switch (id) {
      case 'medamayaki': case 'medamayaki_shio': return {...art,under:plate('medamayaki')};
      case 'onigiri': return {...art,under:plate('riceOnly')};
      case 'pancake': return {...art,under:tile('prep',0),over:butter};
      default: return art;
    }
  }
  function addition(id, used) {
    if (id === 'onigiri') return used.has('のり') ? plate(id) : plate('riceOnly')+grainsSVG(60,38,17,10,false,16,.2);
    if (id === 'pancake') return tile('prep',0)+(used.has('バター')?butter:'');
    if (id === 'curry' && used.has('ごはん')) return plate(id);
    if (id !== 'ramen') return '';
    // 「ゆでる」で使った卵と、どんぶりにのせた卵を区別する。
    if (used.has('ねぎ')) return plate(id);
    let art = tile('prep',1);
    if (used.has('チャーシュー')) art += tile('pantry',26,18,23,44,36);
    if (used.has('たまご')) art += tile('tools',6,71,26,30,28);
    return art;
  }
  const toast = () => tile('prep',2,-14,11,268,172);
  // きった後と、にこんでいる間は、袋や丸ごとの野菜を使わない。
  const chunks = ['にんじん','たまねぎ','じゃがいも','ねぎ','とうふ','おにく','ごはん'];
  function pieces(name,rate) {
    const n = chunks.indexOf(name);
    if (n < 0) return '';
    const heat = Math.min(1,rate), burn = Math.max(0,rate-1);
    const tint = name === 'おにく' ? .88 : .3;
    const part = tile('tools',n+8,-11,-10,22,20);
    return !rate ? part : '<g style="filter:sepia('+(heat*tint).toFixed(2)+') brightness('+(1-heat*tint*.3-burn*.65).toFixed(2)+')">'+part+'</g>';
  }
  function sear(kind, rate, burn, base) {
    const shape = {toast:['prep',2,6,3,108,58],pancake:['prep',3,2,7,116,50],
      hamburg:['prep',4,20,9,80,52],medamayaki:['tools',15,20,5,80,55]}[kind];
    if (!shape) return base;
    const raw = kind === 'hamburg' ? tile('tools',7,20,6,80,58) : base;
    const k = Math.min(1,rate*1.1);
    const done = '<g style="filter:brightness('+(1-.6*burn).toFixed(2)+')">'+tile(...shape)+'</g>';
    if (!k) return raw;
    if (k===1) return done;
    return '<g opacity="'+(1-k*k).toFixed(2)+'">'+raw+'</g><g opacity="'+k.toFixed(2)+'">'+done+'</g>';
  }
  return {material,produce,guest,dish,seasoning,addition,toast,pieces,sear};
})();
