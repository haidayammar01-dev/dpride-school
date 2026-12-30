{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TERMS = ['First Term', 'Second Term', 'Third Term'];
const F = [['ca1', '1st CA'], ['ca2', '2nd CA'], ['ca3', '3rd CA'], ['exam', 'Exam']];
const STAGES = ['Nothing yet', '1st CA', '1st and 2nd CA', 'All three CAs', 'Full term result'];
const demo = !API, portal = $('#portal');
let token = '', me = null;

async function call(action, data = {}) {
  let r;
  if (demo) r = demoApi({ action, token, ...data });
  else {
    try { r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ action, token, ...data }) })).json(); }
    catch { throw new Error('No connection. Check your internet and try again.'); }
  }
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
const say = (el, t, kind = '') => { el.textContent = t; el.className = 'msg ' + kind; };
// Runs a button's job once, shows progress, and puts any problem in plain words beside it.
async function busy(btn, msg, wait, job) {
  btn.disabled = true; say(msg, wait);
  try { const t = await job(); if (msg.isConnected) say(msg, t || '', 'good'); return true; }
  catch (e) { say(msg, e.message, 'bad'); return false; }
  finally { btn.disabled = false; }
}
const options = (list, cur) => list.map(x => `<option${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('');

/* ---------- Home page ---------- */
$('#pencils').innerHTML = [['Crèche', 'Care and first words', 50], ['Nursery', 'Letters, numbers and play', 130], ['Primary', 'Year 1 to 6', 240]].map(([n, t, h]) =>
  `<div><i style="height:${h}px"></i><svg viewBox="0 0 74 62"><path fill="#2b3494" d="M0 0h74L37 62z"/><path fill="#fff" d="M9 3h56L48 31H26z"/></svg><h3>${n}</h3><p>${t}</p></div>`).join('');
$('#menu').onclick = e => e.target.setAttribute('aria-expanded', $('#nav').classList.toggle('open'));
$('#nav').onclick = () => { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); };
// The newest photos and clips. The preview keeps marked spaces until real ones are added.
const spaces = [['Children in class'], ['The school building'], ['Lunch time'], ['Sports day']];
const pic = (m, w = 900) => m.src || `https://drive.google.com/thumbnail?id=${encodeURIComponent(m.id)}&sz=w${w}`;
let photos = [];
const figure = m => `<figure>${m.kind !== 'video' ? `<img loading="lazy" alt="${esc(m.caption || 'Life at Dpride')}" src="${esc(pic(m))}">` : m.src ? `<video controls playsinline src="${esc(m.src)}"></video>` : `<iframe loading="lazy" title="${esc(m.caption || 'School clip')}" allow="fullscreen" src="https://drive.google.com/file/d/${encodeURIComponent(m.id)}/preview"></iframe>`}${m.caption && m.kind !== 'video' ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;
/* The pictures at the top of the home page change by themselves. */
let turn, at0 = 0, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
function play() {
  clearInterval(turn); const s = $$('#stage .slide'); $('#pause').hidden = s.length < 2; $('#pause').textContent = still ? 'Play' : 'Stop'; $('#pause').setAttribute('aria-label', still ? 'Play the pictures' : 'Stop the pictures');
  if (!still && s.length > 1) turn = setInterval(() => { if (document.hidden) return; const l = $$('#stage .slide'); at0 = (at0 + 1) % l.length; l.forEach((x, i) => x.classList.toggle('on', i === at0)); }, 3500);
}
$('#pause').onclick = () => { still = !still; play(); };
function slides() {
  const pics = photos.filter(m => m.kind === 'image').slice(0, 10), crest = $('#stage .crest');
  $$('#stage .slide:not(.crest)').forEach(x => x.remove());
  $('#pause').insertAdjacentHTML('beforebegin', pics.map(m => `<div class="slide"><img alt="${esc(m.caption || 'Life at Dpride')}" src="${esc(pic(m, 1200))}">${m.caption ? `<p>${esc(m.caption)}${m.about ? `<small>${esc(m.about)}</small>` : ''}</p>` : ''}</div>`).join('') + (demo ? spaces.slice(0, Math.max(0, 3 - pics.length)).map(([t]) => `<div class="slide ph"><b>${t}</b>Your photo plays here</div>`).join('') : ''));
  crest.hidden = pics.length >= 3; crest.classList.toggle('slide', !crest.hidden);
  at0 = 0; $$('#stage .slide').forEach((x, i) => x.classList.toggle('on', !i)); play();
}
function gallery() {
  const groups = {}; photos.forEach(m => (groups[m.caption || 'Around the school'] ||= []).push(m));
  $('#events-photos').innerHTML = Object.entries(groups).map(([n, l]) => `<div class="event"><h2>${esc(n)}</h2><div class="shots">${l.map(m => m.kind === 'video' ? figure({ ...m, caption: '' }) : `<button data-p="${esc(m.id)}" aria-label="Open photo, ${esc(n)}"><img loading="lazy" alt="" src="${esc(pic(m, 700))}">${m.about ? `<span>${esc(m.about)}</span>` : ''}</button>`).join('')}</div></div>`).join('') || '<p>Photos from our events will be here soon.</p>';
  $$('#events-photos [data-p]').forEach(b => b.onclick = () => { const m = photos.find(x => x.id === b.dataset.p); $('#big img').src = pic(m, 1600); $('#big img').alt = m.caption || 'Life at Dpride'; $('#big p').textContent = m.caption; $('#big small').textContent = m.about || ''; $('#big').showModal(); });
}
$('#shut').onclick = () => $('#big').close();
$('#big').onclick = e => { if (e.target.id === 'big') e.target.close(); };
async function album() {
  try { photos = await call('media'); } catch { return; }
  slides(); gallery();
  const clip = photos.find(m => m.kind === 'video'), list = clip ? [clip, ...photos.filter(m => m !== clip)] : photos;
  $('#album').innerHTML = list.slice(0, 5).map(figure).join('') + (demo ? spaces.slice(list.length).map(([t, v]) => `<div class="space">${v ? '<svg viewBox="0 0 60 60" width="64" aria-hidden="true"><circle cx="30" cy="30" r="29" fill="#fff"/><path fill="#e3242b" d="M23 17v26l22-13z"/></svg>' : ''}<b>${t}</b><span>Your ${v ? 'video' : 'photo'} goes here</span></div>`).join('') : '');
}
$$('.demo').forEach(x => x.hidden = !demo);
$('#map').innerHTML = demo ? '<a class="mapcard" href="https://www.google.com/maps/search/?api=1&query=30+Oke+Agbe+Close+Garki+2+Abuja"><b>Open the map</b>30 Oke Agbe Close, Garki 2, Abuja</a>'
  : '<iframe title="Map to the school" loading="lazy" src="https://maps.google.com/maps?q=30%20Oke%20Agbe%20Close%20Garki%202%20Abuja&z=16&output=embed"></iframe>';

/* ---------- Calendar and news ---------- */
const at = d => new Date(d + 'T12:00'), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nice = d => at(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const clock = t => { const [h, m] = t.split(':'); return `${h % 12 || 12}${m === '00' ? '' : ':' + m}${h < 12 ? 'am' : 'pm'}`; };
const span = e => (e.end > e.date ? nice(e.date) + ' to ' + nice(e.end) : nice(e.date)) + (e.time ? ', ' + clock(e.time) : '');
const row = e => `<div class="date"><b>${at(e.date).getDate()}<small>${at(e.date).toLocaleDateString('en-GB', { month: 'short' })}</small></b><div><h3>${esc(e.title)}</h3><p>${esc(span(e))}</p>${e.about ? `<p>${esc(e.about)}</p>` : ''}</div></div>`;
const newsPic = id => { const m = photos.find(p => p.id === id); return m && m.kind === 'image' ? `<img loading="lazy" alt="" src="${esc(pic(m))}">` : ''; };
/* Words the admin can change. What the page was built with is kept as the starting point. */
const words = {}, show = t => esc(t).replace(/&#10;/g, '<br>');
$$('[data-info]').forEach(x => words[x.dataset.info] ??= x.innerText.trim().replace(/\n{2,}/g, '\n'));
$$('[data-info=welcome] p').length && (words.welcome = $$('[data-info=welcome] p').map(p => p.textContent.trim()).join('\n'));
words.offer = $$('#offers div').map(x => x.children[0].textContent + ': ' + x.children[1].textContent).join('\n'); words.phone = '0916 848 7891'; words.email = 'dprideinternationalschool1@gmail.com';
let info = { ...words }, called = [words.phone, '2349168487891'], mailed = words.email;
function fill(v) {
  info = { ...words, ...v };
  $$('[data-info]').forEach(x => { const t = info[x.dataset.info]; x.innerHTML = x.dataset.info === 'welcome' ? t.split('\n').filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('') : show(t); });
  $('#offers').innerHTML = info.offer.split('\n').filter(Boolean).map(l => { const [a, ...b] = l.split(':'); return `<div><h3>${esc(a.trim())}</h3><p>${esc(b.join(':').trim())}</p></div>`; }).join('');
  const n = info.phone.replace(/\D/g, ''), full = /^0\d{10}$/.test(n) ? '234' + n.slice(1) : n;
  $$('a[href^="tel:"], a[href*="wa.me/"]', document.body).forEach(a => { a.href = a.href.replace(called[1], full); });
  $$('.bar, .doors, #contact').forEach(b => { const w = document.createTreeWalker(b, 4); while (w.nextNode()) w.currentNode.data = w.currentNode.data.replace(called[0], info.phone); });
  if (info.email !== mailed) $$('a[href^="mailto:"]').forEach(a => { a.href = 'mailto:' + info.email; a.textContent = info.email; });
  called = [info.phone, full]; mailed = info.email;
}
const waLink = t => `https://wa.me/${called[1]}${t ? '?text=' + encodeURIComponent(t) : ''}`;
let events = [], picked = '', shown = new Date(); shown.setDate(1);
const onDay = d => events.filter(e => e.date <= d && e.end >= d);
const monthName = m => m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
function monthGrid(m, chosen) {
  const y = m.getFullYear(), k = m.getMonth(), days = new Date(y, k + 1, 0).getDate(), pad = (new Date(y, k, 1).getDay() + 6) % 7, today = iso(new Date());
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<i>${d}</i>`).join('') + '<span></span>'.repeat(pad) + Array.from({ length: days }, (_, i) => {
    const d = iso(new Date(y, k, i + 1)), e = onDay(d);
    return `<button type="button" data-d="${d}" aria-pressed="${d === chosen}" aria-label="${esc(nice(d))}${e.length ? ', ' + esc(e.map(x => x.title).join(', ')) : ''}" class="${e.length ? 'on ' + (e[0].type === 'Holiday' ? 'off' : '') : ''}${d === today ? ' now' : ''}">${i + 1}${e.length > 1 ? `<small>${e.length}</small>` : ''}</button>`;
  }).join('');
}
function drawMonth() {
  const y = shown.getFullYear(), m = shown.getMonth(), first = iso(new Date(y, m, 1)), last = iso(new Date(y, m + 1, 0));
  if (picked && (picked < first || picked > last)) picked = '';
  const here = picked ? onDay(picked) : events.filter(e => e.date <= last && e.end >= first);
  $('#month').textContent = monthName(shown);
  $('#inmonth').textContent = picked ? nice(picked) : here.length ? 'This month' : 'Nothing is planned this month yet.';
  $('#monthlist').innerHTML = here.map(row).join('') + (picked ? `${here.length ? '' : '<p>Nothing is planned for this day.</p>'}<button class="quiet" id="allm">Show the whole month</button>` : '');
  $('#grid7').innerHTML = monthGrid(shown, picked);
  $$('#grid7 button').forEach(b => b.onclick = () => { picked = picked === b.dataset.d ? '' : b.dataset.d; drawMonth(); });
  if ($('#allm')) $('#allm').onclick = () => { picked = ''; drawMonth(); };
}
$('#prev').onclick = () => { shown.setMonth(shown.getMonth() - 1); drawMonth(); };
$('#nxt').onclick = () => { shown.setMonth(shown.getMonth() + 1); drawMonth(); };
async function board() {
  await album();
  let news = [], bad = '';
  try { const b = await call('board'); events = b.events; news = b.news; fill(b.info); } catch (e) { bad = `<p>${esc(e.message)}</p>`; }
  const soon = events.filter(e => e.end >= iso(new Date()));
  if (soon.length) { const d = at(soon[0].date), n = new Date(); shown = new Date(Math.max(d, n)); shown.setDate(1); }
  $('#next').innerHTML = soon.slice(0, 3).map(row).join('') || bad || '<p>New dates will appear here soon.</p>';
  const item = n => `<article class="news"><h3>${esc(n.title)}</h3><small>${esc(nice(n.date))}</small>${n.photo ? newsPic(n.photo) : ''}<p>${esc(n.body).replace(/&#10;/g, '<br>')}</p></article>`;
  $('#news1').innerHTML = news.slice(0, 2).map(item).join('') || bad || '<p>School news will appear here.</p>';
  $('#news2').innerHTML = news.map(item).join('') || bad || '<p>School news will appear here.</p>';
  drawMonth();
}
board();

/* ---------- Visit and application forms ---------- */
$$('.enq').forEach(f => {
  const k = f.dataset.kind, ap = k === 'apply', id = n => `${k}-${n}`, inp = (n, l, x = '') => `<div><label for="${id(n)}">${l}</label><input id="${id(n)}" name="${n}" ${x}></div>`;
  f.innerHTML = `<div class="pick">${inp('parent', 'Your name', 'required autocomplete="name" maxlength="80"')}${inp('phone', 'Phone number', 'required type="tel" autocomplete="tel" maxlength="20"')}${inp('child', 'Child’s name', 'required maxlength="80"')}${inp('age', 'Child’s age', 'required maxlength="20"')}
    ${ap ? `<div><label for="${id('class')}">Class</label><select id="${id('class')}" name="class">${options(['Crèche', 'Nursery 1', 'Nursery 2', 'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6', 'Not sure yet'])}</select></div>` : inp('date', 'Day you would like', 'type="date"')}</div>
    <label for="${id('message')}">Anything else? (optional)</label><textarea id="${id('message')}" name="message" maxlength="600"></textarea><input name="website" class="trap" tabindex="-1" autocomplete="off" aria-hidden="true"><button>${ap ? 'Send application' : 'Ask for a visit'}</button><p class="msg" role="status"></p>`;
  f.onsubmit = async e => { e.preventDefault(); if (await busy($('button', f), $('.msg', f), 'Sending…', async () => { await call('enquire', { kind: k, ...Object.fromEntries(new FormData(f)) }); return demo ? 'This is a preview, so it stayed on this page. On the live site it goes to the school.' : 'Thank you. The school has your message and will contact you.'; })) f.reset(); };
});

/* ---------- Which page is showing ---------- */
const pages = { results: resultPage, staff: staffPage };
function route() {
  const h = location.hash.slice(1), p = pages[h], v = $$('[data-view]').find(x => x.dataset.view === h) ? h : 'home';
  $('#site').hidden = !!p; portal.hidden = !p;
  if (p) { p(); return scrollTo(0, 0); }
  portal.innerHTML = ''; $$('[data-view]').forEach(x => x.hidden = x.dataset.view !== v);
  const spot = v === 'home' && h && h !== 'home' && $('#' + CSS.escape(h)); if (spot) spot.scrollIntoView(); else scrollTo(0, 0);
}
addEventListener('hashchange', route);

function askCode(title, text, sample, label, button, job) {
  portal.innerHTML = `<h1>${title}</h1><p>${text}</p>${demo ? `<p class="sample">Preview with made-up names and marks. ${sample}</p>` : ''}
    <form class="ask"><label for="code">${label}</label><input id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" required maxlength="14"><button>${button}</button><p class="msg" role="status"></p></form>`;
  $('form', portal).onsubmit = e => { e.preventDefault(); busy($('button', e.target), $('.msg', e.target), 'Checking…', () => job($('#code').value)); };
}

/* ---------- Parents: results ---------- */
function resultPage() {
  askCode('Check result', 'Type the result code the school gave you. Each child has their own.', 'Try the code <b>SAMPLE22</b>.', 'Result code', 'Show result', async code => showResult(await call('result', { code })));
}
function showResult(r) {
  const head = (cls, extra) => `<div class="who">${r.photo ? `<img src="${esc(r.photo)}" alt="${esc(r.name)}">` : `<span class="face" aria-hidden="true">${esc(r.name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`}<div><h1>${esc(r.name)}</h1><dl>${[['Admission no', r.adm], ['Class', cls], ['Age', r.age === '' ? '' : r.age + ' years'], ['Gender', r.gender], ...extra].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div></div>`;
  if (!r.sessions.length) { portal.innerHTML = head(r.class, []) + '<p style="margin-top:24px">No result has been released yet. Please check again when the school sends a message.</p><button id="back">Check another result</button>'; $('#back').onclick = resultPage; return; }
  let s = r.sessions[0], tab = (s.terms.filter(t => t.stage === 4).at(-1) || s.terms.at(-1)).term;
  const bar = p => `<i class="meter"><u style="width:${Math.max(0, Math.min(100, p))}%"></u></i>`;
  const draw = () => {
    const t = s.terms.find(x => x.term === tab); let body;
    if (t) {
      const full = t.stage === 4, cols = F.filter(([k], i) => t.max[k] && (full || i < t.stage));
      body = `${full ? `<div class="stats"><div><b>${t.average}</b>Average</div><div><b>${t.score}</b>Total score</div><div><b>${t.outOf}</b>Highest possible</div><div><b>${t.place}<small> of ${t.of}</small></b>Class position</div></div>` : `<p class="sample">These are the CA marks so far. The full result comes at the end of term.</p>`}
        <div class="${full && t.remark ? 'split' : ''}"><div><h2 class="sm">Subject results</h2>${t.rows.map(x => { const got = cols.reduce((n, [k]) => n + (+x[k] || 0), 0), top = cols.reduce((n, [k]) => n + t.max[k], 0); return `<div class="subj"><div><h3>${esc(x.subject)}</h3><p>${cols.map(([k, l]) => `${l} <b>${x[k] === '' ? 'n/a' : esc(x[k])}</b>/${t.max[k]}`).join('<span></span>')}</p></div>${full ? `<strong>${x.pct}</strong><em class="g${x.grade}">${x.grade}</em>` : ''}${bar(got / top * 100)}</div>`; }).join('')}</div>
        ${full && t.remark ? `<div class="remark"><h2 class="sm">Teacher’s comment</h2><p>${esc(t.remark)}</p></div>` : ''}</div>`;
    } else body = `<h2 class="sm">Whole year so far</h2><p>The average of each full term.</p><div class="scroll"><table><thead><tr><th>Subject</th>${s.cumTerms.map(x => `<th class="num">${x.split(' ')[0]}</th>`).join('')}<th class="num">Average</th><th class="num">Grade</th></tr></thead>
        <tbody>${s.cumulative.map(x => `<tr><td>${esc(x.subject)}</td>${x.terms.map(v => `<td class="num">${v}</td>`).join('')}<td class="num"><b>${x.avg}</b></td><td class="num grade">${x.grade}</td></tr>`).join('')}</tbody></table></div>`;
    portal.innerHTML = head(t ? t.class : r.class, [['Session', s.session], ['Term', t ? t.term : '']]) +
      `${r.sessions.length > 1 ? `<div class="pick" style="margin-top:20px"><div><label for="ses">Session</label><select id="ses">${options(r.sessions.map(x => x.session), s.session)}</select></div></div>` : ''}
      <div class="tabs" role="tablist">${[...s.terms.map(x => x.term), ...(s.cumulative.length ? ['Whole year'] : [])].map(x => `<button role="tab" aria-selected="${x === tab}">${x}</button>`).join('')}</div>${body}
      <div class="row noprint" style="margin-top:28px">${demo ? '' : '<button id="print">Print result</button>'}<button class="quiet" id="back">Check another result</button></div>`;
    $$('.tabs button').forEach(b => b.onclick = () => { tab = b.textContent; draw(); });
    if ($('#ses')) $('#ses').onchange = e => { s = r.sessions.find(x => x.session === e.target.value); tab = s.terms.at(-1).term; draw(); };
    if ($('#print')) $('#print').onclick = () => print();
    $('#back').onclick = resultPage;
  };
  draw(); scrollTo(0, 0);
}

/* ---------- Staff ---------- */
async function staffPage() {
  if (me) return staffHome();
  askCode('Staff sign in', 'Type the staff code the admin gave you.', 'Teacher: <b>TEACHERDEM</b>. Admin: <b>ADMINDEMO2</b>.', 'Staff code', 'Sign in', async code => {
    token = (await call('login', { code })).token; me = await call('me'); staffHome();
  });
}
let dirty = false, xl;
const excel = () => xl ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.onload = () => ok(XLSX); s.onerror = () => { xl = null; no(new Error('The Excel tool did not load. Check your internet and try again.')); }; document.head.append(s); });
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });
function staffHome(tab) {
  const admin = me.role === 'Admin', tabs = admin ? { Website: websiteTab, Calendar: calendarTab, Scores: scoresTab, Publish: publishTab, 'Pupils and codes': pupilsTab, 'Teacher logins': teachersTab, Messages: messagesTab, Settings: settingsTab } : { Scores: scoresTab, Calendar: calendarTab };
  tab = tab || Object.keys(tabs)[0]; dirty = false;
  portal.innerHTML = `<div class="row" style="justify-content:space-between;align-items:center"><h1 style="margin:0">${esc(me.name)}</h1><button class="quiet" id="out">Sign out</button></div>
    ${`<div class="tabs" role="tablist">${Object.keys(tabs).map(t => `<button role="tab" aria-selected="${t === tab}">${t}</button>`).join('')}</div>`}<div id="pane"></div>`;
  $('#out').onclick = () => { call('logout').catch(() => {}); token = ''; me = null; dirty = false; staffPage(); };
  $$('.tabs button').forEach(b => b.onclick = async () => { if (dirty && !await saveScores()) return; staffHome(b.textContent); });
  tabs[tab]($('#pane'));
}
async function load(el, job) {
  el.innerHTML = '<p class="msg">Loading…</p>';
  try { return await job(); } catch (e) {
    if (/sign in again/.test(e.message)) { me = null; token = ''; staffPage(); say($('.msg', portal), e.message, 'bad'); }
    else say($('.msg', el), e.message, 'bad');
    return null;
  }
}

let saveScores = async () => true;
function scoresTab(pane) {
  let cols, max, cur, seq = 0;
  pane.innerHTML = `<div class="pick three"><div><label for="cl">Class</label><select id="cl">${options(me.classes.map(c => c.name))}</select></div><div><label for="tm">Term</label><select id="tm">${options(TERMS, me.term)}</select></div><div><label for="sb">Subject</label><select id="sb"></select></div></div><div id="grid"></div>
    <details class="box excel"><summary>Use an Excel file for the whole class</summary><p>1. Get the file. It has a page for every subject with the names already in it.<br>2. Fill it in and save it.<br>3. Upload it here. Every subject is saved at once.</p><div class="row"><button id="xget" type="button">Get the Excel file</button><label class="btn up" for="xup">Upload the filled file<input id="xup" type="file" accept=".xlsx,.xls"></label></div><p class="msg" role="status" id="xmsg"></p><div id="xask"></div></details>`;
  const name31 = s => s.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim();
  const here = () => ({ class: $('#cl').value, term: $('#tm').value });
  $('#xget').onclick = e => busy(e.target, $('#xmsg'), 'Preparing the file…', async () => {
    const at = here(), X = await excel(), d = await call('classSheet', at), use = F.filter(([k]) => d.max[k]), wb = X.utils.book_new();
    if (!d.pupils.length) throw new Error('There are no pupils in this class yet.');
    const add = (n, rows, w) => { const ws = X.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 9 }, { wch: 30 }, ...w]; X.utils.book_append_sheet(wb, ws, n); };
    d.subjects.forEach(s => add(name31(s), [['ID', 'Name', ...use.map(([k, l]) => `${l} (${d.max[k]})`)], ...d.pupils.map(p => { const v = d.scores[p.id + '|' + s]; return [p.id, p.name, ...use.map(([k]) => { const x = v && v[F.findIndex(f => f[0] === k)]; return x ? +x : ''; })]; })], use.map(() => ({ wch: 13 }))));
    add('Comments', [['ID', 'Name', 'Teacher’s comment'], ...d.pupils.map(p => [p.id, p.name, d.remarks[p.id] || ''])], [{ wch: 70 }]);
    const file = `${at.class} ${at.term}.xlsx`.replace(/[()]/g, '');
    if (!demo) { X.writeFile(wb, file); return 'Look in your downloads.'; }
    const save = await self.claude?.use?.('downloads'); if (!save) throw new Error('The file can be downloaded on the live site.');
    await save.save({ filename: file, data: new Blob([X.write(wb, { type: 'array', bookType: 'xlsx' })]) }); return 'File ready.';
  });
  $('#xup').onchange = async e => {
    const f = e.target.files[0], at = here(), msg = $('#xmsg'); $('#xask').innerHTML = ''; if (!f) return; let sheets = [], marks = 0;
    const ok = await busy($('#xget'), msg, 'Reading the file…', async () => {
      const X = await excel(), d = await call('classSheet', at), wb = X.read(await f.arrayBuffer()), bad = [], use = F.filter(([k]) => d.max[k]);
      const low = s => String(s).toLowerCase().replace(/\s+/g, ' ').trim(), ids = Object.fromEntries(d.pupils.map(p => [p.id, p.id])), names = Object.fromEntries(d.pupils.map(p => [low(p.name), p.id]));
      wb.SheetNames.forEach(n => {
        const rows = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true }), hd = (rows[0] || []).map(low), rem = low(n) === 'comments', subject = rem ? '*' : d.subjects.find(s => low(name31(s)) === low(n));
        if (!subject) { if (rows.length > 1) bad.push(`The page “${n}” is not a subject in this class`); return; }
        const cId = hd.indexOf('id'), cN = hd.indexOf('name'), col = use.map(([k, l]) => [k, l, hd.findIndex(h => h.startsWith(l.toLowerCase()))]), cR = hd.findIndex(h => h.includes('comment')), out = [];
        rows.slice(1).forEach((r, i) => {
          if (!r.some(x => String(x).trim())) return; const id = ids[String(r[cId]).trim()] || names[low(r[cN])];
          if (!id) { bad.push(`${n}, row ${i + 2}: “${r[cN] || r[cId]}” is not in this class`); return; }
          if (rem) { const t = String(r[cR] || '').trim(); if (t) { out.push({ id, remark: t }); marks++; } return; }
          const was = d.scores[id + '|' + subject] || ['', '', '', ''], o = { id }; let any = false;
          F.forEach(([k], j) => o[k] = was[j]); // an empty box leaves the old mark alone
          col.forEach(([k, l, c]) => { const v = c < 0 ? '' : String(r[c]).trim(); if (v === '') return; if (!/^\d{1,3}(\.\d{1,2})?$/.test(v) || +v > d.max[k]) { bad.push(`${n}, ${r[cN]}: ${l} “${v}” should be a number up to ${d.max[k]}`); return; } o[k] = v; any = true; marks++; });
          if (any) out.push(o);
        });
        if (out.length) sheets.push({ subject, rows: out });
      });
      if (bad.length) throw new Error(`Please fix this in the file and upload it again. ${bad.slice(0, 5).join('. ')}${bad.length > 5 ? `. And ${bad.length - 5} more` : ''}.`);
      if (!marks) throw new Error('There are no marks in that file.');
      return `${marks} marks and comments found for ${at.class}, ${at.term}.`;
    });
    e.target.value = ''; if (!ok) return;
    $('#xask').innerHTML = '<button id="xgo">Save them all</button>';
    $('#xgo').onclick = async b => { if (await busy(b.target, msg, 'Saving. Keep this page open…', async () => { await call('saveAll', { ...at, sheets }); return 'All saved.'; })) { $('#xask').innerHTML = ''; dirty = false; draw(); } };
  };
  const subjects = () => { $('#sb').innerHTML = options(me.classes.find(c => c.name === $('#cl').value).subjects) + '<option value="*">Teacher’s remarks</option>'; };
  const grid = $('#grid');
  async function draw() {
    const n = ++seq; cur = { class: $('#cl').value, term: $('#tm').value, subject: $('#sb').value };
    const d = await load(grid, () => call('sheet', cur)); if (!d || n !== seq) return; max = d.max; cols = F.filter(([k]) => max[k]);
    if (!d.pupils.length) { grid.innerHTML = '<p>There are no pupils in this class yet. The admin can add them under Pupils and codes.</p>'; return; }
    const rem = cur.subject === '*', lock = me.role !== 'Admin' ? d.stage : 0;
    grid.innerHTML = (rem ? '<p>One or two sentences for each child. Parents see it with the full term result.</p>' : `<p>Tap a box and type the mark.${lock ? ' Grey marks are locked, because parents can already see them.' : ''}</p>`) +
      (rem ? d.pupils.map(p => `<div class="kid" data-id="${esc(p.id)}"><b>${esc(p.name)}</b><textarea aria-label="Remark for ${esc(p.name)}" maxlength="400" ${lock === 4 ? 'disabled' : ''}>${esc(p.remark)}</textarea></div>`).join('')
        : `<table class="marks"><thead><tr><th>Name</th>${cols.map(([k, l]) => `<th>${l}<small>/${max[k]}</small></th>`).join('')}<th>Total</th></tr></thead><tbody>${d.pupils.map((p, r) => `<tr class="kid" data-id="${esc(p.id)}"><th scope="row">${esc(p.name)}</th>${cols.map(([k, l], c) => `<td><input id="s${r}-${c}" data-k="${k}" data-r="${r}" data-c="${c}" aria-label="${l} for ${esc(p.name)}" inputmode="decimal" autocomplete="off" value="${esc(p[k])}" ${F.findIndex(f => f[0] === k) < lock ? 'disabled' : ''}></td>`).join('')}<td><output></output></td></tr>`).join('')}</tbody></table>`) +
      `<div class="savebar"><button id="save">Save</button><p class="msg" role="status"></p></div>`;
    const total = kid => { const v = $$('input', kid); if (!v.length) return; v.forEach(i => i.classList.toggle('over', i.value !== '' && !(+i.value >= 0 && +i.value <= max[i.dataset.k]))); $('output', kid).textContent = v.some(i => i.value) ? Math.round(v.reduce((a, i) => a + (+i.value || 0), 0) * 100) / 100 : ''; };
    $$('.kid', grid).forEach(total);
    grid.oninput = e => { dirty = true; say($('.savebar .msg'), 'Not saved yet'); total(e.target.closest('.kid')); };
    grid.onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.r) { e.preventDefault(); const nx = $(`#s${+e.target.dataset.r + 1}-${e.target.dataset.c}`); if (nx) { nx.focus(); nx.select(); } else $('#save').focus(); } };
    grid.onpaste = e => {
      const t = e.clipboardData.getData('text'); if (!e.target.dataset.r || !/[\t\n]/.test(t.trim())) return; e.preventDefault();
      t.replace(/\r/g, '').replace(/\n$/, '').split('\n').forEach((line, i) => line.split('\t').forEach((v, j) => { const b = $(`#s${+e.target.dataset.r + i}-${+e.target.dataset.c + j}`); if (b && !b.disabled) { b.value = v.trim(); total(b.closest('.kid')); } }));
      dirty = true; say($('.savebar .msg'), 'Pasted. Check them, then save.');
    };
    $('#save').onclick = () => saveScores();
  }
  saveScores = () => {
    const at = cur, b = $('#save'); if (!b) { dirty = false; return Promise.resolve(true); }
    const rows = $$('.kid', grid).map(k => at.subject === '*' ? { id: k.dataset.id, remark: $('textarea', k).value } : Object.assign({ id: k.dataset.id }, ...$$('input', k).map(i => ({ [i.dataset.k]: i.value.trim() }))));
    dirty = false;
    return busy(b, $('.savebar .msg'), 'Saving…', async () => { await call('save', { ...at, rows }); return 'Saved'; }).then(ok => { if (!ok) dirty = true; return ok; });
  };
  const change = async e => {
    if (dirty && !await saveScores()) { $('#cl').value = cur.class; $('#tm').value = cur.term; if (e.target.id === 'cl') subjects(); $('#sb').value = cur.subject; return; }
    if (e.target.id === 'cl') subjects(); draw();
  };
  ['#cl', '#tm', '#sb'].forEach(s => $(s).onchange = change);
  subjects(); draw();
}

