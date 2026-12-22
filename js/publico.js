// CC Talento v0.1 — lo que ve cualquier visitante: buscador, perfil, selección y listas compartidas.
let ultimos = {}; // actores mostrados, por slug
const recordar = l => (l.forEach(a => ultimos[a.slug] = a), l);
const tarjeta = a => h`<article class="tarjeta">
  <a href="?actor=${a.slug}" data-ir><img src="${API.foto(a.foto_medio)}" alt="Foto de ${a.nombre}" loading="lazy" width="480" height="600">
    <h3>${a.nombre}</h3><p>${a.edad} años, ${a.localidad}</p></a>
  <button class="sumar" type="button" data-sumar="${a.slug}" aria-pressed="${Seleccion.tiene(a.slug)}" aria-label="Sumar a ${a.nombre} a mi selección">${icono('marca')}</button></article>`;

const Pantallas = {
  async inicio(el) {
    const f = Object.fromEntries(['q', 'genero', 'edad_min', 'edad_max', 'localidad'].map(k => [k, Ruta.actual.get(k) || '']));
    f.palabras = Ruta.actual.getAll('p'); let desde = 0, total = 0, turno = 0;
    document.title = 'CC Talento | Red de actores de Córdoba';
    pintar(el, h`<section class="portada"><div class="ancho"><h1>Red de actores de Córdoba</h1>
        <p>Buscá por nombre, habilidad, acento o localidad. El contacto se pide a través de Córdoba Casting.</p>
        <form class="buscador" role="search"><label class="oculto" for="q">Buscar actores</label><input id="q" type="search" value="${f.q}" placeholder="Actriz, canto, Villa Allende…" autocomplete="off" enterkeyhint="search"><button class="btn">Buscar</button></form></div></section>
      <div class="ancho directorio"><aside class="filtros" id="filtros" aria-label="Filtros"><form>
        <div class="fila entre"><h2>Filtros</h2><button type="button" class="texto" data-limpiar>Limpiar</button></div>
        <label for="genero">Género</label><select id="genero"><option value="">Todos</option><option value="mujer">Mujer</option><option value="varon">Varón</option><option value="no_binario">No binario</option></select>
        <fieldset><legend>Edad</legend><div class="dos"><input id="edad_min" type="number" inputmode="numeric" min="18" max="110" placeholder="Desde" aria-label="Edad desde" value="${f.edad_min}"><input id="edad_max" type="number" inputmode="numeric" min="18" max="110" placeholder="Hasta" aria-label="Edad hasta" value="${f.edad_max}"></div></fieldset>
        <label for="localidad">Localidad</label><select id="localidad"><option value="">Todas</option></select>
        <div id="fpalabras"></div><button type="button" class="btn ver" data-ver>Ver perfiles</button></form></aside>
        <section aria-live="polite"><div class="fila entre barra"><p id="total">Buscando…</p><button class="btn linea abrir" type="button" data-abrir>${icono('filtro')} Filtros<span id="cuantos"></span></button></div>
        <div class="grilla" id="grilla">${Array(8).fill(h`<div class="tarjeta hueco"></div>`)}</div><button class="btn linea mas" id="mas" hidden>Ver más perfiles</button></section></div>
      <section class="sumate"><div class="ancho"><div><h2>¿Actuás en Córdoba?</h2><p>Armá tu perfil gratis en unos minutos. Tu teléfono y tu mail nunca se publican.</p></div><a class="btn" href="?ir=sumate" data-ir>Crear mi perfil</a></div></section>`);
    const panel = $('#filtros'); $('#genero').value = f.genero;
    const buscar = async (sumar) => {
      const yo = ++turno; if (!sumar) desde = 0;
      const q = new URLSearchParams(); for (const [k, v] of Object.entries(f)) k === 'palabras' ? v.forEach(p => q.append('p', p)) : v && q.set(k, v);
      if (!sumar) Ruta.ir(q.toString(), true);
      const n = [f.genero, f.edad_min || f.edad_max, f.localidad].filter(Boolean).length + f.palabras.length; $('#cuantos').textContent = n ? ` (${n})` : '';
      try {
        const r = await API.rpc('buscar', { filtros: { ...f, desde } }); if (yo !== turno || !$('#grilla')) return;
        total = r.total; desde += r.actores.length; recordar(r.actores);
        const hay = !!q.toString(); $('#total').textContent = total ? plural(total, 'perfil', 'perfiles') : '';
        const vacio = hay ? h`<div class="vacio"><h2>Ningún perfil coincide</h2><p>Probá con menos filtros o con otra palabra.</p><button class="btn linea" data-limpiar>Limpiar búsqueda</button></div>`
          : h`<div class="vacio"><h2>Todavía no hay perfiles publicados</h2><p>Los primeros van a aparecer acá apenas se aprueben.</p></div>`;
        sumar ? $('#grilla').insertAdjacentHTML('beforeend', poner(r.actores.map(tarjeta))) : pintar($('#grilla'), total ? r.actores.map(tarjeta) : vacio);
        $('#mas').hidden = desde >= total;
      } catch (e) { if (yo !== turno || !$('#grilla')) return; $('#total').textContent = ''; pintar($('#grilla'), h`<div class="vacio"><h2>No pudimos cargar los perfiles</h2><p>${e.message}</p><button class="btn linea" data-reintentar>Reintentar</button></div>`); }
    };
    let reloj; const pronto = () => { clearTimeout(reloj); reloj = setTimeout(() => buscar(), 300); };
    const cerrar = () => { panel.classList.remove('abierto'); document.body.classList.remove('quieto'); };
    $('.buscador').onsubmit = e => { e.preventDefault(); clearTimeout(reloj); f.q = $('#q').value.trim(); buscar(); $('#q').blur(); $('.directorio').scrollIntoView({ block: 'start' }); };
    $('#q').oninput = e => { f.q = e.target.value.trim(); pronto(); };
    panel.oninput = e => { if (e.target.id in f) { f[e.target.id] = e.target.value; pronto(); } if (e.target.name === 'p') { f.palabras = $$('[name=p]:checked', panel).map(i => i.value); pronto(); } };
    $('form', panel).onsubmit = e => { e.preventDefault(); cerrar(); };
    panel.onkeydown = e => { if (e.key === 'Escape') cerrar(); };
    $('#mas').onclick = e => trabajar(e.target, () => buscar(true));
    el.onclick = e => {
      if (e.target.closest('[data-abrir]')) { panel.classList.add('abierto'); document.body.classList.add('quieto'); $('#genero').focus(); }
      if (e.target.closest('[data-ver]') || e.target === panel) cerrar();
      if (e.target.closest('[data-reintentar]')) buscar();
      if (e.target.closest('[data-limpiar]')) { Object.assign(f, { q: '', genero: '', edad_min: '', edad_max: '', localidad: '', palabras: [] }); $('#q').value = ''; $$('select,input[type=number]', panel).forEach(i => i.value = ''); $$('[name=p]', panel).forEach(i => i.checked = false); buscar(); }
    };
    buscar();
    try {
      const o = await opciones(); if (!$('#fpalabras')) return;
      $('#localidad').insertAdjacentHTML('beforeend', poner(o.localidades.map(l => h`<option>${l}</option>`))); $('#localidad').value = f.localidad;
      pintar($('#fpalabras'), agrupar(o.palabras).map(([g, l]) => h`<details ${l.some(p => f.palabras.includes(p)) || g === 'Habilidades' ? new Seguro('open') : ''}><summary>${g}</summary><div class="chips">${l.map(p => h`<label class="chip"><input type="checkbox" name="p" value="${p}" ${f.palabras.includes(p) ? new Seguro('checked') : ''}><span>${p}</span></label>`)}</div></details>`));
    } catch { }
  },

  async actor(el, slug) {
    const a = await API.rpc('actor', { ref: slug });
    if (!a) return pintar(el, h`<div class="ancho vacio alto"><h1>Este perfil no está disponible</h1><p>Puede estar en pausa, vencido o haberse dado de baja.</p><a class="btn" href="?" data-ir>Volver al buscador</a></div>`);
    recordar([a]); document.title = `${a.nombre} | CC Talento`;
    const fotos = [['foto_medio', 'plano medio'], ['foto_general', 'cuerpo entero'], ['foto_extra', 'foto extra']].filter(([k]) => a[k]);
    const extras = [['video_reel', 'Reel'], ['video_escena', 'Escena o monólogo']].filter(([k]) => a[k]);
    pintar(el, h`<div class="ancho perfil"><a class="atras" href="?" data-atras>${icono('volver')} Volver al buscador</a>
      <div class="fotos" tabindex="0" aria-label="Fotos de ${a.nombre}">${fotos.map(([k, t]) => h`<img src="${API.foto(a[k])}" alt="${a.nombre}, ${t}">`)}</div>
      <div class="datos"><h1>${a.nombre}</h1><p class="linea-datos">${a.edad} años, ${a.localidad}</p>
        <div class="chips">${a.palabras.map(p => h`<a class="chip" data-ir href="?p=${encodeURIComponent(p)}">${p}</a>`)}</div>
        ${a.bio ? h`<h2>Experiencia y formación</h2><p class="bio">${a.bio}</p>` : ''}
        <div class="acciones"><button class="btn" data-contacto>Solicitar contacto</button><button class="btn linea" data-sumar="${a.slug}" aria-pressed="${Seleccion.tiene(a.slug)}">${icono('marca')}<span>${Seleccion.tiene(a.slug) ? 'En tu selección' : 'Sumar a mi selección'}</span></button><button class="btn linea" data-compartir>${icono('compartir')} Compartir</button></div>
        <p class="chico">Actualizado el ${fecha(a.actualizado)}. <button class="texto" data-reportar>Reportar este perfil</button></p></div>
      <div class="videos"><section><h2>Presentación</h2>${reproductor(a.video_presentacion, 'Video de presentación de ' + a.nombre)}</section>
        ${extras.map(([k, t]) => h`<section><h2>${t}</h2>${reproductor(a[k], t + ' de ' + a.nombre)}</section>`)}</div></div>`);
    el.onclick = async e => {
      if (e.target.closest('[data-contacto]')) pedirContacto([a]);
      if (e.target.closest('[data-compartir]')) compartir(`${a.nombre} | CC Talento`, Ruta.link('actor=' + a.slug));
      if (e.target.closest('[data-atras]')) { e.preventDefault(); e.stopPropagation(); hayAtras && !window.DEMO ? history.back() : navegar(''); }
      if (e.target.closest('[data-reportar]')) { const t = await pedirTexto('Reportar este perfil', '¿Qué problema encontraste?', 'Enviar reporte'); if (t) trabajar(null, async () => { await API.rpc('reportar', { ref: slug, texto: t }); aviso('Gracias, lo vamos a revisar.', 'bien'); }); }
    };
  },

  seleccion(el) {
    document.title = 'Mi selección | CC Talento';
    const l = Seleccion.lista; recordar(l);
    pintar(el, h`<div class="ancho hoja"><h1>Mi selección</h1>${l.length ? h`<p>${plural(l.length, 'perfil elegido', 'perfiles elegidos')}. Pedí el contacto de todos en una sola solicitud.</p>
      <div class="fila"><button class="btn" data-contacto>Solicitar contacto</button><button class="btn linea" data-vaciar>Vaciar</button></div><div class="grilla">${l.map(tarjeta)}</div>`
      : h`<p>Tocá el señalador de un perfil para guardarlo acá y pedir el contacto de varios actores juntos.</p><a class="btn" href="?" data-ir>Buscar actores</a>`}</div>`);
    el.onclick = e => { if (e.target.closest('[data-contacto]')) pedirContacto(Seleccion.lista, () => { Seleccion.lista = []; Seleccion.guardar(); mostrar(); }); if (e.target.closest('[data-vaciar]')) { Seleccion.lista = []; Seleccion.guardar(); mostrar(); } };
  },

  async lista(el, token) {
    const l = await API.rpc('lista', { ref: token });
    if (!l) return pintar(el, h`<div class="ancho vacio alto"><h1>Esta lista ya no está disponible</h1><p>Pedile a Córdoba Casting un link nuevo.</p><a class="btn" href="${wsp('¡Hola! El link de la lista de actores no me funciona.')}" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>`);
    recordar(l.actores); document.title = `${l.nombre} | CC Talento`;
    pintar(el, h`<div class="ancho hoja"><h1>${l.nombre}</h1><p>${plural(l.actores.length, 'actor preseleccionado', 'actores preseleccionados')} por Córdoba Casting. Marcá los que te interesan y pedí el contacto.</p><div class="grilla">${l.actores.map(tarjeta)}</div></div>`);
    el.onclick = null;
  },

  condiciones(el) {
    document.title = 'Condiciones y privacidad | CC Talento'; el.onclick = null;
    pintar(el, h`<div class="ancho hoja lectura"><h1>Condiciones y privacidad</h1><p>Versión 1, diciembre de 2026.</p>
      <h2>Quién es responsable</h2><p>CC Talento es la red de actores de Córdoba Casting, Rivadavia 150, Galería La Merced, primer piso, Córdoba, Argentina.</p>
      <h2>Qué se publica</h2><p>Tu nombre artístico, edad, localidad, género (si lo indicás), experiencia, palabras clave, fotos y videos. Cualquier persona puede verlos en internet.</p>
      <h2>Qué queda privado</h2><p>Tu fecha de nacimiento, tu WhatsApp y tu mail. Solo los ven vos y los administradores de Córdoba Casting. Los usamos para administrar tu perfil y para avisarte de propuestas de trabajo.</p>
      <h2>Cómo te contactan</h2><p>Quien busca actores envía una solicitud a Córdoba Casting. Nosotros te escribimos primero y solo pasamos tus datos si estás de acuerdo. No garantizamos trabajo ni somos parte de los acuerdos que hagas con terceros.</p>
      <h2>Qué aceptás al publicar</h2><p>Que sos mayor de 18 años, que los datos son verdaderos, que las fotos y los videos son tuyos o tenés permiso para usarlos, y que Córdoba Casting puede mostrarlos dentro de la red mientras tu perfil esté activo. Cualquier otro uso te lo vamos a consultar.</p>
      <h2>Vigencia y baja</h2><p>El perfil dura un año. Si no lo renovás, deja de verse, pero no se borra. Podés corregirlo, pausarlo o eliminarlo cuando quieras desde Mi perfil. Al eliminarlo se borran tus datos y tus fotos.</p>
      <h2>Tus derechos</h2><p>Podés pedir acceso, corrección o eliminación de tus datos escribiendo a Córdoba Casting. La Agencia de Acceso a la Información Pública es el órgano de control de la Ley 25.326 y recibe denuncias y reclamos sobre protección de datos personales.</p>
      <a class="btn" href="${wsp('¡Hola! Tengo una consulta sobre mis datos en CC Talento.')}" target="_blank" rel="noopener">Consultar por WhatsApp</a></div>`);
  }
};

