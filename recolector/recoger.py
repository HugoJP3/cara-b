#!/usr/bin/env python3
"""Recolector de Cara B. Solo LEE webs públicas (peticiones GET) y deja JSON en datos/.
Sin dependencias, sin claves y sin IA. Si una fuente falla, conserva lo último que dio."""
import concurrent.futures as cf, datetime as dt, html, json, math, pathlib, re, sys, threading, time, unicodedata, urllib.error
from email.utils import parsedate_to_datetime
import urllib.request, urllib.parse, xml.etree.ElementTree as ET
from collections import Counter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DATOS = RAIZ / 'datos'
try:
    from zoneinfo import ZoneInfo
    AHORA = dt.datetime.now(ZoneInfo('Europe/Madrid'))
except Exception: AHORA = dt.datetime.now()  # Windows sin tzdata: vale la hora del equipo
if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf8', errors='replace')
HOY = AHORA.date()
UA = 'Mozilla/5.0 (compatible; CaraB/1.0; lector personal, dos visitas al dia)'
F = json.loads((RAIZ / 'recolector/fuentes.json').read_text('utf8'))
estado = {}


def leer(nombre, defecto):
    try: return json.loads((DATOS / nombre).read_text('utf8'))
    except Exception: return defecto

def escribir(nombre, obj):
    tmp = DATOS / (nombre + '.tmp')
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=1), 'utf8'); tmp.replace(DATOS / nombre)

def publica(u):
    """Solo webs públicas por http(s): ni archivos del equipo, ni direcciones internas, ni puertos raros."""
    try: p = urllib.parse.urlsplit(u); h = (p.hostname or '').lower(); puerto = p.port
    except ValueError: return False
    return p.scheme in ('http', 'https') and puerto in (None, 80, 443) and not p.username and '.' in h and not re.fullmatch(r'[\d.]+|.*:.*', h) and not re.search(r'\.(local|localhost|internal|lan|home|arpa)\.?$', h)

class Desvios(urllib.request.HTTPRedirectHandler):
    """Si una web manda a otra, la segunda tiene que cumplir lo mismo."""
    max_redirections = 6
    def redirect_request(self, q, fp, code, msg, hs, nueva):
        if not publica(nueva): raise urllib.error.URLError('desvío no permitido')
        return super().redirect_request(q, fp, code, msg, hs, nueva)
abrir = urllib.request.build_opener(Desvios).open

def propia(u, base):
    """¿Es de la misma web? Así ninguna página puede mandar al lector a otro sitio."""
    a, b = (re.sub(r'^www\.', '', (urllib.parse.urlsplit(x).hostname or '').lower()) for x in (u, base))
    return bool(a and b) and (a == b or a.endswith('.' + b))

PAUSA = 0.4  # segundos entre dos peticiones a la misma web
_turnos, _ultima, _freno, _llave = {}, {}, {}, threading.Lock()

def crudo(url, tope=4_000_000):
    """GET educado: a cada web se le pide de una en una y, si dice 'demasiadas', se espera lo que pida."""
    if not publica(url): raise ValueError('dirección no permitida')
    web = urllib.parse.urlsplit(url).hostname
    with _llave: turno = _turnos.setdefault(web, threading.Lock())
    with turno:
        for i in range(4):
            time.sleep(max(0, _ultima.get(web, 0) + _freno.get(web, PAUSA) - time.monotonic()))
            try:
                q = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9'})
                with abrir(q, timeout=25) as x: return x.read(tope), x.headers.get_content_charset()
            except urllib.error.HTTPError as e:
                if e.code not in (429, 500, 502, 503) or i == 3: raise
                if e.code == 429: _freno[web] = 2.0  # se ha quejado: el resto del día, más despacio
                pide = e.headers.get('Retry-After') or ''
                time.sleep(min(int(pide), 30) if pide.isdigit() else min(8 * 2 ** i, 30))
            except Exception:
                if i: raise
                time.sleep(3)
            finally: _ultima[web] = time.monotonic()

def get(url):
    b, c = crudo(url)
    if not c:
        m = re.search(rb'(?:charset|encoding)=["\']?([\w-]+)', b[:1500]); c = m[1].decode() if m else 'utf8'
    return b if b.lstrip()[:5] == b'<?xml' else b.decode(c, 'replace').encode('utf8')

