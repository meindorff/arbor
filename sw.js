/* Arbor genealogica: расшифровка картинок после входа. v1 */
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
function getKey(){return new Promise(function(res){var r=indexedDB.open('arbor-gate',1);r.onupgradeneeded=function(){r.result.createObjectStore('k')};r.onsuccess=function(){try{var q=r.result.transaction('k').objectStore('k').get('site');q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}}catch(x){res(null)}};r.onerror=function(){res(null)}})}
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);
  if(u.origin!==self.location.origin||!/\/img\/(p|doc|ph)\/[^\/]+\.jpg$/.test(u.pathname))return;
  e.respondWith(Promise.all([getKey(),fetch(e.request.url)]).then(function(a){var k=a[0],r=a[1];if(!k||!r.ok)return new Response('',{status:403});
    return r.arrayBuffer().then(function(buf){var b=new Uint8Array(buf);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}).then(function(p){return new Response(p,{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store'}})}).catch(function(){return new Response('',{status:403})})}))});
