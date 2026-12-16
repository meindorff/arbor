(function(){
'use strict';
var B=document.body,C=B.dataset,L=C.lang==='en';
var T=L?{pw:'Password',go:'Enter',bad:'Wrong password',wait:'Opening…',old:'This browser is too old for the site. Please use a recent Chrome, Safari, Firefox or Edge.',forget:'forget the password on this device'}
       :{pw:'Пароль',go:'Войти',bad:'Неверный пароль',wait:'Открываю…',old:'Этот браузер слишком старый для сайта. Откройте его в свежем Chrome, Safari, Firefox или Edge.',forget:'забыть пароль на этом устройстве'};
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
function db(){return new Promise(function(res,rej){var r=indexedDB.open('arbor-gate',1);r.onupgradeneeded=function(){r.result.createObjectStore('k')};r.onsuccess=function(){res(r.result)};r.onerror=function(){rej(r.error)}})}
function idb(mode,fn){return db().then(function(d){return new Promise(function(res,rej){var t=d.transaction('k',mode),s=t.objectStore('k'),q=fn(s);t.oncomplete=function(){res(q&&q.result)};t.onerror=function(){rej(t.error)}})})}
var getK=function(){return idb('readonly',function(s){return s.get('site')}).catch(function(){return null})};
var putK=function(k){return idb('readwrite',function(s){return s.put(k,'site')})};
var delK=function(){return idb('readwrite',function(s){return s.delete('site')}).catch(function(){})};
function derive(pw){var e=new TextEncoder();return crypto.subtle.importKey('raw',e.encode(pw),'PBKDF2',false,['deriveKey']).then(function(m){return crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(C.salt),iterations:+C.iter,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['decrypt'])})}
function open(k){return fetch(C.bundle,{cache:'no-cache'}).then(function(r){if(!r.ok)throw new Error('net');return r.arrayBuffer()}).then(function(a){var u=new Uint8Array(a);return crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(0,12)},k,u.slice(12))}).then(function(p){return new Response(new Blob([p]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}).then(JSON.parse)}
function sw(){if(!('serviceWorker' in navigator))return Promise.resolve();return navigator.serviceWorker.register(C.sw,{scope:C.scope}).then(function(){return navigator.serviceWorker.ready}).then(function(){if(navigator.serviceWorker.controller)return;return new Promise(function(r){navigator.serviceWorker.addEventListener('controllerchange',r,{once:true});setTimeout(r,4000)})})}
function render(bd){var pg=bd.pages[C.fn];document.title=pg.title;B.className='';B.removeAttribute('data-bundle');B.dataset.page=pg.page;B.innerHTML=pg.body;
  pg.scripts.forEach(function(n){var s=document.createElement('script');s.textContent=bd.files[n];B.appendChild(s)});
  var ls=document.getElementById('langsw');if(ls){var a=document.createElement('a');a.href='#';a.textContent=T.forget;a.className='gforget';a.addEventListener('click',function(e){e.preventDefault();delK().then(function(){location.reload()})});ls.parentNode.insertBefore(a,ls.nextSibling)}}
function form(){var f=document.getElementById('gform'),i=document.getElementById('gpw'),m=document.getElementById('gmsg'),b=document.getElementById('gbtn');
  i.placeholder=T.pw;b.textContent=T.go;document.getElementById('gate').hidden=false;i.focus();
  f.addEventListener('submit',function(e){e.preventDefault();if(!i.value)return;b.disabled=true;m.textContent=T.wait;var key;
    derive(i.value).then(function(k){key=k;return open(k)}).then(function(bd){return putK(key).catch(function(){}).then(sw).then(function(){render(bd)})})
    .catch(function(x){b.disabled=false;m.textContent=T.bad;i.select()})})}
if(!window.crypto||!crypto.subtle||!window.DecompressionStream||!window.indexedDB){document.getElementById('gmsg').textContent=T.old;document.getElementById('gate').hidden=false;return}
getK().then(function(k){if(!k)return form();return open(k).then(function(bd){return sw().then(function(){render(bd)})}).catch(function(){return delK().then(form)})});
})();
