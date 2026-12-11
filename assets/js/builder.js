/* =========================================================
   CV-Explore — CV Builder (live preview, local autosave, save to account, PDF)
   URL params: ?template=<id>&color=<hex>  or  ?id=<savedResumeId>
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, escapeHtml, debounce, qsParam, Auth, setLoading } = window.CVX;
  const DATA = window.CVX_DATA;
  const LS_KEY = 'cvx_builder_draft';
  const COLORS = ['#0b2e6b', '#ff6a00', '#111827', '#0f766e', '#7c3aed', '#c2410c', '#0e7490', '#be123c'];

  const emptyResume = () => ({
    personal: { fullName: '', title: '', email: '', phone: '', location: '', linkedin: '', website: '', photo: '' },
    summary: '', experience: [{ role: '', company: '', location: '', start: '', end: '', bullets: [''] }],
    education: [{ degree: '', school: '', start: '', end: '', details: '' }], skills: [], projects: [], certifications: [], languages: [],
  });
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let templates = DATA.templates;
  let state = loadDraft() || { id: null, name: 'My CV', templateId: 'classic-navy', color: null, photo: null, data: clone(DATA.sampleResume) };

  function loadDraft() { try { return JSON.parse(localStorage.getItem(LS_KEY)); } catch { return null; } }
  const saveDraft = debounce(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
    $('#save-status').textContent = `Saved in this browser · ${new Date().toLocaleTimeString()}`;
  }, 400);

  const tpl = () => templates.find((t) => t.id === state.templateId) || templates[0];

  /* ---------------- Preview ---------------- */
  function renderPreview() {
    const t = tpl();
    const box = $('#preview-box');
    box.innerHTML = window.CVRender.html(state.data, t, { color: state.color || t.color, photo: state.photo ?? t.photo });
    fitPreview();
  }
  function fitPreview() {
    const box = $('#preview-box');
    const sheet = box.querySelector('.cv-sheet'); if (!sheet) return;
    const w = box.parentElement.clientWidth - 40;
    const scale = Math.min(w / 794, 1);
    box.style.width = 794 * scale + 'px';
    sheet.style.transform = `scale(${scale})`;
    box.style.height = sheet.offsetHeight * scale + 'px';
  }
  window.addEventListener('resize', debounce(fitPreview, 100));
  const update = debounce(() => { renderPreview(); saveDraft(); }, 120);

  /* ---------------- Template & design ---------------- */
  function renderDesign() {
    $('#tpl-picker').innerHTML = templates.map((t) => `
      <button class="rounded-lg border-2 p-1 text-left transition ${t.id === state.templateId ? 'border-brand' : 'border-slate-200 hover:border-navy'}" data-tpl="${t.id}" title="${escapeHtml(t.name)}">
        <div class="cv-fit rounded bg-white" style="aspect-ratio:1/1.3">${window.CVRender.html(DATA.sampleResume, t, {})}</div>
        <p class="text-[11px] font-semibold mt-1 truncate">${escapeHtml(t.name)}</p>
      </button>`).join('');
    $$('#tpl-picker .cv-fit').forEach((el) => window.CVRender.fit(el));
    const current = state.color || tpl().color;
    $('#color-picker').innerHTML = COLORS.map((c) => `<button class="color-swatch ${c === current ? 'active' : ''}" data-color="${c}" style="background:${c}" title="${c}"></button>`).join('');
    $('#custom-color').value = current;
    $('#show-photo').checked = state.photo ?? tpl().photo;
  }
  $('#tpl-picker').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tpl]'); if (!b) return;
    state.templateId = b.dataset.tpl; state.color = null; state.photo = null;
    renderDesign(); update();
  });
  $('#color-picker').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]'); if (!b) return;
    state.color = b.dataset.color; renderDesign(); update();
  });
  $('#custom-color').addEventListener('input', (e) => { state.color = e.target.value; $$('#color-picker .color-swatch').forEach((s) => s.classList.remove('active')); update(); });
  $('#show-photo').addEventListener('change', (e) => { state.photo = e.target.checked; update(); });

  /* ---------------- Personal + summary ---------------- */
  function fillSimpleFields() {
    $('#cv-name').value = state.name || 'My CV';
    $$('[data-p]').forEach((inp) => { inp.value = state.data.personal[inp.dataset.p] || ''; });
    $('#summary').value = state.data.summary || '';
    $('#summary-count').textContent = (state.data.summary || '').length;
    $('#certifications').value = (state.data.certifications || []).join('\n');
    $('#languages').value = (state.data.languages || []).join('\n');
  }
  $('#personal-fields').addEventListener('input', (e) => { const k = e.target.dataset.p; if (!k) return; state.data.personal[k] = e.target.value; update(); });
  $('#p-photo').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 1024 * 1024) return toast('Please choose an image under 1 MB.', 'error');
    const reader = new FileReader();
    reader.onload = () => { state.data.personal.photo = reader.result; state.photo = true; $('#show-photo').checked = true; update(); };
    reader.readAsDataURL(f);
  });
  $('#summary').addEventListener('input', (e) => { state.data.summary = e.target.value; $('#summary-count').textContent = e.target.value.length; update(); });
  $('#cv-name').addEventListener('input', (e) => { state.name = e.target.value; saveDraft(); });
  ['certifications', 'languages'].forEach((k) => $('#' + k).addEventListener('input', (e) => { state.data[k] = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean); update(); }));

  /* ---------------- Repeatable sections ---------------- */
  const SCHEMA = {
    experience: { blank: () => ({ role: '', company: '', location: '', start: '', end: '', bullets: [''] }), fields: [['role', 'Job title'], ['company', 'Company'], ['location', 'Location'], ['start', 'Start (e.g. Jan 2022)'], ['end', 'End (e.g. Present)']], label: 'Experience' },
    education: { blank: () => ({ degree: '', school: '', start: '', end: '', details: '' }), fields: [['degree', 'Degree'], ['school', 'School / University'], ['start', 'Start year'], ['end', 'End year'], ['details', 'Details (CGPA, honours…)']], label: 'Education' },
    projects: { blank: () => ({ name: '', description: '' }), fields: [['name', 'Project name'], ['description', 'Short description']], label: 'Project' },
  };

  function renderList(key) {
    const items = state.data[key] || [];
    const s = SCHEMA[key];
    $(`#${key}-list`).innerHTML = items.map((it, i) => `
      <div class="repeat-item" data-key="${key}" data-index="${i}">
        <div class="flex justify-between items-center mb-3">
          <p class="font-semibold text-sm text-navy">${s.label} ${i + 1}</p>
          <div class="flex gap-1">
            <button class="w-8 h-8 rounded hover:bg-slate-200" data-move="-1" title="Move up" ${i === 0 ? 'disabled' : ''}><i class="fa-solid fa-arrow-up text-xs"></i></button>
            <button class="w-8 h-8 rounded hover:bg-slate-200" data-move="1" title="Move down" ${i === items.length - 1 ? 'disabled' : ''}><i class="fa-solid fa-arrow-down text-xs"></i></button>
            <button class="w-8 h-8 rounded hover:bg-red-50 text-red-600" data-remove title="Remove"><i class="fa-solid fa-trash text-xs"></i></button>
          </div>
        </div>
        <div class="grid sm:grid-cols-2 gap-3">
          ${s.fields.map(([f, label]) => `<div class="${f === 'description' || f === 'details' ? 'sm:col-span-2' : ''}"><label class="form-label">${label}</label><input class="form-input" data-field="${f}" value="${escapeHtml(it[f] || '')}"></div>`).join('')}
        </div>
        ${key === 'experience' ? `
          <label class="form-label mt-3">Achievements (one per line — start with an action verb, add numbers)</label>
          <textarea class="form-input" rows="4" data-field="bullets">${escapeHtml((it.bullets || []).join('\n'))}</textarea>` : ''}
      </div>`).join('') || `<p class="text-sm text-slate-500">No ${s.label.toLowerCase()} added yet.</p>`;
  }
  const renderLists = () => Object.keys(SCHEMA).forEach(renderList);

  document.addEventListener('input', (e) => {
    const field = e.target.dataset.field; const item = e.target.closest('.repeat-item');
    if (!field || !item) return;
    const { key, index } = item.dataset;
    state.data[key][index][field] = field === 'bullets' ? e.target.value.split('\n') : e.target.value;
    update();
  });
  document.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { const k = add.dataset.add; state.data[k] = state.data[k] || []; state.data[k].push(SCHEMA[k].blank()); renderList(k); update(); return; }
    const item = e.target.closest('.repeat-item'); if (!item) return;
    const { key } = item.dataset; const i = +item.dataset.index; const arr = state.data[key];
    if (e.target.closest('[data-remove]')) { arr.splice(i, 1); renderList(key); update(); }
    const mv = e.target.closest('[data-move]');
    if (mv) { const j = i + +mv.dataset.move; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; renderList(key); update(); }
  });

  /* ---------------- Skills ---------------- */
  function renderSkills() {
    $('#skill-tags').innerHTML = (state.data.skills || []).map((s, i) => `<span class="pill pill-navy">${escapeHtml(s)} <button data-skill-rm="${i}" aria-label="Remove ${escapeHtml(s)}"><i class="fa-solid fa-xmark"></i></button></span>`).join('');
  }
  function addSkill() {
    const v = $('#skill-input').value.trim(); if (!v) return;
    v.split(',').map((s) => s.trim()).filter(Boolean).forEach((s) => { if (!state.data.skills.includes(s)) state.data.skills.push(s); });
    $('#skill-input').value = ''; renderSkills(); update();
  }
  $('#skill-add').addEventListener('click', addSkill);
  $('#skill-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } });
  $('#skill-tags').addEventListener('click', (e) => { const b = e.target.closest('[data-skill-rm]'); if (!b) return; state.data.skills.splice(+b.dataset.skillRm, 1); renderSkills(); update(); });

  /* ---------------- Toolbar ---------------- */
  function renderAll() { renderDesign(); fillSimpleFields(); renderLists(); renderSkills(); renderPreview(); }

  $('#sample-btn').addEventListener('click', () => { state.data = clone(DATA.sampleResume); renderAll(); saveDraft(); toast('Sample content loaded.', 'info'); });
  $('#reset-btn').addEventListener('click', () => { state.data = emptyResume(); state.id = null; renderAll(); saveDraft(); toast('Form cleared.', 'info'); });

  $('#ats-btn').addEventListener('click', () => {
    sessionStorage.setItem('cvx_check_text', window.CVRender.toText(state.data));
    location.href = 'index.html#ats-checker';
  });

  $('#pdf-btn').addEventListener('click', () => {
    const t = tpl();
    const html = window.CVRender.html(state.data, t, { color: state.color || t.color, photo: state.photo ?? t.photo });
    const base = location.href.replace(/[^/]*$/, '');
    const w = window.open('', '_blank');
    if (!w) return toast('Please allow pop-ups to download your PDF.', 'error');
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(state.name || 'CV')}</title><base href="${base}">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
      <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
      <link rel="stylesheet" href="assets/css/style.css"><style>body{margin:0}.cv-sheet{margin:0 auto}</style></head>
      <body>${html}<script>window.onload=function(){setTimeout(function(){window.print();},400)}<\/script></body></html>`);
    w.document.close();
  });

  $('#save-btn').addEventListener('click', async () => {
    if (!Auth.isLoggedIn()) { localStorage.setItem(LS_KEY, JSON.stringify(state)); return Auth.require('Sign in to save your CV to your account. Your draft is kept in this browser.'); }
    const btn = $('#save-btn'); setLoading(btn, true, 'Saving…');
    const body = { name: state.name, templateId: state.templateId, color: state.color, photo: state.photo, data: state.data };
    try {
      const res = state.id ? await api(`/resumes/${state.id}`, { method: 'PUT', body }) : await api('/resumes', { method: 'POST', body });
      state.id = res.resume._id; saveDraft();
      toast('CV saved to your account.', 'success');
      $('#save-status').textContent = `Saved to your account · ${new Date().toLocaleTimeString()}`;
    } catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
  });

  // Mobile edit/preview switch
  $('#view-switch').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]'); if (!b) return;
    $$('#view-switch .chip').forEach((c) => c.classList.toggle('active', c === b));
    const preview = b.dataset.view === 'preview';
    $('#editor-pane').classList.toggle('hidden', preview);
    $('#preview-pane').classList.toggle('hidden', !preview);
    fitPreview();
  });

  /* ---------------- Init ---------------- */
  async function init() {
    const tParam = qsParam('template'); const cParam = qsParam('color'); const idParam = qsParam('id');
    if (tParam && templates.some((t) => t.id === tParam)) { state.templateId = tParam; state.color = cParam || null; state.photo = null; }
    renderAll();
    if (idParam && Auth.isLoggedIn()) {
      try {
        const { resume } = await api(`/resumes/${idParam}`);
        state = { id: resume._id, name: resume.name, templateId: resume.templateId, color: resume.color, photo: resume.photo, data: Object.assign(emptyResume(), resume.data) };
        renderAll(); toast('CV loaded from your account.', 'success');
      } catch (err) { toast(err.message, 'error'); }
    }
    try { const d = await api('/templates', { auth: false, timeout: 5000 }); if (d?.templates?.length) { templates = d.templates; renderDesign(); } } catch { /* offline: keep local list */ }
  }
  init();
})();
