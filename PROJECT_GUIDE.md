# MDRN HATS — Guía central del proyecto

> **Fuente única de contexto del proyecto.** Lee este archivo antes de explorar el repositorio. Resume el propósito, la arquitectura, las aplicaciones, el estado real de las funciones, la base de datos, la configuración, los comandos y las reglas de trabajo. Para una tarea concreta, después inspecciona únicamente los archivos relacionados.

Última revisión: 2026-12-11

## 1. Qué es el proyecto

MDRN HATS es una tienda de gorras/moda con una tienda pública y un panel administrativo. El objetivo es que el administrador mantenga el catálogo y que esos cambios se reflejen en la tienda sin editar el frontend.

El producto principal en este repositorio es la combinación de:

- API en ASP.NET Core 8.
- Aplicación React + Vite + TypeScript para la tienda y `/admin`.
- PostgreSQL administrado por Supabase.
- Supabase Storage para archivos de imágenes de producto.

El proyecto también contiene `mdrn/`, una aplicación Next.js/Prisma independiente. **No es el frontend React/Vite conectado a la API principal**. Sus diferencias se describen en la sección 13.

## 2. Estado actual: implementado y pendiente

### Implementado en la aplicación principal

- Inicio de sesión/registro/renovación de sesión en la API con ASP.NET Identity, JWT y refresh tokens rotatorios.
- Catálogo público de productos activos; detalle de producto con imágenes, variantes, stock y precio.
- Panel `/admin` con inicio de sesión y CRUD de productos, filtros por activos/inactivos y baja lógica.
- Validación de nombre, precio mayor que cero, variantes, SKU y stock en el backend.
- Carga de imágenes locales desde el panel, con validación de JPEG/PNG/WebP y límite de 2 MB; los archivos se suben a Supabase Storage.
- La portada obtiene los productos del catálogo y los recorre en un carrusel automático infinito. Si el sistema operativo solicita reducir movimiento, el carrusel no se autoanima.
- Ficha de producto muestra la variante como texto normal. `Comprar` agrega la variante seleccionada al carrito y navega a `/cart`.
- Carrito frontend con productos, variante, cantidad, subtotal y opción de quitar artículos; el contador del encabezado refleja las unidades.

### Límites actuales que no deben confundirse con funciones terminadas

- El carrito vive únicamente en memoria dentro de React. Se pierde al recargar la página o cerrar la pestaña; aún no se guarda en Supabase ni en `Carts`/`CartItems`.
- No hay endpoints ni servicios de órdenes, checkout, pagos, envíos ni puntos de recogida. Las tablas `Orders`, `OrderItems` y `Payments` existen como modelo de datos preparado, no como flujo funcional.
- No se procesa ni almacena información de tarjeta. Cuando se implemente el pago, debe usarse una pasarela.
- No hay interfaz de registro/inicio de sesión de clientes completa en la tienda, aunque la API tiene endpoints de autenticación.
- Los botones de búsqueda, video y algunos enlaces de contenido son placeholders.
- La PWA/app móvil, cupones, categorías y analítica son trabajo futuro, no asumir que ya existen.

## 3. Aplicación principal: arquitectura y carpetas

### Backend

Arquitectura por capas:

```text
backend/Api  ->  backend/Application  ->  backend/Domain
backend/Infrastructure  ->  Application + Domain
```

- `backend/Api`: aplicación ASP.NET Core, controladores, JWT, CORS, Swagger, rate limiting, middleware y configuración de inicio.
- `backend/Application`: contratos, interfaces, validadores y excepciones de aplicación. No debe depender de Infrastructure.
- `backend/Domain`: entidades y reglas del dominio; no debe depender de API, EF Core ni del frontend.
- `backend/Infrastructure`: EF Core/Npgsql, Identity, persistencia, servicios y conexión con Supabase Storage.
- `backend/Tests`: pruebas xUnit.
- `MDRN_HATS.sln`: solución .NET de la aplicación principal.

### Frontend principal

`frontend/` es la aplicación React/Vite. Su propio `package.json` define los scripts y dependencias del storefront. El `package.json` de la raíz no es el manifiesto de esta aplicación.

- `frontend/src/routes`: rutas.
- `frontend/src/store/pages`: inicio, catálogo, detalle y carrito.
- `frontend/src/store/cart`: estado compartido del carrito.
- `frontend/src/admin/pages`: acceso y administración.
- `frontend/src/shared/api`: cliente HTTP, sesión y llamadas al catálogo.
- `frontend/src/shared/components`: layout, control de rutas y presentación de imágenes.
- `frontend/src/index.css`: estilos globales.

