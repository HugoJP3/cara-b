// Guarda la app entera para que abra al instante y sin conexión. Se renueva sola cuando cambia este archivo.
const V='cara-b-20',PORT='portadas-2',ENT='entrada';
const BASE=['./','index.html','app.js','estilos.css','manifest.webmanifest','cara-192.png','cara-512.png','insignia.png',
 ...['base','cielo','sonido','camara','escena','radio','gl','mapa','maqueta','cromos','juegos','logica','logica-gen','parte','sorpresa','pasa','descubre','ano','mes','letras','precio','caros','arriesga','grupo','respaldo','apunta','cartel','novedades'].map(f=>`js/${f}.js`),'lib/earcut.js','lib/qr.js',
 'fijo/cielo.json','fijo/temas.json','fijo/palabras.txt','fijo/tierra.webp','escena/pc.webp',
 ...['noche','umbral','oro1','dia','tarde','oro2'].flatMap(l=>['fondo','mesa','disco','brazo','brazo0','eje','sombra','sombra0'].map(k=>`escena/${l}-${k}.webp`)),
 ...['anybody','figtree-400','figtree-600','literata-400','literata-700','jost-400','jost-600','vt323'].map(f=>`fuentes/${f}.woff2`)];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('message',e=>{if(e.data==='ya')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^(cara-b-|portadas-)/.test(x)&&x!==V&&x!==PORT).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));

let nP=-1;async function portada(r){const c=await caches.open(PORT),y=await c.match(r.url);if(y)return y;try{const x=await fetch(r.url,{mode:'cors',credentials:'omit'});if(x.ok){await c.put(r.url,x.clone());if(nP<0)nP=(await c.keys()).length;else nP++;if(nP>900){const k=await c.keys();await Promise.all(k.slice(0,150).map(z=>c.delete(z)));nP=k.length-150}}return x}catch{return fetch(r)}}
/* Compartir > Cara B: lo que llega se queda en este dispositivo y la app lo abre. Nunca sale a la red. */
async function recibe(r){let o={};try{const f=await r.formData(),a=f.get('f'),t=k=>String(f.get(k)||'').slice(0,2000);if(a&&a.size&&a.size<12e6)o={a:await a.text()};else o={t:t('t'),x:t('x'),u:t('u')}}catch{o={mal:1}}const c=await caches.open(ENT);await c.put('entrada',new Response(JSON.stringify(o),{headers:{'content-type':'application/json'}}));return Response.redirect('./?llega=1#discos',303)}
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method==='POST'&&u.origin===location.origin&&u.pathname.endsWith('/compartir'))return e.respondWith(recibe(r));if(r.method!=='GET')return;
 if(u.hostname==='coverartarchive.org'||u.hostname.endsWith('.mzstatic.com'))return e.respondWith(portada(r));if(u.origin!==location.origin)return;const k=u.origin+u.pathname;
 // Los datos: primero la red y, si tarda o falla, lo último guardado. La app: lo guardado, siempre de la misma versión.
 if(u.pathname.includes('/datos/'))return e.respondWith((async()=>{const c=await caches.open(V);try{const x=await fetch(r,{signal:AbortSignal.timeout(9000)});if(x.ok)c.put(k,x.clone());return x}catch(x){const g=await c.match(k);if(g)return g;throw x}})());
 e.respondWith((async()=>{const c=await caches.open(V),g=await c.match(r.mode==='navigate'?'index.html':k);if(g)return g;const x=await fetch(r);if(x.ok&&x.type==='basic')c.put(k,x.clone());return x})())});

/* Aviso diario: el texto lo dejó escrito la propia app la última vez que se abrió. */
const bd=()=>new Promise((ok,ko)=>{const q=indexedDB.open('cara-b',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)}),lee=(b,k)=>new Promise(ok=>{const q=b.transaction('k').objectStore('k').get(k);q.onsuccess=()=>ok(q.result);q.onerror=()=>ok(null)}),pon=(b,k,v)=>new Promise(ok=>{const t=b.transaction('k','readwrite');t.objectStore('k').put(v,k);t.oncomplete=t.onerror=()=>ok()});
async function aviso(){const d=new Date,h=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,b=await bd(),[A,ab,ya]=await Promise.all([lee(b,'avisos'),lee(b,'abierta'),lee(b,'avisado')]),n=A?.[h];if(!n||ab===h||ya===h)return;await pon(b,'avisado',h);const s=d.getHours()<9||d.getHours()>21;return self.registration.showNotification(String(n.t).slice(0,120),{body:String(n.b||'').slice(0,240),icon:'cara-192.png',badge:'insignia.png',tag:'dia',silent:s,data:/^[a-z]+$/.test(n.u)?n.u:'hoy'})}
self.addEventListener('periodicsync',e=>{if(e.tag==='dia')e.waitUntil(aviso())});
self.addEventListener('notificationclick',e=>{e.notification.close();const u='./#'+(e.notification.data||'hoy');e.waitUntil(self.clients.matchAll({type:'window'}).then(L=>L[0]?L[0].focus().then(c=>c.navigate?c.navigate(u):c):self.clients.openWindow(u)))});
