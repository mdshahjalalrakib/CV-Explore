/* =========================================================
   CV-Explore — Sign In / Sign Up (POST /api/auth/login, /api/auth/register)
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, validateForm, setLoading, Auth, qsParam } = window.CVX;

  const next = () => {
    const n = qsParam('next') || 'dashboard.html';
    return /^[\w\-.]+\.html(\?.*)?(#.*)?$/.test(n) ? n : 'dashboard.html'; // only allow local pages
  };

  if (Auth.isLoggedIn()) { location.replace(next()); return; }

  // Show / hide password
  $$('[data-toggle-pass]').forEach((b) => b.addEventListener('click', () => {
    const inp = $('#' + b.dataset.togglePass);
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.innerHTML = `<i class="fa-regular ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
  }));

  // Social login placeholders (configure OAuth in the backend to enable)
  $$('[data-social]').forEach((b) => b.addEventListener('click', () => toast(`${b.dataset.social} sign-in will be available soon. Please use email for now.`, 'info')));

  /* ---------------- Sign in ---------------- */
  const signin = $('#signin-form');
  if (signin) {
    signin.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(signin)) return;
      const btn = signin.querySelector('[type=submit]'); setLoading(btn, true, 'Signing in…');
      try {
        const d = await api('/auth/login', { method: 'POST', auth: false, body: { email: $('#si-email').value.trim(), password: $('#si-password').value } });
        Auth.save(d.token, d.user);
        toast(`Welcome back, ${d.user.name.split(' ')[0]}!`, 'success');
        setTimeout(() => location.replace(next()), 600);
      } catch (err) { toast(err.message, 'error'); setLoading(btn, false); }
    });

    const forgot = $('#forgot-form');
    forgot.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(forgot)) return;
      const btn = forgot.querySelector('[type=submit]'); setLoading(btn, true, 'Sending…');
      try {
        const d = await api('/auth/forgot-password', { method: 'POST', auth: false, body: { email: $('#fp-email').value.trim() } });
        toast(d.message, 'success', 5000);
        $('#forgot-modal').classList.remove('open');
      } catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
    });
  }

  /* ---------------- Sign up ---------------- */
  const signup = $('#signup-form');
  if (signup) {
    const bars = $$('#strength span');
    $('#su-password').addEventListener('input', (e) => {
      const v = e.target.value;
      const score = [v.length >= 8, /[A-Z]/.test(v) && /[a-z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
      const colors = ['#dc2626', '#f59e0b', '#1f63c6', '#16a34a'];
      bars.forEach((b, i) => { b.style.background = i < score ? colors[score - 1] : '#e2e8f0'; });
    });
    signup.addEventListener('input', (e) => { if (e.target.classList.contains('invalid')) validateForm(signup); });

    signup.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(signup)) return;
      const btn = signup.querySelector('[type=submit]'); setLoading(btn, true, 'Creating account…');
      try {
        const d = await api('/auth/register', { method: 'POST', auth: false, body: { name: $('#su-name').value.trim(), email: $('#su-email').value.trim(), password: $('#su-password').value } });
        Auth.save(d.token, d.user);
        toast('Account created! Welcome to CV-Explore.', 'success');
        setTimeout(() => location.replace(next()), 700);
      } catch (err) { toast(err.message, 'error'); setLoading(btn, false); }
    });
  }
})();
