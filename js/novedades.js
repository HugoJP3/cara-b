// Qué ha cambiado, en una hoja. Sale una vez para quien ya usaba la app; después se abre desde el botón de estilo.
import {$,esc,ic,iso,ls,uno,salidas,inmersivo,cierraInm} from '../app.js';
const L=[['planes','Quiero hacer','En Planes, arriba: escribe «ir a tal sitio» y queda apuntado. Si pones «el sábado», le pone fecha.','quiero'],
 ['casa','Copia automática y cifrada','Pon una contraseña y cada semana se guarda sola en Descargas. En Discos, «Gustos, copias y datos».','respaldo'],
 ['cora','En grupo','En Hoy, junto a «Fuera»: cada uno dice lo que le gusta y salen discos para todos.','grupo'],
 ['cora','Una buena noticia','Cada día una, en Hoy. Y todas juntas en Prensa, justo al principio.','buenas'],
 ['cod','Tus discos más caros','En Discos, «Más caros»: repasa la estantería en Discogs y la ordena por precio.','caros'],
 ['planes','El tablón de prácticas, a mano','En el móvil estaba escondido al final de Hoy. Ahora va en Planes, arriba.','prac'],
 ['otro','Arriésgate','En «Fuera»: un disco de un estilo que casi no tienes, para salir de lo de siempre.','arr'],
 ['reto','¿Más o menos?','Un juego nuevo con lo que cuestan tus discos: adivina si el siguiente se vende más caro o más barato.','reto'],
 ['cod','Cuánto cuesta cada disco','En los cromos y en las fichas, con una clave gratis de Discogs que se queda en tu móvil.','precio'],
 ['letra','Letras','Desde el disco del día, desde la ficha de cualquier disco o buscando una canción. Muchas te siguen línea a línea mientras suena tu vinilo.','letras'],
 ['radio','Buscar una emisora','Por nombre, país o estilo. Y un temporizador para dormirte con ella.','radio'],
 ['cora','Me gusta y no me gusta','En «Fuera» y en Descubrir. Lo que te gusta va al disco duro; lo que no, no vuelve. Las dos cosas mueven las recomendaciones.','desc'],
 ['reto','Seis juegos de pensar','Los inventa el móvil cada día y todos tienen una sola solución. En los de ordenar ahora ves dónde pusiste cada cosa.','reto'],
 ['hoy','Tu mes, en medio minuto','A fin de mes sale solo un resumen: tus discos, tus juegos y el tiempo que hizo. No hay que escribir nada.','mes'],
 ['estilo','Carteles','Un póster de cualquier disco, con el suelo a juego con su portada. Está en su ficha.','cartel'],
 ['cod','Pasar tus datos sin archivos','El ordenador enseña unos códigos y el móvil los lee con la cámara.','trae'],
 ['ir','Compartir con Cara B','Desde Spotify, Shazam o YouTube: Compartir, Cara B, y el disco se guarda. Puede tardar un día en salir en el menú de Android.','']];
const VA={quiero:()=>{location.hash='planes';setTimeout(()=>$('ap-i')?.focus(),200)},respaldo:()=>import('./respaldo.js').then(m=>m.configura()).catch(()=>{}),grupo:()=>{location.hash='hoy';setTimeout(()=>document.querySelector('[data-grupo]')?.click(),80)},buenas:()=>{location.hash='hoy';setTimeout(()=>$('buena')?.scrollIntoView({block:'center'}),300)},prac:()=>{location.hash='practicas'},caros:()=>{location.hash='discos';setTimeout(()=>document.querySelector('[data-sub=caros]')?.click(),60)},arr:()=>{const b=document.createElement('button');b.dataset.arr=1;document.body.append(b);b.click();b.remove()},precio:()=>import('./precio.js').then(m=>m.abrePrecios('')),letras:()=>import('./letras.js').then(m=>m.abreLetras(null)),radio:()=>{location.hash='radio';import('./radio.js').then(m=>m.abreRadio()).then(()=>setTimeout(()=>$('r-bus')?.click(),700))},desc:()=>import('./descubre.js').then(m=>m.abreDescubre('')),reto:()=>{location.hash='reto'},mes:()=>import('./mes.js').then(m=>m.abreMes('')),cartel:()=>{const id=salidas()[iso()]?.[0];if(id&&uno(id))import('./cartel.js').then(m=>m.cartel(id))},trae:()=>import('./pasa.js').then(m=>m.trae())};
export function novedades(){ls.set('nov',16);inmersivo(`<div class="nov"><h1>Lo nuevo</h1><p>Lo último arriba:</p>${L.map(([i,t,x,k])=>k?`<button type="button" class="nov-i" data-nov="${k}">${ic(i)}<span><b>${esc(t)}</b>${esc(x)}</span></button>`:`<div class="nov-i">${ic(i)}<span><b>${esc(t)}</b>${esc(x)}</span></div>`).join('')}</div>`);
 document.querySelector('.nov').onclick=e=>{const b=e.target.closest('[data-nov]');if(!b)return;cierraInm();setTimeout(VA[b.dataset.nov],260)}}
