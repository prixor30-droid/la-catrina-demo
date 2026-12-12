-- =====================================================================
-- Plataforma de catálogo y pedidos para restaurantes (multi-restaurante)
-- Pegar completo en Supabase > SQL Editor > Run.
-- Principios:
--   * Cada restaurante es un "inquilino": todo cuelga de restaurante_id.
--   * El público (anon) solo LEE el menú y CREA pedidos por funciones (RPC)
--     que recalculan los precios en el servidor. Nunca toca las tablas.
--   * El personal entra con Supabase Auth y solo ve su restaurante (RLS).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tablas ----------
create table restaurantes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  nombre text not null,
  subtitulo text not null default '',
  horario_texto text not null default '',
  pedidos_activos boolean not null default true,
  costo_domicilio integer not null default 0 check (costo_domicilio >= 0),
  whatsapp text not null default '',
  datos_pago text not null default '',
  mesas integer not null default 0 check (mesas between 0 and 200),
  color_1 text not null default '#d91b60',
  color_2 text not null default '#2a9d5c',
  color_3 text not null default '#f2a93b',
  ultimo_pedido integer not null default 0,
  creado timestamptz not null default now()
);

create table miembros (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  nombre text not null default '',
  rol text not null check (rol in ('dueno','mesero','cocina','domiciliario')),
  unique (restaurante_id, user_id)
);
create index on miembros (user_id);

create table categorias (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes on delete cascade,
  nombre text not null,
  icono text not null default '',           -- clave del icono: taco, burrito, llama...
  orden integer not null default 0
);
create index on categorias (restaurante_id, orden);

create table productos (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes on delete cascade,
  categoria_id uuid references categorias on delete set null,
  nombre text not null,
  descripcion text not null default '',
  precio integer not null check (precio >= 0),          -- pesos colombianos
  imagen_url text,
  destacado boolean not null default false,   -- favorito de la casa (estrella)
  disponible boolean not null default true,
  orden integer not null default 0
);
create index on productos (restaurante_id, orden);

create table pedidos (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes on delete cascade,
  numero integer not null,                               -- consecutivo por restaurante
  tipo text not null check (tipo in ('mesa','domicilio','recoger')),
  mesa integer,
  estado text not null default 'nuevo'
    check (estado in ('esperando_pago','nuevo','preparando','listo','en_camino','entregado','cancelado')),
  pago text check (pago in ('contraentrega','transferencia')),
  pago_confirmado boolean not null default false,
  cliente_nombre text,
  cliente_telefono text,
  cliente_direccion text,
  cliente_referencia text,
  notas text,
  costo_domicilio integer not null default 0,
  subtotal integer not null default 0,
  total integer not null default 0,
  domiciliario_id uuid references miembros on delete set null,
  creado_por uuid references auth.users on delete set null,
  token uuid not null default gen_random_uuid(),         -- permite al cliente ver SU pedido
  cerrado boolean not null default false,                -- solo mesas: cuenta cobrada
  ronda integer not null default 1,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  unique (restaurante_id, numero)
);
create index on pedidos (restaurante_id, creado desc);
create index on pedidos (restaurante_id, estado);

create table pedido_items (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos on delete cascade,
  restaurante_id uuid not null references restaurantes on delete cascade,
  producto_id uuid references productos on delete set null,
  nombre text not null,                                  -- se guarda el nombre y precio del momento
  precio integer not null,
  cantidad integer not null check (cantidad between 1 and 50),
  nota text not null default '',
  ronda integer not null default 1
);
create index on pedido_items (pedido_id);
create index on pedido_items (restaurante_id);

-- ---------- Triggers ----------
create function trg_numero_pedido() returns trigger language plpgsql as $$
begin
  update restaurantes set ultimo_pedido = ultimo_pedido + 1
   where id = new.restaurante_id returning ultimo_pedido into new.numero;
  return new;
end $$;
create trigger numero_pedido before insert on pedidos
  for each row execute function trg_numero_pedido();

create function trg_actualizado() returns trigger language plpgsql as $$
begin new.actualizado = now(); return new; end $$;
create trigger actualizado before update on pedidos
  for each row execute function trg_actualizado();

-- ---------- Ayudantes de seguridad ----------
create function es_miembro(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where restaurante_id = r and user_id = auth.uid())
$$;
create function es_dueno(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where restaurante_id = r and user_id = auth.uid() and rol = 'dueno')
$$;

-- ---------- RLS ----------
alter table restaurantes enable row level security;
alter table miembros     enable row level security;
alter table categorias   enable row level security;
alter table productos    enable row level security;
alter table pedidos      enable row level security;
alter table pedido_items enable row level security;

