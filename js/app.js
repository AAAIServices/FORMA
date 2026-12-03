// FORMA — aplicación de una sola página, sin dependencias.
import { products, collections, types, looks, byId, collectionById, typeById, SIZES } from './data.js';

/* ═══════════════════════ utilidades ═══════════════════════ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
const motion = () => !reduceMQ.matches;
reduceMQ.addEventListener?.('change', () => root.classList.toggle('motion', motion()));
const wideMQ = matchMedia('(min-width: 900px)');
const EASE = 'cubic-bezier(.16, 1, .3, 1)';
const EASE_IO = 'cubic-bezier(.65, 0, .35, 1)';

const money = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
const fmt = (n) => money.format(n);
const pad = (n) => String(n).padStart(2, '0');
const img = (name) => `assets/img/${name}.svg`;
const photo = (name) => `assets/img/${name}.webp`;
const sizeLabel = (s) => (s === 'U' ? 'Talla única' : `Talla ${s}`);
const totalStock = (p) => Object.values(p.stock).reduce((a, b) => a + b, 0);

const announcer = $('#announcer');
function announce(msg) {
  announcer.textContent = '';
  requestAnimationFrame(() => (announcer.textContent = msg));
}

const BACKDROP_TEXT = {
  window: 'bajo la luz de una ventana alta',
  column: 'junto a una columna estriada',
  arch: 'delante de un hueco en arco',
  lintel: 'bajo un pórtico de vigas oscuras',
  stairs: 'junto a una escalera blanca',
  wall: 'ante un muro de ladrillo claro',
};
const listJoin = (arr) => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} y ${arr.at(-1)}`);
const lookAlt = (l) =>
  `Conjunto ${l.title}: modelo de cuerpo entero con ${listJoin(l.items.map((i) => `${byId[i.id].name} en ${byId[i.id].color.name.toLowerCase()}`))}, ${BACKDROP_TEXT[l.backdrop]}.`;

/* ═══════════════════════ cesta (se conserva durante la visita) ═══════════════════════ */
const cart = (() => {
  const KEY = 'forma-cesta';
  let lines = [];
  try { lines = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { lines = []; }
  lines = lines.filter((l) => byId[l.id] && byId[l.id].stock[l.size] !== undefined && l.qty > 0);
  const subs = new Set();
  const save = () => {
    try { sessionStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* sin almacenamiento: la cesta vive en memoria */ }
    subs.forEach((f) => f());
  };
  const find = (id, size) => lines.find((l) => l.id === id && l.size === size);
  return {
    get lines() { return lines; },
    count: () => lines.reduce((a, l) => a + l.qty, 0),
    subtotal: () => lines.reduce((a, l) => a + l.qty * byId[l.id].price, 0),
    qty: (id, size) => find(id, size)?.qty || 0,
    add(id, size) {
      const l = find(id, size);
      if (l) l.qty++;
      else lines.push({ id, size, qty: 1 });
      save();
    },
    set(id, size, qty) {
      const l = find(id, size);
      if (!l) return;
      l.qty = Math.max(1, Math.min(qty, byId[id].stock[size]));
      save();
    },
    remove(id, size) { lines = lines.filter((l) => !(l.id === id && l.size === size)); save(); },
    clear() { lines = []; save(); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
})();

/* ═══════════════════════ diálogos: menú y cesta ═══════════════════════ */
const menuDlg = $('#menu');
const cartDlg = $('#cart');
const openers = new WeakMap();

function openDialog(d, opener = document.activeElement) {
  if (d.open) return;
  openers.set(d, opener);
  d.showModal();
  root.classList.add('is-locked');
  root.style.overflow = 'hidden';
}
function closeDialog(d, { instant = false, restoreFocus = true } = {}) {
  if (!d.open) return;
  const done = () => {
    d.classList.remove('is-closing');
    d.close();
    root.style.overflow = '';
    const o = openers.get(d);
    if (restoreFocus && o && document.contains(o)) o.focus({ preventScroll: true });
  };
  if (!motion() || instant) return done();
  d.classList.add('is-closing');
  const t = setTimeout(done, 400);
  d.addEventListener('animationend', function h(e) {
    if (e.target !== d) return;
    d.removeEventListener('animationend', h);
    clearTimeout(t);
    done();
  });
}
for (const d of [menuDlg, cartDlg]) {
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeDialog(d); });
  d.addEventListener('click', (e) => {
    if (e.target === d || e.target.closest('[data-close]')) closeDialog(d);
  });
}
$('#menu-open').addEventListener('click', () => {
  $$('.menu__list li', menuDlg).forEach((li, i) => li.style.setProperty('--i', i));
  openDialog(menuDlg);
});
$('#cart-open').addEventListener('click', () => openCart());
function openCart(opener) {
  renderCart();
  openDialog(cartDlg, opener || $('#cart-open'));
  $('[data-close]', cartDlg)?.focus();
}

/* contador de la cesta en la cabecera */
let lastCount = cart.count();
function renderBadge() {
  const n = cart.count();
  $('#cart-count').textContent = n;
  $('#cart-count-label').textContent = n === 0 ? ', vacía' : `, ${n} ${n === 1 ? 'prenda' : 'prendas'}`;
  if (n > lastCount && motion()) {
    const b = $('#cart-count');
    b.classList.remove('is-bump');
    void b.offsetWidth;
    b.classList.add('is-bump');
  }
  lastCount = n;
}
cart.subscribe(renderBadge);
cart.subscribe(() => { if (cartDlg.open) renderCart(); });
renderBadge();

const EMPTY_ART = `<svg class="cart__empty-art" viewBox="0 0 260 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.2">
  <path d="M10 110H250"/><path d="M130 18a10 10 0 1 1 10 10v10L236 92H24l96-54" stroke-linejoin="round"/>
  <path d="M24 92v18M236 92v18" stroke="#C23E1A"/></svg>`;

function renderCart() {
  const panel = $('#cart-panel');
  const active = document.activeElement;
  const focusKey = cartDlg.contains(active) ? [active.dataset.action, active.closest('[data-key]')?.dataset.key] : null;
  const n = cart.count();
  const head = `<div class="cart__head"><h2 class="cart__title" id="cart-title">Cesta <span class="num">(${n})</span></h2>
    <button class="icon-btn" type="button" data-close>Cerrar<span class="visually-hidden"> la cesta</span></button></div>`;
  if (!n) {
    panel.innerHTML = `${head}<div class="cart__empty">${EMPTY_ART}
      <p class="cart__empty-title">Vacía,<br>por ahora.</p>
      <p class="muted">Cuando elijas una prenda y su talla, aparecerá aquí. La cesta se conserva mientras dure tu visita.</p>
      <a class="btn btn--ink" href="#/coleccion">Ver la colección <span class="arrow" aria-hidden="true">→</span></a>
      <a class="link" href="#/lookbook">O recorre el lookbook</a></div><div></div>`;
  } else {
    panel.innerHTML = `${head}<ul class="cart__list" aria-label="Prendas en la cesta">${cart.lines
      .map((l) => {
        const p = byId[l.id];
        const max = p.stock[l.size];
        const key = `${l.id}|${l.size}`;
        return `<li class="line" data-key="${key}">
          <a class="line__img" href="#/producto/${p.id}" tabindex="-1" aria-hidden="true"><img src="${photo(`p-${p.id}-lateral`)}" width="768" height="1024" alt="" loading="lazy"></a>
          <div class="line__body">
            <div class="line__top"><a href="#/producto/${p.id}">${p.name}</a><span class="price">${fmt(p.price * l.qty)}</span></div>
            <p class="line__sub">${sizeLabel(l.size)} · ${p.color.name} · ${fmt(p.price)} / ud.</p>
            <div class="line__actions">
              <div class="qty" role="group" aria-label="Cantidad de ${p.name}, ${sizeLabel(l.size).toLowerCase()}">
                <button type="button" data-action="dec" ${l.qty <= 1 ? 'disabled' : ''} aria-label="Quitar una unidad">−</button>
                <output aria-live="polite" aria-label="Cantidad">${l.qty}</output>
                <button type="button" data-action="inc" ${l.qty >= max ? 'disabled' : ''} aria-label="Añadir una unidad">+</button>
              </div>
              <button class="remove" type="button" data-action="remove">Eliminar<span class="visually-hidden"> ${p.name}</span></button>
            </div>
            ${l.qty >= max ? `<p class="line__note">No hay más unidades en esta talla (existencias simuladas).</p>` : ''}
          </div></li>`;
      })
      .join('')}</ul>
      <div class="cart__foot">
        <div class="cart__total"><span>Subtotal</span><span class="price">${fmt(cart.subtotal())}</span></div>
        <p class="demo-note">Precios ficticios. Sin envío ni impuestos: esto es una demostración y no se cobra nada.</p>
        <a class="btn btn--ink btn--block" href="#/compra">Ir al final del recorrido <span class="arrow" aria-hidden="true">→</span></a>
      </div>`;
  }
  if (focusKey) {
    const [action, key] = focusKey;
    const target =
      (key && $(`[data-key="${CSS.escape(key)}"] [data-action="${action}"]:not(:disabled)`, panel)) ||
      (key && $(`[data-key="${CSS.escape(key)}"] [data-action="remove"]`, panel)) ||
      $('.line [data-action="remove"]', panel) ||
      $('[data-close]', panel);
    target?.focus();
  }
}

$('#cart-panel').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const li = btn.closest('[data-key]');
  const [id, size] = li.dataset.key.split('|');
  const q = cart.qty(id, size);
  if (btn.dataset.action === 'inc') { cart.set(id, size, q + 1); announce(`Cantidad: ${q + 1}`); }
  if (btn.dataset.action === 'dec') { cart.set(id, size, q - 1); announce(`Cantidad: ${q - 1}`); }
  if (btn.dataset.action === 'remove') {
    const name = byId[id].name;
    const finish = () => { cart.remove(id, size); announce(`${name} eliminada de la cesta`); };
    if (motion()) { li.classList.add('is-removing'); setTimeout(finish, 300); } else finish();
  }
});

