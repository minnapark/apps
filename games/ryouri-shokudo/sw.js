// おりょうり食堂：絵本と従来のイラストをオフライン保存
const CACHE = "ryouri-shokudo-v20";
const ASSETS = [
  "./",
  "index.html",
  "ingredients-reviewed.js",
  "ingredients-reviewed.js?v=20261108",
  "../i18n/dict/ryouri-shokudo.js",
  "../i18n/i18n.js",
  "picturebook.js",
  "picturebook.js?v=20",
  "assets/picturebook/shop.webp",
  "assets/picturebook/menu.webp",
  "assets/picturebook/pantry.webp",
  "assets/picturebook/prep.webp",
  "assets/picturebook/guests.webp",
  "assets/picturebook/tools.webp",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "assets/kids/ingredients/ごはん.png",
  "assets/kids/ingredients/しお.png",
  "assets/kids/ingredients/のり.png",
  "assets/kids/ingredients/たまご.png",
  "assets/kids/ingredients/あぶら.png",
  "assets/kids/ingredients/しょうゆ.png",
  "assets/kids/ingredients/とうふ.png",
  "assets/kids/ingredients/ねぎ.png",
  "assets/kids/ingredients/みそ.png",
  "assets/kids/ingredients/だし.png",
  "assets/kids/ingredients/たまねぎ.png",
  "assets/kids/ingredients/ケチャップ.png",
  "assets/kids/ingredients/じゃがいも.png",
  "assets/kids/ingredients/にんじん.png",
  "assets/kids/ingredients/おにく.png",
  "assets/kids/ingredients/カレールウ.png",
  "assets/kids/ingredients/ひきにく.png",
  "assets/kids/ingredients/パンこ.png",
  "assets/kids/ingredients/こむぎこ.png",
  "assets/kids/ingredients/ぎゅうにゅう.png",
  "assets/kids/ingredients/バター.png",
  "assets/kids/ingredients/めん.png",
  "assets/kids/ingredients/スープ.png",
  "assets/kids/ingredients/チャーシュー.png",
  "assets/kids/ingredients/シロップ.png",
  "assets/kids/ingredients/いちご.png",
  "assets/kids/ingredients/バナナ.png",
  "assets/kids/ingredients/ぶどう.png",
  "assets/kids/ingredients/ピーマン.png",
  "assets/kids/ingredients/きのこ.png",
  "assets/kids/ingredients/チーズ.png",
  "assets/kids/ingredients/ブロッコリー.png",
  "assets/kids/ingredients/りんご.png",
  "assets/kids/ingredients/とうもろこし.png"
];
self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("ryouri-shokudo-v") && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const sameOrigin=new URL(req.url).origin===location.origin;
  if(sameOrigin){
    e.respondWith(fetch(req).then(res=>{
      if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
      return res;
    }).catch(()=>caches.open(CACHE).then(async c=>(await c.match(req))||(req.mode==="navigate" && await c.match("index.html"))||Response.error())));
  }else{
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(res=>{
      if(res.ok||res.type==="opaque"){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy));}
      return res;
    })));
  }
});
