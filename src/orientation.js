/* Orientation Guide & FAQs – feature/orientation-faqs
   Loads items from GET /api/orientation. If the backend is not running,
   it falls back to the sample data below so the page still works locally.

   NOTE: office locations, hours and policy wording below are PLACEHOLDERS.
   Verify each one with the EAC-Cavite offices before the demo. */
(() => {
  'use strict';

  const API_URL = '/api/orientation';

  const FALLBACK_ITEMS = [
    // ---- Offices ----
    { id: 1, category: 'office', title: "Registrar's Office",
      location: 'Main Building, Ground Floor (verify room)', hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
      body: 'Official enrollment, records, TOR, certificates and subject credits.',
      audience: ['new', 'transferee', 'returning'], keywords: 'registrar records enrollment tor certificate credit' },
    { id: 2, category: 'office', title: 'Cashier & Finance',
      location: 'Main Building, Ground Floor (verify room)', hours: 'Mon–Fri, 8:00 AM – 4:30 PM',
      body: 'Tuition and fee payments, official receipts and balance inquiries.',
      audience: ['new', 'transferee', 'returning', 'parents'], keywords: 'cashier finance payment tuition fee balance receipt' },
    { id: 3, category: 'office', title: 'Department / Advising',
      location: 'Engineering & Technology Building (verify room)', hours: 'Mon–Fri, 9:00 AM – 4:00 PM',
      body: 'Subject advising, assessment and schedule concerns for your program.',
      audience: ['new', 'transferee', 'returning'], keywords: 'department advising adviser dean subjects schedule assessment' },
    { id: 4, category: 'office', title: 'Admissions Office',
      location: 'Main Building, Lobby Area (verify room)', hours: 'Mon–Sat, 8:00 AM – 4:00 PM',
      body: 'Admission requirements, applications and new-student onboarding.',
      audience: ['new', 'transferee', 'parents'], keywords: 'admissions apply application requirements new student' },
    { id: 5, category: 'office', title: 'School Clinic',
      location: 'Campus Clinic (verify room)', hours: 'Mon–Fri, 8:00 AM – 5:00 PM',
      body: 'Basic first aid and health forms required during enrollment.',
      audience: ['new', 'transferee', 'returning'], keywords: 'clinic nurse medical health first aid' },

    // ---- Policies ----
    { id: 6, category: 'policy', title: 'Payment options and deadlines',
      location: '', hours: '',
      body: 'Full payment and installment plans are offered. Pay by the posted deadline to keep your slot. Always keep your official receipt.',
      audience: ['new', 'transferee', 'returning', 'parents'], keywords: 'payment installment deadline tuition' },
    { id: 7, category: 'policy', title: 'Late enrollment',
      location: '', hours: '',
      body: 'Enrolling after the posted period may need approval and may include a late fee. Ask the Registrar for the current schedule.',
      audience: ['returning', 'transferee'], keywords: 'late enrollment fee deadline' },
    { id: 8, category: 'policy', title: 'Adding, dropping and changing subjects',
      location: '', hours: '',
      body: 'Changes must be approved by your adviser and filed with the Registrar within the posted period.',
      audience: ['new', 'transferee', 'returning'], keywords: 'add drop change subject shifting' },
    { id: 9, category: 'policy', title: 'School ID and uniform',
      location: '', hours: '',
      body: 'Wear your school ID inside campus. Follow the uniform and dress code for your program.',
      audience: ['new', 'returning', 'parents'], keywords: 'id uniform dress code' },

    // ---- FAQs ----
    { id: 10, category: 'faq', title: 'What documents do I need as a new student?',
      location: '', hours: '',
      body: 'Usually your admission slip, report card or Form 138, PSA birth certificate, good moral certificate and ID photos. Admissions will confirm the final list.',
      audience: ['new', 'parents'], keywords: 'documents requirements form 138 psa birth certificate' },
    { id: 11, category: 'faq', title: 'I am a transferee. How do my subjects get credited?',
      location: '', hours: '',
      body: 'Submit your Transcript of Records, then your department adviser reviews which subjects can be credited. The Registrar records the result.',
      audience: ['transferee'], keywords: 'transferee credit tor transfer subjects' },
    { id: 12, category: 'faq', title: 'Where do I go first on enrollment day?',
      location: '', hours: '',
      body: 'Start with your department adviser for assessment, then the Cashier to pay, then the Registrar to finish your enrollment.',
      audience: ['new', 'transferee', 'returning'], keywords: 'first steps enrollment day order process' },
    { id: 13, category: 'faq', title: 'Can my parent or guardian pay for me?',
      location: '', hours: '',
      body: 'Yes. The person paying should bring a valid ID and the student’s name and student number.',
      audience: ['parents'], keywords: 'parent guardian pay payment representative' },
    { id: 14, category: 'faq', title: 'I have an unpaid balance. Can I still enroll?',
      location: '', hours: '',
      body: 'Balances usually need to be cleared or settled with the Cashier first. Ask Cashier & Finance about your options.',
      audience: ['returning'], keywords: 'balance unpaid hold clearance' }
  ];

  const CATEGORY_LABELS = { office: 'Offices', policy: 'Policies', faq: 'FAQs' };
  const AUDIENCE_LABELS = { new: 'New students', transferee: 'Transferees', returning: 'Returning students', parents: 'Parents' };

  const state = { items: [], category: 'all', query: '' };

  const $ = (id) => document.getElementById(id);
  const el = {
    input: $('searchInput'), results: $('results'), status: $('status'),
    empty: $('empty'), reset: $('resetBtn'), note: $('dataNote'),
    filters: document.querySelectorAll('.chip'),
    quick: document.querySelectorAll('#quickLinks button')
  };

  /* ---------- data ---------- */
  async function loadItems() {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(API_URL, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error('Empty response');
      return data;
    } catch (err) {
      el.note.textContent = 'Showing sample data. The server is not connected yet.';
      el.note.hidden = false;
      return FALLBACK_ITEMS;
    }
  }

  /* ---------- search helpers ---------- */
  const terms = () => state.query.toLowerCase().split(/\s+/).filter(Boolean);

  function matches(item, queryTerms) {
    if (state.category !== 'all' && item.category !== state.category) return false;
    if (queryTerms.length === 0) return true;
    const audience = (item.audience || []).map((a) => AUDIENCE_LABELS[a] || a).join(' ');
    const haystack = [item.title, item.body, item.location, item.hours, item.keywords, audience]
      .join(' ').toLowerCase();
    return queryTerms.every((t) => haystack.includes(t));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Escapes text and wraps matched terms in <mark>. Splits the raw text first
  // so we never match inside an HTML entity.
  function highlight(text, queryTerms) {
    const raw = String(text || '');
    if (!queryTerms.length) return escapeHtml(raw);
    const pattern = queryTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    return raw.split(new RegExp('(' + pattern + ')', 'gi'))
      .map((part, i) => (i % 2 ? '<mark>' + escapeHtml(part) + '</mark>' : escapeHtml(part)))
      .join('');
  }

  /* ---------- rendering ---------- */
  function officeCard(item, q) {
    return `
      <article class="office">
        <h4>${highlight(item.title, q)}</h4>
        <dl>
          <dt>Where</dt><dd>${highlight(item.location, q)}</dd>
          <dt>Hours</dt><dd>${highlight(item.hours, q)}</dd>
        </dl>
        <p>${highlight(item.body, q)}</p>
      </article>`;
  }

  function entry(item, q, open) {
    const tags = (item.audience || []).map((a) => AUDIENCE_LABELS[a] || a).join(', ');
    return `
      <details class="entry"${open ? ' open' : ''}>
        <summary>${highlight(item.title, q)}</summary>
        <div class="body">
          <p>${highlight(item.body, q)}</p>
          ${tags ? `<p class="tags">For: ${escapeHtml(tags)}</p>` : ''}
        </div>
      </details>`;
  }

  function render() {
    const q = terms();
    const shown = state.items.filter((item) => matches(item, q));
    const order = ['office', 'policy', 'faq'];
    let html = '';

    order.forEach((cat) => {
      const group = shown.filter((i) => i.category === cat);
      if (!group.length) return;
      html += `<h3 class="group-title">${CATEGORY_LABELS[cat]}</h3>`;
      if (cat === 'office') {
        html += `<div class="office-grid">${group.map((i) => officeCard(i, q)).join('')}</div>`;
      } else {
        // Open matching entries automatically while the user is searching
        html += group.map((i) => entry(i, q, q.length > 0 && shown.length <= 5)).join('');
      }
    });

    el.results.innerHTML = html;
    el.empty.hidden = shown.length > 0;
    el.status.textContent = shown.length === 1 ? '1 result' : shown.length + ' results';
  }

  /* ---------- events ---------- */
  function setCategory(cat) {
    state.category = cat;
    el.filters.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.category === cat)));
    render();
  }

  function setQuery(text) {
    state.query = text.trim();
    el.input.value = text;
    render();
  }

  el.input.addEventListener('input', (e) => { state.query = e.target.value.trim(); render(); });
  el.filters.forEach((b) => b.addEventListener('click', () => setCategory(b.dataset.category)));
  el.quick.forEach((b) => b.addEventListener('click', () => {
    setCategory('all');
    setQuery(b.dataset.search);
    $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  el.reset.addEventListener('click', () => { setCategory('all'); setQuery(''); el.input.focus(); });

  /* ---------- reminder tabs (arrow-key support) ---------- */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  function selectTab(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') selectTab(tabs[(i + 1) % tabs.length]);
      if (e.key === 'ArrowLeft') selectTab(tabs[(i - 1 + tabs.length) % tabs.length]);
    });
  });

  /* ---------- start ---------- */
  loadItems().then((items) => { state.items = items; render(); });
})();