-- Público: leer el catálogo
create policy "ver restaurantes" on restaurantes for select to anon, authenticated using (true);
create policy "ver categorias"   on categorias   for select to anon, authenticated using (true);
create policy "ver productos"    on productos    for select to anon, authenticated using (true);

-- Dueño: administra su restaurante y su menú
create policy "dueno edita restaurante" on restaurantes for update to authenticated
  using (es_dueno(id)) with check (es_dueno(id));
create policy "dueno gestiona categorias" on categorias for all to authenticated
  using (es_dueno(restaurante_id)) with check (es_dueno(restaurante_id));
create policy "dueno gestiona productos" on productos for all to authenticated
  using (es_dueno(restaurante_id)) with check (es_dueno(restaurante_id));

-- Equipo
create policy "ver equipo" on miembros for select to authenticated using (es_miembro(restaurante_id));
create policy "dueno gestiona equipo" on miembros for all to authenticated
  using (es_dueno(restaurante_id)) with check (es_dueno(restaurante_id));

-- Pedidos: solo el personal del restaurante los ve; solo puede cambiar 4 columnas
create policy "personal ve pedidos" on pedidos for select to authenticated using (es_miembro(restaurante_id));
create policy "personal actualiza pedidos" on pedidos for update to authenticated
  using (es_miembro(restaurante_id)) with check (es_miembro(restaurante_id));
create policy "personal ve items" on pedido_items for select to authenticated using (es_miembro(restaurante_id));

revoke all on pedidos, pedido_items, miembros from anon;
revoke update on pedidos from authenticated;
grant update (estado, pago_confirmado, domiciliario_id, cerrado) on pedidos to authenticated;
revoke insert, delete on pedidos, pedido_items from authenticated;

-- ---------- Funciones públicas (RPC) ----------
-- El cliente crea un pedido a domicilio. Los precios se toman de la base de datos.
create function crear_pedido_domicilio(
  p_slug text, p_entrega text, p_nombre text, p_telefono text, p_direccion text,
  p_referencia text, p_pago text, p_notas text, p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r restaurantes; v_id uuid; v_num int; v_token uuid; v_sub int := 0;
  it jsonb; prod productos; v_cant int; v_envio int; v_tipo text;
begin
  select * into r from restaurantes where slug = p_slug;
  if not found then raise exception 'Restaurante no encontrado'; end if;
  if not r.pedidos_activos then raise exception 'Por ahora no estamos recibiendo pedidos.'; end if;
  if p_entrega not in ('domicilio','recoger') then raise exception 'Tipo de entrega inválido'; end if;
  v_tipo := p_entrega;
  v_envio := case when v_tipo = 'recoger' then 0 else r.costo_domicilio end;
  if p_pago not in ('contraentrega','transferencia') then raise exception 'Forma de pago inválida'; end if;

  p_nombre := left(trim(coalesce(p_nombre,'')), 80);
  p_direccion := left(trim(coalesce(p_direccion,'')), 200);
  p_referencia := left(trim(coalesce(p_referencia,'')), 150);
  p_notas := left(trim(coalesce(p_notas,'')), 200);
  p_telefono := trim(coalesce(p_telefono,''));
  if v_tipo = 'recoger' then p_direccion := ''; p_referencia := ''; end if;
  if p_nombre = '' or (v_tipo = 'domicilio' and p_direccion = '') or p_telefono !~ '^[0-9 +()-]{7,20}$' then
    raise exception 'Revisa tu nombre, teléfono y dirección.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 40 then
    raise exception 'El pedido está vacío o es muy grande.';
  end if;
  -- freno básico contra abuso: máx. 5 pedidos por teléfono cada 10 minutos
  if (select count(*) from pedidos where restaurante_id = r.id and cliente_telefono = p_telefono
        and creado > now() - interval '10 minutes') >= 5 then
    raise exception 'Demasiados pedidos seguidos. Intenta en unos minutos.';
  end if;

  insert into pedidos (restaurante_id, numero, tipo, estado, pago, cliente_nombre, cliente_telefono,
                       cliente_direccion, cliente_referencia, notas, costo_domicilio)
  values (r.id, 0, v_tipo,
          case when p_pago = 'transferencia' then 'esperando_pago' else 'nuevo' end,
          p_pago, p_nombre, p_telefono, nullif(p_direccion,''), nullif(p_referencia,''), p_notas, v_envio)
  returning id, numero, token into v_id, v_num, v_token;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from productos where id = (it->>'id')::uuid and restaurante_id = r.id;
    if not found then raise exception 'Producto no encontrado'; end if;
    if not prod.disponible then raise exception '"%" está agotado', prod.nombre; end if;
    v_cant := (it->>'cantidad')::int;
    if v_cant is null or v_cant not between 1 and 50 then raise exception 'Cantidad inválida'; end if;
    insert into pedido_items (pedido_id, restaurante_id, producto_id, nombre, precio, cantidad, nota)
    values (v_id, r.id, prod.id, prod.nombre, prod.precio, v_cant, left(trim(coalesce(it->>'nota','')), 120));
    v_sub := v_sub + prod.precio * v_cant;
  end loop;

  update pedidos set subtotal = v_sub, total = v_sub + costo_domicilio where id = v_id;
  return jsonb_build_object('id', v_id, 'token', v_token, 'numero', v_num, 'total', v_sub + v_envio);
end $;

-- El cliente consulta SU pedido con el id + el token que recibió
create function ver_pedido(p_id uuid, p_token uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'numero', p.numero, 'tipo', p.tipo, 'estado', p.estado, 'pago', p.pago, 'pago_confirmado', p.pago_confirmado,
    'subtotal', p.subtotal, 'costo_domicilio', p.costo_domicilio, 'total', p.total, 'creado', p.creado,
    'items', coalesce((select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad, 'precio', i.precio, 'nota', i.nota) order by i.id)
                       from pedido_items i where i.pedido_id = p.id), '[]'::jsonb))
  from pedidos p where p.id = p_id and p.token = p_token