/* aviso breve */
let toastTimer;
function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = `<span>${msg}</span>${action ? `<button type="button">${action.label}</button>` : ''}`;
  if (action) $('button', t).addEventListener('click', () => { t.classList.remove('is-visible'); action.run(); });
  requestAnimationFrame(() => t.classList.add('is-visible'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('is-visible'), 4200);
}

/* ═══════════════════════ revelados y parallax ═══════════════════════ */
let io;
function observeReveals(scope) {
  const els = $$('[data-reveal]', scope);
  if (!motion() || !('IntersectionObserver' in window)) return els.forEach((e) => e.classList.add('is-in'));
  io?.disconnect();
  // Un elemento recortado por clip-path tiene área visible cero y el observador nunca lo vería:
  // los recortes se observan a través de su contenedor, que no está recortado.
  const targets = new Map();
  io = new IntersectionObserver(
    (entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      targets.get(en.target)?.forEach((e) => e.classList.add('is-in'));
      io.unobserve(en.target);
    }),
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  els.forEach((e) => {
    const t = e.dataset.reveal === 'clip' ? e.parentElement : e;
    if (!targets.has(t)) { targets.set(t, []); io.observe(t); }
    targets.get(t).push(e);
  });
}

let parallaxEls = [];
let ticking = false;
function onScroll() {
  updateHeader();
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    if (!motion()) return;
    const vh = innerHeight;
    for (const el of parallaxEls) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const off = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.speed);
      el.style.transform = `translate3d(0, ${(-off).toFixed(1)}px, 0)`;
    }
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll, { passive: true });

let headerMode = 'solid';
function updateHeader() {
  const solid = headerMode === 'solid' || scrollY > 40;
  $('#header').classList.toggle('is-solid', solid);
}