def limpio(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', html.unescape(s or '')))).strip()
def plano(s): return unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode().lower()
def seguro(u):
    """Solo enlaces https a una web con nombre, y sin espacios, comillas ni signos que rompan una página."""
    u = u.strip() if isinstance(u, str) else ''; u = 'https://' + u[7:] if u.startswith('http://') else u
    return re.sub(r'[\s"\'<>`\\\x00-\x1f]', lambda m: urllib.parse.quote(m[0], safe=''), u) if len(u) < 1500 and re.match(r'https://[^/\s@?#"\'<>]+\.[a-z0-9-]{2,}([/:?#]|$)', u, re.I) else ''
def ident(*p): return re.sub(r'[^a-z0-9]+', '-', plano(' '.join(p))).strip('-')[:90]

def foto(*x):
    """Primera dirección de imagen que haya, venga como texto, lista u objeto. Solo se guarda la dirección, no la foto."""
    for o in x:
        if isinstance(o, (list, tuple)): o = foto(*o)
        elif isinstance(o, dict): o = foto(o.get('url'), o.get('contentUrl'), o.get('@id'))
        o = seguro(html.unescape(o).strip()) if isinstance(o, str) else ''
        if o and len(o) < 700 and not re.search(r'\s|["\'<>]|\.svg|/pixel|1x1', o): return o
    return ''
def og(t):
    for m in re.findall(r'<meta\b[^>]*>', t, re.I):
        if re.search(r'["\'](?:og:image|twitter:image)["\']', m, re.I):
            c = re.search(r'content=["\']([^"\']+)', m, re.I)
            if c and foto(c[1]): return foto(c[1])
    return ''

def rss(b):
    out = []
    if re.search(rb'<!(ENTITY|DOCTYPE[^>]*\[)', b[:20_000], re.I): raise ValueError('RSS con definiciones raras: no se abre')
    for n in ET.fromstring(b).iter():
        if n.tag.rsplit('}', 1)[-1] in ('item', 'entry'):
            d = {}; fotos = []
            for h in n.iter():
                k = h.tag.rsplit('}', 1)[-1]; a = h.get('url')
                if a and (k == 'thumbnail' or k in ('content', 'enclosure') and ('image' in (h.get('type') or h.get('medium') or '') or re.search(r'\.(jpe?g|png|webp)', a, re.I))):
                    w = int(h.get('width')) if (h.get('width') or '').isdigit() else 0; fotos.append((abs(w - 700) if w else 900, a))
            for h in n:
                k = h.tag.rsplit('}', 1)[-1]
                v = h.get('href') if k == 'link' and h.get('href') else ''.join(h.itertext())
                d.setdefault(k, (v or '').strip())
            d['_i'] = foto(*[a for _, a in sorted(fotos, key=lambda x: x[0])], *re.findall(r'<img[^>]+src=["\']([^"\']+)', html.unescape(d.get('encoded', '') + d.get('content', '') + d.get('description', ''))))
            out.append(d)
    return out

def jsonld(txt):
    """Eventos schema.org incrustados en la página."""
    out = []
    def andar(o):
        if isinstance(o, list): [andar(x) for x in o]
        elif isinstance(o, dict):
            t = o.get('@type', '')
            if o.get('name') and o.get('startDate') and any('Event' in x or 'Festival' in x for x in (t if isinstance(t, list) else [t or 'Event'])): out.append(o)
            for v in o.values():
                if isinstance(v, (dict, list)): andar(v)
    for m in re.finditer(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', txt, re.S | re.I):
        try: andar(json.loads(m[1].strip(), strict=False))
        except Exception: pass
    return out

def primero(x): return x[0] if isinstance(x, list) and x else x if not isinstance(x, list) else {}

def zona(lugar, defecto):
    p = plano(lugar)
    for z, claves in F['zonas'].items():
        if any(re.search(r'\b' + re.escape(c) + r'\b', p) for c in claves): return z
    return defecto

MESES = {m: i + 1 for i, m in enumerate('enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split())}
def fecha(s):
    m = re.match(r'(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?', str(s or ''))
    if not m: return None, None
    try: dt.date(int(m[1]), int(m[2]), int(m[3]))
    except ValueError: return None, None
    h = f'{m[4]}:{m[5]}' if m[4] and f'{m[4]}{m[5]}' != '0000' else None
    return f'{m[1]}-{m[2]}-{m[3]}', h

def plan(o, s, base):
    f, h = fecha(o.get('startDate')); f2, _ = fecha(o.get('endDate'))
    if not f: return None
    l = primero(o.get('location') or {}); l = {'name': l} if isinstance(l, str) else l or {}
    ad = l.get('address') or {}; loc = ad if isinstance(ad, str) else ' '.join(str(ad.get(k) or '') for k in ('addressLocality', 'addressRegion'))
    of = primero(o.get('offers') or {}) or {}; pr = of.get('lowPrice') or of.get('price')
    u = o.get('url') or base; u = primero(u) if isinstance(u, list) else u
    t = limpio(str(o['name'])); lug = limpio(str(l.get('name') or ''))
    r = dict(id=ident(t, f), t=t[:140], f=f, l=lug[:90], z=zona(lug + ' ' + loc, s.get('zona', 'Provincia')), u=seguro(urllib.parse.urljoin(base, str(u))), s=s['n'])
    i = foto(o.get('image'), o.get('thumbnailUrl')); ge = primero(l.get('geo') or {}) or {}
    try:
        la, lo = round(float(ge['latitude']), 5), round(float(ge['longitude']), 5)
        if abs(la) > 1 and abs(lo) < 180: r['g'] = [la, lo]
    except (KeyError, TypeError, ValueError): pass
    if i: r['i'] = i
    if h and h not in s.get('relleno', ()): r['h'] = h  # las horas de relleno de la web no se dan por buenas
    if f2 and f2 > f: r['h2'] = f2
    try:
        pr = float(str(pr).replace(',', '.')); r['p'] = 'gratis' if pr == 0 else f'desde {pr:.2f} €'.replace('.', ',').replace(',00', '')
    except (TypeError, ValueError): pass
    return r

FICHAS = {}      # páginas de eventos ya leídas: {url: {"k": día, "e": [planes]}}
PARCIALES = {}   # fuentes a las que les han quedado fichas por leer
TIEMPO = 75      # segundos que se le dedican a cada fuente; lo que falte, en la siguiente lectura

def fichas(s, urls, extraer):
    """Cada ficha se lee una vez y se repasa cada 7-11 días, para no pedir siempre las mismas."""
    out, falta, fin = [], 0, time.monotonic() + TIEMPO
    urls = list(dict.fromkeys(urls))[:s.get('max', 25)]
    def vale(a):
        c = FICHAS.get(a); return c and c.get('v') == 2 and (HOY - dt.date.fromisoformat(c['k'])).days < 7 + sum(map(ord, a)) % 5
    for a in sorted(urls, key=lambda a: a in FICHAS):
        if not vale(a):
            if time.monotonic() < fin:
                try: 
                    t = get(a).decode('utf8', 'replace'); e = [x for x in extraer(a, t) if x]; g = og(t) if len(e) == 1 else ''
                    for x in e:
                        if g and not x.get('i'): x['i'] = g
                    FICHAS[a] = dict(k=HOY.isoformat(), v=2, e=e)
                except Exception: pass
            else: falta += 1
        out += FICHAS.get(a, {}).get('e', [])
    if falta: PARCIALES[s['n']] = falta
    return out

def f_jsonld(s):
    urls, out, seguir = [], [], []
    if '{mes}' in s['u']:
        M = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
        for i in range(4):
            y, m = divmod(HOY.year * 12 + HOY.month - 1 + i, 12); urls.append(s['u'].replace('{mes}', M[m]).replace('{anio}', str(y)))
    elif '{anio}' in s['u']: urls = [s['u'].replace('{anio}', str(HOY.year + i)) for i in (0, 1)]
    else: urls = [s['u']]
    urls = [u + (('&' if '?' in u else '?') + f'page={i}' if i > 1 else '') for u in urls for i in range(1, s.get('paginas', 1) + 1)]
    fallos = []
    for u in urls:
        try: txt = get(u).decode('utf8', 'replace')
        except Exception as e: fallos.append(e); continue
        out += [plan(o, s, u) for o in jsonld(txt)]
        if s.get('pasar'): urls += [a for a in dict.fromkeys(urllib.parse.urljoin(u, html.unescape(x)) for x in re.findall(r'href=["\']([^"\'#]+)', txt)) if a not in urls and propia(a, u) and re.search(s['pasar'], a)][:max(0, 8 - len(urls))]
        if s.get('seguir'):
            seguir += [a for a in (urllib.parse.urljoin(u, html.unescape(x)) for x in re.findall(r'href=["\']([^"\'#]+)', txt)) if propia(a, u) and re.search(s['seguir'], a)]
    if seguir: out += fichas(s, seguir, lambda a, t: [plan(o, s, a) for o in jsonld(t)])
    if len(fallos) == len(urls): raise fallos[0]
    out = [x for x in out if x]
    if not out: raise ValueError('sin eventos legibles; puede haber cambiado la página')
    return out

MENUDAS = set('a al con de del e el en la las lo los o para por sin su un una y'.split())
def voz(t):
    """«HIPNOSIS DE COMEDIA» -> «Hipnosis de Comedia»: los títulos gritados, en voz normal."""
    if sum(c.islower() for c in t) * 2 > sum(c.isupper() for c in t): return t
    def una(m):
        p = m[0].lower()
        if m.start() and (p in MENUDAS or len(p) < 3 and t[m.start() - 1] in "'’"): return p
        return m[0] if not re.search('[aeiouáéíóúü]', p) else p[0].upper() + p[1:]
    return re.sub(r'[^\W\d_]+', una, t)

def escrita(t):
    """Primera fecha escrita con letra: «26 DICIEMBRE 2026», «16 Ene 2027», «3 de enero de 2027»."""
    m = re.search(r'\b(\d{1,2}) (?:de )?(' + '|'.join(MESES) + r'|ene|feb|mar|abr|may|jun|jul|ago|sept?|oct|nov|dic)\b\.? (?:de |del )?(20\d\d)', plano(t))
    try: return dt.date(int(m[3]), next(n for k, n in MESES.items() if k.startswith(m[2][:3])), int(m[1])).isoformat()
    except (TypeError, ValueError): return None

def f_tarjetas(s):
    """Listas de tarjetas (título, sala, fecha escrita, hora, precio y foto) sin tener que abrir cada ficha."""
    out = []; vistas = 0
    for c in re.split(s['corte'], get(s['u']).decode('utf8', 'replace'))[1:]:
        c = c[:20_000]; vistas += 1; todo = limpio(c.partition('>')[2]); f = escrita(todo)
        a = next((x for x in re.findall(r'(?:href|data-url)=["\']([^"\'#]+)', c) if re.search(s['enlace'], x)), None)
        n = re.search(r'<h([1-5])\b[^>]*>(.*?)</h\1>', c, re.S | re.I); n = limpio(n[2]) if n else ''
        if not a or not n or not f: continue
        h = re.search(r'\b([012]?\d)[:.]([0-5]\d)\s*h', todo, re.I)
        t = re.sub(r'\s*[-–|(]*\s*(?:\ba las? )?\b[012]?\d[:.][0-5]\d\s*h(?:oras|rs)?\b\.?\)?', '', n, flags=re.I); t = re.sub(r'\s*[-–|]\s*\d{1,2} (?:de )?(?:' + '|'.join(MESES) + r')\s*$', '', t, flags=re.I)
        l = s.get('lugar') or next((x for x in (limpio(y) for y in re.findall(r'<p\b[^>]*>(.*?)</p>', c, re.S | re.I)) if x and not re.search(r'\d{4}|€', x)), '')
        e = re.search(r'(\d+)(?:[.,](\d\d))?\s*€', todo); i = re.search(r'<img\b[^>]*?\bsrc=["\']([^"\']+)', c)
        r = dict(id=ident(t, f, h[0] if h else ''), t=voz(t).strip(' -–|')[:140], f=f, l=l[:90], z=zona(l, s['zona']), u=seguro(urllib.parse.urljoin(s['u'], html.unescape(a))), s=s['n'])
        if h: r['h'] = f'{int(h[1]):02d}:{h[2]}'
        if e: r['p'] = 'gratis' if int(e[1]) + int(e[2] or 0) == 0 else f"desde {e[1]}{',' + e[2] if e[2] not in (None, '00') else ''} €"
        if i and foto(i[1]): r['i'] = foto(i[1])
        out.append(r)
    if not vistas or not out: raise ValueError('sin tarjetas legibles; puede haber cambiado la página')
    return out

def f_agenda_alicante(s):
    # En la agenda de Alicante, «San Juan» es la playa, que es un barrio suyo, o la fiesta. Nunca el pueblo.
    out = []; suya = lambda z: 'Alicante' if z == 'San Juan' else z
    for i in rss(get(s['u'])):
        d = html.unescape(i.get('description', '')); fs = re.findall(r'content=["\'](\d{4}-\d\d-\d\dT\d\d:\d\d)', d)
        if not fs or re.search(s.get('fuera', '$^'), i['title'], re.I): continue
        f, h = fecha(fs[0]); f2, _ = fecha(fs[-1]); t = limpio(i['title'])
        if f2 and (dt.date.fromisoformat(f2) - dt.date.fromisoformat(f)).days > 300: continue
        r = dict(id=ident(t, f), t=t[:140], f=f, z=suya(zona(limpio(d), 'Alicante')), u=seguro(i.get('link', '')), s=s['n'])
        if i.get('_i'): r['i'] = i['_i']
        if h: r['h'] = h
        if f2 and f2 > f: r['h2'] = f2
        out.append(r)
    return out

def plazo(txt, pub):
    """Última fecha de la primera frase que habla de plazo o inscripción."""
    for fr in re.split(r'(?<=[.;])\s+|\n', txt):
        if not re.search(r'plazo|inscripci|inscribir|solicitud', fr, re.I): continue
        fs = []
        for d, m, y in re.findall(r'(\d{1,2})(?: de)? (' + '|'.join(MESES) + r')(?: (?:de |del )?(\d{4}))?', fr, re.I):
            y = int(y) if y else pub.year
            try: f = dt.date(y, MESES[m.lower()], int(d))
            except ValueError: continue
            if f < pub and not re.search(r'\d{4}', fr): f = f.replace(year=y + 1)
            fs.append(f)
        if fs and max(fs) >= pub: return max(fs).isoformat()
    return None

def ayuda(txt):
    m = re.search(r'\d[\d.]*(?:,\d+)?\s?(?:€|euros)\s*(?:brutos\s*)?(?:mensuales|al mes|/\s?mes)?', txt)
    return m[0].strip() if m and re.search('mes|mensual', txt[m.start():m.end() + 25]) else None

INTERES = re.compile(F['interes'], re.I)

def f_gipe(s):
    t = re.sub(r'<(script|style)\b.*?</\1>', ' ', get(s['u']).decode('utf8', 'replace'), flags=re.S | re.I)
    t = html.unescape(re.sub(r'<[^>]+>', '\n', t)); t = re.sub(r'[ \t\xa0]+', ' ', t); t = re.sub(r'\s*\n\s*', '\n', t)
    out = []; marcas = list(re.finditer(r'Fecha de publicaci[oó]n:?\s*(\d\d)-(\d\d)-(\d{4})', t))
    for i, m in enumerate(marcas):
        tit = [x for x in t[:m.start()].strip().split('\n') if x.strip()][-1].strip()
        c = t[m.end():marcas[i + 1].start() if i + 1 < len(marcas) else m.end() + 700]
        campo = lambda k: (lambda x: re.sub(r'\s+', ' ', x[1]).strip() if x else '')(re.search(k + r':?\s*(.+?)(?=\n?(?:Tipo|Referencia|Ubicaci[oó]n|Empresa)\b|\n|$)', c, re.S))
        ref = re.search(r'Referencia:?\s*(\d+)', c)
        if not ref: continue
        if not INTERES.search(tit): continue
        emp = campo('Empresa')
        out.append(dict(id='gipe-' + ref[1], t=tit[:140], e=(emp.title() if emp.isupper() else emp) or 'Empresa sin indicar', l=campo(r'Ubicaci[oó]n') or 'Sin indicar', pub=f'{m[3]}-{m[2]}-{m[1]}', x=f'Referencia {ref[1]}', u=s['u'] + '?idOferta=' + ref[1], s=s['n']))
    if not marcas: raise ValueError('la página ha cambiado de formato')
    return out

def f_ua(s):
    t = get(s['u']).decode('utf8', 'replace'); out = []; n = 0
    for m in re.finditer(r'<a\b[^>]*href=["\']([^"\']*boua[^"\']*/acuerdo/(\d+))["\'][^>]*>(.*?)</a>(.{0,250})', t, re.S | re.I):
        n += 1; tit = limpio(m[3]); d = re.search(r'(\d\d)/(\d\d)/(\d{4})', limpio(m[3] + ' ' + m[4]))
        if not d or not re.search(r'pr[aá]cticas|simulaci[oó]n empresarial', tit, re.I) or not INTERES.search(tit): continue
        pub = f'{d[3]}-{d[2]}-{d[1]}'
        if (HOY - dt.date.fromisoformat(pub)).days > 45: continue
        if not propia(seguro(m[1]), 'https://ua.es/'): continue
        r = dict(id='boua-' + m[2], t=tit[:200], e='Universidad de Alicante', pub=pub, u=seguro(m[1]), s=s['n'])
        try:
            c = limpio(re.sub(r'<(script|style)\b.*?</\1>', ' ', get(r['u']).decode('utf8', 'replace'), flags=re.S | re.I))
            lim = plazo(c, dt.date.fromisoformat(pub)); eu = ayuda(c)
            if lim: r['lim'] = lim
            if eu: r['eu'] = eu
        except Exception: pass
        out.append(r)
    if not n: raise ValueError('la página ha cambiado de formato')
    return out

def f_ua_rss(s):
    out = []
    for i in rss(get(s['u'])):
        t, x = limpio(i.get('title')), limpio(i.get('description'))
        try: pub = parsedate_to_datetime(i['pubDate']).date()
        except Exception: continue
        lim = plazo(x + '. ' + t, pub)
        if (HOY - pub).days > 60 and not (lim and lim >= HOY.isoformat()): continue
        r = dict(id='ua-' + ident(t)[:60], t=t[:200], e='Universidad de Alicante', pub=pub.isoformat(), x=x[:320], u=seguro(i.get('link', '')), s=s['n'])
        if lim: r['lim'] = lim
        out.append(r)
    return out

def f_portada(s):
    """Para diarios sin RSS: titulares enlazados dentro de h1, h2 o h3."""
    out, vis = [], set(); base = urllib.parse.urlsplit(s['u']).hostname.replace('www.', '')
    for h in re.findall(r'<h[123][^>]*>(.*?)</h[123]>', get(s['u']).decode('utf8', 'replace'), re.S | re.I):
        m = re.search(r'<a\b[^>]*href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', h, re.S | re.I)
        if not m: continue
        u, t = seguro(urllib.parse.urljoin(s['u'], html.unescape(m[1]))), limpio(m[2])
        if len(t) > 25 and u not in vis and (urllib.parse.urlsplit(u).hostname or '').endswith(base): vis.add(u); out.append(dict(m=s['n'], t=t[:180], u=u, x=''))
    if not out: raise ValueError('sin titulares legibles')
    return out[:40]

def f_ferias(s):
    out = []
    for i in rss(get(s['u'])):
        t = limpio(i.get('title'))
        if re.search(r'feria.{0,25}empleo|jornada.{0,25}empleo|marat[oó]n.{0,25}empleo|talento', t, re.I):
            out.append(dict(t=t[:140], x=limpio(i.get('description'))[:220], u=seguro(i.get('link', '')), s=s['n']))
    return out[:5]

def f_noticias(s):
    out = []
    for i in rss(get(s['u']))[:40]:
        u, t = seguro(i.get('link') or i.get('guid', '')), limpio(i.get('title'))
        if not u or not t or re.search(r'(^|\.)abc\.es$', urllib.parse.urlsplit(u).hostname or ''): continue  # El ABC no entra. Norma de la casa.
        out.append(dict(m=s['n'], t=t[:180], u=u, x=limpio(i.get('description') or i.get('summary'))[:200], **({'i': i['_i']} if i.get('_i') else {})))
    return out

VACIAS = set('a al ante con contra de del desde el en entre es esta este esto ha han hasta la las lo los mas me no nos o para pero por que quien se segun ser si sin sobre su sus tras un una uno y ya como cuando donde muy todo todos dia hoy ano anos nuevo nueva dice hace asi directo ultima hora espana espanol espanola gobierno primer primera dos tres'.split())
def palabras(t): return {w for w in re.findall(r'[a-z0-9]{3,}', plano(t)) if w not in VACIAS}

def agrupar(notas):
    """Junta titulares de medios distintos que hablan de lo mismo, por palabras raras en común."""
    P = [palabras(n['t']) for n in notas]; df = Counter(w for p in P for w in p); N = max(len(P), 2)
    idf = lambda w: math.log(N / df[w]) + .3; grupos = []
    for i in range(len(notas)):
        mejor = None
        for g in grupos:
            if notas[i]['m'] in {notas[j]['m'] for j in g}: continue
            sc = max((sum(map(idf, P[i] & P[j])) / (min(sum(map(idf, P[i])), sum(map(idf, P[j]))) or 1) if len(P[i] & P[j]) > 1 else 0) for j in g)
            if sc > .34 and (not mejor or sc > mejor[0]): mejor = (sc, g)
        mejor[1].append(i) if mejor else grupos.append([i])
    grupos.sort(key=lambda g: (-len(g), min(g)))
    out = []
    for g in [g for g in grupos if len(g) > 1][:4]:
        out.append(dict(medios=[{k: notas[j][k] for k in 'mtui' if k in notas[j]} for j in g][:5]))
    return out

def imagen(b):
    for firma, ext in ((b'\x89PNG', 'png'), (b'\xff\xd8\xff', 'jpg'), (b'\x00\x00\x01\x00', 'ico'), (b'GIF8', 'gif')):
        if b.startswith(firma): return ext
    return 'webp' if b[:4] == b'RIFF' and b[8:12] == b'WEBP' else None

def iconos(fuentes):
    """El icono que cada diario publica para los móviles. Se baja una vez y luego se reutiliza."""
    d = DATOS / 'iconos'; d.mkdir(exist_ok=True); out = {}
    def uno(s):
        k = ident(s['n']); ya = next(iter(sorted(d.glob(k + '.*'))), None)
        if ya: return s['n'], ya.name
        web = s.get('web', s['u']); cand = []
        try:
            for t in re.findall(r'<link\b[^>]*>', get(web).decode('utf8', 'replace'), re.I):
                rel = re.search(r'rel=["\']?([^"\'>]+)', t, re.I); h = re.search(r'href=["\']?([^"\'\s>]+)', t, re.I); z = re.search(r'sizes=["\']?(\d+)', t, re.I)
                if rel and h and 'icon' in rel[1].lower() and 'mask' not in rel[1].lower(): cand.append((('apple' in rel[1].lower()) * 1000 + min(int(z[1]) if z else 0, 256), urllib.parse.urljoin(web, html.unescape(h[1]))))
        except Exception: pass
        cand = [u for _, u in sorted(cand, reverse=True)][:4] + [urllib.parse.urljoin(web, x) for x in ('/apple-touch-icon.png', '/favicon.ico')] + ['https://www.google.com/s2/favicons?sz=128&domain=' + urllib.parse.quote(urllib.parse.urlsplit(web).hostname or '')]
        for u in dict.fromkeys(cand):
            try: b, _ = crudo(u, 300_001)
            except Exception: continue
            ext = imagen(b)
            if ext and 100 < len(b) <= 300_000: (d / f'{k}.{ext}').write_bytes(b); return s['n'], f'{k}.{ext}'
        return s['n'], None
    with cf.ThreadPoolExecutor(6) as ex:
        for n, f in ex.map(uno, fuentes):
            if f: out[n] = 'datos/iconos/' + f
    return out

TIPOS = dict(jsonld=f_jsonld, tarjetas=f_tarjetas, agenda_alicante=f_agenda_alicante, gipe=f_gipe, ua=f_ua, ferias=f_ferias, ua_rss=f_ua_rss, portada=f_portada, noticias=f_noticias)

# ---------- Repararse solo ----------
REPARADAS = {}   # {fuente: dirección nueva encontrada en su propia web}
def candidatas(s):
    """Los canales RSS que anuncia la web del medio y las direcciones habituales."""
    web = s.get('web', s['u']); out = []
    try:
        for t in re.findall(r'<link\b[^>]*>', get(web).decode('utf8', 'replace'), re.I):
            h = re.search(r'href=["\']([^"\']+)', t, re.I)
            if h and re.search(r'application/(rss|atom)\+xml', t, re.I) and not re.search('comment', t, re.I): out.append(urllib.parse.urljoin(web, html.unescape(h[1])))
    except Exception: pass
    return list(dict.fromkeys(out[:6] + [urllib.parse.urljoin(web, x) for x in ('/rss', '/feed/', '/rss.xml', '/rss/portada.xml', '/rss/home.xml')]))

def minimo(r, n, error):
    if len(r) < n: raise error
    return r

def por_buscador(s):
    """Último recurso si un diario cierra la puerta al robot: sus titulares del día según el RSS público de Google Noticias."""
    web = re.sub(r'^www\.', '', urllib.parse.urlsplit(s.get('web', s['u'])).hostname); out = []
    for i in rss(get(f'https://news.google.com/rss/search?q=site:{web}+when:1d&hl=es&gl=ES&ceid=ES:es')):
        t = re.sub(r'\s+[-–|]\s+[^-–|]{2,40}$', '', limpio(i.get('title'))); u = seguro(i.get('link', ''))
        try: k = parsedate_to_datetime(i['pubDate']).timestamp()
        except Exception: k = 0
        if len(t) > 30 and u and not re.search(r'(^|\.)abc\.es$', web): out.append((k, dict(m=s['n'], t=t[:180], u=u, x='')))
    return [x for _, x in sorted(out, key=lambda x: -x[0])[:40]]

def leer_fuente(s):
    f = TIPOS[s['tipo']]; nueva = REPARADAS.get(s['n']); primera = None
    try: return f(s)
    except Exception as e: primera = e
    if s['tipo'] == 'portada': return minimo(por_buscador(s), 5, primera)
    if s['tipo'] not in ('noticias', 'ua_rss', 'ferias'): raise primera
    for u in ([nueva] if nueva else []) + candidatas(s):
        if u == s['u']: continue
        try:
            r = f({**s, 'u': u})
            if len(r) >= (5 if s['tipo'] == 'noticias' else 1): REPARADAS[s['n']] = u; print('reparada', s['n'], '->', u, flush=True); return r
        except Exception: continue
    if s['tipo'] == 'noticias':
        for otra in (lambda: f_portada({**s, 'u': s.get('web', s['u'])}), lambda: por_buscador(s)):
            try: return minimo(otra(), 5, primera)
            except Exception: continue
    raise primera

# ---------- Situar los planes en el mapa ----------
def cerca(a, b): return math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * math.cos(math.radians(a[0])))
GENERICO = set('sala teatro auditorio auditori club plaza calle avenida centro cultura casa recinto cultural municipal palacio palau hotel cafe bar parque museo iglesia live rock alicante alacant valencia madrid playa juan joan sant vicente provincia'.split())
def es_ese(lugar, nombre):
    """El mapa contesta siempre algo, aunque sea otro sitio: ha de compartir al menos una palabra propia."""
    t = [w for w in re.findall(r'[a-z0-9]{3,}', plano(lugar)) if w not in GENERICO]
    return not t or any(re.search(r'\b' + w, plano(nombre)) for w in t)
def situar(planes):
    """Busca cada sala una vez en OpenStreetMap y recuerda dónde está. Una petición por segundo, como piden."""
    L = leer('lugares.json', {}); Z = F['centros']; _freno['nominatim.openstreetmap.org'] = 1.1; n = 0; fin = time.monotonic() + 100
    for p in planes:
        c = Z.get(p.get('z')) or Z['Alicante']
        if p.get('g') and not p.get('ga') and cerca(p['g'], c['g']) < c['r']: continue
        k = plano(p.get('l', '')).strip() + '|' + p.get('z', ''); x = L.get(k)
        if p.get('l') and (x is None or x.get('v') != 2 or (not x.get('g') and (HOY - dt.date.fromisoformat(x['k'])).days > 45)) and n < 60 and time.monotonic() < fin:
            g = None; n += 1; q = urllib.parse.quote(f"{p['l']}, {c['n']}")
            for u, saca in ((f'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=es&q={q}', lambda j: ([float(j[0]['lat']), float(j[0]['lon'])], j[0].get('display_name', ''))), (f"https://photon.komoot.io/api/?limit=1&lat={c['g'][0]}&lon={c['g'][1]}&q={q}", lambda j: (j['features'][0]['geometry']['coordinates'][::-1], ' '.join(str(v) for v in j['features'][0].get('properties', {}).values())))):
                try: g, nom = saca(json.loads(get(u)))
                except Exception: g = None; continue
                if g and cerca(g, c['g']) < c['r'] and es_ese(p['l'], nom): break
                g = None
            x = L[k] = dict(k=HOY.isoformat(), v=2, g=[round(v, 5) for v in g] if g else None)
        p.pop('ga', None)
        if x and x.get('g') and cerca(x['g'], c['g']) < c['r']: p['g'] = x['g']
        else: p['g'] = c['g']; p['ga'] = 1
    escribir('lugares.json', L)

def radios():
    """Copia semanal del directorio de emisoras, por si algún día no responde al móvil."""
    v = leer('radios.json', {})
    if v.get('l') and (HOY - dt.date.fromisoformat(v['act'][:10])).days < 7: return
    for h in ('all', 'de1', 'fi1', 'nl1', 'at1'):
        try: j = json.loads(get(f'https://{h}.api.radio-browser.info/json/stations/search?has_geo_info=true&is_https=true&hidebroken=true&order=clickcount&reverse=true&limit=1500'))
        except Exception: continue
        l, vis = [], set()
        for s in j:
            u = s.get('url_resolved') or ''; n = limpio(s.get('name'))[:60]
            try: la, lo = round(float(s['geo_lat']), 2), round(float(s['geo_long']), 2)
            except (KeyError, TypeError, ValueError): continue
            if not u.startswith('https://') or s.get('hls') or re.search(r'\.(m3u8?|pls)(\?|$)', u, re.I) or not n or u in vis or abs(la) >= 85 or not (la or lo): continue
            vis.add(u); l.append([n, u, la, lo, s.get('countrycode') or '', (s.get('state') or '')[:30], ', '.join((s.get('tags') or '').split(',')[:2])[:36], int(s.get('clickcount') or 0)])
        if len(l) > 100: escribir('radios.json', dict(act=AHORA.strftime('%Y-%m-%dT%H:%M'), l=l[:900])); return

def lanzar(grupo):
    res = {}
    def una(s):
        try: r = leer_fuente(s); return s, r, None
        except Exception as e: return s, None, f'{type(e).__name__}: {e}'[:160]
    with cf.ThreadPoolExecutor(6) as ex:
        for tarea in cf.as_completed([ex.submit(una, s) for s in F[grupo]]):
            s, r, e = tarea.result(); falta = PARCIALES.get(s['n'])
            ant = ESTADO_ANT.get(s['n'], {})
            estado[s['n']] = dict(grupo=grupo, ok=r is not None, n=len(r) if r is not None else 0, bien=HOY.isoformat() if r is not None else ant.get('bien'), u=s.get('web', s['u']), **({'error': e} if e else {}))
            print(('bien ' if r is not None else 'FALLA'), s['n'], len(r) if r is not None else e, f'(faltan {falta} fichas, para la próxima)' if falta else '', flush=True); res[s['n']] = r
    return {s['n']: res[s['n']] for s in F[grupo]}

def fundir(nuevo, viejo, vale):
    """Datos nuevos; de lo que ha fallado se conserva lo anterior aún vigente."""
    out = {}
    for x in viejo:
        if vale(x) and (nuevo.get(x.get('s')) is None or x.get('s') in PARCIALES): out[x['id']] = x
    for xs in nuevo.values():
        for x in xs or []:
            if vale(x) and x.get('u'): out.setdefault(x['id'], x)
    return list(out.values())

def main():
    sello = AHORA.strftime('%Y-%m-%dT%H:%M'); hoy = HOY.isoformat(); lim = (HOY + dt.timedelta(days=400)).isoformat()
    REPARADAS.update(leer('reparadas.json', {}))
    print('Prensa…', flush=True)
    vn = leer('noticias.json', {}); no = lanzar('noticias'); bu = lanzar('buenas'); ci = lanzar('ciencia')
    por_medio = [v for v in no.values() if v]; ti = agrupar([x for v in por_medio for x in v[:25]]) if por_medio else []
    buenas = [x for v in bu.values() for x in [y for y in v or [] if not re.search(r'good news in history|horoscope|quote', y['t'], re.I)][:10]]
    escribir('noticias.json', dict(act=sello if por_medio else vn.get('act'), titulares=ti or vn.get('titulares', []), portadas={**vn.get('portadas', {}), **{v[0]['m']: [{k: x[k] for k in 'tuxi' if k in x} for x in v[:12]] for v in por_medio}}, iconos=iconos(F['noticias']), buenas=buenas or vn.get('buenas', []), ciencia=[x for v in ci.values() for x in (v or [])[:5]] or vn.get('ciencia', []), medios=[x['n'] for x in F['noticias']]))
    print('Prácticas…', flush=True)
    vp = leer('practicas.json', {}); rp = lanzar('practicas')
    it = fundir(rp, vp.get('items', []), lambda x: (not x.get('lim') or x['lim'] >= hoy) and (HOY - dt.date.fromisoformat(x.get('pub') or hoy)).days < 120)
    if rp.get('GIPE') is not None: it = [x for x in it if not x['id'].startswith('gipe-') or x['id'] in {y['id'] for y in rp['GIPE']}]
    fe = lanzar('ferias'); fer = [x for x in vp.get('ferias', []) if fe.get(x.get('s')) is None] + [x for v in fe.values() for x in v or []]
    escribir('practicas.json', dict(act=sello, items=it, ferias=fer, fuentes=F['enlaces_practicas']))
    print('Planes, lo más largo…', flush=True)
    FICHAS.update(leer('fichas.json', {}))
    pl = fundir(lanzar('planes'), leer('planes.json', {}).get('items', []), lambda x: (x.get('h2') or x['f']) >= hoy and x['f'] <= lim)
    unicos, vis = [], []
    for x in sorted(pl, key=lambda x: (x['f'], 'p' not in x)):
        w = palabras(x['t'])
        if any(f == x['f'] and w and len(w & v) >= max(1, .6 * min(len(w), len(v))) for f, v in vis): continue
        vis.append((x['f'], w)); unicos.append(x)
    escribir('planes.json', dict(act=sello, items=unicos))
    print('Colocando los planes en el mapa…', flush=True); situar(unicos); escribir('planes.json', dict(act=sello, items=unicos)); radios(); escribir('reparadas.json', REPARADAS)
    escribir('fichas.json', {u: c for u, c in FICHAS.items() if (HOY - dt.date.fromisoformat(c['k'])).days < 15})

    escribir('estado.json', dict(act=sello, fuentes=estado, faltan=sum(PARCIALES.values())))
    mal = [k for k, v in estado.items() if not v['ok']]; print(f'{len(estado) - len(mal)} de {len(estado)} fuentes bien.', 'Fallan: ' + ', '.join(mal) if mal else '')

ESTADO_ANT = leer('estado.json', {}).get('fuentes', {})
if __name__ == '__main__': main()
