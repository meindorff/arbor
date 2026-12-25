/* Arbor genealogica: расшифровка картинок после входа; запасная подача скриптов сайта. v2 */
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(self.clients.claim())});
function getKey(){return new Promise(function(res){var r=indexedDB.open('arbor-gate',1);r.onupgradeneeded=function(){r.result.createObjectStore('k')};r.onsuccess=function(){try{var q=r.result.transaction('k').objectStore('k').get('site');q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}}catch(x){res(null)}};r.onerror=function(){res(null)}})}
var JS={};
self.addEventListener('message',function(e){var d=e.data;if(d&&d.arborJs&&typeof d.code==='string'){JS[d.arborJs]=d.code}});
function waitJs(id,n){return JS[id]!=null||n<=0?Promise.resolve(JS[id]):new Promise(function(r){setTimeout(r,100)}).then(function(){return waitJs(id,n-1)})}
self.addEventListener('fetch',function(e){var u=new URL(e.request.url);
  var mj=u.origin===self.location.origin&&/\/__js\/([A-Za-z0-9]+)\.js$/.exec(u.pathname);
  if(mj){e.respondWith(waitJs(mj[1],30).then(function(c){var code=c;delete JS[mj[1]];return code==null?new Response('',{status:404}):new Response(code,{headers:{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'}})}));return}
  if(u.origin!==self.location.origin||!/\/img\/(p|doc|ph)\/[^\/]+\.jpg$/.test(u.pathname)||u.search.indexOf('raw')>=0)return;
  e.respondWith(Promise.all([getKey(),fetch(e.request.url)]).then(function(a){var k=a[0],r=a[1];if(!k||!r.ok)return new Response('',{status:403});
    return r.arrayBuffer().then(function(buf){var b=new Uint8Array(buf);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}).then(function(p){return new Response(p,{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store'}})}).catch(function(){return new Response('',{status:403})})}))});