function publishTab(pane) {
  pane.innerHTML = `<p>Parents see nothing until you publish it here. Each time you publish, a PDF copy for every child goes into Google Drive.</p><div class="pick"><div><label for="tm">Term</label><select id="tm">${options(TERMS, me.term)}</select></div></div><div id="list"></div>`;
  const draw = async () => {
    const term = $('#tm').value, d = await load($('#list'), () => call('overview', { term })); if (!d) return;
    const live = d.filter(c => c.pupils);
    $('#list').innerHTML = live.length ? live.map((c, i) => `<div class="cls"><div><h3>${esc(c.class)}</h3><p>Parents can see: <b>${STAGES[c.stage]}</b></p><p>Marks entered: ${F.map(([k, l], j) => c.max[k] ? `${l} ${c.done[j]}/${c.need}` : '').filter(Boolean).join(', ')}</p></div>
      <div class="row"><select aria-label="What parents of ${esc(c.class)} can see">${STAGES.map((s, j) => j === 3 && !c.max.ca3 || j === 2 && !c.max.ca2 ? '' : `<option value="${j}"${j === (c.stage >= 2 || !c.max.ca2 ? 4 : c.stage + 1) ? ' selected' : ''}>${j ? s : 'Hide everything'}</option>`).join('')}</select><button data-i="${i}">Publish</button></div><p class="msg" role="status"></p></div>`).join('') : '<p>Add your pupils first, under Pupils and codes.</p>';
    $$('#list button').forEach(b => {
      const box = b.closest('.cls'), c = live[b.dataset.i], sel = $('select', box), msg = $('.msg', box); let sure = false;
      const reset = () => { sure = false; b.textContent = sel.value === '0' ? 'Hide' : 'Publish'; say(msg, ''); }; sel.onchange = reset;
      b.onclick = async () => {
        const stage = +sel.value, miss = c.done.slice(0, stage).reduce((n, x) => n + c.need - x, 0);
        if (miss && !sure) { sure = true; b.textContent = 'Publish anyway'; return say(msg, `${miss} marks are still missing. A missing mark counts as zero in the total.`, 'bad'); }
        let note = '';
        if (await busy(b, msg, 'Publishing…', async () => {
          await call('publish', { class: c.class, term, stage }); if (!stage) return 'Hidden from parents';
          say(msg, 'Published. Saving PDF copies to Drive…');
          try { const r = await call('archive', { class: c.class, term }); note = demo ? 'Published. On the live site, PDF copies go to Drive here.' : `Published, and ${r.copies} PDF copies saved to Drive`; }
          catch { note = 'Published. The PDF copies did not finish, so press Publish again later. The marks themselves are safe.'; }
          return note;
        })) { $('p b', box).textContent = STAGES[stage]; c.stage = stage; sure = false; b.textContent = stage ? 'Publish' : 'Hide'; }
      };
    });
  };
  $('#tm').onchange = draw; draw();
}

