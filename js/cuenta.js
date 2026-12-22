// CC Talento v0.1 — cuenta del actor: entrar, armar la ficha, renovar, pausar y borrar.
const SERVICIO = {
  fotos: ['¿No tenés fotos de casting?', 'Te las sacamos nosotros.', '¡Hola! Estoy armando mi perfil en CC Talento y necesito fotos de casting.'],
  video: ['¿Te falta el video de presentación, el reel o una escena?', 'Los grabamos con vos.', '¡Hola! Estoy armando mi perfil en CC Talento y necesito grabar mi video de presentación, reel o escena.']
};
const oferta = k => h`<p class="oferta"><strong>${SERVICIO[k][0]}</strong> ${SERVICIO[k][1]} <a href="${wsp(SERVICIO[k][2])}" target="_blank" rel="noopener">Consultar por WhatsApp</a></p>`;

Pantallas.entrar = (el, modo = 'entrar') => {
  document.title = 'Mi perfil | CC Talento'; const crear = modo === 'crear';
  pintar(el, h`<div class="ancho hoja angosta"><h1>${crear ? 'Creá tu perfil' : 'Entrá a tu perfil'}</h1>
    <p>${crear ? 'Es gratis. Vas a necesitar dos fotos y el link a un video de presentación. Podés guardar y seguir después.' : 'Con el mail y la contraseña que usaste al crearlo.'}</p>
    <form><label for="em">Email</label><input id="em" type="email" required autocomplete="email"><label for="pw">Contraseña</label><input id="pw" type="password" required minlength="${crear ? 8 : 1}" autocomplete="${crear ? 'new-password' : 'current-password'}">${crear ? h`<p class="chico">Al menos 8 caracteres.</p>` : ''}
    <button class="btn">${crear ? 'Crear cuenta' : 'Entrar'}</button></form>
    <p>${crear ? h`¿Ya tenés cuenta? <button class="texto" data-modo="entrar">Entrar</button>` : h`¿Todavía no tenés perfil? <button class="texto" data-modo="crear">Crear uno</button><br><button class="texto" data-olvide>Olvidé mi contraseña</button>`}</p></div>`);
  $('form', el).onsubmit = e => {
    e.preventDefault(); const m = $('#em').value.trim(), c = $('#pw').value;
    trabajar(e.submitter, async () => {
      if (crear && !await API.crear(m, c)) return pintar(el, h`<div class="ancho hoja angosta"><h1>Confirmá tu mail</h1><p>Te mandamos un mensaje a ${m}. Abrí el link que trae para seguir con tu perfil. Si no aparece, mirá en correo no deseado.</p></div>`);
      if (!crear) await API.entrar(m, c);
      await cargarYo(); navegar('ir=cuenta', true);
    });
  };
  el.onclick = e => {
    const b = e.target.closest('[data-modo]'); if (b) Pantallas.entrar(el, b.dataset.modo);
    if (e.target.closest('[data-olvide]')) { const m = $('#em'); if (!m.checkValidity()) { aviso('Escribí tu mail y volvé a tocar "Olvidé mi contraseña".'); return m.focus(); } trabajar(e.target, async () => { await API.recuperar(m.value.trim()); aviso('Si ese mail tiene cuenta, te mandamos un link para cambiar la contraseña.', 'bien'); }); }
  };
};
function cambiarClave() {
  const d = ventana(h`<form><h2>Elegí una contraseña nueva</h2><label for="nc">Contraseña</label><input id="nc" type="password" minlength="8" required autocomplete="new-password"><p class="chico">Al menos 8 caracteres.</p><button class="btn">Guardar contraseña</button></form>`, 'chica');
  $('form', d).onsubmit = e => { e.preventDefault(); trabajar(e.submitter, async () => { await API.nuevaClave($('#nc', d).value); d.close(); aviso('Contraseña guardada.', 'bien'); }); };
}

