// Texte und Bild der About-Seite bearbeiten (nur nach Login, lädt aus dem Template in about.html)
const lies = k => window.store.getItem(k) || '';
let aboutImageUrl = '';

function openAboutEditor() {
  document.getElementById('about-editor-input').value = lies('hqf_about');
  document.getElementById('about-title2-input').value = lies('hqf_about_title2') || document.getElementById('ueber-titel').textContent;
  let punkte = [];
  try { punkte = JSON.parse(lies('hqf_about_points')) || []; } catch (e) {}
  document.getElementById('about-points-input').value = punkte.join('\n');
  aboutImageUrl = '';
  document.getElementById('about-img-status').textContent = '';
  document.getElementById('about-img-prev').style.backgroundImage = 'url("' + document.getElementById('ueber-bild').src + '")';
  document.getElementById('about-editor-overlay').classList.add('open');
  setTimeout(() => document.getElementById('about-editor-input').focus(), 60);
}
async function uploadAboutImage(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const status = document.getElementById('about-img-status');
  status.textContent = 'Lädt hoch…';
  try {
    const filename = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg';
    const res = await fetch(window.SUPABASE_URL + '/storage/v1/object/image/' + filename, {
      method: 'POST',
      headers: window.hqfWriteHeaders({ 'Content-Type': file.type || 'image/jpeg' }),
      body: file
    });
    if (!res.ok) throw new Error(await res.text());
    aboutImageUrl = window.SUPABASE_URL + '/storage/v1/object/public/image/' + filename;
    const prev = document.getElementById('about-img-prev');
    prev.style.backgroundImage = 'url("' + aboutImageUrl + '")';
    status.textContent = 'Bild bereit ✓';
  } catch (e) {
    console.error('[about img]', e);
    status.textContent = 'Upload fehlgeschlagen';
  }
}
function closeAboutEditor() { document.getElementById('about-editor-overlay').classList.remove('open'); }
async function saveKV(key, value) {
  if (!window.SUPABASE_URL) return;
  try {
    await fetch(window.SUPABASE_URL + '/rest/v1/kv_store', {
      method: 'POST',
      headers: window.hqfWriteHeaders({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }),
      body: JSON.stringify({ key: key, value: value })
    });
  } catch (e) {}
}

function saveAboutText() {
  const setze = (k, wert) => { window.store.setItem(k, typeof wert === 'string' ? wert : JSON.stringify(wert)); saveKV(k, wert); };
  const text = document.getElementById('about-editor-input').value.trim();
  if (!text) return;
  setze('hqf_about', text);
  const titel = document.getElementById('about-title2-input').value.trim();
  if (titel) setze('hqf_about_title2', titel);
  const punkte = document.getElementById('about-points-input').value.split('\n').map(s => s.trim()).filter(Boolean);
  if (punkte.length) setze('hqf_about_points', punkte);
  if (aboutImageUrl) setze('hqf_about_image', aboutImageUrl);
  window.HQF.zeichneUeber();
  closeAboutEditor();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAboutEditor(); });
document.getElementById('about-img-file').addEventListener('change', function () { uploadAboutImage(this); });
(async () => {
  // Erst den aktuellen Stand holen, dann den Knopf zeigen
  for (const k of ['hqf_about', 'hqf_about_title2', 'hqf_about_points', 'hqf_about_image']) await db.sync(k);
  ['hqf_about', 'hqf_about_title2', 'hqf_about_image'].forEach(k => { try { const v = JSON.parse(lies(k)); if (typeof v === 'string') window.store.setItem(k, v); } catch (e) {} });
  window.hqfAdminKnopf('Texte und Bild bearbeiten', openAboutEditor);
})();
