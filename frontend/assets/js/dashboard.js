/* =========================================================
   CV-Explore — User dashboard (GET /api/users/me/dashboard)
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, escapeHtml, timeAgo, formatMoney, validateForm, setLoading, Auth } = window.CVX;
  if (!Auth.require('Please sign in to view your dashboard.')) return;

  let data = { resumes: [], analyses: [], savedJobs: [], applications: [], requests: [] };
  let tab = (location.hash || '#resumes').slice(1);

  const STATUS_PILL = { pending: 'pill-amber', 'in-progress': 'pill-navy', delivered: 'pill-green', cancelled: 'pill-red', applied: 'pill-navy', reviewed: 'pill-amber', shortlisted: 'pill-green', rejected: 'pill-red' };
  const scoreClass = (s) => (s >= 80 ? 'pill-green' : s >= 60 ? 'pill-amber' : 'pill-red');
  const empty = (icon, text, href, cta) => `<div class="card p-10 text-center"><i class="fa-solid ${icon} text-4xl text-slate-300"></i><p class="mt-3 text-slate-500">${text}</p>${href ? `<a href="${href}" class="btn btn-primary btn-sm mt-4">${cta}</a>` : ''}</div>`;

  function header() {
    const u = Auth.user;
    $('#dash-name').textContent = u.name;
    $('#dash-avatar').textContent = u.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();
    $('#dash-plan').textContent = (u.plan || 'free') + ' plan';
    const best = data.analyses.reduce((m, a) => Math.max(m, a.score), 0);
    const stats = [['fa-file-lines', 'Saved CVs', data.resumes.length], ['fa-chart-line', 'Best ATS score', best ? best + '/100' : '—'], ['fa-paper-plane', 'Applications', data.applications.length], ['fa-user-tie', 'Expert requests', data.requests.length]];
    $('#dash-stats').innerHTML = stats.map(([i, l, v]) => `<div class="card p-5 flex items-center gap-4"><div class="icon-badge navy"><i class="fa-solid ${i}"></i></div><div><p class="text-2xl font-bold">${v}</p><p class="text-xs text-slate-500">${l}</p></div></div>`).join('');
  }

  const PANELS = {
    resumes: () => (data.resumes.length ? `<div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">${data.resumes.map((r) => `
      <div class="card p-5">
        <div class="flex justify-between items-start gap-3"><div class="icon-badge"><i class="fa-solid fa-file-lines"></i></div><span class="pill pill-navy">${escapeHtml(r.templateId)}</span></div>
        <h3 class="font-bold mt-4 truncate">${escapeHtml(r.name)}</h3>
        <p class="text-xs text-slate-500">Updated ${timeAgo(r.updatedAt)}</p>
        <div class="flex gap-2 mt-4"><a href="builder.html?id=${r._id}" class="btn btn-navy btn-sm flex-1"><i class="fa-solid fa-pen"></i> Edit</a><button class="btn btn-ghost btn-sm text-red-600" data-del-resume="${r._id}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></div>
      </div>`).join('')}</div>` : empty('fa-file-circle-plus', 'You have no saved CVs yet.', 'templates.html', 'Choose a template')),

    analyses: () => (data.analyses.length ? `<div class="card overflow-x-auto"><table class="w-full text-sm min-w-[520px]"><thead class="bg-slate-50 text-left"><tr><th class="p-4">File</th><th class="p-4">Score</th><th class="p-4">Issues</th><th class="p-4">Keyword match</th><th class="p-4">Date</th><th class="p-4"></th></tr></thead><tbody class="divide-y divide-slate-100">${data.analyses.map((a) => `
      <tr><td class="p-4 font-medium">${escapeHtml(a.fileName)}</td><td class="p-4"><span class="pill ${scoreClass(a.score)}">${a.score}/100</span></td><td class="p-4">${a.issues}</td><td class="p-4">${a.matchPercent != null ? a.matchPercent + '%' : '—'}</td><td class="p-4 text-slate-500">${timeAgo(a.createdAt)}</td><td class="p-4 text-right"><button class="text-red-600" data-del-analysis="${a._id}" aria-label="Delete"><i class="fa-solid fa-trash"></i></button></td></tr>`).join('')}</tbody></table></div>`
      : empty('fa-chart-line', 'No ATS checks yet.', 'index.html#ats-checker', 'Check my CV')),

    jobs: () => {
      const apps = data.applications.length ? data.applications.map((a) => `<div class="card p-4 flex justify-between items-center gap-3"><div class="min-w-0"><p class="font-semibold truncate">${escapeHtml(a.job?.title || 'Job removed')}</p><p class="text-sm text-slate-500">${escapeHtml(a.job?.company || '')} · applied ${timeAgo(a.createdAt)}</p></div><span class="pill ${STATUS_PILL[a.status] || 'pill-navy'} capitalize">${escapeHtml(a.status)}</span></div>`).join('') : '<p class="text-sm text-slate-500">No applications yet.</p>';
      const saved = data.savedJobs.length ? data.savedJobs.map((j) => `<div class="card p-4 flex justify-between items-center gap-3"><div class="min-w-0"><p class="font-semibold truncate">${escapeHtml(j.title)}</p><p class="text-sm text-slate-500">${escapeHtml(j.company)} · ${escapeHtml(j.location)} · ${formatMoney(j.salaryMin)}+</p></div><a href="jobs.html?q=${encodeURIComponent(j.title)}" class="btn btn-ghost btn-sm">View</a></div>`).join('') : '<p class="text-sm text-slate-500">No saved jobs yet.</p>';
      return `<div class="grid lg:grid-cols-2 gap-6"><div><h2 class="font-bold mb-3">Applications</h2><div class="space-y-3">${apps}</div></div><div><h2 class="font-bold mb-3">Saved jobs</h2><div class="space-y-3">${saved}</div></div></div><a href="jobs.html" class="btn btn-primary btn-sm mt-6">Find more jobs</a>`;
    },

    requests: () => (data.requests.length ? `<div class="space-y-3">${data.requests.map((r) => `
      <div class="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div><p class="font-semibold capitalize">${escapeHtml(r.service)} · ${escapeHtml(r.targetRole)}</p><p class="text-sm text-slate-500">${r.expert ? 'Expert: ' + escapeHtml(r.expert.name) + ' · ' : ''}Requested ${timeAgo(r.createdAt)} · ${escapeHtml(r.cvFileName || '')}</p></div>
        <span class="pill ${STATUS_PILL[r.status] || 'pill-navy'} capitalize self-start">${escapeHtml(r.status)}</span>
      </div>`).join('')}</div>` : empty('fa-user-tie', 'No expert requests yet.', 'expert.html', 'Request expert help')),

    profile: () => $('#profile-tpl').innerHTML,
  };

  function renderPanel() {
    if (!PANELS[tab]) tab = 'resumes';
    $$('#dash-tabs .chip').forEach((c) => c.classList.toggle('active', c.dataset.tab === tab));
    $('#dash-panel').innerHTML = PANELS[tab]();
    if (tab === 'profile') bindProfile();
  }

  function bindProfile() {
    const u = Auth.user;
    $('#pf-name').value = u.name || ''; $('#pf-phone').value = u.phone || ''; $('#pf-headline').value = u.headline || '';
    $('#profile-form').addEventListener('submit', async (e) => {
      e.preventDefault(); if (!validateForm(e.target)) return;
      const btn = e.target.querySelector('[type=submit]'); setLoading(btn, true, 'Saving…');
      try { const d = await api('/users/me', { method: 'PUT', body: { name: $('#pf-name').value, phone: $('#pf-phone').value, headline: $('#pf-headline').value } }); Auth.save(Auth.token, d.user); header(); window.CVX.renderHeader(); toast('Profile updated.', 'success'); }
      catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
    });
    $('#password-form').addEventListener('submit', async (e) => {
      e.preventDefault(); if (!validateForm(e.target)) return;
      const btn = e.target.querySelector('[type=submit]'); setLoading(btn, true, 'Updating…');
      try { await api('/users/me/password', { method: 'PUT', body: { currentPassword: $('#pw-current').value, newPassword: $('#pw-new').value } }); e.target.reset(); toast('Password updated.', 'success'); }
      catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
    });
    $('#delete-account').addEventListener('click', async () => {
      const pw = window.prompt('Type your password to permanently delete your account:');
      if (!pw) return;
      try { await api('/users/me', { method: 'DELETE', body: { password: pw } }); toast('Account deleted.', 'info'); setTimeout(() => Auth.logout(), 800); }
      catch (err) { toast(err.message, 'error'); }
    });
  }

  $('#dash-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab; history.replaceState(null, '', '#' + tab); renderPanel(); });

  $('#dash-panel').addEventListener('click', async (e) => {
    const r = e.target.closest('[data-del-resume]');
    const a = e.target.closest('[data-del-analysis]');
    if (!r && !a) return;
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    try {
      if (r) { await api(`/resumes/${r.dataset.delResume}`, { method: 'DELETE' }); data.resumes = data.resumes.filter((x) => x._id !== r.dataset.delResume); }
      if (a) { await api(`/ats/analyses/${a.dataset.delAnalysis}`, { method: 'DELETE' }); data.analyses = data.analyses.filter((x) => x._id !== a.dataset.delAnalysis); }
      header(); renderPanel(); toast('Deleted.', 'success');
    } catch (err) { toast(err.message, 'error'); }
  });

  async function load() {
    header();
    try {
      data = await api('/users/me/dashboard');
      if (data.user) Auth.save(Auth.token, data.user);
    } catch (err) {
      toast(err.offline ? 'Server offline — showing an empty dashboard.' : err.message, 'error');
    }
    header(); renderPanel();
  }
  load();
})();
