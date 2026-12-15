# Reparium

Aplicación web de seguimiento de reparaciones y gestión de taller desarrollada con **Java 21**, **Spring Boot**, **Spring Web MVC**, **Spring Data JPA**, **Spring Security**, **Thymeleaf** y **H2**. Incluye un frontend separado en **Next.js** y **Tailwind CSS** dentro de la carpeta [`frontend/`](frontend/).

## Funcionalidades

- **Consulta pública (`/`, `/seguimiento`)**: permite a los clientes consultar el estado de su equipo mediante un código de seguimiento único (formato `XXXX-XXXX`).
- **Panel técnico autenticado (`/panel`)**: protegido con Spring Security y CSRF; permite:
  - Registrar clientes (`POST /api/clientes`) y técnicos (`POST /api/tecnicos`).
  - Crear órdenes de trabajo con código autogenerado (`POST /api/ordenes`).
  - Actualizar estado, observaciones y datos de la orden (`PUT /api/ordenes/{id}`) con historial de cambios (`HistorialEstado`).
  - Consultar el cliente dueño del dispositivo desde el código de seguimiento y eliminar órdenes (`DELETE /api/ordenes/{id}`).
- **Frontend Next.js (`frontend/`)**: interfaz web independiente que consume la API REST del backend.
  - Página de inicio con consulta pública de seguimiento y acceso técnico.
  - Login contra Spring Security (sesión + CSRF) y panel de gestión.
  - ABMC (alta, baja, modificación y consulta) de clientes, técnicos y órdenes de trabajo.
  - Baja de registros siempre confirmada con un **lightbox** de consulta al usuario.
  - Estilos recreados con Tailwind CSS a partir de la identidad visual original.

## Requisitos y ejecución

### Backend

- **Java 21**
- Maven Wrapper incluido en `reparium/`

```powershell
cd reparium
.\mvnw.cmd spring-boot:run
```

La aplicación queda disponible en `http://localhost:8080`.

- **Usuario de prueba** (`application.properties`): `tecnico@reparium.io`
- **Contraseña por defecto**: `0011` (configurable con `REPARIUM_DEV_PASSWORD`)
- **Consola H2**: `http://localhost:8080/h2-console` (`jdbc:h2:mem:repariumdb`, usuario `reparium`, sin contraseña)

### Frontend Next.js

- **Node.js 20 o superior**
- Con el backend levantado en `http://localhost:8080`:

```bash
cd frontend
npm install
npm run dev
```

El frontend queda disponible en `http://localhost:3000`.

Opcionalmente se puede cambiar la URL del backend creando `frontend/.env.local`:

```
BACKEND_URL=http://localhost:8080
```

