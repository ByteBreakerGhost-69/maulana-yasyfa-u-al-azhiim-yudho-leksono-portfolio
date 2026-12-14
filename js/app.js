import { paintSprites } from './pixel.js';
import { audio } from './audio.js';
import { mountTerminal } from './terminal.js';
import { initEasterEgg, fireworks } from './easter.js';
import { createWorld } from './world/world.js';
import { createWorld3D, supports3D } from './world3d/world3d.js';
import { STOPS } from './world/buildings.js';
import { paintInterior } from './world/interior.js';
import { drawWalker } from './world/actors.js';

/* ---------- settings ---------- */
const DEFAULT_LANG = 'en';
const LANGS = ['id', 'en', 'zh'];
const PLACES = STOPS.map((s) => s.id);                 // home, profile, skills, projects, awards, journey, contact
const ICON = { home: 'star', profile: 'cap', skills: 'gem', projects: 'code', awards: 'trophy', journey: 'book', contact: 'mail' };
const ALIAS = { gate: 'home', house: 'profile', tower: 'skills', lab: 'projects', hall: 'awards', library: 'journey', post: 'contact' };
const LEAD = { profile: 'house.lead', skills: 'tower.lead', projects: 'lab.lead', awards: 'hall.lead', journey: 'library.lead', contact: 'post.lead' };
const CAT_ICON = { security: 'shield', ai: 'robot', web3: 'block', ml: 'neuron', research: 'code', creative: 'rocket' };
const LEVELS = ['used', 'learning', 'exploring'];
const BUILDS = [
  { id: 'agents', icon: 'robot', projects: ['ai-multi-agent', 'ai-edu', 'flowise-chatbot', 'voxagent-ai'] },
  { id: 'web', icon: 'window', projects: ['nuswap', 'voxagent-ai', 'ai-cv-analyzer', 'portfolio-v1'] },
  { id: 'ui', icon: 'gem', projects: ['spaceoffice', 'portfolio-v1'], town: true },
  { id: 'auto', icon: 'wrench', projects: ['soc-agent-toolkit'] },
  { id: 'interactive', icon: 'rocket', projects: ['spaceoffice'], town: true }
];

const state = {
  lang: DEFAULT_LANG, i18n: {}, profile: null, projects: [], skills: null,
  skillView: 'tree', skillLevel: null, invCat: 'all', projectCat: 'all',
  dlg: null, room: null, stop: 0, walkId: 0,
  time: document.documentElement.dataset.time === 'night' ? 'night' : 'morning'
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (k) => { const e = state.i18n[k]; return e ? (e[state.lang] || e.en || k) : k; };
const L = (o) => (o ? o[state.lang] || o.en || '' : '');
const fmt = (s, ...a) => a.reduce((acc, v, i) => acc.replace('{' + i + '}', v), s);
const sprite = (name, cls = 's2') => `<canvas class="spr ${cls}" data-sprite="${name}" aria-hidden="true"></canvas>`;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } }
};
const sfx = (n) => audio.sfx(n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

let world = null;

/* ---------- boot ---------- */
async function boot() {
  const fill = (p) => { $('#loader-fill').style.width = p + '%'; };
  fill(12);
  const j = (p) => fetch(p).then((r) => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); });
  try {
    const [i18n, profile, projects, skills] = await Promise.all([j('data/i18n.json'), j('data/profile.json'), j('data/projects.json'), j('data/skills.json')]);
    Object.assign(state, { i18n, profile, projects, skills });
  } catch (err) {
    $('#loader-txt').innerHTML = 'The data files could not be loaded. Open the site through a web server (for example <code>python -m http.server</code>) or on GitHub Pages.';
    console.error(err);
    return;
  }
  state.lang = pickLang();
  fill(45);
  $('#loader-txt').textContent = t('loader.painting');
  await new Promise((r) => setTimeout(r, 40));
  world = makeWorld({ night: state.time === 'night', reduced });
  fill(85);
  audio.setNight(state.time === 'night');
  renderStatic();
  bind();
  layout();
  routeFromHash(true);
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]);
  layout();
  fill(100);
  initEasterEgg(unlockEgg);
  startLoop();
  setTimeout(() => {
    const ld = $('#loader');
    ld.classList.add('out');
    document.documentElement.dataset.ready = '1';
    setTimeout(() => ld.remove(), reduced ? 0 : 900);
    if (!state.room) setTimeout(() => botSay('bot.hello', 6000), reduced ? 100 : 900);
  }, reduced ? 0 : 350);
}

/* the 3D island when the browser has WebGL2; the painted 2D town otherwise (or with ?2d) */
function makeWorld(opts) {
  const cv = $('#world');
  if (supports3D() && !/[?&]2d\b/.test(location.search)) {
    try { const w = createWorld3D(cv, opts); document.documentElement.dataset.world = '3d'; return w; }
    catch (err) { console.warn('3D town unavailable, using the 2D town.', err); }
  }
  const fresh = cv.cloneNode(false);
  cv.replaceWith(fresh);
  document.documentElement.dataset.world = '2d';
  return createWorld(fresh, opts);
}

