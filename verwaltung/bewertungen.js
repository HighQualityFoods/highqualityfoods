// Bewertungen freigeben, verbergen und löschen (nur nach Login, lädt aus dem Template in bewertung.html)
const TABLE = 'reviews', esc = window.HQF.esc;
function starStr(n){ return '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5-n); }
async function loadAdmin(){
  const sub = document.getElementById('admin-sub');
  const list = document.getElementById('rev-list');
  try {
    const res = await fetch(window.SUPABASE_URL + '/rest/v1/' + TABLE + '?select=*&order=created_at.desc', { headers: window.hqfWriteHeaders() });
    const rows = await res.json();
    const pending = rows.filter(r=>!r.approved).length;
    sub.textContent = rows.length + ' Bewertung' + (rows.length===1?'':'en') + (pending?` · ${pending} wartet auf Freigabe`:'');
    list.innerHTML = rows.map(r => `
      <div class="rev-item ${r.approved?'':'pending'}" id="rev-${r.id}">
        <div class="rev-head">
          <span class="rev-name">${esc(r.name||'—')} <span class="rev-stars">${starStr(r.stars||0)}</span></span>
          <span class="${r.approved?'badge-live':'badge-pending'}">${r.approved?'live':'wartet'}</span>
        </div>
        ${r.text?`<div class="rev-text">${esc(r.text)}</div>`:''}
        <div class="rev-actions">
          ${r.approved
            ? `<button class="btn-hide" onclick="setApproved('${r.id}',false,this)">Verbergen</button>`
            : `<button class="btn-approve" onclick="setApproved('${r.id}',true,this)">✓ Freigeben</button>`}
          <button class="btn-del" onclick="delReview('${r.id}',this)">Löschen</button>
        </div>
      </div>`).join('');
  } catch(e){ sub.textContent='Fehler beim Laden.'; console.error(e); }
}
async function setApproved(id, val, btn){
  btn.disabled=true;
  try {
    const res = await fetch(window.SUPABASE_URL + '/rest/v1/' + TABLE + '?id=eq.' + id, {
      method:'PATCH', headers: window.hqfWriteHeaders({ 'Content-Type':'application/json', Prefer:'return=minimal' }),
      body: JSON.stringify({ approved: val })
    });
    if (!res.ok) throw new Error(await res.text());
    loadAdmin();
  } catch(e){ btn.disabled=false; alert('Fehler.'); console.error(e); }
}
async function delReview(id, btn){
  if (!confirm('Bewertung wirklich löschen?')) return;
  btn.disabled=true;
  try {
    const res = await fetch(window.SUPABASE_URL + '/rest/v1/' + TABLE + '?id=eq.' + id, {
      method:'DELETE', headers: window.hqfWriteHeaders({ Prefer:'return=minimal' })
    });
    if (!res.ok) throw new Error(await res.text());
    const el=document.getElementById('rev-'+id); if(el) el.remove();
  } catch(e){ btn.disabled=false; alert('Fehler.'); console.error(e); }
}

document.body.classList.add('nur-verwaltung');
loadAdmin();
