// Fragebogen-Anfragen ansehen und löschen (nur nach Login, lädt aus dem Template in ernaehrungsplan.html)
const TABLE = 'plan_requests', esc = window.HQF.esc;
const LABELS = {
  anfrage_id:'Anfrage-Nr.', name:'Name', email:'E-Mail', wohnort:'Wohnort', empfehlung:'Empfohlen von', student:'Student/in', mappe:'Gedruckte Mappe', post_strasse:'Straße', post_zusatz:'Adresszusatz', post_plz:'PLZ', post_ort:'Ort', alter:'Alter', groesse:'Größe (cm)', gewicht:'Gewicht (kg)',
  ziel:'Ziel', normaler_tag:'Normaler Tag', sport_haeufigkeit:'Sport-Häufigkeit', sport_welcher:'Welcher Sport',
  lieblingsessen:'Lieblingsessen', lieblingsdessert:'Lieblings-Dessert', weglassen:'Würde gerne weglassen', mag_nicht:'Mag gar nicht',
  kochzeit:'Kochzeit/Tag', mahlzeiten:'Mahlzeiten/Tag', fruehstueck:'Frühstück', auswaerts:'Isst auswärts', kochen_fuer:'Kocht für', kocht_gerne:'Kocht gerne',
  prinzip:'Ernährungsprinzip', unvertraeglichkeiten:'Unverträglichkeiten',
  stolpersteine:'Stolpersteine', probiert:'Schon probiert', sonstiges:'Mitteilung'
};
const ORDER = ['mappe','wohnort','alter','groesse','gewicht','ziel','normaler_tag','sport_haeufigkeit','sport_welcher','lieblingsessen','lieblingsdessert','weglassen','mag_nicht','kochzeit','mahlzeiten','fruehstueck','auswaerts','kochen_fuer','kocht_gerne','prinzip','unvertraeglichkeiten','stolpersteine','probiert','sonstiges'];

async function loadRequests() {
  const sub = document.getElementById('admin-sub');
  const rb = document.getElementById('refresh-btn');
  const list = document.getElementById('req-list');
  sub.textContent = 'Lädt…'; if (rb) rb.disabled = true;
  try {
    const res = await fetch(window.SUPABASE_URL + '/rest/v1/' + TABLE + '?select=*&order=created_at.desc', { headers: window.hqfWriteHeaders() });
    const rawRows = await res.json();
    if (!res.ok || !Array.isArray(rawRows)) { sub.textContent = 'Fehler beim Laden – bitte neu einloggen.'; return; }
    if (rawRows.length === 0) { sub.textContent = 'Noch keine Anfragen.'; list.innerHTML = ''; return; }
    const rows = mergeRequests(rawRows);
    sub.textContent = rows.length + ' Anfrage' + (rows.length === 1 ? '' : 'n');
    list.innerHTML = rows.map(function (r) {
      const p = r.payload || {};
      const d = new Date(r.created_at).toLocaleString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' });
      let kv = ORDER.filter(k => p[k] && p[k].length).map(function (k) {
        const val = Array.isArray(p[k]) ? p[k].join(', ') : p[k];
        return '<div class="kv"><b>' + esc(LABELS[k] || k) + ':</b> ' + esc(val) + '</div>';
      }).join('');
      return '<div class="req-item" id="req-' + r.id + '"><div class="rh"><span class="rname">' + esc(p.name || '—') + '</span><span class="rdate">' + esc(d) + '</span></div>' +
             '<div class="rmail">' + esc(p.email || '') + '</div>' +
             (p.empfehlung ? '<div style="margin-top:6px;display:inline-block;background:#1a2332;color:#8fa8b8;font-weight:600;font-size:12px;letter-spacing:.5px;padding:4px 10px;border-radius:6px;">🏷️ Empfohlen von: ' + esc(p.empfehlung) + '</div>' : '') +
             (p.student === 'Ja' ? '<div style="margin-top:6px;margin-left:6px;display:inline-block;background:#1a2332;color:#8fa8b8;font-weight:600;font-size:12px;letter-spacing:.5px;padding:4px 10px;border-radius:6px;">🎓 Student/in · 49,99 €</div>' : '') +
             (p.mappe === 'Ja' ? '<div style="margin-top:8px;font-size:13.5px;line-height:1.5;">📦 <b>Mappe an:</b> ' + esc([p.name, p.post_strasse, p.post_zusatz, [p.post_plz, p.post_ort].filter(Boolean).join(' ')].filter(Boolean).join(', ')) + '</div>' : '') +
             (r.detailsFehlen ? '<div class="req-status">⏳ Details fehlen noch<button type="button" class="copy-btn" data-id="' + esc(p.anfrage_id) + '" onclick="copyDetailsLink(this)">Link kopieren</button></div>' : '') +
             '<details><summary>Alle Antworten anzeigen</summary>' + kv + '</details>' +
             '<button class="del-btn" onclick="deleteRequest(\'' + r.ids.join(',') + '\', \'' + r.id + '\', this)">Löschen</button></div>';
    }).join('');
  } catch (e) { sub.textContent = 'Fehler beim Laden.'; console.error(e); }
  finally { if (rb) rb.disabled = false; }
}

// Kurzanfrage und Details derselben Anfrage zu einem Eintrag zusammenführen
function mergeRequests(rows) {
  const byId = {}, merged = [];
  rows.slice().reverse().forEach(function (r) {
    const p = r.payload || {}, a = p.anfrage_id;
    if (a && byId[a]) {
      const m = byId[a];
      m.payload = Object.assign({}, m.payload, p);
      m.ids.push(r.id);
      if (p.stufe === 'details') m.detailsFehlen = false;
      return;
    }
    const m = Object.assign({}, r, { ids: [r.id], detailsFehlen: p.stufe === 'kurz' });
    if (a) byId[a] = m;
    merged.push(m);
  });
  return merged.reverse();
}

async function copyDetailsLink(btn) {
  const link = location.origin + location.pathname + '?details=' + encodeURIComponent(btn.dataset.id);
  try { await navigator.clipboard.writeText(link); btn.textContent = 'Kopiert'; }
  catch (e) { prompt('Link für die Details:', link); }
}

async function deleteRequest(ids, id, btn) {
  if (!confirm('Diese Anfrage wirklich löschen? Das kann nicht rückgängig gemacht werden.')) return;
  btn.disabled = true; btn.textContent = 'Löscht…';
  try {
    const res = await fetch(window.SUPABASE_URL + '/rest/v1/' + TABLE + '?id=in.(' + ids + ')', {
      method: 'DELETE', headers: window.hqfWriteHeaders({ Prefer: 'return=minimal' })
    });
    if (!res.ok) throw new Error(await res.text());
    const el = document.getElementById('req-' + id);
    if (el) el.remove();
  } catch (e) {
    console.error('[delete]', e); btn.disabled = false; btn.textContent = 'Löschen';
    alert('Löschen fehlgeschlagen. Bitte erneut versuchen.');
  }
}

document.body.classList.add('nur-verwaltung');
loadRequests();
