/* =========================================================
   CV-Explore — Find Job (search, filters, pagination, save & apply)
   Uses GET /api/jobs; falls back to local sample jobs when the API is offline.
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, escapeHtml, debounce, qsParam, formatMoney, timeAgo, Auth } = window.CVX;
  const PER_PAGE = 6;
  const LOGO_COLORS = ['#0b2e6b', '#ff6a00', '#0e7490', '#7c3aed', '#15803d', '#be123c', '#c2410c', '#1f63c6'];
  const localJobs = window.CVX_DATA.jobs.map((j, i) => ({ ...j, _id: 'local-' + i }));
  const state = { page: 1, total: 0, jobs: [], offline: false, saved: new Set(JSON.parse(localStorage.getItem('cvx_saved_jobs') || '[]')) };

  const colorFor = (name) => LOGO_COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % LOGO_COLORS.length];
  const logo = (c) => `<div class="company-logo" style="background:${colorFor(c)}">${escapeHtml(c.split(/\s+/).map((w) => w[0]).slice(0, 2).join(''))}</div>`;
  const salary = (j) => (j.salaryMin ? `${formatMoney(j.salaryMin)} – ${formatMoney(j.salaryMax)}/mo` : 'Negotiable');

  // Category options
  const cats = [...new Set(localJobs.map((j) => j.category))].sort();
  $('#f-category').insertAdjacentHTML('beforeend', cats.map((c) => `<option>${escapeHtml(c)}</option>`).join(''));

  function filters() {
    const group = (g) => $$(`[data-group="${g}"] input:checked`).map((i) => i.value);
    return { q: $('#q').value.trim(), location: $('#loc').value.trim(), category: $('#f-category').value, type: group('type'), workMode: group('workMode'), experience: group('experience'), verified: $('#f-verified').checked, sort: $('#sort').value };
  }

  function filterLocal(f) {
    const q = f.q.toLowerCase(); const loc = f.location.toLowerCase();
    let list = localJobs.filter((j) =>
      (!q || [j.title, j.company, j.category, ...(j.skills || [])].join(' ').toLowerCase().includes(q)) &&
      (!loc || j.location.toLowerCase().includes(loc) || (loc === 'remote' && j.workMode === 'Remote')) &&
      (!f.category || j.category === f.category) &&
      (!f.type.length || f.type.includes(j.type)) && (!f.workMode.length || f.workMode.includes(j.workMode)) &&
      (!f.experience.length || f.experience.includes(j.experience)) && (!f.verified || j.verified));
    list = sortJobs(list, f.sort);
    return { jobs: list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE), total: list.length };
  }
  function sortJobs(list, sort) {
    const l = [...list];
    if (sort === 'salary') l.sort((a, b) => (b.salaryMax || 0) - (a.salaryMax || 0));
    else if (sort === 'title') l.sort((a, b) => a.title.localeCompare(b.title));
    else l.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
    return l;
  }

  async function load() {
    const f = filters();
    $('#job-list').innerHTML = Array.from({ length: 3 }, () => '<div class="skeleton h-36"></div>').join('');
    const params = new URLSearchParams({ page: state.page, limit: PER_PAGE, sort: f.sort });
    ['q', 'location', 'category'].forEach((k) => f[k] && params.set(k, f[k]));
    ['type', 'workMode', 'experience'].forEach((k) => f[k].length && params.set(k, f[k].join(',')));
    if (f.verified) params.set('verified', 'true');
    try {
      const d = await api('/jobs?' + params, { auth: false, timeout: 6000 });
      state.jobs = d.jobs; state.total = d.total; state.offline = false;
    } catch (err) {
      const r = filterLocal(f); state.jobs = r.jobs; state.total = r.total; state.offline = true;
    }
    render();
  }

  function card(j) {
    const saved = state.saved.has(j._id);
    return `
      <article class="job-card card p-5 cursor-pointer" data-job="${j._id}" tabindex="0">
        <div class="flex gap-4">
          ${logo(j.company)}
          <div class="flex-1 min-w-0">
            <div class="flex justify-between gap-3">
              <div class="min-w-0">
                <h3 class="font-bold text-lg leading-snug hover:text-navy">${escapeHtml(j.title)}</h3>
                <p class="text-sm text-slate-600">${escapeHtml(j.company)} · <i class="fa-solid fa-location-dot text-xs"></i> ${escapeHtml(j.location)}</p>
              </div>
              <button class="shrink-0 w-10 h-10 rounded-full hover:bg-brand-50 ${saved ? 'text-brand' : 'text-slate-400'}" data-save="${j._id}" aria-label="${saved ? 'Unsave' : 'Save'} job"><i class="fa-${saved ? 'solid' : 'regular'} fa-bookmark"></i></button>
            </div>
            <div class="flex flex-wrap gap-2 mt-3">
              <span class="pill pill-navy">${escapeHtml(j.type)}</span><span class="pill pill-navy">${escapeHtml(j.workMode)}</span><span class="pill pill-navy">${escapeHtml(j.experience)} level</span>
              ${j.verified ? '<span class="pill pill-green"><i class="fa-solid fa-circle-check"></i> Real</span>' : '<span class="pill pill-amber"><i class="fa-solid fa-hourglass-half"></i> Verifying</span>'}
            </div>
            <div class="flex flex-wrap justify-between gap-2 mt-3 text-sm">
              <p class="font-semibold text-navy">${salary(j)}</p>
              <p class="text-slate-500">${timeAgo(j.postedAt)}</p>
            </div>
          </div>
        </div>
      </article>`;
  }

  function render() {
    const { jobs, total } = state;
    $('#result-count').innerHTML = `<strong>${total}</strong> job${total !== 1 ? 's' : ''} found${state.offline ? ' <span class="pill pill-amber ml-2">offline demo data</span>' : ''}`;
    $('#job-list').innerHTML = jobs.length ? jobs.map(card).join('') : `
      <div class="card p-10 text-center"><i class="fa-solid fa-briefcase text-4xl text-slate-300"></i><p class="mt-3 font-semibold">No jobs match your search</p><p class="text-sm text-slate-500">Try a different keyword or clear the filters.</p></div>`;
    const pages = Math.ceil(total / PER_PAGE);
    $('#pagination').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button class="w-10 h-10 rounded-lg font-semibold ${i + 1 === state.page ? 'bg-navy text-white' : 'bg-white border border-slate-200 hover:border-navy'}" data-page="${i + 1}">${i + 1}</button>`).join('') : '';
  }

  function openJob(id) {
    const j = state.jobs.find((x) => x._id === id); if (!j) return;
    $('#job-detail').innerHTML = `
      <div class="p-6 border-b border-slate-100 flex gap-4 items-start">
        ${logo(j.company)}
        <div class="flex-1"><h3 class="text-xl font-bold">${escapeHtml(j.title)}</h3><p class="text-slate-600">${escapeHtml(j.company)} · ${escapeHtml(j.location)}</p></div>
        <button data-modal-close class="w-9 h-9 rounded-full hover:bg-slate-100" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="p-6 space-y-5">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div class="bg-slate-50 rounded-lg p-3"><p class="text-slate-500 text-xs">Salary</p><p class="font-semibold">${salary(j)}</p></div>
          <div class="bg-slate-50 rounded-lg p-3"><p class="text-slate-500 text-xs">Type</p><p class="font-semibold">${escapeHtml(j.type)}</p></div>
          <div class="bg-slate-50 rounded-lg p-3"><p class="text-slate-500 text-xs">Mode</p><p class="font-semibold">${escapeHtml(j.workMode)}</p></div>
          <div class="bg-slate-50 rounded-lg p-3"><p class="text-slate-500 text-xs">Level</p><p class="font-semibold">${escapeHtml(j.experience)}</p></div>
        </div>
        <div><h4 class="font-bold mb-2">About the role</h4><p class="text-slate-600">${escapeHtml(j.description)}</p></div>
        <div><h4 class="font-bold mb-2">Skills</h4><div class="flex flex-wrap gap-2">${(j.skills || []).map((s) => `<span class="pill pill-orange">${escapeHtml(s)}</span>`).join('')}</div></div>
        <div class="bg-navy-50 rounded-xl p-4 text-sm"><i class="fa-solid fa-lightbulb text-brand mr-1"></i> Tip: copy this job's skills into the ATS checker's job description box to see how well your CV matches.</div>
        <div class="flex flex-col sm:flex-row gap-3">
          <button class="btn btn-primary flex-1" data-apply="${j._id}"><i class="fa-solid fa-paper-plane"></i> Apply now</button>
          <button class="btn btn-outline flex-1" data-match="${j._id}"><i class="fa-solid fa-bullseye"></i> Check my CV match</button>
        </div>
      </div>`;
    $('#job-modal').classList.add('open');
  }

  async function toggleSave(id) {
    const was = state.saved.has(id);
    was ? state.saved.delete(id) : state.saved.add(id);
    localStorage.setItem('cvx_saved_jobs', JSON.stringify([...state.saved]));
    render();
    toast(was ? 'Removed from saved jobs.' : 'Job saved.', 'success');
    if (Auth.isLoggedIn() && !id.startsWith('local-')) api(`/jobs/${id}/save`, { method: 'POST' }).catch(() => {});
  }

  async function apply(id) {
    if (!Auth.require('Please sign in to apply for jobs.')) return;
    if (id.startsWith('local-')) return toast('Demo mode: start the backend to submit real applications.', 'info');
    try { const d = await api(`/jobs/${id}/apply`, { method: 'POST' }); toast(d.message || 'Application submitted!', 'success'); $('#job-modal').classList.remove('open'); }
    catch (err) { toast(err.message, err.status === 409 ? 'info' : 'error'); }
  }

  /* ---------------- Events ---------------- */
  $('#search-form').addEventListener('submit', (e) => { e.preventDefault(); state.page = 1; load(); $('#job-list').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  $('#filters').addEventListener('change', () => { state.page = 1; load(); });
  $('#sort').addEventListener('change', () => { state.page = 1; load(); });
  $('#q').addEventListener('input', debounce(() => { state.page = 1; load(); }, 450));
  $('#clear-filters').addEventListener('click', () => { $$('#filters input[type=checkbox]').forEach((i) => (i.checked = false)); $('#f-category').value = ''; state.page = 1; load(); });
  $('#filters-toggle').addEventListener('click', () => $('#filters').classList.toggle('hidden'));
  $('#pagination').addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (!b) return; state.page = +b.dataset.page; load(); $('#result-count').scrollIntoView({ behavior: 'smooth' }); });

  $('#job-list').addEventListener('click', (e) => {
    const s = e.target.closest('[data-save]'); if (s) { e.stopPropagation(); toggleSave(s.dataset.save); return; }
    const c = e.target.closest('[data-job]'); if (c) openJob(c.dataset.job);
  });
  $('#job-list').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const c = e.target.closest('[data-job]'); if (c) openJob(c.dataset.job); } });
  $('#job-detail').addEventListener('click', (e) => {
    const a = e.target.closest('[data-apply]'); if (a) return apply(a.dataset.apply);
    const m = e.target.closest('[data-match]');
    if (m) { const j = state.jobs.find((x) => x._id === m.dataset.match); sessionStorage.setItem('cvx_jd', `${j.title}\n${j.description}\nSkills: ${(j.skills || []).join(', ')}`); location.href = 'index.html#ats-checker'; }
  });

  /* ---------------- Live verified list in hero ---------------- */
  function renderLive() {
    const top = sortJobs(localJobs.filter((j) => j.verified), 'newest').slice(0, 5);
    $('#live-count').textContent = localJobs.filter((j) => j.verified).length * 37;
    $('#live-list').innerHTML = top.map((j) => `
      <div class="flex items-center gap-3 border-b border-slate-100 pb-3 last:border-0">
        <div class="company-logo !w-9 !h-9 !rounded-lg text-xs" style="background:${colorFor(j.company)}">${escapeHtml(j.company[0])}</div>
        <div class="flex-1 min-w-0"><p class="font-semibold text-sm truncate">${escapeHtml(j.title)}</p><p class="text-xs text-slate-500 truncate">${escapeHtml(j.company)} · ${escapeHtml(j.location)}</p></div>
        <span class="text-xs font-semibold text-green-600"><i class="fa-solid fa-check"></i> Real</span>
      </div>`).join('');
  }

  // Init from URL (?q=...&location=...)
  if (qsParam('q')) $('#q').value = qsParam('q');
  if (qsParam('location')) $('#loc').value = qsParam('location');
  renderLive();
  load();
})();
