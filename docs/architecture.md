# GeoReporte: arquitectura

Define cómo se organizan el código, los datos y la sincronización. Las reglas vienen de `domain.md` y las tecnologías de `stack.md`.

## Vista general

```mermaid
flowchart TD
    UI["Pantallas y componentes<br/>src/app, src/components"] --> H["Hooks y contextos<br/>src/hooks, src/context"]
    H --> D["Dominio: reglas puras<br/>src/domain"]
    H --> R["Repositorio de reportes<br/>src/data"]
    R --> DB[("SQLite<br/>caché y cola")]
    H --> S["Motor de sincronización<br/>src/sync"]
    S --> D
    S --> R
    S --> API["Servicios web<br/>src/services"]
    H --> P["Periféricos<br/>src/device"]
    API --> SB["Supabase"]
    API --> N["Nominatim"]
    API --> O["Open-Meteo"]
    P --> SO["Cámara, GPS, red y vibración"]
```

Reglas entre capas:

1. Las pantallas nunca llaman directamente a Supabase, SQLite ni a los módulos de Expo.
2. `src/domain` no importa nada de React, Expo ni Supabase.
3. Los reportes que se muestran salen siempre de SQLite. La red solo actualiza SQLite.
4. Los servicios externos y periféricos se reciben como parámetros en el motor de sincronización, para poder simularlos en las pruebas.

## Carpetas

```
src/
├── app/             # Solo rutas (ver stack.md)
├── components/      # HazardTape, Button, Field, ReportCard, StatusBadge...
├── context/         # Sesión, red, sincronización y avisos breves
├── hooks/           # useReports, useReport, useReportForm, useSummary
├── domain/          # Tipos, transiciones, permisos y validaciones
├── data/            # Base SQLite, migraciones y repositorio
├── sync/            # Motor, cola, reintentos y conflictos
├── services/        # http, supabase, reportApi, photoApi, geocoding, weather
├── device/          # camera, location, network, haptics
├── theme/           # Colores, espacios y tipografía de design.md
└── __tests__/
supabase/
└── migrations/      # SQL de tablas, permisos y funciones
```

## Patrones de diseño

Son la base de la Parte A.2 del informe.

| Patrón | Dónde | Beneficio |
|---|---|---|
| Componentes | `src/components` | Interfaz reutilizable y consistente |
| MVVM | Pantalla, hook y dominio | Separa lo que se ve de cómo funciona |
| Repositorio | `src/data` | Oculta SQLite al resto de la app |
| Adapter | `src/device` y `src/services` | Permite cambiar un módulo o API sin tocar las pantallas |
| Observer | Contextos y avisos del repositorio | La pantalla se actualiza cuando cambian los datos |
| Inyección de dependencias | `src/sync` | Permite probar sin red ni celular |

## Modelo de datos en Supabase

Los valores se guardan en inglés y se traducen al mostrarlos.

| Concepto | Valores |
|---|---|
| Estado | `pending`, `in_review`, `in_progress`, `resolved`, `rejected` |
| Prioridad | `low`, `medium`, `high` |
| Categoría | `pothole`, `streetlight`, `dump`, `signage`, `water_leak` |
| Rol | `resident`, `inspector` |

### `profiles`

| Columna | Detalle |
|---|---|
| `id` | Clave primaria; es el usuario de Supabase Auth |
| `display_name` | Nombre visible |
| `role` | `resident` por defecto |

Un trigger crea el perfil al registrarse e ignora cualquier rol enviado por la app.

### `reports`

| Columna | Detalle |
|---|---|
| `id` | UUID generado en el celular; clave primaria |
| `author_id` | Lo asigna el servidor según la sesión |
| `title`, `description` | Texto obligatorio: hasta 80 y 500 caracteres |
| `category`, `priority`, `status` | Solo los valores de la tabla anterior |
| `latitude`, `longitude` | Obligatorias y dentro de rango |
| `accuracy_m` | Precisión; vacía si la ubicación viene de una dirección escrita |
| `address` | Opcional |
| `temperature_c`, `weather_code` | Opcionales |
| `photo_path` | Opcional |
| `rejection_reason` | Obligatorio solo si el estado es `rejected` |
| `created_at` | Momento del registro en el celular; el servidor corrige las fechas futuras |
| `updated_at` | Lo asigna el servidor |

### `app_config`

Clave y valor. Contiene la URL de Nominatim y la de Open-Meteo. Los usuarios con sesión solo pueden leerla.

## Seguridad

RLS está activo en todas las tablas. Sin sesión no se accede a ningún dato.

| Operación | Cómo se hace | Quién puede |
|---|---|---|
| Ver reportes | Vista `reports_view` | Cualquier usuario con sesión |
| Crear | `POST` en `reports` | El autor, siempre en `pending` |
| Editar | `PATCH` en `reports` | El autor, solo en `pending` |
| Eliminar | `DELETE` en `reports` | El autor, solo en `pending` |
| Cambiar estado | Función `change_report_status` | Inspector |
| Corregir prioridad | Función `change_report_priority` | Inspector |
| Ver conteos | Función `get_report_summary` | Cualquier usuario con sesión |
| Leer un perfil | `profiles` | Solo el propio usuario |

- **Autor oculto:** `reports_view` muestra `is_mine` en lugar de `author_id`. La tabla `reports` solo permite leer las filas propias.
- **La vista omite RLS a propósito:** es el comportamiento normal de las vistas en Postgres y aquí permite mostrar los reportes ajenos sin su autor. Solo se da acceso a usuarios con sesión. Supabase puede advertirlo en su panel.
- **Columnas protegidas:** el autor solo tiene permiso de edición sobre el contenido, no sobre `status`, `author_id` ni `rejection_reason`. Al crear tampoco puede enviarlas.
- **Funciones de inspector:** comprueban el rol en el servidor. La de estado recibe también el estado que el inspector veía; si ya cambió, falla y la app recarga el reporte.
- **Cuentas de inspector:** el equipo cambia el rol desde el panel de Supabase.

