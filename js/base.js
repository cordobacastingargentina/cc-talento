// CC Talento v0.1 — herramientas compartidas por todas las pantallas.
// h`...` arma HTML y protege solo todo lo que se inserta, para que nadie pueda meter código en un perfil.
class Seguro { constructor(s) { this.s = s; } toString() { return this.s; } }
const escapar = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const poner = v => Array.isArray(v) ? v.map(poner).join('') : v instanceof Seguro ? v.s : v === false || v == null ? '' : escapar(v);
const h = (t, ...v) => new Seguro(t.reduce((a, s, i) => a + s + (i < v.length ? poner(v[i]) : ''), ''));

const $ = (s, en = document) => en.querySelector(s);
const $$ = (s, en = document) => [...en.querySelectorAll(s)];
const pintar = (el, html) => { if (el) el.innerHTML = poner(html); };
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const fecha = d => d ? new Date(d.length === 10 ? d + 'T12:00:00' : d).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const plural = (n, uno, muchos) => `${n} ${n === 1 ? uno : muchos}`;

const trazo = { buscar: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21', persona: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c.6-4.4 3.7-6.5 8-6.500s7.4 2.1 8 6.5',
  marca: 'M6 3.500h12V21l-6-4.500L6 21Z', panel: 'M4 4h7v7H4ZM13 4h7v7h-7ZM4 13h7v7H4ZM13 13h7v7h-7Z', filtro: 'M4 6h16M7 12h10M10 18h4', cerrar: 'M5 5l14 14M19 5 5 19',
  compartir: 'M12 15V3M7.5 7 12 3l4.5 4M5 12v8h14v-8', volver: 'M15 5l-7 7 7 7', bajar: 'M12 3v12M7.5 11 12 15l4.5-4M5 20h14' };
const icono = n => new Seguro(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${trazo[n]}"/></svg>`);

// ----- Avisos y ventanas -----
let relojAviso;
function aviso(texto, tipo = '', accion) {
  const a = $('#aviso'); a.className = tipo; pintar(a, h`<span>${texto}</span>${accion || ''}`); a.hidden = false;
  clearTimeout(relojAviso); relojAviso = setTimeout(() => a.hidden = true, accion ? 12000 : 5000);
}
function ventana(html, clase = '') {
  const d = document.createElement('dialog'); d.className = clase;
  pintar(d, h`<button class="cerrar" type="button" data-cerrar aria-label="Cerrar">${icono('cerrar')}</button>${html}`);
  document.body.append(d); d.showModal();
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); });
  d.addEventListener('close', () => d.remove());
  return d;
}
const confirmar = (titulo, texto, boton, peligro = true) => new Promise(listo => {
  const d = ventana(h`<h2>${titulo}</h2><p>${texto}</p><div class="fila"><button class="btn ${peligro ? 'rojo' : ''}" data-si>${boton}</button><button class="btn linea" data-cerrar>Cancelar</button></div>`, 'chica');
  let si = false; $('[data-si]', d).onclick = () => { si = true; d.close(); };
  d.addEventListener('close', () => listo(si));
});
const pedirTexto = (titulo, ayuda, boton, opciones = []) => new Promise(listo => {
  const d = ventana(h`<form><h2>${titulo}</h2><label for="pt">${ayuda}</label>${opciones.length ? h`<div class="chips">${opciones.map(o => h`<button type="button" class="chip" data-op="${o}">${o}</button>`)}</div>` : ''}
    <textarea id="pt" rows="4" required maxlength="500"></textarea><button class="btn">${boton}</button></form>`, 'chica');
  let r = null; $$('[data-op]', d).forEach(b => b.onclick = () => { const t = $('#pt', d); t.value = (t.value ? t.value.trim() + ' ' : '') + b.dataset.op; t.focus(); });
  $('form', d).onsubmit = e => { e.preventDefault(); r = $('#pt', d).value.trim(); if (r) d.close(); };
  d.addEventListener('close', () => listo(r));
});
// Bloquea el botón mientras trabaja y muestra el error si algo falla.
async function trabajar(boton, fn) {
  if (boton?.disabled) return; const antes = boton?.innerHTML;
  if (boton) { boton.disabled = true; boton.setAttribute('aria-busy', 'true'); }
  try { return await fn(); } catch (e) { aviso(e.message, 'mal'); return undefined; }
  finally { if (boton?.isConnected) { boton.disabled = false; boton.removeAttribute('aria-busy'); boton.innerHTML = antes; } }
}
async function copiar(texto, listo = 'Link copiado') {
  try { await navigator.clipboard.writeText(texto); aviso(listo, 'bien'); }
  catch { ventana(h`<h2>Copiá el link</h2><input readonly value="${texto}" aria-label="Link">`, 'chica').querySelector('input').select(); }
}
async function compartir(titulo, url) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: titulo, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copiar(url);
}

