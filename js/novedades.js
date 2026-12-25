// Qué ha cambiado, en una hoja. Sale una vez para quien ya usaba la app; después se abre desde el botón de estilo.
import {$,esc,ic,iso,ls,uno,salidas,inmersivo,cierraInm} from '../app.js';
const L=[['radio','Buscar una emisora','Por nombre, país o estilo. Y un temporizador para dormirte con ella.','radio'],
 ['cora','Me gusta y no me gusta','En «Fuera» y en Descubrir. Lo que te gusta va al disco duro; lo que no, no vuelve. Las dos cosas mueven las recomendaciones.','desc'],
 ['reto','Seis juegos de pensar','Los inventa el móvil cada día y todos tienen una sola solución. En los de ordenar ahora ves dónde pusiste cada cosa.','reto'],
 ['luna','Estudiar por caras','La aguja tarda 25 minutos en cruzar el disco. Luego le das la vuelta y descansas. También sirve de reloj de mesa.','mesa'],
 ['hoy','El disco de tu año','Un surco por cada día, con el tiempo que hizo. Se puede escuchar, y hay discos desde 1940.','ano'],
 ['estilo','Carteles','Un póster de cualquier disco, con el suelo a juego con su portada. Está en su ficha.','cartel'],
 ['cod','Pasar tus datos sin archivos','El ordenador enseña unos códigos y el móvil los lee con la cámara.','trae'],
 ['ir','Compartir con Cara B','Desde Spotify, Shazam o YouTube: Compartir, Cara B, y el disco se guarda. Puede tardar un día en salir en el menú de Android.','']];
const VA={radio:()=>{location.hash='radio';import('./radio.js').then(m=>m.abreRadio()).then(()=>setTimeout(()=>$('r-bus')?.click(),700))},desc:()=>import('./descubre.js').then(m=>m.abreDescubre('')),reto:()=>{location.hash='reto'},mesa:()=>import('./mesa.js').then(m=>m.abreMesa()),ano:()=>import('./ano.js').then(m=>m.abreAno()),cartel:()=>{const id=salidas()[iso()]?.[0];if(id&&uno(id))import('./cartel.js').then(m=>m.cartel(id))},trae:()=>import('./pasa.js').then(m=>m.trae())};
export function novedades(){ls.set('nov',9);inmersivo(`<div class="nov"><h1>Lo nuevo</h1><p>La azotea se ha rehecho entera: se ve mejor y le cuesta mucho menos al móvil. Y además:</p>${L.map(([i,t,x,k])=>k?`<button type="button" class="nov-i" data-nov="${k}">${ic(i)}<span><b>${esc(t)}</b>${esc(x)}</span></button>`:`<div class="nov-i">${ic(i)}<span><b>${esc(t)}</b>${esc(x)}</span></div>`).join('')}</div>`);
 document.querySelector('.nov').onclick=e=>{const b=e.target.closest('[data-nov]');if(!b)return;cierraInm();setTimeout(VA[b.dataset.nov],260)}}
