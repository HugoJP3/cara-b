# Cara B

App personal de discos, planes y curiosidades. Sin IA, sin claves, sin cuentas de pago. Solo lee de internet.

## Opción A: en tu ordenador, sin GitHub
1. Ten instalado Python 3.9 o posterior.
2. En Windows, doble clic en **Abrir Cara B.bat**. En Mac o Linux, `python3 abrir.py`.
3. Se abre en `http://localhost:8765`. Carga `mis-discos.json` con **Cargar archivo**.

Mientras esté abierta, lee las webs cada seis horas. Nadie más puede entrar.

## Opción B: en el móvil, con GitHub Pages
**Ya la tienes puesta y quieres la versión nueva:** extrae el zip en una carpeta y haz doble clic en **Subir a GitHub.bat**. Sube los archivos, respeta los datos que ha ido guardando el robot y no toca tu lista. Luego, en el móvil, abre la app, ciérrala del todo y vuelve a abrirla. No se reinstala nada ni se pierden tus datos.

**Desde cero:**
1. Crea un repositorio vacío en GitHub (formato SHA-1, el normal). Con cuenta gratuita, Pages exige que sea público. La web será accesible para quien tenga la dirección, pero no contiene tu lista.
2. Desde esta carpeta:
   ```
   git init -b main
   git add .
   git commit -m "Cara B"
   git remote add origin https://github.com/TU_USUARIO/cara-b.git
   git push -u origin main
   ```
3. En **Settings > Pages > Source**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`. Guarda.
4. Cuando acabe la tarea en la pestaña **Actions**, abre `https://TU_USUARIO.github.io/cara-b/` en el móvil.
5. En Android: menú > Instalar aplicación. En iPhone: Compartir > Añadir a pantalla de inicio.

`mis-discos.json` está excluido del repositorio. No lo subas.

## Pasar tus datos de un sitio a otro
Discos > Gustos, copias y datos. En el que los tiene, **Llevar mis datos**; en el otro, **Traer mis datos**. Hay tres caminos y ninguno sale a internet:
- **Con la cámara:** uno enseña unos códigos en pantalla y el otro los lee. Es el que menos memoria gasta.
- **Pegando un código** de texto.
- **Con un archivo**, elegido o compartido desde WhatsApp, Drive o Archivos con el menú Compartir.

Al traer una copia puedes juntarla con lo que hay o sustituirlo, y deshacerlo si no era eso.

## De dónde sale cada cosa
| Parte | Fuente |
|---|---|
| Disco del día | Sorteo ponderado en tu dispositivo (función `peso` de `app.js`) |
| Fuera, Descubrir y Disco duro | Artistas parecidos de ListenBrainz y sus discos más votados en MusicBrainz. Cada «me gusta» y «no me gusta» sube o baja a ese artista y a los que se le parecen |
| Lo que falta | Discos más votados de tus artistas en MusicBrainz, menos los que tienes |
| Conexiones | Miembros y colaboraciones de MusicBrainz |
| Portadas | Cover Art Archive |
| Sonido del tocadiscos, portadas y «El trozo» | Fragmentos de 30 s y carátulas del buscador público de iTunes |
| Cielo de la portada | Posición del sol, la luna y 1.428 estrellas calculada en tu móvil; nubes y lluvia de Open-Meteo; olas de Open-Meteo Marine |
| El parte | Frases montadas con reglas (`js/parte.js`). La voz es la del propio móvil |
| Radio y su buscador | Directorio abierto Radio Browser, con copia semanal en `datos/radios.json` |
| Mapa y maqueta | OpenFreeMap; si falla, OpenStreetMap; si falla, el IGN |
| Rareza de los cromos | Lo escasos que son género, década y formato dentro de tu colección |
| La palabra | Palabra de cinco letras de un titular del día que esté en el diccionario |
| Cuatro cajones | Discos tuyos con un rasgo en común, comprobando que solo hay una solución por disco. Hay grupos por artista, año, década, estilo, músicos, forma del título y significado. Los de significado («sale un animal», «sale una ciudad») salen de WordNet, un diccionario que ordena las palabras por su sentido (`fijo/temas.json`): categorías y palabras las elige una regla general, sin mirar ninguna colección. Un disco usado descansa un mes si hay bastantes |
| Juegos de pensar | Los inventa el móvil cada día y comprueba que solo tienen una solución (`js/logica-gen.js`). En «Cara A, cara B», además, que se llega sin adivinar, y la pista explica el porqué |
| Arriésgate | Sorteo entre setenta estilos, con ventaja para los que menos tienes. El artista sale de las etiquetas de MusicBrainz y el disco, de los más votados ahí mismo (`js/arriesga.js`) |
| En grupo | Cada persona dice artistas, álbumes o canciones, o responde a diez artistas de las listas de iTunes en España. Se cruzan con los parecidos de ListenBrainz. Los nombres y gustos se quedan en el dispositivo (`js/grupo.js`) |
| Precios, «Más caros» y «¿Más o menos?» | Discogs, solo si pones tu clave personal gratuita en Discos > Gustos, copias y datos > Precios de Discogs. Se queda en tu dispositivo, no va en las copias. Se guarda qué edición es cada disco, pero no los precios |
| Letras | LRCLIB, una base abierta y sin clave que escriben sus usuarios. Se leen al momento y no se guardan |
| El resumen del mes | Lo que ya hay guardado en tu dispositivo: discos propuestos, votos, juegos y planes (`js/mes.js`). Sale el último día del mes y los cinco primeros del siguiente |
| El disco de tu año | Temperatura, lluvia y sol de cada día desde 1940, de Open-Meteo (ERA5) |
| La azotea | Imágenes hechas de antemano con Blender, una por cada luz del día (`escena/`). El sol, la luna y las nubes se colocan según el momento |
| El disco que no existe | Cadenas de Markov con las letras de tus títulos |
| Terremotos, estación espacial, foto y artículos del día | USGS, wheretheiss.at, Wikimedia y Wikipedia |
| Historia de un disco, efeméride y reto | Wikipedia |
| Cuánto rato tienes | Duración de caras y pistas en MusicBrainz |
| ¿Lo tengo ya? | Cámara del móvil (Chrome en Android) y códigos de barras de MusicBrainz |
| Género y año | Etiquetas y fechas de MusicBrainz, si no los pones tú |
| Ciencia y buenas noticias | RSS de El País Ciencia y Good News Network |
| Poema | Wikisource, categoría Poesías |
| Prensa | RSS o portada de cada periódico, con el icono que publica cada web |
| Planes y prácticas | Webs listadas en `recolector/fuentes.json` |
| Quiero hacer | Lo que apuntas tú, arriba en Planes (`js/apunta.js`). Se queda en el dispositivo y va en las copias |

