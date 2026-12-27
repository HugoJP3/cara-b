// Tus discos más caros: repasa la estantería en Discogs, de uno en uno y sin pasar de su límite, y los va ordenando según llegan.
// Los precios viven solo en memoria. Entre un día y otro se recuerda qué edición es cada disco y cuáles iban arriba, para mirar esos primero.
import {$,esc,ls,AJ,todos,uno,funda,plural,F,decir} from '../app.js';
import {conPrecio,hayClave,precio,sabe,euros,edicion} from './precio.js';
const TOPE=48,duerme=ms=>new Promise(r=>setTimeout(r,ms)),LI=new Map;
let va=false,luz=null,aviso='',fmt='',mas=30,rel=0;
const son=()=>todos().filter(conPrecio),deF=d=>!fmt||(fmt==='CD'?d.f==='CD':d.f!=='CD'),seVe=()=>!!$('s-caros')?.offsetParent;
const enciende=()=>{if(va&&!document.hidden)navigator.wakeLock?.request('screen').then(l=>va?luz=l:l.release()).catch(()=>{})};
document.addEventListener('visibilitychange',enciende);
/* Cada disco ya reconocido cuesta una consulta; uno nuevo, entre dos y cuatro. */
const minutos=L=>Math.max(1,Math.ceil(L.reduce((n,d)=>n+(edicion(d)?1:2.5),0)/TOPE));

async function repasa(){if(va)return;va=true;aviso='';mas=30;enciende();pinta();
 const antes=new Map(ls.get('caros',[]).map((id,i)=>[id,i])),L=son().filter(d=>!sabe(d)).sort((a,b)=>deF(b)-deF(a)||(antes.get(String(a.id))??999)-(antes.get(String(b.id))??999)||!!edicion(b)-!!edicion(a));
 for(const d of L){let k=0;while(va){try{await precio(d,TOPE);aviso='';break}catch(e){
   if(/^40[13]$/.test(e.message)){va=false;aviso='Discogs ya no acepta tu clave. Cámbiala en «Precios de Discogs», al final de esta página.'}
   else if(!navigator.onLine){aviso='Sin conexión. Sigo en cuanto vuelva.';luego();await duerme(4000)}
   else if(e.message==='tope')await duerme(1500);
   else if(++k>9){va=false;aviso='Discogs no responde. Lo que ves se queda mientras no cierres la app; dale a seguir en un rato.'}
   else{aviso='Discogs pide un respiro. Sigo en unos segundos.';luego();await duerme(8000)}}}
  if(!va)break;luego()}
 const acabado=va;va=false;luz?.release().catch(()=>{});luz=null;const R=orden(son());if(R.length>9)ls.set('caros',R.slice(0,40).map(d=>String(d.id)));
 if(acabado)decir('Listo: tus discos, del más caro al más barato.');clearTimeout(rel);rel=0;pinta()}
const orden=L=>L.filter(d=>sabe(d)?.r?.v>0).sort((a,b)=>sabe(b).r.v-sabe(a).r.v);
function luego(){rel||=setTimeout(()=>{rel=0;pinta()},900)}

const nota=d=>F(d,'s')?'Al tuyo le falta el disco':/[dDm]/.test(d.e||'')?'El tuyo está tocado':F(d,'?')?'Sin identificar del todo':'';
function fila(d,r){const k=r.id+'|'+r.v,v=LI.get(String(d.id));if(v?.k===k)return v.li;const li=document.createElement('li');li.innerHTML=`<button type="button" class="mini" data-ver="${esc(d.id)}">${funda(d,1)}<span><b>${esc(d.t)}</b>${esc(d.a)}${nota(d)?`<small>${nota(d)}</small>`:''}</span></button><span><strong>${euros(r.v,r.m)}</strong><small><a target="_blank" rel="noopener" href="https://www.discogs.com/release/${r.id}">Data provided by Discogs.</a></small></span>`;LI.set(String(d.id),{k,li});return li}

export function pinta(){const E=$('s-caros');if(!E||E.hidden)return;
 if(!hayClave()||!AJ.linea){LI.clear();E.innerHTML=hayClave()?'<p>Tienes apagadas las consultas de música. Se encienden en «Mis gustos».</p>':'<p>Repasa tu estantería en Discogs y la ordena de más caro a más barato. Hace falta una clave gratis, que se queda en tu móvil.</p><div class="row"><button type="button" class="main" data-precios="">Poner la clave</button></div>';return}
 if(!$('ca-l')){LI.clear();E.innerHTML='<div class="segmento" id="ca-f" role="group" aria-label="Formato"><button type="button" data-caf="">Todos</button><button type="button" data-caf="V">Vinilos</button><button type="button" data-caf="CD">CD</button></div><p id="ca-t" class="ca-t"></p><p class="s" id="ca-x"></p><progress id="ca-p" aria-label="Discos mirados"></progress><div class="row"><button type="button" id="ca-b" class="main"></button></div><p class="s" id="ca-e" role="status"></p><ol id="ca-l" class="mm-l ca-l"></ol><button type="button" id="ca-m">Ver más</button>';
  E.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.caf!==undefined){fmt=b.dataset.caf;mas=30;pinta()}else if(b.id==='ca-b'){if(va){va=false;pinta()}else repasa()}else if(b.id==='ca-m'){mas+=60;pinta()}}}
 const T=son().filter(deF),H=T.filter(d=>sabe(d)),Q=T.filter(d=>!sabe(d)),R=orden(T),nadie=H.filter(d=>sabe(d).r&&!(sabe(d).r.v>0)).length,no=H.filter(d=>!sabe(d).r).length,mon=sabe(R[0]||{})?.r.m,suma=R.reduce((n,d)=>n+(sabe(d).r.m===mon?sabe(d).r.v:0),0);
 E.querySelectorAll('[data-caf]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.caf===fmt));
 $('ca-t').hidden=!R.length;$('ca-t').innerHTML=R.length?`<b>${euros(suma,mon)}</b> ${Q.length?'por ahora, entre':'entre'} ${plural(R.length,'disco','discos')}`:'';
 $('ca-x').textContent=R.length?`Suma la copia más barata a la venta de cada uno, sin mirar cómo está la tuya. Lo que te darían por ellos es menos.${nadie?` ${plural(nadie,'disco que ahora no vende nadie','discos que ahora no vende nadie')}.`:''}${no?` ${no} sin encontrar.`:''}`:'Se miran de uno en uno, porque Discogs limita las consultas. Van saliendo ordenados según llegan, así que no hace falta esperar al final.';
 const p=$('ca-p');p.hidden=!va&&(!H.length||!Q.length);p.max=T.length||1;p.value=H.length;
 const b=$('ca-b'),todo=son().filter(d=>!sabe(d));b.hidden=!va&&!todo.length;b.className=va?'':'main';b.textContent=va?'Parar':`${H.length?'Seguir':'Mirar precios'} (unos ${minutos(todo)} min)`;
 $('ca-e').textContent=aviso||(va?`${H.length} de ${T.length}. La pantalla se queda encendida; puedes usar otras partes de la app.`:!R.length&&!Object.keys(ls.get('ediciones',{})).length?'La primera vez es la larga. Luego ya sabe qué edición es cada disco y empieza por los que iban arriba.':'');
 const l=$('ca-l'),ver=R.slice(0,mas);ver.forEach((d,i)=>{const li=fila(d,sabe(d).r);if(l.children[i]!==li)l.insertBefore(li,l.children[i]||null)});while(l.children.length>ver.length)l.lastChild.remove();$('ca-m').hidden=R.length<=mas}
