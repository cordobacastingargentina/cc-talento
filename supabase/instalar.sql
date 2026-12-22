-- =====================================================================
-- CC TALENTO v0.1 · Red de actores de Córdoba
-- Pegar COMPLETO en Supabase > SQL Editor > New query > Run.
-- Se puede correr más de una vez. No borra ni modifica tablas anteriores:
-- todo lo nuevo empieza con "talento_".
--
-- Seguridad: ninguna tabla se puede leer desde afuera. La web solo puede
-- usar las funciones de abajo, y cada una devuelve únicamente lo permitido.
-- =====================================================================
begin;

-- ---------- 1. TABLAS ----------
create table if not exists public.talento_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado timestamptz not null default now()
);

-- Datos que pueden llegar a ser públicos
create table if not exists public.talento_perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  slug text unique,
  nombre text not null default '',
  localidad text not null default '',
  genero text check (genero in ('mujer','varon','no_binario')),
  bio text not null default '' check (char_length(bio) <= 500),
  palabras text[] not null default '{}' check (cardinality(palabras) <= 7),
  foto_medio text, foto_general text, foto_extra text,
  video_presentacion text, video_reel text, video_escena text,
  pendiente jsonb,                    -- cambios de un perfil publicado que esperan revisión
  estado text not null default 'borrador'
    check (estado in ('borrador','pendiente','aprobado','cambios','rechazado')),
  oculto boolean not null default false,   -- lo oculta el administrador
  pausado boolean not null default false,  -- lo pausa el propio actor
  motivo text,
  renovado timestamptz,
  vence timestamptz,
  enviado timestamptz,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

-- Datos que NUNCA son públicos
create table if not exists public.talento_privados (
  id uuid primary key references public.talento_perfiles(id) on delete cascade,
  nacimiento date,
  whatsapp text not null default '',
  acepto_terminos timestamptz,
  version_terminos text
);

create table if not exists public.talento_interno (
  id uuid primary key references public.talento_perfiles(id) on delete cascade,
  etiquetas text[] not null default '{}'
);

create table if not exists public.talento_historial (
  id bigint generated always as identity primary key,
  actor uuid not null references public.talento_perfiles(id) on delete cascade,
  tipo text not null default 'nota' check (tipo in ('nota','contacto','decision')),
  texto text not null check (char_length(texto) between 1 and 2000),
  creado timestamptz not null default now()
);
create index if not exists talento_historial_actor on public.talento_historial(actor);

create table if not exists public.talento_palabras (
  palabra text primary key,
  grupo text not null,
  sinonimos text not null default '',
  activa boolean not null default true,
  orden int not null default 100
);

create table if not exists public.talento_sugerencias (
  id bigint generated always as identity primary key,
  palabra text not null check (char_length(palabra) between 2 and 40),
  usuario uuid references auth.users(id) on delete set null,
  creado timestamptz not null default now()
);

create table if not exists public.talento_solicitudes (
  id bigint generated always as identity primary key,
  actores uuid[] not null,
  nombre text not null, organizacion text not null default '',
  email text not null, whatsapp text not null default '',
  proyecto text not null, fechas text not null default '',
  pago text not null default '', mensaje text not null default '',
  estado text not null default 'nueva' check (estado in ('nueva','en_curso','cerrada')),
  nota text not null default '',
  creado timestamptz not null default now()
);

create table if not exists public.talento_listas (
  id bigint generated always as identity primary key,
  nombre text not null,
  token text not null unique default replace(gen_random_uuid()::text,'-',''),
  activa boolean not null default true,
  creado timestamptz not null default now()
);
create table if not exists public.talento_lista_actores (
  lista bigint not null references public.talento_listas(id) on delete cascade,
  actor uuid not null references public.talento_perfiles(id) on delete cascade,
  agregado timestamptz not null default now(),
  primary key (lista, actor)
);

create table if not exists public.talento_reportes (
  id bigint generated always as identity primary key,
  actor uuid not null references public.talento_perfiles(id) on delete cascade,
  motivo text not null,
  creado timestamptz not null default now()
);