function pickLang() {
  const saved = store.get('pt-lang');
  if (LANGS.includes(saved)) return saved;
  for (const l of navigator.languages || [navigator.language || '']) {
    const base = String(l).toLowerCase().slice(0, 2);
    if (base === 'in') return 'id';
    if (LANGS.includes(base)) return base;
  }
  return DEFAULT_LANG;
}

/* ---------- static chrome ---------- */
function renderStatic() {
  const html = document.documentElement;
  html.lang = state.lang === 'zh' ? 'zh-CN' : state.lang;
  document.title = t('meta.title');
  $$('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
  $$('[data-i18n-attr]').forEach((n) => n.dataset.i18nAttr.split(';').forEach((pair) => { const [a, k] = pair.split(':'); n.setAttribute(a, t(k)); }));
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === state.lang)));
  const id = state.profile.identity;
  $('#hero-full').textContent = id.restOfName;
  $('#hero-role').textContent = t('hero.role');
  $('#hero-classes').innerHTML = id.classes.map((c) => `<span>${esc(L(c))}</span>`).join('<i aria-hidden="true">◆</i>');
  $('#dock').innerHTML = PLACES.map((p, i) => `<button type="button" class="dock-btn" data-dock="${i}" aria-label="${esc(t('place.' + p + '.name'))}">${sprite(ICON[p], 's2')}<span>${esc(t('nav.' + p))}</span></button>`).join('');
  updateSoundButton();
  updateTimeButton();
  updateStopUI();
  paintSprites();
  if (state.room) renderRoom(state.room);
  if (state.dlg) reopenDialog();
}