/* ═══════════════════════ transición de imagen compartida ═══════════════════════ */
function captureMorph(a) {
  if (!motion() || !('morph' in a.dataset)) return null;
  const sel = a.dataset.morph;
  const el = sel ? document.querySelector(sel) : a.querySelector('img');
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width < 10 || rect.bottom < 0 || rect.top > innerHeight) return null;
  return { rect, src: el.currentSrc || el.src };
}
function runMorph(m, viewEl) {
  const target = $('[data-morph-target]', viewEl);
  if (!target) return;
  const to = target.getBoundingClientRect();
  const targetImg = $('img', target);
  const fly = document.createElement('div');
  fly.className = 'morph';
  fly.setAttribute('aria-hidden', 'true');
  fly.innerHTML = `<img src="${m.src}" alt=""><img src="${targetImg.currentSrc || targetImg.src}" alt="" style="opacity:0">`;
  const from = m.rect;
  Object.assign(fly.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.append(fly);
  target.style.visibility = 'hidden';
  const dur = 760;
  const a = fly.animate(
    [
      { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
      { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` },
    ],
    { duration: dur, easing: EASE_IO, fill: 'forwards' },
  );
  fly.children[1].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 260, easing: 'ease-out', fill: 'forwards' });
  fly.children[0].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: dur, easing: EASE_IO, fill: 'forwards' });
  $$('.info, .thumbs, .crumbs, .gallery__nav, .gallery__count', viewEl).forEach((el, i) =>
    el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 320 + i * 60, easing: EASE, fill: 'backwards' }),
  );
  const end = () => { target.style.visibility = ''; fly.remove(); };
  a.finished.then(end, end);
  setTimeout(end, dur + 400); // red de seguridad si la animación no llega a terminar
}

/* ═══════════════════════ enrutador ═══════════════════════ */
const main = $('#main');
const scrollMem = new Map();
let navToken = 0;
let cleanups = [];
let firstRender = true;
let currentRouteKey = '';

const routes = [
  [/^\/$/, (p) => viewHome(p)],
  [/^\/lookbook(?:\/(\d+))?$/, (p, n) => viewLookbook(p, n)],
  [/^\/coleccion$/, (p) => viewCatalog(p)],
  [/^\/producto\/([\w-]+)$/, (p, id) => viewProduct(p, id)],
  [/^\/sobre$/, () => viewAbout()],
  [/^\/compra$/, () => viewCheckout()],
  [/^\/proyecto$/, () => viewProject()],
];
function parseHash() {
  const h = decodeURIComponent(location.hash.replace(/^#/, '')) || '/';
  const [path, qs = ''] = h.split('?');
  return { path: path || '/', params: new URLSearchParams(qs) };
}
const uid = () => Math.random().toString(36).slice(2, 9);
if (!history.state?.k) history.replaceState({ k: uid() }, '');
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest('a[href^="#/"]');
  if (!a) return;
  e.preventDefault();
  const morph = captureMorph(a);
  for (const d of [menuDlg, cartDlg]) if (d.open) closeDialog(d, { instant: true, restoreFocus: false });
  navigate(a.getAttribute('href'), { morph });
});
function navigate(href, opts = {}) {
  scrollMem.set(history.state?.k, scrollY);
  history.pushState({ k: uid() }, '', href);
  render(opts);
}
addEventListener('popstate', () => {
  if (!history.state?.k) history.replaceState({ k: uid() }, '');
  render({ restore: scrollMem.get(history.state.k) });
});

async function render({ morph = null, restore = null } = {}) {
  const token = ++navToken;
  const { path, params } = parseHash();
  let view;
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) { view = fn(params, ...m.slice(1)); break; }
  }
  view ||= viewNotFound();

  // Navegación interna de una misma vista (p. ej., cambiar de conjunto en el lookbook): no se repinta.
  const routeKey = view.key || path;
  if (!firstRender && routeKey === currentRouteKey && view.sameRoute) { view.sameRoute(); return; }

  $$('.morph').forEach((m) => m.remove());
  const old = $('.view', main);
  if (old && !firstRender && !morph && motion()) {
    const out = old.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' });
    await Promise.race([out.finished.catch(() => {}), new Promise((r) => setTimeout(r, 240))]);
    if (token !== navToken) return;
  }
  cleanups.forEach((f) => f());
  cleanups = [];
  currentRouteKey = routeKey;

  main.innerHTML = `<div class="view view--${view.name}">${view.html}</div>`;
  const el = $('.view', main);
  document.title = view.title ? `${view.title} — FORMA` : 'FORMA — Ropa con estructura';
  headerMode = view.name === 'home' ? 'overlay' : 'solid';
  $$('[data-nav]').forEach((a) => (a.dataset.nav === view.nav ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  $$('.menu__list a').forEach((a) => (a.getAttribute('href') === `#${path}` || (view.nav && a.getAttribute('href') === `#/${view.nav}`) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));

  window.scrollTo(0, restore ?? 0);
  view.mount?.(el, (f) => cleanups.push(f));
  parallaxEls = $$('[data-speed]', el);
  observeReveals(el);
  onScroll();

  if (morph) runMorph(morph, el);
  else if (!firstRender && motion()) el.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 480, easing: EASE });

  if (!firstRender) {
    const h1 = $('h1', el);
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  firstRender = false;
}

/* ═══════════════════════ piezas compartidas ═══════════════════════ */
function lines(textLines, start = 0) {
  return textLines.map((t, i) => `<span class="ln" style="--i:${i + start}"><span>${t}</span></span>`).join('');
}
function card(p, { wide = false, eager = false } = {}) {
  const c = collectionById[p.collection];
  const [w, h] = wide ? [1600, 1000] : [800, 1000];
  return `<article class="card">
    <a class="card__link" href="#/producto/${p.id}" data-morph>
      <div class="frame ${wide ? 'r-85' : 'r-45'}">
        <img class="main-img" src="${photo(`p-${p.id}-lateral`)}" width="768" height="1024" alt="${p.name} en ${p.color.name}, vista de tres cuartos." ${eager ? '' : 'loading="lazy"'} decoding="async">
        <img class="alt-img" src="${photo(`p-${p.id}-espalda`)}" width="768" height="1024" alt="${p.name} en ${p.color.name}, vista de espalda." loading="lazy" decoding="async">
      </div>
      <div class="card__meta">
        <h3 class="card__name">${p.name}</h3><span class="price">${fmt(p.price)}</span>
        <p class="card__sub">${c.numeral} · ${c.name} — ${p.color.name}${p.oneSize ? ' · Talla única' : ''}</p>
      </div>
    </a></article>`;
}
const ARROW = '<span class="arrow" aria-hidden="true">→</span>';

function renderFooter() {
  $('#footer').innerHTML = `
    <p class="footer__mark" aria-hidden="true">FORMA</p>
    <div class="footer__grid">
      <nav aria-label="Tienda"><h2>Tienda</h2><ul>
        <li><a href="#/lookbook">Lookbook</a></li><li><a href="#/coleccion">Colección</a></li>
        ${collections.map((c) => `<li><a href="#/coleccion?c=${c.id}">${c.numeral} · ${c.name}</a></li>`).join('')}
      </ul></nav>
      <nav aria-label="Marca"><h2>Marca</h2><ul>
        <li><a href="#/sobre">Sobre FORMA</a></li><li><a href="#/proyecto">El proyecto</a></li>
      </ul></nav>
      <p class="footer__credit">FORMA es una marca ficticia. Concepto, dirección de arte, diseño y desarrollo de <strong>AAAIServices</strong> para su portfolio. Prendas, precios, existencias e imágenes son inventados y la compra es una simulación. <a href="#/proyecto">Cómo se hizo</a>.</p>
    </div>
    <div class="footer__base"><span><strong>© 2026 AAAIServices. Todos los derechos reservados.</strong></span><span>Ninguna compra es real</span></div>`;
}

/* ═══════════════════════ INICIO ═══════════════════════ */
function viewHome() {
  const sel = ['voladizo', 'fuste', 'muro', 'arco', 'boveda'].map((id) => byId[id]);
  const trip = [
    { c: collectionById.planta, im: 'p-voladizo-lateral', alt: byId.voladizo.alt[0] },
    { c: collectionById.alzado, im: 'p-fuste-lateral', alt: byId.fuste.alt[0] },
    { c: collectionById.seccion, im: 'p-muro-lateral', alt: byId.muro.alt[0] },
  ];
  return {
    name: 'home',
    nav: '',
    title: '',
    html: `
    <section class="hero is-entering" aria-labelledby="hero-title">
      <div class="hero__media">
        <picture>
          <source media="(min-width: 768px)" srcset="${photo('hero-wide')}" width="1600" height="1000">
          <img src="${photo('hero-tall')}" width="800" height="1200" fetchpriority="high" alt="Modelo con el Abrigo Arco en arena y el Pantalón Pilar, de pie dentro de un arco de piedra iluminado desde la izquierda.">
        </picture>
      </div>
      <div class="hero__copy">
        <h1 class="display hero__title" id="hero-title">${lines(['Ropa con', 'estructura.'])}</h1>
        <div class="hero__meta">
          <p>Diez prendas en tres colecciones —Planta, Alzado y Sección— proyectadas como se proyecta un edificio.</p>
          <div class="hero__ctas">
            <a class="btn btn--ink" href="#/coleccion">Ver la colección ${ARROW}</a>
            <a class="btn btn--line" href="#/lookbook">Lookbook</a>
          </div>
        </div>
        <p class="hero__index eyebrow">Colección 01<br>Concepto de AAAIServices</p>
      </div>
    </section>

    <section class="manifesto" aria-labelledby="manifesto-t">
      <h2 class="eyebrow" id="manifesto-t">La idea</h2>
      <p class="manifesto__text" data-reveal="fade">Cada prenda es un pequeño edificio: <em>una planta que se apoya, un alzado que cae y una sección que deja ver cómo está hecha.</em></p>
      <div class="manifesto__aside" data-reveal="fade" style="--d:150">
        <p class="muted">FORMA es una marca imaginada. Sus colecciones son cortas a propósito: pocas piezas, proporciones medidas y espacio alrededor del cuerpo para moverse.</p>
        <a class="link" href="#/sobre">Sobre FORMA ${ARROW}</a>
      </div>
    </section>

    <section aria-labelledby="col-t">
      <h2 class="visually-hidden" id="col-t">Tres colecciones</h2>
      <div class="triptych">
        ${trip
          .map(
            ({ c, im, alt }, i) => `
          <a class="triptych__item" href="#/coleccion?c=${c.id}">
            <span class="triptych__num">Colección ${c.numeral}</span>
            <div><div class="frame r-45" data-reveal="clip"><img src="${photo(im)}" width="768" height="1024" alt="${alt}" loading="lazy" decoding="async"></div></div>
            <div class="triptych__name"><h3>${c.name}</h3><span>Ver ${products.filter((p) => p.collection === c.id).length} prendas ${ARROW}</span></div>
            <p class="muted">${c.line}</p>
          </a>`,
          )
          .join('')}
      </div>
    </section>

    <section class="selection" aria-labelledby="sel-t">
      <div class="selection__head">
        <h2 class="display display--m" id="sel-t" data-reveal="lines">${lines(['Selección', 'de estudio'])}</h2>
        <a class="link" href="#/coleccion">Toda la colección ${ARROW}</a>
      </div>
      <div class="selection__grid">
        ${sel.map((p, i) => `<div data-reveal="fade" style="--d:${i * 90}">${card(p)}</div>`).join('')}
      </div>
    </section>

    <section class="teaser" aria-labelledby="teaser-t">
      <div class="teaser__media" data-reveal="clip"><div class="frame r-85"><img src="${photo('teaser-wide')}" width="1600" height="1000" alt="Dos modelos con conjuntos de FORMA: Top Dintel con Falda Bóveda, y Jersey Muro con Bufanda Tensor y Pantalón Pilar." loading="lazy" decoding="async"></div></div>
      <h2 class="teaser__title" id="teaser-t" data-speed="-0.06">Lookbook</h2>
      <div class="teaser__foot">
        <p class="muted">Seis conjuntos fotografiados frente a seis elementos de arquitectura. Cada punto sobre la imagen abre la prenda.</p>
        <a class="btn btn--line" href="#/lookbook">Recorrer el lookbook ${ARROW}</a>
      </div>
    </section>`,
    mount(el) {
      const hero = $('.hero', el);
      // un temporizador (no rAF) garantiza que la portada se muestre aunque la pestaña esté en segundo plano
      if (motion()) { void hero.offsetWidth; setTimeout(() => hero.classList.remove('is-entering'), 40); }
      else hero.classList.remove('is-entering');
    },
  };
}

/* ═══════════════════════ LOOKBOOK ═══════════════════════ */
function viewLookbook(params, n) {
  const start = Math.min(Math.max(Number(n) || 1, 1), looks.length) - 1;
  let api = null;
  return {
    name: 'lookbook',
    key: '/lookbook',
    nav: 'lookbook',
    title: 'Lookbook',
    sameRoute: () => api?.go(start, 0, { fromUrl: true }),
    html: `
    <section class="lb" aria-labelledby="lb-title">
      <h1 class="visually-hidden" id="lb-title">Lookbook, colección 01</h1>
      <div class="lb__stage" id="lb-stage" role="region" aria-roledescription="carrusel" aria-label="Lookbook: ${looks.length} conjuntos. Usa las flechas izquierda y derecha para cambiar de conjunto." tabindex="0">
        <div class="lb__slides">
          ${looks
            .map(
              (l, i) => `
            <div class="lb__slide" role="group" aria-roledescription="conjunto" aria-label="Conjunto ${i + 1} de ${looks.length}: ${l.title}" data-i="${i}">
              <div class="lb__fwrap"><div class="lb__figure">
                <div class="frame"><img id="look-img-${l.id}" src="${photo(`look-${pad(l.id)}`)}" width="800" height="1000" alt="${lookAlt(l)}" draggable="false" ${Math.abs(i - start) > 1 ? 'loading="lazy"' : ''} decoding="async"></div>
                ${l.items
                  .map((it, j) => {
                    const p = byId[it.id];
                    const x = ((l.fig.tx + l.fig.s * it.at[0]) / 800) * 100;
                    const y = ((l.fig.ty + l.fig.s * it.at[1]) / 1000) * 100;
                    const right = x > 52;
                    const above = y > 70;
                    const pos = `${right ? `right:${(100 - x + 3).toFixed(2)}%;--ox:right` : `left:${(x + 3).toFixed(2)}%`};${above ? `bottom:${(100 - y).toFixed(2)}%` : `top:${y.toFixed(2)}%`}`;
                    const cid = `hs-${l.id}-${j}`;
                    return `<button class="hs" type="button" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--pd:${(j * 0.7).toFixed(1)}s" aria-expanded="false" aria-controls="${cid}" aria-label="${p.name}, ${fmt(p.price)}. Mostrar prenda"></button>
                      <div class="hs-card" id="${cid}" hidden style="${pos}">
                        <p class="hs-card__name">${p.name}</p>
                        <p class="hs-card__sub">${p.color.name} · <span class="price">${fmt(p.price)}</span></p>
                        <a class="link" href="#/producto/${p.id}" data-morph="#look-img-${l.id}">Ver la prenda ${ARROW}</a>
                      </div>`;
                  })
                  .join('')}
              </div></div>
              <div class="lb__caption">
                <p class="lb__num" style="--i:0" aria-hidden="true">${pad(l.id)}</p>
                <h2 class="lb__title" style="--i:1">${l.title}</h2>
                <p class="lb__note" style="--i:2">${l.note}</p>
                <ul class="lb__items" style="--i:3" aria-label="Prendas del conjunto ${l.title}">
                  ${l.items.map((it) => `<li><a href="#/producto/${it.id}" data-morph="#look-img-${l.id}">${byId[it.id].name}</a></li>`).join('')}
                </ul>
              </div>
            </div>`,
            )
            .join('')}
        </div>
        <div class="lb__controls">
          <p class="lb__count"><span data-cur>${pad(start + 1)}</span> / ${pad(looks.length)}</p>
          <div class="lb__progress" aria-hidden="true"><span></span></div>
          <p class="lb__hint" aria-hidden="true">Flechas, rueda o gesto para avanzar</p>
          <div class="lb__arrows">
            <button class="lb__arrow" type="button" data-prev aria-label="Conjunto anterior"><span aria-hidden="true">←</span></button>
            <button class="lb__arrow" type="button" data-next aria-label="Conjunto siguiente"><span aria-hidden="true">→</span></button>
          </div>
        </div>
      </div>
      <section class="lb__after" aria-labelledby="lb-index-t">
        <h2 class="display display--s" id="lb-index-t" data-reveal="lines">${lines(['Seis', 'conjuntos'])}</h2>
        <ul class="lb__index">
          ${looks.map((l, i) => `<li><button type="button" data-jump="${i}" aria-label="Ir al conjunto ${i + 1}: ${l.title}"><span class="frame r-45"><img src="${photo(`look-${pad(l.id)}`)}" width="800" height="1000" alt="" loading="lazy"></span><span>${pad(l.id)} · ${l.title}</span></button></li>`).join('')}
        </ul>
      </section>
    </section>`,
    mount(el, onCleanup) {
      api = mountLookbook(el, start, onCleanup);
    },
  };
}

function mountLookbook(el, start, onCleanup) {
  const stage = $('#lb-stage', el);
  const slides = $$('.lb__slide', el);
  const cur = $('[data-cur]', el);
  const bar = $('.lb__progress span', el);
  const prev = $('[data-prev]', el);
  const next = $('[data-next]', el);
  let idx = -1;
  let leaveTimer;
  let lockUntil = 0;

  function closeCards(except) {
    $$('.hs[aria-expanded="true"]', el).forEach((b) => {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      $(`#${b.getAttribute('aria-controls')}`).hidden = true;
    });
  }
  function go(i, dir = 1, { fromUrl = false } = {}) {
    i = Math.max(0, Math.min(looks.length - 1, i));
    if (i === idx) return;
    closeCards();
    const old = slides[idx];
    const nu = slides[i];
    clearTimeout(leaveTimer);
    slides.forEach((s) => s.classList.remove('is-leaving', 'from-next', 'from-prev'));
    if (old) {
      old.classList.remove('is-active');
      old.classList.add('is-leaving');
      leaveTimer = setTimeout(() => old.classList.remove('is-leaving'), 950);
    }
    nu.classList.add('is-active', idx === -1 ? 'is-first' : dir > 0 ? 'from-next' : 'from-prev');
    slides.forEach((s, k) => {
      s.inert = k !== i;
      s.setAttribute('aria-hidden', k !== i ? 'true' : 'false');
    });
    // precarga del siguiente
    const nxt = slides[i + 1] && $('img', slides[i + 1]);
    if (nxt) nxt.loading = 'eager';
    const first = idx === -1;
    idx = i;
    cur.textContent = pad(i + 1);
    bar.style.transform = `scaleX(${(i + 1) / looks.length})`;
    prev.disabled = i === 0;
    next.disabled = i === looks.length - 1;
    $$('[data-jump]', el).forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    if (!fromUrl) history.replaceState(history.state, '', `#/lookbook/${i + 1}`);
    if (!first) announce(`Conjunto ${i + 1} de ${looks.length}: ${looks[i].title}`);
  }
  const step = (d) => go(idx + d, d);
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));

  // teclado
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = $('.hs[aria-expanded="true"]', el);
      if (open) { closeCards(); open.focus(); e.stopPropagation(); }
      return;
    }
    const map = { ArrowRight: 1, ArrowLeft: -1 };
    if (e.key in map) { e.preventDefault(); step(map[e.key]); if (stage.contains(document.activeElement) && document.activeElement.closest('.lb__slide')) stage.focus(); }
    if (e.key === 'Home') { e.preventDefault(); go(0, -1); }
    if (e.key === 'End') { e.preventDefault(); go(looks.length - 1, 1); }
  });

  // rueda: avanza mientras el escenario ocupa la pantalla; en los extremos deja desplazarse la página
  let acc = 0;
  stage.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return;
      const top = stage.getBoundingClientRect().top;
      const headerH = parseFloat(getComputedStyle(root).getPropertyValue('--header-h')) || 60;
      if (Math.abs(top - headerH) > 24) return;
      const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const dir = Math.sign(d);
      if (!dir || (dir > 0 && idx === looks.length - 1) || (dir < 0 && idx === 0)) { acc = 0; return; }
      e.preventDefault();
      if (performance.now() < lockUntil) return;
      acc += d;
      if (Math.abs(acc) > 40) {
        step(dir);
        acc = 0;
        lockUntil = performance.now() + (motion() ? 850 : 350);
      }
    },
    { passive: false },
  );

  // gesto táctil horizontal (el vertical sigue desplazando la página)
  let sx = 0, sy = 0, tracking = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('button, a')) return;
    tracking = true; sx = e.clientX; sy = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => (tracking = false));

  // puntos
  el.addEventListener('click', (e) => {
    const hs = e.target.closest('.hs');
    if (hs) {
      const open = hs.getAttribute('aria-expanded') === 'true';
      closeCards(hs);
      hs.setAttribute('aria-expanded', String(!open));
      const c = $(`#${hs.getAttribute('aria-controls')}`);
      c.hidden = open;
      return;
    }
    const jump = e.target.closest('[data-jump]');
    if (jump) {
      const i = Number(jump.dataset.jump);
      go(i, i > idx ? 1 : -1);
      stage.scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'end' });
      window.scrollTo({ top: 0, behavior: motion() ? 'smooth' : 'auto' });
      stage.focus({ preventScroll: true });
      return;
    }
    if (!e.target.closest('.hs-card')) closeCards();
  });

  go(start, 1, { fromUrl: true });
  onCleanup(() => clearTimeout(leaveTimer));
  return { go: (i) => go(i, i > idx ? 1 : -1, { fromUrl: true }) };
}