## Mantenimiento
- **Actualizar en el ordenador**: cierra la ventana negra, copia los archivos nuevos encima y vuelve a abrir. Tus datos siguen en el navegador.
- **Versión nueva en el móvil**: entra sola al abrir la app; si ya la estabas usando, sale un botón «Cargarla».
- **Colores y movimiento**: botón de media luna en la portada. Por defecto los colores siguen al sol; Periódico y Hi-fi son fijos. «Menos movimiento» para el mar, los brillos y las transiciones, y se pone solo si queda poca batería.
- **Copia automática**: Discos > Gustos, copias y datos > Copia automática. Con una contraseña tuya, cada semana al abrir la app se guarda en Descargas un archivo cifrado (AES-256, clave derivada con PBKDF2). Si olvidas la contraseña no hay forma de abrirlo. Se recupera con Traer mis datos (`js/respaldo.js`).
- **Copia de seguridad**: Discos > Gustos, copias y datos > Llevar mis datos > Guardar copia. Tus discos, votos, cromos, notas y partidas viven solo en cada aparato: si borras los datos del navegador, se pierden.
- **Una fuente falla**: se ve en Prácticas > Estado de las fuentes. Las demás siguen.
- **Compartirla**: cada persona carga o escribe su lista y ajusta sus gustos. Las webs de planes y prácticas se cambian en `fuentes.json`.
- Si cambias archivos de la app, sube el número de `V` en `sw.js`.

## Por qué no hay que mantenerla
- La tarea de GitHub no usa ninguna acción de terceros: solo `git`, `python3` y `curl`. Guarda datos cada día y eso evita la pausa por inactividad.
- La app mira los datos en dos sitios, la web publicada y el repositorio, y usa los más recientes.
- Si un periódico cambia su canal, el lector busca el nuevo en la propia web del medio. Si no hay, lee los titulares de la portada. Si el periódico no deja entrar al robot, usa los titulares que publica Google Noticias.
- Las librerías van dentro (`lib/`, `fijo/`, `fuentes/`): nada se descarga de otros sitios para arrancar.
- Cada servicio externo puede desaparecer sin romper el resto: esa pieza lo dice o usa su repuesto. Los juegos de palabras, cajones y orden, los cromos, la estantería y el cielo funcionan sin ninguno.
- Lo que nadie puede prometer es que una web o servicio ajeno siga existiendo. Si muere y no hay repuesto, esa pieza se queda quieta.

## Seguridad
- **La app no tiene servidor, cuentas ni contraseñas.** No hay base de datos que robar. Lo tuyo no sale del aparato, salvo que tú lo compartas.
- **Una barrera del navegador** (Content-Security-Policy) impide ejecutar código que no venga con la app y hablar con webs que no estén en la lista de `index.html`.
- **Todo lo que llega de fuera se trata como texto.** Titulares, planes, nombres de emisoras y copias importadas se limpian antes de enseñarse. Una copia trucada no puede meter código ni enlaces que no sean https.
- **El robot lee las webs sin ninguna llave.** El paso que visita internet no puede escribir en el repositorio; el que escribe no visita nada y solo deja pasar datos revisados por `recolector/revisar.py`. La llave la crea GitHub para cada lectura y caduca al acabar.
- **El lector** solo abre webs públicas por http(s), no sigue desvíos a direcciones internas y solo entra en páginas de la misma web.
- **Lo que depende de ti:** verificación en dos pasos en GitHub, y no aceptar cambios (pull requests) de desconocidos. Quien entre en tu cuenta puede cambiar la web.

## Licencias
Tipografías Anybody, Figtree, Literata, Jost y VT323: SIL Open Font. Generador de códigos QR (qrcode-generator) y earcut: MIT e ISC. Estrellas de d3-celestial: BSD. Costas de Natural Earth: dominio público. Diccionario an-array-of-spanish-words: MIT. Temas de «Cuatro cajones»: WordNet 3.0, © 2006 Princeton University, y Multilingual Central Repository 3.0 (CC BY 3.0). Mapas: © OpenStreetMap. Tiempo: Open-Meteo.com (CC BY 4.0).