-- Todas cerradas: con RLS activo y sin políticas, nadie las lee directo.
do $$ declare t text; begin
  foreach t in array array['admins','perfiles','privados','interno','historial','palabras',
    'sugerencias','solicitudes','listas','lista_actores','reportes'] loop
    execute format('alter table public.talento_%s enable row level security', t);
    execute format('revoke all on public.talento_%s from public, anon, authenticated', t);
  end loop;
end $$;

-- ---------- 2. PALABRAS CLAVE INICIALES ----------
insert into public.talento_palabras(palabra,grupo,sinonimos,orden) values
 ('cine','Actuación','película peliculas cortometraje corto largometraje serie',1),
 ('teatro','Actuación','teatral obra',2),
 ('publicidad','Actuación','comercial aviso spot',3),
 ('comedia','Actuación','humor comico comediante stand up',4),
 ('drama','Actuación','dramatico',5),
 ('terror','Actuación','miedo suspenso horror',6),
 ('improvisación','Actuación','impro',7),
 ('doblaje','Actuación','voz',8),
 ('locución','Actuación','locutor locutora voz',9),
 ('conducción','Actuación','conductor conductora presentador presentadora',10),
 ('canto','Habilidades','canta cantante cantar',1),
 ('baile','Habilidades','baila bailarin bailarina danza',2),
 ('tango','Habilidades','baile danza',3),
 ('folklore','Habilidades','folclore baile danza',4),
 ('instrumento musical','Habilidades','musico musica guitarra piano bateria',5),
 ('acrobacia','Habilidades','acrobata',6),
 ('circo','Habilidades','malabares trapecio clown payaso',7),
 ('combate escénico','Habilidades','pelea lucha doble de riesgo',8),
 ('artes marciales','Habilidades','boxeo karate judo pelea',9),
 ('deportes','Habilidades','deportista futbol natacion atleta',10),
 ('equitación','Habilidades','caballo jinete',11),
 ('maneja auto','Habilidades','conduce registro carnet',12),
 ('maneja moto','Habilidades','conduce registro carnet',13),
 ('inglés','Idiomas y acentos','ingles bilingue',1),
 ('portugués','Idiomas y acentos','brasileño',2),
 ('italiano','Idiomas y acentos','',3),
 ('lengua de señas','Idiomas y acentos','lsa',4),
 ('acento cordobés','Idiomas y acentos','tonada cordobesa',5),
 ('acento neutro','Idiomas y acentos','español neutro',6),
 ('acento porteño','Idiomas y acentos','rioplatense',7),
 ('sin experiencia','Perfil','principiante nuevo nueva',1),
 ('estudiante de actuación','Perfil','formacion alumno alumna',2),
 ('modelo','Perfil','modelaje pasarela',3),
 ('extra','Perfil','figurante bolo',4),
 ('disponible para viajar','Perfil','viaja viajes',5),
 ('proyectos estudiantiles','Perfil','no remunerado estudiantes facultad corto',6)
on conflict (palabra) do nothing;

-- ---------- 3. FUNCIONES INTERNAS (no se pueden llamar desde la web) ----------
create or replace function public.talento_es_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from talento_admins where user_id = auth.uid());
$$;

create or replace function public.talento_exigir_admin() returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not talento_es_admin() then raise exception 'Esta acción es solo para administradores.'; end if;
end $$;

-- minúsculas y sin acentos, para que "cordobes" encuentre "cordobés"
create or replace function public.talento_norm(t text) returns text
language sql immutable set search_path = public, pg_temp as $$
  select translate(lower(coalesce(t,'')),'áàäâãéèëêíìïîóòöôõúùüûñç','aaaaaeeeeiiiiooooouuuunc');
$$;

create or replace function public.talento_edad(d date) returns int
language sql stable set search_path = public, pg_temp as $$
  select extract(year from age((now() at time zone 'America/Argentina/Cordoba')::date, d))::int;
$$;

create or replace function public.talento_visible(p public.talento_perfiles) returns boolean
language sql stable set search_path = public, pg_temp as $$
  select p.estado='aprobado' and not p.oculto and not p.pausado and p.vence > now();
$$;