/* ═══════════════════════ CATÁLOGO ═══════════════════════ */
const SORTS = [
  ['destacado', 'Selección del estudio'],
  ['precio-asc', 'Precio: de menor a mayor'],
  ['precio-desc', 'Precio: de mayor a menor'],
  ['nombre', 'Nombre'],
];
function readFilters(params) {
  const list = (k, valid) => (params.get(k) || '').split(',').filter((v) => valid.includes(v));
  const s = params.get('talla');
  const o = params.get('orden');
  return {
    c: new Set(list('c', collections.map((c) => c.id))),
    t: new Set(list('tipo', types.map((t) => t.id))),
    s: SIZES.includes(s) ? s : '',
    o: SORTS.some(([k]) => k === o) ? o : 'destacado',
  };
}
function applyFilters(f) {
  let r = products.filter(
    (p) =>
      (!f.c.size || f.c.has(p.collection)) &&
      (!f.t.size || f.t.has(p.type)) &&
      (!f.s || p.oneSize || p.stock[f.s] > 0),
  );
  if (f.o === 'precio-asc') r = [...r].sort((a, b) => a.price - b.price);
  if (f.o === 'precio-desc') r = [...r].sort((a, b) => b.price - a.price);
  if (f.o === 'nombre') r = [...r].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return r;
}
const activeCount = (f) => f.c.size + f.t.size + (f.s ? 1 : 0);
const countText = (n) => `${n} ${n === 1 ? 'prenda' : 'prendas'}`;

