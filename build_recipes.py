#!/usr/bin/env python3
# Generiert statische SEO-Rezeptseiten unter /rezepte/<slug>.html
# + recipe-pages.js (Liste der Slugs) + aktualisiert sitemap.xml
import urllib.request, urllib.parse, json, os, re, html

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(ROOT, 'rezepte')
DOMAIN = 'https://highqualityfoods.de'

# Supabase-Zugang aus config.js lesen
cfg = open(os.path.join(ROOT, 'config.js'), encoding='utf-8').read()
HOST = re.search(r"SUPABASE_URL\s*=\s*'([^']+)'", cfg).group(1)
KEY  = re.search(r"SUPABASE_KEY\s*=\s*'([^']+)'", cfg).group(1)

def fetch(key):
    url = f'{HOST}/rest/v1/kv_store?key=eq.{key}&select=value'
    req = urllib.request.Request(url, headers={'apikey': KEY, 'Authorization': f'Bearer {KEY}'})
    with urllib.request.urlopen(req, timeout=20) as r:
        rows = json.loads(r.read())
        return rows[0]['value'] if rows else None

def slugify(title):
    s = title.lower()
    s = s.replace('ä','ae').replace('ö','oe').replace('ü','ue').replace('ß','ss')
    s = re.sub(r'[^a-z0-9]+', '-', s)
    return s.strip('-')

def iso_duration(timestr):
    if not timestr: return None
    m = re.search(r'(\d+)', timestr)
    return f'PT{m.group(1)}M' if m else None

def esc(s):
    return html.escape(str(s or ''), quote=True)

def parse_steps(text):
    """Gibt Liste von (name, text) zurück."""
    if not text: return []
    steps = []
    cur_name, cur_text = None, []
    loose = []
    for line in text.split('\n'):
        m = re.match(r'^\d+\.\s*(.+)', line)
        if m:
            if cur_name is not None:
                steps.append((cur_name, '\n'.join(cur_text).strip()))
            cur_name, cur_text = m.group(1).strip(), []
        elif line.strip() and cur_name is not None:
            cur_text.append(line.strip())
        elif line.strip():
            loose.append(line.strip())
    if cur_name is not None:
        steps.append((cur_name, '\n'.join(cur_text).strip()))
    if not steps and loose:
        steps = [('', ' '.join(loose))]
    return steps

# Kopf- und Fußzeile, Schriften und Werbung kommen aus den Hauptseiten: dort ändern, dann ./build.sh
def lies(f):
    return open(os.path.join(ROOT, f), encoding='utf-8').read()

def stueck(quelle, muster):
    return re.search(muster, quelle, re.S).group(0)

INDEX, REZEPT, SITE_JS = lies('index.html'), lies('rezept.html'), lies('site.js')
NAV = stueck(INDEX, r'<nav class="nav".*?</nav>').replace(' aria-current="page"', '')
FOOTER = stueck(INDEX, r'<footer class="fuss">.*?</footer>')
STYLES = stueck(INDEX, r'<link rel="preload" href="/fonts/inter-latin.woff2".*?/site\.css[^>]*>')
EINLADUNG = stueck(REZEPT, r'<section class="einladung">.*?</section>')
SCRIPTS = '\n'.join(stueck(REZEPT, r'<script src="/%s[^>]*></script>' % n) for n in (r'site\.js', r'nav\.js', r'consent\.js'))
HERZ = re.search(r"const HERZ = '(.*?)'", SITE_JS).group(1)

def nav(aktiv):
    kopf, links = NAV.split('class="nav-links"')
    return kopf + 'class="nav-links"' + links.replace(f'<a href="{aktiv}">', f'<a href="{aktiv}" aria-current="page">', 1)

# Tellerrand je Foto: [Breite, Höhe, Mitte x, Mitte y, Radius], gepflegt in site.js
RAND = {n: [int(z) for z in w.split(',')] for n, w in
        re.findall(r"'([\w-]+\.jpg)': \[([\d, ]+)\]", stueck(SITE_JS, r'const RAND = \{.*?\};'))}

