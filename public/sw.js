const prefix='neon-survivor-'+self.registration.scope+'-';
const version=prefix+'v1';
const shell=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  const response=await fetch(shell,{cache:'reload'});
  if(!response.ok)throw Error('Shell unavailable');
  const html=await response.clone().text();
  const assets=[...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)].map(m=>new URL(m[1],shell).href);
  await cache.addAll(['./manifest.webmanifest','./icon-192.svg','./icon-512.svg',...assets]);
  await cache.put(shell,response);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    if(req.mode==='navigate'){
      try{
        const res=await fetch(req);
        if(res.ok){
          const html=await res.clone().text();
          const assets=[...html.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)].map(m=>new URL(m[1],shell).href);
          await Promise.all(assets.map(async url=>{if(!await cache.match(url))await cache.add(url)}));
          await cache.put(shell,res.clone());
        }
        return res;
      }catch{return (await cache.match(shell))||Response.error()}
    }
    const cached=await cache.match(req);
    if(cached)return cached;
    const res=await fetch(req);
    if(res.ok)await cache.put(req,res.clone());
    return res;
  })());
});