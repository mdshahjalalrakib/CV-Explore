/* =========================================================
   CV-Explore — shared script (navbar, footer, auth, API, UI helpers)
   Load order in <head>: config.js → data.js → main.js → page script (all with defer)
   ========================================================= */
(function () {
  'use strict';

  const NAV = [
    { href: 'index.html', label: 'Home', key: 'home' },
    { href: 'templates.html', label: 'CV Template', key: 'templates' },
    { href: 'jobs.html', label: 'Find Job', key: 'jobs' },
    { href: 'pricing.html', label: 'Pricing', key: 'pricing' },
    { href: 'contact.html', label: 'Contact', key: 'contact' },
  ];

  /* ---------------- Utilities ---------------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const qsParam = (k) => new URLSearchParams(location.search).get(k);
  const formatMoney = (n) => (window.CVX_CONFIG?.CURRENCY || '৳') + Number(n).toLocaleString('en-IN');
  const timeAgo = (date) => {
    const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
    if (s < 60) return 'just now';
    const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
    for (const [u, sec] of units) { const v = Math.floor(s / sec); if (v >= 1) return `${v} ${u}${v > 1 ? 's' : ''} ago`; }
    return 'just now';
  };

  /* ---------------- Toast ---------------- */
  function toast(message, type = 'info', ms = 3500) {
    let root = $('#toast-root');
    if (!root) { root = document.createElement('div'); root.id = 'toast-root'; document.body.appendChild(root); }
    const icon = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' }[type] || 'fa-circle-info';
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<i class="fa-solid ${icon} mt-0.5"></i><div>${escapeHtml(message)}</div>`;
    root.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(() => el.remove(), 300); }, ms);
  }

  /* ---------------- Auth (JWT in localStorage) ---------------- */
  const Auth = {
    get token() { return localStorage.getItem('cvx_token'); },
    get user() { try { return JSON.parse(localStorage.getItem('cvx_user')); } catch { return null; } },
    isLoggedIn() { return !!this.token && !!this.user; },
    save(token, user) { localStorage.setItem('cvx_token', token); localStorage.setItem('cvx_user', JSON.stringify(user)); },
    logout(redirect = true) {
      localStorage.removeItem('cvx_token'); localStorage.removeItem('cvx_user');
      if (redirect) location.href = 'index.html';
    },
    /** Redirects to sign-in if not logged in; returns true when logged in. */
    require(message = 'Please sign in to continue.') {
      if (this.isLoggedIn()) return true;
      sessionStorage.setItem('cvx_flash', message);
      location.href = 'signin.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
      return false;
    },
  };

  /* ---------------- API helper ---------------- */
  class ApiError extends Error {
    constructor(message, status, offline = false, data = null) { super(message); this.status = status; this.offline = offline; this.data = data; }
  }
  async function api(path, { method = 'GET', body, form, auth = true, timeout = 20000 } = {}) {
    const base = window.CVX_CONFIG?.API_BASE || '/api';
    const headers = {};
    if (auth && Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
    let payload;
    if (form) payload = form; else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    let res;
    try {
      res = await fetch(base + path, { method, headers, body: payload, signal: ctrl.signal });
    } catch (e) {
      throw new ApiError('Server is not reachable. Please make sure the backend is running.', 0, true);
    } finally { clearTimeout(timer); }
    let data = null;
    try { data = await res.json(); } catch { /* empty body */ }
    if (res.status === 401 && auth && Auth.token) { Auth.logout(false); renderHeader(); }
    if (!res.ok) throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, false, data);
    return data;
  }

  /* ---------------- Header & Footer ---------------- */
  function currentKey() {
    const page = document.body.dataset.page;
    if (page) return page;
    const file = location.pathname.split('/').pop() || 'index.html';
    const hit = NAV.find((n) => n.href === file);
    return hit ? hit.key : '';
  }

  function renderHeader() {
    const mount = $('#site-header');
    if (!mount) return;
    const active = currentKey();
    const user = Auth.user;
    const initials = user?.name ? user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() : '';
    const links = NAV.map((n) => `<a href="${n.href}" class="nav-link ${active === n.key ? 'active' : ''}">${n.label}</a>`).join('');
    const mobileLinks = NAV.map((n) => `<a href="${n.href}" class="block px-2 py-3 font-medium text-slate-700 border-b border-slate-100 ${active === n.key ? 'active' : ''}">${n.label}</a>`).join('');

    const authDesktop = user
      ? `<div class="user-menu">
           <button id="user-menu-btn" class="flex items-center gap-2" aria-haspopup="true" aria-expanded="false">
             <span class="avatar">${escapeHtml(initials)}</span>
             <span class="hidden xl:block text-sm font-semibold text-navy max-w-[120px] truncate">${escapeHtml(user.name)}</span>
             <i class="fa-solid fa-chevron-down text-xs text-slate-500"></i>
           </button>
           <div class="user-dropdown" id="user-dropdown">
             <div class="px-3 py-2 border-b border-slate-100 mb-1"><p class="font-semibold text-sm">${escapeHtml(user.name)}</p><p class="text-xs text-slate-500 truncate">${escapeHtml(user.email)}</p><span class="pill pill-orange mt-1 capitalize">${escapeHtml(user.plan || 'free')} plan</span></div>
             <a href="dashboard.html"><i class="fa-solid fa-gauge w-4"></i> Dashboard</a>
             <a href="builder.html"><i class="fa-solid fa-pen-to-square w-4"></i> CV Builder</a>
             <a href="index.html#ats-checker"><i class="fa-solid fa-magnifying-glass-chart w-4"></i> ATS Checker</a>
             <a href="expert.html"><i class="fa-solid fa-user-tie w-4"></i> Expert Review</a>
             <button id="logout-btn" class="text-red-600"><i class="fa-solid fa-right-from-bracket w-4"></i> Sign out</button>
           </div>
         </div>`
      : `<a href="signin.html" class="btn btn-ghost btn-sm">Sign In</a><a href="signup.html" class="btn btn-primary btn-sm">Sign Up</a>`;

    const authMobile = user
      ? `<a href="dashboard.html" class="btn btn-navy btn-block">Dashboard</a><button id="logout-btn-m" class="btn btn-ghost btn-block">Sign out</button>`
      : `<a href="signin.html" class="btn btn-ghost btn-block">Sign In</a><a href="signup.html" class="btn btn-primary btn-block">Sign Up</a>`;

    mount.innerHTML = `
      <header class="site-header" id="header-bar">
        <nav class="max-w-site mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4" aria-label="Main">
          <a href="index.html" class="nav-logo flex items-center" aria-label="CV-Explore home"><img src="assets/img/logo.png" alt="CV-Explore"></a>
          <div class="hidden lg:flex items-center gap-8">${links}</div>
          <div class="hidden lg:flex items-center gap-3">${authDesktop}</div>
          <button id="menu-toggle" class="lg:hidden w-11 h-11 grid place-items-center rounded-lg border border-slate-200 text-navy" aria-label="Open menu" aria-expanded="false">
            <i class="fa-solid fa-bars text-lg"></i>
          </button>
        </nav>
        <div id="mobile-menu" class="mobile-menu lg:hidden bg-white border-t border-slate-100">
          <div class="px-4 pb-5">${mobileLinks}<div class="grid grid-cols-2 gap-3 mt-4">${authMobile}</div></div>
        </div>
      </header>`;

    const toggle = $('#menu-toggle');
    const menu = $('#mobile-menu');
    toggle?.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
      toggle.innerHTML = `<i class="fa-solid ${open ? 'fa-xmark' : 'fa-bars'} text-lg"></i>`;
    });
    const umBtn = $('#user-menu-btn');
    const dd = $('#user-dropdown');
    umBtn?.addEventListener('click', (e) => { e.stopPropagation(); const o = dd.classList.toggle('open'); umBtn.setAttribute('aria-expanded', o); });
    document.addEventListener('click', () => dd?.classList.remove('open'));
    [$('#logout-btn'), $('#logout-btn-m')].forEach((b) => b?.addEventListener('click', () => { Auth.logout(); }));
  }

  function renderFooter() {
    const mount = $('#site-footer');
    if (!mount) return;
    const year = new Date().getFullYear();
    mount.innerHTML = `
      <footer class="site-footer mt-0">
        <div class="max-w-site mx-auto px-4 sm:px-6 py-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          <div class="lg:col-span-2">
            <a href="index.html" class="footer-logo"><img src="assets/img/logo.png" alt="CV-Explore"></a>
            <p class="mt-4 text-sm leading-relaxed max-w-sm">CV-Explore helps job seekers build ATS-friendly CVs, fix mistakes, get expert reviews and find real jobs — all in one place.</p>
            <div class="flex gap-3 mt-5">
              ${['facebook-f', 'linkedin-in', 'youtube', 'x-twitter'].map((i) => `<a href="#" aria-label="${i}" class="w-10 h-10 rounded-full bg-white/10 grid place-items-center hover:bg-brand hover:text-white transition"><i class="fa-brands fa-${i}"></i></a>`).join('')}
            </div>
          </div>
          <div>
            <h4 class="text-white font-semibold mb-4">Product</h4>
            <ul class="space-y-2 text-sm">
              <li><a href="index.html#ats-checker">ATS CV Checker</a></li>
              <li><a href="templates.html">CV Templates</a></li>
              <li><a href="builder.html">CV Builder</a></li>
              <li><a href="expert.html">Expert CV Review</a></li>
            </ul>
          </div>
          <div>
            <h4 class="text-white font-semibold mb-4">Company</h4>
            <ul class="space-y-2 text-sm">
              <li><a href="jobs.html">Find Job</a></li>
              <li><a href="pricing.html">Pricing</a></li>
              <li><a href="contact.html">Contact</a></li>
              <li><a href="index.html#faq">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4 class="text-white font-semibold mb-4">Get in touch</h4>
            <ul class="space-y-3 text-sm">
              <li class="flex gap-2"><i class="fa-solid fa-location-dot mt-1 text-brand"></i> Dhaka, Bangladesh</li>
              <li class="flex gap-2"><i class="fa-solid fa-envelope mt-1 text-brand"></i> support@cv-explore.com</li>
              <li class="flex gap-2"><i class="fa-solid fa-phone mt-1 text-brand"></i> +880 1700-000000</li>
            </ul>
          </div>
        </div>
        <div class="border-t border-white/10">
          <div class="max-w-site mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row gap-2 justify-between text-xs text-slate-400">
            <p>© ${year} CV-Explore. All rights reserved.</p>
            <p><a href="#">Privacy Policy</a> · <a href="#">Terms of Service</a></p>
          </div>
        </div>
      </footer>`;
  }

  /* ---------------- Generic UI behaviours ---------------- */
  function initReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('visible')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } }), { threshold: 0.12 });
    els.forEach((e) => io.observe(e));
  }

  function initFaq(root = document) {
    $$('.faq-q', root).forEach((q) => q.addEventListener('click', () => {
      const item = q.closest('.faq-item');
      const open = item.classList.toggle('open');
      q.setAttribute('aria-expanded', open);
    }));
  }

  function initModals() {
    document.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-modal-open]');
      if (openBtn) { $('#' + openBtn.dataset.modalOpen)?.classList.add('open'); return; }
      if (e.target.closest('[data-modal-close]') || e.target.classList.contains('modal')) e.target.closest('.modal')?.classList.remove('open');
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $$('.modal.open').forEach((m) => m.classList.remove('open')); });
  }

  function animateCounters() {
    $$('[data-count]').forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const dur = 1400; const start = performance.now();
      const step = (t) => {
        const p = Math.min((t - start) / dur, 1);
        const v = target * (1 - Math.pow(1 - p, 3));
        el.textContent = (target % 1 ? v.toFixed(1) : Math.round(v).toLocaleString()) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { requestAnimationFrame(step); io.disconnect(); } });
      io.observe(el);
    });
  }

  function setLoading(btn, loading, text) {
    if (!btn) return;
    if (loading) { btn.dataset.label = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spinner"></span> ${text || 'Please wait…'}`; }
    else { btn.disabled = false; if (btn.dataset.label) btn.innerHTML = btn.dataset.label; }
  }

  /* ---------------- Form validation helper ---------------- */
  const validators = {
    required: (v) => (v.trim() ? '' : 'This field is required.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email address.'),
    password: (v) => (v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) ? '' : 'At least 8 characters with letters and numbers.'),
    phone: (v) => (!v.trim() || /^\+?[\d\s\-()]{8,}$/.test(v.trim()) ? '' : 'Please enter a valid phone number.'),
  };
  /** Validates inputs that have data-validate="required email" etc. Returns true if valid. */
  function validateForm(form) {
    let ok = true;
    $$('[data-validate]', form).forEach((input) => {
      const rules = input.dataset.validate.split(/\s+/);
      let msg = '';
      for (const r of rules) {
        if (r === 'match') { const other = $('#' + input.dataset.match, form); if (other && other.value !== input.value) msg = 'Passwords do not match.'; }
        else if (validators[r]) msg = validators[r](input.type === 'checkbox' ? (input.checked ? 'y' : '') : input.value);
        if (msg) break;
      }
      if (input.type === 'checkbox' && rules.includes('required') && !input.checked) msg = input.dataset.msg || 'Please confirm this.';
      const err = form.querySelector(`[data-error-for="${input.id}"]`);
      if (err) err.textContent = msg;
      input.classList.toggle('invalid', !!msg);
      if (msg) ok = false;
    });
    return ok;
  }

  /* ---------------- Boot ---------------- */
  function boot() {
    renderHeader();
    renderFooter();
    initReveal();
    initFaq();
    initModals();
    animateCounters();
    const header = $('#header-bar');
    const onScroll = () => header?.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const flash = sessionStorage.getItem('cvx_flash');
    if (flash) { sessionStorage.removeItem('cvx_flash'); setTimeout(() => toast(flash, 'info'), 300); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.CVX = { $, $$, api, ApiError, Auth, toast, escapeHtml, debounce, qsParam, formatMoney, timeAgo, setLoading, validateForm, initFaq, initReveal, renderHeader };
})();