function updateStopUI() {
  const i = state.stop, id = PLACES[i];
  $('#hero').classList.toggle('away', i !== 0);
  $('#hero').setAttribute('aria-hidden', String(i !== 0));
  $('#hero').inert = i !== 0;
  const spot = $('#spot');
  spot.hidden = i === 0;
  if (i > 0) {
    $('#spot-ico').dataset.sprite = ICON[id];
    $('#spot-kicker').textContent = fmt(t('spot.stop'), i, PLACES.length - 1) + ' · ' + t('nav.' + id).toUpperCase();
    $('#spot-name').textContent = t('place.' + id + '.name');
    $('#spot-lead').textContent = t('place.' + id + '.lead');
    paintSprites(spot);
    spot.classList.remove('pop'); void spot.offsetWidth; spot.classList.add('pop');
  }
  $('#prev').disabled = i === 0;
  $('#next').disabled = i === PLACES.length - 1;
  $$('[data-dock]').forEach((b) => { if (Number(b.dataset.dock) === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
}

/* ---------- walking between places ---------- */
async function go(i, enter = false) {
  i = clamp(i, 0, PLACES.length - 1);
  const id = ++state.walkId;
  const moved = i !== state.stop;
  state.stop = i;
  updateStopUI();
  if (moved) sfx('step');
  await world.goTo(i);
  if (id !== state.walkId) return;
  redraw();
  if (enter && i > 0) openRoom(PLACES[i]);
  else if (moved) botSay('bot.' + PLACES[i]);
}

/* ---------- interiors ---------- */
const roomDlg = () => $('#room');
let closingFromPop = false;

function openRoom(id, { push = true } = {}) {
  const i = PLACES.indexOf(id);
  if (i < 1) return;
  state.room = id;
  if (state.stop !== i) { state.stop = i; state.walkId++; world.goTo(i, true); updateStopUI(); }
  renderRoom(id);
  const d = roomDlg();
  if (!d.open) { d.showModal(); document.documentElement.classList.add('lock'); sfx('door'); }
  else { const f = $('#room-frame'); f.classList.remove('swap'); void f.offsetWidth; f.classList.add('swap'); sfx('door'); }
  $('#room-body').scrollTop = 0;
  if (push && location.hash.slice(1) !== id) history.pushState({ room: id }, '', '#' + id);
  hideBubble();
}
function closeRoom() { if (roomDlg().open) roomDlg().close(); }

function renderRoom(id) {
  const i = PLACES.indexOf(id);
  $('#room-frame').dataset.room = id;
  $('#room-kicker').textContent = t('room.inside') + ' · ' + t('nav.' + id).toUpperCase();
  $('#room-title').textContent = t('place.' + id + '.name');
  $('#room-lead').textContent = t(LEAD[id]);
  paintInterior($('#room-scene'), id, state.time === 'night');
  const prev = PLACES[i - 1 < 1 ? PLACES.length - 1 : i - 1], next = PLACES[i + 1 > PLACES.length - 1 ? 1 : i + 1];
  $('#room-prev').innerHTML = `◀ <span>${esc(t('nav.' + prev))}</span>`; $('#room-prev').dataset.room = prev;
  $('#room-next').innerHTML = `<span>${esc(t('nav.' + next))}</span> ▶`; $('#room-next').dataset.room = next;
  $('#room-body').innerHTML = RENDER[id]();
  paintSprites($('#room-body'));
  if (id === 'profile') paintPortrait();
  if (id === 'skills') renderSkillView();
  if (id === 'projects') renderCarts();
  if (id === 'contact') mountTerminal($('#term'), { t, L, state, sfx, setLang, setSound, setTime, openProject: (pid) => openProject(pid) });
}

/* --- profile --- */
const RENDER = {
  profile() {
    const { identity: id, education, achievements } = state.profile;
    const skillCount = state.skills.categories.reduce((n, c) => n + c.skills.length, 0);
    const edu = education[0];
    const byId = Object.fromEntries(state.projects.map((p) => [p.id, p]));
    return `
      <div class="profile-grid">
        <article class="panel player">
          <div class="portrait"><canvas id="portrait" width="48" height="48" aria-hidden="true"></canvas><span class="lv">PLAYER 1</span></div>
          <h3 class="panel-title">${esc(t('card.title'))}</h3>
          <dl class="sheet">
            <div><dt>${esc(t('card.name'))}</dt><dd>${esc(id.firstName + ' ' + id.restOfName)}</dd></div>
            <div><dt>${esc(t('card.class'))}</dt><dd><ul class="tags">${id.classes.map((c) => `<li>${esc(L(c))}</li>`).join('')}</ul></dd></div>
            <div><dt>${esc(t('card.home'))}</dt><dd>${esc(L(id.location))}</dd></div>
            <div><dt>${esc(t('card.school'))}</dt><dd>${esc(edu.institution)}<br><span class="dim">${esc(L(edu.period))} · ${esc(L(edu.stream))}</span></dd></div>
          </dl>
        </article>
        <article class="panel story">
          <h3 class="panel-title">${esc(t('card.story'))}</h3>
          <p class="story-short">${esc(L(id.shortBio))}</p>
          <p>${esc(L(id.longBio))}</p>
          <h4 class="sub-h">${esc(t('card.interests'))}</h4>
          <ul class="tags alt">${id.interests.map((c) => `<li>${esc(L(c))}</li>`).join('')}</ul>
          <blockquote class="motto-box"><span class="mb-label">${esc(t('card.motto'))}</span>${esc(L(id.philosophy))}</blockquote>
        </article>
      </div>
      <h3 class="sub-h big">${esc(t('build.title'))}</h3>
      <ul class="builds">
        ${BUILDS.map((b) => `<li class="panel build">
          <div class="build-head">${sprite(b.icon, 's3')}<h4>${esc(t('build.' + b.id))}</h4></div>
          <p>${esc(t('build.' + b.id + '.text'))}</p>
          <ul class="mini">${b.projects.filter((p) => byId[p]).map((p) => `<li><button type="button" data-project="${p}">${esc(byId[p].name)}</button></li>`).join('')}${b.town ? `<li><span class="mini-static">${esc(t('build.this'))}</span></li>` : ''}</ul>
        </li>`).join('')}
      </ul>
      <ul class="stats" aria-label="${esc(t('card.stats'))}">
        <li>${sprite('code', 's3')}<b>${state.projects.length}</b><span>${esc(t('stat.projects'))}</span></li>
        <li>${sprite('gem', 's3')}<b>${state.skills.categories.length}</b><span>${esc(t('stat.groups'))}</span></li>
        <li>${sprite('wrench', 's3')}<b>${skillCount}</b><span>${esc(t('stat.skills'))}</span></li>
        <li>${sprite('trophy', 's3')}<b>${achievements.length}</b><span>${esc(t('stat.awards'))}</span></li>
      </ul>`;
  },

  /* --- skills --- */
  skills() {
    return `
      <div class="toolbar">
        <div class="seg" role="group" aria-label="${esc(t('tower.view'))}">
          <button type="button" data-view="tree" aria-pressed="${state.skillView === 'tree'}">${sprite('stump', 's1')}${esc(t('view.tree'))}</button>
          <button type="button" data-view="inv" aria-pressed="${state.skillView === 'inv'}">${sprite('pkg', 's1')}${esc(t('view.inv'))}</button>
        </div>
        <div class="legend" role="group" aria-label="${esc(t('legend.label'))}">
          ${LEVELS.map((lv) => `<button type="button" class="legend-btn" data-level-filter="${lv}" aria-pressed="${state.skillLevel === lv}"><i class="gem g-${lv}"></i>${esc(t('level.' + lv))}</button>`).join('')}
        </div>
      </div>
      <p class="note-line">${esc(t('tower.note'))}</p>
      <div id="skill-view"></div>`;
  },

  /* --- projects --- */
  projects() {
    const cats = [...new Set(state.projects.map((p) => p.category))];
    const count = (c) => c === 'all' ? state.projects.length : state.projects.filter((p) => p.category === c).length;
    return `
      <div class="chips" role="group" aria-label="${esc(t('filter.label'))}">
        ${['all', ...cats].map((c) => `<button type="button" class="chip" data-filter-cat="${c}" aria-pressed="${state.projectCat === c}">${c === 'all' ? '' : sprite(CAT_ICON[c], 's1')}${esc(c === 'all' ? t('filter.all') : t('cat.' + c))}<b>${count(c)}</b></button>`).join('')}
      </div>
      <ul class="carts" id="carts"></ul>
      <div class="panel legend-panel">
        <h3 class="panel-title">${esc(t('lab.legend'))}</h3>
        <ul class="status-legend">${['published', 'documented', 'developing', 'experimental', 'early', 'earlier'].map((s) => `<li>${badge(s)}<span>${esc(t('status.' + s + '.desc'))}</span></li>`).join('')}</ul>
        <p class="note-line">${esc(t('lab.disclaimer'))}</p>
      </div>`;
  },

  /* --- awards --- */
  awards() {
    const { achievements, identity } = state.profile;
    return `
      <ul class="trophies">
        ${achievements.map((a, i) => `<li class="panel trophy">
          <div class="pedestal">${sprite(a.icon, 's5')}<span class="plinth">${String(i + 1).padStart(2, '0')}</span></div>
          <h3>${esc(L(a.name))}</h3>
          <p class="result">${esc(L(a.result))}</p>
          ${a.note ? `<p class="dim small">${esc(L(a.note))}</p>` : ''}
          ${a.project ? `<button type="button" class="btn btn-small" data-project="${a.project}">${esc(t('hall.viewProject'))}</button>` : ''}
        </li>`).join('')}
      </ul>
      <div class="banner"><span>${esc(t('card.motto'))}</span><b>${esc(L(identity.philosophy))}</b></div>`;
  },

  /* --- journey --- */
  journey() {
    const { journey, paths } = state.profile;
    const byId = Object.fromEntries(state.projects.map((p) => [p.id, p]));
    return `
      <div class="lib-grid">
        <section>
          <h3 class="sub-h big">${esc(t('lib.timeline'))}</h3>
          <ol class="timeline">
            ${journey.map((j, i) => `<li><span class="node">${sprite(j.icon, 's2')}</span><div class="panel"><span class="when">${esc(L(j.when))}</span><h4>${esc(L(j.title))}</h4><p>${esc(L(j.text))}</p></div></li>`).join('')}
          </ol>
        </section>
        <section>
          <h3 class="sub-h big">${esc(t('lib.paths'))}</h3>
          <ul class="paths">
            ${paths.map((p) => `<li class="panel path"><div class="path-head">${sprite(p.icon, 's3')}<h4>${esc(t('path.' + p.id + '.title'))}</h4></div><p>${esc(t('path.' + p.id + '.text'))}</p>
              <ul class="mini">${p.projects.map((id) => byId[id] ? `<li><button type="button" data-project="${id}">${esc(byId[id].name)}</button></li>` : '').join('')}</ul></li>`).join('')}
          </ul>
        </section>
      </div>`;
  },

  /* --- contact --- */
  contact() {
    const l = state.profile.links;
    const items = [
      ['mail', 'Email', l.email, 'mailto:' + l.email],
      ['code', 'GitHub', '@' + state.profile.identity.githubUsername, l.github],
      ['cap', 'LinkedIn', 'Maulana Yasyfa\'u Al Azhiim Yudho Leksono', l.linkedin],
      ['star', 'Instagram', '@liang_zhe_ming', l.instagram],
      ['chat', 'X', '@u53864', l.x]
    ];
    return `
      <div class="post-grid">
        <section class="term" id="term" aria-label="${esc(t('term.title'))}">
          <div class="term-bar"><i></i><i></i><i></i><span>${esc(t('term.title'))}</span></div>
          <div class="term-screen" role="log" aria-live="polite"></div>
          <div class="term-quick">${['help', 'about', 'projects', 'contact'].map((c) => `<button type="button" data-cmd="${c}">${c}</button>`).join('')}</div>
          <form class="term-form" autocomplete="off"><label for="term-input" class="term-prompt">visitor@pixel-town:~$</label><input id="term-input" class="term-input" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${esc(t('term.placeholder'))}"></form>
        </section>
        <div class="post-side">
          <h3 class="sub-h big">${esc(t('contact.title'))}</h3>
          <ul class="contacts">
            ${items.map(([ic, name, handle, href]) => `<li><a class="contact" href="${esc(href)}" ${href.startsWith('http') ? 'target="_blank" rel="noopener noreferrer"' : ''}>${sprite(ic, 's3')}<span><b>${name}</b><small>${esc(handle)}</small></span><i aria-hidden="true">↗</i></a></li>`).join('')}
          </ul>
          <form class="panel mail-form" id="mail-form">
            <h3 class="panel-title">${esc(t('form.title'))}</h3>
            <label>${esc(t('form.name'))}<input name="name" type="text" maxlength="80" required autocomplete="name"></label>
            <label>${esc(t('form.message'))}<textarea name="message" rows="4" maxlength="1500" required></textarea></label>
            <button class="btn btn-primary" type="submit">${esc(t('form.send'))} ✉</button>
            <p class="dim small">${esc(t('form.hint'))}</p>
          </form>
        </div>
      </div>
      <footer class="credits"><p>${esc(t('footer.text'))}</p><p class="dim small">${esc(t('footer.note'))}</p></footer>`;
  }
};

function paintPortrait() {
  const cv = $('#portrait');
  if (!cv) return;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, 48, 48);
  c.save(); c.scale(2, 2);
  drawWalker(c, 12, 2, { dir: 1, night: false, t: 1 });
  c.restore();
}

function renderSkillView() {
  const box = $('#skill-view');
  if (!box) return;
  const cats = state.skills.categories;
  const leaf = (c, ci, s, si, mode) => mode === 'tree'
    ? `<li><button type="button" class="leaf" data-skill="${ci}-${si}" data-level="${s.level}"><i class="gem g-${s.level}"></i><span>${esc(s.name)}</span></button></li>`
    : `<li><button type="button" class="slot" data-skill="${ci}-${si}" data-level="${s.level}">${sprite(c.icon, 's3')}<i class="gem g-${s.level}"></i><span>${esc(s.name)}</span></button></li>`;
  if (state.skillView === 'tree') {
    box.innerHTML = `<div class="tree">
      ${cats.map((c, ci) => `<div class="branch panel">
        <button type="button" class="cat-node" data-cat-toggle="${ci}" aria-expanded="true">${sprite(c.icon, 's2')}<span class="cat-name">${esc(L(c.name))}</span><span class="cat-count">${c.skills.length}</span><span class="chev" aria-hidden="true">▾</span></button>
        <ul class="leaves" id="leaves-${ci}">${c.skills.map((s, si) => leaf(c, ci, s, si, 'tree')).join('')}</ul>
      </div>`).join('')}
    </div>`;
  } else {
    const tabs = [['all', t('inv.all')], ...cats.map((c) => [c.id, L(c.name)])];
    const list = cats.flatMap((c, ci) => (state.invCat === 'all' || state.invCat === c.id) ? c.skills.map((s, si) => leaf(c, ci, s, si, 'inv')) : []);
    box.innerHTML = `<div class="inv">
      <div class="inv-tabs" role="group" aria-label="${esc(t('inv.cat'))}">${tabs.map(([k, label]) => `<button type="button" data-inv-cat="${k}" aria-pressed="${state.invCat === k}">${esc(label)}</button>`).join('')}</div>
      <ul class="inv-grid">${list.join('')}</ul>
    </div>`;
  }
  paintSprites(box);
  applyLevelFilter();
}
function applyLevelFilter() {
  $$('#skill-view [data-level]').forEach((n) => n.classList.toggle('dim', !!state.skillLevel && n.dataset.level !== state.skillLevel));
}

function badge(type) { return `<span class="badge st-${type}">${esc(t('status.' + type))}</span>`; }

function renderCarts() {
  const box = $('#carts');
  if (!box) return;
  box.innerHTML = state.projects.map((p, i) => ({ p, i })).filter(({ p }) => state.projectCat === 'all' || p.category === state.projectCat).map(({ p, i }) => `
    <li><button type="button" class="cart c-${p.category}" data-project="${p.id}">
      <span class="cart-ridge" aria-hidden="true"></span>
      <span class="cart-label">
        <span class="cart-no">${String(i + 1).padStart(2, '0')}${p.featured ? `<span class="feat" title="${esc(t('lab.featured'))}">★</span>` : ''}</span>
        <span class="cart-art">${sprite(p.icon, 's4')}</span>
        <span class="cart-name">${esc(p.name)}</span>
        <span class="cart-cat">${esc(t('cat.' + p.category))}</span>
      </span>
      <span class="cart-foot">${badge(p.statusType)}<span class="cart-go">${esc(t('lab.enter'))} ▶</span></span>
    </button></li>`).join('');
  paintSprites(box);
}

/* ---------- detail dialog ---------- */
const dlg = () => $('#dlg');
let twTimer = null;

function openDialog({ icon, title, sub, body, foot, key }) {
  const d = dlg();
  $('#dlg-ico').dataset.sprite = icon || 'gem';
  $('#dlg-title').textContent = title;
  $('#dlg-sub').innerHTML = sub || '';
  $('#dlg-body').innerHTML = body;
  $('#dlg-foot').innerHTML = foot || '';
  state.dlg = key;
  if (!d.open) { d.showModal(); document.documentElement.classList.add('lock'); sfx('open'); }
  $('#dlg-body').scrollTop = 0;
  paintSprites($('#dlg-box'));
}

function typewriter(node, text) {
  clearInterval(twTimer);
  node.setAttribute('aria-label', text);
  if (reduced) { node.textContent = text; node.classList.add('done'); return; }
  const chars = [...text];
  node.innerHTML = '<span class="on"></span><span class="off" aria-hidden="true"></span>';
  const on = node.firstChild, off = node.lastChild;
  off.textContent = text;
  node.classList.remove('done');
  const per = Math.max(1, Math.ceil(chars.length / 150));
  let i = 0, n = 0;
  const finish = () => { clearInterval(twTimer); node.textContent = text; node.classList.add('done'); };
  node.onclick = finish;
  twTimer = setInterval(() => {
    i = Math.min(chars.length, i + per);
    on.textContent = chars.slice(0, i).join('');
    off.textContent = chars.slice(i).join('');
    if (n++ % 2 === 0) sfx('tick');
    if (i >= chars.length) finish();
  }, 24);
}

function openProject(id) {
  const idx = state.projects.findIndex((p) => p.id === id);
  if (idx < 0) return;
  const p = state.projects[idx];
  const prev = state.projects[(idx - 1 + state.projects.length) % state.projects.length];
  const next = state.projects[(idx + 1) % state.projects.length];
  const body = `
    <p class="tw" id="tw"></p>
    <div class="kv"><span class="k">${esc(t('dlg.status'))}</span><span>${esc(L(p.status))}</span></div>
    ${p.note ? `<div class="callout"><b>${esc(t('dlg.note'))}</b><span>${esc(L(p.note))}</span></div>` : ''}
    <h4 class="sub-h">${esc(t('dlg.tech'))}</h4>
    <ul class="tags">${p.technologies.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <h4 class="sub-h">${esc(t('dlg.highlights'))}</h4>
    <ul class="marks">${(p.highlights[state.lang] || p.highlights.en).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const foot = `
    <div class="nav-pair">
      <button type="button" class="btn btn-small btn-ghost" data-project="${prev.id}" aria-label="${esc(t('dlg.prev'))}: ${esc(prev.name)}">◀ <span>${esc(t('dlg.prev'))}</span></button>
      <button type="button" class="btn btn-small btn-ghost" data-project="${next.id}" aria-label="${esc(t('dlg.next'))}: ${esc(next.name)}"><span>${esc(t('dlg.next'))}</span> ▶</button>
    </div>
    <a class="btn btn-primary" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(t('dlg.github'))} ↗</a>`;
  openDialog({ icon: p.icon, title: p.name, sub: `${badge(p.statusType)}<span class="sub-cat">${esc(t('cat.' + p.category))} · #${String(idx + 1).padStart(2, '0')}</span>`, body, foot, key: { kind: 'project', id } });
  typewriter($('#tw'), L(p.summary));
}

function openSkill(key) {
  const [ci, si] = key.split('-').map(Number);
  const c = state.skills.categories[ci], s = c && c.skills[si];
  if (!s) return;
  const byId = Object.fromEntries(state.projects.map((p) => [p.id, p]));
  const used = (s.projects || []).filter((id) => byId[id]);
  const body = `
    <p class="tw done">${esc(t('level.' + s.level + '.desc'))}</p>
    <div class="kv"><span class="k">${esc(t('skill.group'))}</span><span>${esc(L(c.name))}</span></div>
    ${used.length ? `<h4 class="sub-h">${esc(t('skill.usedIn'))}</h4><ul class="mini">${used.map((id) => `<li><button type="button" data-project="${id}">${esc(byId[id].name)}</button></li>`).join('')}</ul>` : `<p class="dim">${esc(t('skill.none'))}</p>`}
    <p class="dim small">${esc(t('tower.note'))}</p>`;
  openDialog({ icon: c.icon, title: s.name, sub: `<span class="badge lv-${s.level}"><i class="gem g-${s.level}"></i>${esc(t('level.' + s.level))}</span>`, body, foot: `<button type="button" class="btn" data-close>${esc(t('dlg.close'))}</button>`, key: { kind: 'skill', id: key } });
}

function reopenDialog() {
  const k = state.dlg;
  if (!dlg().open || !k) return;
  if (k.kind === 'project') openProject(k.id);
  else if (k.kind === 'skill') openSkill(k.id);
  else if (k.kind === 'egg') showEgg();
}
function showEgg() {
  openDialog({ icon: 'star', title: t('egg.title'), sub: '<span class="badge st-published">+1 UP</span>', body: `<p class="tw done">${esc(t('egg.text'))}</p><p class="dim small">↑ ↑ ↓ ↓ ← → ← → B A</p>`, foot: `<button type="button" class="btn" data-close>${esc(t('dlg.close'))}</button>`, key: { kind: 'egg' } });
}
function unlockEgg() { fireworks(reduced); sfx('secret'); showEgg(); }

/* ---------- language, sound, time ---------- */
function setLang(l) {
  if (!LANGS.includes(l) || l === state.lang) return;
  state.lang = l;
  store.set('pt-lang', l);
  renderStatic();
  sfx('toggle');
}

async function setSound(on) {
  if (on) {
    const ok = await audio.enable();
    if (!ok) { toast(t('sound.unsupported')); return; }
    sfx('toggle');
  } else audio.disable();
  updateSoundButton();
}
function updateSoundButton() {
  const b = $('#sound');
  b.setAttribute('aria-pressed', String(audio.enabled));
  b.classList.toggle('on', audio.enabled);
  $('#sound-txt').textContent = audio.enabled ? t('sound.on') : t('sound.off');
  b.setAttribute('aria-label', t('sound.label') + ': ' + (audio.enabled ? t('sound.on') : t('sound.off')));
}

function setTime(mode) {
  if (mode !== 'night' && mode !== 'morning') return;
  if (mode === state.time) return;
  state.time = mode;
  const night = mode === 'night';
  store.set('pt-time', mode);
  document.documentElement.dataset.time = mode;
  $('meta[name="theme-color"]').content = night ? '#05071a' : '#3d9ce8';
  world.setNight(night);
  audio.setNight(night);
  sfx(night ? 'dusk' : 'dawn');
  updateTimeButton();
  if (state.room) paintInterior($('#room-scene'), state.room, night);
  if (state.room) toast(t(night ? 'time.toNight' : 'time.toMorning'));
  else botSay(night ? 'bot.night' : 'bot.morning');
  redraw();
}
function updateTimeButton() {
  const b = $('#time'), night = state.time === 'night';
  b.setAttribute('aria-pressed', String(night));
  b.setAttribute('aria-label', t(night ? 'time.goMorning' : 'time.goNight'));
  b.title = t(night ? 'time.goMorning' : 'time.goNight');
  $('#time-ico').dataset.sprite = night ? 'moon' : 'sun';
  $('#time-txt').textContent = t(night ? 'time.night' : 'time.morning');
  paintSprites(b);
}

let toastTimer = null;
function toast(msg) {
  const n = $('#toast'); n.textContent = msg; n.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove('show'), 2600);
}