const site = () => demo ? 'the school website' : location.href.split('#')[0];
const dash = c => c.slice(0, 4) + '-' + c.slice(4);
const sender = (to, text) => `<a class="btn send" href="https://wa.me/${to || ''}?text=${encodeURIComponent(text)}">Send on WhatsApp</a><button class="quiet copy" data-t="${esc(text)}">Copy</button>`;
const copies = el => $$('.copy', el).forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.t); b.textContent = 'Copied'; } catch { b.textContent = 'Could not copy'; } setTimeout(() => b.textContent = 'Copy', 2000); });
const parentText = p => `Good day. This is Dpride International School. To see ${p.name}’s result, open ${site()}, tap Check result and enter this code: ${dash(p.code)}. Please keep the code private.`;
const teacherText = s => `Good day ${s.name}. To enter scores, open ${site()}, tap Staff sign in at the bottom and enter your code: ${s.code}. Your classes: ${s.classes}. Please do not share the code.`;
async function pupilsTab(pane) {
  const d = await load(pane, () => call('pupils')); if (!d) return; const names = me.classes.map(c => c.name);
  pane.innerHTML = `<form class="box"><h3>Add pupils</h3><p style="margin-top:8px">One name on each line. Every child gets a result code by itself. From Excel, you can paste four columns: name, admission number, gender, date of birth.</p><div class="pick"><div><label for="pc">Class</label><select id="pc">${options(names)}</select></div></div><label for="pn">Names</label><textarea id="pn" required></textarea><button style="margin-top:12px">Add pupils</button><p class="msg" role="status"></p></form>
    <div class="pick"><div><label for="find">Find a pupil</label><input id="find" type="search"></div></div>
    <div id="plist">${d.map(p => `<div class="cls" data-id="${esc(p.id)}" data-n="${esc((p.name + ' ' + p.class).toLowerCase())}"><div><h3>${esc(p.name)}</h3><p>${[p.adm, p.gender, p.dob && 'born ' + at(p.dob).toLocaleDateString('en-GB'), p.photo ? 'picture added' : 'no picture yet'].filter(Boolean).map(esc).join(', ')}</p><p>Result code: <span class="code">${esc(p.code.slice(0, 4) + '-' + p.code.slice(4))}</span></p></div><div class="row"><select aria-label="Class for ${esc(p.name)}">${options(names, p.class)}</select><button class="open">Profile</button><button class="quiet" data-do="newCode">New code</button><button class="quiet" data-do="remove">Remove</button></div><div class="row give"><span>Give the code to the parent</span>${sender(p.parent, parentText(p))}</div><p class="msg" role="status"></p></div>`).join('') || '<p>No pupils yet.</p>'}</div>`;
  $('form', pane).onsubmit = async e => { e.preventDefault(); const f = e.target; if (await busy($('button', f), $('.msg', f), 'Adding…', async () => { await call('addPupils', { class: $('#pc').value, names: $('#pn').value }); })) pupilsTab(pane); };
  copies(pane);
  $('#find').oninput = e => $$('#plist .cls').forEach(x => x.hidden = !x.dataset.n.includes(e.target.value.toLowerCase()));
  $$('#plist .cls').forEach(x => {
    const id = x.dataset.id, msg = $('.msg', x);
    $('select', x).onchange = e => busy(e.target, msg, 'Saving…', async () => { await call('editPupil', { id, class: e.target.value }); return 'Moved to ' + e.target.value; });
    $('.open', x).onclick = () => profile(x, d.find(p => p.id === id), () => pupilsTab(pane));
    $$('[data-do]', x).forEach(b => { let sure = false; b.onclick = async () => {
      const rm = b.dataset.do === 'remove';
      if (!sure) { sure = true; b.textContent = rm ? 'Yes, remove' : 'Yes, change it'; return say(msg, rm ? 'Their old results stay in your Drive, but the code will stop working.' : 'The old code will stop working.', 'bad'); }
      await busy(b, msg, 'Saving…', async () => { const p = await call('editPupil', { id, [b.dataset.do]: true }); if (rm) { x.remove(); return; } $('.code', x).textContent = dash(p.code); $('.give', x).innerHTML = '<span>Give the new code to the parent</span>' + sender(p.parent, parentText(p)); copies(x); return 'New code ready'; }); sure = false; if (!rm) b.textContent = 'New code';
    }; });
  });
}

