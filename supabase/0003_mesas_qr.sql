-- =====================================================================
-- 0003 · Pedido en mesa con QR
-- Ejecutar DESPUÉS de 0001 y 0002.
--
-- Flujo: el mesero ABRE la mesa cuando sienta a los clientes; desde ese
-- momento el QR de esa mesa (…/lacatrina?mesa=5) puede pedir. Al cobrar
-- y cerrar, la mesa se cierra y el QR deja de poder pedir.
-- =====================================================================

create table mesas_abiertas (
  restaurante_id uuid not null references restaurantes on delete cascade,
  mesa integer not null,
  llamando boolean not null default false,   -- el cliente pidió al mesero
  abierta timestamptz not null default now(),
  primary key (restaurante_id, mesa)
);

alter table mesas_abiertas enable row level security;
create policy "personal ve mesas abiertas" on mesas_abiertas for select to authenticated
  using (es_miembro(restaurante_id));
revoke all on mesas_abiertas from anon;
revoke insert, update, delete on mesas_abiertas from authenticated;

-- ---------- Interna: agrega una ronda a la cuenta de la mesa ----------
-- La usan el mesero (agregar_a_mesa) y el cliente con QR (pedir_en_mesa).
create function _agregar_ronda(p_restaurante uuid, p_mesa int, p_items jsonb, p_usuario uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  r restaurantes; v_id uuid; v_ronda int; it jsonb; prod productos; v_cant int;
begin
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
    values (r.id, 0, 'mesa', p_mesa, 'nuevo', p_usuario) returning id into v_id;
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

  insert into mesas_abiertas (restaurante_id, mesa) values (r.id, p_mesa) on conflict do nothing;
  return v_id;
end $$;
revoke execute on function _agregar_ronda from public, anon, authenticated;

-- El mesero toma una orden (reemplaza la versión de 0001; ahora también abre la mesa)
create or replace function agregar_a_mesa(p_restaurante uuid, p_mesa int, p_items jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
begin
  if not es_miembro(p_restaurante) then raise exception 'Sin permiso'; end if;
  return _agregar_ronda(p_restaurante, p_mesa, p_items, auth.uid());
end $$;

-- ---------- Personal ----------
create function abrir_mesa(p_restaurante uuid, p_mesa int) returns void
language plpgsql security definer set search_path = public as $$
declare r restaurantes;
begin
  if not es_miembro(p_restaurante) then raise exception 'Sin permiso'; end if;
  select * into r from restaurantes where id = p_restaurante;
  if p_mesa is null or p_mesa not between 1 and r.mesas then raise exception 'Mesa inválida'; end if;
  insert into mesas_abiertas (restaurante_id, mesa) values (p_restaurante, p_mesa) on conflict do nothing;
end $$;

-- Cobrar y cerrar: cierra la cuenta (si la hay) y deja la mesa libre
create function cerrar_mesa(p_restaurante uuid, p_mesa int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_miembro(p_restaurante) then raise exception 'Sin permiso'; end if;
  update pedidos set cerrado = true
   where restaurante_id = p_restaurante and tipo = 'mesa' and mesa = p_mesa and not cerrado;
  delete from mesas_abiertas where restaurante_id = p_restaurante and mesa = p_mesa;
end $$;

create function atender_llamado(p_restaurante uuid, p_mesa int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_miembro(p_restaurante) then raise exception 'Sin permiso'; end if;
  update mesas_abiertas set llamando = false where restaurante_id = p_restaurante and mesa = p_mesa;
end $$;

revoke execute on function abrir_mesa, cerrar_mesa, atender_llamado, agregar_a_mesa from public, anon;
grant execute on function abrir_mesa, cerrar_mesa, atender_llamado, agregar_a_mesa to authenticated;

-- ---------- Público (el cliente con el QR de la mesa) ----------
create function cuenta_mesa(p_slug text, p_mesa int) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r restaurantes; p pedidos; m mesas_abiertas;
begin
  select * into r from restaurantes where slug = p_slug;
  if not found then return null; end if;
  select * into m from mesas_abiertas where restaurante_id = r.id and mesa = p_mesa;
  select * into p from pedidos where restaurante_id = r.id and tipo = 'mesa' and mesa = p_mesa and not cerrado;
  return jsonb_build_object(
    'abierta', (m.mesa is not null or p.id is not null),
    'llamando', coalesce(m.llamando, false),
    'estado', p.estado, 'ronda', coalesce(p.ronda, 0), 'total', coalesce(p.total, 0),
    'items', coalesce((select jsonb_agg(jsonb_build_object('nombre', i.nombre, 'cantidad', i.cantidad,
                         'precio', i.precio, 'nota', i.nota, 'ronda', i.ronda) order by i.ronda, i.id)
                       from pedido_items i where i.pedido_id = p.id), '[]'::jsonb));
end $$;

create function pedir_en_mesa(p_slug text, p_mesa int, p_items jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r restaurantes;
begin
  select * into r from restaurantes where slug = p_slug;
  if not found then raise exception 'Restaurante no encontrado'; end if;
  if jsonb_typeof(p_items) = 'array' and jsonb_array_length(p_items) > 40 then
    raise exception 'El pedido es muy grande.';
  end if;
  -- Solo se puede pedir si el mesero abrió la mesa
  if not exists (select 1 from mesas_abiertas where restaurante_id = r.id and mesa = p_mesa)
     and not exists (select 1 from pedidos where restaurante_id = r.id and tipo = 'mesa' and mesa = p_mesa and not cerrado) then
    raise exception 'Tu mesa aún no está abierta. Pídele al mesero que la abra.';
  end if;
  perform _agregar_ronda(r.id, p_mesa, p_items, null);
end $$;

create function llamar_mesero(p_slug text, p_mesa int) returns void
language plpgsql security definer set search_path = public as $$
declare r restaurantes;
begin
  select * into r from restaurantes where slug = p_slug;
  if not found then raise exception 'Restaurante no encontrado'; end if;
  update mesas_abiertas set llamando = true where restaurante_id = r.id and mesa = p_mesa;
end $$;

grant execute on function cuenta_mesa, pedir_en_mesa, llamar_mesero to anon, authenticated;

-- ---------- Tiempo real ----------
alter publication supabase_realtime add table mesas_abiertas;