## 4. Rutas visibles y navegación

| Ruta | Función |
| --- | --- |
| `/` | Inicio, colección/carrusel, producto destacado y contenido de marca. |
| `/catalog` | Productos activos devueltos por la API. |
| `/product/:id` | Detalle, fotos, variantes y compra de una unidad. |
| `/cart` | Carrito temporal del navegador. |
| `/admin/login` | Inicio de sesión administrativo. |
| `/admin` | Panel administrativo. |
| `/admin/products` | Crear, editar, desactivar/reactivar y revisar productos. |

El frontend usa React Router y consume la API mediante `VITE_API_URL` (por defecto `http://localhost:8080`). En desarrollo, abre la tienda como `http://localhost:5173`; la API permite ese origen por CORS. `127.0.0.1:5173` no es equivalente si no está incluido expresamente en `Cors:AllowedOrigins`.

## 5. API principal

Controladores actuales: `AuthController` y `ProductsController`, en `backend/Api/Controllers`.

### Autenticación: `/api/auth`

| Método y ruta | Acceso | Propósito |
| --- | --- | --- |
| `POST /api/auth/register` | Público | Registrar un cliente y crear sesión. |
| `POST /api/auth/login` | Público | Iniciar sesión. Limitado a 5 intentos por minuto por dirección IP. |
| `POST /api/auth/refresh` | Público con refresh token | Rotar refresh token y emitir un nuevo access token. |

La API guarda hashes SHA-256 de refresh tokens, no el token original. Access tokens JWT incluyen roles. Las contraseñas las gestiona Identity y nunca se guardan en texto plano.

### Catálogo: `/api/products`

| Método y ruta | Acceso | Propósito |
| --- | --- | --- |
| `GET /api/products` | Público | Lista productos activos. |
| `GET /api/products/{id}` | Público | Obtiene un producto activo. |
| `GET /api/products/admin` | `Admin` | Lista activos e inactivos para administración. |
| `POST /api/products` | `Admin` | Crea producto, variantes e imágenes (URLs). |
| `PUT /api/products/{id}` | `Admin` | Actualiza producto, variantes e imágenes. |
| `DELETE /api/products/{id}` | `Admin` | Desactiva el producto; no lo elimina físicamente. |
| `POST /api/products/images` | `Admin` | Recibe multipart `file` y carga la imagen a Storage. |

Los ejemplos HTTP se encuentran en `backend/Api/Products.http`. Antes de crear/actualizar, el backend valida el precio y los SKU. Al subir fotos desde el panel, la carga a Storage ocurre **antes** de crear/actualizar el producto; si Storage no está configurado, la solicitud falla y el producto no se guarda en ese intento.

## 6. Datos y persistencia

La aplicación principal usa PostgreSQL en Supabase con EF Core/Npgsql. El esquema de la tienda está en `public`; la autenticación de la aplicación es ASP.NET Identity, no Supabase Auth.

| Tabla/grupo | Función |
| --- | --- |
| `AspNetUsers`, `AspNetRoles`, `AspNetUserRoles` y demás `AspNet*` | Usuarios, roles y datos de Identity. |
| `RefreshTokens` | Hash, vencimiento, revocación y rotación de refresh tokens. |
| `Products` | Nombre, descripción, precio base, fechas y `Active`. `Active=false` es baja lógica. |
| `ProductVariants` | Color, talla, SKU único y stock. El stock vive en la variante. |
| `ProductImages` | URL, texto alternativo y orden. No guarda los bytes de la imagen. |
| `Drops` | Modelo de colección/lanzamiento; el vínculo de producto es opcional. |
| `PickupPoints` | Puntos de recogida y datos que pueden copiarse a la orden. |
| `Orders`, `OrderItems`, `Payments` | Estructura preparada para compras y pagos; todavía no hay flujo API de checkout. |

`OrderItems` incluye `UnitPrice`, `ProductName` y descripción de variante para conservar los datos históricos de compra. El futuro checkout debe validar stock/precio en el backend y guardar el precio unitario al comprar.

Migraciones existentes:

- `20261105194601_InitialCreate`.
- `20261111065938_AlignDropsAndPickupPoints`.

Al iniciar, la API ejecuta `Database.MigrateAsync` e inicializa los roles `Admin` y `Customer`. Por eso, antes de conectar una base con datos reales hay que verificar migraciones y respaldos. El detalle de relaciones, índices y reglas está en `docs/BASE_DATOS.md`; esta guía contiene el resumen suficiente para entender el proyecto sin leer todos los archivos.

## 7. Configuración local y secretos