EMOJI = re.compile('[\U0001F000-\U0001FAFF\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF\u200d\ufe0f]')
def ohne_emoji(t):
    return re.sub(r'\s+', ' ', EMOJI.sub('', t or '')).strip()

def teller(url, alt, attr):
    g = RAND.get((url or '').split('/')[-1].split('?')[0])
    stil = 'class="rund"'
    if g:
        p = 100 / (2 * g[4])
        stil = f'style="--b:{g[0]*p:.2f}%;--x:{50 - g[2]*p:.2f}%;--y:{50 - g[3]*p:.2f}%"'
    return f'<img {stil} src="{esc(url)}" {attr} alt="{esc(alt)}">'

def zahl(t):
    m = re.search(r'\d+(?:[.,]\d+)?', t or '')
    return float(m.group(0).replace(',', '.')) if m else 0

def gramm(x):
    return f'{x:g}'.replace('.', ',') + ' g'

LAZY = 'loading="lazy"'
def rezept_karte(r, slug):
    n, z = zahl((r.get('nutrition') or {}).get('protein')), int(zahl(r.get('time')))
    info = ' · '.join(x for x in [f'{z} Min.' if z else '', f'{gramm(n)} Eiweiß' if n >= 20 else ''] if x)
    return (f'<a class="gericht" href="/rezepte/{slug}.html"><span class="teller">{teller(r["img"], "", LAZY)}</span>'
            f'<h3>{esc(ohne_emoji(r["title"]))}</h3><p>{info}</p></a>')

# Gleicher Aufbau wie rezeptHTML() in site.js
def rezept_html(r):
    name, n = ohne_emoji(r.get('title')), r.get('nutrition') or {}
    z, e = int(zahl(r.get('time'))), zahl(n.get('protein'))
    werte = [(f'{z} Min.' if z else '', 'Zubereitung'), (re.sub(r'\s*Personen?', '', r.get('servings') or ''), 'Portionen'),
             (str(int(zahl(n.get('kcal'))) or ''), 'kcal'), (gramm(e) if e else '', 'Eiweiß')]
    werte = ''.join(f'<div><b class="zahl">{esc(a)}</b><span>{b}</span></div>' for a, b in werte if a)
    rest = ', '.join(re.sub(r'(\d)\s*g$', r'\1 g', n[k]) + ' ' + t for k, t in
                     (('carbs', 'Kohlenhydrate'), ('fat', 'Fett'), ('fiber', 'Ballaststoffe')) if n.get(k))
    zutaten = ''
    for l in (x.strip() for x in (r.get('ingredients') or '').split('\n')):
        if l.endswith(':'): zutaten += f'<li class="teil">{esc(l[:-1])}</li>'
        elif l: zutaten += f'<li><label><input type="checkbox"><span>{esc(l)}</span></label></li>'
    schritte = ''.join('<li><div>' + (f'<h3>{esc(a)}</h3>' if a else '') + (f'<p>{esc(b)}</p>' if b else '') + '</div></li>'
                       for a, b in parse_steps(r.get('steps')))
    bild = teller(r['img'], name, 'fetchpriority="high"') if r.get('img') else ''
    return f'''<div class="bild"><span class="teller">{bild}</span></div>
      <div>
        <p class="zu-allen"><a href="/rezepte.html">Alle Rezepte</a></p>
        <h1>{esc(name)}</h1>
        <p class="lead" style="margin-top:16px">{esc(ohne_emoji(r.get('desc')))}</p>
        <div class="werte">{werte}</div>
        {f'<p class="klein leise rest">Pro Portion außerdem {esc(rest)}.</p>' if rest else ''}
        <div class="aktionen"><button type="button" data-merken aria-pressed="false">{HERZ}<span>Merken</span></button><button type="button" data-teilen>Teilen</button><button type="button" data-drucken>Als PDF speichern</button></div>
        <h2>Zutaten</h2>
        <ul class="zutaten">{zutaten}</ul>
        <h2>Zubereitung</h2>
        <ol class="schritte">{schritte}</ol>
      </div>'''