function viewCatalog(params) {
  const f = readFilters(params);
  const results = applyFilters(f);
  const chip = (name, type, value, label, checked) =>
    `<label class="chip ${name === 'talla' ? 'chip--size' : ''}"><input type="${type}" name="${name}" value="${value}" ${checked ? 'checked' : ''}><span>${label}</span></label>`;
  let api;
  return {
    name: 'catalog',
    key: '/coleccion',
    nav: 'coleccion',
    title: 'Colección',
    sameRoute: () => api?.syncFromUrl(),
    html: `
    <header class="cat-head">
      <p class="eyebrow">Colección 01 · Tres colecciones</p>
      <div class="cat-head__row">
        <h1 class="display display--m" data-reveal="lines">${lines(['Colección'])}</h1>
        <p class="cat-head__count" aria-hidden="true"><span data-count>${countText(results.length)}</span></p>
      </div>
      <p class="cat-intro">${collections.map((c) => `<strong>${c.numeral} ${c.name}</strong>: ${c.line.toLowerCase()}`).join(' ')}</p>
    </header>
    <div class="toolbar">
      <div class="toolbar__row">
        <button class="filter-toggle" type="button" aria-expanded="false" aria-controls="filters">
          <span class="filter-toggle__icon" aria-hidden="true"></span>Filtrar <span class="badge" data-badge ${activeCount(f) ? '' : 'hidden'}>${activeCount(f)}</span>
        </button>
        <label class="sort"><span class="muted">Ordenar</span>
          <select name="orden">${SORTS.map(([k, l]) => `<option value="${k}" ${f.o === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </label>
      </div>
      <form class="filters" id="filters" aria-label="Filtros del catálogo" hidden>
        <fieldset><legend class="eyebrow">Colección</legend><div class="chips">
          ${collections.map((c) => chip('c', 'checkbox', c.id, `${c.numeral} · ${c.name}`, f.c.has(c.id))).join('')}
        </div></fieldset>
        <fieldset><legend class="eyebrow">Tipo de prenda</legend><div class="chips">
          ${types.map((t) => chip('tipo', 'checkbox', t.id, t.name, f.t.has(t.id))).join('')}
        </div></fieldset>
        <fieldset><legend class="eyebrow">Talla disponible</legend><div class="chips">
          ${chip('talla', 'radio', '', 'Todas', !f.s)}${SIZES.map((s) => chip('talla', 'radio', s, s, f.s === s)).join('')}
        </div></fieldset>
        <div class="filters__foot">
          <button class="link" type="button" data-clear ${activeCount(f) ? '' : 'hidden'}>Quitar filtros</button>
          <button class="btn btn--ink filters__apply" type="button" data-apply>Ver ${countText(results.length)}</button>
        </div>
      </form>
    </div>
    <section class="results" aria-labelledby="results-t">
      <h2 class="visually-hidden" id="results-t">Resultados</h2>
      <p class="visually-hidden" role="status" data-status>Mostrando ${countText(results.length)}</p>
      <ul class="grid" data-grid>${results.map((p, i) => `<li data-id="${p.id}" class="${p.featured ? 'is-wide' : ''}">${card(p, { wide: p.featured, eager: i < 4 })}</li>`).join('')}</ul>
      <div class="empty" data-empty ${results.length ? 'hidden' : ''}>
        <span class="empty__mark" aria-hidden="true"></span>
        <p class="display display--s">Nada con<br>esa forma.</p>
        <p class="muted">Ninguna prenda cumple a la vez todos los filtros elegidos. Prueba a quitar alguno o a cambiar de talla.</p>
        <button class="btn btn--ink" type="button" data-clear>Quitar filtros</button>
      </div>
    </section>`,
    mount(el) {
      api = mountCatalog(el, f);
    },
  };
}

function mountCatalog(el, f) {
  const form = $('#filters', el);
  const toggle = $('.filter-toggle', el);
  const grid = $('[data-grid]', el);
  const sort = $('select[name="orden"]', el);
  let token = 0;

  const setOpen = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    form.hidden = !open;
  };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) $('input', form)?.focus();
  });
  $('[data-apply]', el).addEventListener('click', () => {
    setOpen(false);
    toggle.focus();
    $('.results', el).scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'start' });
  });

  function readForm() {
    f.c = new Set($$('input[name="c"]:checked', form).map((i) => i.value));
    f.t = new Set($$('input[name="tipo"]:checked', form).map((i) => i.value));
    f.s = $('input[name="talla"]:checked', form)?.value || '';
    f.o = sort.value;
  }
  function writeForm() {
    $$('input[name="c"]', form).forEach((i) => (i.checked = f.c.has(i.value)));
    $$('input[name="tipo"]', form).forEach((i) => (i.checked = f.t.has(i.value)));
    $$('input[name="talla"]', form).forEach((i) => (i.checked = i.value === f.s));
    sort.value = f.o;
  }
  function writeUrl() {
    const q = new URLSearchParams();
    if (f.c.size) q.set('c', [...f.c].join(','));
    if (f.t.size) q.set('tipo', [...f.t].join(','));
    if (f.s) q.set('talla', f.s);
    if (f.o !== 'destacado') q.set('orden', f.o);
    const s = q.toString().replace(/%2C/g, ',');
    history.replaceState(history.state, '', `#/coleccion${s ? `?${s}` : ''}`);
  }

  async function update() {
    const my = ++token;
    grid.getAnimations({ subtree: true }).forEach((a) => a.finish());
    const list = applyFilters(f);
    const n = list.length;
    const ac = activeCount(f);
    $('[data-count]', el).textContent = countText(n);
    $('[data-status]', el).textContent = n ? `Mostrando ${countText(n)}` : 'Ninguna prenda coincide con los filtros';
    $('[data-apply]', el).textContent = n ? `Ver ${countText(n)}` : 'Sin resultados';
    const badge = $('[data-badge]', el);
    badge.hidden = !ac;
    badge.textContent = ac;
    $$('[data-clear]', el).forEach((b) => { if (b.closest('.filters__foot')) b.hidden = !ac; });

    const existing = new Map($$(':scope > li', grid).map((li) => [li.dataset.id, li]));
    const keep = new Set(list.map((p) => p.id));
    const first = new Map([...existing].map(([id, li]) => [id, li.getBoundingClientRect()]));
    const leaving = [...existing].filter(([id]) => !keep.has(id)).map(([, li]) => li);

    if (motion() && leaving.length) {
      await Promise.all(leaving.map((li) => li.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.97)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {})));
      if (my !== token) return;
      leaving.forEach((li) => first.delete(li.dataset.id));
    }
    leaving.forEach((li) => li.remove());
    if (leaving.length && motion()) for (const [id, li] of existing) if (keep.has(id)) first.set(id, li.getBoundingClientRect());

    const entering = [];
    list.forEach((p) => {
      let li = existing.get(p.id);
      if (!li || !keep.has(p.id)) {
        li = document.createElement('li');
        li.dataset.id = p.id;
        if (p.featured) li.className = 'is-wide';
        li.innerHTML = card(p, { wide: p.featured });
        entering.push(li);
      }
      grid.append(li);
    });
    $('[data-empty]', el).hidden = n > 0;

    if (!motion()) return;
    $$(':scope > li', grid).forEach((li) => {
      if (entering.includes(li)) return;
      const a = first.get(li.dataset.id);
      if (!a) return;
      const b = li.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 560, easing: EASE });
    });
    entering.forEach((li, i) =>
      li.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 80 + i * 50, easing: EASE, fill: 'backwards' }),
    );
  }

  form.addEventListener('change', () => { readForm(); writeUrl(); update(); });
  sort.addEventListener('change', () => { readForm(); writeUrl(); update(); announce(`Ordenado: ${sort.selectedOptions[0].textContent}`); });
  el.addEventListener('click', (e) => {
    if (!e.target.closest('[data-clear]')) return;
    f.c.clear(); f.t.clear(); f.s = '';
    writeForm(); writeUrl(); update();
    announce('Filtros quitados');
    (wideMQ.matches || form.hidden ? toggle : $('input', form)).focus();
  });

  return {
    syncFromUrl() {
      Object.assign(f, readFilters(parseHash().params));
      writeForm();
      update();
      window.scrollTo(0, 0);
    },
  };
}