Requisitos de desarrollo: .NET 8 SDK y Node.js 20.19+ o 22.12+. Los secretos de backend se guardan con .NET User Secrets en Development o en el gestor de secretos del entorno desplegado. No se guardan claves reales en Git, Markdown, `.env` del frontend ni en variables `VITE_*`.

Desde la raíz, ejemplo de configuración local (sustituye los marcadores en tu terminal; nunca compartas valores reales):

```powershell
$project = "backend\Api\MDRN_HATS.Api.csproj"
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<SUPABASE_SESSION_POOLER_CONNECTION_STRING>" --project $project
dotnet user-secrets set "Jwt:Key" "<RANDOM_KEY_OF_AT_LEAST_32_UTF8_BYTES>" --project $project
dotnet user-secrets set "Jwt:Issuer" "MDRN_HATS" --project $project
dotnet user-secrets set "Jwt:Audience" "MDRN_HATS" --project $project
dotnet user-secrets set "Cors:AllowedOrigins" "http://localhost:5173" --project $project
dotnet user-secrets set "Admin:Email" "<ADMIN_EMAIL>" --project $project
dotnet user-secrets set "Admin:Password" "<ADMIN_PASSWORD>" --project $project
dotnet user-secrets set "Supabase:Url" "https://<PROJECT_REF>.supabase.co" --project $project
dotnet user-secrets set "Supabase:SecretKey" "<SERVER_SIDE_SECRET_KEY>" --project $project
```

Notas:

- Usa los datos de conexión **Session pooler** de Supabase y exige SSL.
- La contraseña Admin debe cumplir Identity: 12+ caracteres, mayúscula, minúscula, dígito y símbolo. No hay credenciales por defecto. El seed crea el usuario solo si no existe; cambiar el secreto no cambia la contraseña de un Admin ya creado.
- Crea manualmente en Supabase Storage el bucket público `product-images`. La API usa `Supabase:SecretKey` solo en servidor. `Supabase:ProductImagesBucket` es opcional; el valor predeterminado es `product-images`.
- El bucket público permite leer imágenes de catálogo; no pongas una clave secreta en el cliente.
- `frontend/.env.example` contiene `VITE_API_URL=http://localhost:8080`. Copia a `frontend/.env` si se necesita ajustar la URL. Un archivo `.env` de la raíz no configura el backend.
- En ASP.NET Core, variables de entorno jerárquicas usan doble guion bajo, por ejemplo `ConnectionStrings__DefaultConnection`, `Jwt__Key`, `Cors__AllowedOrigins`, `Admin__Email` y `Supabase__SecretKey`.
- Las variables del script de respaldo son `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`, `BACKUP_DIR` y `RETENTION_DAYS`.

## 8. Cómo ejecutar, compilar y probar

Ejecuta API y frontend en terminales separadas, desde la raíz:

```powershell
dotnet run --project backend\Api
```

```powershell
Set-Location frontend
npm install
npm run dev
```

- Tienda: `http://localhost:5173`.
- API: `http://localhost:8080`.
- Swagger en Development: `http://localhost:8080/swagger`.

Verificación habitual:

```powershell
dotnet build MDRN_HATS.sln
dotnet test MDRN_HATS.sln
Set-Location frontend
npm run lint
npm run build
```

## 9. Seguridad y reglas que deben preservarse

- La API, no el navegador, es la autoridad para validar precio y stock durante cualquier compra. Nunca confiar en el precio/stock enviado por el cliente.
- Guardar el precio unitario histórico en `OrderItems` cuando se implemente checkout.
- Usar baja lógica (`Active`) para productos.
- Proteger todos los endpoints administrativos con `[Authorize(Roles = "Admin")]`.
- No almacenar número de tarjeta, CVV ni otros datos de tarjeta; delegar pagos a una pasarela.
- Mantener claves de Supabase/JWT/DB fuera del repositorio y fuera de `frontend`/variables `VITE_*`.
- Mantener dependencias por capas: API -> Application -> Domain; Infrastructure implementa interfaces de Application.
- Usar validadores y contratos existentes antes de duplicar reglas.
- La API aplica migraciones al arrancar: respaldar y revisar el cambio antes de tocar esquema de producción.
- Interfaz mobile-first, textos públicos en español y moneda CRC (`es-CR`).
- Commits en español con formato convencional, por ejemplo `feat: agrega variante de producto` o `fix: corrige stock`.

## 10. Copias de seguridad