def kopf(title, meta_desc, canonical, img, schema):
    return f'''<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <link rel="icon" type="image/x-icon" href="/favicon.ico">
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#f5f2ec">
  <title>{esc(title)} | HighQualityFoods</title>
  <meta name="description" content="{esc(meta_desc)}">
  <link rel="canonical" href="{canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{esc(title)} | HighQualityFoods">
  <meta property="og:description" content="{esc(meta_desc)}">
  <meta property="og:url" content="{canonical}">
  {f'<meta property="og:image" content="{esc(img)}">' if img else ''}
  {STYLES}
  <script type="application/ld+json">
{schema}
  </script>
</head>
<body>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>'''

def build_schema(r, slug, img):
    steps = parse_steps(r.get('steps'))
    ingredients = [l.strip() for l in (r.get('ingredients') or '').split('\n') if l.strip()]
    schema = {
        "@context": "https://schema.org/",
        "@type": "Recipe",
        "name": r.get('title',''),
        "url": f"{DOMAIN}/rezepte/{slug}.html",
        "author": {"@type": "Organization", "name": "HighQualityFoods"},
    }
    if img: schema["image"] = [img]
    if r.get('desc'): schema["description"] = r['desc']
    if r.get('category'): schema["recipeCategory"] = r['category']
    if r.get('servings'): schema["recipeYield"] = r['servings']
    dur = iso_duration(r.get('time'))
    if dur: schema["totalTime"] = dur
    if ingredients: schema["recipeIngredient"] = ingredients
    if steps:
        schema["recipeInstructions"] = [
            {"@type": "HowToStep", **({"name": n} if n else {}), "text": (t or n)}
            for n, t in steps
        ]
    nut = r.get('nutrition') or {}
    nutobj = {"@type": "NutritionInformation"}
    if nut.get('kcal'):    nutobj["calories"] = nut['kcal']
    if nut.get('protein'): nutobj["proteinContent"] = nut['protein']
    if nut.get('carbs'):   nutobj["carbohydrateContent"] = nut['carbs']
    if nut.get('fat'):     nutobj["fatContent"] = nut['fat']
    if nut.get('fiber'):   nutobj["fiberContent"] = nut['fiber']
    if len(nutobj) > 1: schema["nutrition"] = nutobj
    return json.dumps(schema, ensure_ascii=False, indent=2)

def page_html(r, slug, img, weitere):
    title = r.get('title','')
    desc_raw = r.get('desc') or f"{title} – ein gesundes, alltagstaugliches Rezept von HighQualityFoods."
    meta_desc = re.sub(r'\s+', ' ', desc_raw).strip()[:160]
    canonical = f"{DOMAIN}/rezepte/{slug}.html"
    nut = r.get('nutrition') or {}
    share_json = json.dumps({'title': title, 'img': img or '', 'category': r.get('category') or '',
                             'time': r.get('time') or '', 'kcal': nut.get('kcal') or '',
                             'protein': nut.get('protein') or '', 'url': canonical},
                            ensure_ascii=False).replace('</', '<\\/')
    return f'''{kopf(title, meta_desc, canonical, img, build_schema(r, slug, img))}
{nav('/rezepte.html')}

<main id="inhalt">
<article class="rezept">
  <div class="wrap">
    <div class="rezept-raster" id="rezept" data-id="{r.get('id')}">
      {rezept_html(r)}
    </div>
  </div>
</article>
{EINLADUNG}
<section class="uebersicht">
  <div class="wrap">
    <h2>Noch mehr davon</h2>
    <div class="gerichte">{''.join(rezept_karte(x, s) for x, s in weitere)}</div>
  </div>
</section>
</main>

{FOOTER}

<script type="application/json" id="teilen">{share_json}</script>
<script src="/share.js"></script>
{SCRIPTS}
</body>
</html>
'''

# ───────── Blog ─────────
MONTHS = ['Januar','Februar','März','April','Mai','Juni','Juli','August',
          'September','Oktober','November','Dezember']

