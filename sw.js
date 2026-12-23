const C='precut2-6d3285a9';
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
  if(e.request.mode==='navigate') return e.respondWith(
    fetch(e.request,{cache:'no-store'}).then(r=>{ const page=/\/cartonmark\.html$/.test(u.pathname)?'cartonmark.html':/\/(index\.html)?$/.test(u.pathname)?'index.html':''; if(r.ok&&page){const copy=r.clone(); caches.open(C).then(c=>c.put(page,copy));} return r; })
      .catch(()=>caches.match(/\/cartonmark\.html$/.test(u.pathname)?'cartonmark.html':'index.html')));
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
});