let guardadas; const opciones = () => guardadas ||= API.rpc('opciones').catch(e => { guardadas = null; throw e; });
const agrupar = l => [...l.reduce((m, { palabra, grupo }) => m.set(grupo, [...(m.get(grupo) || []), palabra]), new Map())];

function pedirContacto(actores, despues) {
  const d = ventana(h`<form><h2>Solicitar contacto</h2><p>${actores.length === 1 ? actores[0].nombre : plural(actores.length, 'perfil', 'perfiles') + ': ' + actores.map(a => a.nombre).join(', ')}. Córdoba Casting recibe tu pedido, consulta a ${actores.length === 1 ? 'la persona' : 'cada persona'} y te responde.</p>
    <div class="dos"><div><label for="cn">Tu nombre</label><input id="cn" name="nombre" required minlength="2" maxlength="100" autocomplete="name"></div><div><label for="co">Productora o empresa <i>opcional</i></label><input id="co" name="organizacion" maxlength="120" autocomplete="organization"></div>
    <div><label for="ce">Email</label><input id="ce" name="email" type="email" required maxlength="200" autocomplete="email"></div><div><label for="cw">WhatsApp <i>opcional</i></label><input id="cw" name="whatsapp" type="tel" maxlength="40" autocomplete="tel"></div></div>
    <label for="cp">Proyecto</label><input id="cp" name="proyecto" required minlength="4" maxlength="200" placeholder="Corto, publicidad, serie…">
    <div class="dos"><div><label for="cf">Fechas de rodaje <i>opcional</i></label><input id="cf" name="fechas" maxlength="120"></div><div><label for="cg">¿Es pago?</label><select id="cg" name="pago" required><option value="">Elegir</option><option>Sí, es pago</option><option>Se cubren gastos</option><option>No es pago</option></select></div></div>
    <label for="cm">Mensaje <i>opcional</i></label><textarea id="cm" name="mensaje" rows="3" maxlength="1500" placeholder="Personaje, lugar, condiciones…"></textarea>
    <input class="oculto" name="web" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="btn">Enviar solicitud</button></form>`);
  $('form', d).onsubmit = e => {
    e.preventDefault(); const datos = Object.fromEntries(new FormData(e.target)); datos.actores = actores.map(a => a.slug);
    trabajar(e.submitter, async () => {
      await API.rpc('pedir_contacto', { datos }); despues?.();
      pintar(d, h`<h2>Solicitud enviada</h2><p>Te vamos a responder a ${datos.email}. Si es urgente, escribinos por WhatsApp.</p><div class="fila"><a class="btn" target="_blank" rel="noopener" href="${wsp(`¡Hola! Acabo de enviar una solicitud por CC Talento para "${datos.proyecto}".`)}">Escribir por WhatsApp</a><button class="btn linea" data-cerrar>Cerrar</button></div>`);
    });
  };
}
