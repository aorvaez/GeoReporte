# GeoReporte: stack técnico

Explica con qué se construye la app y por qué. El alcance está en `mvp.md` y las reglas en `domain.md`.

**Cómo leer las verificaciones:** "Sí" significa que la página oficial de Expo SDK 57 indica "Included in Expo Go". Nada se ha probado todavía en un dispositivo.

## Resumen

| Tema | Decisión |
|---|---|
| Base | Expo SDK 57, React Native y TypeScript |
| Navegación | Expo Router: stack, pestañas y menú lateral |
| Backend | Supabase: Auth, Postgres, Storage y API REST |
| Datos sin conexión | `expo-sqlite` |
| Foto | `expo-image-picker` y `expo-image-manipulator` |
| Ubicación | `expo-location` |
| Red y vibración | `expo-network` y `expo-haptics` |
| Dirección y clima | Nominatim y Open-Meteo |
| Estado | React Context y `useReducer` |
| Estilos | `StyleSheet.create` y tema propio en `src/theme/` |
| Pruebas | Jest 29, `jest-expo` y React Native Testing Library 13 |
| Ejecución | Expo Go en un celular Android; emulador de Android Studio más adelante |

**Regla principal:** solo se agregan paquetes que funcionen en Expo Go. Se instalan con `npx expo install`, que elige la versión compatible con el SDK.

## Paquetes

Las versiones son las recomendadas en la documentación del SDK 57 o las usadas en el proyecto anterior del equipo. "Según el SDK" significa que la elige `npx expo install`.

| Paquete | Versión | Uso | En Expo Go |
|---|---|---|---|
| `expo-image-picker` | `~57.0.22` | Cámara y galería | Sí |
| `expo-image-manipulator` | `~57.0.23` | Reducir y comprimir fotos | Sí |
| `expo-file-system` | `~57.0.7` | Conservar las fotos sin enviar | Sí |
| `expo-image` | `~57.0.5` | Mostrar fotos con caché | Sí |
| `expo-location` | `~57.0.24` | GPS | Sí |
| `expo-network` | `~57.0.3` | Detectar la conexión | Sí |
| `expo-haptics` | `~57.0.3` | Vibrar al guardar | **Por probar**: la página no lo indica |
| `expo-sqlite` | `~57.0.7` | Caché, cola de envío y sesión | Sí |
| `expo-crypto` | `~57.0.4` | Generar el `id` | Sí |
| `react-native-reanimated` | `4.5.1` | Menú lateral | Sí |
| `react-native-gesture-handler` | `~2.32.0` | Menú lateral | Sí |
| `react-native-worklets` | Según el SDK | Lo requiere el menú lateral | Por probar |
| `@expo/vector-icons` | `^15.0.2` | Íconos | Usado en el proyecto anterior |
| `@supabase/supabase-js` | 2.x | Cliente de Supabase | Es JavaScript |
| `react-native-url-polyfill` | Según npm | Lo usa la guía de Supabase para Expo | Es JavaScript |

De desarrollo: `jest ~29.7`, `jest-expo ~57.0.6`, `@types/jest ~29.5`, `@testing-library/react-native ~13.3.3`, `react-test-renderer 19.2.3`, `eslint ^9.39.5` y `eslint-config-expo ~57.0.2`.

La versión de `@testing-library/react-native` se fija a mano: según el proyecto anterior, la 14 corresponde al SDK 58.

## Navegación

```
src/app/
├── _layout.tsx           # Stack con rutas protegidas por sesión
├── (auth)/
│   ├── login.tsx
│   └── registro.tsx
└── (app)/
    ├── _layout.tsx       # Menú lateral (Drawer)
    ├── (tabs)/
    │   ├── _layout.tsx
    │   ├── index.tsx     # Reportes
    │   ├── nuevo.tsx
    │   └── resumen.tsx
    └── reporte/
        ├── [id].tsx      # Detalle
        └── editar/[id].tsx
```

- `Stack.Protected` separa las pantallas con y sin sesión.
- Ocultar una pantalla no es seguridad: los permisos se validan en Supabase.
- El menú lateral usa contenido propio, porque ofrece acciones y no solo enlaces.

## Backend: Supabase

La pauta lo acepta y reúne cuentas, datos, fotos y permisos en un solo servicio. MockAPI es más simple, pero no permite aplicar permisos por rol en el servidor.

| Tabla o servicio | Contenido |
|---|---|
| `profiles` | Rol de cada usuario; siempre comienza como vecino |
| `reports` | Reportes |
| `app_config` | URL de los servicios externos |
| Storage: `report-photos` | Una foto por reporte |

Cómo se cumplen las reglas del dominio:

| Regla | Mecanismo |
|---|---|
| Permisos por rol | Row Level Security (RLS) en todas las tablas y en Storage |
| Nadie puede cambiar su propio rol | Sin permiso de actualización sobre el rol |
| Solo el inspector cambia estado o prioridad ajena, con transiciones válidas | Función de base de datos que valida rol, estado actual y motivo |
| El autor edita o elimina solo en Pendiente | Políticas RLS por autor y estado; el autor no puede modificar la columna de estado |
| Nadie ve en la app quién creó un reporte ajeno | La app lee una vista sin ese dato, con un campo que indica si el reporte es propio. RLS filtra filas, no columnas |
| Reintentar no duplica | El `id` se genera en el dispositivo y es clave primaria |
| El servidor gana los conflictos | La edición solo se aplica si el reporte sigue en Pendiente; si no, se avisa al autor |

**Claves:** la app usa solo la URL y la clave publicable, desde un `.env` que no se sube a Git. Todo valor `EXPO_PUBLIC_` queda visible dentro de la app, por eso la clave secreta de Supabase nunca se usa en ella.

**Registro:** para la demostración se desactiva la confirmación por correo. En un producto real debería estar activa.

## Uso sin conexión

SQLite guarda los reportes descargados y la cola de cambios sin enviar.

1. Las pantallas leen siempre desde SQLite.
2. Crear o editar guarda en SQLite el reporte y su envío pendiente, en una sola transacción.
3. Con conexión, la cola se procesa de a un elemento: primero las coordenadas, si solo hay una dirección escrita; luego la foto y al final el reporte. Si la dirección necesita confirmación, ese reporte espera y los demás continúan.
4. Si falla la red o el servidor, se reintenta con espera creciente. Si el servidor rechaza los datos, se muestra el error y no se insiste.
5. Después se descargan los cambios del servidor.

La sincronización se activa al recuperar la conexión, al abrir la app y desde el menú. No funciona con la app cerrada.

La sesión de Supabase también se guarda con `expo-sqlite/localStorage/install`, como muestra su guía para Expo. Ese almacenamiento no está cifrado; se acepta para este proyecto.

## Cámara y GPS

- **Foto:** se reduce a un máximo de 1280 px por lado y se guarda en JPEG. Si supera 500 KB, se comprime más.
- **Foto sin enviar:** se copia a la carpeta de documentos de la app, porque la caché puede borrarse.
- **Cierre de Android:** el sistema puede cerrar la app mientras la cámara está abierta. Al volver se recupera la foto con `getPendingResultAsync()`.
- **GPS:** no encontramos una opción de tiempo máximo en `getCurrentPositionAsync`. La app limita la espera a 10 s por su cuenta.
- **Respaldo del GPS:** se ofrece la última posición conocida, si es reciente, o escribir la dirección. El GPS no necesita internet, así que este caso debería ser poco frecuente.
- **Permisos:** se piden al usarlos. Si se niegan, la app explica qué pasa y permite continuar.
- **Declaración de permisos:** va en `app.json`. Se desactiva el micrófono, que `expo-image-picker` agrega por defecto.

En Expo Go los permisos se conceden a Expo Go, no a GeoReporte. Los de `app.json` solo se aplican al compilar una app propia.

## APIs externas

### Nominatim: dirección

- Con GPS, convierte las coordenadas en dirección. Sin GPS, convierte la dirección escrita en coordenadas.
- Máximo 1 solicitud por segundo. Se consulta una vez por reporte o al tocar "Buscar", nunca mientras el usuario escribe: su política prohíbe el autocompletado.
- El resultado se guarda con el reporte para no repetir la consulta.
- Cada solicitud identifica a la app, sin datos personales.
- Se muestra la atribución "© OpenStreetMap contributors".
- La política exige poder cambiar de servicio sin actualizar la app; por eso la URL se lee desde `app_config`.

### Open-Meteo: clima

- No requiere clave para uso no comercial, que incluye el educativo.
- Límites: 10.000 llamadas al día, 5.000 por hora y 600 por minuto.
- Se piden `temperature_2m` y `weather_code`; la app traduce el código a texto en español.
- Se muestra la atribución, porque sus datos usan licencia CC BY 4.0.
- Si el reporte se creó sin conexión, se busca el clima de la hora en que se registró, no el actual.

## Optimización

Un cliente HTTP propio (`src/services/http.ts`) centraliza las solicitudes, también las de Supabase.

| Práctica de la pauta | Implementación |
|---|---|
| Caché y offline-first | SQLite |
| Debounce y cancelación | 400 ms y `AbortController` en el buscador |
| Tiempo máximo y reintentos | 15 s; reintentos solo en operaciones que se pueden repetir sin duplicar |
| Cliente centralizado | Cabeceras, errores 4xx/5xx y medición de latencia |
| Paginación | `FlatList` con 20 reportes por página |
| Menor peso | Fotos reducidas y comprimidas |

La evidencia se obtiene en React Native DevTools, pestaña Network: se abre con la tecla `J` en la terminal de Expo.

## Equivalencias con la pauta