## Endpoints principales

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/` | Público | Vista de inicio (consulta pública y acceso técnico) |
| `GET` | `/seguimiento?codigo={codigo}` | Público | Consulta de estado por código de seguimiento |
| `POST` | `/login` | Público | Autenticación con sesión y CSRF |
| `POST` | `/logout` | Autenticado | Cierre de sesión |
| `GET` | `/panel` | Autenticado | Panel de gestión del taller |
| `GET` | `/api/clientes` | Autenticado | Lista todos los clientes |
| `GET` | `/api/clientes/{id}` | Autenticado | Obtiene un cliente por ID |
| `POST` | `/api/clientes` | Autenticado | Crea un nuevo cliente |
| `PUT` | `/api/clientes/{id}` | Autenticado | Actualiza un cliente |
| `DELETE` | `/api/clientes/{id}` | Autenticado | Elimina un cliente (bloqueado si tiene órdenes) |
| `GET` | `/api/tecnicos` | Autenticado | Lista todos los técnicos |
| `GET` | `/api/tecnicos/{id}` | Autenticado | Obtiene un técnico por ID |
| `POST` | `/api/tecnicos` | Autenticado | Crea un nuevo técnico |
| `PUT` | `/api/tecnicos/{id}` | Autenticado | Actualiza un técnico |
| `DELETE` | `/api/tecnicos/{id}` | Autenticado | Elimina un técnico (bloqueado si tiene órdenes asignadas) |
| `GET` | `/api/ordenes` | Autenticado | Lista todas las órdenes de trabajo |
| `GET` | `/api/ordenes/{id}` | Autenticado | Obtiene una orden por ID |
| `GET` | `/api/ordenes/tracking/{codigo}` | Autenticado | Obtiene una orden por código de seguimiento |
| `GET` | `/api/ordenes/estado/{estado}` | Autenticado | Filtra órdenes por `EstadoOrden` |
| `POST` | `/api/ordenes` | Autenticado | Crea una orden de trabajo |
| `PUT` | `/api/ordenes/{id}` | Autenticado | Actualiza estado, observaciones o datos de una orden |
| `DELETE` | `/api/ordenes/{id}` | Autenticado | Elimina una orden (bloqueado si está `ENTREGADO`) |

Las peticiones a `/api/**` sin sesión responden `401 Unauthorized` (JSON), y las peticiones que modifican datos requieren el token CSRF de Spring Security.

## Frontend Next.js: consumo de la API del backend

### Estructura

```
frontend/
├── next.config.mjs          # Proxy /backend/* -> backend Spring Boot
├── app/
│   ├── layout.js            # Fuentes y estilos globales
│   ├── globals.css          # Tailwind + tokens de diseño + componentes
│   ├── page.js              # Inicio y consulta pública de seguimiento
│   ├── login/page.js        # Acceso técnico
│   └── panel/page.js        # Panel con ABMC de clientes, técnicos y órdenes
├── components/
│   ├── Lightbox.js          # Modal reutilizable (confirmar baja / detalle)
│   └── CopiarCodigo.js      # Botón para copiar el código de seguimiento
├── lib/
│   ├── api.js               # Cliente HTTP: fetch, CSRF, login y logout
│   └── estados.js           # Catálogo de estados y helpers de formato
└── public/logo.png          # Logo servido por Next.js
```

### 1. Proxy same-origin con `rewrites`

El backend protege `/api/**` con sesión y CSRF, por lo que el navegador debe hablar con el mismo origen para enviar y recibir la cookie `JSESSIONID` sin problemas de CORS.

`frontend/next.config.mjs` define una reescritura:

```js
{ source: '/backend/:path*', destination: `${BACKEND_URL}/:path*` }
```

Así, cuando el navegador pide `http://localhost:3000/backend/api/clientes`, Next.js reenvía la petición a `http://localhost:8080/api/clientes` y devuelve la respuesta al navegador. El frontend nunca llama directamente a `localhost:8080`; siempre usa el prefijo `/backend`.

### 2. Cliente HTTP centralizado (`lib/api.js`)

Todas las pantallas usan las funciones de `lib/api.js`:

- **`api(ruta, { method, body })`**: hace `fetch('/backend' + ruta)`. Si el método no es `GET`:
  1. Pide el token CSRF a `GET /backend/api/pruebas/auth/csrf`.
  2. Envía el token en el header indicado por Spring (`X-CSRF-TOKEN`).
  3. Envía el cuerpo como JSON.
  Si la respuesta es `204` devuelve `null`; si trae error (`400`, `404`, `409`), lee `{ "error": "..." }` y lanza un `Error` con ese mensaje. Si detecta una redirección (sesión expirada), manda al usuario a `/login`.
- **`iniciarSesion(username, password)`**: obtiene el token CSRF y hace `POST /backend/login` con formato `application/x-www-form-urlencoded` (`username`, `password`, `_csrf`). Spring Security valida las credenciales y responde con `302` y la cookie `JSESSIONID`; luego se confirma el estado con `getSesion()`.
- **`cerrarSesion()`**: hace `POST /backend/logout` con el token CSRF.
- **`getSesion()`**: consulta `GET /backend/api/pruebas/auth/estado` y devuelve `{ autenticado, usuario }`. El panel la usa al montar para decidir si muestra el contenido o redirige a `/login`.

### 3. Correspondencia entre pantallas y controllers

| Acción en la interfaz | Función / archivo | Petición del navegador (proxy Next) | Destino en Spring Boot |
| --- | --- | --- | --- |
| Consultar seguimiento público | `app/page.js` | `GET /backend/api/pruebas/ordenes/seguimiento/{codigo}` | `ApiPruebasController.buscarPorCodigo` (público) |
| Iniciar sesión | `app/login/page.js` → `iniciarSesion` | `POST /backend/login` | Spring Security (`formLogin`) |
| Verificar sesión | `getSesion` | `GET /backend/api/pruebas/auth/estado` | `ApiPruebasController.estadoAuth` |
| Obtener token CSRF | `obtenerCsrf` | `GET /backend/api/pruebas/auth/csrf` | `ApiPruebasController.csrf` |
| Cerrar sesión | `app/panel/page.js` → `cerrarSesion` | `POST /backend/logout` | Spring Security (`logout`) |
| Listar / crear / editar / eliminar clientes | `app/panel/page.js` | `GET/POST/PUT/DELETE /backend/api/clientes[/{id}]` | `AuxiliaresController` |
| Listar / crear / editar / eliminar técnicos | `app/panel/page.js` | `GET/POST/PUT/DELETE /backend/api/tecnicos[/{id}]` | `AuxiliaresController` |
| Listar / crear / eliminar órdenes | `app/panel/page.js` | `GET/POST/DELETE /backend/api/ordenes[/{id}]` | `OrdenTrabajoController` |
| Cambiar estado / agregar observación de una orden | `FilaOrden` en `app/panel/page.js` | `PUT /backend/api/ordenes/{id}` | `OrdenTrabajoController.actualizar` |
| Editar datos de una orden (dispositivo, problema, técnico) | `app/panel/page.js` → `guardarForm` | `PUT /backend/api/ordenes/{id}` | `OrdenTrabajoController.actualizar` |

### 4. Baja mediante lightbox

Ninguna baja usa `confirm()` del navegador. En `app/panel/page.js`, el botón **Eliminar** de clientes, técnicos y órdenes abre el componente `components/Lightbox.js` con el mensaje de confirmación y dos botones: **Cancelar** y **Eliminar**. Solo al confirmar se ejecuta `DELETE /backend/api/.../{id}`. El mismo componente se reutiliza para mostrar el detalle de una orden y su historial de estados.

### 5. Estilos con Tailwind CSS

`app/globals.css` importa Tailwind (`@import "tailwindcss"`) y define en `@theme` los colores y fuentes originales (`paper`, `card`, `ink`, `soft`, `accent`, `line`, `field`; `Archivo Black`, `Inter`, `JetBrains Mono`). Las piezas repetidas (`.panel`, `.panel-tape`, `.btn`, `.field`, `.data-table`, `.order-status`, `.stat-card`, `.progress-step`) se declaran una vez en `@layer components`; el resto del layout y la responsividad se resuelve con utilidades de Tailwind en los componentes. El fondo de grilla y los efectos de cinta adhesiva se conservan igual que en la versión Thymeleaf.

### 6. Cambios de soporte en el backend

Para que el ABMC del frontend sea completo se agregaron:

- `PUT` y `DELETE` (más `GET /{id}`) para `/api/clientes` y `/api/tecnicos` en `AuxiliaresController`.
- `existsByClienteId` y `existsByTecnicoId` en `IOrdenTrabajoRepository` para impedir borrar clientes con órdenes o técnicos asignados (responde `409 Conflict`).
- Un `AuthenticationEntryPoint` en `ConfiguracionSeguridad` que devuelve `401` para `/api/**` sin sesión, en lugar de redirigir a la vista de login.

## Endpoints de pruebas REST (`ApiPruebasController`)

Para facilitar las pruebas exhaustivas en Postman sin necesidad de sesión web ni token CSRF, [`ApiPruebasController`](reparium/src/main/java/sistema/reparium/controller/ApiPruebasController.java) unifica todos los endpoints bajo `/api/pruebas`:

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/pruebas/resumen` | Contadores generales y catálogo de `EstadoOrden` |
| `GET` | `/api/pruebas/clientes` | Lista todos los clientes |
| `GET` | `/api/pruebas/clientes/{id}` | Obtiene un cliente por ID |
| `POST` | `/api/pruebas/clientes` | Crea un nuevo cliente |
| `GET` | `/api/pruebas/tecnicos` | Lista todos los técnicos |
| `GET` | `/api/pruebas/tecnicos/{id}` | Obtiene un técnico por ID |
| `POST` | `/api/pruebas/tecnicos` | Crea un nuevo técnico |
| `GET` | `/api/pruebas/ordenes` | Lista todas las órdenes de trabajo |
| `GET` | `/api/pruebas/ordenes/{id}` | Obtiene una orden por ID |
| `GET` | `/api/pruebas/ordenes/seguimiento/{codigo}` | Busca una orden por código de seguimiento (usado por la consulta pública del frontend) |
| `GET` | `/api/pruebas/ordenes/estado/{estado}` | Filtra órdenes por `EstadoOrden` |
| `POST` | `/api/pruebas/ordenes` | Crea una orden de trabajo |
| `PUT` | `/api/pruebas/ordenes/{id}` | Actualiza estado, observaciones o datos de una orden |
| `DELETE` | `/api/pruebas/ordenes/{id}` | Elimina una orden (bloqueado si está `ENTREGADO`) |

## Diagrama Entidad-Relación

- Versión Mermaid y diccionario de datos: [docs/diagrama-er.md](docs/diagrama-er.md)
- Versión vectorial (SVG): [docs/diagrama-er.svg](docs/diagrama-er.svg)

## Pruebas con Postman

La colección exhaustiva se encuentra en [docs/Reparium.postman_collection.json](docs/Reparium.postman_collection.json) e incluye scripts automáticos (`Tests`) para todos los endpoints de `/api/pruebas/**`, variables encadenadas y validaciones de casos exitosos y de error (`400`, `404`, `409`).

### Cómo ejecutarla en Postman
1. Levantar la aplicación en `http://localhost:8080`.
2. En Postman, ir a **Import** y seleccionar `docs/Reparium.postman_collection.json`.
3. Abrir **Run collection** sobre `Reparium - API REST Pruebas Postman` y ejecutar todas las carpetas en orden (`01` a `05`).