/* ---------- Byte's speech bubble ---------- */
let bubbleTimer = null, bubbleOn = false;
function botSay(key, ms = 4200) {
  const b = $('#bubble');
  b.textContent = t(key);
  b.classList.add('show'); bubbleOn = true;
  placeBubble();
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(hideBubble, ms);
}
function hideBubble() { $('#bubble').classList.remove('show'); bubbleOn = false; }
function placeBubble() {
  if (!bubbleOn || !world) return;
  const b = $('#bubble'), cv = $('#world').getBoundingClientRect(), p = world.botScreen();
  const w = b.offsetWidth, h = b.offsetHeight;
  const x = clamp(cv.left + p.x - w * 0.3, 8, innerWidth - w - 8);
  const y = Math.max(70, cv.top + p.y - h - 10);
  b.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  b.style.setProperty('--tail', Math.round(clamp(cv.left + p.x - x, 14, w - 14)) + 'px');
}

/* ---------- events ---------- */
function bind() {
  document.addEventListener('click', (e) => {
    const q = (s) => e.target.closest(s);
    let el;
    if ((el = q('[data-lang]'))) return setLang(el.dataset.lang);
    if (q('#sound')) return setSound(!audio.enabled);
    if (q('#time')) return setTime(state.time === 'night' ? 'morning' : 'night');
    if (q('#brand')) { e.preventDefault(); if (state.room) closeRoom(); return go(0); }
    if (q('#explore')) { sfx('start'); return go(1); }
    if (q('#spot-enter')) return openRoom(PLACES[state.stop]);
    if (q('#prev')) return go(state.stop - 1);
    if (q('#next')) return go(state.stop + 1);
    if ((el = q('[data-dock]'))) { const i = Number(el.dataset.dock); sfx('click'); return go(i, i > 0); }
    if ((el = q('[data-go]'))) { sfx('click'); return go(PLACES.indexOf(el.dataset.go), !!el.dataset.enter); }
    if (q('#room-x') || q('#room-out')) return closeRoom();
    if ((el = q('#room-prev, #room-next'))) {
      const to = el.dataset.room;
      openRoom(to, { push: false });
      history.replaceState(history.state && history.state.room ? { room: to } : null, '', '#' + to);
      return;
    }
    if ((el = q('[data-project]'))) { sfx('click'); return openProject(el.dataset.project); }
    if ((el = q('[data-skill]'))) { sfx('click'); return openSkill(el.dataset.skill); }
    if ((el = q('[data-filter-cat]'))) { state.projectCat = el.dataset.filterCat; $$('[data-filter-cat]').forEach((b) => b.setAttribute('aria-pressed', String(b === el))); renderCarts(); return sfx('click'); }
    if ((el = q('[data-view]'))) { state.skillView = el.dataset.view; $$('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b === el))); renderSkillView(); return sfx('click'); }
    if ((el = q('[data-level-filter]'))) { state.skillLevel = state.skillLevel === el.dataset.levelFilter ? null : el.dataset.levelFilter; $$('[data-level-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.levelFilter === state.skillLevel))); applyLevelFilter(); return sfx('click'); }
    if ((el = q('[data-inv-cat]'))) { state.invCat = el.dataset.invCat; renderSkillView(); return sfx('click'); }
    if ((el = q('[data-cat-toggle]'))) { const open = el.getAttribute('aria-expanded') !== 'true'; el.setAttribute('aria-expanded', String(open)); $('#leaves-' + el.dataset.catToggle).hidden = !open; return sfx('click'); }
    if (q('[data-close]') || q('#dlg-x')) return dlg().close();
    if (e.target === dlg()) return dlg().close();
    if (e.target === roomDlg()) return closeRoom();
    if (q('a, button')) sfx('click');
  });

  dlg().addEventListener('close', () => { clearInterval(twTimer); state.dlg = null; if (!roomDlg().open) document.documentElement.classList.remove('lock'); sfx('close'); });
  roomDlg().addEventListener('close', () => {
    state.room = null;
    document.documentElement.classList.remove('lock');
    sfx('close');
    if (!closingFromPop) {
      if (history.state && history.state.room) history.back();
      else if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    }
    closingFromPop = false;
    redraw();
  });
  addEventListener('popstate', () => {
    const id = parseHash();
    if (id && id !== 'home') { openRoom(id, { push: false }); }
    else if (roomDlg().open) { closingFromPop = true; roomDlg().close(); }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'mail-form') return;
    e.preventDefault();
    const f = new FormData(e.target);
    const subject = encodeURIComponent('Hello from ' + String(f.get('name')).slice(0, 80));
    const body = encodeURIComponent(String(f.get('message')) + '\n\n— ' + String(f.get('name')));
    toast(t('form.opening'));
    window.location.href = `mailto:${state.profile.links.email}?subject=${subject}&body=${body}`;
  });

  document.addEventListener('keydown', (e) => {
    if (dlg().open || roomDlg().open) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(state.stop + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(state.stop - 1); }
    else if ((e.key === 'Enter' || e.key === 'ArrowUp') && (e.target === document.body || e.target.id === 'world') && state.stop > 0) { e.preventDefault(); openRoom(PLACES[state.stop]); }
  });

  /* touch & mouse on the world */
  const cv = $('#world');
  let down = null;
  cv.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
  cv.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { go(state.stop + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) poke(e);
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const h = probe(e);
    cv.style.cursor = h ? 'pointer' : '';
    world.setHover(h && h.type === 'stop' ? h.index : -1);
    if (reduced) redraw();
  });
  cv.addEventListener('pointerleave', () => { world.setHover(-1); if (reduced) redraw(); });

  new ResizeObserver(layout).observe($('#main'));
  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) redraw(); });
}

