/* =========================================================
   CV-Explore — CV renderer (used by templates.html and builder.html)
   CVRender.html(resume, template) -> HTML string of an A4 .cv-sheet
   ========================================================= */
(function () {
  'use strict';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function initials(name) { return (name || 'CV').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase(); }

  function photo(r) {
    return `<div class="cv-photo">${r.personal.photo ? `<img src="${esc(r.personal.photo)}" alt="">` : esc(initials(r.personal.fullName))}</div>`;
  }

  function contact(r, sep = false) {
    const p = r.personal;
    const items = [
      p.email && `<span><i class="fa-solid fa-envelope"></i> ${esc(p.email)}</span>`,
      p.phone && `<span><i class="fa-solid fa-phone"></i> ${esc(p.phone)}</span>`,
      p.location && `<span><i class="fa-solid fa-location-dot"></i> ${esc(p.location)}</span>`,
      p.linkedin && `<span><i class="fa-brands fa-linkedin"></i> ${esc(p.linkedin)}</span>`,
      p.website && `<span><i class="fa-solid fa-globe"></i> ${esc(p.website)}</span>`,
    ].filter(Boolean);
    return `<div class="cv-contact">${items.join(sep ? '<span>·</span>' : '')}</div>`;
  }

  const sec = {
    summary: (r) => (r.summary ? `<h2>Summary</h2><p>${esc(r.summary)}</p>` : ''),
    experience: (r) => (r.experience?.length ? `<h2>Experience</h2>${r.experience.map((e) => `
      <div class="cv-item">
        <div class="cv-item-head"><span>${esc(e.role)}</span><span class="cv-date">${esc(e.start)}${e.end ? ' – ' + esc(e.end) : ''}</span></div>
        <div class="cv-item-sub">${esc(e.company)}${e.location ? ' · ' + esc(e.location) : ''}</div>
        ${(e.bullets || []).filter(Boolean).length ? `<ul>${e.bullets.filter(Boolean).map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      </div>`).join('')}` : ''),
    education: (r) => (r.education?.length ? `<h2>Education</h2>${r.education.map((e) => `
      <div class="cv-item">
        <div class="cv-item-head"><span>${esc(e.degree)}</span><span class="cv-date">${esc(e.start)}${e.end ? ' – ' + esc(e.end) : ''}</span></div>
        <div class="cv-item-sub">${esc(e.school)}</div>
        ${e.details ? `<div>${esc(e.details)}</div>` : ''}
      </div>`).join('')}` : ''),
    skills: (r) => (r.skills?.length ? `<h2>Skills</h2><div class="cv-skills">${r.skills.map((s) => `<span class="cv-skill">${esc(s)}</span>`).join('')}</div>` : ''),
    projects: (r) => (r.projects?.length ? `<h2>Projects</h2>${r.projects.map((p) => `<div class="cv-item"><div class="cv-item-head"><span>${esc(p.name)}</span></div><div>${esc(p.description)}</div></div>`).join('')}` : ''),
    certifications: (r) => (r.certifications?.length ? `<h2>Certifications</h2><ul>${r.certifications.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''),
    languages: (r) => (r.languages?.length ? `<h2>Languages</h2><ul>${r.languages.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''),
  };

  function header(r, t, withPhoto) {
    return `<div class="cv-header">${withPhoto ? photo(r) : ''}<div><h1>${esc(r.personal.fullName || 'Your Name')}</h1><div class="cv-title">${esc(r.personal.title || '')}</div>${contact(r, t.layout === 'centered')}</div></div>`;
  }

  function html(resume, template, opts = {}) {
    const r = resume;
    const t = template || { layout: 'classic', color: '#0b2e6b', photo: false };
    const color = opts.color || t.color || '#0b2e6b';
    const withPhoto = opts.photo !== undefined ? opts.photo : t.photo;
    const style = `style="--accent:${esc(color)}"`;
    const id = opts.id ? `id="${esc(opts.id)}"` : '';

    switch (t.layout) {
      case 'sidebar':
        return `<div ${id} class="cv-sheet cv-sidebar" ${style}>
          <div class="cv-main"><h1>${esc(r.personal.fullName || 'Your Name')}</h1><div class="cv-title">${esc(r.personal.title || '')}</div>
            ${sec.summary(r)}${sec.experience(r)}${sec.education(r)}${sec.projects(r)}</div>
          <aside class="cv-side">${withPhoto ? photo(r) : ''}<h2>Contact</h2>${contact(r)}${sec.skills(r)}${sec.languages(r)}${sec.certifications(r)}</aside>
        </div>`;
      case 'modern':
        return `<div ${id} class="cv-sheet cv-modern" ${style}>
          <div class="cv-band">${withPhoto ? photo(r) : ''}<div><h1>${esc(r.personal.fullName || 'Your Name')}</h1><div class="cv-title">${esc(r.personal.title || '')}</div>${contact(r)}</div></div>
          <div class="cv-body"><div>${sec.summary(r)}${sec.experience(r)}${sec.projects(r)}</div><div>${sec.skills(r)}${sec.education(r)}${sec.languages(r)}${sec.certifications(r)}</div></div>
        </div>`;
      case 'minimal': {
        const row = (title, inner) => (inner ? `<div class="cv-row"><h2>${title}</h2><div style="margin-top:20px">${inner}</div></div>` : '');
        const strip = (s) => s.replace(/<h2>.*?<\/h2>/, '');
        return `<div ${id} class="cv-sheet cv-minimal" ${style}>
          <h1>${esc(r.personal.fullName || 'Your Name')}</h1><div class="cv-title">${esc(r.personal.title || '')}</div>${contact(r, true)}
          ${row('Profile', r.summary ? `<p>${esc(r.summary)}</p>` : '')}
          ${row('Experience', strip(sec.experience(r)))}${row('Education', strip(sec.education(r)))}
          ${row('Skills', strip(sec.skills(r)))}${row('Projects', strip(sec.projects(r)))}${row('Languages', strip(sec.languages(r)))}
        </div>`;
      }
      case 'centered':
        return `<div ${id} class="cv-sheet cv-centered" ${style}>${header(r, t, withPhoto)}${sec.summary(r)}${sec.experience(r)}${sec.education(r)}${sec.skills(r)}${sec.projects(r)}${sec.certifications(r)}${sec.languages(r)}</div>`;
      default:
        return `<div ${id} class="cv-sheet cv-classic" ${style}>${header(r, t, withPhoto)}${sec.summary(r)}${sec.experience(r)}${sec.education(r)}${sec.skills(r)}${sec.projects(r)}${sec.certifications(r)}${sec.languages(r)}</div>`;
    }
  }

  /** Scales every .cv-sheet inside containers matching selector to fit the container width. */
  function fit(container) {
    const sheet = container.querySelector('.cv-sheet');
    if (!sheet) return;
    const scale = container.clientWidth / 794;
    sheet.style.transform = `scale(${scale})`;
  }

  /** Plain text version of a resume (used to send builder CVs to the ATS checker). */
  function toText(r) {
    const p = r.personal || {};
    const out = [p.fullName, p.title, [p.email, p.phone, p.location, p.linkedin, p.website].filter(Boolean).join(' | '), ''];
    if (r.summary) out.push('SUMMARY', r.summary, '');
    if (r.experience?.length) { out.push('EXPERIENCE'); r.experience.forEach((e) => { out.push(`${e.role} — ${e.company}, ${e.location || ''} (${e.start} – ${e.end})`); (e.bullets || []).filter(Boolean).forEach((b) => out.push('• ' + b)); }); out.push(''); }
    if (r.education?.length) { out.push('EDUCATION'); r.education.forEach((e) => out.push(`${e.degree}, ${e.school} (${e.start} – ${e.end}) ${e.details || ''}`)); out.push(''); }
    if (r.skills?.length) out.push('SKILLS', r.skills.join(', '), '');
    if (r.projects?.length) { out.push('PROJECTS'); r.projects.forEach((x) => out.push(`${x.name}: ${x.description}`)); out.push(''); }
    if (r.certifications?.length) out.push('CERTIFICATIONS', ...r.certifications, '');
    if (r.languages?.length) out.push('LANGUAGES', r.languages.join(', '));
    return out.join('\n');
  }

  window.CVRender = { html, fit, toText };
})();
