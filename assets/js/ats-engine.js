/*!
 * CV-Explore ATS Engine
 * One analyzer used by both the browser (fallback / re-analyze after edits)
 * and the Node.js backend (backend/utils/atsEngine.js is a copy of this file).
 *
 * analyze(text, meta) -> { score, grade, categories, checks, keywords, stats }
 *   meta = { fileName, fileType: 'pdf'|'docx'|'txt', fileSize (bytes), jobDescription }
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ATSEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SECTION_PATTERNS = {
    contact:    /(contact|personal\s+information|personal\s+details)/i,
    summary:    /(summary|profile|objective|about\s+me|career\s+objective|professional\s+summary)/i,
    experience: /(experience|employment|work\s+history|professional\s+background|career\s+history)/i,
    education:  /(education|academic|qualification)/i,
    skills:     /(skills|competencies|technical\s+skills|expertise|technologies)/i,
    projects:   /(projects|portfolio)/i,
    certifications: /(certifications?|licenses?|courses|trainings?)/i,
    languages:  /(languages)/i,
  };

  const ACTION_VERBS = ['achieved','built','created','designed','developed','delivered','drove','engineered','established','executed','generated','grew','improved','increased','implemented','launched','led','managed','mentored','negotiated','optimized','organized','planned','produced','reduced','resolved','saved','streamlined','spearheaded','supervised','trained','transformed','analyzed','automated','coordinated','directed','expanded','facilitated','initiated','introduced','maintained','modernized','oversaw','pioneered','redesigned','restructured','secured','simplified','upgraded','won','accelerated','boosted','collaborated','conducted','cut','deployed','enhanced','headed','integrated','migrated','prepared','presented','researched','scaled','shipped','solved','tested','wrote'];

  // weak phrase -> stronger replacement used by auto-fix
  const WEAK_PHRASES = {
    'responsible for': 'Led',
    'duties included': 'Delivered',
    'duties include': 'Delivered',
    'worked on': 'Developed',
    'helped with': 'Supported',
    'helped to': 'Helped',
    'in charge of': 'Managed',
    'tasked with': 'Executed',
    'participated in': 'Contributed to',
    'was involved in': 'Contributed to',
    'involved in': 'Contributed to',
    'assisted with': 'Supported',
    'hard worker': 'results-driven professional',
    'team player': 'collaborative team member',
    'go-getter': 'proactive professional',
  };

  const COMMON_MISSPELLINGS = {
    'acheive': 'achieve', 'acheived': 'achieved', 'adress': 'address', 'begining': 'beginning',
    'beleive': 'believe', 'buisness': 'business', 'calender': 'calendar', 'comittee': 'committee',
    'concious': 'conscious', 'definately': 'definitely', 'enviroment': 'environment', 'excellant': 'excellent',
    'experiance': 'experience', 'familar': 'familiar', 'goverment': 'government', 'independant': 'independent',
    'knowlege': 'knowledge', 'liason': 'liaison', 'managment': 'management', 'occured': 'occurred',
    'paticipated': 'participated', 'perfomance': 'performance', 'proffesional': 'professional', 'recieve': 'receive',
    'recieved': 'received', 'reponsible': 'responsible', 'responsibilty': 'responsibility', 'seperate': 'separate',
    'succesful': 'successful', 'successfull': 'successful', 'sucessful': 'successful', 'tommorow': 'tomorrow',
    'untill': 'until', 'wich': 'which', 'writting': 'writing', 'developement': 'development', 'enginner': 'engineer',
    'comunication': 'communication', 'communcation': 'communication', 'analyse': 'analyze', 'leadreship': 'leadership',
    'organisation': 'organization', 'expirience': 'experience', 'acomplished': 'accomplished', 'oppurtunity': 'opportunity',
  };

  const STOPWORDS = new Set(('a an the and or but if then else for to of in on at by with from as is are was were be been being ' +
    'this that these those it its we you your our their they he she him her i me my mine us will would shall should can could ' +
    'may might must do does did have has had not no yes so such than too very just also more most other some any each all ' +
    'about above after again against between into through during before under over up down out off once here there when where ' +
    'why how what which who whom both few own same only nor per via etc job role work team company candidate candidates ' +
    'looking seeking required requirements responsibilities responsibility position apply year years experience strong ' +
    'ability able good excellent knowledge plus preferred including include includes using use well within across new ' +
    'must-have nice-to-have opportunity join us our we\'re you\'ll s e g ie eg know knowing familiar familiarity understanding ' +
    'hands-on ideal great proven solid deep minimum least related relevant field degree based help make ensure etc. want need ' +
    'skills skill environment day days time like things').split(/\s+/));

  const PRONOUNS = /\b(i|me|my|mine|myself)\b/gi;

  function words(text) {
    return (text.toLowerCase().match(/[a-z][a-z+#.\-]{1,}/g) || []).map(w => w.replace(/[.\-]+$/, ''));
  }

  function lines(text) {
    return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  }

  function isHeadingLine(line) {
    return line.length < 40 && /^[A-Za-z &/]+:?$/.test(line);
  }

  function detectSections(text) {
    const found = {};
    const ls = lines(text);
    for (const [key, re] of Object.entries(SECTION_PATTERNS)) {
      found[key] = ls.some(l => isHeadingLine(l) && re.test(l)) || (key !== 'contact' && ls.some(l => l.length < 50 && re.test(l) && l === l.toUpperCase()));
    }
    return found;
  }

  function extractKeywords(text, limit) {
    const freq = {};
    words(text).forEach(w => {
      if (w.length < 3 || STOPWORDS.has(w) || /^\d+$/.test(w)) return;
      freq[w] = (freq[w] || 0) + 1;
    });
    // two-word phrases (e.g. "project management")
    const ws = words(text);
    for (let i = 0; i < ws.length - 1; i++) {
      const a = ws[i], b = ws[i + 1];
      if (a.length < 3 || b.length < 3 || STOPWORDS.has(a) || STOPWORDS.has(b)) continue;
      const p = a + ' ' + b;
      freq[p] = (freq[p] || 0) + 1;
    }
    return Object.entries(freq)
      .filter(([k, v]) => (k.includes(' ') ? v >= 2 : true))
      .sort((x, y) => y[1] - x[1] || y[0].length - x[0].length)
      .slice(0, limit || 25)
      .map(([k]) => k);
  }

  function check(category, id, title, status, message, fix) {
    return { category, id, title, status, message, fix: fix || '' };
  }

  function analyze(rawText, meta) {
    meta = meta || {};
    const text = String(rawText || '').replace(/\u0000/g, '').replace(/[ \t]+/g, ' ');
    const allLines = lines(text);
    const wordList = words(text);
    const wordCount = (text.match(/\S+/g) || []).length;
    const lower = text.toLowerCase();
    const checks = [];

    /* ---------- ATS ESSENTIALS ---------- */
    const type = (meta.fileType || '').toLowerCase();
    if (type) {
      checks.push(['pdf', 'docx'].includes(type)
        ? check('essentials', 'format', 'File format', 'pass', `${type.toUpperCase()} is readable by most ATS.`)
        : check('essentials', 'format', 'File format', 'warn', `${type.toUpperCase()} files are not ideal.`, 'Submit your CV as a PDF or DOCX file.'));
    }
    if (meta.fileSize) {
      const mb = meta.fileSize / (1024 * 1024);
      checks.push(mb <= 2
        ? check('essentials', 'size', 'File size', 'pass', `${mb.toFixed(2)} MB, within the 2 MB limit.`)
        : check('essentials', 'size', 'File size', 'fail', `${mb.toFixed(2)} MB is too large.`, 'Compress images or remove graphics to get under 2 MB.'));
    }

    const garbage = (text.match(/[^\x09\x0A\x0D\x20-\x7E -ɏঀ-৿•–—’‘“”…]/g) || []).length;
    const parseRatio = text.length ? 1 - garbage / text.length : 0;
    if (wordCount < 80) {
      checks.push(check('essentials', 'parse', 'ATS parse rate', 'fail', 'Very little text could be read from this file.', 'Your CV may be an image or scanned file. Use a text-based PDF/DOCX exported from Word or our builder.'));
    } else if (parseRatio < 0.97) {
      checks.push(check('essentials', 'parse', 'ATS parse rate', 'warn', `About ${Math.round(parseRatio * 100)}% of characters parsed cleanly.`, 'Avoid unusual fonts, icons and symbols. Use standard fonts like Arial, Calibri or Roboto.'));
    } else {
      checks.push(check('essentials', 'parse', 'ATS parse rate', 'pass', `${Math.round(parseRatio * 100)}% of the content was parsed cleanly.`));
    }

    const emails = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [];
    if (!emails.length) checks.push(check('essentials', 'email', 'Email address', 'fail', 'No email address found.', 'Add a professional email address in the header.'));
    else {
      const local = emails[0].split('@')[0];
      const unprofessional = /(cool|cute|sexy|baby|king|queen|love|hot|boss|xx|69|420)/i.test(local) || /\d{4,}/.test(local);
      checks.push(unprofessional
        ? check('essentials', 'email', 'Professional email', 'warn', `"${emails[0]}" may look unprofessional.`, 'Use a simple format such as firstname.lastname@gmail.com.')
        : check('essentials', 'email', 'Professional email', 'pass', `Found ${emails[0]}.`));
    }

    const phone = /(\+?\d[\d\s\-().]{8,}\d)/.test(text);
    checks.push(phone
      ? check('essentials', 'phone', 'Phone number', 'pass', 'Phone number found.')
      : check('essentials', 'phone', 'Phone number', 'fail', 'No phone number found.', 'Add a phone number with country code, e.g. +880 17XX-XXXXXX.'));

    const linkedin = /linkedin\.com\/in\//i.test(text);
    checks.push(linkedin
      ? check('essentials', 'linkedin', 'LinkedIn profile', 'pass', 'LinkedIn URL included.')
      : check('essentials', 'linkedin', 'LinkedIn profile', 'warn', 'No LinkedIn profile URL found.', 'Add your LinkedIn URL (linkedin.com/in/your-name). Recruiters check it.'));

    const dateFormats = {
      'Mon YYYY': (text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}\b/gi) || []).length,
      'MM/YYYY': (text.match(/\b(0?[1-9]|1[0-2])\/\d{4}\b/g) || []).length,
      'YYYY-MM': (text.match(/\b\d{4}-(0[1-9]|1[0-2])\b/g) || []).length,
    };
    const usedFormats = Object.entries(dateFormats).filter(([, n]) => n > 0);
    if (usedFormats.length > 1) checks.push(check('essentials', 'dates', 'Date consistency', 'warn', `Mixed date formats found (${usedFormats.map(f => f[0]).join(', ')}).`, 'Use one date format everywhere, e.g. "Jan 2023 – Present".'));
    else if (usedFormats.length === 1 || /\b(19|20)\d{2}\b/.test(text)) checks.push(check('essentials', 'dates', 'Date consistency', 'pass', 'Dates use a consistent format.'));
    else checks.push(check('essentials', 'dates', 'Dates', 'warn', 'No dates detected for your experience or education.', 'Add start and end dates to every role and degree.'));

    const tableHints = (text.match(/\|/g) || []).length + (text.match(/\t/g) || []).length;
    checks.push(tableHints > 10
      ? check('essentials', 'layout', 'ATS-friendly layout', 'warn', 'Tables or multi-column layout detected.', 'ATS reads left-to-right. Prefer a single-column layout without tables.')
      : check('essentials', 'layout', 'ATS-friendly layout', 'pass', 'No complex tables detected.'));

    /* ---------- SECTIONS ---------- */
    const sections = detectSections(text);
    const required = [['summary', 'Summary / Profile'], ['experience', 'Work Experience'], ['education', 'Education'], ['skills', 'Skills']];
    required.forEach(([key, label]) => {
      checks.push(sections[key]
        ? check('sections', 'sec_' + key, label + ' section', 'pass', `"${label}" heading found.`)
        : check('sections', 'sec_' + key, label + ' section', key === 'summary' ? 'warn' : 'fail', `Couldn't find a "${label}" section.`, `Add a clear heading named "${label.split(' / ')[0]}" so the ATS can map your data.`));
    });
    const optional = ['projects', 'certifications', 'languages'].filter(k => sections[k]);
    checks.push(optional.length
      ? check('sections', 'sec_extra', 'Extra sections', 'pass', `Found: ${optional.join(', ')}.`)
      : check('sections', 'sec_extra', 'Extra sections', 'warn', 'No Projects, Certifications or Languages section.', 'Add a Projects or Certifications section to stand out.'));

    /* ---------- CONTENT ---------- */
    const DATE_RE = /\b((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(19|20)\d{2}\b|\b\d{1,2}\/\d{4}\b/gi;
    const marked = allLines.filter(l => /^[•\-*▪●◦➢✓]\s*\S/.test(l));
    const bullets = (marked.length >= 3 ? marked : allLines.filter(l => l.split(/\s+/).length >= 6 && !isHeadingLine(l)))
      .filter(l => !/@|linkedin\.com|https?:\/\//i.test(l));
    const quantified = bullets.filter(b => /(\d+(\.\d+)?\s?%|\d[\d,]*\+?|\$|৳|\bbdt\b|\btk\.?\s?\d|million|thousand|\b\d+k\b)/i.test(b.replace(DATE_RE, '')));
    const qRatio = bullets.length ? quantified.length / bullets.length : 0;
    checks.push(qRatio >= 0.3
      ? check('content', 'quantify', 'Quantified impact', 'pass', `${quantified.length} of ${bullets.length} bullet points include numbers.`)
      : check('content', 'quantify', 'Quantified impact', qRatio > 0.1 ? 'warn' : 'fail', `Only ${quantified.length} of ${bullets.length} bullet points show measurable results.`, 'Add numbers: "Increased sales by 25%", "Managed a team of 8", "Saved ৳2M per year".'));

    const verbsUsed = ACTION_VERBS.filter(v => new RegExp('\\b' + v + '\\b', 'i').test(text));
    checks.push(verbsUsed.length >= 6
      ? check('content', 'verbs', 'Action verbs', 'pass', `${verbsUsed.length} strong action verbs used.`)
      : check('content', 'verbs', 'Action verbs', verbsUsed.length >= 3 ? 'warn' : 'fail', `Only ${verbsUsed.length} strong action verbs found.`, 'Start bullets with verbs like Led, Built, Improved, Delivered, Optimized.'));

    const weakFound = Object.keys(WEAK_PHRASES).filter(p => lower.includes(p));
    checks.push(weakFound.length
      ? check('content', 'weak', 'Weak phrases', 'warn', `Found: "${weakFound.slice(0, 4).join('", "')}".`, 'Replace passive phrases with action verbs. Use Auto-fix to do this instantly.')
      : check('content', 'weak', 'Weak phrases', 'pass', 'No weak or cliché phrases found.'));

    const misspelled = [];
    wordList.forEach(w => { if (COMMON_MISSPELLINGS[w] && !misspelled.includes(w)) misspelled.push(w); });
    checks.push(misspelled.length
      ? check('content', 'spelling', 'Spelling', 'fail', `Possible typos: ${misspelled.slice(0, 5).map(w => `${w} → ${COMMON_MISSPELLINGS[w]}`).join(', ')}.`, 'Fix spelling mistakes. Recruiters reject CVs with typos.')
      : check('content', 'spelling', 'Spelling', 'pass', 'No common spelling mistakes found.'));

    const pronounCount = (text.match(PRONOUNS) || []).length;
    checks.push(pronounCount > 3
      ? check('content', 'pronouns', 'Personal pronouns', 'warn', `"I / me / my" used ${pronounCount} times.`, 'Write bullets without pronouns: "Led a team…" instead of "I led a team…".')
      : check('content', 'pronouns', 'Personal pronouns', 'pass', 'Writing style is concise and impersonal.'));

    const freq = {};
    wordList.forEach(w => { if (w.length > 4 && !STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1; });
    const repeated = Object.entries(freq).filter(([w, n]) => n >= 6 && !ACTION_VERBS.includes(w)).sort((a, b) => b[1] - a[1]).slice(0, 3);
    checks.push(repeated.length && wordCount < 1200
      ? check('content', 'repetition', 'Word repetition', 'warn', `Repeated often: ${repeated.map(([w, n]) => `${w} (${n}×)`).join(', ')}.`, 'Use synonyms to keep your CV engaging.')
      : check('content', 'repetition', 'Word repetition', 'pass', 'Good variety of words.'));

    if (wordCount < 250) checks.push(check('content', 'length', 'CV length', wordCount < 150 ? 'fail' : 'warn', `${wordCount} words — your CV looks too short.`, 'Aim for 400–800 words (1–2 pages).'));
    else if (wordCount > 1100) checks.push(check('content', 'length', 'CV length', 'warn', `${wordCount} words — your CV may be too long.`, 'Keep it to 1–2 pages; remove old or irrelevant roles.'));
    else checks.push(check('content', 'length', 'CV length', 'pass', `${wordCount} words — a good length.`));

    const longBullets = bullets.filter(b => b.split(/\s+/).length > 35).length;
    checks.push(longBullets > 2
      ? check('content', 'bullets', 'Bullet length', 'warn', `${longBullets} bullet points are longer than 35 words.`, 'Keep each bullet to 1–2 lines.')
      : check('content', 'bullets', 'Bullet length', 'pass', 'Bullet points are concise.'));

    /* ---------- JOB MATCH ---------- */
    let keywordReport = null;
    const jd = (meta.jobDescription || '').trim();
    if (jd.length > 40) {
      const jdKeywords = extractKeywords(jd, 25);
      const found = jdKeywords.filter(k => lower.includes(k));
      const missing = jdKeywords.filter(k => !lower.includes(k));
      const pct = jdKeywords.length ? Math.round((found.length / jdKeywords.length) * 100) : 0;
      keywordReport = { found, missing, matchPercent: pct };
      checks.push(pct >= 60
        ? check('match', 'jdmatch', 'Job keyword match', 'pass', `${pct}% of the job's keywords appear in your CV.`)
        : check('match', 'jdmatch', 'Job keyword match', pct >= 35 ? 'warn' : 'fail', `Only ${pct}% of the job's keywords appear in your CV.`, `Add relevant missing keywords: ${missing.slice(0, 8).join(', ')}.`));
    }

    /* ---------- SCORE ---------- */
    const weights = { essentials: 1, sections: 1, content: 1.3, match: 1.5 };
    let total = 0, got = 0;
    checks.forEach(c => {
      const w = weights[c.category] || 1;
      total += w;
      got += c.status === 'pass' ? w : c.status === 'warn' ? w * 0.5 : 0;
    });
    const score = total ? Math.round((got / total) * 100) : 0;
    const grade = score >= 85 ? 'Excellent' : score >= 70 ? 'Good' : score >= 50 ? 'Needs work' : 'Poor';

    const categories = {};
    ['essentials', 'sections', 'content', 'match'].forEach(cat => {
      const cs = checks.filter(c => c.category === cat);
      if (!cs.length) return;
      categories[cat] = {
        passed: cs.filter(c => c.status === 'pass').length,
        total: cs.length,
        issues: cs.filter(c => c.status !== 'pass').length,
      };
    });

    return {
      score, grade, checks, categories,
      keywords: keywordReport,
      topKeywords: extractKeywords(text, 12),
      stats: { wordCount, bullets: bullets.length, quantified: quantified.length, sections },
      analyzedAt: new Date().toISOString(),
    };
  }

  /** Applies safe, mechanical fixes (weak phrases, misspellings, pronouns at line start). */
  function autoFix(text) {
    let out = String(text || '');
    const changes = [];
    Object.entries(WEAK_PHRASES).forEach(([weak, strong]) => {
      const re = new RegExp('\\b' + weak.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\b', 'gi');
      if (re.test(out)) {
        out = out.replace(re, (m) => (m[0] === m[0].toUpperCase() ? strong : strong.toLowerCase()));
        changes.push(`"${weak}" → "${strong}"`);
      }
    });
    Object.entries(COMMON_MISSPELLINGS).forEach(([bad, good]) => {
      const re = new RegExp('\\b' + bad + '\\b', 'gi');
      if (re.test(out)) {
        out = out.replace(re, (m) => (m[0] === m[0].toUpperCase() ? good[0].toUpperCase() + good.slice(1) : good));
        changes.push(`${bad} → ${good}`);
      }
    });
    const before = out;
    out = out.replace(/^(\s*[•\-*▪●]\s*)I\s+(?!am\b|have\b|was\b)(\w)/gm, (m, pre, ch) => pre + ch.toUpperCase());
    if (out !== before) changes.push('Removed "I" at the start of bullet points');
    return { text: out, changes };
  }

  return { analyze, autoFix, extractKeywords, ACTION_VERBS };
});
