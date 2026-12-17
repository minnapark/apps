// One-off diagnostic (throwaway branch): why does the giridoka start click sometimes stall in WebKit CI?
const fs=require('fs'),path=require('path'),http=require('http'),{webkit,devices}=require('playwright');
const root=process.cwd();
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{let p=decodeURIComponent(new URL(req.url,'http://x').pathname);let f=path.resolve(root,'.'+p);if(!f.startsWith(root)){res.writeHead(403).end();return}if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(!fs.existsSync(f)){res.writeHead(404).end();return}res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res)});
const probe=`window.__clk=[];addEventListener('click',()=>__clk.push(['cap',performance.now()]),true);addEventListener('click',()=>__clk.push(['bub',performance.now()]));`;
const noAudio=`window.AudioContext=undefined;window.webkitAudioContext=undefined;`;
async function run(browser,base,v){
  const ctx=await browser.newContext({...devices['iPhone 13'],viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',...(v.dsf?{deviceScaleFactor:v.dsf}:{})});
  await ctx.addInitScript(probe+(v.noAudio?noAudio:''));
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const page=await ctx.newPage();const out={variant:v.name};
  try{
    let t=Date.now();await page.goto(base+'/games/giridoka/index.html',{waitUntil:'domcontentloaded',timeout:30000});out.loadMs=Date.now()-t;
    await page.waitForTimeout(800);
    out.titleFps=await page.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now();(function f(){n++;if(performance.now()-t<2000)requestAnimationFrame(f);else r(Math.round(n/2))})()}));
    t=Date.now();
    try{await page.locator('#start').click({timeout:20000});out.clickMs=Date.now()-t;out.click='ok'}
    catch(e){out.clickMs=Date.now()-t;out.click='failed';out.log=String(e.message).replace(/\u001b\[[0-9;]*m/g,'').split('\n').slice(-4).join(' / ').slice(0,300)}
    const c=await page.evaluate(()=>window.__clk||[]);const cap=c.find(x=>x[0]==='cap'),bub=c.find(x=>x[0]==='bub');
    if(cap&&bub)out.handlerMs=Math.round(bub[1]-cap[1]);
    out.audio=await page.evaluate(()=>{try{return (window.AudioContext||window.webkitAudioContext)?'present':'absent'}catch(e){return 'err'}});
    out.playFps=await page.evaluate(()=>new Promise(r=>{let n=0;const t=performance.now();(function f(){n++;if(performance.now()-t<2000)requestAnimationFrame(f);else r(Math.round(n/2))})()}));
  }catch(e){out.error=String(e.message).split('\n')[0].slice(0,200)}
  await ctx.close();return out;
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const browser=await webkit.launch({headless:true});const results=[];
  // AudioContext construction time alone, in a blank page
  {const ctx=await browser.newContext();const p=await ctx.newPage();await p.goto(base+'/games/giridoka/index.html',{waitUntil:'domcontentloaded'});
   for(let i=0;i<3;i++)results.push({variant:'audiocontext-only',ms:await p.evaluate(()=>{const t=performance.now();try{const ac=new (window.AudioContext||window.webkitAudioContext)();const d=performance.now()-t;ac.close();return Math.round(d)}catch(e){return 'err:'+e.message}})});
   await ctx.close()}
  for(const v of [{name:'default'},{name:'no-audio',noAudio:true},{name:'dpr1',dsf:1}])
    for(let i=0;i<5;i++)results.push(await run(browser,base,v));
  // contention: 4 pages at once, like the real check
  for(let round=0;round<3;round++){const rs=await Promise.all([0,1,2,3].map(()=>run(browser,base,{name:'parallel4'})));results.push(...rs)}
  for(const r of results)console.log(JSON.stringify(r));
  const sum={};for(const r of results){if(!r.click)continue;const s=sum[r.variant]||(sum[r.variant]={n:0,failed:0,maxClickMs:0,maxHandlerMs:0,titleFps:[]});s.n++;if(r.click!=='ok')s.failed++;s.maxClickMs=Math.max(s.maxClickMs,r.clickMs);s.maxHandlerMs=Math.max(s.maxHandlerMs,r.handlerMs||0);s.titleFps.push(r.titleFps)}
  console.log('SUMMARY '+JSON.stringify(sum));
  await browser.close();server.close();
})();
