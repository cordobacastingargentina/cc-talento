// CC Talento v0.1 — comunicación con Supabase. La web solo habla con la base a través de este archivo.
{
  const c = window.CONFIG;
  const sb = window.supabase.createClient(c.supabaseUrl, c.supabaseKey);
  const FOTOS = 'talento-fotos';

  const traducir = e => {
    const m = String(e?.message || e || '');
    const casos = [
      [/invalid login/i, 'El mail o la contraseña no coinciden.'],
      [/already registered|already exists/i, 'Ya hay una cuenta con ese mail. Probá entrar.'],
      [/not confirmed/i, 'Falta confirmar tu mail. Buscá el mensaje que te mandamos.'],
      [/password.*(least|short|weak)|weak.password/i, 'La contraseña es muy corta o muy fácil. Usá al menos 8 caracteres.'],
      [/different from the old/i, 'La contraseña nueva tiene que ser distinta de la anterior.'],
      [/rate limit|too many/i, 'Hubo muchos intentos seguidos. Esperá unos minutos.'],
      [/failed to fetch|networkerror|load failed/i, 'No hay conexión. Revisá internet y probá de nuevo.'],
      [/could not find the function|schema cache/i, 'Falta instalar la base de datos (supabase/instalar.sql).'],
      [/jwt|session/i, 'Tu sesión venció. Volvé a entrar.'],
      [/exceeded the maximum|payload too large/i, 'La foto es demasiado pesada.']
    ];
    return new Error((casos.find(([r]) => r.test(m)) || [, m || 'Algo falló. Probá de nuevo.'])[1]);
  };
  const ok = ({ data, error }) => { if (error) throw traducir(error); return data; };
  const volver = () => location.origin + location.pathname;

  window.API = {
    async rpc(nombre, args = {}) {
      try { return ok(await sb.rpc('talento_' + nombre, args)); } catch (e) { throw traducir(e); }
    },
    async sesion() { return (await sb.auth.getSession()).data.session; },
    async entrar(email, password) { return ok(await sb.auth.signInWithPassword({ email, password })); },
    // Devuelve true si la cuenta quedó abierta, false si hay que confirmar el mail.
    async crear(email, password) {
      const d = ok(await sb.auth.signUp({ email, password, options: { emailRedirectTo: volver() + '?ir=cuenta' } }));
      if (d.user && !d.session && d.user.identities?.length === 0) throw traducir('already registered');
      return !!d.session;
    },
    async salir() { await sb.auth.signOut(); },
    async recuperar(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: volver() + '?ir=cuenta' })); },
    async nuevaClave(password) { ok(await sb.auth.updateUser({ password })); },
    alRecuperar(fn) { sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(fn); }); },

    foto(ruta) { return ruta ? sb.storage.from(FOTOS).getPublicUrl(ruta).data.publicUrl : ''; },
    async subir(blob, nombre) {
      const s = await this.sesion(); if (!s) throw traducir('session');
      const ruta = `${s.user.id}/${nombre}-${Date.now()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
      ok(await sb.storage.from(FOTOS).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' }));
      return ruta;
    },
    // Borra las fotos de una carpeta, menos las que siguen en uso.
    async limpiar(id, enUso = []) {
      const lista = ok(await sb.storage.from(FOTOS).list(id, { limit: 200 })) || [];
      const sobran = lista.map(f => `${id}/${f.name}`).filter(r => !enUso.includes(r));
      if (sobran.length) ok(await sb.storage.from(FOTOS).remove(sobran));
    }
  };
}