### Fotos

- El bucket `report-photos` es privado. La app pide enlaces temporales para cada página de la lista.
- La ruta es `{reportId}/{photoId}.jpg`. No incluye al usuario, para no revelar al autor.
- La copia en caché se identifica por la ruta y no por el enlace, que cambia.
- Cada foto nueva tiene un nombre nuevo; nunca se sobrescribe.
- Solo su dueño puede borrarla, y no si la usa un reporte que ya salió de Pendiente.

## Datos en el celular

| Tabla | Contenido |
|---|---|
| `reports` | Copia de los reportes, más `sync_status`, `local_version`, `typed_address` y `local_photo_uri` |
| `outbox` | Cambios sin enviar: operación, campos modificados, intentos, próximo intento y último error |
| `meta` | Usuario dueño de los datos y fecha de la última actualización |

- La estructura se actualiza con migraciones numeradas mediante `PRAGMA user_version`.
- Las escrituras pasan de a una por el repositorio. Las que tocan `reports` y `outbox` usan `withExclusiveTransactionAsync`.
- Hay como máximo una operación pendiente por reporte. Editar un reporte aún no enviado modifica esa misma operación.

**Cerrar sesión** borra los datos y fotos locales. Si hay cambios sin enviar, la app lo advierte y ofrece sincronizar antes. Si entra otro usuario, nunca ve ni envía los datos del anterior.

## Crear un reporte

```mermaid
sequenceDiagram
    actor U as Autor
    participant F as Formulario
    participant L as SQLite
    participant S as Sincronización
    participant W as Servicios web
    U->>F: Guardar reporte
    F->>F: Validar
    F->>L: Guardar reporte y operación
    F-->>U: Confirmación y vibración
    S->>L: Leer operación
    opt Solo hay dirección escrita
        S->>W: Buscar coordenadas
    end
    S->>W: Pedir dirección y clima que falten
    S->>W: Subir foto
    S->>W: Enviar reporte
    W-->>S: Confirmado
    S->>L: Marcar como sincronizado
```

La dirección y el clima no bloquean el envío: si fallan, el reporte se envía sin ellos y queda una operación para completarlos. Si el reporte deja de estar Pendiente antes, ese intento se descarta.

## Sincronización

Se activa al recuperar la conexión, al abrir la app, después de guardar y desde el menú. Solo corre una a la vez: primero envía y luego descarga.

### Envío

| Resultado | Qué hace la app |
|---|---|
| 2xx | Marca el reporte como sincronizado |
| Sin red, tiempo agotado, 429 o 5xx | Reintenta tras 2, 4, 8, 16 y 32 s; después espera otra activación |
| 401 | Renueva la sesión una vez; si falla, pide ingresar sin borrar la cola |
| 409 al crear | El reporte ya había llegado: envía los datos actuales como edición |
| Edición sin filas modificadas | Consulta el reporte y resuelve el conflicto |
| Otro 4xx | Muestra "Error al sincronizar" y no insiste |
| Dirección no encontrada o ambigua | Muestra "Dirección por confirmar" y sigue con los demás |

Un reporte solo queda sincronizado si `local_version` no cambió durante el envío. Si el usuario lo editó mientras tanto, se vuelve a enviar.

### Descarga

- Los reportes se piden de a 20, ordenados por `created_at` e `id`, y se guardan en SQLite.
- Nunca se sobrescribe un reporte con cambios locales sin enviar.
- Si un reporte local debería aparecer en la página recibida y no está, se consulta por su `id`: se actualiza o, si ya no existe, se borra.
- Con conexión, la búsqueda y los filtros consultan al servidor. Sin conexión, buscan en SQLite y la app avisa que muestra solo los reportes guardados.
- El Resumen usa los conteos del servidor. Sin conexión cuenta los guardados y también lo avisa.

### Conflictos

| Situación | Resultado |
|---|---|
| El autor editó y el estado ya cambió | Gana el servidor y se avisa al autor |
| El autor editó y el inspector corrigió la prioridad | Se envían solo los campos modificados, así que se conservan ambos cambios |
| Ambos cambiaron la prioridad y sigue Pendiente | Gana el último envío |
| El autor editó un reporte que eliminó en otro celular | Se borra la copia local y se avisa |

## Cliente HTTP

Todas las solicitudes pasan por `src/services/http.ts`, incluidas las de Supabase. Agrega el tiempo máximo, permite cancelar, mide la duración y convierte los fallos en un tipo común: `network`, `timeout`, `auth`, `validation`, `conflict`, `server`.

Los reintentos viven solo en el motor de sincronización y en las lecturas. Así no se multiplican entre capas.

Cada API tiene sus propios DTO, que se convierten a tipos del dominio dentro de `src/services`. Los registros no incluyen claves, sesiones ni datos personales.

## Pruebas

| Qué | Cómo |
|---|---|
| Transiciones, permisos y validaciones | Jest, primero la prueba |
| Cola, reintentos y conflictos | Jest con servicios simulados |
| Conversión de DTO | Jest con respuestas de ejemplo |
| Componentes principales | React Native Testing Library |
| Permisos de Supabase | Lista de casos con una cuenta de cada rol |
| SQLite, cámara, GPS y modo avión | A mano en el celular |

## Por comprobar al construir

- Que Open-Meteo entregue el clima de una hora pasada con el mismo servicio.
- Que los filtros y permisos por columna de `reports` funcionen desde el cliente de Supabase.
- Que las fotos en caché se vean sin conexión en Expo Go.