$$;
grant execute on function crear_pedido_domicilio, ver_pedido to anon, authenticated;

-- ---------- Funciones del personal ----------
-- El mesero abre o amplía la cuenta de una mesa.
create function agregar_a_mesa(p_restaurante uuid, p_mesa int, p_items jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  r restaurantes; v_id uuid; v_ronda int; it jsonb; prod productos; v_cant int;
begin
  if not es_miembro(p_restaurante) then raise exception 'Sin permiso'; end if;
  select * into r from restaurantes where id = p_restaurante;
  if p_mesa is null or p_mesa not between 1 and r.mesas then raise exception 'Mesa inválida'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 60 then
    raise exception 'La orden está vacía.';
  end if;

  select id, ronda + 1 into v_id, v_ronda from pedidos
   where restaurante_id = r.id and tipo = 'mesa' and mesa = p_mesa and not cerrado
   for update;
  if v_id is null then
    insert into pedidos (restaurante_id, numero, tipo, mesa, estado, creado_por)
    values (r.id, 0, 'mesa', p_mesa, 'nuevo', auth.uid()) returning id into v_id;
    v_ronda := 1;
  else
    update pedidos set ronda = v_ronda,
      estado = case when estado in ('listo','entregado') then 'nuevo' else estado end
     where id = v_id;
  end if;

  for it in select * from jsonb_array_elements(p_items) loop
    select * into prod from productos where id = (it->>'id')::uuid and restaurante_id = r.id;
    if not found then raise exception 'Producto no encontrado'; end if;
    if not prod.disponible then raise exception '"%" está agotado', prod.nombre; end if;
    v_cant := (it->>'cantidad')::int;
    if v_cant is null or v_cant not between 1 and 50 then raise exception 'Cantidad inválida'; end if;
    insert into pedido_items (pedido_id, restaurante_id, producto_id, nombre, precio, cantidad, nota, ronda)
    values (v_id, r.id, prod.id, prod.nombre, prod.precio, v_cant, left(trim(coalesce(it->>'nota','')), 120), v_ronda);
  end loop;

  update pedidos set
    subtotal = (select coalesce(sum(precio * cantidad), 0) from pedido_items where pedido_id = v_id),
    total    = (select coalesce(sum(precio * cantidad), 0) from pedido_items where pedido_id = v_id)
   where id = v_id;
  return v_id;
end $$;

-- Cualquier miembro puede marcar un producto como agotado / disponible
create function set_disponible(p_producto uuid, p_valor boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_r uuid;
begin
  select restaurante_id into v_r from productos where id = p_producto;
  if v_r is null or not es_miembro(v_r) then raise exception 'Sin permiso'; end if;
  update productos set disponible = p_valor where id = p_producto;
end $$;
revoke execute on function agregar_a_mesa, set_disponible from public, anon;
grant execute on function agregar_a_mesa, set_disponible to authenticated;

-- ---------- Tiempo real para el personal ----------
alter publication supabase_realtime add table pedidos, pedido_items, productos;
