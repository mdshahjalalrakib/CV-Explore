/* =========================================================
   CV-Explore — Pricing (billing cycle toggle, plans, subscribe)
   ========================================================= */
(function () {
  'use strict';
  const { $, $$, api, toast, escapeHtml, formatMoney, Auth, setLoading } = window.CVX;
  let plans = window.CVX_DATA.plans;
  const state = { cycle: 'monthly', selected: null };
  const CYCLE = { monthly: { per: '/mo', months: 1, label: 'billed monthly' }, quarterly: { per: '/3 mo', months: 3, label: 'billed every 3 months' }, yearly: { per: '/yr', months: 12, label: 'billed yearly' } };

  function renderPlans() {
    const current = Auth.user?.plan || 'free';
    $('#plans').innerHTML = plans.map((p) => {
      const price = p.prices[state.cycle];
      const monthly = price && Math.round(price / CYCLE[state.cycle].months);
      const isCurrent = Auth.isLoggedIn() && current === p.id;
      return `
      <div class="price-card card p-7 ${p.featured ? 'featured relative' : ''}">
        ${p.featured ? '<span class="absolute -top-3 left-1/2 -translate-x-1/2 pill bg-brand text-white shadow">Most popular</span>' : ''}
        <span class="pill ${p.featured ? 'pill-orange' : 'pill-navy'}">${escapeHtml(p.badge)}</span>
        <h3 class="text-xl font-bold mt-4">${escapeHtml(p.name)}</h3>
        <p class="mt-2"><span class="text-4xl font-bold text-slate-900">${formatMoney(price)}</span><span class="text-slate-500"> ${price ? CYCLE[state.cycle].per : ''}</span></p>
        <p class="text-sm text-slate-500 mt-1">${price ? (state.cycle === 'monthly' ? CYCLE.monthly.label : `≈ ${formatMoney(monthly)}/mo · ${CYCLE[state.cycle].label}`) : escapeHtml(p.note)}</p>
        <button class="btn ${p.featured ? 'btn-primary' : 'btn-outline'} btn-block mt-6" data-plan="${p.id}" ${isCurrent ? 'disabled' : ''}>${isCurrent ? 'Current plan' : escapeHtml(p.cta)}</button>
        <ul class="mt-6 space-y-3 text-sm">${p.features.map((f) => `<li class="flex gap-2"><i class="fa-solid fa-circle-check text-green-600 mt-0.5"></i>${escapeHtml(f)}</li>`).join('')}</ul>
      </div>`;
    }).join('');
  }

  const ROWS = [
    ['ATS CV checks', '1 / day', 'Unlimited', 'Unlimited'], ['CV templates', 'Basic', 'All', 'All'], ['Job description keyword match', false, true, true],
    ['Auto-fix suggestions', false, true, true], ['PDF without branding', false, true, true], ['Saved CVs', '3', 'Unlimited', 'Unlimited'],
    ['Expert review & rewrite', false, false, true], ['LinkedIn optimization', false, false, true], ['Priority support', false, false, true],
  ];
  $('#compare-body').innerHTML = ROWS.map(([f, ...v]) => `<tr><td class="p-4 font-medium">${f}</td>${v.map((x) => `<td class="p-4 text-center">${x === true ? '<i class="fa-solid fa-check text-green-600"></i>' : x === false ? '<i class="fa-solid fa-minus text-slate-300"></i>' : x}</td>`).join('')}</tr>`).join('');

  $('#billing').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cycle]'); if (!b) return;
    $$('#billing button').forEach((x) => x.classList.toggle('active', x === b));
    state.cycle = b.dataset.cycle; renderPlans();
  });

  $('#plans').addEventListener('click', (e) => {
    const b = e.target.closest('[data-plan]'); if (!b) return;
    const p = plans.find((x) => x.id === b.dataset.plan);
    if (p.id === 'free') { location.href = Auth.isLoggedIn() ? 'builder.html' : 'signup.html'; return; }
    if (!Auth.require('Please sign in to choose a plan.')) return;
    state.selected = p;
    $('#checkout-summary').innerHTML = `<div class="flex justify-between"><span class="font-semibold">${escapeHtml(p.name)} plan</span><span class="capitalize text-slate-500">${state.cycle}</span></div>
      <div class="flex justify-between mt-2 text-lg"><span>Total</span><span class="font-bold text-navy">${formatMoney(p.prices[state.cycle])}</span></div>`;
    $('#checkout-modal').classList.add('open');
  });

  $('#pay-methods').addEventListener('change', (e) => { $$('#pay-methods label').forEach((l) => l.classList.toggle('active', l.contains(e.target))); });

  $('#confirm-plan').addEventListener('click', async () => {
    const btn = $('#confirm-plan'); setLoading(btn, true, 'Processing…');
    try {
      const d = await api('/subscriptions', { method: 'POST', body: { plan: state.selected.id, cycle: state.cycle, paymentMethod: $('input[name=pay]:checked').value } });
      Auth.save(Auth.token, d.user);
      window.CVX.renderHeader();
      $('#checkout-modal').classList.remove('open');
      toast(`You're now on the ${state.selected.name} plan!`, 'success');
      renderPlans();
    } catch (err) { toast(err.message, 'error'); } finally { setLoading(btn, false); }
  });

  api('/plans', { auth: false, timeout: 5000 }).then((d) => { if (d?.plans?.length) { plans = d.plans; renderPlans(); } }).catch(() => {});
  renderPlans();
})();
