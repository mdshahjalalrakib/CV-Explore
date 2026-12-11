/* =========================================================
   CV-Explore — Contact form (POST /api/contact)
   ========================================================= */
(function () {
  'use strict';
  const { $, api, toast, validateForm, setLoading, Auth } = window.CVX;
  const form = $('#contact-form');

  // Prefill for signed-in users
  if (Auth.user) { $('#c-name').value = Auth.user.name || ''; $('#c-email').value = Auth.user.email || ''; }
  const topic = window.CVX.qsParam('topic'); if (topic) $('#c-subject').value = topic;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) return toast('Please fix the highlighted fields.', 'error');
    const btn = form.querySelector('[type=submit]'); setLoading(btn, true, 'Sending…');
    const body = Object.fromEntries(new FormData(form));
    try {
      await api('/contact', { method: 'POST', body });
      form.classList.add('hidden'); $('#contact-success').classList.remove('hidden');
      form.reset();
    } catch (err) {
      toast(err.offline ? 'Could not reach the server. Please email support@cv-explore.com.' : err.message, 'error');
    } finally { setLoading(btn, false); }
  });
  form.addEventListener('input', (e) => { if (e.target.classList.contains('invalid')) validateForm(form); });
  $('#contact-again').addEventListener('click', () => { form.classList.remove('hidden'); $('#contact-success').classList.add('hidden'); });
})();