function profile(box, p, again) {
  const old = $('.prof', box); if (old) return old.remove();
  const f = document.createElement('form'); f.className = 'box prof'; const i = p.id;
  f.innerHTML = `<div class="pick"><div><label for="a${i}">Full name</label><input id="a${i}" name="name" required maxlength="80" value="${esc(p.name)}"></div><div><label for="b${i}">Admission number</label><input id="b${i}" name="adm" maxlength="20" value="${esc(p.adm)}"></div><div><label for="c${i}">Date of birth</label><input id="c${i}" name="dob" type="date" value="${esc(p.dob)}"></div><div><label for="d${i}">Gender</label><select id="d${i}" name="gender"><option value=""></option>${options(['Female', 'Male'], p.gender)}</select></div></div>
    <label for="g${i}">Parent’s WhatsApp number (optional)</label><input id="g${i}" name="parent" type="tel" maxlength="20" value="${esc(p.parent || '')}"><div class="row" style="align-items:center;margin-top:8px"><img class="mini" alt="" hidden><label class="choose" for="e${i}" style="flex:1"><span>${p.photo ? 'Change the picture' : 'Add a picture'}</span><input id="e${i}" type="file" accept="image/*"></label></div><p>Only the school and a parent with this child’s code can see the picture.</p><button>Save profile</button><p class="msg" role="status"></p>`;
  box.append(f); const img = $('.mini', f), file = $('input[type=file]', f); let data = '';
  if (p.photo) call('pupilPhoto', { id: p.id }).then(s => { if (s && !data) { img.src = s; img.hidden = false; } }).catch(() => {});
  file.onchange = async () => { if (!file.files[0]) return; try { data = (await shrink(file.files[0], 360, .82, true)).data; img.src = 'data:image/jpeg;base64,' + data; img.hidden = false; say($('.msg', f), ''); } catch (e) { say($('.msg', f), e.message, 'bad'); } };
  f.onsubmit = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(f)); if (await busy($('button', f), $('.msg', f), 'Saving…', async () => { await call('profile', { id: p.id, name: v.name, adm: v.adm, dob: v.dob, gender: v.gender, parent: v.parent, photo: data }); })) again(); };
}
async function teachersTab(pane) {
  const d = await load(pane, () => call('staffList')); if (!d) return;
  pane.innerHTML = `<form class="box"><h3>Create a teacher login</h3><p style="margin-top:8px">Tick the classes they teach. A login code is made for them, and they can only open those classes.</p><label for="tn">Name</label><input id="tn" required><div class="checks" style="margin-top:14px">${me.classes.map((c, i) => `<label><input type="checkbox" id="tc${i}" value="${esc(c.name)}">${esc(c.name)}</label>`).join('')}</div><button>Create login</button><p class="msg" role="status"></p></form>
    ${d.map(s => `<div class="cls"><div><h3>${esc(s.name)}</h3><p>${esc(s.classes)}</p><p>Staff code: <span class="code">${esc(s.code)}</span></p></div>${s.role === 'Admin' ? '' : `<button class="quiet" data-c="${esc(s.code)}">Remove</button><div class="row give"><span>Give the login to the teacher</span>${sender('', teacherText(s))}</div>`}<p class="msg" role="status"></p></div>`).join('')}`;
  $('form', pane).onsubmit = async e => { e.preventDefault(); const f = e.target; if (await busy($('button', f), $('.msg', f), 'Adding…', async () => { await call('addStaff', { name: $('#tn').value, classes: $$('.checks input:checked', f).map(x => x.value) }); })) teachersTab(pane); };
  copies(pane);
  $$('[data-c]', pane).forEach(b => { let sure = false; b.onclick = async () => { if (!sure) { sure = true; b.textContent = 'Yes, remove'; return; } if (await busy(b, $('.msg', b.parentNode), 'Removing…', async () => { await call('removeStaff', { staff: b.dataset.c }); })) teachersTab(pane); }; });
}

