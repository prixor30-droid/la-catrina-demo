# Pedidos para restaurantes (multi-restaurante)

Catálogo público con pedidos a domicilio + panel del personal (mesas, cocina, domicilios, menú).
Cada restaurante es un "inquilino": su enlace es `/<slug>` (ej. `/lacatrina`) y su panel `/<slug>/staff`.

## Estructura
- `supabase/0001_esquema.sql` — tablas, seguridad (RLS), funciones y tiempo real.
- `supabase/0002_semilla_lacatrina.sql` — datos de La Catrina (menú, marca, mesas).
- `web/` — aplicación Next.js (catálogo, seguimiento del pedido, panel del personal).

## Modo demo (sin base de datos)
Si `web/.env.local` no existe, la app corre en **modo demo**: los datos se guardan en el navegador.
- `cd web && npm run dev -- -p 3100` → http://localhost:3100/lacatrina (cliente) y /lacatrina/staff (personal).
- En el panel se elige el rol (dueño, mesero, cocina, domiciliario). Cada pestaña puede tener un rol distinto
  y se sincronizan entre sí. El botón "DEMO · reiniciar" borra los pedidos de prueba.
- Al poner las llaves de Supabase en `.env.local`, la misma app usa la base de datos real (`web/src/lib/datos/`).

## Puesta en marcha con Supabase (producción)
1. Crear un proyecto en supabase.com.
2. En *SQL Editor* ejecutar `0001_esquema.sql` y luego `0002_semilla_lacatrina.sql`.
3. En *Authentication > Users* crear un usuario (con "Auto confirm") y ejecutar el `insert into miembros` que está al final de la semilla.
4. Copiar `web/.env.example` a `web/.env.local` y pegar la URL y la llave `anon` (Project Settings > API).
5. `cd web && npm run dev` y abrir http://localhost:3000/lacatrina

## Roles
`dueno` (todo), `mesero` (mesas y domicilios), `cocina` (cocina), `domiciliario` (domicilios).

## Pendiente para crecer
Subdominio por restaurante, panel para crear restaurantes nuevos, edición completa del menú con fotos,
reportes de ventas, impresión de comandas y pagos en línea (opcional).

## Pedido en mesa con QR

- Cada mesa tiene un QR que abre `/<slug>?mesa=N` (ej. `/lacatrina?mesa=5`).
- El mesero **abre la mesa** desde el panel (Mesas > tocar la mesa > Abrir mesa). Hasta entonces el cliente solo ve el menú.
- Con la mesa abierta el cliente pide por rondas, con notas por plato, ve el estado (Recibido, En cocina, Listo) y la cuenta, y puede llamar al mesero.
- El pedido llega directo a cocina. El pago es con el mesero: "Cobrar y cerrar" cierra la mesa y el QR deja de poder pedir.
- Con Supabase hay que ejecutar también `supabase/0003_mesas_qr.sql` (después de 0001 y 0002).
- Pendiente: generar e imprimir los QR de cada mesa.