// ----- Fotos -----
async function abrirImagen(archivo) {
  if (!archivo.type.startsWith('image/')) throw new Error('Ese archivo no es una imagen.');
  if (archivo.size > 25e6) throw new Error('La foto pesa más de 25 MB. Elegí una más liviana.');
  const img = new Image(); img.src = URL.createObjectURL(archivo);
  try { await img.decode(); } catch { throw new Error('No pudimos abrir esa foto. Probá con una en JPG o PNG.'); }
  if (Math.min(img.naturalWidth, img.naturalHeight) < 400) throw new Error('La foto es muy chica. Necesitamos al menos 400 píxeles de lado.');
  return img;
}
async function exportar(img, x, y, w, alto, sw, sh) {
  const c = document.createElement('canvas'); c.width = Math.round(sw); c.height = Math.round(sh);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, x, y, w, alto, 0, 0, c.width, c.height);
  const a = tipo => new Promise(r => c.toBlob(r, tipo, .86)); let b = await a('image/webp'); if (!b || b.type !== 'image/webp') b = await a('image/jpeg'); return b;
}
// Encuadre manual: la persona acomoda su foto para que la cara entre completa.
const encuadrar = img => new Promise(listo => {
  const d = ventana(h`<h2>Encuadrá tu foto</h2><p>Arrastrá la foto. La cara tiene que entrar completa.</p><div class="marco" tabindex="0" aria-label="Encuadre. Movelo con las flechas."></div>
    <label for="zoom">Acercar</label><input id="zoom" type="range" min="1" max="3" step=".01" value="1"><button class="btn" data-usar>Usar esta foto</button>`, 'chica');
  const m = $('.marco', d); m.append(img); const W = m.clientWidth, H = m.clientHeight, iw = img.naturalWidth, ih = img.naturalHeight, min = Math.max(W / iw, H / ih);
  let z = 1, x = (W - iw * min) / 2, y = 0, de, r = null;
  const ver = () => { const s = min * z; x = Math.min(0, Math.max(W - iw * s, x)); y = Math.min(0, Math.max(H - ih * s, y)); img.style.cssText = `width:${iw * s}px;transform:translate(${x}px,${y}px)`; }; ver();
  m.onpointerdown = e => { m.setPointerCapture(e.pointerId); de = [e.clientX - x, e.clientY - y]; }; m.onpointermove = e => { if (de) { x = e.clientX - de[0]; y = e.clientY - de[1]; ver(); } }; m.onpointerup = m.onpointercancel = () => de = null;
  m.onkeydown = e => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]; if (k) { e.preventDefault(); x += k[0]; y += k[1]; ver(); } };
  $('#zoom', d).oninput = e => { const n = +e.target.value; x = W / 2 - (W / 2 - x) * n / z; y = H * .1 - (H * .1 - y) * n / z; z = n; ver(); };
  $('[data-usar]', d).onclick = async () => { const s = min * z, w = W / s, a = H / s, sw = Math.min(960, w); r = await exportar(img, -x / s, -y / s, w, a, sw, sw * 1.25); d.close(); };
  d.addEventListener('close', () => { URL.revokeObjectURL(img.src); listo(r); });
});

