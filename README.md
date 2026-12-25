<p align="center">
  <img src="assets/Logo_IPSS.png" alt="Logo Instituto Profesional San Sebastián" width="220">
</p>

# GeoReporte

Informe técnico del proyecto final de la asignatura Desarrollo de Aplicaciones Móviles.

| | |
|---|---|
| **Institución** | Instituto Profesional San Sebastián |
| **Asignatura** | Desarrollo de Aplicaciones Móviles (IF206IINF) |
| **Docente** | Boris Belmar Muñoz |
| **Integrantes** | Andrés Antonio Orellana Narváez (sección 51), Claudio Ramírez López (sección 50|
| **Enlace al vídeo** | [ENLACE AL VÍDEO] |

---

## Índice

1. [Introducción](#1-introducción)
2. [Parte A: Fundamentos de Expo y React Native](#2-parte-a-fundamentos-de-expo-y-react-native)
3. [Parte B: Diseño de interfaz y experiencia de usuario](#3-parte-b-diseño-de-interfaz-y-experiencia-de-usuario)
4. [Parte C: Periféricos del dispositivo](#4-parte-c-periféricos-del-dispositivo)
5. [Parte D: Servicios web, APIs y optimización](#5-parte-d-servicios-web-apis-y-optimización)
6. [Parte E: Ejecución en Expo Go y vídeo](#6-parte-e-ejecución-en-expo-go-y-vídeo)
7. [Base de datos](#7-base-de-datos)
8. [Seguridad](#8-seguridad)
9. [Instalación y ejecución](#9-instalación-y-ejecución)
10. [Depuración](#10-depuración)

---

## 1. Introducción

GeoReporte es una aplicación móvil para registrar, consultar, filtrar y gestionar incidencias urbanas: baches en calzada, luminarias apagadas, microbasurales, señalética dañada y fugas de agua. Está pensada para usarse en la vía pública, muchas veces con una sola mano y con conexión intermitente.

Tiene dos roles:

| Rol | Capacidades |
|---|---|
| **Vecino** | Crear, editar y eliminar sus reportes mientras estén pendientes. Consultar todos los reportes sin conocer la identidad de sus autores. |
| **Inspector** | Cambiar el estado de cualquier reporte, rechazarlo con un motivo y corregir su prioridad. |

**Objetivo.** Permitir que un vecino registre una incidencia en pocos pasos, con foto y ubicación, aunque no tenga señal, y que la entidad responsable pueda encontrarla, filtrarla y darle seguimiento.

**Tecnología.** La aplicación está construida con **Expo SDK 57** y **React Native**, y se ejecuta en un celular Android con **Expo Go**. Expo Go permite probar cada cambio en el dispositivo sin compilar una aplicación propia. 

---

## 2. Parte A: Fundamentos de Expo y React Native

### 2.1 Arquitectura

La aplicación de GeoReporte tiene cuatro capas:

| Capa | Dónde corre | Responsabilidad |
|---|---|---|
| **Código de la aplicación** | Motor JavaScript Hermes, en el celular | Pantallas, reglas, estado y lógica de sincronización, escritos en TypeScript. |
| **Componentes de React Native** | Celular | Cada componente (`View`, `Text`, `FlatList`, `TextInput`) se dibuja con el componente nativo del sistema operativo. No hay WebView. |
| **Módulos nativos de Expo** | Celular | Acceso a la cámara, al GPS, a la red, a la vibración y a SQLite (`expo-image-picker`, `expo-location`, `expo-network`, `expo-haptics`, `expo-sqlite`). |
| **Metro y Expo Go** | Computador y celular | Metro empaqueta el código y lo sirve por la red local. Expo Go, instalado en el celular, lo descarga y lo ejecuta. |

```mermaid
flowchart TB
    subgraph PC["Computador"]
        M["Metro: empaqueta src/ y sirve el código"]
    end
    subgraph Cel["Celular Android"]
        EG["Expo Go"]
        subgraph JS["Motor JavaScript (Hermes)"]
            R["Rutas: src/app/"]
            H["Hooks y contexto: src/hooks/, src/context/"]
            D["Reglas: src/domain/"]
            Y["Datos y sincronización: src/data/, src/sync/"]
        end
        UI["Componentes nativos de React Native"]
        MOD["Módulos de Expo: cámara, GPS, red, SQLite"]
    end
    subgraph Nube["Servicios"]
        SB[("Supabase")]
        EX["Nominatim y Open-Meteo"]
    end
    M -- "código por Wi-Fi (código QR)" --> EG
    EG --> JS
    R --> UI
    H --> UI
    Y --> MOD
    Y --> SB
    Y --> EX
```

Para el usuario, la aplicación se comporta como una aplicación nativa: los componentes se dibujan con el sistema, y los periféricos responden al mismo nivel que en cualquier otra aplicación.

### 2.2 Componentes clave

| Componente | Función en GeoReporte |
|---|---|
| **Expo CLI** (`npx expo`) | Inicia el servidor de desarrollo, instala paquetes compatibles con el SDK y revisa la configuración. |
| **Expo SDK 57** | Conjunto de módulos nativos y su versión. Cada paquete `expo-*` se instala con `npx expo install`. |
| **Expo Go** | Aplicación del celular que ejecuta el código sin compilación. Solo incluye los módulos del SDK. |
| **Metro** | Empaquetador de JavaScript. Recompila los cambios al guardar. |
| **Expo Router** | Navegación basada en archivos: cada archivo de `src/app/` es una ruta. Incluye pestañas y un menú lateral (`Drawer`). |
| **Componentes de React Native** | `View`, `Text`, `FlatList`, `TextInput`, `Pressable`, `Modal`, `RefreshControl`, `ActivityIndicator`. |
| **TypeScript** | Tipos para las reglas, las respuestas de la API y los componentes. |

### 2.3 Terminología

| Término | Definición | Ejemplo en el proyecto |
|---|---|---|
| **Aplicación multiplataforma** | Un mismo código que genera interfaces nativas en Android e iOS. | GeoReporte se escribe una vez en TypeScript. |
| **Aplicación híbrida** | Interfaz web dentro de un contenedor nativo (WebView). React Native no usa WebView. | No aplica a GeoReporte. |
| **Expo Go** | Aplicación de Expo que ejecuta proyectos sin compilarlos. | Se abre el código QR de `npx expo start`. |
| **Bundle JavaScript** | Archivo con todo el código, generado por Metro. | Se descarga al abrir la aplicación en Expo Go. |
| **Componente** | Función que describe una parte de la interfaz. | `ReportCard` en `src/components/ReportCard.tsx`. |
| **Hook** | Función de React que comparte estado o efectos. | `useReports` en `src/hooks/useReports.ts`. |
| **Ciclo de vida de una pantalla** | Momentos en que una pantalla se muestra u oculta. | `useFocusEffect` recarga la lista al volver a ella (`src/hooks/useReports.ts`). |
| **Enrutamiento basado en archivos** | Cada archivo de `src/app/` es una ruta. | `src/app/reporte/[id].tsx` muestra el detalle de un reporte. |
| **Permiso en tiempo de ejecución** | Permiso que el usuario concede cuando usa la función. | `requestCameraPermissionsAsync` en `src/device/camera.ts`. |
| **Módulo nativo** | Código del sistema al que la aplicación llama por medio de React Native. | `expo-location`, en `src/device/`. |
| **Virtualización de listas** | Solo se dibujan las filas visibles. | `FlatList` en `src/app/(app)/(tabs)/index.tsx`. |
| **Instalación de paquetes compatibles** | Elige la versión que corresponde al SDK. | `npx expo install expo-network`. |

### 2.4 Patrones de diseño

**Patrón 1: componentes reutilizables.** Cada pantalla se compone de piezas que se usan en varias vistas. `ReportCard` se muestra en la lista, y `ReportFilters` agrupa la búsqueda y los filtros.
Archivos: `src/components/ReportCard.tsx`, `src/components/ReportFilters.tsx`.
Beneficio: una sola implementación para cada elemento visual.

**Patrón 2: repositorio.** El acceso a SQLite se concentra en un módulo. Las pantallas no escriben SQL.
Archivo: `src/data/reportStore.ts`, funciones `listLocalReports`, `writeLocalReport` y `getLocalReport`.
```ts
export async function listLocalReports(db, offset, limit, filter = EMPTY_FILTER) {
  const { where, params } = buildFilterSql(filter);
  const rows = await db.getAllAsync<ReportRow>(
    `SELECT * FROM reports ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    ...params, limit, offset,
  );
  return rows.map(fromRow);
}
```
Beneficio: si cambia el motor de base de datos, solo cambia este archivo.

**Patrón 3: inyección de dependencias.** El motor de envío recibe por parámetro el almacenamiento, el remoto y los hooks. No importa Supabase ni SQLite.
Archivo: `src/sync/engine.ts`, función `runOutbox({ store, remote, hooks, force })`.
Beneficio: se prueba con simulados (`src/__tests__/syncEngine.test.ts`), sin red ni base de datos.

**Patrón 4: adaptador.** Traduce los errores de Supabase y de la red a un tipo que entiende el motor.
Archivo: `src/sync/remoteAdapter.ts`, función `failureFromError`. Devuelve `network`, `timeout`, `server`, `rate_limited`, `auth`, `conflict` o `rejected`.
Beneficio: el motor decide cuándo reintentar sin conocer los códigos de Supabase.

**Patrón 5: observador.** Al terminar un ciclo de sincronización, el proveedor avisa a las pantallas suscritas para que relean sus datos.
Archivo: `src/context/sync.tsx`, función `subscribeToSync`, usada en `src/hooks/useReports.ts` y `src/hooks/useReport.ts`.
Beneficio: las listas se actualizan sin consultar el estado en cada pantalla.

**Patrón 6: máquina de estados.** Las transiciones permitidas de un reporte están en una tabla. Cualquier otro cambio se rechaza.
Archivo: `src/domain/statusRules.ts`, constante `STATUS_TRANSITIONS`.
```ts
pending: ['in_review', 'rejected'],
in_review: ['in_progress', 'rejected'],
in_progress: ['resolved'],
```
Beneficio: la misma regla se aplica en la aplicación y en el servidor (`change_report_status`).

**Patrón 7: cola de operaciones (outbox).** Cada cambio sin enviar se guarda como una operación. Cada reporte tiene como máximo una operación pendiente.
Archivo: `src/sync/syncRules.ts`, función `queueChange`.
Beneficio: no se pierden cambios ni se envían duplicados.

**Patrón 8: instancia única.** Existe un solo cliente de Supabase en toda la aplicación.
Archivo: `src/services/supabase.ts`.
Beneficio: la sesión y la configuración se comparten sin crear clientes nuevos.

### 2.5 Comparativa de frameworks

La rúbrica pide comparar React Native con Flutter y con Ionic. La tabla se limita a criterios verificables.

| Criterio | React Native (Expo) | Flutter | Ionic + Capacitor |
|---|---|---|---|
| **Lenguaje** | TypeScript y JSX | Dart | TypeScript, HTML y CSS |
| **Renderizado** | Componentes nativos del sistema, mediante la capa de React Native | Motor propio (Impeller o Skia), sin componentes nativos | WebView con componentes web |
| **Rendimiento gráfico** | Bueno para interfaces de formularios y listas | Muy bueno; control total del píxel | Depende del navegador de la WebView |
| **Acceso a periféricos** | Módulos `expo-*` y módulos de React Native | Plugins de pub.dev | Plugins de Capacitor |
| **Pruebas sin compilar** | Sí, con Expo Go | Sí, con su herramienta de ejecución | Sí, con el servidor de desarrollo |
| **Curva de aprendizaje** | Media: requiere React | Media: requiere Dart | Baja para quien conoce la web |
| **Comunidad** | Muy amplia | Amplia | Amplia en la web |
| **Plataformas** | Android, iOS y web | Android, iOS, web y escritorio | Android, iOS y web |
| **Fortalezas** | Ecosistema grande; Expo Go; TypeScript compartido con la web | Interfaz uniforme; buen rendimiento gráfico | Reutiliza código web; componentes con el aspecto de cada plataforma |
| **Debilidades** | Algunos módulos dependen de terceros; las actualizaciones de versión requieren atención | Ecosistema más chico; un lenguaje nuevo para el equipo | Rendimiento limitado en listas muy largas; depende de la WebView |

**Justificación.** Expo Go permite probar cada cambio en el celular sin compilar. Los periféricos que necesita GeoReporte (cámara, GPS, red, vibración y SQLite) tienen módulos oficiales de Expo, y la lógica de negocio se escribe en TypeScript, que se puede probar sin dispositivo. Ionic sería más adecuado para una aplicación que fuera sobre todo una interfaz web. Flutter sería una opción válida, con un lenguaje distinto del que usa el resto del stack.

---

## 3. Parte B: Diseño de interfaz y experiencia de usuario

### 3.1 Principios de diseño

| Principio | Aplicación en GeoReporte |
|---|---|
| **Jerarquía visual** | El título del reporte es el texto más destacado de la tarjeta. Debajo van categoría y prioridad, con texto secundario. El estado aparece como una etiqueta de color. |
| **Balance** | La lista muestra una tarjeta por fila, con miniatura a la izquierda y texto a la derecha. Los filtros se ubican sobre la lista en una sola franja. |
| **Contraste** | Texto oscuro sobre fondo claro. Cada estado tiene color de fondo y de texto propios (`statusPalette` en `src/theme/`). |
| **Ritmo** | Espacios, radios y tipografía salen de `src/theme/`: espacios de 4 a 32 px, radios de 8 y 12 px. |
| **Proporción** | Las miniaturas miden 72 × 72 px. Los botones y los campos tienen una altura mínima de 48 px. |

Las capturas anotadas de cada principio acompañan a esta sección.

### 3.2 Componentes de interfaz

| Componente | Dónde se usa | Implementación |
|---|---|---|
| **Pestañas** | Reportes, Nuevo y Resumen | `Tabs` de Expo Router, en `src/app/(app)/(tabs)/_layout.tsx` |
| **Menú lateral** | Correo, rol, estado de conexión, sincronización y cierre de sesión | `Drawer` de Expo Router, con `src/components/AccountDrawer.tsx` |
| **Lista** | Pantalla de reportes | `FlatList` en `src/app/(app)/(tabs)/index.tsx` |
| **Buscador y filtros** | Búsqueda por título y filtros por vista, estado y categoría | `src/components/ReportFilters.tsx`, con hoja `Modal` |
| **Formulario** | Crear y editar reportes, con foto, ubicación, categoría y prioridad | `src/components/ReportForm.tsx` |
| **Detalle** | Ver un reporte y, si corresponde, el panel del inspector | `src/app/reporte/[id].tsx` |
| **Botón flotante** | Acceso rápido a un nuevo reporte | `src/components/FloatingAddButton.tsx` |
| **Botones** | Acciones primarias, secundarias y destructivas | `src/components/Button.tsx`, con `Pressable` |
| **Confirmación** | Eliminar un reporte y cerrar sesión | `Alert.alert` |
| **Aviso de conexión** | Banner cuando no hay conexión | `src/components/OfflineBanner.tsx` |

### 3.3 Experiencia de usuario

- **Retroalimentación al guardar.** El teléfono vibra al guardar un reporte (`src/device/haptics.ts`). La lista muestra el reporte con la etiqueta "Sin sincronizar" hasta que se envía.
- **Confirmación de acciones destructivas.** Eliminar un reporte y cerrar sesión piden confirmación. Si al cerrar sesión quedan cambios sin enviar, se indica cuántos son y que se borrarán.
- **Actualización manual.** La lista se actualiza al deslizar hacia abajo (`RefreshControl`).
- **Estados vacíos con acción.** "Aún no hay reportes" ofrece "Crear primer reporte". Una búsqueda sin resultados ofrece "Limpiar filtros". Un error de carga ofrece "Reintentar".
- **Prevención de duplicados.** El botón de guardar queda deshabilitado mientras se procesa el envío, y su texto cambia a "Guardando…".
- **Búsqueda controlada.** El texto del buscador se aplica 400 ms después de la última tecla, para no consultar la base en cada letra.

---

## 4. Parte C: Periféricos del dispositivo

Los periféricos se usan desde `src/device/`. Las pantallas no los llaman directamente.

| Periférico | Módulo de Expo | Implementación |
|---|---|---|
| **Cámara y galería** | `expo-image-picker` | `pickPhoto(source)` en `src/device/camera.ts`. Pide el permiso antes de abrir la cámara. |
| **Reducción y compresión** | `expo-image-manipulator` | Reduce la foto a 1280 px por lado y la comprime con calidad decreciente hasta quedar bajo 500 KB (`src/domain/photoRules.ts`). |
| **Metadatos** | Código propio | `stripJpegMetadata` quita los segmentos EXIF, XMP, IPTC y de comentario antes de subir la foto (`src/domain/jpegMetadata.ts`). |
| **GPS** | `expo-location` | Obtiene latitud, longitud y precisión. Si no hay posición, el usuario escribe la dirección. La aplicación no pide coordenadas. |
| **Red** | `expo-network` | `isOnline()` y `onOnlineChange()` en `src/device/network.ts`. Disparan la sincronización al recuperar la conexión. |
| **Vibración** | `expo-haptics` | `vibrateSuccess()` en `src/device/haptics.ts`, con respaldo de `Vibration` de React Native. |
| **Archivos** | `expo-file-system` | Copia la foto a la carpeta de documentos de la aplicación (`src/device/files.ts`), porque la caché puede borrarse. |

### 4.1 Permisos

El flujo es consultar, solicitar y usar. Si el usuario niega un permiso, la aplicación explica qué función no está disponible y permite seguir sin ella: un reporte se puede crear sin foto, y la ubicación se puede escribir a mano.

Los permisos de cámara y galería se declaran en `app.json`, en la configuración de los plugins de Expo. El permiso de micrófono se desactiva, porque el plugin de imágenes lo agrega por defecto.

En Expo Go, los permisos se conceden a la aplicación Expo Go, no a GeoReporte. Los permisos declarados en `app.json` se aplican solo cuando se compila una aplicación propia.

---

## 5. Parte D: Servicios web, APIs y optimización

### 5.1 Integración con servicios externos

#### Supabase (CRUD de reportes)

Supabase expone una API REST sobre Postgres. Los reportes se consultan, crean, editan y eliminan mediante `src/services/reportApi.ts`, que usa `@supabase/supabase-js`.

| Operación | Llamada | Ejemplo de solicitud | Ejemplo de respuesta |
|---|---|---|---|
| Listar | `GET /rest/v1/reports_view?order=created_at.desc&limit=20&offset=0` | Sin cuerpo | Arreglo de reportes sin autor |
| Crear | `POST /rest/v1/reports` | `{"id": "3f2a…", "title": "Bache en Av. Marina", "category": "pothole", "priority": "high", "latitude": -33.0242, "longitude": -71.5518}` | `201 Created` |
| Editar | `PATCH /rest/v1/reports?id=eq.3f2a…` | `{"title": "Bache grande en Av. Marina"}` | `200 OK` con la fila modificada. Si no hay filas, se trata como conflicto. |
| Eliminar | `DELETE /rest/v1/reports?id=eq.3f2a…` | Sin cuerpo | `200 OK` con la fila eliminada |
| Cambiar estado | `POST /rest/v1/rpc/change_report_status` | `{"p_report_id": "3f2a…", "p_expected_status": "pending", "p_new_status": "in_review", "p_reason": null}` | `200 OK`, o error con código propio |

#### Nominatim (dirección)

- **Geocodificación inversa:** `GET /reverse?lat=-33.0472&lon=-71.6127&format=jsonv2&addressdetails=1&accept-language=es`. De la respuesta se usan `address.road` y `address.city`.
- **Búsqueda:** `GET /search?q=…&format=jsonv2&limit=5`. Se usa cuando el usuario escribe una dirección.
- Política de uso: máximo una solicitud por segundo, sin autocompletado, y una identificación de la aplicación en el encabezado `User-Agent`.

#### Open-Meteo (clima)

- `GET /v1/forecast?latitude=…&longitude=…&hourly=temperature_2m,weather_code&start_date=AAAA-MM-DD&end_date=AAAA-MM-DD&timezone=UTC`.
- De la respuesta se leen `hourly.time`, `hourly.temperature_2m` y `hourly.weather_code` en el índice de la hora de registro, en UTC.
- Los códigos WMO se traducen a texto en español (`weatherLabel` en `src/domain/enrichmentRules.ts`).

### 5.2 Mapeo de datos y tipos

Cada respuesta de Supabase se convierte a un tipo del dominio en `src/services/reportMapper.ts`. La interfaz trabaja con nombres en `camelCase` y tipos definidos (`Report`, `NewReport`, `ReportEdit`), y no con los nombres de las columnas. Las respuestas de Nominatim y Open-Meteo se revisan antes de usarlas: si falta un campo, el dato queda vacío.

### 5.3 Control de errores

| Situación | Código o causa | Tratamiento |
|---|---|---|
| Sin red o tiempo agotado | Error de red o `AbortError` | Reintento con espera de 2, 4, 8, 16 y 32 s. |
| Sesión vencida | `401` o `PGRST301` | Renovación de sesión una vez. Si falla, se pide ingresar y la cola se conserva. |
| Límite de solicitudes | `429` | Reintento. |
| Error del servidor | `5xx` | Reintento. |
| Conflicto | `409`, `40001`, o el reporte ya no está pendiente | Se descarta la operación, se trae la versión del servidor y se avisa al usuario. |
| Datos rechazados | Otros `4xx`, `22xx` o `23514` | El reporte queda con error y no se reintenta automáticamente. |
| Dirección o clima no disponibles | Fallo de Nominatim u Open-Meteo | El reporte se envía sin ese dato. |

### 5.4 Optimización

| Práctica | Implementación |
|---|---|
| **Caché local y funcionamiento sin conexión** | Los reportes se guardan en SQLite. La lista se muestra de inmediato desde la base local, y la sincronización la actualiza después. |
| **Cola de envío** | Cada cambio sin conexión se guarda en la tabla `outbox` y se envía al recuperar la red, sin duplicar reportes. |
| **Debounce** | El buscador espera 400 ms desde la última tecla (`src/components/ReportFilters.tsx`). |
| **Cancelación** | Las solicitudes a Nominatim y Open-Meteo usan `AbortController`, con tiempo máximo de 15 s. |
| **Reintentos** | Reintentos controlados en el motor de envío, con esperas crecientes. |
| **Limitación de solicitudes** | Nominatim se consulta como máximo una vez por segundo (`waitForNominatimTurn` en `src/services/geocoding.ts`). |
| **Paginación y virtualización** | La lista carga 20 reportes por página. `FlatList` dibuja solo las filas visibles. |
| **Reducción de peso** | Las fotos se reducen a 1280 px y se comprimen a menos de 500 KB. |
| **Caché de enlaces** | Los enlaces temporales de las fotos se guardan en memoria durante una hora (`src/hooks/usePhotoUrls.ts`). |
| **Indicadores de carga** | `ActivityIndicator` durante la carga inicial y al cargar más páginas. |

---

## 6. Parte E: Ejecución en Expo Go y vídeo

**Ejecución.** La aplicación se ejecuta en un celular Android con Expo Go, conectado al servidor de Metro por la red local. Se comprobaron en el dispositivo el acceso con roles, la creación de reportes con foto y ubicación, el cambio de estado por un inspector, el modo sin conexión y la sincronización al recuperar la red. La dirección, el clima, el resumen y los filtros tienen sus casos de prueba en el mismo dispositivo.

**Capturas.** Las capturas de la aplicación en ejecución acompañan cada sección, con las anotaciones de los principios de diseño de la sección 3.1.

**Vídeo.** Demostración de 5 a 8 minutos, con participación de todos los integrantes. Su contenido sigue el orden de la rúbrica: arquitectura, patrones y comparativa; después, la aplicación en funcionamiento: pestañas y menú, lista con búsqueda, creación de reporte con foto y ubicación, dirección y clima, consulta de la base de datos remota, y modo sin conexión con su sincronización.

---

## 7. Base de datos

La aplicación usa dos bases de datos. **Supabase (Postgres)** es la fuente de verdad compartida. **SQLite**, en el celular, conserva una copia local y la cola de envío.

### 7.1 Supabase

#### Tabla `reports`

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `uuid` | Clave primaria. La genera el celular, lo que permite crear reportes sin conexión sin conflicto de identificadores. |
| `author_id` | `uuid` | Usuario autor. Lo asigna el servidor a partir de la sesión. |
| `title` | `text` | Obligatorio, hasta 80 caracteres. |
| `description` | `text` | Obligatoria, hasta 500 caracteres. |
| `category` | `text` | `pothole`, `streetlight`, `dump`, `signage` o `water_leak`. |
| `priority` | `text` | `low`, `medium` o `high`. |
| `status` | `text` | `pending`, `in_review`, `in_progress`, `resolved` o `rejected`. |
| `latitude`, `longitude` | `double precision` | Obligatorias y dentro de rango. |
| `accuracy_m` | `double precision` | Precisión del GPS. Vacía si la ubicación proviene de una dirección escrita. |
| `address` | `text` | Calle y comuna. Opcional. |
| `temperature_c` | `double precision` | Temperatura de la hora de registro. Opcional. |
| `weather_code` | `integer` | Código WMO del clima. Opcional. |
| `photo_path` | `text` | Ruta de la foto en Storage. Opcional. |
| `rejection_reason` | `text` | Obligatorio solo si el estado es `rejected`. |
| `created_at` | `timestamptz` | Momento del registro en el celular. El servidor corrige las fechas futuras. |
| `updated_at` | `timestamptz` | Asignada por el servidor en cada modificación. |

Un disparador (`reports_timestamps`) asigna `created_at` y `updated_at`.

#### Vista `reports_view`

Lista todos los reportes para usuarios con sesión. Tiene las mismas columnas que `reports`, sin `author_id`, y agrega `is_mine`, que indica si el reporte pertenece al usuario que consulta. Se crea sin `security_invoker` para poder leer reportes de otros usuarios, por lo que solo se concede a `authenticated`.

#### Tabla `profiles`

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | `uuid` | Clave primaria. Referencia a `auth.users`. |
| `display_name` | `text` | Nombre visible. Opcional. |
| `role` | `text` | `resident` (por defecto) o `inspector`. |

Un disparador (`on_auth_user_created`, con la función `handle_new_user`) crea el perfil con rol `resident` al registrarse un usuario. El rol que envíe la aplicación se ignora. Cada usuario solo lee su propio perfil.

#### Tabla `app_config`

| Columna | Tipo | Descripción |
|---|---|---|
| `key` | `text` | Clave primaria. |
| `value` | `text` | Valor de la configuración. |

Contiene `nominatim_url` y `open_meteo_url`. Los usuarios con sesión solo pueden leerla.

#### Storage: bucket `report-photos`

- Privado, con un límite de 512 000 bytes por archivo y tipo `image/jpeg`.
- Ruta de cada foto: `{reportId}/{photoId}.jpg`. No incluye datos del autor.
- Lectura para usuarios con sesión, mediante enlaces temporales de una hora.
- Subida solo por el autor del reporte, mientras el reporte esté pendiente.
- Eliminación solo por el dueño, y solo si ningún reporte que ya no está pendiente usa la foto.

#### Funciones SQL

| Función | Parámetros | Quién la ejecuta | Qué hace |
|---|---|---|---|
| `change_report_status` | `p_report_id`, `p_expected_status`, `p_new_status`, `p_reason` | Inspector | Cambia el estado si el reporte aún tiene `p_expected_status` y la transición está permitida. Exige motivo al rechazar. |
| `change_report_priority` | `p_report_id`, `p_priority` | Inspector | Cambia la prioridad. |

Ambas son `SECURITY DEFINER`, con `search_path` vacío. Comprueban el rol del llamador y devuelven códigos de error propios: `forbidden`, `not_found`, `conflict`, `invalid_transition`, `reason_required`, `reason_too_long` e `invalid_priority`.

### 7.2 SQLite en el celular

Archivo `georeporte.db`. La versión del esquema se guarda en `PRAGMA user_version`, y `migrateDatabase` la actualiza al abrir la base. El modo de journal es WAL.

| Tabla | Contenido |
|---|---|
| `reports` | Copia local de los reportes, con las columnas de Supabase más `sync_state` (`synced`, `pending`, `error` o `conflict`), `local_photo_uri` e `is_mine`. |
| `outbox` | Cola de envío. Una fila por reporte, con la operación en JSON, `created_at` y `next_attempt_at`. |
| `meta` | Pares clave-valor: usuario dueño de los datos y fecha de la última sincronización. |

Las escrituras que modifican `reports` y `outbox` se hacen en una misma transacción, para que la copia local y la cola nunca queden desalineadas.

---

## 8. Seguridad

- **Permisos en el servidor.** Cada operación pasa por una política de seguridad por filas, una concesión de columnas o una función que valida el rol. La aplicación no protege datos por sí sola.
- **Concesiones de columnas.** El autor no puede modificar `status`, `author_id` ni `rejection_reason`, y solo puede insertar reportes en estado `pending`.
- **Identidad del autor.** No se muestra quién creó un reporte ajeno, tampoco a los inspectores.
- **Fotos privadas.** El bucket `report-photos` no es público, y los enlaces son temporales.
- **Metadatos.** Antes de subir una foto se eliminan los datos que pueden contener la ubicación del celular. Si el archivo no es un JPEG válido o está incompleto, no se sube.
- **Claves.** La aplicación solo contiene la URL del proyecto y la clave publicable. La clave secreta no forma parte del proyecto, y el archivo `.env` está excluido del repositorio.
- **Cierre de sesión.** Borra la base local y las fotos guardadas en el celular. Si entra otra cuenta, los datos de la anterior se eliminan antes de mostrar nada.

---

## 9. Instalación y ejecución

### 9.1 Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 24.18.0 |
| npm | 11.16.0 |
| Expo SDK | 57 |
| Expo Go (Android) | Última versión disponible en Google Play |

### 9.2 Instalación

```bash
git clone https://github.com/aorvaez/GeoReporte.git
cd GeoReporte
npm install
```

También puede utilizarse el archivo `.zip` de la entrega. La carpeta `node_modules/` no se incluye, y `npm install` la reconstruye a partir de `package.json` y `package-lock.json`.

### 9.3 Configuración de Supabase

1. Crear `.env` a partir de `.env.example`, con la URL y la clave publicable del proyecto:

   ```bash
   cp .env.example .env
   ```

2. Ejecutar en el SQL Editor de Supabase, en este orden:

   | Archivo | Contenido |
   |---|---|
   | `supabase/migrations/0001_reports.sql` | Tabla `reports`, seguridad por filas, concesiones y vista `reports_view` |
   | `supabase/migrations/0002_report_photos.sql` | Bucket `report-photos` y sus políticas |
   | `supabase/migrations/0003_roles_and_status.sql` | Tabla `profiles`, disparador de registro y funciones de estado y prioridad |
   | `supabase/migrations/0004_app_config.sql` | Tabla `app_config` y sus valores iniciales |

3. Asignar el rol de inspector a una cuenta existente:

   ```sql
   update public.profiles
   set "role" = 'inspector'
   where id = (select id from auth.users where email = 'correo@ejemplo.com');
   ```

### 9.4 Ejecución en Expo Go

1. Conectar el celular y el computador a la misma red Wi-Fi.
2. Ejecutar:

   ```bash
   npx expo start
   ```

3. Abrir Expo Go en el celular y escanear el código QR de la terminal.

Para elegir otro puerto, usar `npx expo start --port 8082`. Si los paquetes no coinciden con el SDK, `npx expo install --check` lo informa.

### 9.5 Comandos

| Comando | Función |
|---|---|
| `npx expo start` | Inicia el servidor de desarrollo |
| `npx expo start --clear` | Inicia y limpia la caché de Metro |
| `npx expo start --port <número>` | Inicia en otro puerto |
| `npx expo install <paquete>` | Instala un paquete en la versión compatible con el SDK |
| `npx expo install --check` | Verifica que los paquetes coincidan con Expo SDK 57 |
| `npm run lint` | Revisa el estilo del código |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm test` | Ejecuta las pruebas con Jest |

### 9.6 Pruebas

| Tipo | Alcance | Herramienta |
|---|---|---|
| Unitarias de dominio | Permisos, transiciones, validaciones, filtros, resumen, interpretación de respuestas de Nominatim y Open-Meteo, procesamiento de JPEG | Jest |
| Cola de envío | Reintentos, combinación de operaciones, conflictos, errores y avance por pasos | Jest con servicios simulados |
| Tipos y estilo | Tipos de TypeScript y reglas de ESLint | `typecheck` y `lint` |
| Dispositivo | Cámara, GPS, modo sin conexión, permisos y sincronización real | Prueba manual en el celular con Expo Go |

Jest no reproduce la cámara, el GPS ni el estado de la red. Esas funciones se verifican en el celular.

---

## 10. Depuración

### 10.1 Problemas frecuentes

| Síntoma | Causa probable | Acción |
|---|---|---|
| `Unable to resolve` al iniciar | Caché de Metro desactualizada | Detener el servidor y ejecutar `npx expo start --clear`. |
| El puerto 8081 está ocupado | Otro proceso de Expo o de Node | Usar `--port 8082` o detener el proceso que lo ocupa. |
| Expo Go no conecta | Redes distintas o firewall | Verificar que el celular y el computador estén en la misma red Wi-Fi. |
| Un módulo nativo no aparece | El servidor se inició antes de instalarlo | Reiniciar con `npx expo start --clear`, y en Expo Go cerrar la aplicación y volver a abrirla. |
| No aparece el inicio de sesión | Variables de `.env` ausentes | Verificar `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, y reiniciar con `--clear`. |
| El inicio de sesión pide confirmar el correo | La cuenta se creó antes de desactivar la confirmación | Confirmarla en el panel de Supabase, o con `update auth.users set email_confirmed_at = now() where email = '...';`. |
| Un inspector no puede cambiar estados | El rol sigue como `resident` | Ejecutar la consulta de la sección 9.3 y cerrar y abrir sesión. |
| Las fotos no se ven | Sesión vencida o bucket mal configurado | Verificar la sesión, las políticas de `report-photos` y la migración 0002. |
| La dirección o el clima quedan vacíos | Servicio sin respuesta o `app_config` sin valores | Verificar la tabla `app_config`. El reporte se envió igualmente. |
| Un reporte aparece como "Error al sincronizar" | Error de validación o de permisos | Revisar el reporte y usar "Reintentar". |
| Un reporte aparece como "Conflicto con el servidor" | El reporte cambió en el servidor mientras se editaba sin conexión | La versión del servidor se conserva y la edición local no se aplica. |

### 10.2 Herramientas de diagnóstico

- **Terminal de Metro:** muestra los errores de compilación y las excepciones no controladas de la aplicación.
- **Pantalla de error de Expo Go:** muestra el mensaje y la línea del error. Al recargar la aplicación desde Expo Go, el código se vuelve a descargar.
- **Tablas de Supabase:** en el panel, revisar `reports`, `profiles` y `app_config` para confirmar que los datos llegaron.
- **Storage:** en el panel, revisar el bucket `report-photos` para confirmar que la foto se subió.
- **Base local:** la aplicación no expone una consola para SQLite. Para revisar la cola durante la depuración, se puede agregar temporalmente un registro en `src/sync/engine.ts`.

### 10.3 Restablecer los datos del celular

Cerrar sesión borra la base local y las fotos guardadas. Si el esquema local queda inconsistente, borrar los datos de Expo Go desde los ajustes de Android también elimina la base local. Los reportes del servidor no se afectan.

---

## Anexo: estructura del proyecto

```
GeoReporte/
├── assets/                 # Logo e íconos
├── docs/                   # Brief, dominio, MVP, stack, diseño y arquitectura
├── src/
│   ├── app/                # Rutas de Expo Router
│   ├── components/         # Componentes reutilizables
│   ├── context/            # Sesión y sincronización
│   ├── data/               # Esquema SQLite y repositorio local
│   ├── device/             # Cámara, GPS, red, archivos y vibración
│   ├── domain/             # Reglas de negocio en TypeScript puro
│   ├── hooks/              # Lógica para las pantallas
│   ├── services/           # Supabase, Nominatim y Open-Meteo
│   ├── sync/               # Cola de envío y reintentos
│   ├── theme/              # Colores, espacios y tipografía
│   └── __tests__/          # Pruebas
└── supabase/migrations/    # Esquema, seguridad y funciones de Supabase
```
