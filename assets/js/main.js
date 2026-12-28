import { GROUPS, NODES, LINKS, ME } from './data.js';

const root = document.documentElement;
root.classList.add('js');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

$('#year').textContent = new Date().getFullYear();

let cluster = null;
const isLight = () => root.dataset.theme === 'light';
const groupById = new Map(GROUPS.map((g) => [g.id, g]));
const colorFor = (g) => (isLight() ? g.light : g.dark);

// ---------- graph info (works with or without WebGL) ----------
const info = new Map();
info.set('me', { ...ME, kind: 'me' });
GROUPS.forEach((g) => info.set(`g:${g.id}`, { id: `g:${g.id}`, label: g.label, info: g.info, group: g.id, kind: 'hub' }));
NODES.forEach((n) => info.set(n.id, { ...n, kind: 'leaf' }));
const neighbours = new Map([...info.keys()].map((k) => [k, new Set()]));
const link = (a, b) => { neighbours.get(a)?.add(b); neighbours.get(b)?.add(a); };
GROUPS.forEach((g) => link('me', `g:${g.id}`));
NODES.forEach((n) => link(`g:${n.group}`, n.id));
LINKS.forEach(([a, b]) => link(a, b));

function describe(id) {
  const n = info.get(id);
  const g = n.group ? groupById.get(n.group) : null;
  return {
    ...n,
    groupLabel: n.kind === 'hub' ? 'area' : g ? g.label : 'centre',
    color: g ? colorFor(g) : 'var(--accent)',
    related: [...neighbours.get(id)].filter((k) => k !== 'me').map((k) => ({ id: k, label: info.get(k).label })),
  };
}

// ---------- chips + skills ----------
const chips = $('#group-chips');
const skills = $('#skills-list');
function paintColors() {
  $$('[data-group-color]').forEach((el) => el.style.setProperty('--c', colorFor(groupById.get(el.dataset.groupColor))));
  const panel = $('#panel');
  if (!panel.hidden && panel.dataset.node) panel.style.setProperty('--c', describe(panel.dataset.node).color);
}
GROUPS.forEach((g) => {
  const li = document.createElement('li');
  li.innerHTML = `<button type="button" class="chip" data-group-color="${g.id}" data-open="g:${g.id}" aria-pressed="false">${g.label}</button>`;
  chips.appendChild(li);

  const box = document.createElement('div');
  box.className = 'skill-group reveal';
  box.dataset.groupColor = g.id;
  const items = NODES.filter((n) => n.group === g.id)
    .map((n) => `<li><button type="button" class="skill" data-open="${n.id}" aria-pressed="false">${n.label}</button></li>`).join('');
  box.innerHTML = `<h3><button type="button" data-open="g:${g.id}">${g.label}</button></h3><ul>${items}</ul>`;
  skills.appendChild(box);
});
paintColors();

// ---------- detail panel ----------
const panel = $('#panel');
let lastTrigger = null;
function openPanel(id, trigger) {
  const d = describe(id);
  panel.dataset.node = id;
  panel.style.setProperty('--c', d.color);
  $('#panel-group').textContent = d.groupLabel;
  $('#panel-title').textContent = d.label;
  $('#panel-info').textContent = d.info;
  const linkEl = $('#panel-link');
  linkEl.textContent = '';
  if (d.link) {
    const a = document.createElement('a');
    a.href = d.link; a.target = '_blank'; a.rel = 'noopener';
    a.textContent = 'Open project ↗';
    linkEl.appendChild(a);
  }
  const rel = $('#panel-related');
  rel.textContent = '';
  d.related.forEach((r) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.open = r.id; b.textContent = r.label;
    li.appendChild(b); rel.appendChild(li);
  });
  if (trigger && !panel.contains(trigger)) lastTrigger = trigger;
  panel.hidden = false;
  $('#panel-title').focus({ preventScroll: true });
  $$('[data-open][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.open === id)));
  cluster?.select(id);
}
function closePanel() {
  if (panel.hidden) return;
  panel.hidden = true;
  delete panel.dataset.node;
  $$('[data-open][aria-pressed]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  cluster?.clearSelection();
  lastTrigger?.focus({ preventScroll: true });
  lastTrigger = null;
}
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-open]');
  if (t) { openPanel(t.dataset.open, t); return; }
  if (!panel.hidden && !panel.contains(e.target) && e.target.id !== 'cluster') closePanel();
});
$('.panel__close').addEventListener('click', closePanel);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });

// ---------- theme ----------
$('.theme-toggle').addEventListener('click', () => {
  const next = isLight() ? 'dark' : 'light';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* private mode */ }
  paintColors();
  cluster?.applyTheme();
});

// ---------- scroll state, section focus, nav ----------
const hero = $('[data-hero]');
let sectionFocus = null;
let scrolled = false;
const desktop = window.matchMedia('(min-width: 701px)');
function updateShift() {
  if (!cluster) return;
  const wide = window.innerWidth > 1200;
  if (desktop.matches) cluster.setShift(scrolled ? (wide ? 11 : 9) : (wide ? 7 : 8));
  else cluster.setShift(0, scrolled ? 0 : 9);
  cluster.setInteractive(!scrolled);
}
function onScroll() {
  const s = window.scrollY > hero.offsetHeight * 0.55;
  if (s !== scrolled) {
    scrolled = s;
    document.body.classList.toggle('is-scrolled', s);
    updateShift();
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', updateShift);
desktop.addEventListener('change', updateShift);
onScroll();

const navLinks = new Map($$('.nav a').map((a) => [a.getAttribute('href').slice(1), a]));
const sectionObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    sectionFocus = e.target.dataset.focus || null;
    cluster?.setFocus(sectionFocus);
    navLinks.forEach((a, id) => a.classList.toggle('is-active', id === e.target.id));
  }
}, { rootMargin: '-45% 0px -50% 0px' });
$$('main > section').forEach((s) => sectionObserver.observe(s));

$$('.metric[data-group]').forEach((m) => {
  m.addEventListener('mouseenter', () => cluster?.setFocus(m.dataset.group));
  m.addEventListener('mouseleave', () => cluster?.setFocus(sectionFocus));
});

// ---------- reveal + count-up ----------
function countUp(el) {
  const end = Number(el.dataset.count);
  if (reducedMotion) { el.textContent = end; return; }
  const t0 = performance.now();
  const dur = 1400;
  const step = (now) => {
    const p = Math.min((now - t0) / dur, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const revealObserver = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    $$('[data-count]', e.target).forEach(countUp);
    revealObserver.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 3) * 80}ms`;
  revealObserver.observe(el);
});

// ---------- 3D cluster (lazy, after first paint) ----------
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
async function startCluster() {
  if (!webglAvailable()) { document.body.classList.add('no-webgl'); return; }
  try {
    const { createCluster } = await import('./cluster.js');
    cluster = createCluster({
      canvas: $('#cluster'),
      labelLayer: $('#labels'),
      reducedMotion,
      onSelect: (n) => openPanel(n.id),
    });
    updateShift();
    cluster.setFocus(sectionFocus);
    if (!panel.hidden && panel.dataset.node) cluster.select(panel.dataset.node);
  } catch (err) {
    console.warn('3D cluster unavailable:', err);
    document.body.classList.add('no-webgl');
  }
}
if ('requestIdleCallback' in window) requestIdleCallback(startCluster, { timeout: 600 });
else setTimeout(startCluster, 120);