/* ═══════════════════════ FICHA DE PRODUCTO ═══════════════════════ */
function viewProduct(params, id) {
  const p = byId[id];
  if (!p) return viewNotFound();
  const c = collectionById[p.collection];
  const inLooks = looks.filter((l) => l.items.some((i) => i.id === p.id));
  const partners = [...new Set(inLooks.flatMap((l) => l.items.map((i) => i.id)))].filter((x) => x !== p.id);
  const sameCol = products.filter((x) => x.collection === p.collection && x.id !== p.id).map((x) => x.id);
  const related = [...new Set([...partners, ...sameCol])].slice(0, 4).map((x) => byId[x]);
  const shots = [
    { src: photo(`p-${p.id}-lateral`), alt: `${p.name} en ${p.color.name}, vista de tres cuartos sobre una modelo.`, label: 'Vista de tres cuartos', width: 768, height: 1024 },
    { src: photo(`p-${p.id}-espalda`), alt: `${p.name} en ${p.color.name}, vista de espalda sobre una modelo.`, label: 'Vista de espalda', width: 768, height: 1024 },
    { src: photo(`p-${p.id}-frontal`), alt: `${p.name} en ${p.color.name}, vista frontal sobre una modelo.`, label: 'Vista frontal', width: 768, height: 1024 },
    { src: photo(`p-${p.id}-perfil`), alt: `${p.name} en ${p.color.name}, vista de perfil sobre una modelo.`, label: 'Vista de perfil', width: 768, height: 1024 },
  ];
  const sizes = p.oneSize ? [] : SIZES;
  const ms = p.measures;
  const measureRows = (p.oneSize ? ['U'] : SIZES)
    .map((s, si) => `<tr><th scope="row">${s === 'U' ? 'Única' : s}</th>${ms.base.map((b, k) => `<td>${(b + ms.step[k] * (si - 2) * (p.oneSize ? 0 : 1)).toLocaleString('es-ES')} cm</td>`).join('')}</tr>`)
    .join('');

  return {
    name: 'product',
    nav: 'coleccion',
    title: p.name,
    html: `
    <article class="pdp" aria-labelledby="pdp-name">
      <nav class="crumbs" aria-label="Ruta"><a href="#/coleccion">Colección</a><span aria-hidden="true">/</span><a href="#/coleccion?c=${c.id}">${c.numeral} · ${c.name}</a><span aria-hidden="true">/</span><span aria-current="page">${p.name}</span></nav>
      <div class="gallery">
        <div class="gallery__stage" data-morph-target tabindex="0" role="region" aria-roledescription="galería" aria-label="Imágenes de ${p.name}. Usa las flechas para cambiar de imagen.">
          ${shots.map((s, i) => `<img src="${s.src}" width="${s.width || 800}" height="${s.height || 1000}" alt="${s.alt}" class="${i === 0 ? 'is-current' : ''}" ${i ? 'aria-hidden="true" loading="lazy"' : 'fetchpriority="high"'} draggable="false" decoding="async">`).join('')}
          <p class="gallery__count num" aria-hidden="true"><span data-gi>01</span> / ${pad(shots.length)}</p>
          <div class="gallery__nav">
            <button type="button" data-g="-1" aria-label="Imagen anterior"><span aria-hidden="true">←</span></button>
            <button type="button" data-g="1" aria-label="Imagen siguiente"><span aria-hidden="true">→</span></button>
          </div>
        </div>
        <div class="thumbs" role="group" aria-label="Elegir imagen">
          ${shots.map((s, i) => `<button type="button" data-thumb="${i}" aria-current="${i === 0}" aria-label="Imagen ${i + 1} de ${shots.length}: ${s.label.toLowerCase()}"><img src="${s.src}" width="${s.width || 800}" height="${s.height || 1000}" alt="" loading="lazy" decoding="async"></button>`).join('')}
        </div>
      </div>

      <div class="info">
        <div class="info__head">
          <p class="eyebrow">${c.numeral} · ${c.name} — ${typeById[p.type].name}</p>
          <h1 class="info__name" id="pdp-name">${p.name}</h1>
          <p class="info__price price">${fmt(p.price)}</p>
        </div>
        <p class="info__short">${p.short}</p>
        <p class="info__color"><span class="swatch" style="background:${p.color.hex}" aria-hidden="true"></span>Color: ${p.color.name}</p>

        ${
          p.oneSize
            ? `<p class="stock ${p.stock.U <= 2 ? 'is-low' : ''}">Talla única · ${p.stock.U > 0 ? 'Disponible' : 'Agotada'}</p>`
            : `<fieldset class="sizes" aria-describedby="size-msg">
            <div class="sizes__head"><legend class="eyebrow">Talla</legend><a class="link" href="#medidas" data-open-measures style="min-height:32px;font-size:13px">Guía de medidas</a></div>
            <div class="sizes__grid">
              ${sizes.map((s) => `<label class="size"><input type="radio" name="size" value="${s}" ${p.stock[s] ? '' : 'disabled'}><span>${s}<span class="visually-hidden">${p.stock[s] ? '' : ', agotada'}</span></span></label>`).join('')}
            </div>
            <p class="field-msg" id="size-msg" aria-live="polite">Elige una talla. Las tachadas están agotadas.</p>
          </fieldset>`
        }
        <div class="buy">
          <button class="btn btn--ink btn--block btn--add" type="button" data-add>Añadir a la cesta · <span class="price">${fmt(p.price)}</span></button>
          <p class="demo-note">Existencias simuladas. Nada de lo que añadas se compra de verdad.</p>
        </div>

        <div class="acc">
          <details open><summary>Descripción</summary><div class="acc__body"><p>${p.description}</p><p class="muted">${p.fit}</p></div></details>
          <details><summary>Composición y cuidados</summary><div class="acc__body"><ul>${p.composition.map((x) => `<li>${x}</li>`).join('')}</ul><ul class="muted">${p.care.map((x) => `<li>${x}</li>`).join('')}</ul></div></details>
          <details id="medidas"><summary>Medidas de la prenda</summary><div class="acc__body">
            <table class="measures"><caption class="visually-hidden">Medidas de ${p.name} por talla, en centímetros</caption>
              <thead><tr><th scope="col">Talla</th>${ms.cols.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${measureRows}</tbody></table>
            <p class="muted" style="font-size:13px">Medidas de la prenda en plano. Referencia ficticia.</p>
          </div></details>
        </div>
        ${inLooks
          .slice(0, 1)
          .map((l) => `<a class="in-look" href="#/lookbook/${l.id}"><span class="frame r-45"><img src="${photo(`look-${pad(l.id)}`)}" width="800" height="1000" alt="" loading="lazy"></span><span class="in-look__label"><span class="eyebrow">Aparece en el lookbook</span><span class="link">Conjunto ${pad(l.id)} · ${l.title} ${ARROW}</span></span></a>`)
          .join('')}
      </div>
    </article>

    <section class="related" aria-labelledby="rel-t">
      <h2 class="display display--s" id="rel-t" data-reveal="lines">${lines(['Completa', 'el conjunto'])}</h2>
      <ul class="grid">${related.map((r) => `<li>${card(r)}</li>`).join('')}</ul>
    </section>

    <div class="buybar" aria-hidden="true" inert>
      <div><p class="buybar__name">${p.name}</p><p class="buybar__price price">${fmt(p.price)}</p></div>
      <button class="btn btn--ink" type="button" data-add-bar>Añadir</button>
    </div>`,
    mount: (el, onCleanup) => mountProduct(el, p, onCleanup),
  };
}

