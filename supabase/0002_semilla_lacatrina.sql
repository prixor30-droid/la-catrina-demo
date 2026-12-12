-- =====================================================================
-- Datos de La Catrina Taquería (demo). Ejecutar DESPUÉS de 0001_esquema.sql
-- Los datos de pago y el WhatsApp son de EJEMPLO: se cambian desde el panel.
-- =====================================================================
do $$
declare r uuid; c_tacos uuid; c_burritos uuid; c_antojos uuid;
begin
  insert into restaurantes (slug, nombre, subtitulo, horario_texto, costo_domicilio, whatsapp, datos_pago, mesas)
  values ('lacatrina', 'La Catrina', 'Taquería',
          'Martes a sábado · 6:50 p. m. hasta agotar existencias',
          4000, '573000000000', 'Nequi 300 000 0000 · a nombre de La Catrina Taquería', 8)
  returning id into r;

  insert into categorias (restaurante_id, nombre, icono, orden) values (r, 'Tacos', 'taco', 1) returning id into c_tacos;
  insert into categorias (restaurante_id, nombre, icono, orden) values (r, 'Burritos', 'burrito', 2) returning id into c_burritos;
  insert into categorias (restaurante_id, nombre, icono, orden) values (r, 'Antojos', 'llama', 3) returning id into c_antojos;

  insert into productos (restaurante_id, categoria_id, nombre, descripcion, precio, orden) values
    (r, c_tacos,    'Taco individual de birria', 'Birria de res jugosa en tortilla, con cebolla y cilantro.', 6500, 1),
    (r, c_tacos,    'Tacos de birria x3',        'Tres tacos de birria para acompañar con consomé.',          18000, 2),
    (r, c_tacos,    'Taco individual de pollo',  'Pollo sazonado al estilo mexicano.',                        7000, 3),
    (r, c_tacos,    'Tacos de pollo x3',         'Tres tacos de pollo con salsa de la casa.',                 19000, 4),
    (r, c_burritos, 'Burritos mixtos',           'Tortilla grande rellena de carne, pollo, frijol y queso.',  13000, 1),
    (r, c_burritos, 'Mega burrito mixto',        'La versión gigante para los de buen apetito.',              20000, 2),
    (r, c_antojos,  'Quesadillas',               'Tortilla dorada con queso fundido y relleno.',              18000, 1),
    (r, c_antojos,  'Birriamen',                 'Ramen con caldo y carne de birria.',                        10000, 2),
    (r, c_antojos,  'Dorichingon',               'Doritos cargados con todo.',                                10000, 3),
    (r, c_antojos,  'Meronachos',                'Nachos con guacamole y queso derretido.',                   18000, 4);
end $$;

-- ---------------------------------------------------------------------
-- Dar acceso al personal. Primero crea el usuario en
--   Supabase > Authentication > Users > Add user (correo + contraseña, "Auto confirm").
-- Luego ejecuta esto cambiando el correo y el rol (dueno | mesero | cocina | domiciliario):
--
-- insert into miembros (restaurante_id, user_id, nombre, rol)
-- select (select id from restaurantes where slug = 'lacatrina'), id, 'Nombre', 'dueno'
--   from auth.users where email = 'CORREO_DEL_USUARIO';
-- ---------------------------------------------------------------------

-- Favoritos de la casa (estrella en el menu)
update productos set destacado = true
 where restaurante_id = (select id from restaurantes where slug = 'lacatrina')
   and nombre in ('Taco individual de birria', 'Mega burrito mixto', 'Birriamen');
