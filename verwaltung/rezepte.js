// Rezepte und Filter bearbeiten (nur nach Login, lädt aus dem Template in rezepte.html)
let editId = null, imgData = null, recipes = [];
const render = () => window.HQF.zeichneRezepte();

async function saveToStorage() {
  window.store.setItem('hqf_recipes', JSON.stringify(recipes));
  await db.save('hqf_recipes');
}

const BASE_FILTERS = ['Salat', 'Hauptgericht', 'Gegrilltes', '5-10 Minuten'];
const DEFAULT_GROUPS = ['Tageszeit', 'Schnelligkeit', 'Schwierigkeitsstufe'];

function loadCustomFilters() {
  return JSON.parse(window.store.getItem('hqf_filters') || '[]');
}
function saveCustomFilters(arr) {
  window.store.setItem('hqf_filters', JSON.stringify(arr));
  db.save('hqf_filters');
}
function loadFilterMeta() {
  return JSON.parse(window.store.getItem('hqf_filter_meta') || '{}');
}
function saveFilterMeta(obj) {
  window.store.setItem('hqf_filter_meta', JSON.stringify(obj));
  db.save('hqf_filter_meta');
}
function loadFilterGroups() {
  return JSON.parse(window.store.getItem('hqf_filter_groups') || JSON.stringify(DEFAULT_GROUPS));
}
function saveFilterGroups(arr) {
  window.store.setItem('hqf_filter_groups', JSON.stringify(arr));
  db.save('hqf_filter_groups');
}

function allFilterNames() {
  const custom = loadCustomFilters();
  const fromRecipes = recipes.map(r => r.category).filter(Boolean);
  return [...new Set([...BASE_FILTERS, ...custom, ...fromRecipes])];
}

// ── Editor ──
function openEditor(id) {
  editId  = id || null;
  imgData = null;

  document.getElementById('editor-title').textContent = id ? 'Rezept bearbeiten' : 'Neues Rezept';
  document.getElementById('imgFile').value = '';
  document.getElementById('img-prev').style.display = 'none';
  document.getElementById('img-ph').style.display   = 'block';

  if (id) {
    const r = recipes.find(x => x.id === id);
    document.getElementById('f-title').value = r.title;
    document.getElementById('f-cat').value   = r.category;
    document.getElementById('f-time').value  = r.time || '';
    document.getElementById('f-srv').value   = r.servings || '';
    document.getElementById('f-tags').value  = (r.tags || []).join(', ');
    document.getElementById('f-desc').value  = r.desc || '';
    document.getElementById('f-ing').value   = r.ingredients || '';
    document.getElementById('f-steps').value = r.steps || '';
    const n = r.nutrition || {};
    document.getElementById('f-kcal').value    = n.kcal || '';
    document.getElementById('f-protein').value = n.protein || '';
    document.getElementById('f-carbs').value   = n.carbs || '';
    document.getElementById('f-fat').value     = n.fat || '';
    document.getElementById('f-fiber').value   = n.fiber || '';
    if (r.img) {
      imgData = r.img;
      const p = document.getElementById('img-prev');
      p.src = r.img;
      p.style.display = 'block';
      document.getElementById('img-ph').style.display = 'none';
    }
  } else {
    ['f-title','f-time','f-srv','f-tags','f-desc','f-ing','f-steps','f-kcal','f-protein','f-carbs','f-fat','f-fiber']
      .forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('f-cat').value = 'Suppe';
  }

  document.getElementById('editor-overlay').classList.add('open');
}

function closeEditor() {
  document.getElementById('editor-overlay').classList.remove('open');
}