function mountProduct(el, p, onCleanup) {
  // galería
  const stage = $('.gallery__stage', el);
  const imgs = $$('img', stage);
  const thumbs = $$('[data-thumb]', el);
  let gi = 0;
  function show(i) {
    i = (i + imgs.length) % imgs.length;
    if (i === gi) return;
    imgs[gi].classList.remove('is-current');
    imgs[gi].setAttribute('aria-hidden', 'true');
    imgs[i].loading = 'eager';
    imgs[i].classList.add('is-current');
    imgs[i].removeAttribute('aria-hidden');
    gi = i;
    $('[data-gi]', el).textContent = pad(i + 1);
    thumbs.forEach((t, k) => t.setAttribute('aria-current', String(k === i)));
    announce(`Imagen ${i + 1} de ${imgs.length}`);
  }
  $$('[data-g]', el).forEach((b) => b.addEventListener('click', () => show(gi + Number(b.dataset.g))));
  thumbs.forEach((t) => t.addEventListener('click', () => show(Number(t.dataset.thumb))));
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(gi + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(gi - 1); }
  });
  let sx = 0, sy = 0, tr = false;
  stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; tr = true; sx = e.clientX; sy = e.clientY; });
  stage.addEventListener('pointerup', (e) => {
    if (!tr) return;
    tr = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) show(gi + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => (tr = false));

  // talla y cesta
  const fs = $('.sizes', el);
  const msg = $('#size-msg', el);
  const addBtn = $('[data-add]', el);
  const selected = () => (p.oneSize ? 'U' : $('input[name="size"]:checked', el)?.value || '');
  function setMsg(text, error = false) {
    if (!msg) return;
    msg.innerHTML = text;
    msg.classList.toggle('is-error', error);
  }
  fs?.addEventListener('change', () => {
    fs.classList.remove('is-invalid');
    fs.removeAttribute('aria-invalid');
    const s = selected();
    const left = p.stock[s] - cart.qty(p.id, s);
    setMsg(`<span class="stock ${p.stock[s] <= 2 ? 'is-low' : ''}">Talla ${s} · ${p.stock[s] === 1 ? 'Última unidad' : p.stock[s] <= 2 ? `Últimas ${p.stock[s]} unidades` : 'Disponible'}</span>${left <= 0 ? ' — ya tienes todas en la cesta' : ''}`);
  });
  $('[data-open-measures]', el)?.addEventListener('click', (e) => {
    e.preventDefault();
    const d = $('#medidas', el);
    d.open = true;
    d.scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'center' });
    $('summary', d).focus({ preventScroll: true });
  });

  let doneTimer;
  function add() {
    const s = selected();
    if (!s) {
      fs.classList.remove('is-invalid');
      void fs.offsetWidth;
      fs.classList.add('is-invalid');
      fs.setAttribute('aria-invalid', 'true');
      setMsg('Elige una talla para añadir la prenda a la cesta.', true);
      fs.scrollIntoView({ behavior: motion() ? 'smooth' : 'auto', block: 'center' });
      $('input[name="size"]:not(:disabled)', el)?.focus({ preventScroll: true });
      return;
    }
    if (cart.qty(p.id, s) >= p.stock[s]) {
      setMsg('Ya tienes en la cesta todas las unidades disponibles de esta talla.', true);
      toast('No quedan más unidades en esta talla (simulado)');
      return;
    }
    cart.add(p.id, s);
    addBtn.classList.add('is-done');
    addBtn.innerHTML = 'Añadida a la cesta ✓';
    clearTimeout(doneTimer);
    doneTimer = setTimeout(() => {
      addBtn.classList.remove('is-done');
      addBtn.innerHTML = `Añadir a la cesta · <span class="price">${fmt(p.price)}</span>`;
    }, 1800);
    toast(`${p.name} · ${sizeLabel(s)} añadida`, { label: 'Ver cesta', run: () => openCart(addBtn) });
    if (fs) fs.dispatchEvent(new Event('change'));
  }
  addBtn.addEventListener('click', add);

  // barra fija en móvil cuando el botón principal sale de la pantalla
  const bar = $('.buybar', el);
  $('[data-add-bar]', el).addEventListener('click', add);
  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(([en]) => {
      const visible = !en.isIntersecting && !wideMQ.matches;
      bar.classList.toggle('is-visible', visible);
      bar.inert = !visible;
      bar.setAttribute('aria-hidden', String(!visible));
      document.body.classList.toggle('has-buybar', visible);
    });
    obs.observe($('.buy', el));
    onCleanup(() => { obs.disconnect(); document.body.classList.remove('has-buybar'); });
  }
  onCleanup(() => clearTimeout(doneTimer));
}

/* ═══════════════════════ SOBRE FORMA ═══════════════════════ */
function viewAbout() {
  const P = [
    { c: collectionById.planta, im: 'p-voladizo-lateral', alt: 'Chaqueta Voladizo carbón sobre una modelo, vista de tres cuartos.', title: 'Lo que toca el suelo' },
    { c: collectionById.alzado, im: 'p-fuste-lateral', alt: 'Vestido Fuste tierra sobre una modelo, vista de tres cuartos.', title: 'Lo que cae' },
    { c: collectionById.seccion, im: 'p-muro-lateral', alt: 'Jersey Muro grafito sobre una modelo, vista de tres cuartos.', title: 'Lo que hay dentro' },
  ];
  return {
    name: 'about',
    nav: 'sobre',
    title: 'Sobre FORMA',
    html: `
    <section class="about-hero" aria-labelledby="about-t">
      <p class="eyebrow">Sobre FORMA</p>
      <h1 class="display about-hero__title" id="about-t" data-reveal="lines">${lines(['Construir', 'alrededor', 'del cuerpo.'])}</h1>
      <div class="about-hero__media" data-reveal="clip"><div class="frame r-85"><img src="${img('about-wide')}" width="1600" height="1000" alt="Estudio vacío: una escalera blanca y la luz de una ventana proyectada sobre la pared." loading="eager"></div></div>
    </section>
    <section class="about-intro" aria-label="Inspiración">
      <p class="lead" data-reveal="fade">Un arquitecto no dibuja un edificio de una sola vez. Lo dibuja tres veces: en planta, en alzado y en sección. FORMA nace de aplicar esa misma disciplina a la ropa.</p>
      <div class="about-intro__body" data-reveal="fade" style="--d:120">
        <p>Las prendas de esta marca imaginada empiezan como dibujos técnicos: líneas rectas, ángulos claros y medidas que se pueden leer. Solo cuando un cuerpo las lleva aparecen el volumen, la sombra y el movimiento.</p>
        <p class="muted">Por eso las colecciones son pequeñas. Cada pieza tiene que justificar su lugar, como cada muro en un plano.</p>
      </div>
    </section>
    <section class="principles" aria-label="Las tres vistas">
      ${P.map(
        (x, i) => `
        <div class="principle">
          <p class="principle__num" aria-hidden="true" data-reveal="fade">${x.c.numeral}</p>
          <div class="principle__text" data-reveal="fade" style="--d:100">
            <p class="eyebrow">${x.c.numeral} · ${x.c.name}</p>
            <h2 class="principle__title">${x.title}</h2>
            <p>${x.c.text}</p>
            <a class="link" href="#/coleccion?c=${x.c.id}">Ver ${x.c.name} ${ARROW}</a>
          </div>
          <div data-speed="${i % 2 ? -0.04 : 0.05}"><div class="frame r-45" data-reveal="clip"><img src="${photo(x.im)}" width="768" height="1024" alt="${x.alt}" loading="lazy" decoding="async"></div></div>
        </div>`,
      ).join('')}
    </section>
    <section class="quiet" aria-labelledby="quiet-t">
      <p class="eyebrow">Un criterio</p>
      <p class="display display--s" id="quiet-t" data-reveal="fade">Espacio alrededor de la prenda. Espacio dentro de la prenda.</p>
      <a class="btn btn--ink" href="#/coleccion">Ver la colección ${ARROW}</a>
    </section>`,
  };
}

