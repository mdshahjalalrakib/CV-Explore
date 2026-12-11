/* =========================================================
   CV-Explore — CV Templates gallery (filters + live previews)
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, escapeHtml } = window.CVX;
  const DATA = window.CVX_DATA;
  const COLORS = ['#0b2e6b', '#ff6a00', '#111827', '#0f766e', '#7c3aed', '#c2410c', '#0e7490', '#be123c'];
  const state = { cat: 'all', color: null, photo: 'all', cols: 'all', templates: DATA.templates };

  $('#color-filter').innerHTML = `<button class="color-swatch active" data-color="" title="Original colors" style="background:conic-gradient(#0b2e6b 0 25%,#ff6a00 0 50%,#0f766e 0 75%,#7c3aed 0)"></button>` +
    COLORS.map((c) => `<button class="color-swatch" data-color="${c}" title="${c}" style="background:${c}"></button>`).join('');

  function filtered() {
    return state.templates.filter((t) =>
      (state.cat === 'all' || t.tags.includes(state.cat) || t.category === state.cat) &&
      (state.photo === 'all' || (state.photo === 'yes') === !!t.photo) &&
      (state.cols === 'all' || t.columns === state.cols));
  }

  function render() {
    const list = filtered();
    $('#tpl-count').textContent = `${list.length} template${list.length !== 1 ? 's' : ''}`;
    $('#tpl-empty').classList.toggle('hidden', list.length > 0);
    $('#tpl-grid').innerHTML = list.map((t) => {
      const color = state.color || t.color;
      return `
      <article class="tpl-card card card-hover p-3">
        <div class="tpl-frame cv-fit border border-slate-100">
          ${window.CVRender.html(DATA.sampleResume, t, { color })}
          <div class="tpl-overlay">
            <button class="btn bg-white text-navy btn-sm" data-preview="${t.id}"><i class="fa-regular fa-eye"></i> Preview</button>
            <a class="btn btn-primary btn-sm" href="builder.html?template=${t.id}&color=${encodeURIComponent(color)}">Use template</a>
          </div>
        </div>
        <div class="px-2 pt-4 pb-2 flex justify-between items-start gap-3">
          <div><h3 class="font-bold">${escapeHtml(t.name)}</h3><p class="text-sm text-slate-500 mt-0.5">${escapeHtml(t.description)}</p></div>
          ${t.tags.includes('ATS') ? '<span class="pill pill-green shrink-0"><i class="fa-solid fa-robot"></i> ATS</span>' : ''}
        </div>
        <div class="lg:hidden mt-2"><a class="btn btn-outline btn-sm btn-block" href="builder.html?template=${t.id}&color=${encodeURIComponent(color)}">Use template</a></div>
      </article>`;
    }).join('');
    fitAll();
  }

  function fitAll() { $$('.tpl-frame.cv-fit, #preview-frame').forEach((el) => window.CVRender.fit(el)); }
  window.addEventListener('resize', window.CVX.debounce(fitAll, 120));

  function bindChips(containerSel, key, attr) {
    $(containerSel).addEventListener('click', (e) => {
      const b = e.target.closest(`[data-${attr}]`); if (!b) return;
      $$(`${containerSel} [data-${attr}]`).forEach((x) => x.classList.toggle('active', x === b));
      state[key] = b.dataset[attr] || null;
      render();
    });
  }
  bindChips('#cat-filter', 'cat', 'cat');
  bindChips('#photo-filter', 'photo', 'v');
  bindChips('#col-filter', 'cols', 'v');
  bindChips('#color-filter', 'color', 'color');

  $('#reset-filters').addEventListener('click', () => {
    Object.assign(state, { cat: 'all', color: null, photo: 'all', cols: 'all' });
    ['#cat-filter', '#photo-filter', '#col-filter', '#color-filter'].forEach((s) => $$(`${s} > *`).forEach((b, i) => b.classList.toggle('active', i === 0)));
    render();
  });

  $('#tpl-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-preview]'); if (!b) return;
    const t = state.templates.find((x) => x.id === b.dataset.preview);
    const color = state.color || t.color;
    $('#preview-title').textContent = t.name;
    $('#preview-use').href = `builder.html?template=${t.id}&color=${encodeURIComponent(color)}`;
    $('#preview-frame').innerHTML = window.CVRender.html(DATA.sampleResume, t, { color });
    $('#preview-modal').classList.add('open');
    requestAnimationFrame(() => window.CVRender.fit($('#preview-frame')));
  });

  // Load templates from the API when available (keeps the local list otherwise)
  api('/templates', { auth: false, timeout: 5000 }).then((d) => { if (d?.templates?.length) { state.templates = d.templates; render(); } }).catch(() => {});

  render();
  // Pre-select a category from the URL, e.g. templates.html?cat=ATS
  const cat = window.CVX.qsParam('cat');
  if (cat) $$('#cat-filter [data-cat]').find((b) => b.dataset.cat === cat)?.click();
})();
