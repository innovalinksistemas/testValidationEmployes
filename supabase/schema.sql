-- Esquema de Validación de Empleados.
-- Ejecutar completo en Supabase > SQL Editor. Se puede volver a ejecutar sin perder datos.

-- ---------------------------------------------------------------- Tablas

create table if not exists public.empleados (
  numero_empleado text unique,                 -- No.Emple.
  nombre          text not null check (nombre <> ''),
  cedula          text primary key check (cedula ~ '^[0-9A-Z]+$'), -- sin guiones ni espacios
  codigo_contrato text not null default '',
  activo          boolean not null default true,
  nac             text not null default '',    -- nacionalidad
  departamento    text not null default '',
  categoria       text not null default '',
  puesto          text not null check (puesto <> ''),
  -- Propias de la app
  foto            text not null default '',    -- dataURL (JPEG de 320 px) o URL
  qr_token        uuid not null unique default gen_random_uuid()
);

-- Convierte la primera versión de la tabla (cargo, estado, email, fechas) conservando los datos.
-- Si la tabla ya tiene el formato actual, no hace nada.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'empleados' and column_name = 'estado'
  ) then
    alter table public.empleados rename column cargo to puesto;
    alter table public.empleados
      add column numero_empleado text unique,
      add column codigo_contrato text not null default '',
      add column activo          boolean not null default true,
      add column nac             text not null default '',
      add column categoria       text not null default '';
    update public.empleados set activo = (estado = 'activo');
    alter table public.empleados drop column estado;
  end if;
end;
$$;

-- La app ya no usa estas columnas de la primera versión. Para borrarlas junto con sus datos:
-- alter table public.empleados drop column email, drop column fecha_ingreso, drop column fecha_baja;

-- Una sola fila con el diseño de la credencial
create table if not exists public.configuracion (
  id             int primary key default 1 check (id = 1),
  diseno_tarjeta jsonb not null default '{}'
);

-- Usuarios de Supabase Auth con acceso al módulo /admin.
-- Tener cuenta no basta: hay que estar en esta lista.
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ------------------------------------------------------------- Funciones

-- Limpia los datos también cuando se importan desde un CSV: "001-1234567-8" -> "00112345678"
create or replace function public.normalizar_empleado()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.cedula := upper(regexp_replace(new.cedula, '[^0-9A-Za-z]', '', 'g'));
  new.numero_empleado := nullif(btrim(new.numero_empleado), '');
  return new;
end;
$$;

drop trigger if exists normalizar_empleado on public.empleados;
create trigger normalizar_empleado before insert or update on public.empleados
  for each row execute function public.normalizar_empleado();

create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.administradores where user_id = (select auth.uid()));
$$;

-- Única puerta de entrada del escáner público. Recibe el token del QR o una cédula y
-- devuelve puesto y foto solo si el empleado está activo; nunca nombre, cédula ni correo.
create or replace function public.validar_credencial(valor text)
returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v   text := btrim(coalesce(valor, ''));
  emp public.empleados;
begin
  if v ~ '^[0-9\s-]{6,20}$' then
    select * into emp from public.empleados where cedula = regexp_replace(v, '[^0-9]', '', 'g');
  elsif v ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
    select * into emp from public.empleados where qr_token = v::uuid;
  end if;

  if emp.cedula is null then
    return jsonb_build_object('result', 'invalido');
  elsif not emp.activo then
    return jsonb_build_object('result', 'inactivo');
  end if;
  return jsonb_build_object('result', 'activo', 'puesto', emp.puesto, 'foto', emp.foto);
end;
$$;

-- Genera un token nuevo; el QR anterior deja de ser válido. Respeta RLS (security invoker).
create or replace function public.regenerar_qr(p_cedula text)
returns setof public.empleados
language sql volatile security invoker set search_path = ''
as $$
  update public.empleados set qr_token = gen_random_uuid() where cedula = p_cedula returning *;
$$;

-- -------------------------------------------------------------- Permisos

alter table public.empleados       enable row level security;
alter table public.configuracion   enable row level security;
alter table public.administradores enable row level security; -- sin políticas: solo se edita desde el panel

drop policy if exists "admin gestiona empleados" on public.empleados;
create policy "admin gestiona empleados" on public.empleados
  for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

drop policy if exists "admin gestiona configuracion" on public.configuracion;
create policy "admin gestiona configuracion" on public.configuracion
  for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

revoke all on public.empleados, public.configuracion, public.administradores from anon, authenticated;
grant select, insert, update on public.empleados, public.configuracion to authenticated;

revoke execute on function public.es_admin(), public.validar_credencial(text), public.regenerar_qr(text)
  from public, anon, authenticated;
grant execute on function public.validar_credencial(text) to anon, authenticated;
grant execute on function public.es_admin(), public.regenerar_qr(text) to authenticated;
