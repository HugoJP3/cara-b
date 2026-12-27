// «Arriésgate»: un disco que no se parece a lo tuyo. Se sortea un estilo que casi no tengas, un artista que lo represente
// según MusicBrainz y su disco más escuchado según ListenBrainz. Tus gustos solo se miran para alejarse de ellos.
import {D,AJ,GEN,ls,iso,todos,sinArt,plural,graba,mbz,masOidos} from '../app.js';
import {pendientes} from './descubre.js';
/* etiqueta en MusicBrainz | cómo se dice | familia */
const E=`fado|fado|MU
bossa nova|bossa nova|MU
samba|samba|MU
mpb|música popular brasileña|MU
tropicália|tropicalismo|MU
cumbia|cumbia|MU
salsa|salsa|MU
son cubano|son cubano|MU
tango|tango|MU
afrobeat|afrobeat|MU
highlife|highlife|MU
soukous|rumba congoleña|MU
mbalax|mbalax|MU
ethio-jazz|jazz etíope|JZ
raï|raï|MU
qawwali|qawwali|MU
gamelan|gamelán|MU
klezmer|klezmer|MU
celtic|música celta|MU
reggae|reggae|MU
dub|dub|MU
rocksteady|rocksteady|MU
dancehall|dancehall|MU
city pop|city pop|PO
j-pop|pop japonés|PO
k-pop|pop coreano|PO
enka|enka|MU
chanson|chanson|CA
bluegrass|bluegrass|CA
country|country|CA
gospel|góspel|SF
delta blues|blues del Delta|SF
disco|música disco|SF
neo soul|neo soul|SF
free jazz|free jazz|JZ
cool jazz|cool jazz|JZ
hard bop|hard bop|JZ
gypsy jazz|jazz gitano|JZ
jazz fusion|jazz fusión|JZ
minimalism|minimalismo|CL
baroque|barroco|CL
opera|ópera|CL
choral|música coral|CL
medieval|música medieval|CL
musique concrète|música concreta|EL
ambient|ambient|EL
idm|IDM|EL
techno|techno|EL
house|house|EL
drum and bass|drum and bass|EL
trip hop|trip hop|EL
downtempo|downtempo|EL
synthwave|synthwave|EL
vaporwave|vaporwave|EL
chiptune|chiptune|EL
italo disco|italo disco|EL
drone|drone|EL
boom bap|boom bap|HH
trap|trap|HH
grime|grime|HH
jazz rap|jazz rap|HH
exotica|exótica|BS
krautrock|krautrock|PR
post-rock|post-rock|PR
shoegaze|shoegaze|PK
dream pop|dream pop|PK
black metal|black metal|HM
doom metal|doom metal|HM
new age|new age|EL
nuevo flamenco|nuevo flamenco|FL`.split('\n').map(l=>l.split('|'));
const echa=(L,w)=>{let t=0;const P=L.map(x=>t+=Math.max(0,w(x))),r=Math.random()*t;return L[P.findIndex(p=>p>r)]};
/* Si ListenBrainz no contesta, vale uno de sus discos de estudio. */
let sinLB=false;const suyos=async i=>{const j=await mbz(`release-group?artist=${i}&type=album&limit=40`);return(j['release-groups']||[]).filter(g=>g.id&&g.title&&!g['secondary-types']?.length).sort((a,b)=>String(a['first-release-date']||'9').localeCompare(String(b['first-release-date']||'9'))).map(g=>[g.id,g.title,parseInt(g['first-release-date'])||0,0])};
export async function arriesga(){sinLB=false;const T=todos().filter(d=>d.g),n=T.length,cu={};for(const d of T)cu[d.g]=(cu[d.g]||0)+1;const parte=g=>n?(cu[g]||0)/n:0,ult=ls.get('arr',[]),mios=new Set(todos().map(d=>sinArt(d.a)));
 let L=E.filter(e=>!AJ.evita?.includes(e[2])&&!ult.includes(e[0])&&parte(e[2])<.12);if(!L.length)L=E.filter(e=>!ult.includes(e[0]));
 for(let v=0;v<3&&L.length;v++){const e=echa(L,x=>1/(.03+parte(x[2])));L=L.filter(x=>x!==e);const[tag,nom,g]=e,j=await mbz('artist?limit=60&query='+encodeURIComponent(`tag:"${tag}"`)),peso=a=>(a.tags||[]).find(t=>String(t.name).toLowerCase()===tag)?.count||0;
  /* Lo representa mejor quien tiene más votos en ese estilo y no es más conocido por otro. */
  const cabal=a=>peso(a)/Math.max(1,...(a.tags||[]).map(t=>t.count||0));
  let A=(j.artists||[]).filter(a=>a.id&&a.name&&peso(a)>0&&cabal(a)>=.5&&!mios.has(sinArt(a.name))&&!D.vetos['ar-'+a.id]&&!/^various|\[/i.test(a.name)),mejor=null;
  for(let k=0;k<5&&A.length;k++){const a=echa(A,x=>peso(x)**1.3*cabal(x));A=A.filter(x=>x!==a);let M;try{if(sinLB)throw 0;M=await masOidos(a.id)}catch{sinLB=true;M=await suyos(a.id).catch(()=>[])}M=M.filter(x=>!D.vetos[x[0]]&&!D.mios['d'+x[0]]).slice(0,3);if(!M.length)continue;const r=echa(M,x=>x[3]+1);if(!mejor||r[3]>mejor.r[3])mejor={a,r};if(sinLB||mejor.r[3]>=40)break}
  if(!mejor)continue;const{a,r}=mejor,c=cu[g]||0;ls.set('arr',[tag,...ult].slice(0,24));
  const x={id:r[0],mbid:r[0],a:a.name,t:r[1],y:r[2]||undefined,g,f:'S',ar:a.id,arr:1,x:`Te toca ${nom}. ${n?c?`De tus ${n} discos, ${c===1?'solo uno es':`solo ${c} son`} de «${GEN[g]}».`:`No tienes ni un disco de «${GEN[g]}».`:''} Si te gusta, abre camino: mañana contará para lo demás.`,por:[`ha salido ${nom} en un sorteo donde ganan los estilos que menos tienes`,`${a.name} es de lo más representativo de ese estilo en MusicBrainz`,r[3]?`es de sus discos más oídos en ListenBrainz (${plural(r[3],'persona','personas')})`:'es uno de sus discos de estudio']};
  /* Se cuela justo en el sitio que se está enseñando. */
  const h=iso(),F=D.fuera?{...D.fuera,l:D.fuera.l.filter(q=>q.id!==x.id)}:{k:'',l:[]};D.fuera=F;const p=pendientes(),t=ls.get('n',{}),k=(t.f===h?t.n:0)%(p.length+1),i=p[k]?F.l.indexOf(p[k]):F.l.length;F.l.splice(i,0,x);if(F.k===h)ls.set('fuera',F);return x}
 return null}
