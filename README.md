<div align="center">
  <img src="docs/assets/logo.svg" width="96" alt="Logo de Bingo Imperial" />
  <h1>Bingo Imperial</h1>
  <p><b>Sistema de venta de cartones de bingo para equipos de vendedores: API NestJS, PWA en React y sincronización en tiempo real.</b></p>
  <img src="https://img.shields.io/badge/estado-en_desarrollo-orange?style=for-the-badge" alt="Estado: en desarrollo" />
  <img src="https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white" alt="NestJS 11" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 18" />
  <img src="https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/pnpm-monorepo-F69220?style=for-the-badge&logo=pnpm&logoColor=white" alt="pnpm monorepo" />
  <p>
    <a href="#-inicio-rápido">Inicio rápido</a> ·
    <a href="#-características">Características</a> ·
    <a href="#️-arquitectura">Arquitectura</a> ·
    <a href="#-pruebas">Pruebas</a> ·
    <a href="#-lo-que-todavía-no-existe">Limitaciones</a> ·
    <a href="#-contribuir">Contribuir</a>
  </p>
</div>

Bingo Imperial es la reescritura, como monorepo TypeScript, de un sistema anterior Android + Flask. Los administradores suben PDFs con cartones;
los vendedores los **reservan, venden o liberan** desde una PWA, y los cambios se propagan a todos por WebSocket. **No es** un sistema terminado:
el procesamiento de PDF actual es una prueba de concepto y las pruebas automatizadas cubren solo unas pocas piezas del backend.

## 🎬 Vista rápida