| Pauta (Ionic) | GeoReporte (Expo) |
|---|---|
| `ion-tabs` | Pestañas de Expo Router |
| `ion-menu` | `Drawer` de Expo Router |
| `ion-back-button` | Encabezado del stack |
| `ion-list`, `ion-infinite-scroll` | `FlatList` y `onEndReached` |
| `ion-refresher` | `RefreshControl` |
| `ion-searchbar`, `ion-input`, `ion-textarea` | `TextInput` con componentes propios |
| `ion-select` | Selector propio |
| `ion-button`, `ion-fab` | `Pressable` con componentes propios |
| `ion-alert` | `Alert.alert` |
| `ion-toast`, `ion-skeleton-text` | Componentes propios |
| `variables.scss` | `src/theme/` |
| `@capacitor/camera` | `expo-image-picker` |
| `@capacitor/geolocation` | `expo-location` |
| `@capacitor/network` | `expo-network` |
| `@capacitor/haptics` | `expo-haptics` |
| `@capacitor/preferences` | `expo-sqlite` |
| `AndroidManifest.xml` | `app.json` |
| `ionic serve` | `npx expo start` |

## Calidad

- Las reglas de estado, las validaciones, los permisos y la cola se escriben como funciones puras y se prueban con Jest.
- Los permisos de Supabase se prueban con una cuenta de vecino y otra de inspector.
- Cámara, GPS y modo sin conexión se prueban a mano en el celular.
- Antes de cerrar una tarea: `npx expo lint`, `npx tsc --noEmit` y `npx jest`.
- Los commits siguen Conventional Commits.
- El código usa nombres en inglés, salvo las rutas; la interfaz va en español.

## Descartado

| Opción | Motivo |
|---|---|
| Ionic + Capacitor | Se autorizó Expo, que el equipo ya usó |
| TenTap | La descripción es texto simple |
| Zustand o Redux | Context y `useReducer` alcanzan para este tamaño |
| AsyncStorage | SQLite cubre la caché, la cola y la sesión |
| Firebase | Supabase usa SQL y su API REST se ajusta a la pauta |

## Riesgos por comprobar

| Riesgo | Cómo se resuelve |
|---|---|
| `expo-haptics` no funciona en Expo Go | Usar `Vibration` de React Native |
| El menú lateral falla en Expo Go | Probarlo en el primer paso; el respaldo es un panel propio |
| Nominatim no recibe la identificación de la app | Revisar la solicitud en Network; el respaldo es llamarlo desde una función de Supabase |
| El teclado tapa el formulario en Android | `KeyboardAvoidingView`; si falla, `react-native-keyboard-controller` |
| `@expo/vector-icons` quedará obsoleto | Aceptado para este proyecto |
| Supabase pausa proyectos gratuitos sin actividad | Revisar sus condiciones y comprobar que esté activo antes de la entrega |
| Expo Go no sirve para publicar la app | Declararlo en el informe |

## Versiones instaladas y desviaciones (paso 1)

Versiones reales en `package.json`, verificadas con `npx expo install --check` y `npx expo-doctor` (21/21):

| Paquete | Versión instalada |
|---|---|
| `expo` | 57.0.34 |
| `expo-router` | 57.0.32 |
| `react` / `react-native` | 19.2.3 / 0.86.3 |
| `react-native-reanimated` / `react-native-worklets` | 4.5.1 / 0.10.1 |
| `react-native-gesture-handler` | 2.32.0 |
| `@expo/vector-icons` | 15.1.1 |
| `expo-haptics` | 57.0.3 |
| `jest` / `jest-expo` | 29.7.0 / 57.0.6 |
| `@testing-library/react-native` | 13.3.3 |

Desviaciones del paso 1:

| # | Desviación | Motivo |
|---|---|---|
| 1 | Se agrega `react-dom@19.2.3` como dependencia de desarrollo | `expo-router` lo pide como peer opcional y npm instalaba 19.3.1, que exige React 19.3.1. Con la versión 19.2.3 se resuelve sin `--legacy-peer-deps` |
| 2 | Se agrega `expo-font` | `@expo/vector-icons` lo requiere como peer; sin él `expo-doctor` falla |
| 3 | "Probar vibración" y "Cerrar sesión" están en la pantalla Ajustes del menú lateral, no como botones sueltos del menú | Evita usar un contenido personalizado del Drawer cuya API no se verificó en la documentación |
| 4 | Detalle y edición (`reporte/[id]` y `reporte/editar/[id]`) están en la raíz del Stack, con el mismo guard de sesión, y no en el Drawer | Así no aparecen como opciones del menú lateral y se abren encima de él |
| 5 | El encabezado usa el del Drawer con colores de la marca; la cinta bajo el encabezado queda para el pulido del paso 7 | Simplifica el paso 1 |
| 6 | La sesión es provisoria (`src/context/session.tsx`) | Supabase Auth llega en el paso 4 |

## Fuentes

- Expo SDK 57: páginas de cada módulo. Drawer, rutas protegidas y herramientas de depuración: documentación actual de Expo.
- Supabase: guía para Expo y guía de Row Level Security.
- Nominatim: política de uso. Open-Meteo: términos y documentación.
- Versiones de desarrollo y nota sobre íconos: `stack.md` del proyecto anterior del equipo.