create or replace function public.talento_video_ok(u text) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select u is null or (char_length(u) < 300 and u ~* '^https://((www\.|m\.)?youtube\.com|youtu\.be|(www\.|player\.)?vimeo\.com)/[^\s"<>]+$');
$$;

-- Evita que alguien publique su teléfono, mail o redes en un texto público.
create or replace function public.talento_con_contacto(t text) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select t ~ '@' or t ~* '(https?://|www\.|\.com\M)'
      or regexp_replace(t,'\m(19|20)\d\d\M','','g') ~ '(\d[\s().+-]*){7,}';
$$;

create or replace function public.talento_publico(p public.talento_perfiles) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('slug',p.slug,'nombre',p.nombre,'localidad',p.localidad,'genero',p.genero,
    'edad',(select talento_edad(nacimiento) from talento_privados where id=p.id),
    'bio',p.bio,'palabras',p.palabras,
    'foto_medio',p.foto_medio,'foto_general',p.foto_general,'foto_extra',p.foto_extra,
    'video_presentacion',p.video_presentacion,'video_reel',p.video_reel,'video_escena',p.video_escena,
    'actualizado',p.actualizado::date);
$$;

create or replace function public.talento_eliminar_usuario(quien uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists(select 1 from talento_admins where user_id=quien) then
    raise exception 'La cuenta de un administrador no se puede borrar desde la web.';
  end if;
  update talento_solicitudes set actores = array_remove(actores, quien) where quien = any(actores);
  delete from talento_perfiles where id = quien;
  begin
    delete from auth.users where id = quien;
  exception when others then
    raise notice 'El perfil se borró, pero el usuario sigue en Authentication: %', sqlerrm;
  end;
end $$;

-- ---------- 4. LO QUE PUEDE USAR CUALQUIER VISITANTE ----------
create or replace function public.talento_opciones() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'palabras',(select coalesce(jsonb_agg(jsonb_build_object('palabra',palabra,'grupo',grupo) order by
        array_position(array['Actuación','Habilidades','Idiomas y acentos','Perfil'],grupo),orden,palabra),'[]') from talento_palabras where activa),
    'localidades',(select coalesce(jsonb_agg(l order by l),'[]') from
        (select distinct p.localidad l from talento_perfiles p where talento_visible(p)) x));
$$;

create or replace function public.talento_buscar(filtros jsonb default '{}') returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  terminos text[] := array(select t from regexp_split_to_table(talento_norm(left(filtros->>'q',100)),'[^a-z0-9]+') t
                           where char_length(t)>1 and t not in ('de','la','el','en','con','los','las','que','un','una','del','para','anos'));
  pals text[] := array(select jsonb_array_elements_text(case when jsonb_typeof(filtros->'palabras')='array' then filtros->'palabras' else '[]' end));
  emin int := coalesce(nullif(filtros->>'edad_min','')::int,18);
  emax int := coalesce(nullif(filtros->>'edad_max','')::int,120);
  desde int := greatest(coalesce((filtros->>'desde')::int,0),0);
  total int; filas jsonb;
begin
  with base as (
    select p, talento_edad(pr.nacimiento) edad,
      talento_norm(concat_ws(' ',p.nombre,p.localidad,p.bio,array_to_string(p.palabras,' '),
        case p.genero when 'mujer' then 'mujer actriz' when 'varon' then 'varon hombre actor' when 'no_binario' then 'no binario' end,
        (select string_agg(k.sinonimos,' ') from talento_palabras k where k.palabra = any(p.palabras)))) texto
    from talento_perfiles p join talento_privados pr on pr.id=p.id
    where talento_visible(p)
      and (coalesce(filtros->>'genero','')='' or p.genero=filtros->>'genero')
      and (coalesce(filtros->>'localidad','')='' or p.localidad=filtros->>'localidad')
      and p.palabras @> pals
  ), hallados as (
    select * from base b where b.edad between emin and emax
      -- cada palabra buscada tiene que aparecer al comienzo de alguna palabra del perfil
      and not exists(select 1 from unnest(terminos) t where b.texto !~ ('\m'||t))
  )
  select (select count(*) from hallados),
    (select coalesce(jsonb_agg(talento_publico(h.p) order by h.ord),'[]') from (
       -- el orden rota cada día para que no aparezcan siempre los mismos primero
       select x.p, row_number() over (order by md5((x.p).id::text||current_date::text)) ord
       from hallados x order by ord offset desde limit 24) h)
  into total, filas;
  return jsonb_build_object('total',total,'actores',filas);
