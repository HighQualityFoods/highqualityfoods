// Blogbeiträge schreiben und bearbeiten (nur nach Login, lädt aus dem Template in blog.html)
let editingId = null, coverDataUrl = null;
const loadPosts = () => JSON.parse(window.store.getItem('hqf_posts') || '[]');
function savePosts(posts) {
  window.store.setItem('hqf_posts', JSON.stringify(posts));
  db.save('hqf_posts');
}

/* ── Editor ── */
function openEditor(id) {
  editingId = id || null;
  coverDataUrl = null;

  document.getElementById('cover-preview').style.display = 'none';
  document.getElementById('cover-placeholder').style.display = '';
  document.getElementById('cover-remove-btn').style.display = 'none';

  if (id) {
    const p = loadPosts().find(x => x.id === id);
    if (!p) return;
    document.getElementById('editor-title-label').textContent = 'Beitrag bearbeiten';
    document.getElementById('f-title').value = p.title || '';
    document.getElementById('f-tag').value = p.tag || '';
    document.getElementById('f-date').value = p.date || '';
    document.getElementById('f-content').value = p.content || '';
    document.getElementById('f-excerpt').value = p.excerpt || '';
    if (p.img) {
      coverDataUrl = p.img;
      const prev = document.getElementById('cover-preview');
      prev.src = p.img;
      prev.style.display = 'block';
      document.getElementById('cover-placeholder').style.display = 'none';
      document.getElementById('cover-remove-btn').style.display = '';
    }
  } else {
    document.getElementById('editor-title-label').textContent = 'Neuer Beitrag';
    document.getElementById('f-title').value = '';
    document.getElementById('f-tag').value = '';
    document.getElementById('f-date').value = new Date().toISOString().split('T')[0];
    document.getElementById('f-content').value = '';
    document.getElementById('f-excerpt').value = '';
  }

  const _post = editingId ? loadPosts().find(x => x.id === editingId) : null;
  const _rf = _post ? (_post.recipeFilters || (_post.recipeFilter ? [_post.recipeFilter] : [])) : [];
  selectedFilters = [..._rf];
  renderEditorFilterChips();
  document.getElementById('editor-overlay').classList.add('open');
  setTimeout(() => document.getElementById('f-title').focus(), 50);
}

function closeEditor() { document.getElementById('editor-overlay').classList.remove('open'); }

function savePost() {
  const title = document.getElementById('f-title').value.trim();
  if (!title) { document.getElementById('f-title').focus(); return; }

  const posts = loadPosts();
  const now = Date.now();

  const data = {
    id: editingId || now,
    title,
    tag: document.getElementById('f-tag').value.trim(),
    date: document.getElementById('f-date').value,
    content: document.getElementById('f-content').value,
    excerpt: document.getElementById('f-excerpt').value.trim(),
    img: coverDataUrl || null,
    recipeFilters: [...selectedFilters],
  };

  if (editingId) {
    const idx = posts.findIndex(p => p.id === editingId);
    if (idx !== -1) posts[idx] = data;
  } else {
    posts.push(data);
  }

  savePosts(posts);
  closeEditor();
  window.HQF.zeichneBlog();
}

function deletePost(id, goBack) {
  if (!confirm('Beitrag wirklich löschen?')) return;
  const posts = loadPosts().filter(p => p.id !== id);
  savePosts(posts);
  if (goBack) location.href = '/blog.html'; else window.HQF.zeichneBlog();
}

/* ── Cover image ── */
async function handleCoverUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const area = document.querySelector('.cover-upload-area');
  area.style.opacity = '0.5'; area.style.pointerEvents = 'none';
  try {
    const blob = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX = 1200;
          let w = img.width, h = img.height;
          if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; }
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          canvas.toBlob(b => resolve(b), 'image/jpeg', 0.82);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    const filename = Date.now() + '-' + Math.random().toString(36).slice(2) + '.jpg';
    const res = await fetch(`${window.SUPABASE_URL}/storage/v1/object/image/${filename}`, {
      method: 'POST',
      headers: window.hqfWriteHeaders({ 'Content-Type': 'image/jpeg' }),
      body: blob
    });
    if (!res.ok) throw new Error(await res.text());
    coverDataUrl = `${window.SUPABASE_URL}/storage/v1/object/public/image/${filename}`;
    const prev = document.getElementById('cover-preview');
    prev.src = coverDataUrl; prev.style.display = 'block';
    document.getElementById('cover-placeholder').style.display = 'none';
    document.getElementById('cover-remove-btn').style.display = '';
  } catch(err) {
    console.error('[cover upload]', err);
    alert('Bild-Upload fehlgeschlagen.');
  } finally {
    area.style.opacity = ''; area.style.pointerEvents = '';
  }
}

