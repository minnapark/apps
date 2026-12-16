const DATA = @GAME_DATA@;
(function(){
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'shindan:' + DATA.id;
  const types = DATA.types, order = Object.keys(types);
  let idx = 0, picks = [], resultType;
  const store = {
    get(){ try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    set(v){ try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  };
  const show = id => { for (const s of ['start','quiz','result']) $(s).hidden = s !== id; window.scrollTo(0, 0); };
  $('qcount').textContent = '全' + DATA.questions.length + '問';
  const prev = store.get();
  if (prev && types[prev.type]) {
    $('last').hidden = false;
    $('last').textContent = '前回の結果：' + types[prev.type].emoji + ' ' + types[prev.type].name;
  }
  function shuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  let shuffled = [];
  function render(){
    const q = DATA.questions[idx], n = DATA.questions.length;
    $('qnum').textContent = 'Q' + (idx + 1) + ' / ' + n;
    $('bar').firstElementChild.style.width = (idx / n * 100) + '%';
    $('bar').setAttribute('aria-valuemax', n); $('bar').setAttribute('aria-valuenow', idx);
    $('undo').disabled = idx === 0;
    $('q').textContent = q.q;
    $('q').focus({ preventScroll: true });
    const box = $('opts'); box.textContent = '';
    shuffled[idx] = shuffled[idx] || shuffle(q.a.map((_, i) => i));
    shuffled[idx].forEach((oi, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'opt';
      const tag = document.createElement('b'); tag.textContent = 'ABCD'[k]; tag.setAttribute('aria-hidden', 'true');
      const t = document.createElement('span'); t.textContent = q.a[oi].t;
      b.append(tag, t);
      b.addEventListener('click', () => choose(oi));
      box.append(b);
    });
    const w = $('qwrap'); w.classList.remove('fade'); void w.offsetWidth; w.classList.add('fade');
  }
  function choose(oi){
    picks[idx] = oi; idx++;
    if (idx >= DATA.questions.length) finish(); else render();
  }
  function tally(){
    const s = Object.fromEntries(order.map(k => [k, 0]));
    picks.forEach((oi, qi) => { for (const k of DATA.questions[qi].a[oi].p) s[k] += 1; });
    return s;
  }
  function finish(){
    const s = tally();
    const max = Math.max(...Object.values(s));
    const top = order.filter(k => s[k] === max);
    // Tie: the type chosen most recently wins, so the final answers decide.
    let type = top[0];
    for (let qi = picks.length - 1; qi >= 0 && top.length > 1; qi--) {
      const hit = DATA.questions[qi].a[picks[qi]].p.find(k => top.includes(k));
      if (hit) { type = hit; break; }
    }
    resultType = type;
    store.set({ type, at: Date.now() });
    const r = types[type];
    $('result-entry').setAttribute('href', r.entryUrl);
    $('remoji').textContent = r.emoji; $('rname').textContent = r.name; $('rcatch').textContent = r.catch;
    $('rdesc').textContent = r.desc; $('rtip').textContent = r.tip;
    $('rgood').textContent = '';
    for (const g of r.good) { const li = document.createElement('li'); li.textContent = g; $('rgood').append(li); }
    const m = types[r.match]; $('rmatch').textContent = m.emoji + ' ' + m.name + '　— ' + m.catch;
    const answers = $('ranswers');
    answers.replaceChildren();
    picks.forEach((oi, qi) => {
      const answer = DATA.questions[qi].a[oi];
      if (answer.p.includes(type) && answers.children.length < 3) {
        const item = document.createElement('li');
        item.textContent = 'Q' + (qi + 1) + '：' + answer.t;
        answers.append(item);
      }
    });
    const total = Object.values(s).reduce((a, b) => a + b, 0) || 1;
    $('rscores').textContent = '';
    for (const k of [...order].sort((a, b) => s[b] - s[a])) {
      const row = document.createElement('div'); row.className = 'srow';
      const pct = Math.round(s[k] / total * 100);
      const a = document.createElement('span'); a.textContent = types[k].emoji + ' ' + types[k].short;
      const bar = document.createElement('div'); bar.className = 'sb'; const fill = document.createElement('i'); fill.style.width = pct + '%'; bar.append(fill);
      const c = document.createElement('span'); c.textContent = pct + '%';
      row.append(a, bar, c); $('rscores').append(row);
    }
    show('result');
  }
  function start(){ idx = 0; picks = []; shuffled = []; show('quiz'); render(); }
  function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 1800); }
  $('go').addEventListener('click', start);
  $('again').addEventListener('click', start);
  $('undo').addEventListener('click', () => { if (idx > 0) { idx--; picks.length = idx; render(); } });
  $('share').addEventListener('click', async () => {
    const r = types[resultType];
    const text = '【ひみつのタイプ図鑑／' + DATA.title + '】わたしは「' + r.emoji + ' ' + r.name + '」でした！ ' + r.catch;
    const shareBase = r.entryUrl.endsWith('/') ? location.href : document.querySelector('link[rel=canonical]').href;
    const url = new URL(r.entryUrl, shareBase).href;
    if (navigator.share) { try { await navigator.share({ title: DATA.title, text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + ' ' + url); toast('結果をコピーしました'); }
    catch (e) { prompt('コピーしてシェアしてください', text + ' ' + url); }
  });
})();