const ESTADOS = { borrador: 'Borrador', pendiente: 'En revisión', aprobado: 'Publicado', cambios: 'Necesita cambios', rechazado: 'Rechazado' };
Pantallas.cuenta = async el => {
  const p = Yo.perfil || {}, o = await opciones(); document.title = 'Mi perfil | CC Talento';
  const v = { ...p, ...(p.pendiente || {}) }, estado = p.estado || 'borrador', publicado = estado === 'aprobado';
  const fotos = { foto_medio: v.foto_medio || '', foto_general: v.foto_general || '', foto_extra: v.foto_extra || '' }; let elegidas = [...(v.palabras || [])];
  const dias = p.vence ? Math.ceil((new Date(p.vence) - Date.now()) / 864e5) : 0;
  const situacion = {
    borrador: ['', 'Completá tu ficha', 'Cuando esté lista, enviala. La revisamos antes de publicarla.'],
    pendiente: ['', 'Tu perfil está en revisión', 'Te avisamos cuando esté publicado. Mientras tanto podés corregirlo.'],
    cambios: ['mal', 'Tu perfil necesita cambios', p.motivo], rechazado: ['mal', 'No pudimos aprobar tu perfil', p.motivo],
    aprobado: p.oculto ? ['mal', 'Tu perfil está oculto', 'Lo ocultó Córdoba Casting. Escribinos para saber por qué.'] : dias <= 0 ? ['mal', 'Tu perfil venció y no se está mostrando', 'Si todo sigue igual, renovalo con un toque. Si algo cambió, corregilo y guardá.']
      : p.pausado ? ['', 'Tu perfil está en pausa', 'Nadie lo ve hasta que lo reactives.'] : ['bien', 'Tu perfil está publicado', dias <= 30 ? `Vence en ${plural(dias, 'día', 'días')}. Renovalo para que se siga viendo.` : `Se muestra hasta el ${fecha(p.vence)}.`]
  }[estado];
  const casilla = (k, t, ayuda) => h`<div class="subida" data-foto="${k}"><div class="vista"></div><strong>${t}</strong><p class="chico">${ayuda}</p><label class="btn linea"><input type="file" accept="image/*" class="oculto" data-archivo="${k}" aria-label="Elegir ${t.toLowerCase()}"><span>Elegir foto</span></label>${k === 'foto_extra' ? h`<button type="button" class="texto" data-quitar="${k}" hidden>Quitar</button>` : ''}</div>`;
  const link = (k, t, opc) => h`<label for="${k}">${t}${opc ? h` <i>opcional</i>` : ''}</label><input id="${k}" name="${k}" type="url" inputmode="url" maxlength="290" value="${v[k] || ''}" placeholder="https://youtu.be/… o https://vimeo.com/…"><p class="chico estado" data-de="${k}"></p>`;
  pintar(el, h`<div class="ancho hoja ficha"><div class="fila entre"><h1>Mi perfil</h1><button class="texto" data-salir>Cerrar sesión</button></div>
    <div class="situacion ${situacion[0]}"><div><h2>${situacion[1]}</h2><p>${situacion[2] || ''}</p>${publicado && p.motivo && !p.pendiente ? h`<p><strong>No aprobamos tu último cambio:</strong> ${p.motivo}</p>` : ''}${p.pendiente ? h`<p>Tus fotos, videos o nombre nuevos están en revisión. Mientras tanto se ve la versión anterior.</p>` : ''}</div>
      <div class="fila">${publicado ? h`${dias <= 30 ? h`<button class="btn" data-renovar>Sigue todo igual, renovar</button>` : ''}${dias > 0 && !p.pausado && !p.oculto ? h`<a class="btn linea" href="?actor=${p.slug}" data-ir>Ver perfil</a><button class="btn linea" data-compartir>${icono('compartir')} Compartir</button>` : ''}` : ''}${Yo.admin ? h`<a class="btn linea" href="?ir=admin" data-ir>Ir al panel</a>` : ''}</div></div>
    <form id="ficha" novalidate>
      <section><h2>Tus datos</h2><div class="dos"><div><label for="nombre">Nombre artístico</label><input id="nombre" name="nombre" maxlength="80" value="${v.nombre || ''}" autocomplete="name"></div>
        <div><label for="loc">Localidad</label><input id="loc" name="localidad" maxlength="80" value="${v.localidad || ''}" list="locs"><datalist id="locs">${[...new Set(['Córdoba Capital', 'Villa Carlos Paz', 'Villa Allende', 'Río Ceballos', 'Unquillo', 'La Calera', 'Alta Gracia', 'Jesús María', 'Río Cuarto', 'Villa María', 'San Francisco', 'Cosquín', 'La Falda', 'Mina Clavero', 'Villa Dolores', ...o.localidades])].map(l => h`<option value="${l}">`)}</datalist></div>
        <div><label for="nac">Fecha de nacimiento</label><input id="nac" name="nacimiento" type="date" value="${v.nacimiento || ''}"><p class="chico">Privada. Se muestra solo tu edad.</p></div>
        <div><label for="gen">Género</label><select id="gen" name="genero"><option value="">Prefiero no decirlo</option><option value="mujer">Mujer</option><option value="varon">Varón</option><option value="no_binario">No binario</option></select><p class="chico">Sirve para que te encuentren al filtrar.</p></div>
        <div><label for="wa">WhatsApp</label><input id="wa" name="whatsapp" type="tel" maxlength="40" value="${v.whatsapp || ''}" autocomplete="tel" placeholder="351 000 0000"><p class="chico">Privado. Solo lo ve Córdoba Casting.</p></div></div></section>
      <section><h2>Fotos</h2><p>Con buena luz, sin filtros y sin otras personas. Alcanza con las del celular.</p><div class="subidas">${casilla('foto_medio', 'Plano medio', 'De la cintura para arriba, con la cara bien visible.')}${casilla('foto_general', 'Cuerpo entero', 'De pies a cabeza.')}${casilla('foto_extra', 'Foto extra', 'Opcional.')}</div>${oferta('fotos')}</section>
      <section><h2>Videos</h2><p>Pegá links de YouTube o Vimeo. Tienen que ser públicos o "no listados"; los privados no se reproducen.</p>${link('video_presentacion', 'Presentación')}${link('video_reel', 'Reel', 1)}${link('video_escena', 'Escena o monólogo', 1)}${oferta('video')}</section>
      <section><h2>Palabras clave <span id="cuenta" class="contador" aria-live="polite"></span></h2><p>Elegí entre 3 y 7. Son las que usa el buscador para encontrarte.</p>${agrupar([...o.palabras, ...elegidas.filter(x => !o.palabras.some(y => y.palabra === x)).map(palabra => ({ palabra, grupo: 'Perfil' }))]).map(([g, l]) => h`<h3>${g}</h3><div class="chips">${l.map(x => h`<label class="chip"><input type="checkbox" name="pal" value="${x}" ${elegidas.includes(x) ? new Seguro('checked') : ''}><span>${x}</span></label>`)}</div>`)}<p><button type="button" class="texto" data-sugerir>¿Falta una? Sugerila</button></p></section>
      <section><h2>Experiencia y formación <i>opcional</i></h2><label class="oculto" for="bio">Experiencia y formación</label><textarea id="bio" name="bio" rows="5" maxlength="500" placeholder="Dónde te formaste y en qué trabajaste.">${v.bio || ''}</textarea><p class="chico"><span id="letras"></span> de 500. No pongas teléfonos, mails ni redes.</p></section>
      ${p.acepto ? '' : h`<label class="acepto"><input type="checkbox" name="acepto"> <span>Tengo más de 18 años y acepto las <a href="?ir=condiciones" target="_blank">condiciones y el uso de mis datos</a>.</span></label>`}
      <div class="cierre"><p id="faltan" aria-live="polite"></p><div class="fila">${['borrador', 'cambios', 'rechazado'].includes(estado) ? h`<button class="btn" data-enviar>Enviar a revisión</button><button class="btn linea" type="button" data-guardar>Guardar y seguir después</button>` : h`<button class="btn">Guardar cambios</button>`}</div></div></form>
    <section class="cuenta-pie">${publicado ? h`<button class="texto" data-pausar>${p.pausado ? 'Reactivar mi perfil' : 'Pausar mi perfil'}</button>` : ''}<button class="texto" data-clave>Cambiar contraseña</button><button class="texto" data-instalar hidden>Instalar la app</button>${Yo.admin ? '' : h`<button class="texto peligro" data-borrar>Borrar mi cuenta</button>`}</section></div>`);
  const f = $('#ficha'); f.genero.value = v.genero || ''; mostrarInstalar();
  const datos = () => ({ ...Object.fromEntries(['nombre', 'localidad', 'nacimiento', 'genero', 'whatsapp', 'bio', 'video_presentacion', 'video_reel', 'video_escena'].map(k => [k, f[k].value.trim()])), ...fotos, palabras: elegidas, acepto: !!p.acepto || !!f.acepto?.checked });
  const faltantes = () => { const d = datos(); return [[d.nombre.length > 2, 'tu nombre'], [d.localidad.length > 2, 'la localidad'], [d.nacimiento, 'la fecha de nacimiento'], [d.whatsapp.replace(/\D/g, '').length > 7, 'el WhatsApp'], [d.foto_medio, 'la foto de plano medio'], [d.foto_general, 'la foto de cuerpo entero'], [video(d.video_presentacion), 'el video de presentación'], [elegidas.length > 2, `${plural(3 - elegidas.length, 'palabra', 'palabras')} clave`], [d.acepto, 'aceptar las condiciones']].filter(x => !x[0]).map(x => x[1]); };
  const refrescar = () => {
    const x = faltantes(); $('#faltan').textContent = x.length ? `Falta: ${x.join(', ')}.` : 'Está todo listo.';
    $('#cuenta').textContent = `${elegidas.length} de 7`; $('#letras').textContent = f.bio.value.length;
    $$('[name=pal]', f).forEach(i => i.disabled = !i.checked && elegidas.length >= 7);
    $$('[data-de]', f).forEach(s => { const t = f[s.dataset.de].value.trim(); s.textContent = !t ? '' : video(t) ? 'Link correcto.' : 'Ese link no es de un video de YouTube o Vimeo.'; s.classList.toggle('error', !!t && !video(t)); });
    $$('[data-foto]', f).forEach(c => { const k = c.dataset.foto, u = API.foto(fotos[k]); pintar($('.vista', c), u ? h`<img src="${u}" alt="Tu foto">` : ''); $('label span', c).textContent = u ? 'Cambiar foto' : 'Elegir foto'; const q = $('[data-quitar]', c); if (q) q.hidden = !u; });
  };
  const guardar = async (enviar, silencio) => {
    const d = datos(); for (const k of ['video_presentacion', 'video_reel', 'video_escena']) if (d[k] && !video(d[k])) { if (silencio) d[k] = ''; else { f[k].focus(); throw new Error('Revisá los links de los videos.'); } }
    const r = await API.rpc('guardar', { datos: d, enviar }); Yo.perfil = r.perfil; sucio = false;
    const usa = ['foto_medio', 'foto_general', 'foto_extra'].flatMap(k => [r.perfil[k], r.perfil.pendiente?.[k]]).filter(Boolean); API.limpiar(r.perfil.id, usa).catch(() => { });
  };
  refrescar();
  f.oninput = e => { sucio = true; if (e.target.name === 'pal') elegidas = $$('[name=pal]:checked', f).map(i => i.value); if (!e.target.dataset.archivo) refrescar(); };
  f.onchange = async e => {
    const k = e.target.dataset.archivo, a = e.target.files?.[0]; if (!k || !a) return; e.target.value = ''; const caja = $(`[data-foto=${k}]`, f);
    try {
      const img = await abrirImagen(a); let b;
      if (k === 'foto_medio') b = await encuadrar(img); else { const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)); b = await exportar(img, 0, 0, img.naturalWidth, img.naturalHeight, img.naturalWidth * s, img.naturalHeight * s); URL.revokeObjectURL(img.src); }
      if (!b) return; caja.setAttribute('aria-busy', 'true'); fotos[k] = await API.subir(b, k.replace('foto_', '')); sucio = true; refrescar();
      if (['borrador', 'cambios', 'rechazado'].includes(estado)) guardar(false, true).catch(() => { });
    } catch (err) { aviso(err.message, 'mal'); } finally { caja.removeAttribute('aria-busy'); }
  };
  f.onsubmit = e => {
    e.preventDefault(); const x = faltantes(); if (x.length) { return aviso(`Falta: ${x.join(', ')}.`, 'mal'); }
    trabajar(e.submitter, async () => { const env = !publicado && estado !== 'pendiente'; await guardar(env); await Pantallas.cuenta(el); scrollTo(0, 0); aviso(env ? 'Perfil enviado a revisión.' : Yo.perfil.pendiente ? 'Guardado. Lo nuevo se publica cuando lo aprobemos.' : 'Cambios guardados.', 'bien'); });
  };
  el.onclick = async e => {
    const en = s => e.target.closest(`[data-${s}]`);
    if (en('salir')) { if (sucio && !await confirmar('Hay cambios sin guardar', 'Si salís ahora se pierden.', 'Salir igual')) return; sucio = false; await API.salir(); await cargarYo(); navegar(''); }
    if (en('guardar')) trabajar(en('guardar'), async () => { await guardar(false); aviso('Borrador guardado.', 'bien'); });
    if (en('renovar')) trabajar(en('renovar'), async () => { Yo.perfil = (await API.rpc('renovar')).perfil; await Pantallas.cuenta(el); aviso('Perfil renovado por un año.', 'bien'); });
    if (en('compartir')) compartir(`${p.nombre} | CC Talento`, Ruta.link('actor=' + p.slug));
    if (en('clave')) cambiarClave();
    if (en('quitar')) { fotos[en('quitar').dataset.quitar] = ''; sucio = true; refrescar(); }
    if (en('pausar')) trabajar(en('pausar'), async () => { Yo.perfil = (await API.rpc('pausar', { valor: !p.pausado })).perfil; await Pantallas.cuenta(el); scrollTo(0, 0); });
    if (en('sugerir')) { const t = await pedirTexto('Sugerir una palabra clave', 'Una habilidad, un idioma o un tipo de trabajo.', 'Enviar sugerencia'); if (t) trabajar(null, async () => { await API.rpc('sugerir', { texto: t }); aviso('Gracias, la vamos a revisar.', 'bien'); }); }
    if (en('borrar') && await confirmar('¿Borrar tu cuenta?', 'Se eliminan tu perfil, tus fotos y tus datos. No se puede deshacer.', 'Borrar todo')) trabajar(null, async () => { const id = (await API.sesion()).user.id; await API.limpiar(id); await API.rpc('borrar_mi_cuenta'); sucio = false; await API.salir(); await cargarYo(); navegar(''); aviso('Tu cuenta fue borrada.', 'bien'); });
  };
};
let sucio = false; addEventListener('beforeunload', e => { if (sucio) e.preventDefault(); });
