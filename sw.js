const C='precut2-17e11b8d';
const F=['./','index.html','cartonmark.html','manifest.webmanifest','icon192-h.png','icon512-h.png','mask512-h.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('precut2-')&&x!==C&&x!=='precut2-inbox').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function receive(req){
  const files=(await req.formData()).getAll('file');
  const box=await caches.open('precut2-inbox');
  let n=0;
  for(const f of files) await box.put('inbox-'+Date.now()+'-'+(n++),new Response(f,{headers:{'X-Name':encodeURIComponent(f.name||'')}}));
  return Response.redirect('./index.html?shared=1',303);
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.pathname.endsWith('/share')) return e.respondWith(receive(e.request));
  // 신호만 잡히고 응답이 없는 와이파이: 4초 뒤에는 저장본을 연다
  const late=v=>new Promise(done=>setTimeout(done,4000,v));
  if(e.request.mode==='navigate'){
    const rel=u.pathname.slice(new URL(self.registration.scope).pathname.length);
    const page=rel===''||rel==='index.html'?'index.html':rel==='cartonmark.html'?rel:'';
    if(!page) return;                       // 앱 화면이 아니면(하위 폴더의 테스트판 등) 건드리지 않는다
    const net=fetch(e.request,{cache:'no-store'});
    // 늦게 온 응답도 저장해 다음에 쓴다
    e.waitUntil(net.then(r=>{ if(r.ok){const copy=r.clone(); return caches.open(C).then(c=>c.put(page,copy));} }).catch(()=>{}));
    const kept=()=>caches.match(page);
    const live=net.catch(kept);
    return e.respondWith(Promise.race([live,late().then(kept).then(r=>r||live)]));      // 저장본이 없으면 끝까지 기다린다
  }
  // 게시본에는 없는 파일. 여기서 응답을 기다리면 저장한 주간 리스트까지 늦게 열린다
  if(u.pathname.endsWith('/weekly.xlsx')) return e.respondWith(Promise.race([fetch(e.request),late().then(()=>new Response('',{status:404}))]));
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
