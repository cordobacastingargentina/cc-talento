// CC Talento v0.1 — arranque, menú, navegación e instalación como app.
let Yo = { sesion: null, admin: false, perfil: null }, hayAtras = false, vuelta = 0;
async function cargarYo() {
  Yo = { sesion: await API.sesion(), admin: false, perfil: null };
  if (Yo.sesion) { const r = await API.rpc('mi_perfil'); Yo.admin = r.admin; Yo.perfil = r.perfil; }
  dibujarMenu();
}
function dibujarMenu() {
  const r = Ruta.actual, ir = r.get('ir'), n = Seleccion.lista.length;
  const en = ir === 'seleccion' ? 'seleccion' : ir === 'admin' ? 'admin' : ['cuenta', 'sumate'].includes(ir) ? 'cuenta' : ir ? '' : 'buscar';
  const items = [['buscar', '', 'Buscar', 'buscar'], ['seleccion', 'ir=seleccion', 'Selección', 'marca'], ['cuenta', Yo.sesion ? 'ir=cuenta' : 'ir=sumate', Yo.sesion ? 'Mi perfil' : 'Sumate', 'persona'], Yo.admin && ['admin', 'ir=admin', 'Panel', 'panel']].filter(Boolean);
  pintar($('#menu'), items.map(([k, q, t, i]) => h`<a href="?${q}" data-ir ${k === en ? new Seguro('aria-current="page"') : ''}>${icono(i)}<span>${t}${k === 'seleccion' && n ? h` <b>${n}</b>` : ''}</span></a>`));
}
async function mostrar() {
  const el = $('#app'), r = Ruta.actual, ir = r.get('ir'), yo = ++vuelta; $$('dialog').forEach(d => d.close()); document.body.classList.remove('quieto');
  el.onclick = el.oninput = el.onchange = el.onsubmit = null; dibujarMenu();
  if (r.get('actor') || r.get('lista') || ir === 'admin' || ir === 'cuenta') pintar(el, h`<div class="cargando" role="status">Cargando…</div>`);
  try {
    if (r.get('actor')) await Pantallas.actor(el, r.get('actor'));
    else if (r.get('lista')) await Pantallas.lista(el, r.get('lista'));
    else if (ir === 'seleccion') Pantallas.seleccion(el);
    else if (ir === 'condiciones') Pantallas.condiciones(el);
    else if (['cuenta', 'sumate', 'admin'].includes(ir)) {
      await yoListo; if (yo !== vuelta) return;
      if (!Yo.sesion) Pantallas.entrar(el, ir === 'sumate' ? 'crear' : 'entrar');
      else if (ir === 'admin' && Yo.admin) await Pantallas.admin(el); else await Pantallas.cuenta(el);
    } else await Pantallas.inicio(el);
  } catch (e) { if (yo === vuelta) { pintar(el, h`<div class="ancho vacio alto"><h1>No pudimos cargar esta pantalla</h1><p>${e.message}</p><button class="btn" id="otra">Reintentar</button></div>`); $('#otra').onclick = async () => { yoListo = cargarYo(); yoListo.catch(() => { }); mostrar(); }; } }
}
async function navegar(q, reemplazar) {
  if (sucio) { if (!await confirmar('Hay cambios sin guardar', 'Si salís ahora se pierden.', 'Salir igual')) return; sucio = false; }
  $('#aviso').hidden = true; Ruta.ir(q, reemplazar); hayAtras = true; mostrar(); scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sumar]');
  if (s) { const a = ultimos[s.dataset.sumar]; if (!a) return; Seleccion.cambiar(a); const si = Seleccion.tiene(a.slug); s.setAttribute('aria-pressed', si); const t = $('span', s); if (t) t.textContent = si ? 'En tu selección' : 'Sumar a mi selección'; if (Ruta.actual.get('ir') === 'seleccion') mostrar(); return; }
  const l = e.target.closest('a[data-ir]'); if (!l || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault(); navegar(l.getAttribute('href').replace(/^\?/, ''));
});
addEventListener('popstate', () => { sucio = false; Ruta.actual = new URLSearchParams(location.search); mostrar(); });

// ----- Instalar como app -----
let instalable; const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone, esIphone = /iphone|ipad/i.test(navigator.userAgent);
function mostrarInstalar() { $$('[data-instalar]').forEach(b => b.hidden = instalada || !(instalable || esIphone)); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalable = e; mostrarInstalar(); });
addEventListener('appinstalled', () => { instalable = null; mostrarInstalar(); });
document.addEventListener('click', async e => { if (!e.target.closest('[data-instalar]')) return; if (instalable) { instalable.prompt(); await instalable.userChoice; instalable = null; mostrarInstalar(); } else ventana(h`<h2>Instalar en iPhone</h2><ol><li>Abrí esta página en Safari.</li><li>Tocá el botón Compartir.</li><li>Elegí "Agregar a inicio".</li></ol>`, 'chica'); });
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });

$('#pie-wsp').href = wsp('¡Hola! Quiero consultar por fotos y videos para mi perfil de actor.');
let yoListo = cargarYo(); yoListo.catch(() => { });
API.alRecuperar(cambiarClave); mostrarInstalar(); mostrar();
