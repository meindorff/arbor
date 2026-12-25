(function(){
'use strict';
var B=document.body,C=B.dataset,L=C.lang==='en';
var T=L?{pw:'Password',go:'Enter',bad:'Wrong password',wait:'Opening…',old:'This browser is too old for the site. Please use a recent Chrome, Safari, Firefox or Edge.',out:'Sign out',forget:'Sign out and forget the site password on this device',err:'Could not open the site',net:'No connection to the site. Check the internet and try again.',diag:'The site opened with an error. Please send this line:',retry:'Retry'}
       :{pw:'Пароль',go:'Войти',bad:'Неверный пароль',wait:'Открываю…',old:'Этот браузер слишком старый для сайта. Откройте его в свежем Chrome, Safari, Firefox или Edge.',out:'Выйти',forget:'Выйти и забыть пароль сайта на этом устройстве',err:'Не удалось открыть сайт',net:'Нет связи с сайтом. Проверьте интернет и попробуйте ещё раз.',diag:'Сайт открылся с ошибкой. Пришлите, пожалуйста, эту строку:',retry:'Повторить'};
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
function dec(k,u){if(!CACHE[u])CACHE[u]=fetch(u.split('#')[0]+(u.indexOf('?')<0?'?raw':'&raw')).then(function(r){return r.arrayBuffer()}).then(function(a){var b=new Uint8Array(a);return crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12))}).then(function(p){return URL.createObjectURL(new Blob([p],{type:'image/jpeg'}))});return CACHE[u]}
function fix(k,el){['src','href','xlink:href'].forEach(function(a){var v=el.getAttribute&&el.getAttribute(a);if(!v||v.indexOf('blob:')===0)return;var u=new URL(v,location.href).href;if(!RX.test(u))return;dec(k,u).then(function(b){if(el.getAttribute(a)===v)el.setAttribute(a,b)}).catch(function(){})})}
function watch(k){document.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='IMG')fix(k,t)},true);if(navigator.serviceWorker&&navigator.serviceWorker.controller)return;var scan=function(n){if(n.nodeType!==1)return;fix(k,n);n.querySelectorAll&&n.querySelectorAll('img,image,a').forEach(function(e){fix(k,e)})};
  new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==='attributes')fix(k,m.target);else m.addedNodes.forEach(scan)})}).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','href','xlink:href']});scan(document.body)}
// --- диагностика: любая ошибка после ввода пароля видна на странице, а не теряется
var DIAG=[],LIVE=false;
function fail(where,x){try{var m=String(x&&(x.message||x)||'?');if(x&&x.line)m+=' :'+x.line;var ln='['+where+'] '+m;if(DIAG.indexOf(ln)>=0||DIAG.length>=4)return;DIAG.push(ln);
  var d=document.getElementById('gdiag');if(!d){d=document.createElement('div');d.id='gdiag';d.setAttribute('role','alert');d.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:99999;background:#000;color:#fff;font:13px/1.45 system-ui,-apple-system,sans-serif;padding:10px 14px;white-space:pre-wrap;word-break:break-word';document.documentElement.appendChild(d)}
  d.textContent=T.diag+'\n'+DIAG.join('\n')+'\n'+navigator.userAgent.replace(/^Mozilla\/5\.0 /,'')}catch(e){}}
window.addEventListener('error',function(e){if(!LIVE)return;if(!e.message||(e.message==='Script error.'&&!e.filename))return;if(e.filename&&e.filename.indexOf(location.origin)!==0&&e.filename.indexOf('blob:')!==0)return;fail('script',e.message+' '+(e.lineno||'')+':'+(e.colno||''))});
function out(){return delK().then(function(){try{if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){if(r.scope.indexOf(new URL(C.scope,location.href).href)===0)r.unregister()})}).catch(function(){})}catch(e){}location.reload()})}
// выполнить расшифрованный скрипт: обычно строчным <script>; если строчные скрипты запрещены (блокировщик, политика браузера) — через blob-адрес
var INLINE=null;
function inl(code){var s=document.createElement('script');s.textContent=code;B.appendChild(s)}
function viaBlob(code){return new Promise(function(res,rej){var u=URL.createObjectURL(new Blob([code],{type:'text/javascript'})),s=document.createElement('script');s.onload=function(){URL.revokeObjectURL(u);res()};s.onerror=function(){URL.revokeObjectURL(u);rej(new Error('blob script blocked'))};s.src=u;B.appendChild(s)})}
var SN=0;
function viaSW(code){return sw().then(function(){var c=navigator.serviceWorker&&navigator.serviceWorker.controller;if(!c)throw new Error('scripts are blocked in this browser');
  var id='s'+(++SN)+Date.now();c.postMessage({arborJs:id,code:code});
  return new Promise(function(res,rej){var s=document.createElement('script');s.onload=function(){res()};s.onerror=function(){rej(new Error('scripts are blocked in this browser'))};s.src=new URL(C.scope,location.href).href+'__js/'+id+'.js';B.appendChild(s)})})}
