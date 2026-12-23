// site.js – Verhalten aller öffentlichen Seiten.
// Seiten mit Daten laden davor: /data.js, /config.js, /db.js, /recipe-pages.js, /blog-pages.js
// Die Admin-Oberflächen liegen in /verwaltung/ und werden nur nach dem Login geladen.
(function () {
  'use strict';

  // Nur auf der echten Domain werden Anfragen wirklich verschickt. Lokal läuft alles als Test.
  const LIVE = /(^|\.)highqualityfoods\.de$/.test(location.hostname);
  const FOTO = 'https://tanfmnfniphqqjnecbbm.supabase.co/storage/v1/object/public/image/';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = t => (t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // Emojis aus Rezeptnamen nehmen: in der Überschrift lesen sie sich schlecht vor und stören beim Überfliegen
  const ohneEmoji = t => String(t || '').replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\u2640\u2642]/gu, '').replace(/\s+/g, ' ').trim();
  const PFEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.900l-6.400 3.500 1.400-7.100-5.300-5 7.200-.9z"/></svg>';

  /* ── Teller ──
     Pro Foto: Breite, Höhe, Mittelpunkt x/y und Radius des Tellers in Bildpixeln.
     Fotos ohne Eintrag werden mittig rund zugeschnitten. */
  // Auch build_recipes.py liest diese Tabelle.
  const RAND = {
    '1793555471605-c9q4816vn5.jpg': [1200, 1097, 545, 515, 447],
    '1793554060742-s9ncsugw03l.jpg': [1200, 1200, 558, 697, 444],
    '1793555400438-8ubgr07dkdo.jpg': [1200, 1200, 611, 577, 545],
    '1793555540009-brl8j99vt56.jpg': [1200, 1200, 634, 578, 548],
    '1784135800216-dj4wb1r84ub.jpg': [960, 1200, 487, 602, 434],
    '1784135025618-le5idstkje.jpg': [900, 1200, 455, 640, 446],
    '1783678138221-a0v4bsi9u9.jpg': [900, 1200, 434, 651, 371],
    '1783636286226-1llpv3crsu9.jpg': [900, 1200, 440, 685, 446],
    '1783534915315-bqd69vs0dwb.jpg': [900, 1200, 452, 640, 424],
    '1783512660984-4d3rozuudmt.jpg': [900, 1200, 448, 617, 428],
    '1783512646422-y1wi704w7y.jpg': [900, 1200, 446, 663, 362],
    '1783512625299-t1ljz7iuou.jpg': [960, 1200, 505, 722, 392],
    '1783512607885-e5rf92qd9ij.jpg': [900, 1200, 445, 685, 360],
    '1783512591560-yovmaqusx5.jpg': [900, 1200, 436, 640, 432]
  };
  const datei = url => String(url || '').split('/').pop().split('?')[0];
  function tellerBild(url, alt, attr) {
    const g = RAND[datei(url)];
    let stil = 'class="rund"';
    if (g) {
      const p = 100 / (2 * g[4]);
      stil = `style="--b:${(g[0] * p).toFixed(2)}%;--x:${(50 - g[2] * p).toFixed(2)}%;--y:${(50 - g[3] * p).toFixed(2)}%"`;
    }
    return `<img ${stil} ${attr || `src="${esc(url)}" loading="lazy"`} alt="${esc(alt || '')}">`;
  }

  /* ── Daten ── */
  function ausSpeicher(k) { try { const v = JSON.parse(window.store.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  const minuten = r => parseInt(r.time, 10) || 0;
  const eiweiss = r => parseFloat(String((r.nutrition || {}).protein || '').replace(',', '.')) || 0;
  const rezeptUrl = r => { const s = slug(r.title); return (window.HQF_PAGES || []).includes(s) ? '/rezepte/' + s + '.html' : '/rezept.html?id=' + r.id; };
  const zeitText = r => minuten(r) ? minuten(r) + ' Min.' : '';
  function rezepte() { return ausSpeicher('hqf_recipes').filter(r => r.id !== 1 && r.id !== 2); }

  /* ── Gemerkte Rezepte (nur in diesem Browser) ── */
  function gemerkt() {
    let v = null;
    try { v = window.store ? window.store.getItem('hqf_favs') : (sessionStorage.getItem('hqf_favs') || localStorage.getItem('hqf_favs')); return JSON.parse(v || '[]') || []; } catch (e) { return []; }
  }
  function merkeRezept(id) {
    const f = gemerkt(), i = f.indexOf(id);
    if (i < 0) f.push(id); else f.splice(i, 1);
    const v = JSON.stringify(f);
    if (window.store) window.store.setItem('hqf_favs', v);
    else try { sessionStorage.setItem('hqf_favs', v); localStorage.setItem('hqf_favs', v); } catch (e) {}
    return i < 0;
  }
  const HERZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.200-8.500 11.200-8.500 11.200z"/></svg>';
  function mitDaten(key, zeichne) {
    if (ausSpeicher(key).some(x => x.img)) zeichne();
    window.db.sync(key).then(zeichne, zeichne);
  }

  function gerichtHTML(r) {
    const e = eiweiss(r);
    return `<a class="gericht" href="${esc(rezeptUrl(r))}">
      <span class="teller">${r.img ? tellerBild(r.img) : ''}</span>
      <h3>${esc(ohneEmoji(r.title))}</h3>
      <p>${[zeitText(r), e >= 20 ? e + ' g Eiweiß' : ''].filter(Boolean).join(' · ')}</p>
    </a>`;
  }

  /* ── Drehteller auf der Startseite ── */
  const WOCHE = [
    ['Montag', 'Bunte Süßkartoffel-Bowl', 15, '1783512625299-t1ljz7iuou.jpg', 'bunte-suesskartoffel-bowl'],
    ['Dienstag', 'Auberginen-Tagliatelle', 30, '1784135025618-le5idstkje.jpg', 'auberginen-tagliatelle'],
    ['Mittwoch', 'Lachs auf Süßkartoffelcreme', 30, '1784135800216-dj4wb1r84ub.jpg', 'lachs-auf-pikanter-suesskartoffelcreme-mit-landkartoffel'],
    ['Donnerstag', 'Sommersalat', 5, '1783512607885-e5rf92qd9ij.jpg', 'proteinreicher-sommersalat-in-5-minuten'],
    ['Freitag', 'Vegane Spaghetti', 20, '1783534915315-bqd69vs0dwb.jpg', 'vegane-spaghetti-sosse'],
    ['Samstag', 'Hähnchenspieße auf Rucola', 20, '1783512646422-y1wi704w7y.jpg', 'marinierte-haehnchenspiesse-auf-rucolasalat-mit-champingons'],
    ['Sonntag', 'Sunday Pancakes', 15, '1793555471605-c9q4816vn5.jpg', 'sunday-pancakes']
  ];

  function drehteller() {
    const rad = $('.rad');
    if (!rad) return;
    const dreh = $('.rad-dreh', rad), karte = $('.tischkarte'), tage = $('.tage');
    const n = WOCHE.length, heute = (new Date().getDay() + 6) % 7;
    const rest = x => ((x % n) + n) % n;
    let jetzt = heute;

    dreh.innerHTML = WOCHE.map((g, i) => `<div class="gang" data-i="${i}" style="--i:${i}"><span class="teller">${tellerBild(FOTO + g[3], '', `data-src="${FOTO + g[3]}"`)}</span></div>`).join('');
    tage.innerHTML = WOCHE.map((g, i) => `<button type="button" data-i="${i}" aria-label="${g[0]}">${g[0].slice(0, 2)}</button>`).join('');
    const gaenge = $$('.gang', dreh), knoepfe = $$('button', tage);

    function laden(i) {
      const img = $('img', gaenge[rest(i)]);
      if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
      return img;
    }
    function stelle(x) {
      jetzt = x;
      const i = rest(x), g = WOCHE[i];
      rad.style.setProperty('--jetzt', x);
      gaenge.forEach((el, k) => {
        const weg = Math.min(rest(k - i), rest(i - k));
        el.classList.toggle('an', weg === 0);
        el.classList.toggle('nah', weg <= 1);
      });
      knoepfe.forEach((el, k) => el.setAttribute('aria-pressed', k === i));
      karte.href = '/rezepte/' + g[4] + '.html';
      $('.tag', karte).textContent = i === heute ? 'Heute, ' + g[0] : g[0];
      $('.name', karte).textContent = g[1];
      $('.dauer b', karte).textContent = g[2] + ' Min.';
    }
    function gehe(i) {
      let d = rest(i - jetzt);
      if (d > n / 2) d -= n;
      laden(i); laden(i - 1); laden(i + 1);
      stelle(jetzt + d);
    }

    tage.addEventListener('click', e => { const b = e.target.closest('button'); if (b) gehe(+b.dataset.i); });
    dreh.addEventListener('click', e => {
      const g = e.target.closest('.gang');
      if (!g) return;
      if (+g.dataset.i === rest(jetzt)) location.href = karte.href; else gehe(+g.dataset.i);
    });
    let x0 = null, y0 = 0;
    rad.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    rad.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) gehe(rest(jetzt + (dx < 0 ? 1 : -1)));
    }, { passive: true });

    // Am Seitenende: „Und was isst du morgen?“ zeigt das Gericht von morgen
    const m = WOCHE[rest(heute + 1)], morgen = $('#morgen');
    if (morgen) { morgen.href = '/rezepte/' + m[4] + '.html'; morgen.innerHTML = tellerBild(FOTO + m[3], ''); }

    // Einmal beim Laden: Der Teller dreht sich auf den heutigen Tag.
    const erstes = laden(heute);
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ruhig) stelle(heute);
    else {
      rad.classList.add('sofort');
      stelle(heute);
      rad.style.setProperty('--jetzt', heute - 1.6);
      const los = () => requestAnimationFrame(() => requestAnimationFrame(() => rad.style.setProperty('--jetzt', heute)));
      Promise.race([erstes.decode().catch(() => {}), new Promise(r => setTimeout(r, 1500))]).then(los);
    }
    const nachbarn = () => { laden(heute - 1); laden(heute + 1); };
    if (erstes.complete) nachbarn(); else erstes.addEventListener('load', nachbarn, { once: true });
  }

  /* ── Bewertungen: kommen live aus der Datenbank, nur freigegebene ── */
  function stimmen() {
    const ziele = $$('[data-stimmen]');
    if (!ziele.length) return;
    fetch(window.SUPABASE_URL + '/rest/v1/reviews?select=name,stars,text,created_at&approved=eq.true&order=created_at.desc', { headers: { apikey: window.SUPABASE_KEY, Authorization: 'Bearer ' + window.SUPABASE_KEY } })
      .then(r => r.ok ? r.json() : [])
      .then(alle => {
        if (!alle.length) throw new Error('keine Bewertungen');
        const schnitt = (alle.reduce((s, r) => s + (r.stars || 0), 0) / alle.length).toFixed(1).replace('.', ',');
        $$('[data-schnitt]').forEach(el => { el.textContent = schnitt; });
        $$('[data-anzahl]').forEach(el => { el.textContent = alle.length; });
        $$('.sterne').forEach(el => { el.innerHTML = STERN.repeat(5); });

        const lang = $('[data-stimmen="alle"]');
        // Kurze, konkrete zuerst: die liest man beim Überfliegen mit
        const rang = r => { const n = (r.text || '').length; return n < 40 ? 9999 : n; };
        if (lang) lang.innerHTML = alle.slice().sort((a, b) => rang(a) - rang(b)).map(r => `<figure><blockquote>${esc(r.text)}</blockquote><figcaption>${esc(r.name || 'Anonym')}</figcaption></figure>`).join('');
        const mehr = $('#mehr-stimmen');
        if (mehr) mehr.onclick = () => { lang.classList.add('offen'); mehr.remove(); };
        $$('[data-braucht-stimmen]').forEach(el => { el.hidden = false; });
        karussell(alle.slice().sort((a, b) => rang(a) - rang(b)));
        if (location.hash === '#stimmen' && lang) $('#stimmen').scrollIntoView();
      })
      .catch(() => {});
  }

  /* ── Startseite: kleine Slideshow mit allen Bewertungen ── */
  function karussell(alle) {
    const bahn = $('[data-stimmen="kurz"]');
    if (!bahn) return;
    bahn.innerHTML = alle.map((r, i) => `<figure class="stimme"><blockquote>${esc(r.text)}</blockquote><button type="button" data-i="${i}" hidden>Weiterlesen</button><figcaption>${esc(r.name || 'Anonym')}</figcaption></figure>`).join('');
    const kuerzen = () => $$('.stimme', bahn).forEach(k => { const t = $('blockquote', k); $('button', k).hidden = t.scrollHeight <= t.clientHeight + 2; });
    addEventListener('resize', kuerzen);
    // Erst messen, wenn der Bereich eingeblendet und die Schrift geladen ist
    requestAnimationFrame(kuerzen);
    if (document.fonts) document.fonts.ready.then(kuerzen);

    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const geh = d => {
      const ende = bahn.scrollWidth - bahn.clientWidth;
      const schritt = bahn.children[1] ? bahn.children[1].offsetLeft - bahn.children[0].offsetLeft : bahn.clientWidth;
      let ziel = bahn.scrollLeft + d * schritt;
      if (d > 0 && bahn.scrollLeft >= ende - 4) ziel = 0;
      if (d < 0 && bahn.scrollLeft <= 4) ziel = ende;
      bahn.scrollTo({ left: ziel, behavior: ruhig ? 'auto' : 'smooth' });
    };
    // Läuft von allein, bis jemand selbst wischt, klickt oder tippt. Pausiert unter der Maus und außerhalb des Bildes.
    let drauf = false, sichtbar = false;
    const uhr = ruhig ? 0 : setInterval(() => { if (sichtbar && !drauf && !document.hidden) geh(1); }, 4500);
    const stopp = () => clearInterval(uhr);
    new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; }, { threshold: .4 }).observe(bahn);
    bahn.addEventListener('mouseenter', () => { drauf = true; });
    bahn.addEventListener('mouseleave', () => { drauf = false; });
    ['pointerdown', 'focusin'].forEach(n => bahn.addEventListener(n, stopp, { passive: true }));
    const [zurueck, vor] = $$('.pfeile button');
    zurueck.onclick = () => { stopp(); geh(-1); };
    vor.onclick = () => { stopp(); geh(1); };

    const fenster = $('#stimme-ganz');
    bahn.addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      stopp();
      const r = alle[+b.dataset.i];
      $('div', fenster).innerHTML = `<p>${esc(r.text)}</p><b>${esc(r.name || 'Anonym')}</b>`;
      fenster.showModal();
    });
    fenster.addEventListener('click', e => { if (e.target === fenster) fenster.close(); });
  }

  /* ── Startseite: Rezepte zum Probieren ── */
  function probieren() {
    const box = $('#probieren'), zahlen = $$('[data-rezeptzahl]');
    if (!box && !zahlen.length) return;
    mitDaten('hqf_recipes', () => {
      const alle = rezepte();
      if (!alle.length) return;
      zahlen.forEach(el => { el.textContent = alle.length; });
      if (!box) return;
      const imRad = new Set(WOCHE.map(g => g[3]));
      const frei = alle.filter(r => r.img && !imRad.has(datei(r.img)));
      const ganz = frei.filter(r => RAND[datei(r.img)]), restliche = frei.filter(r => !RAND[datei(r.img)]);
      box.innerHTML = ganz.concat(restliche).slice(0, 8).map(gerichtHTML).join('');
    });
  }

  /* ── Rezept-Übersicht ── */
  const FLEISCH = /fisch|lachs|thunfisch|sardine|garnele|hähnchen|hühn|pute|lamm|rind|hack(?!.*soja)|schinken|speck|salami/i;
  const hat = (r, name) => r.category === name || (r.filterTags || []).includes(name);
  const FILTER = {
    schnell: ['Bis 10 Minuten', r => minuten(r) > 0 && minuten(r) <= 10],
    fruehstueck: ['Frühstück', r => hat(r, 'Frühstück')],
    haupt: ['Hauptgericht', r => hat(r, 'Hauptgericht')],
    salat: ['Salat', r => hat(r, 'Salat')],
    eiweiss: ['Viel Eiweiß', r => eiweiss(r) >= 25],
    vegetarisch: ['Vegetarisch', r => (hat(r, 'Vegetarisch') || (r.tags || []).some(t => /vegetarisch|vegan/i.test(t))) && !FLEISCH.test([r.title, (r.tags || []).join(' '), r.ingredients].join(' ').replace(/soja-?\s?hack/ig, ''))],
    vegan: ['Vegan', r => (r.tags || []).some(t => /^vegan$/i.test(t.trim()))]
  };
  // Filter aus dem Admin, die es oben schon gibt
  const GLEICH = { '5-10 Minuten': 'schnell', 'Frühstück': 'fruehstueck', 'Hauptgericht': 'haupt', 'Salat': 'salat', 'Vegetarisch': 'vegetarisch' };
  const alsObjekt = k => { try { return JSON.parse(window.store.getItem(k)) || {}; } catch (e) { return {}; } };
  let zeichneRezepte = () => {};

  function uebersicht() {
    const gitter = $('#alle-rezepte');
    if (!gitter) return;
    const feld = $('#suche'), chips = $('#filter'), mehr = $('#mehr-filter'), zahl = $('#treffer');
    const params = new URLSearchParams(location.search);
    // an: Schlüssel aus FILTER, „e:Name“ für Filter aus dem Admin, „gemerkt“
    const an = new Set((params.get('f') || '').split(',').filter(k => FILTER[k]));
    params.getAll('filter').forEach(n => an.add(GLEICH[n] || 'e:' + n));
    let offen = false;
    const passt = k => {
      if (k === 'gemerkt') { const f = gemerkt(); return r => f.includes(r.id); }
      if (FILTER[k]) return FILTER[k][1];
      const n = k.slice(2), klein = n.toLowerCase();
      return r => hat(r, n) || (r.tags || []).some(t => t.trim().toLowerCase() === klein);
    };
    const knopf = (k, text) => `<button type="button" data-f="${esc(k)}" aria-pressed="${an.has(k)}">${text}</button>`;
    const WERBUNG = `<aside class="werbung"><div><h2>Keine Lust, selbst zu planen?</h2><p class="leise">Ich stelle dir 30 Gerichte für 4 Wochen zusammen, passend zu deinem Alltag.</p></div><a class="btn btn-plan" href="/ernaehrungsplan.html#anfrage">Plan anfragen ${PFEIL}</a></aside>`;

    function zeichneFilter(alle) {
      const anzahl = gemerkt().length;
      const gruppen = ausSpeicher('hqf_filter_groups'), zuordnung = alsObjekt('hqf_filter_meta');
      const teile = gruppen.map(g => [g, Object.keys(zuordnung).filter(n => zuordnung[n] === g && !GLEICH[n] && alle.some(passt('e:' + n)))]).filter(g => g[1].length);
      chips.innerHTML = Object.entries(FILTER).map(([k, f]) => knopf(k, f[0])).join('') +
        (offen ? '' : [...an].filter(k => k.startsWith('e:')).map(k => knopf(k, esc(k.slice(2)))).join('')) +
        (anzahl || an.has('gemerkt') ? knopf('gemerkt', 'Gemerkt (' + anzahl + ')') : '') +
        (teile.length ? `<button type="button" id="filter-auf" aria-expanded="${offen}" aria-controls="mehr-filter">${offen ? 'Weniger Filter' : 'Mehr Filter'}</button>` : '');
      mehr.hidden = !offen;
      mehr.innerHTML = teile.map(([g, namen]) => `<div role="group" aria-label="${esc(g)}"><p>${esc(g)}</p><div class="wahl">${namen.map(n => knopf('e:' + n, esc(n))).join('')}</div></div>`).join('');
    }
    function zeichne() {
      const alle = rezepte();
      if (!alle.length) return;
      zeichneFilter(alle);
      const q = feld.value.trim().toLowerCase(), regeln = [...an].map(passt), favs = gemerkt();
      const liste = alle.filter(r => regeln.every(f => f(r)))
        .filter(r => !q || q.split(/\s+/).every(w => [r.title, r.category, (r.tags || []).join(' '), r.ingredients, r.desc].join(' ').toLowerCase().includes(w)));
      zahl.textContent = liste.length === 1 ? '1 Rezept' : liste.length + ' Rezepte';
      const karten = liste.map(r => `<div class="gericht-box">${gerichtHTML(r)}<button type="button" class="herz" data-id="${r.id}" aria-pressed="${favs.includes(r.id)}" aria-label="${esc(ohneEmoji(r.title))} merken">${HERZ}</button>${window.HQF.karteExtra ? window.HQF.karteExtra(r) : ''}</div>`);
      if (karten.length > 8) karten.splice(8, 0, WERBUNG);
      gitter.innerHTML = karten.length ? karten.join('') : `<p class="leer">${an.has('gemerkt') && !favs.length ? 'Du hast noch nichts gemerkt.' : 'Dazu habe ich noch kein Rezept.'} <button type="button" id="alles">Alle Rezepte zeigen</button></p>`;
      const alles = $('#alles');
      if (alles) alles.onclick = () => { an.clear(); feld.value = ''; merke(); zeichne(); feld.focus(); };
    }
    zeichneRezepte = zeichne;
    function merke() {
      const p = [], eigene = [...an].filter(k => FILTER[k]);
      if (eigene.length) p.push('f=' + eigene.join(','));
      an.forEach(k => { if (k.startsWith('e:')) p.push('filter=' + encodeURIComponent(k.slice(2))); });
      history.replaceState(null, '', location.pathname + (p.length ? '?' + p.join('&') : ''));
    }
    function klick(e) {
      const b = e.target.closest('button'); if (!b) return;
      let ziel = '#filter-auf';
      if (b.id === 'filter-auf') offen = !offen;
      else {
        const k = b.dataset.f;
        if (an.has(k)) an.delete(k); else an.add(k);
        merke(); ziel = `[data-f="${CSS.escape(k)}"]`;
      }
      const links = chips.scrollLeft;
      zeichne();
      chips.scrollLeft = links;
      const neu = $(ziel, chips) || $(ziel, mehr);
      if (neu) neu.focus({ preventScroll: true });
    }
    chips.addEventListener('click', klick);
    mehr.addEventListener('click', klick);
    gitter.addEventListener('click', e => {
      const b = e.target.closest('.herz'); if (!b) return;
      b.setAttribute('aria-pressed', merkeRezept(+b.dataset.id));
      if (an.has('gemerkt')) zeichne(); else zeichneFilter(rezepte());
    });
    feld.addEventListener('input', zeichne);
    mitDaten('hqf_recipes', zeichne);
    Promise.all([window.db.sync('hqf_filter_meta'), window.db.sync('hqf_filter_groups')]).then(zeichne, () => {});
  }

  /* ── Einzelnes Rezept ── */
  function schritte(text) {
    const aus = []; let k = null; const lose = [];
    (text || '').split('\n').forEach(z => {
      const m = z.match(/^\d+\.\s*(.+)/);
      if (m) { k = { t: m[1].trim(), x: [] }; aus.push(k); }
      else if (z.trim()) (k ? k.x : lose).push(z.trim());
    });
    if (!aus.length && lose.length) aus.push({ t: '', x: lose });
    return aus;
  }
  // Gleicher Aufbau wie rezept_html() in build_recipes.py
  function rezeptHTML(r) {
    const name = ohneEmoji(r.title), n = r.nutrition || {};
    const werte = [[zeitText(r), 'Zubereitung'], [String(r.servings || '').replace(/\s*Personen?/, ''), 'Portionen'], [parseInt(n.kcal, 10) || '', 'kcal'], [eiweiss(r) ? String(eiweiss(r)).replace('.', ',') + ' g' : '', 'Eiweiß']].filter(w => w[0]);
    const rest = [[n.carbs, 'Kohlenhydrate'], [n.fat, 'Fett'], [n.fiber, 'Ballaststoffe']].filter(w => w[0]).map(w => String(w[0]).replace(/(\d)\s*g$/, '$1 g') + ' ' + w[1]).join(', ');
    const zutaten = (r.ingredients || '').split('\n').map(z => z.trim()).filter(Boolean);
    return `
        <div class="bild"><span class="teller">${r.img ? tellerBild(r.img, name, `src="${esc(r.img)}" fetchpriority="high"`) : ''}</span></div>
        <div>
          <p class="zu-allen"><a href="/rezepte.html">Alle Rezepte</a></p>
          <h1>${esc(name)}</h1>
          <p class="lead" style="margin-top:16px">${esc(ohneEmoji(r.desc))}</p>
          <div class="werte">${werte.map(w => `<div><b class="zahl">${esc(w[0])}</b><span>${w[1]}</span></div>`).join('')}</div>
          ${rest ? `<p class="klein leise rest">Pro Portion außerdem ${esc(rest)}.</p>` : ''}
          <div class="aktionen"><button type="button" data-merken aria-pressed="false">${HERZ}<span>Merken</span></button><button type="button" data-teilen>Teilen</button><button type="button" data-drucken>Als PDF speichern</button></div>
          <h2>Zutaten</h2>
          <ul class="zutaten">${zutaten.map(z => /:$/.test(z) ? `<li class="teil">${esc(z.slice(0, -1))}</li>` : `<li><label><input type="checkbox"><span>${esc(z)}</span></label></li>`).join('')}</ul>
          <h2>Zubereitung</h2>
          <ol class="schritte">${schritte(r.steps).map(s => `<li><div>${s.t ? `<h3>${esc(s.t)}</h3>` : ''}${s.x.length ? `<p>${esc(s.x.join('\n'))}</p>` : ''}</div></li>`).join('')}</ol>
        </div>`;
  }
  function einRezept() {
    const box = $('#rezept');
    if (!box) return;
    let teilen = null;
    // Merken, Teilen, Drucken: gilt für fertige Seiten in /rezepte/ und für rezept.html
    const zeigeHerz = () => {
      const b = $('[data-merken]', box); if (!b) return;
      const ja = gemerkt().includes(+box.dataset.id);
      b.setAttribute('aria-pressed', ja); $('span', b).textContent = ja ? 'Gemerkt' : 'Merken';
    };
    box.addEventListener('click', e => {
      if (e.target.closest('[data-merken]')) { merkeRezept(+box.dataset.id); zeigeHerz(); }
      else if (e.target.closest('[data-teilen]')) window.HQFShare.open(teilen || {});
      else if (e.target.closest('[data-drucken]')) window.print();
    });
    if (box.dataset.id) {
      try { teilen = JSON.parse($('#teilen').textContent); } catch (e) {}
      return zeigeHerz();
    }

    const id = parseInt(new URLSearchParams(location.search).get('id'), 10);
    let fertig = false;
    mitDaten('hqf_recipes', () => {
      const alle = rezepte(), r = alle.find(x => x.id === id), mehr = $('#mehr-rezepte');
      if (!r && !fertig) {
        document.title = 'Rezept nicht gefunden | HighQualityFoods';
        box.innerHTML = `<div class="nichts"><h1>Dieses Rezept gibt es hier nicht.</h1><p class="lead">Vielleicht heißt es inzwischen anders. <a href="/rezepte.html">Alle Rezepte ansehen</a></p></div>`;
        mehr.innerHTML = alle.filter(x => x.img).slice(0, 4).map(gerichtHTML).join('');
        $('.werbung h2').textContent = '30 Gerichte, passend zu deinem Alltag.';
      }
      if (!r || (fertig && !r.img)) return;
      fertig = true;
      const n = r.nutrition || {}, s = slug(r.title);
      document.title = ohneEmoji(r.title) + ' | HighQualityFoods';
      if ((window.HQF_PAGES || []).includes(s)) {
        // Google soll die feste Seite unter /rezepte/ führen
        const c = $('link[rel="canonical"]') || document.head.appendChild(document.createElement('link'));
        c.rel = 'canonical'; c.href = 'https://highqualityfoods.de/rezepte/' + s + '.html';
      }
      teilen = { title: r.title, img: r.img, category: r.category, time: r.time, kcal: n.kcal, protein: n.protein };
      box.dataset.id = r.id;
      box.innerHTML = rezeptHTML(r);
      zeigeHerz();
      const gleich = alle.filter(x => x !== r && x.img && x.category === r.category);
      const start = Math.max(0, gleich.findIndex(x => x.id < r.id));
      mehr.innerHTML = gleich.slice(start).concat(gleich.slice(0, start)).slice(0, 4).map(gerichtHTML).join('');
    });
  }

  /* ── Blog ── */
  const kurzTitel = p => String(p.title || '').replace(/\.{3}$/, '');
  const lesezeit = p => Math.max(1, Math.round((p.content || '').split(/\s+/).length / 200));
  const datum = d => d ? new Date(d + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const blogUrl = p => { const s = slug(p.title); return (window.HQF_BLOG_PAGES || []).includes(s) ? '/blog/' + s + '.html' : '/blog.html?id=' + p.id; };
  let zeichneBlog = () => {};

  // Gleiche Regeln wie render_markdown() in build_recipes.py
  function markdown(text) {
    const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
    let h = '', liste = false;
    const zu = () => { if (liste) { h += '</ul>'; liste = false; } };
    (text || '').split('\n').forEach(z => {
      if (z.startsWith('- ')) { if (!liste) { h += '<ul>'; liste = true; } h += '<li>' + inline(z.slice(2)) + '</li>'; return; }
      zu();
      if (z.startsWith('## ')) h += '<h2>' + inline(z.slice(3)) + '</h2>';
      else if (z.startsWith('### ')) h += '<h3>' + inline(z.slice(4)) + '</h3>';
      else if (z.startsWith('> ')) h += '<blockquote>' + inline(z.slice(2)) + '</blockquote>';
      else if (z.trim()) h += '<p>' + inline(z) + '</p>';
    });
    zu();
    return h;
  }
  // Gleicher Aufbau wie artikel_html() in build_recipes.py
  function artikelHTML(p) {
    const zeilen = (p.content || '').split('\n');
    if (zeilen[0].trim() === String(p.title).trim()) zeilen.shift();
    const filter = p.recipeFilters && p.recipeFilters.length ? p.recipeFilters : [].concat(p.recipeFilter || []);
    return `<div class="wrap artikel-kopf">
      <p class="zu-allen"><a href="/blog.html">Alle Beiträge</a></p>
      <h1>${esc(kurzTitel(p))}</h1>
      <p class="leise">${[datum(p.date), lesezeit(p) + ' Min. Lesezeit'].filter(Boolean).join(' · ')}</p>
      ${p.img ? `<img src="${esc(p.img)}" alt="" fetchpriority="high">` : ''}
    </div>
    <div class="wrap prosa">${markdown(zeilen.join('\n'))}</div>
    <div class="wrap artikel-fuss">
      ${filter.length ? `<h2>Passende Rezepte</h2><div class="wahl">${filter.map(f => `<a href="/rezepte.html?filter=${encodeURIComponent(f)}">${esc(f)}</a>`).join('')}</div>` : ''}
      <div class="aktionen"><button type="button" data-link-teilen>Beitrag teilen</button><button type="button" data-link-kopieren>Link kopieren</button></div>
    </div>`;
  }
  function blog() {
    // Teilen: auch auf den fertigen Seiten in /blog/
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-link-teilen], [data-link-kopieren]'); if (!b) return;
      if (b.hasAttribute('data-link-teilen') && navigator.share) { navigator.share({ title: document.title, url: location.href }).catch(() => {}); return; }
      const alt = b.textContent;
      navigator.clipboard.writeText(location.href).then(() => { b.textContent = 'Link kopiert'; setTimeout(() => { b.textContent = alt; }, 2000); }, () => {});
    });
    const box = $('#beitraege');
    if (!box) return;
    const id = parseInt(new URLSearchParams(location.search).get('id'), 10), artikel = $('#artikel');
    if (id) { $('#liste').hidden = true; artikel.hidden = false; }
    zeichneBlog = () => {
      const alle = ausSpeicher('hqf_posts').slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.id - a.id);
      const extra = p => window.HQF.beitragExtra ? window.HQF.beitragExtra(p) : '';
      if (id) {
        const p = alle.find(x => x.id === id);
        if (!p) { artikel.innerHTML = '<div class="wrap nichts"><h1>Diesen Beitrag gibt es nicht mehr.</h1><p class="lead"><a href="/blog.html">Alle Beiträge ansehen</a></p></div>'; return; }
        document.title = kurzTitel(p) + ' | HighQualityFoods';
        const s = slug(p.title);
        if ((window.HQF_BLOG_PAGES || []).includes(s)) {
          const c = $('link[rel="canonical"]') || document.head.appendChild(document.createElement('link'));
          c.rel = 'canonical'; c.href = 'https://highqualityfoods.de/blog/' + s + '.html';
        }
        artikel.innerHTML = artikelHTML(p) + (extra(p) ? '<div class="wrap">' + extra(p) + '</div>' : '');
        return;
      }
      box.innerHTML = alle.map((p, i) => `<a class="beitrag${i ? '' : ' erster'}" href="${esc(blogUrl(p))}">${p.img ? `<img src="${esc(p.img)}" alt="" loading="${i ? 'lazy' : 'eager'}">` : '<span></span>'}<div><h2>${esc(kurzTitel(p))}</h2><p>${esc(p.excerpt)}</p><p class="klein leise">${datum(p.date)} · ${lesezeit(p)} Min. Lesezeit</p></div></a>${extra(p)}`).join('');
    };
    mitDaten('hqf_posts', () => zeichneBlog());
  }

  /* ── Über Leon: Texte und Bild kommen aus dem Admin ── */
  function zeichneUeber() {
    const lies = k => window.store.getItem(k) || '';
    const text = lies('hqf_about').trim(), titel = lies('hqf_about_title2').trim(), bild = lies('hqf_about_image');
    if (text) $('#ueber-text').innerHTML = text.split(/\n\s*\n/).map(a => `<p>${esc(a)}</p>`).join('');
    if (titel) $('#ueber-titel').textContent = titel;
    const punkte = ausSpeicher('hqf_about_points');
    if (punkte.length) $('#ueber-punkte').innerHTML = punkte.map(p => `<li>${esc(p)}</li>`).join('');
    // Das alte Strandfoto in der Datenbank zählt nicht, ein neu hochgeladenes schon
    if (bild && !bild.includes('1787159724923-ey3cu32g2nw.jpg')) $('#ueber-bild').src = bild;
  }
  function ueber() {
    if (!$('#ueber-text')) return;
    Promise.all(['hqf_about', 'hqf_about_title2', 'hqf_about_points', 'hqf_about_image'].map(k => window.db.sync(k))).then(() => {
      // sync() legt Texte als JSON ab; hier wird wieder reiner Text daraus
      ['hqf_about', 'hqf_about_title2', 'hqf_about_image'].forEach(k => { try { const v = JSON.parse(window.store.getItem(k)); if (typeof v === 'string') window.store.setItem(k, v); } catch (e) {} });
      zeichneUeber();
    });
  }

  /* ── Fragebogen: drei kurze Schritte, gleiche Felder wie bisher ── */
  const TEST = '<p class="hilfe"><b>Test auf deinem Mac: Es wurde nichts gesendet.</b> Online sieht die Bestätigung so aus:</p>';
  const TIPPFEHLER = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.de': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmx.d': 'gmx.de', 'gmx.ed': 'gmx.de', 'web.d': 'web.de', 'wbe.de': 'web.de', 'icloud.de': 'icloud.com', 'iclod.com': 'icloud.com', 'icoud.com': 'icloud.com', 'outlok.com': 'outlook.com', 'hotmial.com': 'hotmail.com', 't-onlin.de': 't-online.de', 'tonline.de': 't-online.de', 'yaho.de': 'yahoo.de' };
  function fragebogen() {
    const form = $('#bogen');
    if (!form) return;
    const teile = $$('[data-schritt]', form), balken = $('.balken i', form), stand = $('#stand');
    let schritt = 1;

    function zeige(k, fokus) {
      schritt = k;
      teile.forEach(t => { t.hidden = +t.dataset.schritt !== k; });
      stand.textContent = 'Frage ' + k + ' von 3';
      balken.style.width = (k / 3 * 100) + '%';
      if (fokus) {
        const ziel = $('[data-schritt="' + k + '"] .frage', form);
        ziel.focus({ preventScroll: true });
        const oben = form.getBoundingClientRect().top;
        if (oben < 70 || oben > innerHeight * .6) form.scrollIntoView({ block: 'start' });
      }
    }
    function fehler(id, text) {
      const p = $('#' + id); p.innerHTML = text; p.hidden = !text;
      const feld = p.dataset.feld && form[p.dataset.feld];
      if (feld && feld.setAttribute) feld.setAttribute('aria-invalid', !!text);
    }

    // Tippen reicht: Bei der Studi-Frage geht es mit der Antwort direkt weiter
    form.addEventListener('click', e => {
      if (e.target.closest('[data-weiter]')) return weiter();
      if (e.target.closest('[data-zurueck]')) return zeige(schritt - 1, true);
      if (e.target.name === 'student' && e.detail) setTimeout(() => { if (schritt === 2) weiter(); }, 260);
    });
    form.addEventListener('input', e => { const p = $(`[data-feld="${e.target.name === 'ziele' ? 'ziel_text' : e.target.name}"]`, form); if (p && !p.hidden) fehler(p.id, ''); });

    function weiter() {
      if (schritt === 1) {
        const ok = $$('[name="ziele"]:checked', form).length || form.ziel_text.value.trim();
        fehler('f-ziel', ok ? '' : 'Tipp mindestens ein Ziel an oder schreib es in deinen Worten.');
        if (ok) zeige(2, true);
      } else if (schritt === 2) {
        fehler('f-student', form.student.value ? '' : 'Bitte wähl eine der beiden Antworten.');
        if (form.student.value) zeige(3, true);
      }
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (schritt < 3) return weiter();
      const name = form.name_.value.trim(), mail = form.email.value.trim();
      const mailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail);
      fehler('f-name', name ? '' : 'Bitte trag deinen Namen ein.');
      fehler('f-email', mailOk ? '' : 'Bitte prüf deine E-Mail-Adresse, sie scheint nicht vollständig zu sein.');
      fehler('f-ok', form.consent.checked ? '' : 'Bitte setz noch den Haken, damit ich dir antworten darf.');
      if (!name) return form.name_.focus();
      if (!mailOk) return form.email.focus();
      if (!form.consent.checked) return form.consent.focus();

      const domain = mail.split('@')[1].toLowerCase();
      if (TIPPFEHLER[domain] && form.dataset.geprueft !== mail) {
        form.dataset.geprueft = mail;
        const besser = mail.split('@')[0] + '@' + TIPPFEHLER[domain];
        fehler('f-email', `Meintest du ${esc(besser)}? <button type="button" id="uebernehmen">Übernehmen</button>`);
        const nimm = $('#uebernehmen');
        nimm.onclick = () => { form.email.value = besser; fehler('f-email', ''); $('[type="submit"]', form).focus(); };
        nimm.focus({ preventScroll: true });
        form.email.scrollIntoView({ block: 'center' });
        return;
      }

      const ziele = $$('[name="ziele"]:checked', form).map(x => x.value).concat(form.ziel_text.value.trim() || []);
      const id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
      const daten = { name: name, email: mail, ziel: ziele.join(', '), student: form.student.value, anfrage_id: id, stufe: 'kurz', eingereicht_am: new Date().toISOString() };
      if (form.empfehlung.value.trim()) daten.empfehlung = form.empfehlung.value.trim();

      const knopf = $('[type="submit"]', form), text = knopf.innerHTML;
      knopf.disabled = true; knopf.textContent = 'Wird gesendet …';
      try {
        if (LIVE) {
          const r = await fetch(window.SUPABASE_URL + '/rest/v1/plan_requests', { method: 'POST', headers: window.hqfWriteHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ payload: daten }) });
          if (!r.ok) throw new Error(await r.text());
        } else {
          console.info('[Test] Würde gesendet:', JSON.stringify(daten));
          $('#fertig .hilfe').insertAdjacentHTML('beforebegin', TEST);
        }
        $('#an-mail').textContent = mail;
        $('#details-link').href = '/ernaehrungsplan.html?details=' + encodeURIComponent(id);
        form.hidden = true; $('#fertig').hidden = false; $('#fertig .frage').focus({ preventScroll: true });
        $('#anfrage').scrollIntoView({ block: 'start' });
      } catch (err) {
        console.error('[fragebogen]', err);
        const mailto = 'mailto:kontakt@highqualityfoods.de?subject=' + encodeURIComponent('Plan-Anfrage von ' + name) + '&body=' + encodeURIComponent(Object.entries(daten).filter(x => !/^(stufe|eingereicht_am)$/.test(x[0])).map(x => x.join(': ')).join('\n'));
        fehler('f-ok', `Das Senden hat gerade nicht geklappt. <a href="${mailto}">Schick mir deine Antworten per E-Mail</a>, sie sind schon eingetragen.`);
      }
      knopf.disabled = false; knopf.innerHTML = text;
    });

    const code = (new URLSearchParams(location.search).get('ref') || '').trim();
    if (/^[\w-]{1,40}$/.test(code)) { form.empfehlung.value = code; form.empfehlung.closest('details').open = true; }
    zeige(1);
    // Erst wenn die Schriften da sind, stimmt die Höhe darüber: dann sauber auf das Formular springen
    if (location.hash === '#anfrage' && document.fonts) document.fonts.ready.then(() => $('#anfrage').scrollIntoView({ behavior: 'instant', block: 'start' }));
  }

  /* ── Details nach der Anfrage: ernaehrungsplan.html?details=ID ── */
  function details() {
    const form = $('#details-form'), id = new URLSearchParams(location.search).get('details');
    if (!form || !/^[A-Za-z0-9-]{8,64}$/.test(id || '')) return;
    document.body.classList.add('nur-details');
    $('#details').hidden = false;
    const KEY = 'hqf-fragebogen-entwurf-v1', hinweis = $('#zwischenstand'), err = $('#details-fehler');
    const POST = ['post_strasse', 'post_zusatz', 'post_plz', 'post_ort'];
    const ruhe = hinweis.textContent;
    let warte = null, fertig = false;
    const lies = () => { const d = {}; for (const [k, v] of new FormData(form).entries()) d[k] = d[k] === undefined ? v : [].concat(d[k], v); return d; };
    const speichere = () => { if (!fertig) try { localStorage.setItem(KEY, JSON.stringify(lies())); } catch (e) {} };
    const loesche = () => { clearTimeout(warte); try { localStorage.removeItem(KEY); } catch (e) {} };
    // Adressfelder nur bei „Ja“: sonst wird keine Adresse gespeichert oder mitgeschickt
    const mappe = () => { const ja = form.mappe.value === 'Ja'; $('#mappe-adresse').hidden = !ja; POST.forEach(k => { form[k].disabled = !ja; }); };

    let alt = null; try { alt = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (alt && Object.values(alt).some(v => [].concat(v).some(x => String(x).trim()))) {
      for (const el of form.elements) {
        if (!el.name || !(el.name in alt)) continue;
        const v = [].concat(alt[el.name]);
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = v.includes(el.value); else el.value = v[0];
      }
      hinweis.innerHTML = 'Willkommen zurück, deine bisherigen Antworten sind noch da. <button type="button">Neu beginnen</button>';
      $('button', hinweis).onclick = () => { if (!confirm('Alle bisherigen Antworten löschen und neu beginnen?')) return; loesche(); form.reset(); mappe(); hinweis.textContent = ruhe; };
    }
    mappe();
    form.addEventListener('input', () => { clearTimeout(warte); warte = setTimeout(speichere, 400); });
    form.addEventListener('change', () => { mappe(); speichere(); });

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const ja = form.mappe.value === 'Ja';
      let feld = null, text = '';
      if (!form.mappe.value) { feld = $('#map1'); text = 'Bitte wähl noch aus, ob du die gedruckte Mappe möchtest.'; }
      else if (ja && !form.post_strasse.value.trim()) { feld = form.post_strasse; text = 'Bitte trag Straße und Hausnummer für die Mappe ein.'; }
      else if (ja && !/^\d{5}$/.test(form.post_plz.value.trim())) { feld = form.post_plz; text = 'Bitte trag eine fünfstellige Postleitzahl ein. Die Mappe verschicke ich innerhalb Deutschlands.'; }
      else if (ja && !form.post_ort.value.trim()) { feld = form.post_ort; text = 'Bitte trag deinen Ort für die Mappe ein.'; }
      $$('[aria-invalid]', form).forEach(x => x.removeAttribute('aria-invalid'));
      err.hidden = !text; err.textContent = text;
      if (feld) { feld.setAttribute('aria-invalid', 'true'); feld.focus({ preventScroll: true }); feld.scrollIntoView({ block: 'center' }); return; }

      const daten = {};
      Object.entries(lies()).forEach(([k, v]) => { if (v !== '') daten[k] = POST.includes(k) ? v.trim() : v; });
      Object.assign(daten, { anfrage_id: id, stufe: 'details', eingereicht_am: new Date().toISOString() });
      const knopf = $('[type="submit"]', form), alterText = knopf.textContent;
      knopf.disabled = true; knopf.textContent = 'Wird gesendet …';
      try {
        if (LIVE) {
          const r = await fetch(window.SUPABASE_URL + '/rest/v1/plan_requests', { method: 'POST', headers: window.hqfWriteHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ payload: daten }) });
          if (!r.ok) throw new Error(await r.text());
        } else {
          console.info('[Test] Würde gesendet:', JSON.stringify(daten));
          $('#details-danke .hilfe').insertAdjacentHTML('beforebegin', TEST);
        }
        fertig = true; loesche();
        $('#details-teil').hidden = true; $('#details-danke').hidden = false;
        scrollTo(0, 0); $('#details-danke h1').focus({ preventScroll: true });
      } catch (e2) {
        console.error('[fragebogen]', e2);
        const post = k => k === 'mappe' || k.startsWith('post_');
        const zeilen = Object.keys(daten).filter(k => !/^(eingereicht_am|stufe)$/.test(k) && String(daten[k]).trim()).sort((a, b) => post(b) - post(a)).map(k => k + ': ' + [].concat(daten[k]).join(', '));
        err.innerHTML = 'Das Senden hat gerade nicht geklappt, deine Antworten sind aber noch da. <a href="mailto:kontakt@highqualityfoods.de?subject=' + encodeURIComponent('Fragebogen ' + id) + '&body=' + encodeURIComponent(zeilen.join('\n').slice(0, 1800)) + '">Schick sie mir per E-Mail</a> oder versuch es in ein paar Minuten noch einmal.';
        err.hidden = false; err.scrollIntoView({ block: 'center' });
      }
      knopf.disabled = false; knopf.textContent = alterText;
    });
  }

  /* ── Bewertung abgeben ── */
  function bewertung() {
    const form = $('#bewertung');
    if (!form) return;
    const err = $('#r-fehler');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const sterne = +form.sterne.value, name = form.elements.name.value.trim();
      const text = !sterne ? 'Bitte tipp zuerst auf die Sterne.' : !name ? 'Bitte trag deinen Namen ein.' : '';
      err.textContent = text; err.hidden = !text;
      if (text) return (sterne ? form.elements.name : form.sterne[4]).focus();
      const knopf = $('[type="submit"]', form), alt = knopf.textContent;
      knopf.disabled = true; knopf.textContent = 'Wird gesendet …';
      try {
        if (LIVE) {
          const r = await fetch(window.SUPABASE_URL + '/rest/v1/reviews', { method: 'POST', headers: window.hqfWriteHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify({ name: name, stars: sterne, text: form.text.value.trim(), approved: false }) });
          if (!r.ok) throw new Error(await r.text());
        } else $('#bewertung-danke .lead').insertAdjacentHTML('beforebegin', TEST);
        $('#bewerten').hidden = true; $('#bewertung-danke').hidden = false;
        scrollTo(0, 0); $('#bewertung-danke h1').focus({ preventScroll: true });
      } catch (e2) {
        console.error('[bewertung]', e2);
        err.innerHTML = 'Das Senden hat gerade nicht geklappt. Versuch es gleich noch einmal oder schick mir deine Bewertung an <a href="mailto:kontakt@highqualityfoods.de">kontakt@highqualityfoods.de</a>.';
        err.hidden = false;
      }
      knopf.disabled = false; knopf.textContent = alt;
    });
  }

  /* ── Handy: Button unten, sobald kein anderer Plan-Button zu sehen ist ── */
  function klebt() {
    const leiste = $('.klebt');
    if (!leiste || !('IntersectionObserver' in window)) return;
    const sichtbar = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) sichtbar.add(e.target); else sichtbar.delete(e.target); });
      leiste.classList.toggle('da', sichtbar.size === 0 && scrollY > 300);
    }, { rootMargin: '0px 0px -40px 0px' });
    $$('main .btn-plan, #anfrage, .ende, .fuss').forEach(el => io.observe(el));
  }

  window.HQF = {
    esc: esc, slug: slug, rezeptUrl: rezeptUrl,
    zeichneRezepte: () => zeichneRezepte(), zeichneBlog: () => zeichneBlog(), zeichneUeber: zeichneUeber,
    // Von den Skripten in /verwaltung/ gesetzt: Knöpfe unter Karten und Beiträgen
    karteExtra: null, beitragExtra: null
  };
  drehteller(); stimmen(); probieren(); uebersicht(); einRezept(); blog(); ueber(); fragebogen(); details(); bewertung(); klebt();
  if (window.hqfMountAdmin) window.hqfMountAdmin();
})();
