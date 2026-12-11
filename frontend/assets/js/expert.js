/* =========================================================
   CV-Explore — Expert pool + expert customization request
   ========================================================= */
(function () {
  'use strict';
  const { $, api, toast, escapeHtml, debounce, validateForm, setLoading, Auth } = window.CVX;
  let experts = window.CVX_DATA.experts.map((x, i) => ({ ...x, _id: 'local-' + i }));

  function render() {
    const q = $('#expert-search').value.trim().toLowerCase();
    const list = experts.filter((x) => !q || [x.name, x.title, x.company, ...x.specialties].join(' ').toLowerCase().includes(q));
    $('#expert-grid').innerHTML = list.map((x) => `
      <div class="card card-hover p-6 flex flex-col">
        <div class="flex items-center gap-4">
          <div class="w-16 h-16 rounded-full grid place-items-center text-xl font-bold text-white shrink-0" style="background:${escapeHtml(x.color)}">${escapeHtml(x.initials)}</div>
          <div><h3 class="font-bold">${escapeHtml(x.name)}</h3><p class="text-xs text-slate-500">${escapeHtml(x.company)}</p></div>
        </div>
        <p class="text-sm font-medium text-navy mt-4">${escapeHtml(x.title)}</p>
        <p class="text-sm mt-1"><i class="fa-solid fa-star text-brand"></i> <strong>${x.rating}</strong> <span class="text-slate-500">(${x.reviews}) · ${x.years} yrs</span></p>
        <div class="flex flex-wrap gap-1 mt-3">${x.specialties.map((s) => `<span class="pill pill-navy">${escapeHtml(s)}</span>`).join('')}</div>
        <button class="btn btn-outline btn-sm mt-auto pt-2 !mt-5" data-pick="${x._id}">Choose ${escapeHtml(x.name.split(' ')[0])}</button>
      </div>`).join('') || '<p class="text-slate-500">No experts match your search.</p>';
    const sel = $('#e-expert'); const cur = sel.value;
    sel.innerHTML = '<option value="">Any available expert</option>' + experts.map((x) => `<option value="${x._id}">${escapeHtml(x.name)} — ${escapeHtml(x.title)}</option>`).join('');
    sel.value = cur;
  }

  $('#expert-search').addEventListener('input', debounce(render, 200));
  $('#expert-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]'); if (!b) return;
    $('#e-expert').value = b.dataset.pick;
    $('#request').scrollIntoView({ behavior: 'smooth' });
    toast('Expert selected. Fill in the form to continue.', 'info');
  });

  const form = $('#expert-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) return toast('Please fix the highlighted fields.', 'error');
    const file = $('#e-cv').files[0];
    if (file.size > 2 * 1024 * 1024) return toast('CV must be under 2 MB.', 'error');
    if (!Auth.require('Please sign in to request expert help.')) return;
    const fd = new FormData(form);
    if (String(fd.get('expert')).startsWith('local-')) fd.delete('expert');
    const btn = form.querySelector('[type=submit]'); setLoading(btn, true, 'Submitting…');
    try {
      await api('/expert-requests', { method: 'POST', form: fd });
      toast('Request submitted! Track it in your dashboard.', 'success', 5000);
      form.reset();
      setTimeout(() => { location.href = 'dashboard.html#requests'; }, 1200);
    } catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
  });

  api('/experts', { auth: false, timeout: 5000 }).then((d) => { if (d?.experts?.length) { experts = d.experts; render(); } }).catch(() => {});
  render();
})();