function compressToBlob(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const MAX = 1200;
        let w = img.width, h = img.height;
        if (w > MAX || h > MAX) {
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else       { w = Math.round(w * MAX / h); h = MAX; }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(blob => resolve(blob), 'image/jpeg', 0.8);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

async function previewImg(e) {
  const file = e.target.files[0];
  if (!file) return;
  const drop = document.querySelector('.img-drop');
  const p = document.getElementById('img-prev');
  const ph = document.getElementById('img-ph');
  drop.style.opacity = '0.5';
  drop.style.pointerEvents = 'none';
  try {
    const blob = await compressToBlob(file);
    const filename = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg';
    const res = await fetch(`${window.SUPABASE_URL}/storage/v1/object/image/${filename}`, {
      method: 'POST',
      headers: window.hqfWriteHeaders({ 'Content-Type': 'image/jpeg' }),
      body: blob
    });
    if (!res.ok) throw new Error(await res.text());
    imgData = `${window.SUPABASE_URL}/storage/v1/object/public/image/${filename}`;
    p.src = imgData;
    p.style.display = 'block';
    ph.style.display = 'none';
  } catch(err) {
    console.error('[img upload]', err);
    alert('Bild-Upload fehlgeschlagen. Prüfe ob der Supabase Storage Bucket "image" existiert und public ist.');
  } finally {
    drop.style.opacity = '';
    drop.style.pointerEvents = '';
  }
}

async function saveRecipe() {
  if (!window.hqfLoggedIn()) { alert('Du bist nicht mehr angemeldet. Bitte melde dich neu an.'); return; }
  const title = document.getElementById('f-title').value.trim();
  if (!title) {
    document.getElementById('f-title').style.borderColor = '#c05050';
    document.getElementById('f-title').focus();
    return;
  }
  document.getElementById('f-title').style.borderColor = '';

  const tags = document.getElementById('f-tags').value
    .split(',').map(t => t.trim()).filter(Boolean);

  const data = {
    title,
    category:    document.getElementById('f-cat').value,
    time:        document.getElementById('f-time').value.trim(),
    servings:    document.getElementById('f-srv').value.trim(),
    tags,
    desc:        document.getElementById('f-desc').value.trim(),
    ingredients: document.getElementById('f-ing').value.trim(),
    steps:       document.getElementById('f-steps').value.trim(),
    img:         imgData,
    nutrition: {
      kcal:    document.getElementById('f-kcal').value.trim(),
      protein: document.getElementById('f-protein').value.trim(),
      carbs:   document.getElementById('f-carbs').value.trim(),
      fat:     document.getElementById('f-fat').value.trim(),
      fiber:   document.getElementById('f-fiber').value.trim(),
    }
  };

  if (editId) {
    const idx = recipes.findIndex(r => r.id === editId);
    recipes[idx] = { ...recipes[idx], ...data };
  } else {
    recipes.unshift({ id: Date.now(), ...data });
  }

  await saveToStorage();
  closeEditor();
  render();
}

function deleteRecipe(id) {
  if (!confirm('Dieses Rezept wirklich löschen?')) return;
  recipes = recipes.filter(r => r.id !== id);
  saveToStorage();
  render();
}

// ── Filter Manager ──
function openFilterManager() {
  renderFilterManager();
  document.getElementById('filter-manager-overlay').classList.add('open');
}
function closeFilterManager() {
  document.getElementById('filter-manager-overlay').classList.remove('open');
}

function renderFilterManager() {
  const filters = allFilterNames();
  const custom = loadCustomFilters();
  const meta = loadFilterMeta();
  const groups = loadFilterGroups();
  const el = document.getElementById('filter-manager-content');

  const groupSelect = (fname) => `
    <select onchange="setFilterGroup('${fname.replace(/'/g,"\\'")}', this.value)"
      style="padding:5px 8px; border:1px solid #d4cdc3; border-radius:3px; font-size:12px; font-family:'Inter',sans-serif; color:#1a2332; background:#fff; cursor:pointer;">
      <option value="">— keine —</option>
      ${groups.map(g => `<option value="${g}" ${meta[fname] === g ? 'selected' : ''}>${g}</option>`).join('')}
    </select>`;

  const newFilterRow = `
    <div style="padding:16px 20px; border-bottom:1px solid #e0d9ce; background:#faf9f6;">
      <div style="font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#8fa8b8; margin-bottom:10px;">Neue Gruppe</div>
      <div style="display:flex; gap:8px; margin-bottom:16px;">
        <input id="new-group-input" type="text" placeholder="Gruppenname…"
          style="flex:1; padding:8px 12px; border:1.5px solid #e0d9ce; border-radius:4px; font-family:'Inter',sans-serif; font-size:13px; outline:none;"
          onkeydown="if(event.key==='Enter') addFilterGroup()">
        <button onclick="addFilterGroup()" style="background:#8fa8b8; color:#1a2332; border:none; padding:8px 16px; border-radius:4px; font-size:13px; font-family:'Inter',sans-serif; cursor:pointer; white-space:nowrap;">
          <i class="ti ti-plus"></i> Gruppe
        </button>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
        ${groups.map(g => `<span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1px solid #d4cdc3;border-radius:3px;padding:4px 10px;font-size:12px;font-family:'Inter',sans-serif;color:#1a2332;">${g}<button onclick="deleteFilterGroup('${g.replace(/'/g,"\\'")}\')" style="background:none;border:none;cursor:pointer;color:#c05050;padding:0;font-size:12px;line-height:1;"><i class="ti ti-x"></i></button></span>`).join('')}
      </div>
    </div>
    <div style="padding:16px 20px; border-bottom:2px solid #1a2332; display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
      <div style="font-size:11px; letter-spacing:2px; text-transform:uppercase; color:#8fa8b8; width:100%; margin-bottom:4px;">Neuer Filter</div>
      <input id="new-filter-input" type="text" placeholder="Filter-Name…"
        style="flex:1; min-width:140px; padding:9px 14px; border:1.5px solid #e0d9ce; border-radius:4px; font-family:'Inter',sans-serif; font-size:14px; outline:none;">
      <select id="new-filter-group"
        style="padding:9px 12px; border:1.5px solid #e0d9ce; border-radius:4px; font-size:14px; font-family:'Inter',sans-serif; color:#1a2332; background:#fff; cursor:pointer;">
        <option value="">Gruppe wählen…</option>
        ${groups.map(g => `<option value="${g}">${g}</option>`).join('')}
      </select>
      <button onclick="addCustomFilter()" style="background:#1a2332; color:#e8dfd0; border:none; padding:9px 18px; border-radius:4px; font-size:13px; font-family:'Inter',sans-serif; cursor:pointer; white-space:nowrap;">
        <i class="ti ti-plus"></i> Hinzufügen
      </button>
    </div>`;

  // Filter list: all filters with group selector + recipe checkboxes
  const filterRows = filters.map(f => {
    const isCustom = custom.includes(f);
    return `
      <tr style="border-bottom:1px solid #f0ece5;">
        <td style="padding:12px 16px; font-weight:500; color:#1a2332; white-space:nowrap;">${f}
          ${isCustom ? `<button onclick="deleteCustomFilter('${f.replace(/'/g,"\\'")}\')" title="Löschen" style="background:none;border:none;cursor:pointer;color:#c05050;margin-left:6px;padding:0;font-size:13px;"><i class="ti ti-trash"></i></button>` : ''}
        </td>
        <td style="padding:12px 16px;">${groupSelect(f)}</td>
        ${recipes.map(r => {
          const checked = (r.filterTags && r.filterTags.includes(f)) || r.category === f;
          const fromCat = r.category === f;
          return `<td style="text-align:center; padding:12px 8px;">
            <input type="checkbox" ${checked ? 'checked' : ''} ${fromCat ? 'title="Hauptkategorie"' : ''}
              onchange="toggleRecipeFilter(${r.id}, '${f.replace(/'/g,"\\'")}', this.checked)"
              style="width:16px; height:16px; cursor:pointer; accent-color:#1a2332;">
          </td>`;
        }).join('')}
      </tr>`;
  }).join('');

  el.innerHTML = newFilterRow + `
    <div style="overflow-x:auto;">
    <table style="width:100%; border-collapse:collapse; font-size:13px;">
      <thead>
        <tr style="border-bottom:2px solid #1a2332; background:#faf9f6;">
          <th style="text-align:left; padding:12px 16px; font-weight:500; color:#1a2332; white-space:nowrap;">Filter</th>
          <th style="text-align:left; padding:12px 16px; font-weight:500; color:#1a2332; white-space:nowrap;">Gruppe</th>
          ${recipes.map(r => `<th style="padding:10px 8px; font-size:11px; color:#8fa8b8; text-align:center; white-space:nowrap; max-width:80px; overflow:hidden; text-overflow:ellipsis;" title="${r.title}">${r.title.length > 12 ? r.title.slice(0,12)+'…' : r.title}</th>`).join('')}
        </tr>
      </thead>
      <tbody>${filterRows}</tbody>
    </table>
    </div>`;
}

function addFilterGroup() {
  const input = document.getElementById('new-group-input');
  const name = input.value.trim();
  if (!name) return;
  const groups = loadFilterGroups();
  if (groups.includes(name)) { input.value = ''; return; }
  groups.push(name);
  saveFilterGroups(groups);
  input.value = '';
  renderFilterManager();
}

function deleteFilterGroup(name) {
  if (!confirm(`Gruppe "${name}" löschen? Filter bleiben erhalten, verlieren aber ihre Gruppe.`)) return;
  const groups = loadFilterGroups().filter(g => g !== name);
  saveFilterGroups(groups);
  const meta = loadFilterMeta();
  Object.keys(meta).forEach(k => { if (meta[k] === name) delete meta[k]; });
  saveFilterMeta(meta);
  renderFilterManager();
  render();
}

function setFilterGroup(filterName, group) {
  const meta = loadFilterMeta();
  if (group) meta[filterName] = group;
  else delete meta[filterName];
  saveFilterMeta(meta);
  render();
}

function addCustomFilter() {
  const input = document.getElementById('new-filter-input');
  const groupEl = document.getElementById('new-filter-group');
  const name = input.value.trim();
  const group = groupEl.value;
  if (!name) return;
  const custom = loadCustomFilters();
  if ([...BASE_FILTERS, ...custom].includes(name)) { input.value = ''; return; }
  custom.push(name);
  saveCustomFilters(custom);
  if (group) {
    const meta = loadFilterMeta();
    meta[name] = group;
    saveFilterMeta(meta);
  }
  input.value = '';
  groupEl.value = '';
  renderFilterManager();
  render();
}

function deleteCustomFilter(name) {
  if (!confirm(`Filter "${name}" löschen?`)) return;
  const custom = loadCustomFilters().filter(f => f !== name);
  saveCustomFilters(custom);
  const meta = loadFilterMeta();
  delete meta[name];
  saveFilterMeta(meta);
  recipes.forEach(r => { if (r.filterTags) r.filterTags = r.filterTags.filter(f => f !== name); });
  saveToStorage();
  renderFilterManager();
  render();
}

function toggleRecipeFilter(id, filter, add) {
  const r = recipes.find(x => x.id === id);
  if (!r) return;
  if (!r.filterTags) r.filterTags = [];
  if (add) {
    if (!r.filterTags.includes(filter)) r.filterTags.push(filter);
  } else {
    r.filterTags = r.filterTags.filter(f => f !== filter);
  }
  saveToStorage();
  render();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeEditor(); closeFilterManager(); } });

window.HQF.karteExtra = r => `<div class="karte-admin"><button type="button" onclick="openEditor(${r.id})">Bearbeiten</button><button type="button" class="weg" onclick="deleteRecipe(${r.id})">Löschen</button></div>`;

// Erst den aktuellen Stand holen, dann Knöpfe zeigen: So überschreibt nie ein alter Stand die Datenbank.
(async () => {
  for (const k of ['hqf_recipes', 'hqf_filters', 'hqf_filter_meta', 'hqf_filter_groups']) await db.sync(k);
  recipes = JSON.parse(window.store.getItem('hqf_recipes') || '[]');
  window.hqfAdminKnopf('Neues Rezept', () => openEditor());
  window.hqfAdminKnopf('Filter', openFilterManager);
  render();
  if (location.hash === '#neu') openEditor();
})();
