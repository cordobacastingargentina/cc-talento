// CC Talento v0.1 — panel de Córdoba Casting. La base vuelve a verificar que seas administrador en cada acción.
let A, pestana = 'revisar', filtroA = { q: '', estado: '', etiqueta: '' }, marcados = new Set();
const DATOS = { nombre: 'Nombre', foto_medio: 'Plano medio', foto_general: 'Cuerpo entero', foto_extra: 'Foto extra', video_presentacion: 'Presentación', video_reel: 'Reel', video_escena: 'Escena o monólogo' };
const actorDe = id => A.actores.find(a => a.id === id);
const espera = a => a.estado === 'pendiente' || (a.estado === 'aprobado' && a.pendiente);
const diasA = a => Math.ceil((new Date(a.vence) - Date.now()) / 864e5);
const situ = a => a.estado !== 'aprobado' ? ESTADOS[a.estado] : a.oculto ? 'Oculto' : diasA(a) <= 0 ? 'Vencido' : a.pausado ? 'En pausa' : 'Publicado';
const hola = a => `¡Hola ${a.nombre.split(' ')[0]}! Te escribimos de Córdoba Casting. `;
const botonWsp = (a, texto, t = 'WhatsApp') => a.whatsapp ? h`<a class="btn linea" target="_blank" rel="noopener" href="${wspA(a.whatsapp, texto)}">${t}</a>` : '';

Pantallas.admin = async el => {
  document.title = 'Panel | CC Talento'; A = await API.rpc('admin_datos'); dibujarAdmin(el);
  el.onclick = e => clicAdmin(e, el);
  el.oninput = e => { if (e.target.id in { aq: 1, ae: 1, at: 1 }) { filtroA = { q: $('#aq').value, estado: $('#ae').value, etiqueta: $('#at').value }; pintar($('#filas'), filas()); } };
  el.onchange = e => {
    const m = e.target.dataset.marca; if (m) { e.target.checked ? marcados.add(m) : marcados.delete(m); barraMarcados(); }
    if (e.target.dataset.sol) gestion(null, 'solicitud', { id: e.target.dataset.sol, [e.target.name]: e.target.value }, 'Guardado.');
  };
  el.onsubmit = e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    if (e.target.id === 'nlista') gestion(e.submitter, 'lista_crear', d, 'Lista creada. Sumale actores desde la pestaña Actores.');
    if (e.target.id === 'npal') gestion(e.submitter, 'palabra', { ...d, activa: true }, 'Palabra agregada.');
  };
};
async function recargar() { A = await API.rpc('admin_datos'); guardadas = null; const m = $('#app'); if ($('.admin', m)) { const y = scrollY; dibujarAdmin(m); scrollTo(0, y); } }
const accion = (b, quien, a, texto, listo, extra) => trabajar(b, async () => { await API.rpc('admin_accion', { quien, accion: a, texto: texto || '' }); await recargar(); if (listo) aviso(listo, 'bien', extra); return true; });
const gestion = (b, a, d, listo) => trabajar(b, async () => { const r = await API.rpc('admin_gestion', { accion: a, d }); await recargar(); if (listo) aviso(listo, 'bien'); return r; });