// ----- WhatsApp y videos -----
const wsp = texto => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
function numeroWsp(t) { // deja el número como lo necesita wa.me
  let n = String(t || '').replace(/\D/g, '').replace(/^00/, ''); if (!n) return '';
  const extranjero = String(t).trim().startsWith('+') && !n.startsWith('54'); if (extranjero) return n;
  if (n.startsWith('54') && n.length > 10) n = n.slice(2).replace(/^9/, '');
  n = n.replace(/^0/, ''); if (n.length === 12) n = n.replace(/^(\d{2,4}?)15(\d{6,8})$/, (m, a, b) => a.length + b.length === 10 ? a + b : m);
  return n.length === 10 ? '549' + n : n;
}
const wspA = (tel, texto) => `https://wa.me/${numeroWsp(tel)}?text=${encodeURIComponent(texto)}`;
function video(u) { // acepta los formatos habituales de YouTube y Vimeo, incluso shorts y no listados
  try {
    const x = new URL(u), host = x.hostname.replace(/^(www|m|player)\./, ''), p = x.pathname.split('/').filter(Boolean);
    if (host === 'youtu.be' || host === 'youtube.com') {
      const id = host === 'youtu.be' ? p[0] : x.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(p[0]) ? p[1] : '');
      return /^[\w-]{11}$/.test(id || '') ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : '';
    }
    if (host === 'vimeo.com') {
      const i = p.findIndex(s => /^\d{6,}$/.test(s)); if (i < 0) return '';
      const clave = x.searchParams.get('h') || (/^[0-9a-f]{8,}$/.test(p[i + 1] || '') ? p[i + 1] : '');
      return `https://player.vimeo.com/video/${p[i]}${clave ? '?h=' + clave : ''}`;
    }
  } catch { } return '';
}
const reproductor = (u, titulo) => { const e = video(u); return e ? h`<div class="video"><iframe src="${e}" title="${titulo}" loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ''; };

// ----- Rutas: ?actor=...  ?lista=...  ?ir=cuenta -----
const Ruta = {
  actual: new URLSearchParams(location.search),
  link(q) { return location.origin + location.pathname + (q ? '?' + q : ''); },
  ir(q = '', reemplazar) {
    this.actual = new URLSearchParams(q);
    if (window.DEMO) return;
    if (reemplazar && location.search === (q ? '?' + q : '')) return; // no tocar los links de acceso que llegan por mail
    try { history[reemplazar ? 'replaceState' : 'pushState']({}, '', location.pathname + (q ? '?' + q : '')); } catch { }
  }
};
// Selección de actores de quien está buscando (queda guardada en su navegador)
const Seleccion = {
  lista: (() => { try { return JSON.parse(localStorage.getItem('cct_seleccion')) || []; } catch { return []; } })(),
  tiene(s) { return this.lista.some(a => a.slug === s); },
  cambiar(a) {
    this.tiene(a.slug) ? this.lista = this.lista.filter(x => x.slug !== a.slug) : this.lista.push({ slug: a.slug, nombre: a.nombre, foto_medio: a.foto_medio, edad: a.edad, localidad: a.localidad });
    this.guardar();
  },
  guardar() { try { localStorage.setItem('cct_seleccion', JSON.stringify(this.lista)); } catch { } dibujarMenu(); }
};