function probe(e) {
  const r = $('#world').getBoundingClientRect();
  return world.hit(e.clientX - r.left, e.clientY - r.top);
}
function poke(e) {
  const h = probe(e);
  if (!h) return;
  if (h.type === 'stop') { sfx('click'); return h.index === state.stop && h.index > 0 ? openRoom(PLACES[h.index]) : go(h.index, h.index > 0); }
  if (h.type === 'sky') return setTime(state.time === 'night' ? 'morning' : 'night');
  if (h.type === 'cat') { sfx('meow'); return botSay('bot.cat', 2600); }
  if (h.type === 'sea') { sfx('splash'); return botSay('bot.sea', 2600); }
  if (h.type === 'bot') { sfx('secret'); return botSay('bot.poke', 2400); }
  if (h.type === 'walker') { sfx('hover'); return botSay('bot.walker', 2600); }
}

function parseHash() {
  const h = decodeURIComponent(location.hash.slice(1)).toLowerCase();
  const id = ALIAS[h] || h;
  return PLACES.includes(id) ? id : null;
}
function routeFromHash(first) {
  const id = parseHash();
  if (!id) return;
  const i = PLACES.indexOf(id);
  state.stop = i;
  world.goTo(i, true);
  updateStopUI();
  if (i > 0) { history.replaceState(first ? null : history.state, '', '#' + id); openRoom(id, { push: false }); }
}

/* ---------- drawing loop ---------- */
function layout() {
  if (!world) return;
  const m = $('#main'), dock = $('#dock');
  world.layout(m.clientWidth, m.clientHeight, dock.offsetHeight);
  redraw();
}
function redraw() { if (world) { world.frame(performance.now()); placeBubble(); } }

function startLoop() {
  if (reduced) { redraw(); return; }
  let last = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const covered = roomDlg().open && !world.busy && innerWidth < 760;
    if (covered) return;
    if (now - last < (world.is3D ? (world.busy ? 15 : 31) : (world.busy ? 30 : 40))) return;
    last = now;
    world.frame(now);
    placeBubble();
  };
  requestAnimationFrame(loop);
}

boot();
