/* =========================================================
   CV-Explore — Home page: ATS CV checker + dynamic sections
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, escapeHtml, setLoading, Auth } = window.CVX;
  const DATA = window.CVX_DATA;
  const MAX_SIZE = 2 * 1024 * 1024;
  const state = { file: null, fileName: '', fileType: '', fileSize: 0, result: null, filter: 'all' };

  /* ---------------- File selection ---------------- */
  const dz = $('#dropzone');
  const input = $('#cv-file');
  const analyzeBtn = $('#analyze-btn');

  function pickFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) return toast('Please upload a PDF or DOCX file.', 'error');
    if (file.size > MAX_SIZE) return toast('File is larger than 2 MB. Please compress it and try again.', 'error');
    Object.assign(state, { file, fileName: file.name, fileType: ext, fileSize: file.size });
    const chip = $('#file-chosen');
    chip.innerHTML = `<i class="fa-solid fa-file-${ext === 'pdf' ? 'pdf' : 'word'}"></i> ${escapeHtml(file.name)} · ${(file.size / 1024).toFixed(0)} KB`;
    chip.classList.remove('hidden');
    analyzeBtn.disabled = false;
  }

  dz.addEventListener('click', () => input.click());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  input.addEventListener('change', () => pickFile(input.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
  ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
  dz.addEventListener('drop', (e) => pickFile(e.dataTransfer.files[0]));

  $('#toggle-jd').addEventListener('click', () => {
    const wrap = $('#jd-wrap');
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) $('#job-description').focus();
  });

  /* ---------------- Client-side parsing (fallback when API is offline) ---------------- */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if ($(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(s);
    });
  }
  async function extractTextLocally(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'txt') return file.text();
    const buf = await file.arrayBuffer();
    if (ext === 'pdf') {
      await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      let text = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        let lastY = null;
        content.items.forEach((it) => {
          const y = it.transform[5];
          if (lastY !== null && Math.abs(y - lastY) > 2) text += '\n';
          text += it.str + (it.hasEOL ? '\n' : ' ');
          lastY = y;
        });
        text += '\n';
      }
      return text;
    }
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
    const out = await window.mammoth.extractRawText({ arrayBuffer: buf });
    return out.value;
  }

  /* ---------------- Analyze ---------------- */
  async function analyzeFile() {
    if (!state.file) return toast('Please choose your CV file first.', 'error');
    setLoading(analyzeBtn, true, 'Analyzing your CV…');
    const jd = $('#job-description').value;
    try {
      const fd = new FormData();
      fd.append('cv', state.file);
      fd.append('jobDescription', jd);
      const data = await api('/ats/analyze', { method: 'POST', form: fd, timeout: 45000 });
      showResult(data.result, data.text, 'Analyzed on CV-Explore server' + (data.saved ? ' · saved to your dashboard' : ''));
    } catch (err) {
      if (!err.offline) { toast(err.message, 'error'); setLoading(analyzeBtn, false); return; }
      try {
        const text = await extractTextLocally(state.file);
        const result = window.ATSEngine.analyze(text, { fileName: state.fileName, fileType: state.fileType, fileSize: state.fileSize, jobDescription: jd });
        showResult(result, text, 'Analyzed in your browser (server offline)');
      } catch (e2) {
        console.error(e2);
        toast('Could not read this file. Try another file or paste your CV text.', 'error');
      }
    } finally { setLoading(analyzeBtn, false); }
  }

  async function analyzeText(text, label) {
    const jd = $('#job-description').value;
    let result; let source = 'Analyzed in your browser';
    try {
      const data = await api('/ats/analyze-text', { method: 'POST', body: { text, jobDescription: jd, fileName: label } });
      result = data.result; source = 'Analyzed on CV-Explore server' + (data.saved ? ' · saved to your dashboard' : '');
    } catch (err) {
      result = window.ATSEngine.analyze(text, { jobDescription: jd });
    }
    state.fileName = label;
    showResult(result, text, source);
  }

  analyzeBtn.addEventListener('click', analyzeFile);
  $('#paste-analyze').addEventListener('click', () => {
    const text = $('#paste-text').value.trim();
    if (text.split(/\s+/).length < 30) return toast('Please paste the full text of your CV (at least 30 words).', 'error');
    $('#paste-modal').classList.remove('open');
    analyzeText(text, 'pasted text');
  });

  /* ---------------- Render result ---------------- */
  const CAT_LABEL = { essentials: 'ATS essentials', sections: 'Sections', content: 'Content', match: 'Job match' };
  const STATUS_ICON = { pass: 'fa-check', warn: 'fa-exclamation', fail: 'fa-xmark' };

  function scoreColor(s) { return s >= 80 ? '#16a34a' : s >= 60 ? '#f59e0b' : '#dc2626'; }

  function showResult(result, text, source) {
    state.result = result;
    $('#ats-result').classList.remove('hidden');
    $('#result-file').textContent = state.fileName || 'your CV';
    $('#cv-text').value = text || '';
    $('#analysis-source').textContent = source || '';
    $('#fix-log').innerHTML = '';
    renderScore(result);
    renderChecks();
    renderKeywords(result);
    $('#ats-result').scrollIntoView({ behavior: 'smooth' });
  }

  function renderScore(r) {
    const gauge = $('#score-gauge');
    const col = scoreColor(r.score);
    gauge.style.setProperty('--col', col);
    let v = 0;
    const tick = () => { v = Math.min(v + 2, r.score); gauge.style.setProperty('--val', v); $('#score-value').textContent = v; if (v < r.score) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    $('#score-grade').textContent = r.grade;
    $('#score-grade').style.color = col;
    const issues = r.checks.filter((c) => c.status !== 'pass').length;
    $('#score-summary').textContent = issues ? `${issues} issue${issues > 1 ? 's' : ''} to fix out of ${r.checks.length} checks` : 'All checks passed. Great job!';
    $('#category-bars').innerHTML = Object.entries(r.categories).map(([k, c]) => {
      const pct = Math.round((c.passed / c.total) * 100);
      return `<div><div class="flex justify-between"><span>${CAT_LABEL[k]}</span><span class="font-semibold">${c.passed}/${c.total}</span></div>
        <div class="h-2 rounded bg-slate-100 mt-1"><div class="h-2 rounded" style="width:${pct}%;background:${scoreColor(pct)}"></div></div></div>`;
    }).join('');
  }

  function renderChecks() {
    const r = state.result; if (!r) return;
    const f = state.filter;
    const list = r.checks.filter((c) => f === 'all' || (f === 'issues' ? c.status !== 'pass' : c.category === f))
      .sort((a, b) => ({ fail: 0, warn: 1, pass: 2 }[a.status] - { fail: 0, warn: 1, pass: 2 }[b.status]));
    $('#checks-list').innerHTML = list.length ? list.map((c) => `
      <div class="check-item">
        <span class="status-dot status-${c.status}"><i class="fa-solid ${STATUS_ICON[c.status]}"></i></span>
        <div class="flex-1">
          <div class="flex flex-wrap items-center gap-2"><p class="font-semibold">${escapeHtml(c.title)}</p><span class="pill pill-navy">${CAT_LABEL[c.category]}</span></div>
          <p class="text-sm text-slate-600 mt-0.5">${escapeHtml(c.message)}</p>
          ${c.fix ? `<p class="text-sm mt-1 text-navy"><i class="fa-solid fa-lightbulb text-brand mr-1"></i>${escapeHtml(c.fix)}</p>` : ''}
        </div>
      </div>`).join('') : `<p class="text-slate-500 text-sm">${f === 'match' ? 'Add a job description above to see keyword match.' : 'No items in this category.'}</p>`;
  }

  function renderKeywords(r) {
    const card = $('#keywords-card');
    if (!r.keywords) { card.classList.add('hidden'); return; }
    card.classList.remove('hidden');
    $('#kw-percent').textContent = r.keywords.matchPercent + '% match';
    $('#kw-found').innerHTML = r.keywords.found.map((k) => `<span class="pill pill-green">${escapeHtml(k)}</span>`).join('') || '<span class="text-sm text-slate-500">None yet</span>';
    $('#kw-missing').innerHTML = r.keywords.missing.map((k) => `<span class="pill pill-red">${escapeHtml(k)}</span>`).join('') || '<span class="text-sm text-slate-500">Nothing missing 🎉</span>';
  }

  $('#check-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filter]'); if (!b) return;
    $$('#check-tabs .chip').forEach((c) => c.classList.toggle('active', c === b));
    state.filter = b.dataset.filter; renderChecks();
  });

  /* ---------------- Fix & re-analyze ---------------- */
  $('#autofix-btn').addEventListener('click', () => {
    const { text, changes } = window.ATSEngine.autoFix($('#cv-text').value);
    $('#cv-text').value = text;
    $('#fix-log').innerHTML = changes.length
      ? `<i class="fa-solid fa-wand-magic-sparkles mr-1"></i> Applied ${changes.length} fix${changes.length > 1 ? 'es' : ''}: ${changes.map(escapeHtml).join(', ')}`
      : '<span class="text-slate-500">No automatic fixes found. Follow the suggestions above to improve your CV.</span>';
    toast(changes.length ? 'Auto-fix applied. Click Re-analyze to see your new score.' : 'Nothing to auto-fix.', changes.length ? 'success' : 'info');
  });

  $('#reanalyze-btn').addEventListener('click', () => {
    const text = $('#cv-text').value;
    const before = state.result?.score ?? 0;
    const result = window.ATSEngine.analyze(text, { fileName: state.fileName, fileType: state.fileType, fileSize: state.fileSize, jobDescription: $('#job-description').value });
    state.result = result;
    renderScore(result); renderChecks(); renderKeywords(result);
    const diff = result.score - before;
    toast(`New score: ${result.score}/100 (${diff >= 0 ? '+' : ''}${diff})`, diff >= 0 ? 'success' : 'info');
  });

  $('#copy-text-btn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('#cv-text').value); toast('CV text copied.', 'success'); } catch { toast('Copy failed.', 'error'); }
  });

  $('#download-report').addEventListener('click', () => {
    const r = state.result; if (!r) return;
    const lines = [`CV-Explore ATS Report — ${state.fileName}`, `Date: ${new Date().toLocaleString()}`, `Score: ${r.score}/100 (${r.grade})`, ''];
    Object.keys(CAT_LABEL).forEach((cat) => {
      const cs = r.checks.filter((c) => c.category === cat); if (!cs.length) return;
      lines.push(`== ${CAT_LABEL[cat]} ==`);
      cs.forEach((c) => { lines.push(`[${c.status.toUpperCase()}] ${c.title}: ${c.message}`); if (c.fix) lines.push(`   Fix: ${c.fix}`); });
      lines.push('');
    });
    if (r.keywords) lines.push(`Keyword match: ${r.keywords.matchPercent}%`, `Missing: ${r.keywords.missing.join(', ')}`);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'cv-explore-ats-report.txt'; a.click();
    URL.revokeObjectURL(a.href);
  });

  /* ---------------- "Put your score to work" tabs ---------------- */
  const WORK = {
    builder: { title: 'Turn feedback into a stronger CV', text: 'Your report flags what to fix. The CV-Explore builder helps you fix it with live preview, ATS-safe layouts and instant PDF download.', points: [['fa-table-columns', '9+ templates designed to pass ATS'], ['fa-wand-magic-sparkles', 'Live preview while you type'], ['fa-file-pdf', 'Download as PDF in one click']], href: 'builder.html', cta: 'Open CV Builder', icon: 'fa-pen-ruler' },
    templates: { title: 'Pick a template that fits your career', text: 'Filter templates by ATS-friendliness, layout, photo and color. Every template is built to be readable by both humans and machines.', points: [['fa-palette', 'Change colors in one click'], ['fa-image-portrait', 'With or without photo'], ['fa-columns', 'Single or double column']], href: 'templates.html', cta: 'Browse templates', icon: 'fa-swatchbook' },
    jobs: { title: 'Find real jobs that match your CV', text: 'Search verified job postings by position, location and type. Save jobs and apply with your ATS-ready CV.', points: [['fa-shield-halved', 'Verified postings only'], ['fa-filter', 'Filter by type, mode and level'], ['fa-bookmark', 'Save jobs to your dashboard']], href: 'jobs.html', cta: 'Search jobs', icon: 'fa-briefcase' },
    expert: { title: 'Let an expert customize your CV', text: 'Choose a certified HR expert from our pool. They rewrite and tailor your CV for your target role within 48 hours.', points: [['fa-user-tie', 'Certified HR experts & recruiters'], ['fa-bolt', '48-hour delivery'], ['fa-comments', 'Unlimited revisions for 7 days']], href: 'expert.html', cta: 'Hire an expert', icon: 'fa-user-tie' },
  };
  function renderWork(key) {
    const w = WORK[key];
    $('#work-panel').innerHTML = `
      <div>
        <h3 class="text-2xl sm:text-3xl font-bold">${w.title}</h3>
        <p class="mt-4 text-slate-600">${w.text}</p>
        <div class="mt-6 space-y-4">${w.points.map(([i, t]) => `<div class="flex items-center gap-4"><div class="icon-badge navy"><i class="fa-solid ${i}"></i></div><p class="font-medium">${t}</p></div>`).join('')}</div>
        <a href="${w.href}" class="btn btn-primary mt-7">${w.cta} <i class="fa-solid fa-arrow-right"></i></a>
      </div>
      <div class="navy-section rounded-3xl p-10 min-h-[300px] grid place-items-center">
        <div class="relative z-10 text-center"><div class="w-24 h-24 mx-auto rounded-3xl bg-brand grid place-items-center text-4xl shadow-2xl"><i class="fa-solid ${w.icon}"></i></div>
        <p class="mt-6 text-white/80 max-w-xs">${w.points.map((p) => p[1]).join(' · ')}</p></div>
      </div>`;
  }
  $('#work-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    $$('#work-tabs .chip').forEach((c) => c.classList.toggle('active', c === b));
    renderWork(b.dataset.tab);
  });
  renderWork('builder');

  /* ---------------- Experts preview ---------------- */
  async function loadExperts() {
    let experts = DATA.experts;
    try { const d = await api('/experts', { auth: false, timeout: 5000 }); if (d?.experts?.length) experts = d.experts; } catch { /* use fallback */ }
    $('#experts-preview').innerHTML = experts.slice(0, 4).map((x) => `
      <div class="card card-hover p-6 text-center">
        <div class="w-20 h-20 mx-auto rounded-full grid place-items-center text-2xl font-bold text-white" style="background:${escapeHtml(x.color)}">${escapeHtml(x.initials)}</div>
        <h3 class="font-bold mt-4">${escapeHtml(x.name)}</h3>
        <p class="text-sm text-slate-500">${escapeHtml(x.title)}</p>
        <p class="text-sm mt-2"><i class="fa-solid fa-star text-brand"></i> <strong>${x.rating}</strong> <span class="text-slate-500">(${x.reviews} reviews)</span></p>
        <div class="flex flex-wrap justify-center gap-1 mt-3">${x.specialties.map((s) => `<span class="pill pill-navy">${escapeHtml(s)}</span>`).join('')}</div>
      </div>`).join('');
  }
  loadExperts();

  /* ---------------- FAQ ---------------- */
  $('#faq-list').innerHTML = DATA.faqs.map((f, i) => `
    <div class="faq-item ${i === 0 ? 'open' : ''}">
      <button class="faq-q" aria-expanded="${i === 0}"><span class="plus"><i class="fa-solid fa-plus text-xs"></i></span>${escapeHtml(f.q)}</button>
      <div class="faq-a"><p class="pb-5 pl-9">${escapeHtml(f.a)}</p></div>
    </div>`).join('');
  window.CVX.initFaq($('#faq-list'));

  // Arrived from a job ("Check my CV match"): prefill the job description
  const jdPending = sessionStorage.getItem('cvx_jd');
  if (jdPending) {
    sessionStorage.removeItem('cvx_jd');
    $('#jd-wrap').classList.remove('hidden');
    $('#job-description').value = jdPending;
    toast('Job description added. Upload your CV to see how well it matches.', 'info', 5000);
  }

  // Arrived from builder with "Check ATS score"
  const pending = sessionStorage.getItem('cvx_check_text');
  if (pending) { sessionStorage.removeItem('cvx_check_text'); analyzeText(pending, 'your builder CV'); }
})();