Aplicación corrida en local con PostgreSQL y Redis. Los usuarios son ficticios y los cartones se cargaron directamente en la base como datos de ejemplo, porque el procesador de PDF todavía no los crea (ver [limitaciones](#-lo-que-todavía-no-existe)). En las tres capturas de venta y panel del administrador, las ventas se hicieron con la propia app (la del cartón 1001, desde el botón «Vender») y las imágenes salen del procesador de PDF; solo se repartieron las horas de cuatro ventas para que el gráfico tuviera varios puntos. En las demás, las imágenes y los estados de venta también son datos cargados:

<table>
  <tr>
    <td align="center" valign="top" width="100%"><a href="docs/screenshots/cartones.png"><img src="docs/screenshots/cartones.png" width="100%" alt="Lista de cartones vista en escritorio" /></a><br /><sub>La misma lista en escritorio</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" valign="top" width="50%"><a href="docs/screenshots/usuarios.png"><img src="docs/screenshots/usuarios.png" width="100%" alt="Lista de usuarios con rol y estado, vista del administrador" /></a><br /><sub>Administración de usuarios</sub></td>
    <td align="center" valign="top" width="50%"><a href="docs/screenshots/permisos.png"><img src="docs/screenshots/permisos.png" width="100%" alt="Interruptores de permisos del rol vendedor" /></a><br /><sub>Permisos configurables del vendedor</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/login-movil.png"><img src="docs/screenshots/login-movil.png" width="100%" alt="Pantalla de inicio de sesión de Recorte Bingo en móvil" /></a><br /><sub>Inicio de sesión</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/panel-vendedor-movil.png"><img src="docs/screenshots/panel-vendedor-movil.png" width="100%" alt="Panel del vendedor con cartones totales, disponibles, vendidos y reservados" /></a><br /><sub>Panel del vendedor</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/cartones-movil.png"><img src="docs/screenshots/cartones-movil.png" width="100%" alt="Lista de cartones con filtros y estado de cada uno" /></a><br /><sub>Cartones con búsqueda, filtros y estado</sub></td>
    <td align="center" valign="top" width="25%"><a href="docs/screenshots/detalle-carton-movil.png"><img src="docs/screenshots/detalle-carton-movil.png" width="100%" alt="Detalle de un cartón disponible con botones Vender, Reservar y Compartir" /></a><br /><sub>Detalle de un cartón</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center" valign="top" width="33%"><a href="docs/screenshots/vender-carton-movil.png"><img src="docs/screenshots/vender-carton-movil.png" width="100%" alt="Formulario para vender un cartón con comprador, teléfono, precio y notas" /></a><br /><sub>Formulario de venta</sub></td>
    <td align="center" valign="top" width="33%"><a href="docs/screenshots/venta-realizada-movil.png"><img src="docs/screenshots/venta-realizada-movil.png" width="100%" alt="Cartón en estado vendido con su comprador y precio" /></a><br /><sub>El mismo cartón, ya vendido</sub></td>
    <td align="center" valign="top" width="33%"><a href="docs/screenshots/panel-admin-movil.png"><img src="docs/screenshots/panel-admin-movil.png" width="100%" alt="Panel del administrador con ventas por hora, totales de cartones, ingresos y éxito de PDFs" /></a><br /><sub>Panel del administrador</sub></td>
  </tr>
</table>

La app necesita PostgreSQL y Redis (y Ghostscript/GraphicsMagick para `pdf2pic`). Flujo previsto según el código; el PDF se convierte a imagen, pero los cartones todavía no se crean a partir de él (ver [limitaciones](#-lo-que-todavía-no-existe)):

```text
Admin     → sube un PDF (por partes) → la API lo encola (BullMQ) → se genera imagen de cartón
Vendedor  → lista/busca cartones → toca uno (bloqueo temporal en Redis) → reserva / vende / libera
Todos     → ven el cambio al instante (eventos Socket.IO: reservado, vendido, liberado, bloqueado)
Admin     → dashboard, reportes Excel/PDF, auditoría, grupos, usuarios y permisos del rol vendedor
```

## ✨ Características

| Característica | Detalle |
|---|---|
| Cartones | Listado, búsqueda por número, detalle con imagen; estados `disponible`, `vendido`, `reservado`; vender/reservar/liberar con transacciones Prisma y borrado |
| Tiempo real | `RealtimeGateway` (Socket.IO): evento `carton:tap` con bloqueo temporal en Redis (`SET NX EX`, liberación con script Lua) y difusión de cambios de estado |
| PDFs | Subida en partes (`subir-pdf`, `pdf-parte`, `pdf-completar`), estados de procesamiento y cola BullMQ |
| Usuarios y grupos | Roles `admin` y `vendedor`; grupos de vendedores; CRUD de usuarios y grupos |
| Permisos configurables | Para el rol vendedor: `subir_pdf`, `vender`, `reservar`, `liberar` (editables por el admin). Cada vendedor solo libera sus propios cartones; borrar cartones es exclusivo del admin |
| Autenticación | Login con JWT; verificación de hashes compatibles con Werkzeug (usuarios migrados de Flask) y argon2 para el resto |
| Reportes y dashboard | Estadísticas, reporte en Excel y en PDF, gráficos (Recharts) |
| Auditoría | Tabla `AuditLog` y pantalla de auditoría |
| Banners | CRUD de banners con imagen |
| PWA | `vite-plugin-pwa` (autoUpdate), manifiesto "Recorte Bingo", prompt de instalación |
| Migración | `tools/migrate-sqlite`: importa la base SQLite anterior (usuarios, grupos, cartones, PDFs) y guía de corte |

## 🏗️ Arquitectura

```mermaid
flowchart LR
  subgraph FE["frontend (React 18 + Vite + Tailwind)"]
    PG["pages/*"] --> ST["zustand + TanStack Query"]
    RT["useRealtimeCartones (socket.io-client)"]
  end
  subgraph BE["backend (NestJS 11, prefijo /api)"]
    CT["Controllers"] --> UC["core/application/use-cases"]
    UC --> DOM["core/domain (entities, repositories)"]
    UC --> PR["Prisma"]
    GW["realtime/RealtimeGateway"] --> LK["LocksService (Redis)"]
    Q["queue/PdfProcessor (BullMQ)"]
  end
  LIB["libs/common (Zod, permisos, contrato de jobs)"]
  PGDB[("PostgreSQL")]
  RD[("Redis")]
  FE -- "HTTP /api" --> CT
  RT <-- "WebSocket" --> GW
  PR --> PGDB
  Q --> RD
  LK --> RD
  Q --> PGDB
  LIB -.-> FE
  LIB -.-> BE
```

## 🚀 Inicio rápido

| Requisito | Versión |
|---|---|
| Node.js | >= 22 (`engines`) |
| pnpm | 10 (`packageManager`) |
| Docker | para PostgreSQL 16 y Redis 7 de desarrollo |
| Ghostscript + GraphicsMagick | los necesita `pdf2pic` para convertir PDFs |

```bash
pnpm install
cp .env.example .env                 # completa DATABASE_URL, REDIS_URL, JWT_SECRET, DATA_DIR
pnpm infra:up                        # postgres (puerto 5433) + redis (6379)
pnpm --filter @bingo/common build
pnpm --filter backend prisma:migrate
pnpm --filter backend seed           # admin inicial y permisos por defecto

# en terminales separadas
pnpm dev:api                         # API en http://localhost:3000 (el proxy de Vite apunta ahí; VITE_API_PORT lo cambia)
pnpm dev:web                         # PWA en http://localhost:5180
```

> Verificado en local, sin Docker y aplicando el SQL de las migraciones a mano: compilan `libs/common`, `backend` y `frontend`, la semilla crea el admin, la API arranca y se puede vender, reservar y procesar un PDF. El puerto por defecto de la API es 3000 y el proxy de Vite ahora apunta a ese mismo puerto (si arrancas la API con otro `PORT`, define `VITE_API_PORT` con el mismo valor).
> La contraseña del admin viene de `ADMIN_PASSWORD` (por defecto, un valor de desarrollo): cámbiala.

<details>
<summary>Variables de entorno (.env.example)</summary>

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión PostgreSQL (Prisma) |
| `REDIS_URL` | Redis para la cola y los bloqueos de cartones (`REDIS_HOST`/`REDIS_PORT`/`REDIS_PASSWORD` siguen aceptándose si `REDIS_URL` no está) |
| `JWT_SECRET` | Obligatorio para firmar tokens (`getOrThrow`) |
| `DATA_DIR` | Carpeta de PDFs, imágenes y banners |
| `ADMIN_PASSWORD` | Contraseña del admin sembrado |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Solo `docker-compose.prod.yml` |

</details>

<details>
<summary>Estructura de carpetas</summary>

```text
backend/        NestJS: auth, cartones, pdfs, queue, realtime, grupos, users, permisos,
                reportes, dashboard, audit, banners, storage; prisma/ (schema + migraciones + seed)
  src/core/     Arquitectura limpia: domain (entities, repositories) y application/use-cases
frontend/       PWA React: pages, components, hooks, stores, api
libs/common/    Schemas Zod, permisos y contrato de jobs compartidos
docker/         docker-compose.dev.yml y docker-compose.prod.yml (Coolify)
tools/migrate-sqlite/   Migración desde el sistema Flask
specs/ y spect/ y docs/ Specs 001–007, notas de arquitectura y constitución del proyecto
```

</details>

<details>
<summary>Despliegue (Coolify)</summary>

`docker/docker-compose.prod.yml` define `postgres`, `redis`, `api` y `frontend` (nginx sirve la PWA y hace proxy de `/api`). Variables obligatorias: `POSTGRES_PASSWORD` y `JWT_SECRET`.

</details>

## 🧪 Pruebas

`pnpm test` ejecuta Vitest en `backend/` (hoy cubre la resolución de la conexión Redis, el guard de JWT, las estadísticas del panel y el procesador de PDF). No hay CI. La estrategia prevista está en `spect/testing.md` (documento de planificación).

## 🔒 Seguridad

- Login con JWT; `JWT_SECRET` es obligatorio al arrancar.
- Guards de JWT y de permisos por rol; permisos del vendedor configurables.
- El grupo del vendedor se lee de la base en cada petición (nunca del cuerpo ni del token), y un usuario desactivado o eliminado deja de tener acceso a la API HTTP aunque su token siga vigente.
- Hashes de contraseña con argon2 y compatibilidad con hashes Werkzeug de la migración.
- Bitácora de auditoría de acciones; un usuario con movimientos registrados no se puede eliminar, solo desactivar.
- Puntos débiles: `enableCors({ origin: true })` y gateway con `cors: { origin: '*' }`; sin limitador de intentos de login visible en el código; la contraseña inicial del admin tiene un valor por defecto de desarrollo.

## 🚧 Lo que todavía no existe

- El procesador convierte **solo la primera página** de cada PDF ("prueba de concepto" según el propio comentario del código); el recorte y armado completo del cartón no están.
- **«Regenerar imágenes» no hace nada todavía**: encola el trabajo, pero el procesador solo sabe tratar PDFs y ese trabajo falla.
- Cobertura de pruebas más allá de las piezas indicadas en [Pruebas](#-pruebas), y CI.
- Sin archivo de licencia.

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Para errores o ideas, abre un [issue](../../issues/new). Para cambios de código, haz un fork, crea una rama y envía un pull request explicando qué cambia y cómo lo probaste.

## 📄 Licencia

Sin licencia definida: todos los derechos reservados por defecto.

<div align="center"><sub>Hecho por Luiss2080 · Bingo Imperial</sub></div>