function exec(code){if(INLINE===null){window.__gp=0;try{inl('window.__gp=1')}catch(e){}INLINE=window.__gp===1?'inline':'blob'}
  if(INLINE==='inline'){inl(code);return Promise.resolve()}
  if(INLINE==='blob')return viaBlob(code).catch(function(){INLINE='sw';return viaSW(code)});
  return viaSW(code)}
function render(bd,k){var pg=bd.pages[C.fn];if(!pg)throw new Error('no page '+C.fn);LIVE=true;
  document.title=pg.title;B.className='';B.removeAttribute('data-bundle');B.dataset.page=pg.page;B.innerHTML=pg.body;
  // 1. скрипты сайта по очереди; ошибка одного не мешает остальному
  var p=Promise.resolve();
  pg.scripts.forEach(function(n){p=p.then(function(){if(bd.files[n]==null)throw new Error('missing '+n);return exec(bd.files[n])}).catch(function(x){fail(n,x)})});
  return p.then(function(){
    if(!window.ARBOR_READY)fail('app','did not start ('+INLINE+')');
    // 2. картинки (если service worker ещё не управляет страницей)
    try{watch(k)}catch(x){fail('img',x)}
    // 3. «Выйти» в строке ссылок подвала
    try{var bar=document.querySelector('.ftlinks')||(document.getElementById('langsw')||{}).parentNode;if(bar){var a=document.createElement('a');a.href='#';a.textContent=T.out;a.title=T.forget;a.className='gout';a.addEventListener('click',function(e){e.preventDefault();out()});bar.appendChild(a)}}catch(x){fail('out',x)}})}
function show(bd,k){var p;try{p=render(bd,k)}catch(x){fail('render',x);p=Promise.resolve()}return p.catch(function(x){fail('render',x)}).then(sw)}
function netmsg(m,again){m.textContent=T.net+' ';var r=document.createElement('button');r.type='button';r.textContent=T.retry;r.style.cssText='font:inherit;text-decoration:underline;border:0;background:none;color:inherit;cursor:pointer;padding:0';r.addEventListener('click',again);m.appendChild(r)}
function form(){var f=document.getElementById('gform'),i=document.getElementById('gpw'),m=document.getElementById('gmsg'),b=document.getElementById('gbtn');
  i.placeholder=T.pw;b.textContent=T.go;document.getElementById('gate').hidden=false;f.hidden=false;if(m.firstElementChild)m.textContent='';try{i.focus()}catch(e){}
  if(f.dataset.on)return;f.dataset.on=1;
  f.addEventListener('submit',function(e){e.preventDefault();if(!i.value||b.disabled)return;b.disabled=true;m.textContent=T.wait;var key;
    derive(i.value).then(function(k){key=k;return open(k)}).then(function(bd){return putK(key).catch(function(){}).then(function(){show(bd,key)})})
    .catch(function(x){b.disabled=false;if(x&&x.name==='OperationError'){m.textContent=T.bad;i.select()}else if(x&&x.message==='net'||x instanceof TypeError){m.textContent=T.net}else{m.textContent=T.err+(x&&x.message?' ('+x.message+')':'')}})})}
function start(){getK().then(function(k){if(!k)return form();
  return open(k).then(function(bd){show(bd,k)},function(x){
    // ключ не подошёл (сайт пересобран с другим паролем) — спросить пароль; нет сети — ключ не трогать
    if(x&&x.name==='OperationError')return delK().then(form);
    document.getElementById('gate').hidden=false;document.getElementById('gform').hidden=true;netmsg(document.getElementById('gmsg'),function(){document.getElementById('gmsg').textContent=T.wait;start()})})}).catch(function(x){try{form()}catch(e){}})}
if(!window.crypto||!crypto.subtle||!window.DecompressionStream||!window.indexedDB){document.getElementById('gmsg').textContent=T.old;document.getElementById('gate').hidden=false;return}
start();
})();
