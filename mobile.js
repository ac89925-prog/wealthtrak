// name-privacy-v1
/* ══════════════════════════════════════════════════════════════
   iPhone interface for WealthTrak.
   Reads the same DB and uses the same calculation helpers as the
   desktop layout, so every figure matches. Screens that do not have
   a phone design yet open the desktop section inside the phone frame.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  // iPhone-only app: the phone layout is always on, whatever the window width.
  const MQ = { matches: true, addEventListener() {}, addListener() {} };
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const curYM = () => new Date().toISOString().slice(0, 7);
  const ymLabel = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
  const shortMonth = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'short' }); };
  const addMonths = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const dateLabel = d => d ? new Date(d.slice(0, 10) + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  // bignum-v1: short money. 3+ significant figures: £12.44m, £286.2m, £1.55bn, £25.08bn, £1.2tn
  const fmtFull = window.fmtFull || window.fmt, fmtEntryFull = window.fmtEntryFull || window.fmtEntry;
  window.fmtFull = fmtFull; window.fmtEntryFull = fmtEntryFull;
  const shortNum = a => { const u = a >= 1e12 ? [1e12, 'tn'] : a >= 1e9 ? [1e9, 'bn'] : [1e6, 'm']; const v = a / u[0];
    return (v >= 100 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, '') + u[1]; };
  const curSym = c => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).formatToParts(0).filter(p => p.type === 'currency').map(p => p.value).join(''); } catch (_) { return c + ' '; } };
  const moneyShort = (n, c) => (n < 0 ? '-' : '') + curSym(c || DB.reportingCurrency) + shortNum(Math.abs(n));
  window.moneyShort = moneyShort;
  window.fmt = function (n, c = DB.reportingCurrency) { return n != null && !isNaN(n) && Math.abs(n) >= 1e7 ? moneyShort(n, c) : fmtFull(n, c); };
  window.fmtEntry = function (n, c) { return n != null && !isNaN(n) && Math.abs(n) >= 1e7 ? moneyShort(n, c) : fmtEntryFull(n, c); };
  const compact = n => {
    if (n == null || isNaN(n)) return '—';
    const a = Math.abs(n), sym = curSym(DB.reportingCurrency);
    const s = a >= 1e6 ? shortNum(a) : a >= 1e4 ? Math.round(a / 1e3) + 'k' : Math.round(a).toLocaleString('en-GB');
    return (n < 0 ? '−' : '') + sym + s;
  };
  const curSymbol = () => { const s = curSym(DB.reportingCurrency).trim(); return s.length <= 2 ? s : DB.reportingCurrency; };   // trends-list-v1
  const signed = n => (n >= 0 ? '+' : '−') + fmt(Math.abs(n));
  const pct = (n, d = 1) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(d) + '%';

  const ICON = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    accounts: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    cashflow: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    plan: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    income: '<path d="M12 19V5M5 12l7-7 7 7"/>', expense: '<path d="M12 5v14M5 12l7 7 7-7"/>',
    tax: '<path d="M7 3h10v18l-5-3-5 3z"/>', news: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z"/>',
    file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 14l2 2 4-4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
    chart: '<path d="M3 17l6-6 4 4 8-8"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  };
  const svg = (k, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${ICON[k]}</svg>`;
  const chev = `<svg class="m-chev" viewBox="0 0 24 24" aria-hidden="true">${ICON.chev}</svg>`;

  const TABS = [['home', 'Home'], ['accounts', 'Accounts'], ['cashflow', 'In & Out'], ['plan', 'Insights'], ['more', 'More']];   // tabs-v2
  const TAB_OF = { home: 'home', accounts: 'accounts', detail: 'accounts', cashflow: 'cashflow', plan: 'plan', more: 'more', entries: 'cashflow', cfinsight: 'plan', expat: 'plan', inst: 'plan', projections: 'plan', trends: 'plan', tax: 'more', taxinsights: 'plan', profile: 'more', settings: 'more', security: 'more', backups: 'more' };
  const LEGACY_TAB = { liabilities: 'accounts', income: 'more', expenses: 'more', budget: 'plan', projections: 'plan', retirement: 'plan', planning: 'plan', tax: 'plan', news: 'more', profile: 'more', settings: 'more' };
  const LEGACY_TITLE = { income: 'Income', expenses: 'Expenses', budget: 'Budget and goals', projections: 'Projections', retirement: 'Retirement', planning: 'Planning', tax: 'Tax', news: 'News', profile: 'Password and data storage', settings: 'Settings' };

  // Sections not offered on the iPhone (descoped 7 Dec 2026). Links to them do nothing on the phone.
  const HIDDEN = new Set(['budget', 'retirement', 'news']);
  const state = { stack: [{ s: 'home' }], acctKind: 'assets', search: '', cfYM: null, nwPeriod: 12 };
  const charts = {};
  const killChart = k => { if (charts[k]) { charts[k].destroy(); delete charts[k]; } };

  // ── shell ──────────────────────────────────────────────
  function mount() {
    if ($('m-app')) return;
    const app = document.createElement('div');
    app.id = 'm-app';
    app.innerHTML = `<div id="m-bar"><button type="button" id="m-back">‹ Back</button><span class="t" id="m-title"></span><button type="button" id="m-bell" aria-label="Needs attention"></button><button type="button" id="m-priv"></button><button type="button" class="r" id="m-action"></button></div>
      <div id="m-screen"></div>
      <button type="button" class="m-fab" id="m-fab" aria-label="Add" style="display:none">${svg('plus')}</button>
      <nav id="m-tabs" aria-label="Main">${TABS.map(([k, l]) => `<button type="button" data-tab="${k}">${svg(k)}${l}</button>`).join('')}</nav>`;
    document.body.appendChild(app);
    $('m-tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) tab(b.dataset.tab); });
    $('m-back').addEventListener('click', back);
    $('m-priv').addEventListener('click', () => setPriv(!privOn()));
    $('m-bell').addEventListener('click', () => openBell());   // bell-v1
    { const am = document.getElementById('acct-modal'); if (am) new MutationObserver(() => { if (!am.classList.contains('open')) setTimeout(refresh, 0); }).observe(am, { attributes: true, attributeFilter: ['class'] }); }   // password changes show straight away in Settings
    setPriv(privOn());
    $('m-screen').addEventListener('click', onClick);
    let sw = null;
    $('m-screen').addEventListener('touchstart', e => { const r = e.target.closest('.m-swipe'); document.querySelectorAll('.m-swipe.open').forEach(o => { if (o !== r) o.classList.remove('open'); }); sw = r ? { r, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    $('m-screen').addEventListener('touchend', e => { if (!sw) return; const dx = e.changedTouches[0].clientX - sw.x, dy = e.changedTouches[0].clientY - sw.y; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) sw.r.classList.toggle('open', dx < 0); sw = null; }, { passive: true });
    $('m-screen').addEventListener('change', e => { if (e.target.id && e.target.id.startsWith('mp-') && (state.stack[state.stack.length - 1] || {}).s === 'profile') { saveProfile(); return; }   // header-fix-v1
      if (e.target.id === 'm-autolock') { localStorage.setItem('wt_m_autolock_' + getActiveProfileId(), e.target.value); refresh(); return; } if (e.target.id === 'm-rc') { const r = $('reporting-currency'); if (r) { r.value = e.target.value; changeReportingCurrency(); } refresh(); return; } const k = e.target.dataset && e.target.dataset.prof; if (!k) return; DB.profile = DB.profile || {}; DB.profile[k] = e.target.value || null; saveDB(); if (k === 'taxCountry' || k === 'homeCountry' || k === 'ukResidence' || k === 'domicile') refresh(); });   // tax-country-v1
    $('m-screen').addEventListener('input', e => { if (e.target.id === 'm-q') { state.search = e.target.value; renderList(); } else if (e.target.id === 'm-iq') filterIO(e.target.value); });
  }
  function tab(k) {
    const cur = state.stack[state.stack.length - 1];
    if (state.stack.length === 1 && cur.s === k) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    state.stack = [{ s: k }];
    show();
  }
  function go(s, p) { state.stack.push(Object.assign({ s }, p || {})); show(); }
  function back() {
    if (state.stack.length > 1) state.stack.pop();
    show();
  }
  function onClick(e) {
    const t = e.target.closest('[data-go],[data-act],[data-go-replace]');
    if (!t) return;
    if (t.dataset.go) { const p = t.dataset.p ? JSON.parse(t.dataset.p) : {}; go(t.dataset.go, p); return; }
    if (t.dataset.goReplace) { const p = t.dataset.p ? JSON.parse(t.dataset.p) : {}; state.stack[state.stack.length - 1] = Object.assign({ s: t.dataset.goReplace }, p); show(); return; }
    const a = t.dataset.act, arg = t.dataset.arg;
    if (a === 'kind') { state.acctKind = arg; state.search = ''; show(); }
    else if (a === 'period') { state.nwPeriod = +arg; show(); }
    else if (a === 'trendp') { state.trendP = +arg; refresh(); }   // trends-pin-v1: keep scroll position   // trends-v1
    else if (a === 'iotype') { state.ioType = arg; show(); }   // tabs-v2
    else if (a === 'copyprev') copyLastMonth(arg);
    else if (a === 'month') { state.cfYM = addMonths(state.cfYM || curYM(), +arg); show(); }
    else if (a === 'edit') { const [kind, id] = arg.split(':'); openEdit(kind, id); }
    else if (a === 'update') { const [kind, id] = arg.split(':'); openEdit(kind, id); }
    else if (a === 'add') openAdd(arg);
    else if (a === 'taxrec') { state.taxOpen = state.taxOpen === +arg ? null : +arg; refresh(); }
    else if (a === 'pswitch') { try { Accounts.requestSwitch(arg); } catch (err) { console.error(err); } }
    else if (a === 'pnew') { try { Accounts.showGate({ view: 'create' }); } catch (err) { console.error(err); } }
    else if (a === 'rc') { const s = $('reporting-currency'); if (s) { s.value = arg; changeReportingCurrency(); } refresh(); }
    else if (a === 'allrates') { state.allRates = !state.allRates; state.rateEdit = null; refresh(); }   // currency-v2
    else if (a === 'rateedit') { state.rateEdit = state.rateEdit === arg ? null : arg; refresh(); }
    else if (a === 'rateset') { const v = parseFloat(($('m-rate') || {}).value); if (v > 0) { renderRatesPanel(); const inp = $('rate-input-' + arg); if (inp) { inp.value = v; setManualRate(arg); } } state.rateEdit = null; refresh(); }
    else if (a === 'elcur') { state.elCur = arg; refresh(); }   // expat-lens-v1
    else if (a === 'instu') { state.instU = arg; refresh(); }   // inst-simple-v1
    else if (a === 'elmove') { state.elMove = +arg; refresh(); }
    else if (a === 'trendu') { state.trendU = arg; refresh(); }   // trends-list-v1
    else if (a === 'rates') { try { fetchRates(true); } catch (err) { console.error(err); } setTimeout(refresh, 1500); }
    else if (a === 'ratesclear') { clearManualOverrides(); setTimeout(refresh, 1500); }
    else if (a === 'mtheme') { try { localStorage.setItem('wt_m_theme', arg); } catch (_) {} applyLook(); refresh(); }
    else if (a === 'export') exportData();
    else if (a === 'faceid') { Accounts.setFaceId(!Accounts.faceOn()).then(() => refresh()); }   // faceid-v1
    else if (a === 'maskdef') { DB.profile = DB.profile || {}; const on = !maskDefault(); DB.profile.maskDefault = on; setPriv(on); saveDB(); refresh(); }
    else if (a === 'bknow') PhoneBackup.backup(true).then(n => { if (n) { state.bkMsg = 'Backup saved'; refresh(); } }).catch(err => alert('Could not save the backup: ' + err.message));
    else if (a === 'bkrestore') PhoneBackup.restore(arg);
    else if (a === 'bkdel') askDeleteBackup(arg, t.dataset.when);   // backup-delete-v1
    else if (a === 'bkpw') BackupBook.setup().then(() => refresh());
    else if (a === 'bkmove') moveFile();
    else if (a === 'bkfile') pickRestore();
    else if (a === 'template') downloadTemplate();
    else if (a === 'import') { const fi = $('file-input'); if (fi) fi.click(); }
    else if (a === 'wipe') askWipe();
    else if (a === 'pwd') { try { Accounts.openPassword(arg); } catch (err) { console.error(err); } }
    else if (a === 'unwipe') undoWipe();
    else if (a === 'pj') {
      if (arg.includes('=')) { const [k, v] = arg.split('='); PJ[k] = isNaN(+v) ? v : +v; }
      else { const [k, d] = arg.split(':'); const lim = { inc: [0, 15], exp: [0, 15], surplus: [0, 100] }[k]; PJ[k] = Math.round(Math.min(lim[1], Math.max(lim[0], PJ[k] + +d)) * 10) / 10; }
      refresh();
    }
    else if (a === 'del') { const [kind, id] = arg.split(':'); try { deleteEntry(kind, id); } catch (err) { console.error(err); } }
    else if (a === 'delhold') {   // acct-flow-v1: removes the account with all its saved values (one Undo brings them back)
      const [kind, id] = arg.split(':'), x = DB[kind].find(y => y.id === id); if (!x) return;
      const same = y => y.name === x.name && (y.institution || '') === (x.institution || '');
      const gone = DB[kind].filter(same);
      DB[kind] = DB[kind].filter(y => !same(y));
      try { saveDB(); pushUndo(kind, gone, x.name); } catch (err) { console.error(err); }
      refresh();
    }
    else if (a === 'lock') { try { Accounts.lockNow(); } catch (_) {} }
    else if (a === 'logout') { try { localStorage.setItem('wt_m_signedout', '1'); Accounts.signOut(); } catch (err) { console.error(err); } }
    else if (a === 'switch') { try { Accounts.showGate(); } catch (_) {} }
  }
  function openAdd(kind) {
    ({ assets: () => Assets.openModal(), liabilities: () => Liabilities.openModal(), income: () => Income.openModal(), expenses: () => Expenses.openModal() })[kind]?.();
  }
  function openEdit(kind, id) {
    ({ assets: () => Assets.openModal(id), liabilities: () => Liabilities.openModal(id), income: () => Income.openModal(id), expenses: () => Expenses.openModal(id) })[kind]?.();
  }

  // compact-forms-v1: in the narrow currency box show just the code ("GBP"); the picker list keeps full names
  (function () {
    const ids = ['a-currency', 'l-currency', 'i-currency', 'ex-currency'];
    const short = s => { [...s.options].forEach(o => { if (!o.dataset.full) o.dataset.full = o.text; o.text = o.value; }); };
    const long = s => { [...s.options].forEach(o => { if (o.dataset.full) o.text = o.dataset.full; }); };
    const hook = () => ids.forEach(id => { const s = document.getElementById(id); if (!s) return;
      short(s);
      if (!s.dataset.cur) { s.dataset.cur = '1';
        s.addEventListener('focus', () => long(s)); s.addEventListener('blur', () => short(s)); s.addEventListener('change', () => setTimeout(() => { if (document.activeElement !== s) short(s); }, 0));
        new MutationObserver(() => { if (document.activeElement !== s && [...s.options].some(o => o.text !== o.value)) short(s); }).observe(s, { childList: true }); } });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(hook, 0)); else setTimeout(hook, 0);
  })();

  // ── render dispatcher ──────────────────────────────────
  function show() {
    if (!root.classList.contains('m')) return;
    privAtSignIn();
    const cur = state.stack[state.stack.length - 1];
    const legacy = cur.s === 'legacy';
    root.classList.toggle('m-legacy', legacy);
    document.querySelectorAll('#m-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === (legacy ? LEGACY_TAB[cur.sec] : TAB_OF[cur.s])));
    const sub = state.stack.length > 1;
    $('m-bar').classList.add('on'); $('m-bar').classList.toggle('top', !sub);   // m-brand-v1: header with logo on every screen
    $('m-title').dataset.brand = ''; $('m-title').textContent = '';
    $('m-action').textContent = ''; $('m-action').onclick = null;
    const fab = $('m-fab'); fab.style.display = 'none'; fab.onclick = null;
    Object.keys(charts).forEach(killChart);
    if (legacy) {
      $('m-title').dataset.brand = ''; $('m-title').textContent = LEGACY_TITLE[cur.sec] || '';
      try { navigate(cur.sec); } catch (err) { console.error(err); }
      brand(true);
      if (['income', 'expenses'].includes(cur.sec)) { fab.style.display = ''; fab.onclick = () => openAdd(cur.sec); fab.setAttribute('aria-label', cur.sec === 'income' ? 'Add income' : 'Add expense'); }
      window.scrollTo(0, 0);
      return;
    }
    const el = $('m-screen');
    el.classList.toggle('m-sub', sub);
    const fx = cur.s === 'home' || cur.s === 'cfinsight' || cur.s === 'expat' || cur.s === 'inst'; el.classList.toggle('m-fixed', fx); root.classList.toggle('m-fixed-home', fx); el.classList.toggle('m-fixed-cf', cur.s === 'cfinsight');   // cf-fixed-v1   // home-fixed-v1
    const fn = SCREENS[cur.s] || SCREENS.home;
    try { el.innerHTML = fn(cur); brand(sub); if (AFTER[cur.s]) AFTER[cur.s](cur); }   // resilience-v1: one screen's problem never blanks the app
    catch (err) {
      logError(err, 'screen ' + cur.s);
      el.innerHTML = `<div class="m-card m-oops"><div style="font-size:17px;font-weight:700;margin-bottom:6px">This screen couldn’t load</div>
        <div style="color:var(--m-mute);font-size:14px;margin-bottom:12px">Something in your data didn’t look as expected. Your data hasn’t been changed. The rest of WealthTrak still works.</div>
        <button class="m-btn" data-oops="home">Go to Home</button></div>`;
      const b = el.querySelector('[data-oops]'); if (b) b.onclick = () => { if (cur.s === 'home') { state.stack = [{ s: 'more' }]; show(); } else tab('home'); };
      try { brand(sub); } catch (_) {}
    }
    window.scrollTo(0, 0);
    try { pinTop(el, cur); } catch (_) {}
    try { pageAction(el); } catch (_) {}
    try { document.documentElement.classList.toggle('m-noukTax', !ukTaxApplies()); } catch (_) {}   // form-fields-v1
    updateBell();
  }
  // form-fields-v1: UK tax fields on forms only matter when Tax Insights applies (same rule as tax-country-v1)
  function ukTaxApplies() {
    const p = DB.profile || {}, isUK = c => /^(united kingdom|uk|gb|great britain|britain)$/i.test(String(c || '').trim());
    return isUK(p.taxCountry) || ['uk-resident', 'split-year'].includes(p.ukResidence) || isUK(p.homeCountry) || ['uk-domicile', 'ltur'].includes(p.domicile);
  }
  // header-fixed2-v1: a screen's action (e.g. Edit) shows beside the page title, not in the header
  function pageAction(el) {
    const a = $('m-action'), t = el.querySelector('.m-ptitle, .m-tabtitle');
    if (!a || !a.textContent.trim() || !t) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'm-pageact'; b.textContent = a.textContent.trim();
    const fn = a.onclick; b.onclick = e => { if (fn) fn.call(a, e); };
    t.classList.add('m-hasact'); t.appendChild(b);
  }
  // list-pin-v1 (Anth, 13 Dec): on Accounts and In & Out the switch, month and search stay in view while the list scrolls
  function pinTop(el, cur) {
    if (!['accounts', 'cashflow'].includes(cur.s) || state.stack.length !== 1) return;
    const first = el.querySelector(':scope > .m-seg'); if (!first) return;
    const box = document.createElement('div'); box.className = 'm-pin';
    el.insertBefore(box, first);
    let n = first;
    while (n && (n.matches('.m-seg, .m-month, .m-search'))) { const nx = n.nextElementSibling; box.appendChild(n); n = nx; }
  }
  // bell-v1
  const BELL = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>';
  function updateBell() {
    const b = $('m-bell'); if (!b) return;
    let att = []; try { att = homeAttention(); } catch (_) {}
    const urgent = att.some(x => x.tone === 'neg');
    b.innerHTML = BELL + (att.length ? `<span class="m-bell-n ${urgent ? 'neg' : ''}">${att.length > 9 ? '9+' : att.length}</span>` : '');
    b.setAttribute('aria-label', att.length ? `Needs attention: ${att.length} item${att.length > 1 ? 's' : ''}` : 'Nothing needs your attention');
  }
  function openBell() {
    let att = []; try { att = homeAttention(); } catch (_) {}
    const o = sheet(`<div class="m-sheet-t">${att.length ? 'Needs attention' : 'All clear'}</div>
      ${att.length ? `<div class="m-bell-list">${att.map((x, i) => `<div class="m-att ${x.tone}" data-i="${i}" ${x.go ? 'role="button"' : ''}>${x.html}${x.go ? ' <span class="m-bell-go">›</span>' : ''}</div>`).join('')}</div>`
        : '<div style="color:var(--m-mute);font-size:15px"><span class="m-pos">✓</span> Nothing needs your attention right now.</div>'}
`);   // name-privacy-v1: tap outside to close
    o.querySelectorAll('.m-att[data-i]').forEach(el => { const x = att[+el.dataset.i]; if (x && x.go) el.onclick = () => { o.remove(); tab(x.go); }; });
  }
  function brand(sub) {                     // m-brand-center: logo + name always in the middle of the header
    const t = $('m-title'), txt = (t.dataset.brand ? '' : t.textContent).trim();
    t.innerHTML = '<img class="m-logo" src="icon.svg" alt=""><span class="m-tt">Wealth<b>Trak</b></span>'; t.dataset.brand = '1';
    const main = document.querySelector('.main');
    if (root.classList.contains('m-legacy')) { if (main) main.dataset.mtitle = txt; return; }
    if (main) main.dataset.mtitle = '';
    const el = $('m-screen');
    if (sub && txt && !el.querySelector('.m-h1')) el.insertAdjacentHTML('afterbegin', `<h1 class="m-h1 m-ptitle">${h(txt)}</h1>`);
  }
  function refresh() {
    if (!root.classList.contains('m')) return;
    const cur = state.stack[state.stack.length - 1];
    if (cur.s === 'legacy') return;
    const y = window.scrollY;
    show();
    window.scrollTo(0, y);
  }

  // ── data helpers (all via the desktop app's own functions) ──
  function holdings(kind) {
    const latest = getLatestEntries(DB[kind], ['name', 'institution']);
    return latest.map(x => {
      const hist = DB[kind].filter(y => y.name === x.name && (y.institution || '') === (x.institution || '')).sort((a, b) => a.date < b.date ? 1 : -1);
      const rc = kind === 'assets' ? toRC(x.value, x.currency) : projectedLiabBalanceRC(x).balRC;
      const prev = hist[1];
      const prevRC = prev ? (kind === 'assets' ? toRC(prev.value, prev.currency) : toRC(prev.currentBalance ?? prev.balance ?? 0, prev.currency)) : null;
      const group = kind === 'assets' ? (ASSET_MAIN_CLASS[x.category] || 'Other') : (x.category || 'Other');
      return { x, hist, rc, prevRC, group };
    });
  }
  function totals() {
    const a = holdings('assets').reduce((s, r) => s + r.rc, 0);
    const l = holdings('liabilities').reduce((s, r) => s + r.rc, 0);
    return { a, l, nw: a - l };
  }

  // ── screens ────────────────────────────────────────────
  const SCREENS = {}, AFTER = {};

  SCREENS.home = () => {
    if (DB.assets.length || DB.liabilities.length) return homeV2();   // home-v2 approved by Anth 11 Dec 2026
    const name = (DB.profile && DB.profile.name || '').split(' ')[0];
    const hr = new Date().getHours();
    const greet = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + h(name) : '');
    const { a, l, nw } = totals();
    const pm = getNetWorthAt(addMonths(curYM(), -1));
    const ch = pm.hasData ? nw - pm.netWorth : null;
    const chPct = ch != null && pm.netWorth ? ch / Math.abs(pm.netWorth) * 100 : 0;
    const rates = DB.ratesTimestamp ? 'rates as of ' + dateLabel(DB.ratesTimestamp) : 'rates not yet loaded';
    const cf = getMonthCashflow(curYM(), true);
    const groups = {};
    holdings('assets').forEach(r => { groups[r.group] = (groups[r.group] || 0) + r.rc; });
    const alloc = Object.entries(groups).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
    const color = g => ((typeof ASSET_MAIN_CLASS_COLORS !== 'undefined' && ASSET_MAIN_CLASS_COLORS) || {})[g] || '#98A2B3';
    const has = DB.assets.length || DB.liabilities.length;
    if (!has) return `<div style="font-size:15px;color:var(--m-mute)">${greet}</div>
      <h1 class="m-h1">Welcome</h1>
      <div class="m-card"><div class="m-empty">Add your first account to see your net worth, or import your Excel file.</div>
      <button class="m-btn" data-act="add" data-arg="assets">Add an account</button>
      <div style="height:10px"></div><button class="m-btn ghost" data-go="legacy" data-p='{"sec":"settings"}'>Import from Excel</button></div>`;
    return `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:15px;color:var(--m-mute)">${greet}</div>
      <label class="m-chip m-rc-pick" style="position:relative;display:inline-flex;align-items:center;gap:4px;border:1px solid var(--m-line2);background:var(--m-card);color:var(--m-ink);height:32px;padding:0 10px 0 12px;font-size:13px;font-weight:600;border-radius:16px;box-sizing:border-box">${h(DB.reportingCurrency)}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><select id="m-rc" aria-label="Show amounts in" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;border:0">${currencyOptionsHTML(DB.reportingCurrency, true)}</select></label></div>
      <div><div style="font-size:13px;color:var(--m-mute);font-weight:500">Net worth</div>
      <h1 class="m-hero-nw">${fmt(nw)}</h1>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px">${ch != null ? `<span class="m-chip ${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '▲' : '▼'} ${fmt(Math.abs(ch))} (${Math.abs(chPct).toFixed(1)}%)</span><span style="color:var(--m-mute)">this month · ${rates}</span>` : `<span style="color:var(--m-mute)">${rates}</span>`}</div></div>
      <div class="m-card"><div class="m-chart"><canvas id="m-nw" aria-label="Net worth over time" role="img"></canvas></div>
      <div class="m-seg sm" style="margin-top:12px">${[[3, '3M'], [6, '6M'], [12, '1Y'], [36, '3Y'], [0, 'All']].map(([v, t]) => `<button data-act="period" data-arg="${v}" class="${state.nwPeriod === v ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="m-grid2"><button class="m-card m-stat" style="border:0;text-align:left;font:inherit;color:inherit" data-go="accounts" data-p='{"kind":"assets"}'><div class="k">Assets</div><div class="v">${compact(a)}</div></button>
      <button class="m-card m-stat" style="border:0;text-align:left;font:inherit;color:inherit" data-go="accounts" data-p='{"kind":"liabilities"}'><div class="k">Liabilities</div><div class="v">${compact(l)}</div></button></div>
      <button class="m-card" style="border:0;text-align:left;font:inherit;color:inherit;display:block;width:100%" data-go="cfinsight"><div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600"><span>This month</span>${chev}</div>
      <div class="m-grid2" style="margin-top:8px">
        <div class="m-stat"><div class="k">Income</div><div class="v" style="font-size:17px">${fmt(cf.inc)}</div></div>
        <div class="m-stat"><div class="k">Spending</div><div class="v" style="font-size:17px">${fmt(cf.exp)}</div></div>
        <div class="m-stat"><div class="k">Surplus</div><div class="v ${cf.surplus >= 0 ? 'm-pos' : 'm-neg'}" style="font-size:17px">${signed(cf.surplus)}</div></div>
        <div class="m-stat"><div class="k">Savings rate</div><div class="v" style="font-size:17px">${cf.inc ? Math.round(cf.rate) + '%' : '—'}</div></div></div></button>
      ${alloc.length ? `<div class="m-card"><div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600"><span>Allocation</span></div>
      <div class="m-alloc">${alloc.map(([g, v]) => `<div style="width:${(v / a * 100).toFixed(2)}%;background:${color(g)}"></div>`).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:8px">${alloc.map(([g, v]) => `<div class="m-leg"><i style="background:${color(g)}"></i><span>${h(g)}</span><b>${Math.round(v / a * 100)}%</b></div>`).join('')}</div></div>` : ''}`;
  };
  // ── Home v2 (home-v2): net worth, assets/liabilities, this month, needs attention, outlook, allocation ──
  function homeAttention() {
    const out = [];
    try {
      const la = getLatestEntries(DB.assets, ['name', 'institution']), ll = getLatestEntries(DB.liabilities, ['name', 'institution']);
      Dashboard.renderAlerts(la, ll);
      document.querySelectorAll('#dash-alerts .dash-alert-item').forEach(it => { const dot = it.querySelector('.dash-alert-dot'); out.push({ tone: /red/.test(dot && dot.style.background) ? 'neg' : /amber/.test(dot && dot.style.background) ? 'warn' : 'acc', html: it.children[1].innerHTML }); });
      const cut = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
      const stale = [...la, ...ll].filter(x => x.date && x.date < cut).length;
      if (stale) out.push({ tone: 'warn', html: `<strong>${stale} account${stale > 1 ? 's' : ''}</strong> not updated for over 2 months`, go: 'accounts' });
    } catch (e) { console.error(e); }
    return out;
  }
  const rcChip = () => `<label class="m-chip m-rc-pick" style="position:relative;display:inline-flex;align-items:center;gap:4px;border:1px solid var(--m-line2);background:var(--m-card);color:var(--m-ink);height:32px;padding:0 10px 0 12px;font-size:13px;font-weight:600;border-radius:16px;box-sizing:border-box">${h(DB.reportingCurrency)}<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg><select id="m-rc" aria-label="Show amounts in" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;border:0">${currencyOptionsHTML(DB.reportingCurrency, true)}</select></label>`;
  function homeV2() {
    const name = (DB.profile && DB.profile.name || '').split(' ')[0];
    const hr = new Date().getHours();
    const greet = (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + (name ? ', ' + h(name) : '');
    const { a, l, nw } = totals();
    const pm = getNetWorthAt(addMonths(curYM(), -1));
    const ch = pm.hasData ? nw - pm.netWorth : null;
    const chPct = ch != null && pm.netWorth ? ch / Math.abs(pm.netWorth) * 100 : 0;
    // home-trend-v1
    let tb = getNetWorthAt(addMonths(curYM(), -3)), tbN = 3; if (!tb.hasData) { tb = pm; tbN = 1; }
    const trend = (now, was, upIsGood, what) => {
      if (!tb.hasData || was == null || isNaN(was)) return '';
      const per = tbN === 3 ? '3 months' : 'last month';
      if (!was) return now > 0 ? `<div class="m-trend ${upIsGood ? 'good' : 'bad'}" aria-label="${what} new in the ${per}">▲ new</div>` : '';
      const p = (now - was) / Math.abs(was) * 100;
      if (Math.abs(p) < 0.5) return `<div class="m-trend flat" aria-label="${what} steady over ${per}">● steady</div>`;
      const good = (p > 0) === upIsGood;
      return `<div class="m-trend ${good ? 'good' : 'bad'}" aria-label="${what} ${p > 0 ? 'up' : 'down'} ${Math.abs(p).toFixed(1)}% over ${per}">${p > 0 ? '▲' : '▼'} ${Math.abs(p) >= 100 ? Math.round(Math.abs(p)) : Math.abs(p).toFixed(1)}%<span class="per"> ${tbN === 3 ? '3 mo' : '1 mo'}</span></div>`;
    };
    const cf = getMonthCashflow(curYM(), true);
    const groups = {};
    holdings('assets').forEach(r => { groups[r.group] = (groups[r.group] || 0) + r.rc; });
    const alloc = Object.entries(groups).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
    const color = g => ((typeof ASSET_MAIN_CLASS_COLORS !== 'undefined' && ASSET_MAIN_CLASS_COLORS) || {})[g] || '#98A2B3';
    let pj = null; /* no-outlook-v1: Outlook card removed from Home */ if (false) try { const rows = runProjection(); const r10 = rows.find(r => r.year === 10) || rows[rows.length - 1]; if (rows.length && r10) pj = { nw: r10.nw, d: r10.nw - rows[0].nw, y: new Date().getFullYear() + r10.year }; } catch (_) {}
    const att = homeAttention();
    const top = alloc.slice(0, 3), rest = alloc.slice(3).reduce((t, [, v]) => t + v, 0);
    return `<div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:15px;color:var(--m-mute)">${greet}</div>${rcChip()}</div>
      <div class="m-card"><div style="font-size:13px;color:var(--m-mute);font-weight:500">Net worth</div>
        <div class="m-hero-nw m-fit" style="margin:2px 0 4px" data-short="${h(moneyShort(nw))}">${fmtFull(nw)}</div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:13px">${ch != null ? `<span class="m-chip ${ch >= 0 ? 'pos' : 'neg'}">${ch >= 0 ? '▲' : '▼'} ${fmt(Math.abs(ch))} (${Math.abs(chPct).toFixed(1)}%)</span><span style="color:var(--m-mute)">since last month</span>` : ''}</div>
        <div class="m-chart" style="height:132px;margin-top:8px"><canvas id="m-nw" aria-label="Net worth over the last 12 months" role="img"></canvas></div></div>
      <div class="m-grid2"><button class="m-card m-stat" style="border:0;text-align:left;font:inherit;color:inherit" data-go="accounts" data-p='{"kind":"assets"}'><div class="k">Assets</div><div class="v">${compact(a)}</div>${trend(a, tb.assets, true, 'Assets')}</button>
        <button class="m-card m-stat" style="border:0;text-align:left;font:inherit;color:inherit" data-go="accounts" data-p='{"kind":"liabilities"}'><div class="k">Liabilities</div><div class="v">${compact(l)}</div>${trend(l, tb.liabilities, false, 'Liabilities')}</button></div>
      <button class="m-card" style="border:0;text-align:left;font:inherit;color:inherit;display:block;width:100%" data-go="cfinsight"><div style="display:flex;justify-content:space-between;font-size:15px;font-weight:600"><span>This month</span>${chev}</div>
        <div class="m-grid3" style="margin-top:8px">
          <div class="m-stat"><div class="k">In</div><div class="v" style="font-size:17px">${compact(cf.inc)}</div></div>
          <div class="m-stat"><div class="k">Out</div><div class="v" style="font-size:17px">${compact(cf.exp)}</div></div>
          <div class="m-stat"><div class="k">Saved</div><div class="v ${cf.surplus >= 0 ? 'm-pos' : 'm-neg'}" style="font-size:17px">${cf.inc ? Math.round(cf.rate) + '%' : '—'}</div></div></div></button>
      ${alloc.length ? `<button class="m-card m-ring-card" style="border:0;text-align:left;font:inherit;color:inherit;display:block;width:100%" data-go="accounts" data-p='{"kind":"assets"}'>
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:15px;font-weight:600">Allocation</span><span style="font-size:13px;color:var(--m-mute)">${compact(a)}</span></div>
        <div class="m-ring-wrap"><div class="m-ring"><canvas id="m-alloc" data-noland="1" role="img" aria-label="Allocation by asset class: ${h(alloc.map(([g, v]) => g + ' ' + Math.round(v / a * 100) + '%').join(', '))}"></canvas>
          <div class="m-ring-c">${alloc.length} ${alloc.length === 1 ? 'class' : 'classes'}</div></div>
          <div class="m-ring-list">${alloc.map(([g, v]) => `<div><i style="background:${color(g)}"></i><span>${h(g)}</span><b>${(v / a * 100) < 1 ? '<1' : Math.round(v / a * 100)}%</b></div>`).join('')}</div></div></button>` : ''}`;   /* alloc-ring-v1 */
  }
  AFTER.home = () => {
    const c = $('m-nw'); if (!c || typeof Chart === 'undefined') return;
    const end = curYM();
    let start;
    if (state.nwPeriod === 0) start = [...DB.assets, ...DB.liabilities].map(x => x.date.slice(0, 7)).sort()[0] || end;
    else start = addMonths(end, -state.nwPeriod + 1);
    const data = getMonthlyNWRange(start, end);
    { const ac = $('m-alloc');   // alloc-ring-v1
      if (ac) { const g = {}; holdings('assets').forEach(r => { g[r.group] = (g[r.group] || 0) + r.rc; });
        const rows = Object.entries(g).filter(([, v]) => v > 0).sort((x, y) => y[1] - x[1]);
        const col = k => ((typeof ASSET_MAIN_CLASS_COLORS !== 'undefined' && ASSET_MAIN_CLASS_COLORS) || {})[k] || '#98A2B3';
        charts.alloc = new Chart(ac, { type: 'doughnut', data: { labels: rows.map(r => r[0]), datasets: [{ data: rows.map(r => r[1]), backgroundColor: rows.map(r => col(r[0])), borderWidth: 2, borderColor: getComputedStyle(ac.closest('.m-card')).backgroundColor }] },
          options: { cutout: '70%', responsive: true, maintainAspectRatio: false, animation: false, events: [], plugins: { legend: { display: false }, tooltip: { enabled: false } } } }); } }
    charts.nw = new Chart(c, {
      type: 'line',
      data: { labels: data.map(d => shortMonth(d.ym)), datasets: [{ data: data.map(d => d.nw), borderColor: ACC(), backgroundColor: ACCA(.12), fill: true, tension: .3, pointRadius: 0, pointHitRadius: 12, borderWidth: 2.5, spanGaps: true }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: x => fmt(x.parsed.y) } } },
        scales: { x: { display: true, grid: { display: false }, ticks: { maxTicksLimit: 4, color: '#667085', font: { size: 11 } } }, y: { display: false } } },
    });
  };

  SCREENS.accounts = cur => {
    if (cur.kind) { state.acctKind = cur.kind; delete cur.kind; }
    const k = state.acctKind;
    const all = { assets: holdings('assets'), liabilities: holdings('liabilities') };
    const tot = { assets: all.assets.reduce((s, r) => s + r.rc, 0), liabilities: all.liabilities.reduce((s, r) => s + r.rc, 0) };
    setTimeout(() => { const f = $('m-fab'); f.style.display = ''; f.setAttribute('aria-label', k === 'assets' ? 'Add an asset' : 'Add a liability'); f.onclick = () => openAdd(k); });
    let extra = '';
    if (k === 'liabilities' && all.liabilities.length) {
      const interest = all.liabilities.reduce((s, r) => s + r.rc * ((+r.x.interestRate || 0) / 100), 0);
      extra = `<div class="m-grid2"><div class="m-card m-stat"><div class="k">Total owed</div><div class="v">${fmt(tot.liabilities)}</div></div><div class="m-card m-stat"><div class="k">Interest a year</div><div class="v">${fmt(interest)}</div></div></div>`;
    }
    return `<h1 class="m-h1 m-tabtitle">Accounts</h1>
      <div class="m-seg"><button data-act="kind" data-arg="assets" class="${k === 'assets' ? 'on' : ''}">Assets ${compact(tot.assets)}</button><button data-act="kind" data-arg="liabilities" class="${k === 'liabilities' ? 'on' : ''}">Liabilities ${compact(tot.liabilities)}</button></div>
      <label class="m-search">${svg('search', 'width="16" height="16" style="stroke:#475467;fill:none;stroke-width:2"')}<input id="m-q" type="search" placeholder="Search ${k}" aria-label="Search ${k}" value="${h(state.search)}" autocomplete="off"></label>
      ${extra}<div id="m-list" style="display:flex;flex-direction:column;gap:10px">${listHTML()}</div>`;
  };
  function listHTML() {
    const k = state.acctKind, q = state.search.trim().toLowerCase();
    let rows = holdings(k);
    if (q) rows = rows.filter(r => (r.x.name + ' ' + (r.x.institution || '') + ' ' + (r.x.category || '')).toLowerCase().includes(q));
    if (!rows.length) return `<div class="m-card m-empty">${q ? 'No matches.' : k === 'assets' ? 'No assets yet. Tap + to add one.' : 'No liabilities. Tap + to add a loan, mortgage or card.'}</div>`;
    const groups = {};
    rows.forEach(r => (groups[r.group] = groups[r.group] || []).push(r));
    return Object.entries(groups).map(([g, rs]) => [g, rs, rs.reduce((s, r) => s + r.rc, 0)]).sort((x, y) => y[2] - x[2]).map(([g, rs, t]) =>
      `<div class="m-lbl"><span>${h(g)}</span><span>${fmt(t)}</span></div><div class="m-grp">${rs.sort((x, y) => y.rc - x.rc).map(r => rowHTML(k, r)).join('')}</div>`).join('');
  }
  function rowHTML(k, r) {
    const x = r.x;
    let sub = [x.institution, x.currency !== DB.reportingCurrency ? x.currency : ''].filter(Boolean).join(' · ');
    let right = '';
    if (k === 'assets') {
      if (r.prevRC) { const c = (r.rc - r.prevRC) / Math.abs(r.prevRC) * 100; right = `<div class="m-c ${c >= 0 ? 'm-pos' : 'm-neg'}">${pct(c)}</div>`; }
    } else {
      if (x.interestRate) sub += (sub ? ' · ' : '') + x.interestRate + '%';
      const orig = +x.originalBalance;
      if (orig > 0) { const repaid = Math.max(0, Math.min(100, (1 - (r.rc / toRC(orig, x.currency))) * 100)); right = `<div class="m-c">${Math.round(repaid)}% repaid</div>`; }
    }
    // acct-flow-v1: same as In & Out: tap opens the form, swipe left to delete
    return `<div class="m-swipe"><button class="m-row" data-act="edit" data-arg="${k}:${h(x.id)}"><div class="m-main"><div class="m-n">${h(x.name)}</div><div class="m-s">${h(sub)}</div></div><div><div class="m-v">${fmt(r.rc)}</div>${right}</div>${chev}</button><button class="m-del" data-act="delhold" data-arg="${k}:${h(x.id)}">Delete</button></div>`;
  }
  function renderList() { const el = $('m-list'); if (el) el.innerHTML = listHTML(); }

  SCREENS.detail = cur => {
    const r = holdings(cur.kind).find(r => r.x.name === cur.name && (r.x.institution || '') === cur.inst);
    if (!r) { setTimeout(back); return ''; }
    const x = r.x, isA = cur.kind === 'assets';
    $('m-title').dataset.brand = ''; $('m-title').textContent = x.name;
    $('m-action').textContent = 'Edit';
    $('m-action').onclick = () => openEdit(cur.kind, x.id);
    const native = isA ? x.value : (x.currentBalance ?? x.balance);
    const kv = [];
    if (isA) {
      if (x.costBasis) { const cb = toRC(x.costBasis, x.costBasisCurrency || x.currency), g = r.rc - cb; kv.push([`Gain on cost (${fmt(cb)})`, `<span class="${g >= 0 ? 'm-pos' : 'm-neg'}">${signed(g)} · ${pct(g / cb * 100, 0)}</span>`]); }
      if (x.incomeRate) kv.push([`Income ${x.incomeRate}% a year`, 'about ' + fmt(r.rc * x.incomeRate / 100) + ' a year']);
      if (x.growthRate) kv.push([`At ${x.growthRate}% growth`, `${fmt(r.rc * Math.pow(1 + x.growthRate / 100, 5))} in 5 yrs`], ['', `${fmt(r.rc * Math.pow(1 + x.growthRate / 100, 10))} in 10 yrs`]);
      kv.push(['Category', h(x.category || '—')]);
    } else {
      if (x.interestRate) kv.push(['Interest rate', x.interestRate + '% a year'], ['Interest cost', 'about ' + fmt(r.rc * x.interestRate / 100) + ' a year']);
      if (x.originalBalance) kv.push(['Original amount', fmtEntry(x.originalBalance, x.currency)]);
      if (x.remainingTerm) kv.push(['Remaining term', x.remainingTerm + ' months']);
      kv.push(['Category', h(x.category || '—')]);
    }
    const hist = r.hist.slice(0, 24).map((y, i) => {
      const v = isA ? toRC(y.value, y.currency) : toRC(y.currentBalance ?? y.balance ?? 0, y.currency);
      const n = r.hist[i + 1]; let c = '';
      if (n) { const pv = isA ? toRC(n.value, n.currency) : toRC(n.currentBalance ?? n.balance ?? 0, n.currency); if (pv) { const d = (v - pv) / Math.abs(pv) * 100; c = `<div class="m-c ${(d >= 0) === isA ? 'm-pos' : 'm-neg'}">${pct(d)}</div>`; } }
      return `<button class="m-row" data-act="edit" data-arg="${cur.kind}:${h(y.id)}"><div class="m-main"><div class="m-n" style="font-weight:500">${dateLabel(y.date)}</div></div><div><div class="m-v">${fmt(v)}</div>${c}</div>${chev}</button>`;
    }).join('');
    return `<div class="m-card"><div style="font-size:13px;color:var(--m-mute)">${h([x.institution, 'held in ' + x.currency].filter(Boolean).join(' · '))}</div>
      <div class="m-fit" style="font-size:30px;font-weight:700" data-short="${h(moneyShort(r.rc))}">${fmtFull(r.rc)}</div>
      ${x.currency !== DB.reportingCurrency ? `<div style="font-size:13px;color:var(--m-mute)">${fmtEntry(native, x.currency)} at today's rate</div>` : ''}
      ${r.hist.length > 1 ? `<div class="m-chart" style="margin-top:8px"><canvas id="m-hist" role="img" aria-label="Value over time"></canvas></div>` : ''}</div>
      <div class="m-grp">${kv.map(([k2, v]) => `<div class="m-kv"><span>${k2}</span><span>${v}</span></div>`).join('')}</div>
      <div class="m-lbl"><span>History</span><span>${r.hist.length} ${r.hist.length === 1 ? 'entry' : 'entries'}</span></div>
      <div class="m-grp">${hist}</div>
      <button class="m-btn" data-act="update" data-arg="${cur.kind}:${h(x.id)}">${isA ? 'Update value' : 'Update balance'}</button>
      <div class="m-note">To record this month's value, change the date and amount, then Save. Earlier values stay in the history.</div>`;
  };
  AFTER.detail = cur => {
    const c = $('m-hist'); if (!c || typeof Chart === 'undefined') return;
    const r = holdings(cur.kind).find(r => r.x.name === cur.name && (r.x.institution || '') === cur.inst);
    const pts = r.hist.slice().reverse();
    const isA = cur.kind === 'assets';
    charts.hist = new Chart(c, {
      type: 'line',
      data: { labels: pts.map(y => dateLabel(y.date)), datasets: [{ data: pts.map(y => isA ? toRC(y.value, y.currency) : toRC(y.currentBalance ?? y.balance ?? 0, y.currency)), borderColor: ACC(), borderWidth: 2.5, pointRadius: 0, pointHitRadius: 12, tension: .3 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false }, plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: x => fmt(x.parsed.y) } } }, scales: { x: { display: false }, y: { display: false } } },
    });
  };

  SCREENS.cfinsight = () => {   // tabs-v2: was the Cashflow tab
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Cashflow';
    const ym = state.cfYM || (state.cfYM = curYM());
    const cf = getMonthCashflow(ym, true);
    const cats = {};
    DB.expenses.filter(e => isIncludedInMonth(e, ym) && (e.frequency || 'monthly') !== 'one-off').forEach(e => { cats[e.category || 'Other'] = (cats[e.category || 'Other'] || 0) + toRC(toMonthly(e.amount, e.frequency || 'monthly'), e.currency); });
    const listed = Object.values(cats).reduce((s, v) => s + v, 0);
    if (cf.exp - listed > 0.5) cats['Saving and loan payments'] = cf.exp - listed;
    let rows = Object.entries(cats).sort((a, b) => b[1] - a[1]);
    if (rows.length > 4) rows = [...rows.slice(0, 3), ['Everything else', rows.slice(3).reduce((t, r) => t + r[1], 0)]];   // cf-fixed-v1: top 3 + the rest
    const avg = (() => { let s = 0, n = 0; for (let i = 0; i < 12; i++) { const c = getMonthCashflow(addMonths(ym, -i), true); if (c.inc || c.exp) { s += c.surplus; n++; } } return n ? s / n : null; })();
    return `<div class="m-month"><button data-act="month" data-arg="-1" aria-label="Previous month">‹</button><span>${ymLabel(ym)}</span><button data-act="month" data-arg="1" aria-label="Next month">›</button></div>
      <div class="m-grid2">
        <div class="m-card m-stat"><div class="k">Income</div><div class="v">${fmt(cf.inc)}</div></div>
        <div class="m-card m-stat"><div class="k">Spending</div><div class="v">${fmt(cf.exp)}</div></div>
        <div class="m-card m-stat"><div class="k">Surplus</div><div class="v ${cf.surplus >= 0 ? 'm-pos' : 'm-neg'}">${signed(cf.surplus)}</div></div>
        <div class="m-card m-stat"><div class="k">Savings rate</div><div class="v">${cf.inc ? Math.round(cf.rate) + '%' : '—'}</div></div></div>
      <div class="m-card"><div style="display:flex;gap:14px;font-size:12px;color:var(--m-mute);margin-bottom:6px;flex-wrap:wrap"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--accent)"></i> Income</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#F79009"></i> Spending</span>${avg != null ? `<span style="margin-left:auto">12-month avg surplus ${fmt(avg)}</span>` : ''}</div>
      <div class="m-chart" style="height:150px"><canvas id="m-cf" role="img" aria-label="Income and spending for the last six months"></canvas></div></div>
      <div class="m-card m-cf-where" style="display:flex;flex-direction:column;gap:8px"><div style="font-size:15px;font-weight:600">Where it went</div>
      ${rows.length ? rows.map(([c, v]) => { const p = cf.exp ? v / cf.exp * 100 : 0; return `<div style="display:flex;flex-direction:column;gap:4px"><div style="display:flex;justify-content:space-between;font-size:14px;gap:8px"><span>${h(c)}</span><span><b>${fmt(v)}</b> <span style="color:var(--m-mute)">${Math.round(p)}%</span></span></div><div class="m-bar"><div style="width:${Math.min(100, p)}%;background:#F79009"></div></div></div>`; }).join('') : '<div class="m-empty" style="padding:8px">No spending recorded for this month.</div>'}</div>
`;
  };
  // ── Expat Lens (expat-lens-v1) ─────────────────────────
  const USD_PEG = ['BHD', 'AED', 'SAR', 'QAR'];
  const elGroup = c => USD_PEG.includes(c) ? 'USD' : c;
  SCREENS.expat = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Expat Lens';
    const rc = DB.reportingCurrency, net = {};
    holdings('assets').forEach(r => { const c = r.x.currency || rc; net[c] = (net[c] || 0) + r.rc; });
    holdings('liabilities').forEach(r => { const c = r.x.currency || rc; net[c] = (net[c] || 0) - r.rc; });
    const nw = Object.values(net).reduce((s, v) => s + v, 0);
    const name = c => (typeof CURRENCY_NAMES !== 'undefined' && CURRENCY_NAMES[c]) || c;
    let rows = Object.entries(net).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    if (!rows.length) return '<div class="m-card m-empty">Add some accounts to see where your wealth sits.</div>';
    if (rows.length > 5) rows = [...rows.slice(0, 4), ['Other', rows.slice(4).reduce((s, r) => s + r[1], 0)]];
    const share = v => nw ? v / nw * 100 : 0;
    const foreign = Object.entries(net).filter(([c]) => c !== rc).reduce((s, [, v]) => s + v, 0);
    const groups = {}; Object.entries(net).forEach(([c, v]) => { if (c === rc || elGroup(c) === rc) return; const g = elGroup(c); (groups[g] = groups[g] || { v: 0, m: [] }).v += v; groups[g].m.push(c); });
    const gl = Object.entries(groups).filter(([, g]) => Math.abs(g.v) >= 0.5).sort((a, b) => Math.abs(b[1].v) - Math.abs(a[1].v)).slice(0, 4);
    const sel = gl.find(([g]) => g === state.elCur) ? state.elCur : (gl[0] || [])[0], mv = state.elMove == null ? -10 : state.elMove;
    const gsel = groups[sel], effect = gsel ? gsel.v * mv / 100 : 0;
    const gLabel = g => g === 'USD' && groups.USD && groups.USD.m.some(c => c !== 'USD') ? 'USD + linked' : g;
    const rowHTML = ([c, v]) => { const p = share(v); return `<div class="m-el-row"><div class="m-el-top"><span><b>${h(c)}</b> <span class="m-el-n">${c === 'Other' ? 'other currencies' : h(name(c))}</span></span><span><b>${fmt(v)}</b> <span class="m-el-n">${Math.round(p)}%</span></span></div><div class="m-bar"><div style="width:${Math.max(0, Math.min(100, p))}%"></div></div></div>`; };
    return `<div class="m-note" style="margin:-6px 0 -2px;font-size:11.5px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Estimates at today's exchange rates. Not financial advice.</div>
      <div class="m-grid2"><div class="m-card m-stat"><div class="k">Held outside ${h(rc)}</div><div class="v">${Math.round(share(foreign))}%</div></div><div class="m-card m-stat"><div class="k">Currencies</div><div class="v">${Object.keys(net).length}</div></div></div>
      <div class="m-card m-el-list"><div style="font-size:15px;font-weight:600">By currency <span class="m-el-n" style="font-weight:400">· assets minus loans</span></div>${rows.map(rowHTML).join('')}</div>
      ${gl.length ? `<div class="m-card m-el-what"><div style="font-size:15px;font-weight:600">If a currency moves against ${h(rc)}</div>
        <div class="m-seg sm">${gl.map(([g]) => `<button data-act="elcur" data-arg="${h(g)}" class="${g === sel ? 'on' : ''}">${h(gLabel(g))}</button>`).join('')}</div>
        <div class="m-seg sm">${[-20, -10, -5, 5, 10, 20].map(p => `<button data-act="elmove" data-arg="${p}" class="${p === mv ? 'on' : ''}">${p > 0 ? '+' : '−'}${Math.abs(p)}%</button>`).join('')}</div>
        <div class="m-el-res">Net worth would change by <b class="${effect >= 0 ? 'm-pos' : 'm-neg'}">${signed(effect)}</b>${nw ? ` <span class="m-el-n">(${effect >= 0 ? '+' : '−'}${Math.abs(effect / nw * 100).toFixed(1)}%)</span>` : ''}</div>
        ${sel === 'USD' && groups.USD.m.some(c => c !== 'USD') ? `<div class="m-el-n" style="font-size:12px">${groups.USD.m.filter(c => c !== 'USD').join(', ').replace(/, ([^,]*)$/, ' and $1')} ${groups.USD.m.filter(c => c !== 'USD').length > 1 ? 'are' : 'is'} fixed to the US dollar, so ${groups.USD.m.filter(c => c !== 'USD').length > 1 ? 'they move' : 'it moves'} with it.</div>` : ''}</div>`
      : `<div class="m-card m-empty">Everything you hold is in ${h(rc)}${groups.USD ? ' or linked to it' : ''}, so exchange rates don't affect your net worth.</div>`}`;
  };


  // inst-simple-v1: assets by institution, as % or amount
  SCREENS.inst = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Institution Allocation';
    const u = state.instU === 'amt' ? 'amt' : 'pct', by = {};
    holdings('assets').forEach(r => { const prop = (ASSET_MAIN_CLASS[r.x.category] || '') === 'Property'; const n = prop ? 'Self-owned (insured)' : ((r.x.institution || '').trim() || 'Self-owned (insured)'); by[n] = (by[n] || 0) + r.rc; });   // inst-simple-v2
    const seg = `<div class="m-seg sm" style="margin:0"><button data-act="instu" data-arg="pct" class="${u === 'pct' ? 'on' : ''}">%</button><button data-act="instu" data-arg="amt" class="${u === 'amt' ? 'on' : ''}">${h(curSymbol())}</button></div>`;
    let rows = Object.entries(by).filter(([, v]) => Math.abs(v) >= 0.5).sort((x, y) => y[1] - x[1]);
    if (!rows.length) return '<div class="m-card m-empty">Add some accounts to see how your wealth is spread across institutions.</div>';
    const tot = rows.reduce((s, [, v]) => s + v, 0), cap = innerHeight < 700 ? 7 : 9;
    if (rows.length > cap) rows = [...rows.slice(0, cap - 1), [`Other (${rows.length - cap + 1})`, rows.slice(cap - 1).reduce((s, [, v]) => s + v, 0)]];
    const p = v => tot ? v / tot * 100 : 0, max = Math.max(...rows.map(([, v]) => p(v)), 1);
    return `${seg}
      <div class="m-card m-el-list">${rows.map(([n, v]) => `<div class="m-in-row"><div class="m-el-top"><span><b>${h(n)}</b></span><span><b>${u === 'pct' ? `${p(v) < 10 ? p(v).toFixed(1) : Math.round(p(v))}%` : fmt(v)}</b></span></div><div class="m-bar"><div style="width:${Math.max(0, Math.min(100, p(v) / max * 100))}%"></div></div></div>`).join('')}</div>
      <div class="m-in-foot">Total assets ${fmt(tot)} across ${Object.keys(by).length} ${Object.keys(by).length > 1 ? 'institutions' : 'institution'}.</div>`;
  };

  AFTER.cfinsight = () => {
    const c = $('m-cf'); if (!c || typeof Chart === 'undefined') return;
    const ym = state.cfYM, ms = [5, 4, 3, 2, 1, 0].map(i => addMonths(ym, -i)), d = ms.map(m => getMonthCashflow(m, true));
    charts.cf = new Chart(c, {
      type: 'bar',
      data: { labels: ms.map(shortMonth), datasets: [{ label: 'Income', data: d.map(x => x.inc), backgroundColor: ms.map(m => m === ym ? ACC() : ACCA(.45)), borderRadius: 3 }, { label: 'Spending', data: d.map(x => x.exp), backgroundColor: ms.map(m => m === ym ? '#F79009' : 'rgba(247,144,9,.45)'), borderRadius: 3 }] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => `${x.dataset.label}: ${fmt(x.parsed.y)}` } } }, scales: { x: { grid: { display: false }, ticks: { color: '#667085', font: { size: 11 } } }, y: { display: false, beginAtZero: true } } },
    });
  };

  const navRow = (icon, color, title, sub, sec) => `<button class="m-row" ${['projections', 'trends', 'cfinsight', 'expat', 'inst', 'tax', 'taxinsights', 'profile', 'settings', 'security'].includes(sec) ? `data-go="${sec}"` : sec === 'income' || sec === 'expenses' ? `data-go="entries" data-p='{"type":"${sec}"}'` : `data-go="legacy" data-p='{"sec":"${sec}"}'`}><span class="m-icon" style="background:${color[0]}">${svg(icon, `style="stroke:${color[1]}"`)}</span><div class="m-main"><div class="m-n">${title}</div>${sub ? `<div class="m-s">${sub}</div>` : ''}</div>${chev}</button>`;
  const C = { green: ['#D1FADF', '#067647'], amber: ['#FEF0C7', '#B54708'], blue: ['#D1E9FF', '#175CD3'], purple: ['#EBE9FE', '#5925DC'], grey: ['#F2F4F7', '#344054'], teal: ['#E6F4F1', '#0B6E5F'] };

  // Budget and goals, and Retirement, are left out of the iPhone app for now (descoped 7 Dec 2026).
  SCREENS.plan = () => `<div class="m-tabtitle"><h1 class="m-h1">Insights</h1><div class="m-sub-t">How your money is doing</div></div>
      <div class="m-grp">${navRow('cashflow', C.green, 'Cashflow', 'Income, spending and savings rate', 'cfinsight')}${navRow('plan', C.teal, 'Trends', 'How your wealth is moving', 'trends')}${navRow('chart', C.blue, 'Projections', 'Net worth year by year', 'projections')}${navRow('map', C.amber, 'Expat Lens', 'Your wealth by currency, and what if one moves', 'expat')}${navRow('accounts', C.green, 'Institution Allocation', 'How your wealth is spread across institutions', 'inst')}${navRow('tax', C.purple, 'Tax Insights', 'Tax score, exposure and suggestions', 'taxinsights')}${$('section-planning') ? navRow('map', C.purple, 'Planning', 'After work, and what-if plans', 'planning') : ''}</div>`;   // more-tax-v1: Tax profile is now in More

  SCREENS.more = () => {
    const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    return `<h1 class="m-h1 m-tabtitle">More</h1>
      <div class="m-lbl"><span>You and the app</span></div>
      <div class="m-grp">${navRow('user', C.grey, 'Personal details', 'Name, contact and residency', 'profile')}${navRow('tax', C.grey, 'Tax profile', 'Residency, domicile and National Insurance', 'tax')}${navRow('gear', C.blue, 'Settings', 'Currency, appearance, backups', 'settings')}${(s => navRow('lock', C.teal, 'Security', (s.auth ? 'Password on' : 'No password') + ' · Face ID ' + (s.faceId ? 'on' : 'off'), 'security'))(secMeta())}</div>
      <div class="m-grp"><button class="m-row m-logout" data-act="logout"><div class="m-main"><div class="m-n">Log out</div></div></button></div>
      <div class="m-note" style="text-align:center">${native ? 'Your data stays on this iPhone.' : 'Your data stays on this iPhone.'}</div>`;
  };

  // tabs-v2: copy last month's entries into the month on screen, skipping anything that already repeats into it
  function copyLastMonth(type) {
    const ym = state.cfYM || curYM(), src = addMonths(ym, -1);
    const items = DB[type].filter(x => String(x.date || '').slice(0, 7) === src && !isIncludedInMonth(x, ym));
    if (!items.length) { alert(`Nothing to copy. Everything from ${ymLabel(src)} already carries into ${ymLabel(ym)} (monthly items repeat on their own).`); return; }
    if (!confirm(`Copy ${items.length} ${type === 'income' ? 'income item' : 'expense'}${items.length > 1 ? 's' : ''} from ${ymLabel(src)} into ${ymLabel(ym)}?`)) return;
    items.forEach(x => { const { expiryDate, ...rest } = x; const d = Math.min(+String(x.date).slice(8, 10) || 1, 28); DB[type].push(Object.assign({}, rest, { id: uid(), date: ym + '-' + String(d).padStart(2, '0'), expiryDate: null })); });
    saveDB(); refresh();
  }
  function filterIO(q) {   // tabs-v2: search In & Out without redrawing (keeps the keyboard up)
    q = String(q || '').trim().toLowerCase(); const list = document.querySelector('.m-io-list'); if (!list) return; let any = 0;
    list.querySelectorAll('.m-grp').forEach(g => { let n = 0; g.querySelectorAll('.m-swipe').forEach(r => { const ok = !q || r.innerText.toLowerCase().includes(q); r.style.display = ok ? '' : 'none'; if (ok) n++; });
      g.style.display = n ? '' : 'none'; const lbl = g.previousElementSibling; if (lbl && lbl.classList.contains('m-lbl')) lbl.style.display = n ? '' : 'none'; any += n; });
    const none = document.querySelector('.m-io-none'); if (none) none.style.display = any ? 'none' : '';
  }
  SCREENS.cashflow = () => SCREENS.entries({ type: state.ioType || 'expenses', tab: true });   // tabs-v2: In & Out tab
  SCREENS.entries = cur => {
    const type = cur.type || 'expenses', ym = state.cfYM || (state.cfYM = curYM()), tabMode = !!cur.tab;
    if (!tabMode) {
      $('m-title').dataset.brand = ''; $('m-title').textContent = type === 'income' ? 'Income' : 'Expenses';
      $('m-action').textContent = 'Copy last month';
      $('m-action').onclick = () => { try { copyPriorMonth(type); } catch (e) { console.error(e); } };
    }
    setTimeout(() => { const f = $('m-fab'); f.style.display = ''; f.setAttribute('aria-label', type === 'income' ? 'Add income' : 'Add an expense'); f.onclick = () => openAdd(type); });
    const items = DB[type].filter(x => isIncludedInMonth(x, ym)).map(x => ({ x, rc: toRC(toMonthly(type === 'income' && typeof getIncomeAmountForMonth === 'function' ? getIncomeAmountForMonth(x, ym) : x.amount, x.frequency || 'monthly'), x.currency) }));
    const total = items.reduce((s, r) => s + r.rc, 0);
    const groups = {};
    items.forEach(r => (groups[r.x.category || 'Other'] = groups[r.x.category || 'Other'] || []).push(r));
    const freqLabel = f => ({ monthly: '', 'one-off': 'One-off', weekly: 'Weekly', fortnightly: 'Fortnightly', quarterly: 'Quarterly', annually: 'Yearly', annual: 'Yearly', yearly: 'Yearly' }[f || 'monthly'] ?? f);
    const body = Object.entries(groups).map(([g, rs]) => [g, rs, rs.reduce((s, r) => s + r.rc, 0)]).sort((a, b) => b[2] - a[2]).map(([g, rs, tt]) =>
      `<div class="m-lbl"><span>${h(g)}</span><span>${fmt(tt)}</span></div><div class="m-grp">${rs.sort((a, b) => b.rc - a.rc).map(r => {
        const sub = [freqLabel(r.x.frequency), r.x.currency !== DB.reportingCurrency ? fmtEntry(r.x.amount, r.x.currency) : ''].filter(Boolean).join(' · ');
        return `<div class="m-swipe"><button class="m-row" data-act="edit" data-arg="${type}:${h(r.x.id)}"><div class="m-main"><div class="m-n">${h(r.x.description || r.x.category)}</div>${sub ? `<div class="m-s">${h(sub)}</div>` : ''}</div><div class="m-v">${fmt(r.rc)}</div>${chev}</button><button class="m-del" data-act="del" data-arg="${type}:${h(r.x.id)}">Delete</button></div>`;
      }).join('')}</div>`).join('');
    const seg = tabMode
      ? (() => { const tot = t => DB[t].filter(x => isIncludedInMonth(x, ym)).reduce((s, x) => s + toRC(toMonthly(t === 'income' && typeof getIncomeAmountForMonth === 'function' ? getIncomeAmountForMonth(x, ym) : x.amount, x.frequency || 'monthly'), x.currency), 0);
          return `<h1 class="m-h1 m-tabtitle">Income and expenses</h1><div class="m-seg"><button data-act="iotype" data-arg="income" class="${type === 'income' ? 'on' : ''}">Income ${compact(tot('income'))}</button><button data-act="iotype" data-arg="expenses" class="${type === 'expenses' ? 'on' : ''}">Expenses ${compact(tot('expenses'))}</button></div>`; })()
      : `<div class="m-seg"><button data-go-replace="entries" data-p='{"type":"income"}' class="${type === 'income' ? 'on' : ''}">Income</button><button data-go-replace="entries" data-p='{"type":"expenses"}' class="${type === 'expenses' ? 'on' : ''}">Expenses</button></div>`;
    return `${seg}
      <div class="m-month"><button data-act="month" data-arg="-1" aria-label="Previous month">‹</button><span>${ymLabel(ym)}${tabMode ? '' : ' · ' + fmt(total)}</span><button data-act="month" data-arg="1" aria-label="Next month">›</button></div>
      ${tabMode && items.length ? `<label class="m-search">${svg('search', 'width="16" height="16" style="stroke:#475467;fill:none;stroke-width:2"')}<input id="m-iq" type="search" placeholder="Search ${type}" aria-label="Search ${type}" autocomplete="off"></label>` : ''}
      ${items.length ? `<div class="m-io-list">${body}</div><div class="m-card m-empty m-io-none" style="display:none">No ${type} match your search.</div>` : `<div class="m-card m-empty">No ${type} for this month. Tap + to add one.</div>`}
      ${items.length ? '<div class="m-note">Swipe left on an entry to delete it. Amounts are shown per month.</div>' : ''}`;
  };

  // ── Projections (phone design) ─────────────────────────
  // Runs the desktop model (Projections.run) with the phone's chosen inputs, then reads its results.
  const PJ = { horizon: 10, inc: 2, exp: 2, surplus: 70, yieldMode: 'reinvest', open: false, show: 'nw' };
  function runProjection() {
    const set = (id, v) => { const e = $(id); if (e) e.value = v; };
    set('proj-horizon', PJ.horizon); set('proj-income-growth', PJ.inc); set('proj-expense-growth', PJ.exp);
    set('proj-surplus-rate', PJ.surplus); set('proj-yield-mode', 'reinvest'); // proj-income-v1
    window.__pjErr = null;
    try { Projections.run(); } catch (e) {   // proj-data-v1
      console.error(e); window.__pjErr = (e && e.message) + ' @ ' + String(e && e.stack || '').split('\n').slice(0, 3).join(' | ');
      try { const k = 'wt_m_errlog', l = JSON.parse(localStorage.getItem(k) || '[]'); l.push({ t: new Date().toISOString(), m: 'projection: ' + (e && e.message), s: String(e && e.stack || '').slice(0, 400) }); localStorage.setItem(k, JSON.stringify(l.slice(-20))); } catch (_) {}
    }
    Object.keys(charts).forEach(k => { if (k !== 'pj') return; });
    return (Projections._data && Projections._data.rows) || [];
  }
  // ── trends-v1 (Anth, 13 Dec): Plan › Trends — how every part of your wealth is moving ──
  const TR = (() => {
    const COL = { nw: ACC(), a: '#2E90FA', l: '#D92D20', inc: ACC(), exp: '#F79009' };
    const firstYM = () => [...DB.assets, ...DB.liabilities].map(x => String(x.date || '').slice(0, 7)).filter(Boolean).sort()[0] || curYM();
    const range = () => {
      const end = curYM(), p = state.trendP == null ? 12 : state.trendP;
      let start = p ? addMonths(end, -p) : firstYM(); if (start > end) start = end;
      const months = []; for (let m = start; m <= end; m = addMonths(m, 1)) months.push(m);
      const step = Math.max(1, Math.ceil(months.length / 60));   // keep long histories light
      const pick = months.filter((m, i) => i % step === 0 || i === months.length - 1);
      return { start, end, months: pick, label: p === 3 ? '3 months' : p === 6 ? '6 months' : p === 12 ? '12 months' : 'all time' };
    };
    const latestAt = (list, ym) => getLatestEntries(list.filter(x => String(x.date || '').slice(0, 7) <= ym), ['name', 'institution']);
    const byClass = ym => { const g = {}; latestAt(DB.assets, ym).forEach(x => { const k = ASSET_MAIN_CLASS[x.category] || 'Other'; g[k] = (g[k] || 0) + toRC(x.value, x.currency); }); return g; };
    const chg = (now, was) => was ? (now - was) / Math.abs(was) * 100 : null;
    const arrow = (d, upGood = true) => d == null ? '' : Math.abs(d) < 0.5 ? '<span class="m-tr-flat">● steady</span>'
      : `<span class="${(d > 0) === upGood ? 'm-pos' : 'm-neg'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}%</span>`;
    const movers = r => {
      const out = [];
      const add = (kind, sign) => {
        const now = getLatestEntries(DB[kind], ['name', 'institution']), was = latestAt(DB[kind], r.start);
        now.forEach(x => {
          const w = was.find(y => y.name === x.name && (y.institution || '') === (x.institution || ''));
          const v = kind === 'assets' ? toRC(x.value, x.currency) : toRC(x.currentBalance ?? x.balance ?? 0, x.currency);
          const pv = w ? (kind === 'assets' ? toRC(w.value, w.currency) : toRC(w.currentBalance ?? w.balance ?? 0, w.currency)) : 0;
          const impact = (v - pv) * sign; if (Math.abs(impact) >= 1) out.push({ name: x.name, kind, impact, d: v - pv, now: v, was: pv });
        });
      };
      add('assets', 1); add('liabilities', -1);
      out.sort((a, b) => b.impact - a.impact);
      return { up: out.filter(x => x.impact > 0).slice(0, 3), down: out.filter(x => x.impact < 0).reverse().slice(0, 3) };
    };
    return { COL, range, byClass, chg, arrow, movers };
  })();

  SCREENS.trends = () => {   // trends-list-v1
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Trends';
    if (!DB.assets.length && !DB.liabilities.length) return '<div class="m-card m-empty">Add some accounts to see how your wealth is moving.</div>';
    const r = TR.range(), p = state.trendP == null ? 12 : state.trendP, pc = state.trendU !== 'amt';
    const s = getNetWorthAt(r.start), e = getNetWorthAt(r.end);
    const cs = TR.byClass(r.start), ce = TR.byClass(r.end);
    let classes = [...new Set([...Object.keys(ce), ...Object.keys(cs)])].filter(k => (ce[k] || 0) > 0 || (cs[k] || 0) > 0).sort((x, y) => (ce[y] || 0) - (ce[x] || 0));
    const col = k => ((typeof ASSET_MAIN_CLASS_COLORS !== 'undefined' && ASSET_MAIN_CLASS_COLORS) || {})[k] || '#98A2B3';
    const row = (label, was, now, upGood = true, dot = '', sub = '') => {
      const d = now - was, flat = Math.abs(d) < 0.5, good = (d > 0) === upGood;
      const cls = flat ? 'm-tr-flatc' : good ? 'm-pos' : 'm-neg', arr = flat ? '●' : d > 0 ? '▲' : '▼';
      const val = pc ? (was ? `${d >= 0 ? '+' : '−'}${Math.abs(d / Math.abs(was) * 100).toFixed(1)}%` : (flat ? '0%' : 'new')) : (flat ? '0' : `${d >= 0 ? '+' : '−'}${compact(Math.abs(d))}`);
      return `<div class="m-tr-row">${dot ? `<i style="background:${dot}"></i>` : ''}<div class="m-tr-l"><div>${h(label)}</div><small>${sub || 'now ' + compact(now)}</small></div><div class="m-tr-r ${cls}"><span>${arr}</span>${val}</div></div>`;
    };
    const mv = TR.movers(r), movers = [...mv.up, ...mv.down].sort((x, y) => Math.abs(y.impact) - Math.abs(x.impact)).slice(0, 3);
    const mvRow = x => { const now = x.now != null ? x.now : 0, was = x.was != null ? x.was : now - x.d;
      return row(x.name, was, now, x.kind === 'assets', '', ''); };
    return `<div class="m-tr-pin"><div class="m-tr-ctl"><div class="m-seg sm">${[[3, '3M'], [6, '6M'], [12, '1Y'], [0, 'All']].map(([v, t]) => `<button data-act="trendp" data-arg="${v}" class="${p === v ? 'on' : ''}">${t}</button>`).join('')}</div>
        <div class="m-seg sm m-tr-unit"><button data-act="trendu" data-arg="pct" class="${pc ? 'on' : ''}">%</button><button data-act="trendu" data-arg="amt" class="${pc ? '' : 'on'}">${h(curSymbol())}</button></div></div></div>
      <div class="m-lbl"><span>Overall</span><span>over ${r.label}</span></div>
      <div class="m-grp m-tr-list">${row('Net worth', s.netWorth, e.netWorth)}${row('Assets', s.assets, e.assets)}${row('Liabilities', s.liabilities, e.liabilities, false)}</div>
      ${classes.length ? `<div class="m-lbl"><span>By asset class</span></div><div class="m-grp m-tr-list">${classes.map(k => row(k, cs[k] || 0, ce[k] || 0, true, col(k))).join('')}</div>` : ''}
      ${movers.length ? `<div class="m-lbl"><span>Biggest movers</span></div><div class="m-grp m-tr-list m-tr-mvl">${movers.map(mvRow).join('')}</div>` : ''}`;
  };
  AFTER.trends = () => {};   // trends-nochart-v1: no charts on Trends

  SCREENS.projections = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Projections';
    const rows = runProjection();
    if (!rows.length) return '<div class="m-card m-empty">Add some accounts to see a projection.</div>';
    const now = rows[0], end = rows[rows.length - 1], yr = new Date().getFullYear();
    const growth = end.nw - now.nw;
    const flatA = getLatestEntries(DB.assets, ['name', 'institution']).filter(a => !a.growthRate && !a.incomeRate).length;
    const flatL = getLatestEntries(DB.liabilities, ['name', 'institution']).filter(l => !l.repaymentAmount && !l.remainingTerm).length;
    const step = (k, label, val, unit, d) => `<div class="m-kv"><span>${label}</span><span class="m-step"><button data-act="pj" data-arg="${k}:-${d}" aria-label="Decrease ${label}">−</button><b>${val}${unit}</b><button data-act="pj" data-arg="${k}:${d}" aria-label="Increase ${label}">+</button></span></div>`;
    const milestones = rows.filter(r => r.year > 0 && (r.year <= 5 || r.year % 5 === 0 || r.year === end.year));
    return `<div class="m-note" style="margin:-6px 0 -2px;font-size:11.5px;opacity:.75;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Estimates based on your assumptions. Not financial advice.</div>${'' /* proj-disclaimer-v1 */}
      <div class="m-card"><div style="font-size:13px;color:var(--m-mute)">Net worth in ${PJ.horizon} years (${yr + PJ.horizon})</div>
      <div class="m-fit" style="font-size:32px;font-weight:700;letter-spacing:-.01em" data-short="${h(moneyShort(end.nw))}">${fmtFull(end.nw)}</div>
      <div style="font-size:13px;color:var(--m-mute)">From ${fmt(now.nw)} today · <span class="${growth >= 0 ? 'm-pos' : 'm-neg'}" style="font-weight:600">${signed(growth)}</span></div>
      <div class="m-chart" style="height:170px;margin-top:10px"><canvas id="m-pj" role="img" aria-label="Projected net worth, assets and liabilities by year"></canvas></div>
      <div style="display:flex;gap:14px;font-size:12px;color:var(--m-mute);margin-top:6px"><span><i style="display:inline-block;width:10px;height:3px;background:var(--accent);vertical-align:middle"></i> Net worth</span><span><i style="display:inline-block;width:10px;height:3px;background:#2E90FA;vertical-align:middle"></i> Assets</span><span><i style="display:inline-block;width:10px;height:3px;background:#F04438;vertical-align:middle"></i> Liabilities</span></div></div>
      <div class="m-seg">${[5, 10, 20, 30].map(h2 => `<button data-act="pj" data-arg="horizon=${h2}" class="${PJ.horizon === h2 ? 'on' : ''}">${h2} yrs</button>`).join('')}</div>
      <div class="m-lbl"><span>Assumptions</span></div>
      <div class="m-grp">${step('inc', 'Income growth', PJ.inc, '% a year', 0.5)}${step('exp', 'Spending growth', PJ.exp, '% a year', 0.5)}${step('surplus', 'Surplus invested', PJ.surplus, '%', 10)}
        </div>
      ${(() => { const s0 = (now.income || 0) - (now.expenses || 0); /* proj-live-v1 */
        return `<div class="m-note" style="margin-top:6px">${s0 >= 0
          ? `Starts from a surplus of <span class="m-amt">${fmt(s0)}</span> a year, based on your recent months. ${PJ.surplus}% of it is added to savings and investments each year.`
          : `Starts from a shortfall of <span class="m-amt">${fmt(-s0)}</span> a year, based on your recent months: spending more than comes in. It is taken from savings and investments each year.`}</div>`; })()}
      ${flatA || flatL ? `<div class="m-tip" style="background:var(--amber-bg);color:var(--amber)">${[flatA ? `${flatA} asset${flatA > 1 ? 's have' : ' has'} no growth or income rate` : '', flatL ? `${flatL} loan${flatL > 1 ? 's have' : ' has'} no repayment set` : ''].filter(Boolean).join(' and ')}, so ${flatA + flatL > 1 ? 'they are' : 'it is'} held flat. Add rates in Accounts for a truer picture.</div>` : ''}
      ${(() => { /* retire-age-v1 */ const r = typeof retirementYM === 'function' ? retirementYM() : null, p = DB.profile || {};
        if (!r) return `<button class="m-note" data-go="profile" style="display:block;text-align:left;background:none;border:0;padding:0;font:inherit;font-size:13px;color:var(--m-mute)">${p.futureTargetAge ? 'Add your date of birth' : 'Set a target retirement age'} in Personal details to stop salary at retirement ›</button>`;
        const ry = +r.slice(0, 4); return `<button class="m-note" data-go="profile" style="display:block;text-align:left;background:none;border:0;padding:0;font:inherit;font-size:13px;color:var(--m-mute)">${ry <= yr + PJ.horizon ? `Salary and bonus stop in ${ry}, at your target retirement age of ${h(p.futureTargetAge)}.` : `You retire in ${ry} at ${h(p.futureTargetAge)}, after this ${PJ.horizon}-year view.`} Change ›</button>`; })()}
      ${(() => { /* proj-ends-v1: regular income that stops within the projection */
        const lastY = String(yr + PJ.horizon), d = s => { try { return new Date(s + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return s; } };
        const ends = DB.income.filter(i => (i.frequency || 'monthly') !== 'one-off' && i.expiryDate && String(i.expiryDate).slice(0, 4) <= lastY && !(i.expiryDate < curYM() + '-01' && i.expiryDate >= (i.date || '')))
          .map(i => `${h(i.description || i.category)} ends ${d(i.expiryDate)}${i.date && i.expiryDate < i.date ? `, before its start date of ${d(i.date)}` : ''}`);
        return ends.length ? `<div class="m-tip" style="background:var(--amber-bg);color:var(--amber)">Income that stops in this projection: ${ends.join('; ')}. If that isn't right, change it in In &amp; Out.</div>` : ''; })()}
      <div class="m-lbl"><span>Year by year</span><span>Net worth · change</span></div>
      <div class="m-grp">${milestones.map(r => `<div class="m-kv"><span>${yr + r.year}<span style="color:var(--m-mute);font-weight:400"> · in ${r.year} yr${r.year > 1 ? 's' : ''}</span></span><span>${fmt(r.nw)}<br><span style="font-size:12px" class="${r.nw - now.nw >= 0 ? 'm-pos' : 'm-neg'}">${signed(r.nw - now.nw)}</span></span></div>`).join('')}</div>
      <div class="m-note">An illustration based on each account's growth and income rates and your last 12 months of income and spending. Not financial advice.</div>`;
  };
  AFTER.projections = () => {
    const c = $('m-pj'); if (!c || typeof Chart === 'undefined') return;
    const rows = (Projections._data && Projections._data.rows) || [], yr = new Date().getFullYear();
    const ds = (label, key, color, w, dash) => ({ label, data: rows.map(r => r[key]), borderColor: color, borderWidth: w, borderDash: dash || [], pointRadius: 0, pointHitRadius: 12, tension: .25, fill: false });
    charts.pj = new Chart(c, { type: 'line', data: { labels: rows.map(r => r.year === 0 ? 'Now' : String(yr + r.year)), datasets: [ds('Net worth', 'nw', ACC(), 3), ds('Assets', 'assets', '#2E90FA', 1.5, [4, 3]), ds('Liabilities', 'liabs', '#F04438', 1.5, [4, 3])] },
      options: { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => `${x.dataset.label}: ${compact(x.parsed.y)}` } } },
        scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 5, color: '#667085', font: { size: 11 } } }, y: { position: 'right', grid: { color: gridColor() }, ticks: { maxTicksLimit: 4, color: '#667085', font: { size: 11 }, callback: v => compact(v) } } } } });
  };

  // ── Tax (phone design) ─────────────────────────────────
  function taxScreen(mode) {   // tax-insights-v1: 'profile' (More) or 'insights' (Insights)
    $('m-title').dataset.brand = ''; $('m-title').textContent = mode === 'insights' ? 'Tax Insights' : 'Tax profile';
    let d, score, recs;
    try { d = TaxAdvisor.analyse(); score = TaxAdvisor.computeScore(d); recs = TaxAdvisor.buildRecs(d); } catch (e) { console.error(e); return '<div class="m-card m-empty">Tax analysis could not run.</div>'; }
    const p = d.p || {};
    // tax-country-v1
    const isUK = c => /^(united kingdom|uk|gb|great britain|britain)$/i.test(String(c || '').trim());
    const ukResident = isUK(p.taxCountry) || ['uk-resident', 'split-year'].includes(p.ukResidence);
    const ukHome = isUK(p.homeCountry) || ['uk-domicile', 'ltur'].includes(p.domicile);
    const ukRel = ukResident || ukHome || splitNat(p.nationality).some(isUK);
    if (mode === 'insights' && !(ukResident || ukHome)) return `<div class="m-card"><div style="font-size:17px;font-weight:700;margin-bottom:6px">UK tax only, for now</div>
      <div style="color:var(--m-ink2);font-size:15px;line-height:1.45">Tax Insights currently covers UK tax only. It's available when you're UK tax resident or the UK is your home country (UK domiciled or a long-term UK resident).</div></div>
      <div class="m-grp"><button class="m-row" data-go="tax"><div class="m-main"><div class="m-n">Check your tax profile</div><div class="m-s">Where you're tax resident and your home country</div></div>${chev}</button></div>`;
    const col = score >= 70 ? 'var(--m-pos)' : score >= 45 ? 'var(--m-warn)' : 'var(--m-neg)';
    const band = score >= 70 ? 'Good' : score >= 45 ? 'Needs attention' : 'Action required';
    const C2 = 2 * Math.PI * 34, fill = score / 100 * C2;
    const RES = { 'uk-resident': 'UK resident', 'non-resident': 'Non-resident', 'split-year': 'Split year' };
    const DOM = { 'uk-domicile': 'UK domiciled', 'ltur': 'Long-term UK resident (10+ of last 20 yrs)', 'non-dom': 'Non-UK domiciled, not long-term' };
    const fields = [p.ukResidence, p.domicile, p.ukDaysPerYear, d.niYears, p.taxCountry];
    const done = Math.round(fields.filter(x => x !== undefined && x !== null && x !== '').length / fields.length * 100);
    const pr = { high: ['High', 'var(--m-neg-bg)', 'var(--m-neg)'], medium: ['Medium', 'var(--amber-bg)', 'var(--m-warn)'], low: ['Low', 'var(--m-fill)', 'var(--m-ink2)'] };
    const order = { high: 0, medium: 1, low: 2 };
    const recHTML = recs.slice().sort((a, b) => (order[a.priority] ?? 3) - (order[b.priority] ?? 3)).map((r, i) => {
      const c = pr[r.priority] || pr.low, open = state.taxOpen === i;
      return `<button class="m-row" data-act="taxrec" data-arg="${i}" aria-expanded="${open}" style="align-items:flex-start"><div class="m-main"><div style="display:flex;gap:6px;align-items:center;margin-bottom:3px"><span class="m-chip" style="background:${c[1]};color:${c[2]};font-size:11px;padding:2px 7px">${c[0]}</span><span style="font-size:12px;color:var(--m-mute);font-weight:600">${h(r.area)}</span></div>
        <div class="m-n" style="white-space:normal">${h(r.title)}</div>${open ? `<div style="font-size:14px;color:var(--m-ink2);margin-top:6px;white-space:normal;line-height:1.45">${h(String(r.detail || '').replace(/<[^>]+>/g, ''))}</div>` : ''}</div><svg class="m-chev" viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${open ? 90 : 0}deg);margin-top:4px">${ICON.chev}</svg></button>`;
    }).join('');
    return (mode === 'insights' ? `<div class="m-note" style="margin:-6px 0 -2px;font-size:11.5px;opacity:.75">Based on UK tax law (2025/26). General information only, not tax or financial advice. Your tax band is estimated from take-home income, so it may read low.</div><div class="m-card" style="display:flex;gap:16px;align-items:center">
        <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label="Tax score ${score} out of 100"><circle cx="42" cy="42" r="34" fill="none" style="stroke:var(--m-fill2)" stroke-width="8"/><circle cx="42" cy="42" r="34" fill="none" style="stroke:${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${fill} ${C2}" transform="rotate(-90 42 42)"/><text x="42" y="48" text-anchor="middle" font-size="22" font-weight="700" style="fill:var(--m-ink)">${score}</text></svg>
        <div style="min-width:0"><div style="font-size:13px;color:var(--m-mute)">Tax score</div><div style="font-size:20px;font-weight:700;color:${col}">${band}</div><div style="font-size:13px;color:var(--m-mute)">${recs.length} suggestion${recs.length === 1 ? '' : 's'} · ${d.isNonResident ? 'UK non-resident' : 'UK resident'}</div></div></div>
      <div class="m-grid2">
        <div class="m-card m-stat"><div class="k">In tax wrappers</div><div class="v">${d.wrappedPct}%</div><div class="m-bar" style="margin-top:8px"><div style="width:${d.wrappedPct}%"></div></div></div>
        <div class="m-card m-stat"><div class="k">NI qualifying years</div><div class="v">${d.niYears || 0} <span style="font-size:14px;color:var(--m-mute);font-weight:500">of 35</span></div><div class="m-bar" style="margin-top:8px"><div style="width:${Math.min(100, (d.niYears || 0) / 35 * 100)}%"></div></div></div></div>
` : '') + (mode !== 'insights' ? `      <div class="m-lbl"><span>Where you're taxed</span></div>
      <div class="m-grp">
        ${countrySel('taxp', 'Tax resident in', p.taxCountry).replace('id="mp-taxp"', 'data-prof="taxCountry"')}
        ${countrySel('homep', 'Home country', p.homeCountry).replace('id="mp-homep"', 'data-prof="homeCountry"')}
        <button class="m-row" data-go="profile" style="min-height:46px"><div class="m-main"><div class="m-n" style="font-weight:400;color:var(--m-ink2)">Nationality</div></div><div class="m-v" style="white-space:normal;text-align:right">${h(splitNat(p.nationality).join(', ') || 'Set in Personal details')}</div>${chev}</button>
        </div>${(() => { const n = residenceNotes(p); return n.length ? `<details class="m-tip m-fold"><summary>How your residence and citizenship affect tax</summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${n.map(x => `<div>${h(x)}</div>`).join('')}<div style="font-size:12px;opacity:.8">For planning only. Not tax advice.</div></div></details>` : `<div class="m-note">Add your nationality and tax country to see how they affect your tax position.</div>`; })()}${ukRel ? `<div class="m-lbl"><span>UK tax details</span></div><div class="m-grp">
        <label class="m-kv"><span>UK tax residence</span><select class="m-sel" data-prof="ukResidence" aria-label="UK tax residence"><option value="">Choose…</option>${Object.entries(RES).map(([v, l]) => `<option value="${v}" ${p.ukResidence === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="m-kv"><span>Days in the UK a year</span><input class="m-num" type="number" inputmode="numeric" min="0" max="366" placeholder="e.g. 20" data-prof="ukDaysPerYear" value="${h(p.ukDaysPerYear || '')}"></label>
        <label class="m-kv"><span>NI qualifying years</span><input class="m-num" type="number" inputmode="numeric" min="0" max="50" placeholder="e.g. 22" data-prof="niYears" value="${h(p.niYears || '')}"></label>
        <label class="m-kv"><span>UK long-term residence</span><select class="m-sel" data-prof="domicile" aria-label="Domicile or long-term residence"><option value="">Choose…</option>${Object.entries(DOM).map(([v, l]) => `<option value="${v}" ${p.domicile === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        ` : `<div class="m-note" style="margin-top:-4px">UK questions appear here if you're UK tax resident, the UK is your home country, or you're a UK national.</div><div>`}
</div>` : '') + (mode === 'insights' ? `<div class="m-lbl"><span>Your exposure</span></div><div class="m-grp">
        <div class="m-kv"><span>Exposed to capital gains tax</span><span>${fmt(d.cgtExposureTotal)}</span></div>
        <div class="m-kv"><span>UK-sited assets</span><span>${fmt(d.ukSitedTotal)}</span></div>
        <div class="m-kv"><span>Inheritance tax estimate</span><span>${d.domicileKnown ? fmt(d.ihtExposure) : 'Set domicile'}</span></div>
        <div class="m-kv"><span>Pension</span><span>${d.hasPension ? fmt(d.pensionTotal) : 'None recorded'}</span></div></div>
      ${recs.length ? `<div class="m-lbl"><span>Suggestions</span><span>Tap to read</span></div><div class="m-grp">${recHTML}</div>` : ''}
      <div class="m-grp"><button class="m-row" data-go="tax"><div class="m-main"><div class="m-n">Change your tax profile</div><div class="m-s">Residence, domicile, days in the UK, NI years</div></div>${chev}</button></div>` : '') + `
      <div class="m-note">${mode === 'insights' ? 'For planning only, using 2025/26 UK rules. Not tax or financial advice. For decisions, speak to a qualified tax adviser.' : 'For planning only. Not tax advice.'}</div>`;
  }
  SCREENS.tax = () => taxScreen('profile');
  SCREENS.taxinsights = () => taxScreen('insights');

  // ── Countries (m-profile-v1): English names from the ISO codes, so no long list ships in the app ──
  const ISO = 'AD AE AF AG AI AL AM AO AR AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FR GA GB GD GE GG GH GI GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NR NZ OM PA PE PG PH PK PL PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VN VU WS XK YE ZA ZM ZW'.split(' ');
  let _countries = null;
  function countries() {
    if (_countries) return _countries;
    let dn = null; try { dn = new Intl.DisplayNames(['en-GB'], { type: 'region' }); } catch (_) {}
    _countries = ISO.map(c => (dn && dn.of(c)) || c).sort((a, b) => a.localeCompare(b, 'en-GB'));
    return _countries;
  }
  // Older entries were typed in by hand ("UK", "British"), so map the common ones onto the list.
  const ALIAS = { 'uk': 'United Kingdom', 'u.k.': 'United Kingdom', 'great britain': 'United Kingdom', 'england': 'United Kingdom', 'scotland': 'United Kingdom', 'wales': 'United Kingdom', 'northern ireland': 'United Kingdom', 'british': 'United Kingdom', 'usa': 'United States', 'us': 'United States', 'american': 'United States', 'uae': 'United Arab Emirates', 'emirati': 'United Arab Emirates', 'bahraini': 'Bahrain', 'irish': 'Ireland', 'indian': 'India', 'pakistani': 'Pakistan', 'saudi': 'Saudi Arabia', 'ksa': 'Saudi Arabia', 'french': 'France', 'german': 'Germany', 'canadian': 'Canada', 'australian': 'Australia' };
  const normCountry = v => { v = String(v || '').trim(); if (!v) return ''; const a = ALIAS[v.toLowerCase()]; if (a) return a; const hit = countries().find(c => c.toLowerCase() === v.toLowerCase()); return hit || v; };
  const splitNat = v => String(v || '').split(/\s*[,/;&]\s*|\s+and\s+/i).map(normCountry).filter(Boolean);
  function countrySel(id, label, val, none) {
    val = normCountry(val);
    const list = countries(), extra = val && !list.includes(val) ? [val] : [];
    return `<label class="m-kv"><span>${label}</span><select class="m-sel" id="mp-${id}" aria-label="${label}"><option value="">${none || 'Choose…'}</option>${extra.concat(list).map(c => `<option ${c === val ? 'selected' : ''}>${h(c)}</option>`).join('')}</select></label>`;
  }
  // How tax residence sits with citizenship: short, plain notes. Planning only, not advice.
  function residenceNotes(p) {
    const tax = normCountry(p.taxCountry), nats = splitNat(p.nationality), out = [];
    if (!tax || !nats.length) return out;
    const natTxt = nats.join(' and ');
    if (nats.includes(tax)) out.push(`You are tax resident in ${tax}, which is also a country of citizenship.`);
    else out.push(`You are tax resident in ${tax} but a citizen of ${natTxt}. Most countries tax by where you live, not your passport, so ${tax}'s rules are the starting point for your income.`);
    if (nats.includes('United States') && tax !== 'United States') out.push('The US taxes its citizens wherever they live, so a US tax return is usually still needed, with credit for tax paid elsewhere.');
    if (nats.includes('United Kingdom') && tax !== 'United Kingdom') out.push('As a British citizen living abroad you can usually keep the UK personal allowance against UK income, and may be able to pay voluntary National Insurance. Check the current rules on GOV.UK.');
    if (tax !== 'United Kingdom' && p.ukResidence === 'uk-resident') out.push(`Your UK status is set to UK resident while your tax country is ${tax}. You can be resident in two countries at once; a tax treaty then decides where you pay. Check both are right in Tax.`);
    if (tax === 'United Kingdom' && p.ukResidence === 'non-resident') out.push('Your tax country is the United Kingdom but your UK status is set to Non-resident. Check both are right in Tax.');
    return out;
  }

  // ── Profile (phone design) ─────────────────────────────
  SCREENS.profile = () => {   // profile-split-v1
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Personal details';   // more-tax-v1
    // header-fix-v1: no Save button; changes save as you make them
    const p = DB.profile || {}, act = getActiveProfileId(), list = getProfiles();
    const meta = list.find(x => x.id === act) || {};
    const ini = s => (s || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    const age = p.dob ? Math.floor((Date.now() - new Date(p.dob)) / 31557600000) : null;
    const f = (id, label, val, type = 'text', ph = '') => `<label class="m-kv m-field"><span>${label}</span><input id="mp-${id}" type="${type}" value="${h(val || '')}" placeholder="${ph}" autocomplete="off"></label>`;
    return `<div class="m-profile-compact"></div>
      <div class="m-lbl"><span>About you</span></div>
      <div class="m-grp">${f('name', 'Full name', p.name || meta.name, 'text', 'Required')}${f('email', 'Email', p.email || meta.email, 'email', 'Required')}${f('dob', 'Date of birth', p.dob, 'date')}${countrySel('country', 'Lives in', p.country)}${f('city', 'City', p.city, 'text', 'e.g. Manama')}</div>
      <div class="m-lbl"><span>Planning</span></div>
      <div class="m-grp"><label class="m-kv m-field"><span>Target retirement age</span><input id="mp-retage" type="number" inputmode="numeric" min="30" max="90" placeholder="e.g. 60" value="${h(p.futureTargetAge || '')}" autocomplete="off"></label></div>
      <div class="m-note" style="margin-top:-4px">${p.dob ? 'Salary and bonus income stop at this age in your projections.' : 'Add your date of birth so projections can stop salary and bonus income at this age.'}</div>
      <div class="m-lbl"><span>Citizenship</span></div>
      <div class="m-grp">${countrySel('nat1', 'Nationality', splitNat(p.nationality)[0])}${countrySel('nat2', '2nd nationality', splitNat(p.nationality).slice(1).join(', '), 'None')}</div>
      <div id="mp-err" class="m-note" style="color:var(--m-neg);display:none"></div>`;
  };
  function saveProfile() {
    const g = id => ($('mp-' + id) || {}).value || '';
    ['name', 'email', 'dob', 'country', 'city'].forEach(k => { const d = $('acct-' + k); if (d) d.value = g(k); });
    const err = $('mp-err'); err.style.display = 'none';
    if (!g('name').trim()) { err.textContent = 'Please enter your name.'; err.style.display = ''; return; }
    if (!g('email').trim()) { err.textContent = 'Please enter your email. It is used to recover a forgotten password.'; err.style.display = ''; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('email'))) { err.textContent = 'Please check the email address.'; err.style.display = ''; return; }
    try { Accounts.saveDetails(); } catch (e) { console.error(e); }
    if (['acct-name', 'acct-email'].some(i => $(i) && $(i).classList.contains('error'))) { err.textContent = $('acct-name').classList.contains('error') ? 'Another profile already uses this name.' : 'Please check the email address.'; err.style.display = ''; return; }
    DB.profile = DB.profile || {};
    const nat = [g('nat1'), g('nat2')].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i);
    DB.profile.nationality = nat.join(', ');
    { const ra = parseInt(g('retage'), 10); DB.profile.futureTargetAge = ra >= 30 && ra <= 90 ? String(ra) : ''; if (g('retage') && !DB.profile.futureTargetAge) { err.textContent = 'Please enter a retirement age between 30 and 90.'; err.style.display = ''; } }   // retire-age-v1
    saveDB();
    refresh();
  }

  // ── Settings (phone design) ────────────────────────────
  SCREENS.settings = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Settings';
    const rc = DB.reportingCurrency;
    // currency-v2: rates for the currencies you use; the rest behind "Show all"
    const used = currenciesInUse().filter(c => c !== rc);
    const curs = state.allRates || !used.length ? CURRENCIES.filter(c => c !== rc) : used;
    const rates = curs.map(c => {
      const manual = DB.manualRates && DB.manualRates[`${c}_${rc}`];
      let r = 0; try { r = getRateInRC(c); } catch (_) {}
      const editing = state.rateEdit === c;
      return `<div class="m-kv" style="flex-wrap:wrap;padding:8px 14px"><span>1 ${c} = ${r ? (r >= 100 ? r.toLocaleString('en-GB', { maximumFractionDigits: 2 }) : r < 0.01 ? r.toPrecision(3) : r.toFixed(4)) : '—'} ${rc}</span>
        <span style="display:flex;gap:8px;align-items:center"><span class="m-chip" style="background:${manual ? 'var(--amber-bg)' : 'var(--m-fill)'};color:${manual ? 'var(--m-warn)' : 'var(--m-mute)'};font-size:12px">${manual ? 'Manual' : 'Auto'}</span><button class="m-link" data-act="rateedit" data-arg="${c}">${editing ? 'Cancel' : 'Change'}</button></span>
        ${editing ? `<span style="display:flex;gap:8px;width:100%;margin-top:8px"><input id="m-rate" type="number" inputmode="decimal" step="0.0001" value="${r ? r.toFixed(4) : ''}" aria-label="Rate for ${c}" style="flex:1;height:40px;border:1px solid var(--m-line2);background:var(--m-card);color:var(--m-ink);border-radius:10px;padding:0 10px;font:inherit;font-size:16px"><button class="m-btn" style="width:auto;height:40px;padding:0 16px;font-size:15px" data-act="rateset" data-arg="${c}">Set</button></span>` : ''}</div>`;
    }).join('');
    const when = DB.ratesTimestamp ? new Date(DB.ratesTimestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'never';
    const lastExp = localStorage.getItem('wt_last_export_' + getActiveProfileId());
    return `<div class="m-lbl"><span>Reporting currency</span></div>
      <div class="m-grp"><label class="m-row" style="position:relative"><div class="m-main"><div class="m-n">${h(rc)} — ${h(CURRENCY_NAMES[rc] || rc)}</div><div class="m-s">Tap to change</div></div>${chev}<select id="m-rc" aria-label="Reporting currency" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;font-size:16px;border:0">${currencyOptionsHTML(rc, true)}</select></label></div>
      <div class="m-note">All totals and charts show in this currency.</div>
      <div class="m-lbl"><span>Exchange rates</span><span>Updated ${when}</span></div>
      <div class="m-grp m-nomask">${rates}</div>
      ${used.length && used.length < CURRENCIES.length - 1 ? `<button class="m-link" style="display:block;margin:-4px 0 12px 4px" data-act="allrates">${state.allRates ? 'Show only currencies you use' : `Show all ${CURRENCIES.length - 1} currencies`}</button>` : ''}
      <div style="display:flex;gap:10px"><button class="m-btn ghost" style="font-size:15px" data-act="rates">Refresh rates</button>${DB.manualRates && Object.keys(DB.manualRates).length ? '<button class="m-btn ghost" style="font-size:15px" data-act="ratesclear">Clear manual rates</button>' : ''}</div>
      <div class="m-lbl"><span>Appearance</span></div>
      <div class="m-seg">${[['light', 'Light'], ['dark', 'Dark'], ['system', 'Match iPhone']].map(([k, l]) => `<button data-act="mtheme" data-arg="${k}" class="${mTheme() === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="m-seg m-themes2">${[['steel', 'Blue Steel', '#3A6B94'], ['aurora', 'Aurora', '#A78BFA']].map(([k, l, sw]) => `<button data-act="mtheme" data-arg="${k}" class="${mTheme() === k ? 'on' : ''}"><span class="m-thsw" style="background:${sw}"></span>${l}</button>`).join('')}</div>
      <div class="m-note">Applies to every screen in the app.</div>
      <div class="m-lbl"><span>Backups</span></div>
      <div class="m-note" style="margin-top:-4px">${window.__wtWeb ? 'Your data is stored only in this web app on this iPhone. Nothing is sent to a server. Back up often: deleting the web app from your Home Screen deletes its data.' : 'Your data is stored only on this iPhone, inside WealthTrak, and is encrypted. Nothing is sent to a server.'}</div>
      <div class="m-grp">
        ${BackupBook.has()
          ? `<button class="m-row" data-act="bkpw"><div class="m-main"><div class="m-n">Change backup password</div><div class="m-s">Needed to open a backup in Excel or restore it</div></div>${chev}</button>`
          : `<button class="m-row" data-act="bkpw"><div class="m-main"><div class="m-n">Set a backup password</div><div class="m-s" style="color:var(--m-neg)">Needed before WealthTrak can save backups</div></div>${chev}</button>`}
        <button class="m-row" data-act="bknow"><div class="m-main"><div class="m-n">Back up now</div><div class="m-s">${state.bkMsg ? state.bkMsg + ' · ' : ''}Last backup: ${PhoneBackup.last() ? h(Store.fmtWhen(PhoneBackup.last())) : 'none yet'}</div></div>${chev}</button>
        <button class="m-row" data-go="backups"><div class="m-main"><div class="m-n">Restore from a backup</div></div>${chev}</button>
        <button class="m-row" data-go="move"><div class="m-main"><div class="m-n">Move to a new iPhone</div><div class="m-s">Take your data to another iPhone</div></div>${chev}</button></div>
      <div class="m-note">Each backup is an Excel file protected with your backup password. Open it in Excel on a computer to see or edit your data. The same file restores WealthTrak. Backups are made only when you tap Back up now, and are kept in the Files app under On My iPhone › WealthTrak › Backups. Deleting the app deletes them too, so copy one to iCloud Drive now and then.</div>
      <div class="m-lbl"><span>Clear data</span></div>
      ${wipeUndo() ? `<div class="m-grp"><button class="m-row" data-act="unwipe"><div class="m-main"><div class="m-n" style="color:var(--m-accent)">Undo clear all data</div><div class="m-s">Cleared ${h(new Date(wipeUndo().at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))} · ${wipeUndo().n} records can be brought back</div></div></button></div>` : ''}
      <div class="m-grp"><button class="m-row" data-act="wipe"><div class="m-main"><div class="m-n" style="color:var(--m-neg)">Clear all data</div><div class="m-s">You will be asked to confirm, and can undo it</div></div></button></div>`;
  };

  SCREENS.legacy = () => '';

  // ── clear all data, with confirmation and undo (wipe-undo-v1) ──
  const UNDO_KEY = () => 'wt_m_wipe_undo_' + getActiveProfileId(), UNDO_DAYS = 30;
  const nRecords = db => ['assets', 'liabilities', 'income', 'expenses'].reduce((t, k) => t + ((db && db[k]) || []).length, 0);
  function wipeUndo() {
    try { const u = JSON.parse(localStorage.getItem(UNDO_KEY()) || 'null'); if (!u || Date.now() - new Date(u.at).getTime() > UNDO_DAYS * 86400000) return null; u.n = nRecords(u.db); return u.n ? u : null; } catch (_) { return null; }
  }
  function sheet(html) {
    const o = document.createElement('div'); o.className = 'm-sheet-bg'; o.innerHTML = `<div class="m-sheet" role="alertdialog" aria-modal="true">${html}</div>`;
    o.addEventListener('click', e => { if (e.target === o) o.remove(); });
    document.body.appendChild(o); return o;
  }
  function askWipe() {
    const n = nRecords(DB);
    if (!n) { alert('There is no data to clear.'); return; }
    const o = sheet(`<div class="m-sheet-t">Clear all your data?</div>
      <div class="m-sheet-p">This removes all ${n} records: your assets, liabilities, income and expenses. Your profile details stay.</div>
      <div class="m-sheet-p">You can undo this from Settings for ${UNDO_DAYS} days.</div>
      <button class="m-btn m-btn-danger" data-x="go">Clear all data</button>
      <button class="m-btn ghost" data-x="no">Cancel</button>`);
    o.querySelector('[data-x="no"]').onclick = () => o.remove();
    o.querySelector('[data-x="go"]').onclick = () => { o.remove(); doWipe(); };
  }
  function doWipe() {
    try { localStorage.setItem(UNDO_KEY(), JSON.stringify({ at: new Date().toISOString(), db: JSON.parse(JSON.stringify(DB)) })); } catch (e) { alert('Could not keep an undo copy, so nothing was cleared.'); return; }
    try { if (window.PhoneBackup && PhoneBackup.native()) PhoneBackup.backup(false).catch(() => {}); } catch (_) {}   // safety copy before clearing, only if a backup password is set
    DB.assets = []; DB.liabilities = []; DB.income = []; DB.expenses = [];
    saveDB(); try { renderAll(); } catch (_) {}
    refresh(); undoBar('All data cleared.');
  }
  function undoWipe() {
    const u = wipeUndo(); if (!u) return;
    const keepProfile = DB.profile;
    Object.assign(DB, u.db); DB.profile = Object.assign({}, u.db.profile || {}, keepProfile || {});
    localStorage.removeItem(UNDO_KEY());
    saveDB(); try { renderAll(); } catch (_) {}
    document.querySelectorAll('.m-undo').forEach(x => x.remove());
    refresh(); undoBar(`${u.n} records brought back.`, true);
  }
  function undoBar(msg, done) {
    document.querySelectorAll('.m-undo').forEach(x => x.remove());
    const b = document.createElement('div'); b.className = 'm-undo'; b.setAttribute('role', 'status');
    b.innerHTML = `<span>${h(msg)}</span>${done ? '' : '<button type="button">Undo</button>'}`;
    if (!done) b.querySelector('button').onclick = undoWipe;
    document.body.appendChild(b); setTimeout(() => b.remove(), done ? 3000 : 10000);
  }

  // ── backups (m-backup-v1): weekly file in Files › On My iPhone › WealthTrak › Backups ──
  // ── backup-crypto-v1: backup files are encrypted with a backup password ──
  // AES-256-GCM. The key comes from the password with PBKDF2-SHA256 (600,000 rounds, random salt).
  // The derived key (not the password) is kept in the app's encrypted store so weekly backups can run.
  // backup-guard-v1: backup password strength
  const PwCheck = (() => {
    const COMMON = ['password', 'passw0rd', 'qwerty', 'letmein', 'welcome', 'iloveyou', 'admin', 'monkey', 'dragon', 'football', 'baseball', 'sunshine', 'princess', 'trustno1', 'abc123', '123456', '1234567890', 'wealthtrak', 'wealthtracker', 'backup', 'changeme'];
    function score(pw, name) {
      const s = String(pw || ''), low = s.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!PwRules.check(s, 12).ok) return { ok: false, level: 0, msg: PwRules.message(s, 12) };   // pw-rules-v1
      if (/^(.)\1+$/.test(s) || /^(0123456789|1234567890|abcdefghijkl|qwertyuiop)/i.test(s)) return { ok: false, level: 0, msg: 'Too easy to guess. Try a few unrelated words.' };
      if (COMMON.some(c => low.includes(c) && low.length - c.length < 6)) return { ok: false, level: 0, msg: 'Too close to a common password. Try a few unrelated words.' };
      const nm = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (nm.length >= 3 && low.includes(nm) && low.length - nm.length < 6) return { ok: false, level: 0, msg: 'Don’t build it around your name.' };
      const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(r => r.test(s)).length, uniq = new Set(s).size;
      if (uniq < 6) return { ok: false, level: 0, msg: 'Use more different characters.' };
      const level = s.length >= 20 || (s.length >= 16 && kinds >= 2) || (s.length >= 14 && kinds >= 3) ? 2 : 1;
      return { ok: true, level, msg: level === 2 ? 'Strong' : 'Good. Longer is even better.' };
    }
    return { score };
  })();
  window.__pwc = x => PwCheck.score(x, DB.profile && DB.profile.name);   // for tests

  const BackupCrypto = (() => {
    const TAG = 'WealthTrak backup v1', ITER = 600000, te = new TextEncoder(), td = new TextDecoder();
    const KEYK = id => 'wt_m_bkkey_' + (id || getActiveProfileId());
    const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const AAD = te.encode(TAG);
    async function derive(pw, salt, iter) {
      const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    }
    const imp = k => crypto.subtle.importKey('raw', ub64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
    async function saveKey(id, salt, iter, key) { localStorage.setItem(KEYK(id), JSON.stringify({ salt, iter, k: b64(await crypto.subtle.exportKey('raw', key)), set: new Date().toISOString() })); }
    const has = () => !!localStorage.getItem(KEYK());
    const mine = () => { try { return JSON.parse(localStorage.getItem(KEYK())); } catch (_) { return null; } };
    const isSealed = o => !!o && o.encrypted === TAG;
    async function seal(obj) {
      const o = mine(); if (!o) throw new Error('No backup password set.');
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: AAD }, await imp(o.k), te.encode(JSON.stringify(obj)));
      return { app: 'wealth-tracker', encrypted: TAG, cipher: 'AES-256-GCM', kdf: 'PBKDF2-SHA256', iter: o.iter, salt: o.salt, iv: b64(iv), savedAt: obj.savedAt, ct: b64(ct) };
    }
    async function openWith(file, key) {
      const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(file.iv), additionalData: AAD }, key, ub64(file.ct));
      return JSON.parse(td.decode(pt));
    }
    const toast = t => { if (typeof showToast === 'function') showToast(t, 'success', 3500); };
    const inp = (id, ph) => `<input type="password" id="${id}" placeholder="${ph}" autocomplete="off" style="width:100%;box-sizing:border-box;height:48px;border-radius:12px;border:1px solid var(--m-line2);background:var(--m-bg);color:var(--m-ink);padding:0 14px;font-size:17px">`;
    function askPw({ title, text, twice, cta, check }) {
      return new Promise(res => {
        const o = sheet(`<div class="m-sheet-t">${title}</div><div class="m-sheet-p">${text}</div>${inp('bk-pw1', 'Backup password')}${twice ? inp('bk-pw2', 'Type it again') : ''}
          <div class="m-sheet-p" id="bk-err" style="color:var(--m-neg);display:none"></div>
          <button class="m-btn" data-x="go">${cta}</button><button class="m-btn ghost" data-x="no">Cancel</button>`);
        o.style.zIndex = '10000'; o.classList.add('m-bk-sheet');
        let done = false; const end = v => { if (done) return; done = true; o.remove(); res(v); };
        o.addEventListener('click', e => { if (e.target === o) end(null); });
        o.querySelector('[data-x="no"]').onclick = () => end(null);
        const go = o.querySelector('[data-x="go"]'), err = o.querySelector('#bk-err');
        go.onclick = async () => {
          const a = o.querySelector('#bk-pw1').value, b = twice ? o.querySelector('#bk-pw2').value : a;
          go.disabled = true; go.textContent = 'Working…';
          const msg = await check(a, b);
          if (msg) { err.textContent = msg; err.style.display = 'block'; go.disabled = false; go.textContent = cta; return; }
          end(a);
        };
        if (twice) {                           // backup-guard-v1: strength meter
          const f = o.querySelector('#bk-pw1');
          f.insertAdjacentHTML('afterend', '<div class="bk-meter" style="display:flex;gap:4px"><i></i><i></i><i></i></div><div class="m-sheet-p" id="bk-meter-t" style="font-size:13px;margin-top:-4px">A few unrelated words, a number and a symbol works well.</div>');
          const bars = o.querySelectorAll('.bk-meter i'), tx = o.querySelector('#bk-meter-t');
          bars.forEach(b => { b.style.cssText = 'flex:1;height:5px;border-radius:3px;background:var(--m-line2)'; });
          f.addEventListener('input', () => {
            const r = PwCheck.score(f.value, DB.profile && DB.profile.name), col = !f.value ? '' : r.ok ? (r.level === 2 ? 'var(--m-pos, #12805c)' : 'var(--m-accent)') : 'var(--m-neg)';
            const n = !f.value ? 0 : r.ok ? r.level + 1 : 1;
            bars.forEach((b, i) => { b.style.background = i < n ? col : 'var(--m-line2)'; });
            tx.textContent = f.value ? r.msg : 'A few unrelated words, a number and a symbol works well.'; tx.style.color = f.value && !r.ok ? 'var(--m-neg)' : '';
          });
        }
        setTimeout(() => { const f = o.querySelector('#bk-pw1'); if (f) f.focus(); }, 60);
      });
    }
    async function setup() {
      const old = mine(), oldKey = old ? await imp(old.k) : null;
      const pw = await askPw({ title: old ? 'Change backup password' : 'Set a backup password',
        text: 'WealthTrak encrypts every backup with this password. You’ll need it to restore a backup or move to a new iPhone. It can’t be recovered if you forget it, so keep it somewhere safe.',
        twice: true, cta: old ? 'Change password' : 'Set password',
        check: async (a, b) => a.length < 8 ? 'Use at least 8 characters.' : a !== b ? 'The passwords don’t match.' : null });
      if (!pw) return false;
      const salt = crypto.getRandomValues(new Uint8Array(16));
      await saveKey(getActiveProfileId(), b64(salt), ITER, await derive(pw, salt, ITER));
      let n = 0; try { n = await PhoneBackup.rewrap(oldKey); } catch (e) { console.error(e); }
      toast(old ? 'Backup password changed.' : 'Backup password set.' + (n ? ` ${n} existing backup${n > 1 ? 's' : ''} now encrypted.` : ''));
      if (!old) { try { await PhoneBackup.backup(false); } catch (_) {} }
      return true;
    }
    async function unwrap(file) {               // a backup object, decrypted if needed (null if cancelled)
      if (!isSealed(file)) return file;
      const o = mine();
      if (o && o.salt === file.salt && o.iter === file.iter) { try { return await openWith(file, await imp(o.k)); } catch (_) {} }
      let out = null;
      const pw = await askPw({ title: 'Enter your backup password', text: 'This backup is encrypted. Enter the backup password from the iPhone that made it.', cta: 'Open backup',
        check: async p => {
          try { const key = await derive(p, ub64(file.salt), file.iter); out = await openWith(file, key);
            const id = out && out.profile && out.profile.id; if (id && !localStorage.getItem(KEYK(id))) await saveKey(id, file.salt, file.iter, key);
            return null; } catch (_) { return 'That password doesn’t open this backup.'; } } });
      return pw === null ? null : out;
    }
    return { has, setup, seal, isSealed, openWith, unwrap, askPw, toast };
  })();

  // ── backup-xlsx-v1: each backup is an Excel workbook protected with the backup password ──
  // Readable tabs (About, Assets, Liabilities, Income, Expenses, Profile) plus a very hidden "_restore" tab with
  // the exact app data. On restore, rows left as they were come back exactly; rows edited in Excel take the edits.
  // resilience-v1: plain words for files that aren't backups or are damaged
  const plainRestoreError = e => { const msg = String((e && e.message) || e || '');
    if (/can.t be restored|not a WealthTrak|password/i.test(msg)) return 'Could not restore: ' + msg;
    return 'Could not restore: this file isn’t a WealthTrak backup, or it’s damaged. Your current data hasn’t been changed.'; };
  window.__wtPlainRestoreError = plainRestoreError;
  const BackupBook = (() => {
    const KS = id => 'wt_m_bkxl_' + (id || getActiveProfileId());
    const keyset = id => { try { return JSON.parse(localStorage.getItem(KS(id))); } catch (_) { return null; } };
    const has = () => !!keyset();
    const flat = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : v;
    const norm = v => v == null ? '' : String(v).trim();
    const sameRow = (a, b) => { for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (norm(a[k]) !== norm(b[k])) return false; return true; };
    const TABS = [['assets', 'Assets'], ['liabilities', 'Liabilities'], ['income', 'Income'], ['expenses', 'Expenses']];
    const nRec = db => TABS.reduce((s, [k]) => s + ((db && db[k]) || []).length, 0);
    const keyed = list => { const seen = {}; return (list || []).map(x => { const id = String(x.ID !== undefined ? x.ID : x.id); seen[id] = (seen[id] || 0) + 1; return id + '#' + seen[id]; }); };

    function build(snap) {
      const db = snap.db, wb = XLSX.utils.book_new(), tables = DataIO.sheetsFor(db);
      const about = [['WealthTrak backup'], [], ['Saved', Store.fmtWhen(snap.savedAt)], ['Profile', (snap.profile && snap.profile.name) || ''], ['Records', nRec(db)], ['Reporting currency', db.reportingCurrency || ''], [],
        ['Each tab holds one kind of record: Assets, Liabilities, Income, Expenses and your Profile.'],
        ['An account appears once for each dated value. Rows with the same ID are that account’s history.'],
        ['You can edit this file in Excel. To load it back, choose it in WealthTrak under Settings › Backups › Restore from a backup.'],
        ['Keep the ID column and the tab names as they are. WealthTrak checks the file before restoring.']];
      const ws = XLSX.utils.aoa_to_sheet(about); ws['!cols'] = [{ wch: 22 }, { wch: 44 }];
      XLSX.utils.book_append_sheet(wb, ws, 'About');
      Object.entries(tables).forEach(([name, rows]) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), name));
      const prof = Object.entries(db.profile || {}).filter(([, v]) => v == null || typeof v !== 'object').map(([k, v]) => ({ Setting: k, Value: flat(v) }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(prof.length ? prof : [{ Setting: '', Value: '' }]), 'Profile');
      const json = JSON.stringify({ v: 1, snap, rows: tables, prof }), chunks = [];
      for (let i = 0; i < json.length; i += 30000) chunks.push([json.slice(i, i + 30000)]);
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(chunks), '_restore');
      wb.Workbook = { Sheets: wb.SheetNames.map(n => ({ Hidden: n === '_restore' ? 2 : 0 })) };
      return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
    }

    function toSnapshot(wb) {
      const { imported, errors } = DataIO.parseBook(wb);
      if (errors.length) throw new Error('This file can’t be restored:\n' + errors.slice(0, 6).join('\n') + (errors.length > 6 ? `\n…and ${errors.length - 6} more` : ''));
      let base = null;
      if (wb.Sheets._restore) { try { base = JSON.parse(XLSX.utils.sheet_to_json(wb.Sheets._restore, { header: 1 }).map(r => r[0] || '').join('')); } catch (_) { base = null; } }
      const snap = base ? JSON.parse(JSON.stringify(base.snap)) : Store.snapshot(), db = snap.db;
      let edited = 0;
      for (const [k, name] of TABS) {
        const cur = XLSX.utils.sheet_to_json(wb.Sheets[name]), curKeys = keyed(cur);
        const origRows = base ? (base.rows[name] || []) : [], origKeys = keyed(origRows), recs = base ? (base.snap.db[k] || []) : [], recKeys = keyed(recs);
        const orig = {}, rec = {}; origRows.forEach((r, i) => { orig[origKeys[i]] = r; }); recs.forEach((r, i) => { rec[recKeys[i]] = r; });
        db[k] = cur.map((row, i) => {
          const key = curKeys[i], o = orig[key], r = rec[key];
          if (o && r && sameRow(o, row)) return r;
          edited++; return r ? Object.assign({}, r, imported[k][i]) : imported[k][i];
        });
        if (base) edited += origKeys.filter(x => !curKeys.includes(x)).length;   // rows deleted in Excel
      }
      if (wb.Sheets.Profile) {
        const origP = {}; (base ? base.prof : []).forEach(r => { origP[r.Setting] = r.Value; });
        db.profile = db.profile || {};
        XLSX.utils.sheet_to_json(wb.Sheets.Profile).forEach(r => {
          if (!r.Setting) return; const key = String(r.Setting);
          if (base && norm(origP[key]) === norm(r.Value)) return;
          const old = db.profile[key]; let v = r.Value;
          if (typeof old === 'number') v = v === '' || v == null ? null : +v; else if (typeof old === 'boolean') v = /^(true|yes|1)$/i.test(String(v)); else v = v == null ? '' : String(v);
          if (old !== v) { db.profile[key] = v; edited++; }
        });
      }
      return { snap, edited, fromBackup: !!base };
    }

    async function setup() {                    // set or change the backup password
      const old = keyset(); let made = null;
      if (old && !(await Accounts.confirmIdentity('Change your backup password'))) return false;   // backup-guard-v1
      const pw = await BackupCrypto.askPw({ title: old ? 'Change backup password' : 'Set a backup password',
        text: 'Every backup is an Excel file protected with this password. You’ll need it to open a backup in Excel, to restore one, or to move to a new iPhone. It can’t be recovered if you forget it, so keep it somewhere safe.',
        twice: true, cta: old ? 'Change password' : 'Set password',
        check: async (a, b) => { const r = PwCheck.score(a, DB.profile && DB.profile.name); if (!r.ok) return r.msg; if (a !== b) return 'The passwords don’t match.'; made = await XlsxCrypto.makeKeyset(a); return null; } });
      if (!pw || !made) return false;
      localStorage.setItem(KS(), JSON.stringify(made));
      let n = 0; try { n = await PhoneBackup.convertAll(old); } catch (e) { console.error(e); }
      BackupCrypto.toast((old ? 'Backup password changed.' : 'Backup password set.') + (n ? ` ${n} backup${n > 1 ? 's' : ''} updated.` : ''));
      return true;
    }
    const encryptBook = snap => XlsxCrypto.encrypt(build(snap), keyset());

    async function open(bytes) {                // file bytes -> { snap, edited, keyset } (asks for the password when needed)
      let plain = bytes, ks = null;
      if (XlsxCrypto.isProtected(bytes)) {
        let r = null;
        try { r = await XlsxCrypto.decrypt(bytes, { keyset: keyset() }); } catch (e) { if (!e.wrongPassword) throw e; }
        if (!r) {
          const pw = await BackupCrypto.askPw({ title: 'Enter your backup password', text: 'This backup is protected. Enter the backup password from the iPhone that made it.', cta: 'Open backup',
            check: async p => { try { r = await XlsxCrypto.decrypt(bytes, { password: p }); return null; } catch (e) { return e.wrongPassword ? 'That password doesn’t open this file.' : e.message; } } });
          if (pw === null) return null;
        }
        plain = r.bytes; ks = r.keyset;
      }
      const out = toSnapshot(XLSX.read(plain, { type: 'array' }));
      out.keyset = ks; return out;
    }
    async function restoreBytes(bytes, label) {
      try {
        if (!(await Accounts.confirmIdentity('Restore a backup'))) return false;   // backup-guard-v1
        const o = await open(bytes); if (!o) return false;
        if (!confirm(`Restore ${label}?\n\nSaved ${Store.fmtWhen(o.snap.savedAt)} · ${nRec(o.snap.db)} records${o.edited ? ` · includes ${o.edited} change${o.edited > 1 ? 's' : ''} made in Excel` : ''}.\n\nThis replaces the data in WealthTrak. A safety copy of the current data is kept first.`)) return false;
        const pid = o.snap.profile && o.snap.profile.id;
        if (o.keyset && pid && !localStorage.getItem(KS(pid))) localStorage.setItem(KS(pid), JSON.stringify(o.keyset));
        Store.restoreObject(o.snap); return true;
      } catch (e) { alert(plainRestoreError(e)); return false; }
    }
    return { has, keyset, setup, build, encryptBook, open, restoreBytes, toSnapshot };
  })();

  const PhoneBackup = (() => {
    const DIR = 'Backups', KEEP = 8, WEEK = 7 * 86400000, D = 'DOCUMENTS';
    const FS = () => { const C = window.Capacitor; if (C && C.isNativePlatform && C.isNativePlatform()) return (C.Plugins && C.Plugins.Filesystem) || (C.registerPlugin && C.registerPlugin('Filesystem')); return window.__mockFS || window.__wtWebFS || null; };   // web-app-v1: web build keeps backups in IndexedDB
    const key = () => 'wt_m_lastbackup_' + getActiveProfileId();
    const prefix = () => Store.fileName().replace(/\.json$/, '') + '-backup-';
    const p2 = n => String(n).padStart(2, '0');
    const stampT = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`; };
    const path = n => `${DIR}/${n}`;
    async function list() {                 // this profile's backups, newest first
      const fs = FS(); if (!fs) return [];
      let r; try { r = await fs.readdir({ path: DIR, directory: D }); } catch (_) { return []; }
      const pre = prefix();
      return (r.files || []).map(f => typeof f === 'string' ? f : f.name).filter(n => n.startsWith(pre) && /\.(xlsx|json)$/i.test(n)).sort().reverse();
    }
    const writeBytes = (n, bytes) => FS().writeFile({ path: path(n), directory: D, data: XlsxCrypto.b64(bytes), recursive: true });
    const readBytes = async n => XlsxCrypto.ub64((await FS().readFile({ path: path(n), directory: D })).data);
    const readJson = async n => JSON.parse((await FS().readFile({ path: path(n), directory: D, encoding: 'utf8' })).data);
    async function backup(manual) {
      const fs = FS(); if (!fs || !getActiveProfileId()) return null;
      if (!BackupBook.has()) { if (!manual || !(await BackupBook.setup())) return null; }   // no unprotected backups
      const snap = Store.snapshot(), name = prefix() + stampT() + '.xlsx';
      await writeBytes(name, await BackupBook.encryptBook(snap));
      localStorage.setItem(key(), snap.savedAt);
      for (const n of (await list()).slice(KEEP)) { try { await fs.deleteFile({ path: path(n), directory: D }); } catch (_) {} }
      return name;
    }
    let busy = false;
    function auto() {                       // backup-guard-v1: no scheduled backups (Anth); backups run only from Back up now
      return;
      if (busy || !FS() || !getActiveProfileId() || !Store.hasData(DB) || !BackupBook.has()) return;
      const l = localStorage.getItem(key());
      if (l && Date.now() - new Date(l).getTime() < WEEK) return;
      busy = true; backup(false).catch(e => console.error('backup', e)).finally(() => { busy = false; });
    }
    async function restoreJson(o, label) {   // older backups saved before backups became Excel files
      if (!(await Accounts.confirmIdentity('Restore a backup'))) return;   // backup-guard-v1
      o = await BackupCrypto.unwrap(o); if (!o) return;
      if (!o || typeof o !== 'object' || o.app !== 'wealth-tracker' || !(o.db || o.dbs)) { alert('Could not restore: this file isn’t a WealthTrak backup. Your current data hasn’t been changed.'); return; }   // resilience-v1
      if (!confirm(`Restore ${label}?\n\nSaved ${Store.fmtWhen(o.savedAt)} · ${Store.countData(o.db)} records.\n\nThis replaces the data in WealthTrak. A safety copy of the current data is kept first.`)) return;
      Store.restoreObject(o);
    }
    async function restore(n) {
      try { if (/\.xlsx$/i.test(n)) return BackupBook.restoreBytes(await readBytes(n), 'this backup'); await restoreJson(await readJson(n), 'this backup'); }
      catch (e) { alert('Could not restore: ' + e.message); }
    }
    async function describe(n) {
      try {
        if (/\.xlsx$/i.test(n)) return XlsxCrypto.isProtected(await readBytes(n)) ? 'Excel · password protected' : 'Excel · not protected';
        const o = await readJson(n); return BackupCrypto.isSealed(o) ? 'Older backup · protected' : `Older backup · ${Store.countData(o.db)} records · not protected`;
      } catch (_) { return 'Could not read this file'; }
    }
    async function convertAll(oldKs) {       // after setting or changing the password: every backup becomes a protected Excel file
      const fs = FS(); if (!fs) return 0; let n = 0;
      for (const f of await list()) {
        try {
          if (/\.xlsx$/i.test(f)) {
            const b = await readBytes(f); let plain = b;
            if (XlsxCrypto.isProtected(b)) { if (!oldKs) continue; plain = (await XlsxCrypto.decrypt(b, { keyset: oldKs })).bytes; }
            await writeBytes(f, await XlsxCrypto.encrypt(plain, BackupBook.keyset())); n++;
          } else {
            const o = await BackupCrypto.unwrap(await readJson(f)); if (!o || !o.db) continue;
            await writeBytes(f.replace(/\.json$/i, '.xlsx'), await BackupBook.encryptBook(o));
            await fs.deleteFile({ path: path(f), directory: D }); n++;
          }
        } catch (e) { console.error('convert', f, e); }
      }
      return n;
    }
    async function share(name) {             // hand a backup file to the iPhone share sheet (AirDrop, iCloud Drive, Save to Files)
      const C = window.Capacitor, fs = FS(), Sh = C && C.isNativePlatform && C.isNativePlatform() ? ((C.Plugins && C.Plugins.Share) || (C.registerPlugin && C.registerPlugin('Share'))) : window.__mockShare;
      if (fs && !Sh && window.__wtWebShare) return window.__wtWebShare(name, await readBytes(name));   // web-app-v1
      if (!fs || !Sh) return false;
      const u = await fs.getUri({ path: path(name), directory: D });
      try { await Sh.share({ title: 'WealthTrak transfer file', files: [u.uri] }); } catch (e) { if (!/cancel/i.test(e && e.message || '')) throw e; }
      return true;
    }
    const remove = async n => { if (!(await list()).includes(n)) throw new Error('Backup not found.'); await FS().deleteFile({ path: path(n), directory: D }); };
    return { list, backup, auto, restore, restoreJson, describe, convertAll, share, readBytes, remove, native: () => !!FS(), last: () => localStorage.getItem(key()) };
  })();
  window.PhoneBackup = PhoneBackup;
  window.BackupBook = BackupBook;
  // backup-delete-v1
  function askDeleteBackup(name, when) {
    const o = sheet(`<div class="m-sheet-t">Delete this backup?</div>
      <div class="m-sheet-p">The backup from <b>${h(when || name)}</b> will be deleted from this iPhone. This can’t be undone.</div>
      <div class="m-sheet-p">Your data in WealthTrak isn’t affected, and copies you’ve saved elsewhere, such as iCloud Drive, are kept.</div>
      <button class="m-btn m-btn-danger" data-x="go">Delete backup</button>
      <button class="m-btn ghost" data-x="no">Cancel</button>`);
    o.querySelector('[data-x="no"]').onclick = () => o.remove();
    o.querySelector('[data-x="go"]').onclick = async () => {
      o.remove();
      try { await PhoneBackup.remove(name); if (typeof showToast === 'function') showToast('Backup deleted.', 'success', 3000); } catch (e) { alert('Could not delete the backup: ' + e.message); }
      refresh();
    };
  }
  function pickRestore() {                   // Restore from a file chosen in Files (also on a new iPhone's first screen)
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.json';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        if (/\.json$/i.test(f.name)) await PhoneBackup.restoreJson(JSON.parse(await f.text()), `“${f.name}”`);
        else await BackupBook.restoreBytes(new Uint8Array(await f.arrayBuffer()), `“${f.name}”`);
      } catch (e) { alert(plainRestoreError(e)); }
    };
    inp.click();
  }
  window.WTRestorePick = pickRestore;

  // security-page-v1
  const secMeta = () => getProfiles().find(p => p.id === getActiveProfileId()) || {};
  // autolock-v1
  const ALOCK = [[0, 'As soon as I leave the app'], [1, 'After 1 minute'], [5, 'After 5 minutes'], [15, 'After 15 minutes']];   // 15 minutes is the most (Anth)
  const alKey = () => 'wt_m_autolock_' + getActiveProfileId();
  const autoLockMins = () => { const v = localStorage.getItem(alKey()); if (v === null) return 1; const n = +v; return [0, 1, 5, 15].includes(n) ? n : 15; };
  const canLock = () => { const s = secMeta(); return !!(s.auth || s.faceId); };
  const gateUp = () => { const l = $('lock-screen'); return !!(l && l.style.display !== 'none' && l.childElementCount); };
  let alHiddenAt = 0, alTouch = Date.now();
  const autoLock = () => { if (!canLock() || gateUp() || window.__wtBioPrompt) return; try { Accounts.lockNow(); } catch (e) { console.error(e); } };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { alHiddenAt = (gateUp() || window.__wtBioPrompt) ? 0 : Date.now(); return; }
    const mins = autoLockMins();
    if (alHiddenAt && mins >= 0 && Date.now() - alHiddenAt >= mins * 60000) autoLock();
    alHiddenAt = 0; alTouch = Date.now();
  });
  ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(t => document.addEventListener(t, () => { alTouch = Date.now(); }, { capture: true, passive: true }));
  setInterval(() => {
    const mins = autoLockMins(); if (mins < 0 || document.visibilityState !== 'visible' || gateUp()) { alTouch = Date.now(); return; }
    if (Date.now() - alTouch >= Math.max(mins, 5) * 60000) { alTouch = Date.now(); autoLock(); }
  }, 15000);
  window.__wtAutoLock = { autoLockMins, idleCheck: () => autoLock(), setTouch: t => { alTouch = t; }, setHidden: t => { alHiddenAt = t; } };   // for tests

  const WEB = () => !!window.__wtWeb;   // web-app-v1: Safari home-screen build
  SCREENS.security = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Security';
    const s = secMeta();
    return `<div class="m-lbl"><span>Sign-in</span></div>
      <div class="m-grp">${(() => { const au = (getProfiles().find(x => x.id === getActiveProfileId()) || {}).auth; return au
        ? `<button class="m-row" data-act="pwd" data-arg="change"><div class="m-main"><div class="m-n">Change password</div><div class="m-s">The app asks for it when you sign in</div></div>${chev}</button><button class="m-row" data-act="pwd" data-arg="remove"><div class="m-main"><div class="m-n">Remove password</div></div>${chev}</button>`
        : `<button class="m-row" data-act="pwd" data-arg="set"><div class="m-main"><div class="m-n">Set a password</div><div class="m-s">Off: anyone with your iPhone can open WealthTrak</div></div>${chev}</button>`; })()}${WEB() ? '' : (() => { const on = !!(Accounts.faceOn && Accounts.faceOn()); return `<button class="m-row" data-act="faceid"><div class="m-main"><div class="m-n">Unlock with Face ID</div><div class="m-s">Asks for Face ID each time you open WealthTrak</div></div><span class="m-sw${on ? ' on' : ''}" role="switch" aria-checked="${on}"></span></button>`; })()}</div>
      ${WEB() ? '' : '<div class="m-note">With Face ID on, your iPhone passcode also works if a scan fails.</div>'}
      ${s.auth || s.faceId ? `<div class="m-grp"><button class="m-row" data-act="lock"><span class="m-icon" style="background:${C.grey[0]}">${svg('lock', `style="stroke:${C.grey[1]}"`)}</span><div class="m-main"><div class="m-n">Lock now</div></div>${chev}</button></div>
      <div class="m-note">Closes WealthTrak until you sign in again.</div>` : ''}
      <div class="m-lbl"><span>Auto-lock</span></div>
      <div class="m-grp"><label class="m-kv"><span>Lock WealthTrak</span><select class="m-sel" id="m-autolock" aria-label="Auto-lock" ${canLock() ? '' : 'disabled'}>${ALOCK.map(([v, l]) => `<option value="${v}" ${autoLockMins() === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="m-note">${canLock() ? 'WealthTrak locks when you’ve been away from it this long, and after 5 minutes without a tap (or longer, if you pick 15 minutes). Unlock with Face ID or your password.' : (WEB() ? 'Set a password to use auto-lock.' : 'Turn on Face ID or set a password to use auto-lock.')}</div>
      <div class="m-lbl"><span>Privacy</span></div>
      <div class="m-grp"><button class="m-row" data-act="maskdef"><div class="m-main"><div class="m-n">Hide amounts when I sign in</div><div class="m-s">Tap the eye at the top to show or hide them</div></div><span class="m-sw${maskDefault() ? ' on' : ''}" role="switch" aria-checked="${maskDefault()}"></span></button></div>
      <div class="m-note">Blurs amounts so people nearby can’t read them. On by default.</div>   <!-- mask-to-security-v1 -->
      <div class="m-lbl"><span>Where your data is</span></div>
      <div class="m-note" style="margin-top:-4px">${WEB() ? 'Your data is stored only in this web app on this iPhone. Nothing is sent to a server. Your iPhone encrypts it while the phone is locked.' : 'Your data is stored only on this iPhone, inside WealthTrak. Nothing is sent to a server.'}</div>`;
  };

  // backup-crypto-v1: Move to a new iPhone
  SCREENS.move = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Move to a new iPhone';
    return `<div class="m-lbl"><span>On this iPhone</span></div>
      <div class="m-grp"><button class="m-row" data-act="bkmove"><div class="m-main"><div class="m-n">Make a transfer file</div><div class="m-s">${state.mvMsg ? h(state.mvMsg) : BackupBook.has() ? 'An Excel file protected with your backup password' : 'You’ll set a backup password first'}</div></div>${chev}</button></div>
      <div class="m-note">Then send it to your new iPhone with AirDrop, or save it to iCloud Drive. The file is encrypted, so it’s safe to send.</div>
      <div class="m-lbl"><span>On the new iPhone</span></div>
      <div class="m-tip" style="display:flex;flex-direction:column;gap:8px;line-height:1.45">
        <div>1. Install WealthTrak and open it.</div>
        <div>2. On the welcome screen, tap <b>Restore a backup</b> and choose the transfer file.</div>
        <div>3. Enter your backup password. Your data, profile and app password come across.</div>
        <div>4. Turn on Face ID again in More › Security.</div></div>
      <div class="m-note" style="color:var(--m-neg)">Keep your backup password safe. Without it the file can’t be opened, and nobody can recover it for you.</div>`;
  };
  TAB_OF.move = 'more';
  async function moveFile() {
    try {
      if (!(await Accounts.confirmIdentity('Make a transfer file'))) return;   // backup-guard-v1
      const n = await PhoneBackup.backup(true); if (!n) return;
      state.mvMsg = 'Transfer file made'; refresh();
      if (!(await PhoneBackup.share(n))) alert('The transfer file is in the Files app under On My iPhone › WealthTrak › Backups.');
    } catch (e) { alert('Could not make the transfer file: ' + e.message); }
  }

  SCREENS.backups = () => {
    $('m-title').dataset.brand = ''; $('m-title').textContent = 'Restore';
    return `<div class="m-lbl"><span>Backups on this iPhone</span></div>
      <div class="m-grp" id="m-bk-list"><div class="m-row"><div class="m-main"><div class="m-s">Loading…</div></div></div></div>
      <div class="m-note">Newest first. The last 8 backups are kept. Tap the bin to delete one. Restoring replaces the data in this profile, and a safety copy of the current data is kept first.</div>
      <div class="m-grp"><button class="m-row" data-act="bkfile"><div class="m-main"><div class="m-n">Choose a file…</div><div class="m-s">A backup from iCloud Drive or elsewhere in Files</div></div>${chev}</button></div>`;
  };
  AFTER.backups = async () => {
    const el = $('m-bk-list'); if (!el) return;
    const names = await PhoneBackup.list(), rows = [];
    for (const n of names) {
      let sub = '';
      sub = await PhoneBackup.describe(n);
      const m = /(\d{4})-(\d\d)-(\d\d)_(\d\d)(\d\d)/.exec(n);
      const when = m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : n;
      rows.push(`<div class="m-row" style="padding-right:4px"><button class="m-main" data-act="bkrestore" data-arg="${h(n)}" style="background:none;border:0;padding:0;margin:0;text-align:left;color:inherit;font:inherit;cursor:pointer"><div class="m-n">${h(when)}</div><div class="m-s">${h(sub)}</div></button><button data-act="bkdel" data-arg="${h(n)}" data-when="${h(when)}" aria-label="Delete this backup" style="background:none;border:0;padding:10px;margin-left:4px;cursor:pointer;display:flex">${svg('trash', 'style="stroke:var(--m-neg);fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;width:22px;height:22px"')}</button></div>`);
    }
    if ($('m-bk-list')) $('m-bk-list').innerHTML = rows.join('') || `<div class="m-row"><div class="m-main"><div class="m-s">${PhoneBackup.native() ? 'No backups yet. Tap Back up now in Settings.' : 'Backups are saved by the iPhone app.'}</div></div></div>`;
  };

  // themes-v1: chart colours follow the theme accent
  function ACC() { return (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '').trim() || '#0B6E5F'; }
  function ACCA(a) { const h = ACC().replace('#', ''); if (h.length !== 6) return `rgba(11,110,95,${a})`; return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`; }
  // ── look (m-theme-v1): Light, Dark or Match iPhone, the same on every screen ──
  const DARKQ = window.matchMedia('(prefers-color-scheme: dark)');
  function mTheme() { try { return localStorage.getItem('wt_m_theme') || 'system'; } catch (_) { return 'system'; } }
  function gridColor() { return getComputedStyle(root).getPropertyValue('--m-grid').trim() || 'rgba(16,24,40,.06)'; }
  let lookBusy = false;
  function applyLook() {
    if (!root.classList.contains('m')) return;
    const t = mTheme(), dark = t === 'dark' || t === 'aurora' || (t === 'system' && DARKQ.matches);   // themes-v1
    root.classList.toggle('m-steel', t === 'steel'); root.classList.toggle('m-aurora', t === 'aurora');
    lookBusy = true;
    root.classList.toggle('m-dark', dark);
    // The desktop themes are not used on the phone: pin the base light or dark theme so no tint or effect leaks in.
    if (root.getAttribute('data-theme') !== (dark ? 'dark' : 'classic')) root.setAttribute('data-theme', dark ? 'dark' : 'classic');
    root.removeAttribute('data-tint'); root.classList.remove('prv-peek');
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t === 'aurora' ? '#0A0F1F' : t === 'steel' ? '#EDF1F5' : dark ? '#0B0F14' : '#F4F5F7';
    lookBusy = false;
  }
  new MutationObserver(() => { if (!lookBusy && root.classList.contains('m')) applyLook(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-tint'] });
  DARKQ.addEventListener ? DARKQ.addEventListener('change', () => { applyLook(); refresh(); }) : DARKQ.addListener(() => { applyLook(); refresh(); });

  // ── privacy mask (m-privacy-v1): blur amounts so people nearby cannot read them ──
  const EYE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.9 5.2A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.9 9.9 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M3 3l18 18"/></svg>';
  const AMT = /[£$€¥₹]|\b(BHD|AED|SAR|USD|GBP|EUR|CNY|CHF|JPY)\s?[-+]?\d|\d\s?%|\d{1,3}(,\d{3})+/;
  const privOn = () => root.classList.contains('m-priv');
  // m-privacy-default: each sign-in starts from the profile's choice (on unless turned off in Profile)
  const maskDefault = () => !(typeof DB !== 'undefined' && DB && DB.profile && DB.profile.maskDefault === false);
  const lockShown = () => { const l = document.getElementById('lock-screen'); return !!(l && l.childElementCount && l.style.display !== 'none'); };
  let privFor = null;
  function privAtSignIn() { if (lockShown()) { privFor = null; return; } const id = getActiveProfileId(); if (id && privFor !== id) { privFor = id; setPriv(maskDefault()); } }
  function maskScan() {
    if (!root.classList.contains('m-priv')) return;
    document.querySelectorAll('#m-screen, .main, .modal, .modal-overlay').forEach(r => {
      const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, { acceptNode: n => { const p = n.parentElement; return p && !p.closest('.m-amt,.m-nomask,script,style,select,option,textarea,#m-bar,#m-tabs') && AMT.test(n.nodeValue) ? 1 : 3; } });
      const list = []; while (w.nextNode()) list.push(w.currentNode);
      list.forEach(n => { const sp = document.createElement('span'); sp.className = 'm-amt'; n.replaceWith(sp); sp.appendChild(n); });
    });
  }
  let maskQ = false;
  new MutationObserver(() => { if (privFor && lockShown()) privFor = null; else if (!privFor && root.classList.contains('m')) privAtSignIn(); if (maskQ || !root.classList.contains('m-priv')) return; maskQ = true; requestAnimationFrame(() => { maskQ = false; maskScan(); }); })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  function setPriv(on) {
    root.classList.toggle('m-priv', on);
    const b = $('m-priv');
    if (b) { b.innerHTML = on ? EYE_OFF : EYE; b.setAttribute('aria-label', on ? 'Show amounts' : 'Hide amounts'); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    maskScan();
  }

  // ── wiring ─────────────────────────────────────────────
  function apply() {
    const on = MQ.matches;
    root.classList.toggle('m', on);
    if (!on) { root.classList.remove('m-legacy', 'm-dark'); try { if (DB && DB.theme && typeof applyTheme === 'function') applyTheme(DB.theme); } catch (_) {} return; }
    applyLook();
    mount();
    show();
  }
  // Re-render after any save (forms, imports, deletes) so the phone screens stay current.
  const origSave = window.saveDB;
  if (typeof origSave === 'function') {
    window.saveDB = function () { const r = origSave.apply(this, arguments); setTimeout(refresh, 0); return r; };
  }
  // A profile switch or unlock calls navigate('dashboard'): bring the phone back to Home.
  const origNav = window.navigate;
  if (typeof origNav === 'function') {
    window.navigate = function (sec) {
      if (root.classList.contains('m') && HIDDEN.has(sec === 'goals' ? 'budget' : sec)) return;
      const r = origNav.apply(this, arguments);
      if (root.classList.contains('m')) {
        const cur = state.stack[state.stack.length - 1];
        if (sec === 'dashboard' && cur.s === 'legacy') { state.stack = [{ s: 'home' }]; show(); }
        else if (sec !== 'dashboard' && LEGACY_TITLE[sec] && !(cur.s === 'legacy' && cur.sec === sec)) { state.stack.push({ s: 'legacy', sec }); root.classList.add('m-legacy'); $('m-bar').classList.add('on'); $('m-bar').classList.remove('top'); $('m-title').dataset.brand = ''; $('m-title').textContent = LEGACY_TITLE[sec]; brand(true); }
      }
      return r;
    };
  }
  MQ.addEventListener ? MQ.addEventListener('change', apply) : MQ.addListener(apply);
  // ── landscape-v1: turn the phone sideways on a screen with a chart to see just that chart, larger ──
  // The app only rotates when a chart is on screen (the iPhone side is told through the wtOrient handler).
  const Landscape = (() => {
    let allowed = null, overlay = null, big = null, lastPick = null, busy = false;
    const post = on => { try { window.webkit.messageHandlers.wtOrient.postMessage({ landscape: on }); } catch (_) {} };
    const isLand = () => window.innerWidth > window.innerHeight;
    const lockUp = () => { const l = $('lock-screen'); return !!(l && l.style.display !== 'none' && l.childElementCount); };
    const blocked = () => lockUp() || !!document.querySelector('.m-sheet-bg') || !!document.querySelector('.modal-overlay.open, #acct-modal.open');
    const charts = () => [...document.querySelectorAll('#m-screen canvas:not([data-noland]), .main canvas')].filter(c => {
      if (typeof Chart === 'undefined' || !Chart.getChart(c) || c.closest('#m-land')) return false;
      const r = c.getBoundingClientRect(); return r.width > 40 && r.height > 30 && c.offsetParent !== null;
    });
    function pick() {                         // the chart most in view
      let best = null, area = 0; const vh = window.innerHeight, vw = window.innerWidth;
      for (const c of charts()) { const r = c.getBoundingClientRect(); const a = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)) * Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)); if (a > area || !best) { best = c; if (a > area) area = a; } }
      return best;
    }
    function check() {
      if (busy) return;
      if (!isLand()) { if (overlay) close(); const p = pick(); if (p) lastPick = p; }
      const ok = !blocked() && (overlay ? true : charts().length > 0);
      if (ok !== allowed) { allowed = ok; post(ok); }
      if (overlay && blocked()) { close(); allowed = false; post(false); }
    }
    const merge = (a, b) => { const o = Array.isArray(a) ? a.slice() : Object.assign({}, a); for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a && typeof a[k] === 'object' && a[k] && !Array.isArray(a[k]) ? merge(a[k], b[k]) : b[k]; return o; };
    const compact = v => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: (DB && DB.reportingCurrency) || 'GBP', notation: 'compact', maximumFractionDigits: 2 }).format(v); } catch (_) { return v; } };
    function open() {
      const src = (lastPick && lastPick.isConnected && Chart.getChart(lastPick)) ? lastPick : pick();
      const sc = src && Chart.getChart(src); if (!sc) return;
      const cfg = sc.config, type = cfg.type, axes = type === 'line' || type === 'bar';
      const page = ($('m-screen') && ($('m-screen').querySelector('.m-ptitle') || {}).innerText) || '';
      const title = src.getAttribute('aria-label') || 'Chart';
      overlay = document.createElement('div'); overlay.id = 'm-land';
      overlay.innerHTML = `<div class="m-land-hd"><div><div class="m-land-t">${h(title)}</div>${page && page !== title ? `<div class="m-land-s">${h(page)}</div>` : ''}</div><div class="m-land-hint">Turn upright to go back</div></div><div class="m-land-c"><canvas role="img" aria-label="${h(title)}"></canvas></div>`;
      document.body.appendChild(overlay); root.classList.add('m-landscape');
      const data = { labels: cfg.data.labels, datasets: cfg.data.datasets.map(d => Object.assign({}, d, type === 'line' ? { pointRadius: 2.5, pointHoverRadius: 5, borderWidth: 2.5 } : {})) };
      const more = { responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: data.datasets.length > 1 && data.datasets.some(d => d.label), position: 'top', labels: { boxWidth: 12, font: { size: 12 } } }, tooltip: { enabled: true } } };
      if (axes) more.scales = { x: { display: true, grid: { display: false }, ticks: { maxTicksLimit: 14, autoSkip: true, maxRotation: 0, font: { size: 12 } } },
        y: { display: true, grid: { display: true, color: gridColor() }, border: { display: false }, ticks: { maxTicksLimit: 7, font: { size: 12 }, callback: v => compact(v) } } };
      big = new Chart(overlay.querySelector('canvas'), { type, data, options: merge(cfg.options || {}, more) });
    }
    function close() { try { big && big.destroy(); } catch (_) {} big = null; if (overlay) overlay.remove(); overlay = null; root.classList.remove('m-landscape'); }
    function onResize() { busy = true; requestAnimationFrame(() => { busy = false; if (isLand() && !overlay && allowed && !blocked()) open(); else if (!isLand() && overlay) close(); check(); }); }
    window.addEventListener('resize', onResize);
    let q = false; const later = () => { if (q) return; q = true; setTimeout(() => { q = false; check(); }, 150); };
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
    document.addEventListener('scroll', later, { capture: true, passive: true });
    setInterval(check, 1000);
    setTimeout(check, 500);
    return { check, open, close, state: () => ({ allowed, open: !!overlay }) };
  })();
  window.Landscape = Landscape;

  // bignum-v1: shrink headline amounts to fit their box; switch to the short form if even 75% won't fit
  const Fit = (() => {
    const one = el => {
      const txt = el.querySelector('.m-amt') || el;
      if (el.dataset.full == null) el.dataset.full = txt.textContent;
      if (txt.textContent !== el.dataset.full) txt.textContent = el.dataset.full;
      if (!el.dataset.base) el.dataset.base = parseFloat(getComputedStyle(el).fontSize); const base = +el.dataset.base; el.style.fontSize = base + 'px';
      el.style.whiteSpace = 'nowrap'; el.style.overflow = 'hidden';
      let fs = base; while (el.scrollWidth > el.clientWidth + 1 && fs > base * 0.75) { fs -= 1; el.style.fontSize = fs + 'px'; }
      if (el.scrollWidth > el.clientWidth + 1 && el.dataset.short) { txt.textContent = el.dataset.short; el.title = el.dataset.full; fs = base;
        el.style.fontSize = base + 'px'; while (el.scrollWidth > el.clientWidth + 1 && fs > base * 0.6) { fs -= 1; el.style.fontSize = fs + 'px'; } }
    };
    const all = () => document.querySelectorAll('.m-fit').forEach(el => { if (el.offsetParent && el.dataset.fitw !== String(el.clientWidth)) { one(el); el.dataset.fitw = el.clientWidth; } });
    let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(all, 30); };
    new MutationObserver(soon).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', soon); return { all };
  })();
  window.__wtFit = Fit;
  // resilience-v1: app-wide error catcher. Keeps the last 20 problems (inside the encrypted store) to help diagnose.
  function logError(err, where) {
    try { const k = 'wt_m_errlog', a = JSON.parse(localStorage.getItem(k) || '[]');
      a.push({ at: new Date().toISOString(), where: String(where || ''), msg: String((err && (err.message || err.reason)) || err).slice(0, 300), stack: String((err && err.stack) || '').slice(0, 600) });
      localStorage.setItem(k, JSON.stringify(a.slice(-20))); } catch (_) {}
    try { console.error('[WealthTrak]', where, err); } catch (_) {}
  }
  window.__wtLogError = logError;
  addEventListener('error', e => logError(e.error || e.message, 'error ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || '')));
  addEventListener('unhandledrejection', e => logError(e.reason, 'promise'));
  // resilience-v1: saving trouble from the iPhone's encrypted store
  let saveWarned = 0;
  window.__wtSaveFailed = () => { if (Date.now() - saveWarned < 60000) return; saveWarned = Date.now(); logError('encrypted save failed', 'native');
    if (typeof showToast === 'function') showToast('⚠ WealthTrak couldn’t save your latest changes on this iPhone. It will keep trying. If your iPhone is nearly full, free up some space.', 'error', 10000); };
  window.__wtSaveOk = () => { if (saveWarned && typeof showToast === 'function') showToast('Your changes are saved.', 'success', 3000); saveWarned = 0; };
  // resilience-v1: explain why the app started empty
  setTimeout(() => {
    const n = window.__wtNotice; window.__wtNotice = null; if (!n) return;
    alert(n === 'newphone'
      ? 'This iPhone was set up from a backup of another iPhone.\n\nFor your security, WealthTrak’s data stays locked to the iPhone it was made on, so it didn’t come across. To bring your data over, restore a WealthTrak backup: on the first screen tap “Moving from another iPhone? Restore a backup”.'
      : 'WealthTrak couldn’t open its saved data on this iPhone, so it has started fresh. The unreadable copy has been kept.\n\nTo get your data back, restore a WealthTrak backup (on the first screen, or Settings › Backups › Restore).');
  }, 1500);
  window.Mobile = { refresh, go, tab, back, state };
  window.BackupCrypto = BackupCrypto;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();

// backup-xlsx-v1
// backup-guard-v1
// backup-delete-v1