def german_date(d):
    try:
        y, m, day = d.split('-')
        return f"{int(day)}. {MONTHS[int(m)-1]} {y}"
    except Exception:
        return d or ''

def inline_format(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'\*(.+?)\*', r'<em>\1</em>', s)
    return s

def render_markdown(text):
    out, in_list = [], False
    for line in (text or '').split('\n'):
        if line.startswith('## '):
            if in_list: out.append('</ul>'); in_list = False
            out.append(f'<h2>{inline_format(line[3:])}</h2>')
        elif line.startswith('### '):
            if in_list: out.append('</ul>'); in_list = False
            out.append(f'<h3>{inline_format(line[4:])}</h3>')
        elif line.startswith('> '):
            if in_list: out.append('</ul>'); in_list = False
            out.append(f'<blockquote>{inline_format(line[2:])}</blockquote>')
        elif line.startswith('- '):
            if not in_list: out.append('<ul>'); in_list = True
            out.append(f'<li>{inline_format(line[2:])}</li>')
        elif line.strip() == '':
            if in_list: out.append('</ul>'); in_list = False
        else:
            if in_list: out.append('</ul>'); in_list = False
            out.append(f'<p>{inline_format(line)}</p>')
    if in_list: out.append('</ul>')
    return ''.join(out)

def blog_schema(p, slug, img):
    schema = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": p.get('title', ''),
        "url": f"{DOMAIN}/blog/{slug}.html",
        "mainEntityOfPage": f"{DOMAIN}/blog/{slug}.html",
        "author": {"@type": "Organization", "name": "HighQualityFoods"},
        "publisher": {"@type": "Organization", "name": "HighQualityFoods"},
    }
    if p.get('excerpt'): schema["description"] = p['excerpt']
    if img: schema["image"] = [img]
    if p.get('date'):
        schema["datePublished"] = p['date']; schema["dateModified"] = p['date']
    if p.get('tag'): schema["keywords"] = p['tag']
    return json.dumps(schema, ensure_ascii=False, indent=2)

def blog_page_html(p, slug, img):
    title = p.get('title', '')
    meta_desc = re.sub(r'\s+', ' ', (p.get('excerpt') or title)).strip()[:160]
    canonical = f"{DOMAIN}/blog/{slug}.html"
    # Erste Zeile (= Titel) aus dem Body entfernen, damit er nicht doppelt steht
    content = p.get('content', '')
    clines = content.split('\n')
    if clines and clines[0].strip() == title.strip():
        content = '\n'.join(clines[1:]).lstrip('\n')
    filters = p.get('recipeFilters') or ([p['recipeFilter']] if p.get('recipeFilter') else [])
    chips = ''.join(f'<a href="/rezepte.html?filter={urllib.parse.quote(f)}">{esc(f)}</a>' for f in filters)
    minuten = max(1, round(len((p.get('content') or '').split()) / 200))
    info = ' · '.join(x for x in [german_date(p.get('date', '')), f'{minuten} Min. Lesezeit'] if x)
    # Gleicher Aufbau wie artikelHTML() in site.js
    return f'''{kopf(title, meta_desc, canonical, img, blog_schema(p, slug, img))}
{nav('/blog.html')}

<main id="inhalt">
<article class="artikel">
  <div class="wrap artikel-kopf">
    <p class="zu-allen"><a href="/blog.html">Alle Beiträge</a></p>
    <h1>{esc(re.sub(r'[.]{3}$', '', title))}</h1>
    <p class="leise">{esc(info)}</p>
    {f'<img src="{esc(img)}" alt="" fetchpriority="high">' if img else ''}
  </div>
  <div class="wrap prosa">{render_markdown(content)}</div>
  <div class="wrap artikel-fuss">
    {f'<h2>Passende Rezepte</h2><div class="wahl">{chips}</div>' if chips else ''}
    <div class="aktionen"><button type="button" data-link-teilen>Beitrag teilen</button><button type="button" data-link-kopieren>Link kopieren</button></div>
  </div>
</article>
{EINLADUNG.replace('30 Gerichte wie dieses, passend', '30 Gerichte, passend')}
</main>

{FOOTER}
{SCRIPTS}
</body>
</html>
'''