`scripts/backup-db.sh` crea un dump PostgreSQL comprimido con `pg_dump` y `gzip`. Requiere `PGHOST`, `PGDATABASE`, `PGUSER` y `PGPASSWORD`; `BACKUP_DIR` por defecto es `./backups` y `RETENTION_DAYS` por defecto es 14. La planificación nocturna al NAS/OpenMediaVault es un objetivo operativo; el script por sí solo no configura cron ni confirma que el NAS esté conectado.

## 11. Despliegue previsto

El destino previsto es frontend en Cloudflare Pages, API en Render Starter, PostgreSQL/Storage en Supabase y respaldos en NAS/OpenMediaVault. No se encontró configuración de despliegue (por ejemplo `wrangler.toml`, `render.yaml` o `Dockerfile`) en la raíz al redactar esta guía; no asumir que el despliegue ya está automatizado ni que estos servicios están conectados en producción.

## 12. Mapa de archivos principales

| Archivo/carpeta | Qué contiene |
| --- | --- |
| `PROJECT_GUIDE.md` | Contexto central; primera lectura para agentes y personas. |
| `README.md` | Entrada breve que apunta a esta guía. |
| `AGENTS.md`, `CLAUDE.md`, `.github/Copilot-instructions.md` | Puntos de entrada pequeños que remiten a esta guía. |
| `backend/Api/Controllers` | Endpoints de autenticación y productos. |
| `backend/Application/Contracts` | Contratos HTTP/de aplicación. |
| `backend/Application/Validation` | Reglas de entrada y archivos. |
| `backend/Domain/Entities` | Entidades persistentes del dominio. |
| `backend/Infrastructure/Persistence` | EF Core, `AppDbContext`, configuraciones y migraciones. |
| `backend/Infrastructure/Services` | Implementación de autenticación, productos e imágenes. |
| `frontend/src/routes/AppRoutes.tsx` | Mapa de rutas React. |
| `frontend/src/store/pages` | Páginas públicas. |
| `frontend/src/store/cart` | Estado temporal del carrito. |
| `frontend/src/admin/pages` | Inicio de sesión y panel administrativo. |
| `frontend/src/shared/api` | Acceso HTTP, JWT y productos. |
| `docs/BASE_DATOS.md` | Referencia ampliada del esquema de PostgreSQL. |
| `backend/Api/Products.http` | Solicitudes de ejemplo para endpoints de productos. |
| `scripts/backup-db.sh` | Respaldo manual/automatizable de PostgreSQL. |
| `mdrn/` | Aplicación Next.js independiente descrita abajo. |

Los directorios `.agents/skills`, `.claude/skills` y similares contienen guías/herramientas de agentes; no son la documentación de arquitectura de la tienda ni se deben leer completos para una tarea normal. Carga una skill solo cuando la tarea corresponda.

## 13. Subproyecto independiente `mdrn/`

`mdrn/` es una aplicación Next.js 16.2.11 separada, con React 19 y Prisma 7/PostgreSQL. Tiene su propio `package.json`, `README.md`, `CLAUDE.md`, `AGENTS.md`, `prisma/schema.prisma` y configuración mediante `DATABASE_URL`.

Estado observado:

- `mdrn/app/page.tsx` todavía es la página de inicio de plantilla de Next.js.
- `mdrn/app/productos/page.tsx` consulta `Producto` y `Categoria` usando Prisma.
- Su esquema Prisma tiene modelos en español (`Producto`, `Categoria`, `Usuario`, `Orden`, `ItemOrden`); es distinto del modelo EF Core del backend principal.
- No se observó integración entre este Next.js/Prisma y el frontend `frontend/` o la API .NET. No mezclar sus variables, modelos, rutas ni migraciones con la aplicación principal.
- Ejecutar sus comandos desde `mdrn/`; antes de cambiar Next.js/Prisma, revisar la documentación de la versión instalada y las instrucciones específicas de esa herramienta.

Mientras no se decida migrar la tienda a Next.js, considera `frontend/` + `backend/` como el flujo principal y `mdrn/` como una aplicación separada en progreso.

## 14. Instrucciones para agentes

1. Lee esta guía como única introducción global al proyecto.
2. Usa el código y los archivos de configuración como fuente final si algo cambió después de la fecha de revisión.
3. Explora solo los archivos relacionados con la petición; no vuelvas a escanear todo el repositorio sin necesidad.
4. No leas los archivos de secretos ni imprimas valores sensibles.
5. Si cambias arquitectura, rutas, persistencia, despliegue o estado de una función, actualiza esta guía y deja los demás documentos como enlaces/punteros.
6. Para una función nueva o alterada, ejecuta las verificaciones aplicables listadas en la sección 8.