// Makes a phone photo small enough to send quickly. Drawing it again also drops hidden details such as the GPS place.
async function shrink(file, size = 1200, quality = .76, square = false) {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url;
  try { await im.decode(); } catch { throw new Error(`“${file.name}” could not be opened. Take a screenshot of it and add that.`); } finally { URL.revokeObjectURL(url); }
  let w = im.naturalWidth, h = im.naturalHeight, x = 0, y = 0;
  if (square) { const m = Math.min(w, h); x = (w - m) / 2; y = (h - m) / 4; w = h = m; } // a little higher than the middle, where faces are
  const k = Math.min(1, size / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, x, y, w, h, 0, 0, c.width, c.height);
  return { type: 'image/jpeg', data: c.toDataURL('image/jpeg', quality).split(',')[1] };
}
async function sendFile(file, caption, about = '') {
  let f;
  if (file.type.startsWith('video/')) {
    if (file.size > 25e6) throw new Error(`“${file.name}” is too big. Use a clip under 25 MB. Sending it to yourself on WhatsApp first makes it smaller.`);
    f = { type: file.type, data: await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(new Error('That clip could not be read.')); r.readAsDataURL(file); }) };
  } else f = await shrink(file);
  return (await call('addPhoto', { ...f, caption, about })).id;
}
let webPart = 'photos';
async function websiteTab(pane, done = '') {
  const parts = { photos: ['Add photos', 'Photos or a short clip'], notes: ['Post a note', 'News for parents'], info: ['Edit info', 'Words, times, phone'] };
  pane.innerHTML = `<div class="tiles">${Object.entries(parts).map(([k, [a, b]]) => `<button data-part="${k}" aria-pressed="${k === webPart}"><b>${a}</b>${b}</button>`).join('')}</div><div id="part"></div>`;
  $$('[data-part]', pane).forEach(b => b.onclick = () => { webPart = b.dataset.part; websiteTab(pane); });
  const el = $('#part'), again = t => websiteTab(pane, t);
  const d = await load(el, async () => ({ ...await call('board'), photos: await call('media') })); if (!d) return;
  ({ photos: photosPart, notes: notesPart, info: infoPart })[webPart](el, d, again);
  if (done) say($('#em', el) || $('.msg', el), done, 'good');
}
const twice = (b, word, job) => { let sure = false; b.onclick = () => { if (!sure) { sure = true; b.textContent = word; return; } job(); }; };
function photosPart(el, d, again) {
  el.innerHTML = `<form class="box"><h3>Add photos or a clip</h3><p style="margin-top:8px">Choose from the phone. You can pick many at once, and each one is made small for you. They play at the top of the home page and go into the gallery. Only use children whose parents have agreed.</p>
      <label class="choose" for="ph"><span id="picked">Choose photos</span><input id="ph" type="file" accept="image/*,video/mp4,video/quicktime" multiple></label>
      <div id="peek" class="peek"></div><label for="cap">Which event is this?</label><input id="cap" required maxlength="90" list="evs" placeholder="For example, Cultural day 2026"><datalist id="evs">${[...new Set(d.photos.map(m => m.caption).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist><label for="abt" style="margin-top:14px">Describe what happened, so parents know</label><textarea id="abt" required maxlength="300" style="min-height:80px" placeholder="What is happening in these photos?"></textarea><button style="margin-top:14px">Put on the website</button><p class="msg" role="status"></p></form>
    <h3>On the website now</h3>${d.photos.length ? `<div class="mine">${d.photos.map(m => `<div>${m.kind === 'video' ? '<span class="clip">Clip</span>' : `<img loading="lazy" alt="${esc(m.caption)}" src="${esc(pic(m, 400))}">`}<small><b>${esc(m.caption || 'Around the school')}</b><br>${esc(m.about || 'No description')}</small><button class="quiet" data-ed="${esc(m.id)}">Change</button><button class="quiet" data-id="${esc(m.id)}">Remove</button></div>`).join('')}</div>` : '<p style="margin-top:10px">No photos yet.</p>'}`;
  const inp = $('#ph'); let left = [];
  inp.onchange = () => { left = [...inp.files]; $('#picked').textContent = left.length ? `${left.length} chosen. Tap to change` : 'Choose photos'; $('#peek').innerHTML = ''; left.slice(0, 12).forEach(f => { if (!f.type.startsWith('image/')) return; const i = new Image(); i.src = URL.createObjectURL(f); i.alt = ''; $('#peek').append(i); }); };
  $('form', el).onsubmit = async e => {
    e.preventDefault(); const f = e.target, msg = $('.msg', f), n = left.length; if (!n) return say(msg, 'Choose at least one photo first.', 'bad');
    const cap = $('#cap').value, abt = $('#abt').value;
    if (await busy($('button', f), msg, 'Sending…', async () => { while (left.length) { say(msg, `Sending ${n - left.length + 1} of ${n}. Keep this page open.`); await sendFile(left[0], cap, abt); left.shift(); } })) { board(); again(`${n} added. ${demo ? 'Open the home page to see how it looks.' : 'A clip can take a few minutes before it plays.'}`); }
    else if (left.length && left.length < n) $('#picked').textContent = `${left.length} still to send`;
  };
  $$('[data-ed]', el).forEach(b => b.onclick = () => {
    $('.edp', el)?.remove(); const m = d.photos.find(x => x.id === b.dataset.ed), f = document.createElement('form'); f.className = 'box edp';
    f.innerHTML = `<label for="ec">Event</label><input id="ec" maxlength="90" list="evs" value="${esc(m.caption)}"><label for="ea" style="margin-top:14px">Description</label><textarea id="ea" maxlength="300">${esc(m.about || '')}</textarea><button style="margin-top:12px">Save</button><p class="msg" role="status"></p>`;
    b.parentNode.append(f); $('#ea').focus();
    f.onsubmit = async e => { e.preventDefault(); if (await busy($('button', f), $('.msg', f), 'Saving…', async () => { await call('editPhoto', { id: m.id, caption: $('#ec').value, about: $('#ea').value }); })) { board(); again('Photo details changed'); } };
  });
  $$('[data-id]', el).forEach(b => twice(b, 'Yes, remove', async () => { if (await busy(b, $('.msg', el), 'Removing…', async () => { await call('removePhoto', { id: b.dataset.id }); })) { board(); again('Removed'); } }));
}
// The school calendar as staff see it. Teachers can add and change; only the admin removes.
async function calendarTab(pane, done = '') {
  const d = await load(pane, () => call('board')); if (!d) return;
  pane.innerHTML = '<div id="part"></div><h3 id="soonh" style="margin:34px 0 0">Coming up</h3><div class="dates" id="soon" style="margin-top:12px"></div>';
  datesPart($('#part'), d, t => calendarTab(pane, t));
  $('#soon').innerHTML = d.events.filter(e => e.end >= iso(new Date())).map(row).join('') || '<p>Nothing is planned yet.</p>';
  if (done) say($('#em'), done, 'good');
}
const listed = (el, from, again, edit) => $$('[data-id]', el).forEach(x => {
  $('.edit', x).onclick = () => { edit(x.dataset.id); $('form', el).scrollIntoView({ block: 'center' }); };
  if (from === 'Events' && me.role !== 'Admin') return $('.rm', x).remove();
  twice($('.rm', x), 'Yes, remove', async () => { if (await busy($('.rm', x), $('.msg', x), 'Removing…', async () => { await call('removeItem', { from, id: x.dataset.id }); })) { board(); again('Removed'); } });
});
const line = (id, h, p) => `<div class="cls" data-id="${esc(id)}"><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div><div class="row"><button class="quiet edit">Change</button><button class="quiet rm">Remove</button></div><p class="msg" role="status"></p></div>`;
let adMonth, adDay = '';
function datesPart(el, d, again) {
  let id = ''; events = d.events; if (!adMonth) { adMonth = new Date(); adMonth.setDate(1); }
  el.innerHTML = `<p>Tap a day to see what is on it or to add something.</p><div class="calhead"><button type="button" id="ap">Back</button><h3 id="am"></h3><button type="button" id="an">Next</button></div><div id="ag" class="grid7"></div><div id="ad" style="margin:20px 0"></div>
    <form class="box" hidden><h3 id="fh"></h3><div class="pick" style="margin-top:14px"><div><label for="et">What is happening</label><input id="et" required maxlength="100"></div><div><label for="ek">Kind</label><select id="ek">${options(['School', 'Holiday', 'Test or exam', 'Sport', 'Event'])}</select></div><div><label for="eh">Time (optional)</label><input id="eh" type="time"></div><div><label for="ed">First day</label><input id="ed" type="date" required></div><div><label for="ee">Last day (if longer)</label><input id="ee" type="date"></div></div><label for="ex">Details (optional)</label><textarea id="ex" maxlength="400" style="min-height:80px"></textarea><button style="margin-top:12px">Save to the calendar</button><p class="msg" role="status"></p></form><p class="msg" role="status" id="em"></p>`;
  const f = $('form', el);
  const open = (day, e) => { id = e ? e.id : ''; $('#fh').textContent = e ? 'Change this' : 'Add to ' + nice(day); $('#et').value = e ? e.title : ''; $('#ek').value = e ? e.type : 'Event'; $('#eh').value = e ? e.time : ''; $('#ed').value = e ? e.date : day; $('#ee').value = e && e.end > e.date ? e.end : ''; $('#ex').value = e ? e.about : ''; f.hidden = false; f.scrollIntoView({ block: 'center' }); $('#et').focus({ preventScroll: true }); };
  const draw = () => {
    $('#am').textContent = monthName(adMonth); $('#ag').innerHTML = monthGrid(adMonth, adDay);
    $$('#ag button').forEach(b => b.onclick = () => { adDay = b.dataset.d; f.hidden = true; draw(); });
    const l = adDay ? onDay(adDay) : [];
    $('#ad').innerHTML = adDay ? `<h3>${esc(nice(adDay))}</h3>${l.map(e => line(e.id, e.title, span(e) + (e.about ? '. ' + e.about : ''))).join('') || '<p style="margin-top:8px">Nothing on this day yet.</p>'}<button type="button" id="addday">Add to this day</button>` : '';
    if (adDay) { $('#addday').onclick = () => open(adDay); listed(el, 'Events', again, i => open(adDay, events.find(x => x.id === i))); }
  };
  $('#ap').onclick = () => { adMonth.setMonth(adMonth.getMonth() - 1); draw(); }; $('#an').onclick = () => { adMonth.setMonth(adMonth.getMonth() + 1); draw(); };
  f.onsubmit = async e => { e.preventDefault(); if (await busy($('button', f), $('.msg', f), 'Saving…', async () => { await call('addEvent', { id, title: $('#et').value, type: $('#ek').value, time: $('#eh').value, about: $('#ex').value, date: $('#ed').value, end: $('#ee').value }); })) { adDay = $('#ed').value; adMonth = at(adDay); adMonth.setDate(1); board(); again('Saved to the calendar'); } };
  draw();
}
function infoPart(el, d, again) {
  const v = { ...words, ...d.info }, one = (k, l) => `<div><label for="i-${k}">${l}</label><input id="i-${k}" data-k="${k}" value="${esc(v[k])}"></div>`, big = (k, l, t, n = 130) => `<label for="i-${k}" style="margin-top:16px">${l}</label>${t ? `<p style="margin-bottom:8px">${t}</p>` : ''}<textarea id="i-${k}" data-k="${k}" style="min-height:${n}px">${esc(v[k])}</textarea>`;
  el.innerHTML = `<form class="box"><h3>Edit the school’s information</h3><p style="margin-top:8px">Change the words and save. The website changes straight away.</p>
    ${big('welcome', 'Welcome message', 'Start a new line for a new paragraph.', 220)}${big('offer', 'What we offer', 'One on each line, like this. School lunch: Children can eat lunch at school.', 260)}${big('notoffer', 'What we do not offer', '', 80)}
    <div class="pick" style="margin-top:18px">${one('monwed', 'Monday to Wednesday')}${one('thu', 'Thursday')}${one('fri', 'Friday')}${one('phone', 'Phone and WhatsApp')}${one('email', 'Email')}${one('address', 'Address')}</div>
    <button>Save the information</button><p class="msg" role="status"></p></form>`;
  $('form', el).onsubmit = async e => { e.preventDefault(); const f = e.target; if (await busy($('button', f), $('.msg', f), 'Saving…', async () => { await call('saveInfo', { info: Object.fromEntries($$('[data-k]', f).map(x => [x.dataset.k, x.value.trim() === words[x.dataset.k] ? '' : x.value])) }); })) { board(); again('Saved. The website has changed.'); } };
}
function notesPart(el, d, again) {
  let id = '';
  el.innerHTML = `<form class="box"><h3 id="fh">Post a note</h3><p style="margin-top:8px">Everyone who opens the website can read it.</p><label for="nt">Heading</label><input id="nt" required maxlength="100"><label for="nb" style="margin-top:14px">Message</label><textarea id="nb" required maxlength="1200"></textarea>
      <label class="choose" for="np"><span id="picked">Add a photo (optional)</span><input id="np" type="file" accept="image/*"></label><button style="margin-top:14px">Post on the website</button><p class="msg" role="status"></p></form>
    <h3>Notes on the website now</h3>${d.news.map(n => line(n.id, n.title, n.body)).join('') || '<p style="margin-top:10px">No notes yet.</p>'}`;
  $('#np').onchange = e => $('#picked').textContent = e.target.files[0] ? 'Photo chosen. Tap to change' : 'Add a photo (optional)';
  let sent = '';
  $('form', el).onsubmit = async e => { e.preventDefault(); const f = e.target, file = $('#np').files[0]; if (await busy($('button', f), $('.msg', f), 'Posting…', async () => { if (file && !sent) sent = await sendFile(file, $('#nt').value.slice(0, 90)); await call('addNews', { id, title: $('#nt').value, body: $('#nb').value, photo: sent }); })) { board(); again(id ? 'Note changed' : 'Posted on the website'); } };
  listed(el, 'News', again, i => { const n = d.news.find(x => x.id === i); id = i; $('#fh').textContent = 'Change this note'; $('#nt').value = n.title; $('#nb').value = n.body; });
}
async function messagesTab(pane) {
  const d = await load(pane, () => call('enquiries')); if (!d) return;
  pane.innerHTML = `<p>Visit requests and applications from the website.</p>${d.map(r => `<div class="cls"><div><h3>${esc(r.kind)}: ${esc(r.child)}, ${esc(r.age)}</h3><p>${esc(r.parent)}, <a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></p><p>${[r.class, r.date && nice(r.date), r.message].filter(Boolean).map(esc).join('. ')}</p><p><small>Sent ${esc(r.at)}</small></p></div>${r.done === 'Yes' ? '<b>Done</b>' : `<button data-id="${esc(r.id)}">Mark as done</button>`}<p class="msg" role="status"></p></div>`).join('') || '<p>No messages yet.</p>'}`;
  $$('[data-id]', pane).forEach(b => b.onclick = async () => { if (await busy(b, $('.msg', b.parentNode), 'Saving…', async () => { await call('enquiryDone', { id: b.dataset.id }); })) messagesTab(pane); });
}