end $$;

create or replace function public.talento_actor(ref text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select talento_publico(p) from talento_perfiles p where p.slug=ref and talento_visible(p);
$$;

create or replace function public.talento_lista(ref text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('nombre',l.nombre,'actores',
    (select coalesce(jsonb_agg(talento_publico(p) order by la.agregado),'[]') from talento_lista_actores la
      join talento_perfiles p on p.id=la.actor where la.lista=l.id and talento_visible(p)))
  from talento_listas l where l.token=ref and l.activa;
$$;

create or replace function public.talento_pedir_contacto(datos jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare ids uuid[]; mail text := lower(trim(coalesce(datos->>'email','')));
begin
  if coalesce(datos->>'web','')<>'' then return; end if; -- trampa para robots
  select array_agg(p.id) into ids from talento_perfiles p
    where p.slug in (select jsonb_array_elements_text(datos->'actores')) and talento_visible(p);
  if ids is null then raise exception 'Ese perfil ya no está disponible.'; end if;
  if cardinality(ids)>30 then raise exception 'Elegí hasta 30 perfiles por solicitud.'; end if;
  if char_length(trim(coalesce(datos->>'nombre','')))<2 then raise exception 'Escribí tu nombre.'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Revisá el email.'; end if;
  if char_length(trim(coalesce(datos->>'proyecto','')))<4 then raise exception 'Contanos de qué proyecto se trata.'; end if;
  if (select count(*) from talento_solicitudes where email=mail and creado>now()-interval '1 day')>=8
     or (select count(*) from talento_solicitudes where creado>now()-interval '1 hour')>=40 then
    raise exception 'Recibimos muchas solicitudes seguidas. Probá más tarde o escribinos por WhatsApp.';
  end if;
  insert into talento_solicitudes(actores,nombre,organizacion,email,whatsapp,proyecto,fechas,pago,mensaje)
  values(ids,left(trim(datos->>'nombre'),100),left(coalesce(datos->>'organizacion',''),120),left(mail,200),
    left(coalesce(datos->>'whatsapp',''),40),left(trim(datos->>'proyecto'),200),left(coalesce(datos->>'fechas',''),120),
    left(coalesce(datos->>'pago',''),40),left(coalesce(datos->>'mensaje',''),1500));
end $$;

create or replace function public.talento_reportar(ref text, texto text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare quien uuid;
begin
  select p.id into quien from talento_perfiles p where p.slug=ref and talento_visible(p);
  if quien is null then raise exception 'Ese perfil ya no está disponible.'; end if;
  if char_length(trim(coalesce(texto,'')))<4 then raise exception 'Contanos cuál es el problema.'; end if;
  if (select count(*) from talento_reportes where actor=quien and creado>now()-interval '1 day')>=5 then return; end if;
  insert into talento_reportes(actor,motivo) values(quien,left(trim(texto),500));
end $$;

-- ---------- 5. LO QUE PUEDE USAR UN ACTOR CON SU PROPIO PERFIL ----------
create or replace function public.talento_mi_perfil() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare yo uuid := auth.uid(); r jsonb;
begin
  if yo is null then raise exception 'Tenés que iniciar sesión.'; end if;
  select to_jsonb(p) || jsonb_build_object('nacimiento',v.nacimiento,'whatsapp',v.whatsapp,'acepto',v.acepto_terminos is not null)
    into r from talento_perfiles p left join talento_privados v on v.id=p.id where p.id=yo;
  return jsonb_build_object('admin',talento_es_admin(),'perfil',r);
end $$;

create or replace function public.talento_guardar(datos jsonb, enviar boolean default false) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  yo uuid := auth.uid(); p talento_perfiles; nac date; k text; v text; base text; intento text; n int := 1;
  pals text[]; revisar jsonb := '{}'; completo boolean;
  campos text[] := array['nombre','foto_medio','foto_general','foto_extra','video_presentacion','video_reel','video_escena'];
  nuevos jsonb := '{}';
begin
  if yo is null then raise exception 'Tenés que iniciar sesión.'; end if;
  insert into talento_perfiles(id) values(yo) on conflict do nothing;
  insert into talento_privados(id) values(yo) on conflict do nothing;
  select * into p from talento_perfiles where id=yo for update;
  completo := enviar or p.estado in ('aprobado','pendiente');

  foreach k in array campos loop
    v := nullif(trim(coalesce(datos->>k,'')),'');
    if k like 'foto_%' and v is not null and v !~ ('^'||yo::text||'/[a-z0-9_-]+\.(webp|jpg)$') then raise exception 'La foto no es válida.'; end if;
    if k like 'video_%' and not talento_video_ok(v) then raise exception 'Los videos tienen que ser links de YouTube o Vimeo que empiecen con https://'; end if;
    nuevos := nuevos || jsonb_build_object(k,v);
  end loop;
  nac := nullif(datos->>'nacimiento','')::date;
  pals := array(select distinct jsonb_array_elements_text(coalesce(datos->'palabras','[]')));

  if char_length(coalesce(nuevos->>'nombre',''))>80 or char_length(coalesce(datos->>'localidad',''))>80 then raise exception 'El nombre o la localidad son demasiado largos.'; end if;
  if char_length(coalesce(datos->>'bio',''))>500 then raise exception 'La experiencia puede tener hasta 500 caracteres.'; end if;
  if talento_con_contacto(coalesce(datos->>'bio','')) or talento_con_contacto(coalesce(nuevos->>'nombre','')) or talento_con_contacto(coalesce(datos->>'localidad','')) then
    raise exception 'Sacá teléfonos, mails, redes o links de los textos: esos datos no se publican.'; end if;
  if cardinality(pals)>7 then raise exception 'Elegí hasta 7 palabras clave.'; end if;
  if exists(select 1 from unnest(pals) x where not (x = any(p.palabras)) and not exists(select 1 from talento_palabras t where t.palabra=x and t.activa)) then
    raise exception 'Hay una palabra clave que no está en la lista.'; end if;
  if nac is not null and (talento_edad(nac)<18 or talento_edad(nac)>110) then
    raise exception 'Por ahora la red es solo para mayores de 18 años. Revisá la fecha de nacimiento.'; end if;

  if completo then
    if char_length(coalesce(nuevos->>'nombre',''))<3 then raise exception 'Falta tu nombre.'; end if;
    if char_length(trim(coalesce(datos->>'localidad','')))<3 then raise exception 'Falta tu localidad.'; end if;
    if nac is null then raise exception 'Falta tu fecha de nacimiento.'; end if;
    if char_length(regexp_replace(coalesce(datos->>'whatsapp',''),'\D','','g')) not between 8 and 15 then raise exception 'Revisá tu WhatsApp: escribilo con código de área.'; end if;
    if nuevos->>'foto_medio' is null then raise exception 'Falta la foto de plano medio.'; end if;
    if nuevos->>'foto_general' is null then raise exception 'Falta la foto de cuerpo entero.'; end if;
    if nuevos->>'video_presentacion' is null then raise exception 'Falta el video de presentación.'; end if;
    if cardinality(pals)<3 then raise exception 'Elegí al menos 3 palabras clave.'; end if;
    if not coalesce((datos->>'acepto')::boolean,false) and not exists(select 1 from talento_privados where id=yo and acepto_terminos is not null) then
      raise exception 'Para enviar el perfil tenés que aceptar las condiciones.'; end if;
  end if;

  update talento_perfiles set localidad=trim(coalesce(datos->>'localidad','')),
    genero=nullif(datos->>'genero',''), bio=trim(coalesce(datos->>'bio','')), palabras=pals, actualizado=now() where id=yo;
  update talento_privados set nacimiento=nac, whatsapp=left(coalesce(datos->>'whatsapp',''),40),
    acepto_terminos=case when acepto_terminos is null and coalesce((datos->>'acepto')::boolean,false) then now() else acepto_terminos end,
    version_terminos=case when acepto_terminos is null and coalesce((datos->>'acepto')::boolean,false) then '1' else version_terminos end where id=yo;

  if p.estado='aprobado' then
    -- Publicado: nombre, fotos y videos nuevos esperan revisión; mientras tanto sigue visible lo anterior.
    foreach k in array campos loop
      if (nuevos->>k) is distinct from (to_jsonb(p)->>k) then revisar := revisar || jsonb_build_object(k,nuevos->>k); end if;
    end loop;
    update talento_perfiles set pendiente=nullif(revisar,'{}'::jsonb), enviado=case when revisar<>'{}' then now() else enviado end,
      renovado=now(), vence=now()+interval '1 year' where id=yo;
  else
    update talento_perfiles set nombre=coalesce(nuevos->>'nombre',''), foto_medio=nuevos->>'foto_medio', foto_general=nuevos->>'foto_general',
      foto_extra=nuevos->>'foto_extra', video_presentacion=nuevos->>'video_presentacion', video_reel=nuevos->>'video_reel', video_escena=nuevos->>'video_escena',
      estado=case when enviar then 'pendiente' else estado end, enviado=case when enviar then now() else enviado end where id=yo;
    if enviar and p.slug is null then
      base := trim(both '-' from regexp_replace(talento_norm(nuevos->>'nombre'),'[^a-z0-9]+','-','g'));
      if base='' then base := 'actor'; end if; intento := base;
      while exists(select 1 from talento_perfiles where slug=intento) loop n:=n+1; intento := base||'-'||n; end loop;
      update talento_perfiles set slug=intento where id=yo;
    end if;
  end if;
  return talento_mi_perfil();
end $$;

create or replace function public.talento_renovar() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update talento_perfiles set renovado=now(), vence=now()+interval '1 year' where id=auth.uid() and estado='aprobado';
  if not found then raise exception 'Solo se puede renovar un perfil aprobado.'; end if;
  return talento_mi_perfil();
end $$;

create or replace function public.talento_pausar(valor boolean) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update talento_perfiles set pausado=valor where id=auth.uid();
  return talento_mi_perfil();
end $$;

create or replace function public.talento_borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
  perform talento_eliminar_usuario(auth.uid());
end $$;

create or replace function public.talento_sugerir(texto text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare t text := lower(trim(coalesce(texto,'')));
begin
  if auth.uid() is null then raise exception 'Tenés que iniciar sesión.'; end if;
  if char_length(t) not between 2 and 40 then raise exception 'La palabra tiene que tener entre 2 y 40 letras.'; end if;
  if exists(select 1 from talento_palabras where talento_norm(palabra)=talento_norm(t) and activa) then raise exception 'Esa palabra ya está en la lista.'; end if;
  if (select count(*) from talento_sugerencias where usuario=auth.uid())>=5 then raise exception 'Ya mandaste 5 sugerencias. Las vamos a revisar.'; end if;
  insert into talento_sugerencias(palabra,usuario) values(t,auth.uid());
end $$;

-- ---------- 6. SOLO ADMINISTRADORES ----------
create or replace function public.talento_admin_datos() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  perform talento_exigir_admin();
  return jsonb_build_object(
    'actores',(select coalesce(jsonb_agg(to_jsonb(p)||jsonb_build_object('nacimiento',v.nacimiento,'edad',talento_edad(v.nacimiento),
        'whatsapp',v.whatsapp,'email',u.email,'etiquetas',coalesce(i.etiquetas,'{}'),'visible',coalesce(talento_visible(p),false),
        'historial',(select coalesce(jsonb_agg(to_jsonb(h) order by h.creado desc),'[]') from talento_historial h where h.actor=p.id)) order by p.enviado desc nulls last),'[]')
      from talento_perfiles p left join talento_privados v on v.id=p.id left join talento_interno i on i.id=p.id left join auth.users u on u.id=p.id),
    'solicitudes',(select coalesce(jsonb_agg(to_jsonb(s) order by s.creado desc),'[]') from (select * from talento_solicitudes order by creado desc limit 500) s),
    'listas',(select coalesce(jsonb_agg(to_jsonb(l)||jsonb_build_object('actores',(select coalesce(jsonb_agg(actor order by agregado),'[]') from talento_lista_actores where lista=l.id)) order by l.creado desc),'[]') from talento_listas l),
    'palabras',(select coalesce(jsonb_agg(to_jsonb(k) order by grupo,orden,palabra),'[]') from talento_palabras k),
    'sugerencias',(select coalesce(jsonb_agg(to_jsonb(g) order by g.creado),'[]') from talento_sugerencias g),
    'reportes',(select coalesce(jsonb_agg(to_jsonb(r) order by r.creado),'[]') from talento_reportes r));
end $$;

create or replace function public.talento_admin_accion(quien uuid, accion text, texto text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare p talento_perfiles; c jsonb; m text := nullif(trim(coalesce(texto,'')),'');
begin
  perform talento_exigir_admin();
  select * into p from talento_perfiles where id=quien for update;
  if not found then raise exception 'Ese perfil ya no existe.'; end if;
  if accion='aprobar' then
    if p.estado='aprobado' and p.pendiente is not null then
      c := p.pendiente;
      update talento_perfiles set
        nombre=case when c ? 'nombre' then c->>'nombre' else nombre end,
        foto_medio=case when c ? 'foto_medio' then c->>'foto_medio' else foto_medio end,
        foto_general=case when c ? 'foto_general' then c->>'foto_general' else foto_general end,
        foto_extra=case when c ? 'foto_extra' then c->>'foto_extra' else foto_extra end,
        video_presentacion=case when c ? 'video_presentacion' then c->>'video_presentacion' else video_presentacion end,
        video_reel=case when c ? 'video_reel' then c->>'video_reel' else video_reel end,
        video_escena=case when c ? 'video_escena' then c->>'video_escena' else video_escena end,
        pendiente=null, motivo=null where id=quien;
    elsif p.estado='pendiente' then
      update talento_perfiles set estado='aprobado', motivo=null, pendiente=null, renovado=now(), vence=now()+interval '1 year' where id=quien;
    else raise exception 'Este perfil no está esperando aprobación.'; end if;
  elsif accion in ('cambios','rechazar') then
    if m is null then raise exception 'Escribí el motivo: el actor lo va a ver.'; end if;
    if p.estado='aprobado' and p.pendiente is not null then
      update talento_perfiles set pendiente=null, motivo=m where id=quien; -- sigue publicado como estaba
    else
      update talento_perfiles set estado=case accion when 'cambios' then 'cambios' else 'rechazado' end, motivo=m where id=quien;
    end if;
  elsif accion='ocultar' then update talento_perfiles set oculto=true where id=quien;
  elsif accion='mostrar' then update talento_perfiles set oculto=false where id=quien;
  elsif accion='renovar' then update talento_perfiles set renovado=now(), vence=now()+interval '1 year' where id=quien and estado='aprobado';
  elsif accion='etiquetas' then
    insert into talento_interno(id,etiquetas) values(quien,array(select distinct lower(trim(x)) from unnest(string_to_array(coalesce(texto,''),',')) x where trim(x)<>''))
      on conflict (id) do update set etiquetas=excluded.etiquetas;
  elsif accion in ('nota','contacto','decision') then
    if m is null then raise exception 'Escribí algo antes de guardar.'; end if;
    insert into talento_historial(actor,tipo,texto) values(quien,accion,left(m,2000));
  elsif accion='eliminar' then perform talento_eliminar_usuario(quien);
  else raise exception 'Acción desconocida.'; end if;
end $$;

create or replace function public.talento_admin_gestion(accion text, d jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n bigint := nullif(d->>'id','')::bigint; s talento_sugerencias;
begin
  perform talento_exigir_admin();
  case accion
    when 'solicitud' then update talento_solicitudes set estado=coalesce(d->>'estado',estado), nota=left(coalesce(d->>'nota',nota),1500) where id=n;
    when 'solicitud_borrar' then delete from talento_solicitudes where id=n;
    when 'historial_borrar' then delete from talento_historial where id=n;
    when 'reporte_resolver' then delete from talento_reportes where id=n;
    when 'lista_crear' then
      if char_length(trim(coalesce(d->>'nombre','')))<2 then raise exception 'Ponele un nombre a la lista.'; end if;
      insert into talento_listas(nombre) values(left(trim(d->>'nombre'),120)) returning id into n;
    when 'lista_activa' then update talento_listas set activa=(d->>'activa')::boolean where id=n;
    when 'lista_borrar' then delete from talento_listas where id=n;
    when 'lista_agregar' then insert into talento_lista_actores(lista,actor) select n,x::uuid from jsonb_array_elements_text(d->'actores') x on conflict do nothing;
    when 'lista_quitar' then delete from talento_lista_actores where lista=n and actor=(d->>'actor')::uuid;
    when 'palabra' then
      if char_length(trim(coalesce(d->>'palabra',''))) not between 2 and 40 then raise exception 'La palabra tiene que tener entre 2 y 40 letras.'; end if;
      insert into talento_palabras(palabra,grupo,sinonimos,activa) values(lower(trim(d->>'palabra')),coalesce(nullif(d->>'grupo',''),'Habilidades'),coalesce(d->>'sinonimos',''),coalesce((d->>'activa')::boolean,true))
        on conflict (palabra) do update set grupo=excluded.grupo, sinonimos=excluded.sinonimos, activa=excluded.activa;
      delete from talento_sugerencias where palabra=lower(trim(d->>'palabra'));
    when 'sugerencia_borrar' then delete from talento_sugerencias where id=n;
    else raise exception 'Acción desconocida.';
  end case;
  return jsonb_build_object('id',n);
end $$;

-- ---------- 7. PERMISOS ----------
do $$ declare f record; begin
  for f in select p.oid::regprocedure firma, p.proname nombre from pg_proc p join pg_namespace n on n.oid=p.pronamespace
           where n.nspname='public' and p.proname like 'talento\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f.firma);
    if f.nombre in ('talento_opciones','talento_buscar','talento_actor','talento_lista','talento_pedir_contacto','talento_reportar') then
      execute format('grant execute on function %s to anon, authenticated', f.firma);
    elsif f.nombre in ('talento_mi_perfil','talento_guardar','talento_renovar','talento_pausar','talento_borrar_mi_cuenta','talento_sugerir',
                       'talento_es_admin','talento_admin_datos','talento_admin_accion','talento_admin_gestion') then
      execute format('grant execute on function %s to authenticated', f.firma);
    end if;
  end loop;
end $$;

-- ---------- 8. FOTOS ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('talento-fotos','talento-fotos',true,3145728,array['image/webp','image/jpeg'])
on conflict (id) do nothing;

do $$ begin
  if not exists(select 1 from pg_policies where schemaname='storage' and policyname='talento ver mis fotos') then
    create policy "talento ver mis fotos" on storage.objects for select to authenticated
      using (bucket_id='talento-fotos' and ((storage.foldername(name))[1]=auth.uid()::text or public.talento_es_admin()));
  end if;
  if not exists(select 1 from pg_policies where schemaname='storage' and policyname='talento subir mis fotos') then
    create policy "talento subir mis fotos" on storage.objects for insert to authenticated
      with check (bucket_id='talento-fotos' and (storage.foldername(name))[1]=auth.uid()::text);
  end if;
  if not exists(select 1 from pg_policies where schemaname='storage' and policyname='talento borrar mis fotos') then
    create policy "talento borrar mis fotos" on storage.objects for delete to authenticated
      using (bucket_id='talento-fotos' and ((storage.foldername(name))[1]=auth.uid()::text or public.talento_es_admin()));
  end if;
end $$;

-- ---------- 9. ADMINISTRADORES ----------
-- Copia los administradores que ya tenías en la Red de Actores anterior.
do $$ begin
  if exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='role') then
    execute $q$insert into public.talento_admins(user_id)
      select p.id from public.profiles p join auth.users u on u.id=p.id where p.role::text='admin' on conflict do nothing$q$;
  end if;
end $$;

commit;

-- Resultado: estos mails son administradores. Revisá que no haya nadie de más.
select u.email as administradores from public.talento_admins a join auth.users u on u.id=a.user_id;