def main():
    recipes = fetch('hqf_recipes') or []
    os.makedirs(OUT_DIR, exist_ok=True)
    slugs, seen, fertig = [], {}, []
    for r in recipes:
        title = r.get('title','').strip()
        if not title: continue
        slug = slugify(title) or f"rezept-{r.get('id')}"
        if slug in seen:
            slug = f"{slug}-{r.get('id')}"
        seen[slug] = True
        slugs.append(slug)
        fertig.append((r, slug))
    for i, (r, slug) in enumerate(fertig):
        # Vier weitere aus derselben Kategorie, beginnend nach diesem Rezept
        weitere = [x for x in fertig[i+1:] + fertig[:i] if x[0].get('img') and x[0].get('category') == r.get('category')][:4]
        with open(os.path.join(OUT_DIR, f'{slug}.html'), 'w', encoding='utf-8') as f:
            f.write(page_html(r, slug, r.get('img') or '', weitere))
    # recipe-pages.js (fuer Kartenverlinkung)
    with open(os.path.join(ROOT, 'recipe-pages.js'), 'w', encoding='utf-8') as f:
        f.write('// Auto-generiert von build_recipes.py\nwindow.HQF_PAGES = ' +
                json.dumps(slugs, ensure_ascii=False) + ';\n')

    # ───────── Blog-Seiten ─────────
    posts = fetch('hqf_posts') or []
    blog_dir = os.path.join(ROOT, 'blog')
    os.makedirs(blog_dir, exist_ok=True)
    blog_slugs, bseen = [], {}
    for p in posts:
        title = (p.get('title') or '').strip()
        if not title: continue
        slug = slugify(title) or f"beitrag-{p.get('id')}"
        if slug in bseen: slug = f"{slug}-{p.get('id')}"
        bseen[slug] = True
        img = p.get('img') or ''
        with open(os.path.join(blog_dir, f'{slug}.html'), 'w', encoding='utf-8') as f:
            f.write(blog_page_html(p, slug, img))
        blog_slugs.append(slug)
    with open(os.path.join(ROOT, 'blog-pages.js'), 'w', encoding='utf-8') as f:
        f.write('// Auto-generiert von build_recipes.py\nwindow.HQF_BLOG_PAGES = ' +
                json.dumps(blog_slugs, ensure_ascii=False) + ';\n')

    # ───────── Sitemap (Hauptseiten + Rezepte + Blog) ─────────
    main_pages = [
        ('/', 'weekly', '1.0'),
        ('/rezepte.html', 'weekly', '0.9'),
        ('/ernaehrungsplan.html', 'monthly', '0.8'),
        ('/ernaehrungsplan-taunusstein.html', 'monthly', '0.8'),
        ('/newsletter.html', 'monthly', '0.6'),
        ('/blog.html', 'weekly', '0.8'),
        ('/about.html', 'monthly', '0.5'),
    ]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    def add(loc, freq, prio):
        lines.extend(['  <url>', f'    <loc>{DOMAIN}{loc}</loc>',
                      f'    <changefreq>{freq}</changefreq>', f'    <priority>{prio}</priority>', '  </url>'])
    for loc, freq, prio in main_pages: add(loc, freq, prio)
    for slug in slugs:       add(f'/rezepte/{slug}.html', 'monthly', '0.8')
    for slug in blog_slugs:  add(f'/blog/{slug}.html', 'monthly', '0.7')
    lines.append('</urlset>')
    open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(lines) + '\n')

    print(f'✓ {len(slugs)} Rezeptseiten in /rezepte/')
    print(f'✓ {len(blog_slugs)} Blog-Seiten in /blog/')
    print(f'✓ recipe-pages.js ({len(slugs)}), blog-pages.js ({len(blog_slugs)})')
    print(f'✓ sitemap.xml: {len(main_pages) + len(slugs) + len(blog_slugs)} URLs')

if __name__ == '__main__':
    main()