function removeCover() {
  coverDataUrl = null;
  document.getElementById('cover-preview').style.display = 'none';
  document.getElementById('cover-placeholder').style.display = '';
  document.getElementById('cover-remove-btn').style.display = 'none';
  document.getElementById('f-img-file').value = '';
}

/* ── Toolbar helpers ── */
function tbWrap(before, after) {
  const ta = document.getElementById('f-content');
  const s = ta.selectionStart, e = ta.selectionEnd;
  const sel = ta.value.slice(s, e) || 'Text';
  ta.value = ta.value.slice(0, s) + before + sel + after + ta.value.slice(e);
  ta.focus();
  ta.selectionStart = s + before.length;
  ta.selectionEnd = s + before.length + sel.length;
}

function tbLine(prefix) {
  const ta = document.getElementById('f-content');
  const s = ta.selectionStart;
  const lineStart = ta.value.lastIndexOf('\n', s - 1) + 1;
  ta.value = ta.value.slice(0, lineStart) + prefix + ta.value.slice(lineStart);
  ta.focus();
  ta.selectionStart = ta.selectionEnd = s + prefix.length;
}

function tbNewPara() {
  const ta = document.getElementById('f-content');
  const s = ta.selectionStart;
  ta.value = ta.value.slice(0, s) + '\n\n' + ta.value.slice(s);
  ta.focus();
  ta.selectionStart = ta.selectionEnd = s + 2;
}

/* ── Recipe filter chips (multi-select) ── */
let selectedFilters = [];

function allRecipeFilters() {
  const BASE = ['Salat', 'Hauptgericht', 'Gegrilltes', '5-10 Minuten'];
  const custom = JSON.parse(window.store.getItem('hqf_filters') || '[]');
  const recipes = JSON.parse(window.store.getItem('hqf_recipes') || '[]');
  const cats = [...new Set(recipes.map(r => r.category).filter(Boolean))];
  return [...new Set([...BASE, ...custom, ...cats])];
}

function renderEditorFilterChips() {
  const filters = allRecipeFilters();
  document.getElementById('filter-chips').innerHTML = filters.map(f => {
    const active = selectedFilters.includes(f);
    return `<button type="button" onclick="toggleEditorFilter('${f.replace(/'/g,"\\'")}')" style="
      background:${active ? '#1a2332' : '#f0ece5'};
      color:${active ? '#e8dfd0' : '#6b7f8f'};
      border:1.5px solid ${active ? '#1a2332' : '#e0d9ce'};
      border-radius:4px;padding:7px 14px;font-size:12px;
      cursor:pointer;font-family:Inter,sans-serif;transition:all .12s;">
      ${active ? '<i class="ti ti-check" style="font-size:12px;"></i> ' : ''}${f}
    </button>`;
  }).join('');
  renderCtaPreview();
}

function toggleEditorFilter(name) {
  const idx = selectedFilters.indexOf(name);
  if (idx === -1) selectedFilters.push(name);
  else selectedFilters.splice(idx, 1);
  renderEditorFilterChips();
}

function renderCtaPreview() {
  const preview = document.getElementById('cta-preview');
  const previewChips = document.getElementById('cta-preview-chips');
  if (selectedFilters.length === 0) {
    preview.style.display = 'none';
  } else {
    preview.style.display = 'block';
    previewChips.innerHTML = selectedFilters.map(f =>
      `<span style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid #1a2332;
        color:#1a2332;border-radius:4px;padding:8px 16px;font-size:12px;font-family:Inter,sans-serif;">
        <i class="ti ti-chef-hat" style="font-size:14px;"></i>${f}
      </span>`
    ).join('');
  }
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEditor(); });
document.getElementById('editor-overlay').addEventListener('click', e => { if (e.target === e.currentTarget) closeEditor(); });

const einzeln = new URLSearchParams(location.search).has('id');
window.HQF.beitragExtra = p => `<div class="karte-admin"><button type="button" onclick="openEditor(${p.id})">Bearbeiten</button><button type="button" class="weg" onclick="deletePost(${p.id}, ${einzeln})">Löschen</button></div>`;

// Erst den aktuellen Stand holen, dann Knöpfe zeigen
(async () => {
  for (const k of ['hqf_posts', 'hqf_filters', 'hqf_recipes']) await db.sync(k);
  window.hqfAdminKnopf('Neuer Beitrag', () => openEditor());
  window.HQF.zeichneBlog();
})();
