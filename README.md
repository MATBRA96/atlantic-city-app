# Atlantic City – Sistema de Gestión de Clientes (v2)

Sistema web para centralizar la información de clientes, registrar la atención y las solicitudes, controlar el acceso por roles y apoyar la toma de decisiones con indicadores.

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Vista (frontend) | HTML, CSS, JavaScript y **React + Vite** (menú lateral con modo iconos) |
| Lógica (backend) | **Node.js + Express** |
| Base de datos | **SQL Server** (`sql/schema.sql` + `sql/migracion_v2.sql`) |
| Pruebas | **Jest** (unitarias) y **Supertest** (integración) |
| Seguridad | JWT, contraseñas con bcrypt, permisos por rol, auditoría y control de cuentas activas/inactivas |

## Roles y permisos

| Funcionalidad | Admin | Gerente | Vendedor | Marketing | Consulta | Usuario |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Registrar clientes | ✓ | — | ✓ | — | — | — |
| Consultar y buscar clientes | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Editar clientes (Vendedor: solo contacto) | ✓ | — | ✓ | — | — | — |
| Desactivar / reactivar clientes | ✓ | — | — | — | — | — |
| Registrar observaciones y solicitudes | ✓ | ✓ | ✓ | — | — | — |
| Ver estadísticas y reportes | ✓ | ✓ | — | ✓ | — | — |
| Exportar reportes (CSV / Excel) | ✓ | ✓ | — | ✓ | — | — |
| Gestionar promociones (campañas) | ✓ | — | — | ✓ | — | — |
| Gestionar usuarios, roles y contraseñas | ✓ | — | — | — | — | — |
| Ver historial de actividades | ✓ | — | — | — | — | — |
| Editar su propio perfil | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

El servidor verifica cada permiso; ocultar opciones en pantalla solo es una comodidad para el usuario.

## Módulos

- **Dashboard:** clientes activos e inactivos, usuarios, atenciones pendientes, promociones vigentes, clientes por categoría, últimos registros y actividad reciente.
- **Clientes:** búsqueda, filtros por categoría y estado, ficha con datos, atención e historial de cambios, alta, edición y desactivación.
- **Atención al cliente:** observaciones, consultas y solicitudes, con empleado responsable y estado (pendiente / resuelta).
- **Reportes:** clientes por mes, registros por empleado y exportación a CSV.
- **Usuarios** (solo administrador): crear cuentas, asignar roles, activar o desactivar, restablecer contraseñas.
- **Historial** (solo administrador): quién creó, editó o desactivó cada registro, y qué campos cambiaron.
- **Mi perfil:** actualizar el nombre y cambiar la contraseña.

## Categorías de clientes

Regular, VIP, Corporativo y Nuevo. Se pueden ampliar desde la tabla `CategoriasCliente`.

## Actualizar una instalación existente (v1 → v2)

1. En SSMS, ejecuta **una sola vez** `sql/migracion_v2.sql` sobre la base `AtlanticCity`. No vuelvas a ejecutar `schema.sql`.
2. En `server/`: `npm install` y luego `npm run dev`.
3. En `client/`: `npm install` y luego `npm run dev`.

## Puesta en marcha desde cero

1. Ejecuta `sql/schema.sql` en SSMS y después `sql/migracion_v2.sql`.
2. Backend: copia `server/.env.example` a `server/.env`, completa los datos, y ejecuta `npm install`, `npm run seed` y `npm run dev`.
3. Frontend: en `client/` ejecuta `npm install` y `npm run dev`.
4. Pruebas del backend: `npm test` dentro de `server/`.

## Publicación en la web

- **Código:** sube el proyecto a GitHub; el flujo `.github/workflows/ci.yml` ejecuta pruebas y compilación en cada cambio.
- **Base de datos:** Azure SQL Database o SQL Server en un proveedor de nube.
- **API:** Render, Railway o Azure App Service, con las variables del `.env` en el panel del proveedor.
- **Frontend:** Netlify, Vercel o GitHub Pages; define `VITE_API_URL` con la dirección pública de la API.

## Seguridad en producción

Usa un `JWT_SECRET` largo y aleatorio, cambia la contraseña del administrador, activa `DB_ENCRYPT=true` y restringe `CORS_ORIGIN` a la dirección del frontend.