function settingsTab(pane) {
  pane.innerHTML = `<form class="box" id="f1"><h3>This term</h3><div class="pick" style="margin-top:14px"><div><label for="ss">Session</label><input id="ss" value="${esc(me.session)}"></div><div><label for="st">Term</label><select id="st">${options(TERMS, me.term)}</select></div></div>
      <h3>Highest marks</h3><p style="margin-top:8px">For the term above. They must add up to 100. Put 0 for one you do not use, or a number for the 3rd CA to switch it on. Terms already scored keep their own marks.</p><div class="pick">${F.map(([k, l]) => `<div><label for="m-${k}">${l}</label><input id="m-${k}" inputmode="numeric" value="${me.now[k]}"></div>`).join('')}</div><button>Save settings</button><p class="msg" role="status"></p></form>
    <form class="box" id="f2"><h3>Subjects</h3><div class="pick" style="margin-top:14px"><div><label for="sc">Class</label><select id="sc">${options(me.classes.map(c => c.name))}</select></div></div><label for="sl">One subject on each line</label><textarea id="sl" style="min-height:220px"></textarea><button style="margin-top:12px">Save subjects</button><p class="msg" role="status"></p></form>`;
  const fill = () => $('#sl').value = me.classes.find(c => c.name === $('#sc').value).subjects.join('\n'); fill(); $('#sc').onchange = fill;
  const wire = (id, job) => $(id).onsubmit = e => { e.preventDefault(); busy($('button', e.target), $('.msg', e.target), 'Saving…', async () => { await job(); me = await call('me'); return 'Saved'; }); };
  wire('#f1', () => call('saveSettings', { session: $('#ss').value.trim(), term: $('#st').value, ...Object.fromEntries(F.map(([k]) => [k, $('#m-' + k).value])) }));
  wire('#f2', () => call('saveSubjects', { class: $('#sc').value, subjects: $('#sl').value }));
}
route();
}