function dibujarAdmin(el) {
  const rev = A.actores.filter(espera), nuevas = A.solicitudes.filter(s => s.estado === 'nueva'), ren = A.actores.filter(a => a.estado === 'aprobado' && diasA(a) <= 30);
  const pest = [['revisar', 'Por revisar', rev.length], ['actores', 'Actores', 0], ['solicitudes', 'Solicitudes', nuevas.length], ['listas', 'Listas', 0], ['renovar', 'Renovaciones', ren.length], ['palabras', 'Palabras clave', A.sugerencias.length], ['reportes', 'Reportes', A.reportes.length]];
  const cuerpo = {
    revisar: () => rev.length ? rev.map(tarjetaRevision) : nada('No hay perfiles esperando', 'Los nuevos y los cambios de fotos o videos aparecen acá.'),
    actores: () => h`<div class="filtro-admin"><div><label for="aq">Buscar</label><input id="aq" type="search" value="${filtroA.q}" placeholder="Nombre, mail, palabra, nota"></div><div><label for="ae">Estado</label><select id="ae"><option value="">Todos</option>${['Publicado', 'En revisión', 'Necesita cambios', 'Rechazado', 'Borrador', 'En pausa', 'Oculto', 'Vencido'].map(s => h`<option ${s === filtroA.estado ? new Seguro('selected') : ''}>${s}</option>`)}</select></div>
      <div><label for="at">Etiqueta</label><select id="at"><option value="">Todas</option>${[...new Set(A.actores.flatMap(a => a.etiquetas))].sort().map(t => h`<option ${t === filtroA.etiqueta ? new Seguro('selected') : ''}>${t}</option>`)}</select></div><button class="btn linea" data-exportar>${icono('bajar')} Bajar para Excel</button></div><div id="marcados"></div><div id="filas" class="filas">${filas()}</div>`,
    solicitudes: () => A.solicitudes.length ? A.solicitudes.map(solicitud) : nada('Todavía no hay solicitudes', 'Cuando alguien pida el contacto de un actor, lo vas a ver acá.'),
    listas: () => h`<form id="nlista" class="en-linea"><div><label for="nl">Nueva lista</label><input id="nl" name="nombre" required minlength="2" maxlength="120" placeholder="Proyecto y personaje"></div><button class="btn">Crear lista</button></form>${A.listas.map(l => h`<article class="caja"><div class="fila entre"><h2>${l.nombre}</h2><p class="chico">${plural(l.actores.length, 'actor', 'actores')}, creada el ${fecha(l.creado)}</p></div>
      ${l.actores.length ? h`<ul class="mini">${l.actores.map(actorDe).filter(Boolean).map(a => h`<li><button class="texto" data-abrir-actor="${a.id}">${a.nombre || 'Sin nombre'}</button>${a.visible ? '' : h` <span class="chico">(${situ(a)}, no se muestra)</span>`} <button class="quitar" data-quitar-de="${l.id}" data-actor="${a.id}" aria-label="Quitar a ${a.nombre} de la lista">${icono('cerrar')}</button></li>`)}</ul>` : h`<p>Está vacía. En la pestaña Actores marcá los que quieras y tocá "Agregar a una lista".</p>`}
      <div class="fila">${l.activa ? h`<button class="btn" data-link-lista="${l.token}" data-nombre="${l.nombre}">${icono('compartir')} Compartir link</button><a class="btn linea" href="?lista=${l.token}" data-ir>Ver como el cliente</a>` : h`<p>El link está desactivado.</p>`}<button class="btn linea" data-activar="${l.id}" data-valor="${!l.activa}">${l.activa ? 'Desactivar link' : 'Activar link'}</button><button class="texto peligro" data-borrar-lista="${l.id}">Borrar lista</button></div></article>`)}`,
    renovar: () => ren.length ? h`<p>Los vencidos dejan de verse solos y vuelven cuando el actor renueva. Escribiles con un toque:</p><div class="filas">${ren.sort((a, b) => diasA(a) - diasA(b)).map(a => fila(a, h`<p>${diasA(a) <= 0 ? `Venció el ${fecha(a.vence)}` : `Vence en ${plural(diasA(a), 'día', 'días')}`}</p>${botonWsp(a, hola(a) + `Tu perfil de CC Talento ${diasA(a) <= 0 ? 'venció y no se está mostrando' : 'está por vencer'}. Entrá y renovalo con un toque: ${Ruta.link('ir=cuenta')}`, 'Avisar por WhatsApp')}`))}</div>` : nada('No hay perfiles por vencer', 'Acá aparecen los que vencen en los próximos 30 días y los vencidos.'),
    palabras: () => h`${A.sugerencias.length ? h`<h2>Sugeridas por actores</h2><ul class="mini">${A.sugerencias.map(s => h`<li>${s.palabra} <button class="texto" data-sumar-palabra="${s.palabra}">Agregar</button><button class="texto" data-descartar="${s.id}">Descartar</button></li>`)}</ul>` : ''}
      <form id="npal" class="en-linea"><div><label for="np">Nueva palabra</label><input id="np" name="palabra" required minlength="2" maxlength="40"></div><div><label for="ng">Grupo</label><select id="ng" name="grupo">${['Actuación', 'Habilidades', 'Idiomas y acentos', 'Perfil'].map(g => h`<option>${g}</option>`)}</select></div><div><label for="ns">También se busca como</label><input id="ns" name="sinonimos" placeholder="cantante canta cantar"></div><button class="btn">Agregar</button></form>
      <p class="chico">Tocá una palabra para sacarla o volver a ponerla en la lista. Quienes ya la eligieron la conservan.</p>${[...new Set(A.palabras.map(p => p.grupo))].map(g => h`<h3>${g}</h3><div class="chips">${A.palabras.filter(p => p.grupo === g).map(p => h`<button class="chip" data-palabra="${p.palabra}" aria-pressed="${p.activa}">${p.palabra}</button>`)}</div>`)}`,
    reportes: () => A.reportes.length ? A.reportes.map(r => h`<article class="caja"><h2>${actorDe(r.actor)?.nombre}</h2><p>${r.motivo}</p><p class="chico">${fecha(r.creado)}</p><div class="fila"><button class="btn linea" data-abrir-actor="${r.actor}">Abrir perfil</button><button class="btn linea" data-resolver="${r.id}">Marcar como resuelto</button></div></article>`) : nada('No hay reportes', 'Acá llegan los avisos de perfiles falsos o con problemas.')
  }[pestana]();
  pintar(el, h`<div class="ancho hoja admin"><h1>Panel</h1><div class="pestanas" role="tablist">${pest.map(([k, t, n]) => h`<button role="tab" aria-selected="${k === pestana}" data-pestana="${k}">${t}${n ? h` <b>${n}</b>` : ''}</button>`)}</div><div class="cuerpo">${cuerpo}</div></div>`);
  barraMarcados(); $('[aria-selected=true]', el)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const nada = (t, x) => h`<div class="vacio"><h2>${t}</h2><p>${x}</p></div>`;
const muestra = (k, v) => !v ? h`<p>Lo quitó.</p>` : k.startsWith('foto') ? h`<a href="${API.foto(v)}" target="_blank" rel="noopener"><img src="${API.foto(v)}" alt="${DATOS[k]}"></a>` : k.startsWith('video') ? h`${reproductor(v, DATOS[k]) || h`<p>El link no funciona.</p>`}<a class="chico" href="${v}" target="_blank" rel="noopener">Abrir link</a>` : h`<p>${v}</p>`;
function tarjetaRevision(a) {
  const c = a.estado === 'aprobado' ? a.pendiente : null;
  const claves = c ? Object.keys(DATOS).filter(k => k in c) : Object.keys(DATOS).filter(k => k !== 'nombre' && a[k]);
  return h`<article class="caja revision"><div class="fila entre"><div><h2>${a.nombre}</h2><p>${a.edad} años, ${a.localidad}</p></div><p class="chico">${c ? 'Cambios de un perfil publicado' : 'Perfil nuevo'}, ${fecha(a.enviado)}</p></div>
    ${c ? '' : h`${a.bio ? h`<p class="bio">${a.bio}</p>` : ''}<div class="chips">${a.palabras.map(p => h`<span class="chip">${p}</span>`)}</div>`}
    <div class="material">${claves.map(k => h`<figure><figcaption>${DATOS[k]}${c ? ' nuevo' : ''}</figcaption>${muestra(k, (c || a)[k])}</figure>`)}</div>
    <div class="fila"><button class="btn" data-aprobar="${a.id}">${c ? 'Aprobar cambios' : 'Aprobar y publicar'}</button><button class="btn linea" data-cambios="${a.id}">${c ? 'No aprobar' : 'Pedir cambios'}</button>${c ? '' : h`<button class="btn linea" data-rechazar="${a.id}">Rechazar</button>`}<button class="texto" data-abrir-actor="${a.id}">Ver ficha completa</button></div></article>`;
}
const fila = (a, extra, antes) => h`<div class="fila-actor">${antes || ''}${a.foto_medio ? h`<img src="${API.foto(a.foto_medio)}" alt="" loading="lazy">` : h`<span class="sin-foto"></span>`}<button class="texto" data-abrir-actor="${a.id}">${a.nombre || a.email}</button>${extra}</div>`;
function filtrados() {
  const q = norm(filtroA.q).split(/\s+/).filter(Boolean);
  return A.actores.filter(a => (!filtroA.estado || situ(a) === filtroA.estado) && (!filtroA.etiqueta || a.etiquetas.includes(filtroA.etiqueta)) && q.every(t => norm([a.nombre, a.email, a.whatsapp, a.localidad, a.bio, ...a.palabras, ...a.etiquetas, ...a.historial.map(x => x.texto)].join(' ')).includes(t)));
}
const filas = () => { const l = filtrados(); return l.length ? l.map(a => fila(a, h`<p>${a.edad ? `${a.edad} años, ` : ''}${a.localidad}</p><p>${situ(a)}</p><p class="chico">${a.etiquetas.join(', ')}</p>`, h`<input type="checkbox" data-marca="${a.id}" ${marcados.has(a.id) ? new Seguro('checked') : ''} aria-label="Marcar a ${a.nombre}">`)) : nada('Ningún actor coincide', 'Probá con otra búsqueda.'); };
function barraMarcados() { pintar($('#marcados'), marcados.size ? h`<div class="fila marcados"><p>${plural(marcados.size, 'marcado', 'marcados')}</p><button class="btn" data-a-lista>Agregar a una lista</button><button class="texto" data-desmarcar>Desmarcar</button></div>` : ''); }
const solicitud = s => h`<article class="caja"><div class="fila entre"><div><h2>${s.proyecto}</h2><p>${s.nombre}${s.organizacion ? `, ${s.organizacion}` : ''}</p></div><p class="chico">${fecha(s.creado)}</p></div>
  <dl>${[['Fechas', s.fechas], ['Pago', s.pago], ['Mensaje', s.mensaje], ['Email', s.email], ['WhatsApp', s.whatsapp]].filter(x => x[1]).map(([t, v]) => h`<dt>${t}</dt><dd>${v}</dd>`)}</dl>
  <h3>Actores pedidos</h3><div class="filas">${s.actores.map(actorDe).filter(Boolean).map(a => fila(a, botonWsp(a, hola(a) + `Hay una propuesta para vos: "${s.proyecto}"${s.fechas ? `, ${s.fechas}` : ''}${s.pago ? `. ${s.pago}` : ''}. ¿Te interesa que pasemos tu contacto?`, 'Consultarle')))}</div>
  <div class="dos"><div><label for="se${s.id}">Estado</label><select id="se${s.id}" name="estado" data-sol="${s.id}">${[['nueva', 'Nueva'], ['en_curso', 'En curso'], ['cerrada', 'Cerrada']].map(([k, t]) => h`<option value="${k}" ${k === s.estado ? new Seguro('selected') : ''}>${t}</option>`)}</select></div><div><label for="sn${s.id}">Nota interna</label><input id="sn${s.id}" name="nota" data-sol="${s.id}" value="${s.nota}" maxlength="1500"></div></div>
  <div class="fila"><a class="btn linea" href="mailto:${s.email}?subject=${encodeURIComponent('Tu solicitud en CC Talento: ' + s.proyecto)}">Responder por mail</a>${s.whatsapp ? h`<a class="btn linea" target="_blank" rel="noopener" href="${wspA(s.whatsapp, `¡Hola ${s.nombre.split(' ')[0]}! Te escribimos de Córdoba Casting por tu solicitud para "${s.proyecto}". `)}">Responder por WhatsApp</a>` : ''}<button class="texto peligro" data-borrar-sol="${s.id}">Borrar</button></div></article>`;

function abrirActor(id) {
  const a = actorDe(id); if (!a) return; const T = { nota: 'Nota', contacto: 'Contacto', decision: 'Decisión' };
  const d = ventana(h`<div class="detalle"><div class="fila-actor">${a.foto_medio ? h`<img src="${API.foto(a.foto_medio)}" alt="">` : ''}<div><h2>${a.nombre || 'Sin nombre'}</h2><p>${a.edad ? `${a.edad} años, ` : ''}${a.localidad}</p><p><strong>${situ(a)}</strong>${a.vence ? `, vence el ${fecha(a.vence)}` : ''}</p></div></div>
    <dl><dt>WhatsApp</dt><dd>${a.whatsapp || 'Sin cargar'}</dd><dt>Email</dt><dd>${a.email}</dd><dt>Nacimiento</dt><dd>${fecha(a.nacimiento) || 'Sin cargar'}</dd>${a.motivo ? h`<dt>Motivo</dt><dd>${a.motivo}</dd>` : ''}</dl>
    <div class="fila">${botonWsp(a, hola(a))}<a class="btn linea" href="mailto:${a.email}">Mail</a>${a.visible ? h`<a class="btn linea" href="?actor=${a.slug}" data-ir data-cerrar>Ver público</a>` : ''}</div>
    <form data-f="etiquetas"><label for="det">Etiquetas internas, separadas por coma</label><div class="junto"><input id="det" value="${a.etiquetas.join(', ')}"><button class="btn linea">Guardar</button></div></form>
    <h3>Historial interno</h3><form data-f="hist"><div class="junto"><select id="dht" aria-label="Tipo">${Object.entries(T).map(([k, t]) => h`<option value="${k}">${t}</option>`)}</select><input id="dhx" required maxlength="2000" aria-label="Texto" placeholder="Audicionó para…"><button class="btn linea">Agregar</button></div></form>
    <ul class="historial">${a.historial.map(x => h`<li><span class="chico">${T[x.tipo]}, ${fecha(x.creado)}</span><p>${x.texto}</p><button class="quitar" data-hb="${x.id}" aria-label="Borrar esta entrada">${icono('cerrar')}</button></li>`)}</ul>
    <h3>Material</h3><div class="material">${Object.keys(DATOS).filter(k => k !== 'nombre' && a[k]).map(k => h`<figure><figcaption>${DATOS[k]}</figcaption>${muestra(k, a[k])}</figure>`)}</div>
    <div class="fila pie">${a.estado === 'aprobado' ? h`<button class="btn linea" data-x="${a.oculto ? 'mostrar' : 'ocultar'}">${a.oculto ? 'Volver a mostrar' : 'Ocultar perfil'}</button><button class="btn linea" data-x="cambios">Pedir cambios</button><button class="btn linea" data-x="renovar">Renovar un año</button>` : ''}<button class="texto peligro" data-x="eliminar">Eliminar definitivamente</button></div></div>`, 'ancha');
  const otra = async p => { if (await p) { d.close(); abrirActor(id); } };
  d.addEventListener('submit', e => { e.preventDefault(); e.target.dataset.f === 'hist' ? otra(accion(e.submitter, id, $('#dht', d).value, $('#dhx', d).value)) : otra(accion(e.submitter, id, 'etiquetas', $('#det', d).value, 'Etiquetas guardadas.')); });
  d.addEventListener('click', async e => {
    const hb = e.target.closest('[data-hb]'); if (hb) otra(gestion(hb, 'historial_borrar', { id: hb.dataset.hb }));
    const b = e.target.closest('[data-x]'), x = b?.dataset.x; if (!x) return;
    if (x === 'eliminar') { if (await confirmar(`¿Eliminar a ${a.nombre || a.email}?`, 'Se borran su cuenta, sus fotos y todo su historial. No se puede deshacer.', 'Eliminar')) trabajar(b, async () => { await API.rpc('admin_accion', { quien: id, accion: 'eliminar', texto: '' }); await API.limpiar(id).catch(() => { }); d.close(); marcados.delete(id); await recargar(); aviso('Perfil eliminado.', 'bien'); }); }
    else if (x === 'cambios') pedirCambios(id, 'cambios', b).then(r => r && d.close());
    else otra(accion(b, id, x, '', 'Listo.'));
  });
}
async function pedirCambios(id, a, b) {
  const p = actorDe(id), m = await pedirTexto(a === 'rechazar' ? 'Rechazar perfil' : p.pendiente ? 'No aprobar los cambios' : 'Pedir cambios', 'El actor va a leer este motivo en su perfil.', 'Guardar motivo', ['La foto tiene poca luz.', 'No se ve bien la cara.', 'El video no se reproduce.', 'Falta presentarte en el video.']);
  if (!m) return; const ofrece = / foto| luz|cara|video/i.test(m) ? ' Si querés, también podemos hacerte las fotos o el video.' : '';
  return accion(b, id, a, m, 'Motivo guardado.', botonWsp(p, hola(p) + `Revisamos tu perfil de CC Talento y necesitamos un cambio: ${m} Podés corregirlo acá: ${Ruta.link('ir=cuenta')}.${ofrece}`, 'Avisarle por WhatsApp'));
}
async function clicAdmin(e, el) {
  const en = s => e.target.closest(`[data-${s}]`); let b;
  if (b = en('pestana')) { pestana = b.dataset.pestana; dibujarAdmin(el); scrollTo(0, 0); }
  if (b = en('abrir-actor')) abrirActor(b.dataset.abrirActor);
  if (b = en('aprobar')) { const a = actorDe(b.dataset.aprobar); accion(b, a.id, 'aprobar', '', a.pendiente ? 'Cambios publicados.' : 'Perfil publicado.', a.pendiente ? '' : botonWsp(a, hola(a) + `¡Tu perfil de CC Talento ya está publicado! Compartilo: ${Ruta.link('actor=' + a.slug)}`, 'Avisarle por WhatsApp')); }
  if (b = en('cambios')) pedirCambios(b.dataset.cambios, 'cambios', b);
  if (b = en('rechazar')) pedirCambios(b.dataset.rechazar, 'rechazar', b);
  if (en('desmarcar')) { marcados.clear(); dibujarAdmin(el); }
  if (en('a-lista')) {
    const d = ventana(h`<h2>Agregar a una lista</h2>${A.listas.length ? h`<div class="opciones">${A.listas.map(l => h`<button class="btn linea" data-l="${l.id}">${l.nombre}</button>`)}</div>` : ''}<form><label for="ln">${A.listas.length ? 'O creá una nueva' : 'Nombre de la lista'}</label><div class="junto"><input id="ln" required minlength="2" maxlength="120" placeholder="Proyecto y personaje"><button class="btn">Crear</button></div></form>`, 'chica');
    const sumar = (x, id) => gestion(x, 'lista_agregar', { id, actores: [...marcados] }).then(r => { if (r) { d.close(); marcados.clear(); pestana = 'listas'; dibujarAdmin(el); aviso('Actores agregados a la lista.', 'bien'); } });
    d.addEventListener('click', x => { const l = x.target.closest('[data-l]'); if (l) sumar(l, l.dataset.l); });
    $('form', d).onsubmit = async x => { x.preventDefault(); const r = await gestion(x.submitter, 'lista_crear', { nombre: $('#ln', d).value }); if (r) sumar(null, r.id); };
  }
  if (b = en('link-lista')) compartir(b.dataset.nombre, Ruta.link('lista=' + b.dataset.linkLista));
  if (b = en('activar')) gestion(b, 'lista_activa', { id: b.dataset.activar, activa: b.dataset.valor === 'true' });
  if (b = en('quitar-de')) gestion(b, 'lista_quitar', { id: b.dataset.quitarDe, actor: b.dataset.actor });
  if ((b = en('borrar-lista')) && await confirmar('¿Borrar la lista?', 'El link deja de funcionar. Los perfiles no se tocan.', 'Borrar lista')) gestion(b, 'lista_borrar', { id: b.dataset.borrarLista });
  if ((b = en('borrar-sol')) && await confirmar('¿Borrar la solicitud?', 'No se puede deshacer.', 'Borrar')) gestion(b, 'solicitud_borrar', { id: b.dataset.borrarSol });
  if (b = en('resolver')) gestion(b, 'reporte_resolver', { id: b.dataset.resolver });
  if (b = en('descartar')) gestion(b, 'sugerencia_borrar', { id: b.dataset.descartar });
  if (b = en('sumar-palabra')) { $('#np').value = b.dataset.sumarPalabra; $('#ng').focus(); }
  if (b = en('palabra')) { const p = A.palabras.find(x => x.palabra === b.dataset.palabra); gestion(b, 'palabra', { ...p, activa: !p.activa }); }
  if (en('exportar')) {
    const celda = v => { let t = String(v ?? ''); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
    const csv = [['Nombre', 'Estado', 'Edad', 'Nacimiento', 'Localidad', 'Género', 'WhatsApp', 'Email', 'Palabras clave', 'Etiquetas', 'Vence', 'Presentación', 'Reel', 'Escena'], ...filtrados().map(a => [a.nombre, situ(a), a.edad, a.nacimiento, a.localidad, a.genero, a.whatsapp, a.email, a.palabras.join(', '), a.etiquetas.join(', '), a.vence?.slice(0, 10), a.video_presentacion, a.video_reel, a.video_escena])].map(f => f.map(celda).join(';')).join('\r\n');
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' })); l.download = `cc-talento-${new Date().toLocaleDateString('sv')}.csv`; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
  }
}