/* ═══════════════════════ FINAL DEL RECORRIDO (DEMOSTRACIÓN) ═══════════════════════ */
function viewCheckout() {
  let step = 1;
  let method = 'estudio';
  let snapshot = null;
  const METHODS = {
    estudio: ['Recogida en el estudio', 'Un estudio que no existe, en una calle inventada.'],
    casa: ['Envío a domicilio simulado', 'No se pide ninguna dirección: el envío es parte de la demostración.'],
  };
  return {
    name: 'checkout',
    nav: '',
    title: 'Final del recorrido (demostración)',
    html: `
    <div class="demo-banner" role="note"><strong>Demo</strong><span>Proceso simulado: FORMA no vende, no cobra y no registra pedidos.</span></div>
    <div class="checkout">
      <header>
        <p class="eyebrow">Final del recorrido</p>
        <h1 class="display display--s" data-reveal="lines">${lines(['Así terminaría', 'la compra.'])}</h1>
        <p class="muted" style="margin-top:18px;max-width:40ch">Este es el último tramo de una tienda conceptual. Muestra el ritmo y los estados del proceso sin pedir datos personales ni de pago.</p>
      </header>
      <div class="co-main">
        <ol class="steps" aria-label="Pasos"><li data-s="1">1 · Revisión</li><li data-s="2">2 · Entrega</li><li data-s="3">3 · Fin</li></ol>
        <div data-panel style="margin-top:28px"></div>
      </div>
    </div>`,
    mount(el, onCleanup) {
      const panel = $('[data-panel]', el);
      const summary = (lines) => `<ul class="co-lines">${lines
        .map((l) => {
          const p = byId[l.id];
          return `<li class="co-line"><img src="${photo(`p-${p.id}-lateral`)}" width="768" height="1024" alt=""><span><strong>${p.name}</strong><br><span class="muted">${sizeLabel(l.size)} · ${l.qty} ${l.qty === 1 ? 'ud.' : 'uds.'}</span></span><span class="price">${fmt(p.price * l.qty)}</span></li>`;
        })
        .join('')}</ul>`;
      function paint(focus = false) {
        $$('.steps li', el).forEach((li) => {
          const s = Number(li.dataset.s);
          li.classList.toggle('is-done', s < step);
          s === step ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current');
        });
        const n = cart.count();
        if (step < 3 && !n) {
          panel.innerHTML = `<div class="co-panel"><div class="empty" style="padding-top:0">
            <span class="empty__mark" aria-hidden="true"></span>
            <h2 class="display display--s">No hay nada<br>que revisar.</h2>
            <p class="muted">La cesta está vacía. Elige una prenda y su talla para recorrer el final de la compra simulada.</p>
            <a class="btn btn--ink" href="#/coleccion">Ver la colección ${ARROW}</a></div></div>`;
        } else if (step === 1) {
          panel.innerHTML = `<div class="co-panel">
            <h2 class="eyebrow" tabindex="-1">Revisión · ${countText(n)}</h2>
            ${summary(cart.lines)}
            <div class="co-total"><span>Subtotal ficticio</span><span class="price">${fmt(cart.subtotal())}</span></div>
            <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--ink" type="button" data-next>Continuar ${ARROW}</button><button class="btn btn--line" type="button" data-edit>Editar la cesta</button></div>
          </div>`;
        } else if (step === 2) {
          panel.innerHTML = `<div class="co-panel">
            <fieldset class="options"><legend class="eyebrow" style="margin-bottom:10px" tabindex="-1">Entrega simulada</legend>
              ${Object.entries(METHODS).map(([k, [t, d]]) => `<label class="option"><input type="radio" name="metodo" value="${k}" ${method === k ? 'checked' : ''}><span><strong>${t}</strong></span><span>${d}</span></label>`).join('')}
            </fieldset>
            <div class="paybox" role="note">
              <h3>Aquí iría el pago</h3>
              <p>En una tienda real, este sería el momento de introducir los datos de pago. En esta demostración no se solicitan, no se guardan y no se procesa ningún cargo.</p>
            </div>
            <div class="co-total"><span>Subtotal ficticio</span><span class="price">${fmt(cart.subtotal())}</span></div>
            <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--ink" type="button" data-finish>Terminar la demostración</button><button class="btn btn--line" type="button" data-back>Volver</button></div>
          </div>`;
        } else {
          const s = snapshot;
          panel.innerHTML = `<div class="co-panel co-done">
            <h2 class="display display--s" tabindex="-1">Recorrido<br>completado.</h2>
            <p>Has llegado al final de FORMA. No se ha hecho ningún cargo ni se ha registrado ningún pedido: lo que acabas de ver es el cierre de una tienda conceptual.</p>
            <p class="muted">Elegiste ${countText(s.count)} por un total ficticio de ${fmt(s.total)} y la opción «${METHODS[s.method][0].toLowerCase()}».</p>
            <div class="co-done__actions">
              <button class="btn btn--ink" type="button" data-reset>Vaciar la cesta y volver al inicio</button>
              <a class="btn btn--line" href="#/proyecto">Ver cómo se hizo</a>
            </div>
          </div>`;
        }
        const p = $('.co-panel', panel);
        if (motion()) p.classList.add('is-in');
        if (focus) $('[tabindex="-1"]', panel)?.focus();
      }
      panel.addEventListener('change', (e) => { if (e.target.name === 'metodo') method = e.target.value; });
      panel.addEventListener('click', (e) => {
        if (e.target.closest('[data-next]')) { step = 2; paint(true); }
        else if (e.target.closest('[data-back]')) { step = 1; paint(true); }
        else if (e.target.closest('[data-edit]')) openCart(e.target.closest('button'));
        else if (e.target.closest('[data-finish]')) {
          snapshot = { count: cart.count(), total: cart.subtotal(), method };
          step = 3; paint(true);
          announce('Demostración terminada. No se ha procesado ningún pedido.');
        } else if (e.target.closest('[data-reset]')) { cart.clear(); navigate('#/'); }
      });
      onCleanup(cart.subscribe(() => { if (step < 3) paint(); }));
      paint();
    },
  };
}

/* ═══════════════════════ PRESENTACIÓN DEL PROYECTO ═══════════════════════ */
function viewProject() {
  const caps = [
    ['Dirección de arte', 'Una marca con un concepto único —la ropa leída como arquitectura— que ordena nombres, colecciones, paleta, composición y fotografía. Marfil, negro suave y piedra; el minio, la imprimación del acero, como único acento de interacción.'],
    ['Imagen coherente', 'Fotografías de campaña con luz suave, estudio marfil y elementos de arquitectura. Las diez fichas muestran cuatro vistas fotográficas de cada prenda; el lookbook reúne seis conjuntos.'],
    ['Diseño de interfaz', 'Retícula editorial de doce columnas que se rompe a propósito: imágenes que cruzan columnas, titulares superpuestos y cambios de escala. Estados vacíos, errores y avisos diseñados con el mismo cuidado que la portada.'],
    ['Movimiento', 'Entrada breve de portada, recortes que se abren al desplazarse, titulares por líneas, ligeras diferencias de velocidad y una transición de imagen compartida del lookbook y el catálogo a la ficha. Todo se desactiva si el sistema pide reducir movimiento.'],
    ['Interacción', 'Lookbook con flechas, rueda, gesto y teclado; puntos que abren cada prenda; filtros y ordenación reales con transiciones FLIP; selección de talla con validación; cesta lateral con cantidades y existencias simuladas.'],
    ['Accesibilidad y rendimiento', 'Diseño móvil primero, objetivos táctiles de 44 px, foco visible, diálogos nativos, regiones anunciadas y textos alternativos descriptivos. Sin dependencias ni librerías: fotos WebP optimizadas, carga diferida y dimensiones reservadas para evitar saltos.'],
  ];
  return {
    name: 'project',
    nav: '',
    title: 'El proyecto',
    html: `
    <div class="project">
      <header class="project__head">
        <p class="eyebrow">Portfolio · AAAIServices</p>
        <h1 class="display display--m" data-reveal="lines">${lines(['FORMA, un', 'concepto de', 'AAAIServices'])}</h1>
        <p class="lead">Una tienda de ropa completa para una marca que no existe. El encargo: demostrar dirección artística, diseño de interfaces, animación, interacción y desarrollo web en una sola experiencia.</p>
      </header>
      <div class="project__cols">
        <section class="project__block" aria-labelledby="pj-fic">
          <h2 id="pj-fic">Qué es ficticio</h2>
          <ul>
            <li>La marca FORMA, sus colecciones, prendas, precios, composiciones y medidas.</li>
            <li>Las existencias: la disponibilidad por talla está simulada.</li>
            <li>La compra: el final del recorrido es una demostración que no pide datos personales ni de pago y no registra pedidos.</li>
            <li>Las imágenes: son ilustraciones generadas por código que interpretan una dirección fotográfica. El sistema está preparado para sustituirlas por fotografía real con las mismas proporciones.</li>
            <li>No hay clientes, reseñas, ventas ni premios. Tampoco compromisos de fabricación o sostenibilidad.</li>
          </ul>
        </section>
        <section class="project__block" aria-labelledby="pj-real">
          <h2 id="pj-real">Qué funciona de verdad</h2>
          <ul>
            <li>La navegación entre inicio, lookbook, colección, fichas, «Sobre FORMA» y el final del recorrido, con enlaces que se pueden compartir.</li>
            <li>Filtros por colección, tipo y talla disponible, combinables, y cuatro ordenaciones.</li>
            <li>La selección de talla: no se puede añadir una prenda sin talla ni superar sus existencias.</li>
            <li>La cesta: cantidades, eliminación, subtotal y estado vacío, conservada durante la visita.</li>
          </ul>
        </section>
      </div>
      <section aria-labelledby="pj-caps">
        <h2 class="eyebrow" id="pj-caps" style="margin-bottom:14px">Capacidades que demuestra</h2>
        <div class="caps">${caps.map(([t, d]) => `<div class="cap" data-reveal="fade"><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
      </section>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <a class="btn btn--ink" href="#/">Empezar el recorrido ${ARROW}</a>
        <a class="btn btn--line" href="#/lookbook">Ir al lookbook</a>
      </div>
    </div>`,
  };
}

function viewNotFound() {
  return {
    name: 'notfound',
    nav: '',
    title: 'Página no encontrada',
    html: `<section class="notfound"><p class="eyebrow">Error 404</p><h1 class="display display--m">Aquí no hay<br>nada construido.</h1><p class="muted">La dirección no corresponde a ninguna página de FORMA.</p><a class="btn btn--ink" href="#/">Volver al inicio ${ARROW}</a></section>`,
  };
}

/* ═══════════════════════ arranque ═══════════════════════ */
renderFooter();
render();
