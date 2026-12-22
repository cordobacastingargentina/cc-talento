-- Solo si hace falta sumar un administrador.
-- 1) Esa persona primero crea su cuenta en CC Talento.
-- 2) Cambiá el mail de abajo y tocá Run.
insert into public.talento_admins(user_id)
select id from auth.users where lower(email) = lower('CAMBIAR@MAIL.COM')
on conflict do nothing;

select u.email as administradores from public.talento_admins a join auth.users u on u.id = a.user_id;
