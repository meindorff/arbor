(function(){
'use strict';
var B=document.body,C=B.dataset,L=C.lang==='en';
var T=L?{pw:'Password',go:'Enter',bad:'Wrong password',wait:'Opening…',old:'This browser is too old for the site. Please use a recent Chrome, Safari, Firefox or Edge.',forget:'forget the password on this device',err:'Could not open the site'}
       :{pw:'Пароль',go:'Войти',bad:'Неверный пароль',wait:'Открываю…',old:'Этот браузер слишком старый для сайта. Откройте его в свежем Chrome, Safari, Firefox или Edge.',forget:'забыть пароль на этом устройстве',err:'Не удалось открыть сайт'};
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function db(){return new Promise(function(res,rej){var r=indexedDB.open('arbor-gate',1);r.onupgradeneeded=function(){r.result.createObjectStore('k')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function idb(mode,fn){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('k',mode),s=t.objectStore('k'),q=fn(s);t.oncomplete=function(){res(q&&q.result)};t.onerror=function(){rej(t.error)}})})}
var getK=function(){return idb('readonly',function(s){return s.get('site')}).catch(function(){return null})};
var putK=function(k){return idb('readwrite',function(s){return s.put(k,'site')})};
var delK=function(){return idb('readwrite',function(s){return s.delete('site')}).catch(function(){})};
function derive(pw){var e=new TextEncoder();return crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveKey']).then(function(m){return crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(C.salt),iterations:+C.iter,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['decrypt'])})}
function open(k){return fetch(C.bundle,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error('net');return r.arrayBuffer()}).then(function(a){var u=new Uint8Array(a);return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))}).then(function(p){return new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}).then(JSON.parse)}
function sw(){return Promise.race([sw0(),new Promise(function(r){setTimeout(r,6000)})])}
function sw0(){try{if(!('serviceWorker' in navigator))return Promise.resolve();return navigator.serviceWorker.register(C.sw,{scope:C.scope}).then(function(){return Promise.race([navigator.serviceWorker.ready,new Promise(function(r){setTimeout(r,4000)})])}).then(function(){if(navigator.serviceWorker.controller)return;return new Promise(function(r){navigator.serviceWorker.addEventListener('controllerchange',r,{once:true});setTimeout(r,3000)})}).catch(function(){})}catch(x){return Promise.resolve()}}
var RX=/\/img\/(p|doc|ph)\/[0-9a-f]+\.jpg(?:$|[?#])/,CACHE={};
function dec(k,u){if(!CACHE[u])CACHE[u]=fetch(u).then(function(r){return r.arrayBuffer()}).then(function(a){var b=new Uint8Array(a);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}).then(function(p){return URL.createObjectURL(new Blob([p],{type:'image/jpeg'}))});return CACHE[u]}
function fix(k,el){['src','href','xlink:href'].forEach(function(a){var v=el.getAttribute&&el.getAttribute(a);if(!v||v.indexOf('blob:')===0)return;var u=new URL(v,location.href).href;if(!RX.test(u))return;dec(k,u).then(function(b){if(el.getAttribute(a)===v)el.setAttribute(a,b)}).catch(function(){})})}
function watch(k){if(navigator.serviceWorker&&navigator.serviceWorker.controller)return;var scan=function(n){if(n.nodeType!==1)return;fix(k,n);n.querySelectorAll&&n.querySelectorAll('img,image,a').forEach(function(e){fix(k,e)})};
  new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='attributes')fix(k,m.target);else m.addedNodes.forEach(scan)})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href','xlink:href']});scan(document.body)}
function render(bd,k){var pg=bd.pages[C.fn];document.title=pg.title;B.className='';B.removeAttribute('data-bundle');B.dataset.page=pg.page;B.innerHTML=pg.body;
  watch(k);
  pg.scripts.forEach(function(n){var s=document.createElement('script');s.textContent=bd.files[n];B.appendChild(s)});
  var ls=document.getElementById('langsw');if(ls){var a=document.createElement('a');a.href='#';a.textContent=T.forget;a.className='gforget';a.addEventListener('click',function(e){e.preventDefault();delK().then(function(){location.reload()})});ls.parentNode.insertBefore(a,ls.nextSibling)}}
function form(){var f=document.getElementById('gform'),i=document.getElementById('gpw'),m=document.getElementById('gmsg'),b=document.getElementById('gbtn');
  i.placeholder=T.pw;b.textContent=T.go;document.getElementById('gate').hidden=false;i.focus();
  f.addEventListener('submit',function(e){e.preventDefault();if(!i.value)return;b.disabled=true;m.textContent=T.wait;var key;
    derive(i.value).then(function(k){key=k;return open(k)}).then(function(bd){return putK(key).catch(function(){}).then(function(){render(bd,key);sw()})})
    .catch(function(x){b.disabled=false;m.textContent=(x&&x.name==='OperationError')?T.bad:(T.err+(x&&x.message?' ('+x.message+')':''));i.select()})})}
if(!window.crypto||!crypto.subtle||!window.DecompressionStream||!window.indexedDB){document.getElementById('gmsg').textContent=T.old;document.getElementById('gate').hidden=false;return}
getK().then(function(k){if(!k)return form();return open(k).then(function(bd){render(bd,k);sw()}).catch(function(){return delK().then(form)})});
})();
