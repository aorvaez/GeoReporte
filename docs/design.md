# GeoReporte: diseño

Define cómo se ve y se usa la app. Las pantallas vienen de `mvp.md` y los términos de `domain.md`.

## Idea visual

Sobria y clara, como una herramienta de trabajo en la calle. Su rasgo propio es la **cinta de seguridad amarilla y negra**, que se usa poco para que conserve su fuerza.

## La cinta

Franjas diagonales a 45°, amarillas y negras, del mismo ancho.

| Dónde | Alto | Función |
|---|---|---|
| Pantalla de acceso, bajo el nombre de la app | 16 | Identidad |
| Borde inferior del encabezado en las pestañas | 6 | Identidad |
| Borde superior del aviso "Sin conexión" | 6 | Advertencia |
| Estados vacíos, sobre el mensaje | 8 | Identidad |

Reglas:
- Nunca lleva texto encima ni se usa como fondo.
- No se usa en tarjetas, formularios, botones ni confirmaciones.
- Hay como máximo dos cintas visibles a la vez. Si ya hay dos, el estado vacío va sin cinta.
- No se anima y los lectores de pantalla la ignoran.
- Se dibuja con un componente propio, `HazardTape`, sin dependencias nuevas.

## Colores

| Uso | Color | Contraste |
|---|---|---|
| Principal: encabezado, botones y enlaces | `#0F4C5C` | 9,5:1 con blanco |
| Amarillo de seguridad: cinta y botón flotante | `#FFC400` | 10,9:1 con negro |
| Negro: texto y cinta | `#1A1A1A` | 17,4:1 sobre blanco |
| Texto secundario | `#55606A` | 5,9:1 sobre el fondo |
| Bordes de campos | `#7A858E` | 3,8:1 sobre blanco |
| Fondo de pantalla | `#F4F6F7` | |
| Tarjetas y campos | `#FFFFFF` | |
| Error y acciones destructivas | `#B3261E` | 6,5:1 con blanco |

El amarillo nunca se usa para texto o íconos sobre blanco: su contraste es de solo 1,6:1.

### Estados

Siempre se muestran con ícono y texto, nunca solo con color.

| Estado | Texto | Fondo | Ícono | Contraste |
|---|---|---|---|---|
| Pendiente | `#3F4A54` | `#E6EAED` | Reloj | 7,5:1 |
| En revisión | `#1D4E89` | `#E1ECF8` | Lupa | 7,0:1 |
| En proceso | `#8A3D00` | `#FFE8D6` | Herramienta | 6,5:1 |
| Resuelto | `#1B5E20` | `#E2F3E4` | Visto | 6,8:1 |
| Rechazado | `#9B1C1C` | `#FBE4E4` | Cruz | 6,7:1 |

La **prioridad** usa flecha y texto en color neutro, para no competir con el estado. La **sincronización** usa un ícono de nube con texto y solo aparece si el reporte no está sincronizado.

## Tipografía y medidas

Se usa la fuente del sistema, que respeta el tamaño de letra elegido en el teléfono.

| Texto | Tamaño | Peso |
|---|---|---|
| Título de pantalla | 22 | 700 |
| Título de reporte | 17 | 600 |
| Cuerpo y campos | 16 | 400 |
| Botón | 16 | 600 |
| Metadatos y etiquetas | 14 | 500 |

- **Espaciado:** 4, 8, 12, 16, 24 y 32.
- **Bordes redondeados:** 8 en campos y botones, 12 en tarjetas.
- **Área táctil mínima:** 48 × 48.
- **Miniatura:** 72 × 72. **Foto en el detalle:** ancho completo, 4:3.

## Principios de UI

| Principio | Cómo se aplica |
|---|---|
| Jerarquía | Una sola acción principal por pantalla; el título pesa más que los metadatos |
| Balance | Foto a la izquierda y texto a la derecha; márgenes iguales de 16 |
| Contraste | Al menos 4,5:1 en textos; estados con ícono y texto |
| Ritmo | Misma escala de espacios, tarjetas e íconos en todas las pantallas |
| Proporción | Miniaturas fijas y áreas táctiles de al menos 48 |

## Pantallas

### Acceso

Nombre de la app, cinta, correo, contraseña y botón "Ingresar". Debajo, un enlace a "Crear cuenta".

### Reportes

```
┌──────────────────────────────┐
│ ☰  Reportes                  │
│▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞▞│
│ [ Buscar reportes          ] │
│ (Estado ▾) (Categoría ▾)     │
│ ┌──────────────────────────┐ │
│ │ [foto]  Bache en Av. Mar │ │
│ │         Bache · ↑ Alta   │ │
│ │         [◷ Pendiente]    │ │
│ └──────────────────────────┘ │
│                          (+) │
│  Reportes    Nuevo   Resumen │
└──────────────────────────────┘
```

El botón flotante es amarillo con el ícono negro.

### Nuevo y editar

Un solo formulario, en este orden:

1. **Foto:** botones "Tomar foto" y "Elegir de galería"; luego, vista previa con "Cambiar" y "Quitar".
2. **Ubicación:** se obtiene sola y muestra su precisión.
3. **Categoría:** cinco opciones con ícono y texto.
4. **Título** y **descripción**.
5. **Prioridad:** baja, media o alta, con media ya elegida.

"Guardar reporte" queda fijo abajo, al alcance del pulgar.

**Si falla el GPS**, la app explica el motivo y ofrece "Reintentar" y "Escribir dirección". Se piden calle, número o referencia, y comuna. Nunca se piden coordenadas.

- **Con conexión:** se toca "Buscar" y se elige un resultado.
- **Sin conexión:** la dirección se guarda como texto y la app avisa que la buscará al volver la señal. Si entonces no la encuentra o hay varias opciones, pide al autor corregirla o elegir una.

### Detalle

Foto, título, estado, categoría, prioridad, descripción, dirección, coordenadas, clima y fecha. Si está rechazado, el motivo aparece junto al estado.

- **Autor, en Pendiente:** "Editar" y "Eliminar".
- **Inspector:** el siguiente estado como botón principal, "Rechazar" como secundario cuando corresponda, y "Cambiar prioridad".

### Resumen

Total de reportes, cantidad por estado y barras simples por categoría, siempre con su número.

### Menú lateral

Nombre y rol, estado de la conexión, cambios sin sincronizar, "Sincronizar ahora", filtros rápidos ("Mis reportes" y "Pendientes"), atribuciones de OpenStreetMap y Open-Meteo, y "Cerrar sesión".

## Componentes

| Componente | Reglas |
|---|---|
| Botón principal | Fondo azul petróleo, texto blanco |
| Botón secundario | Borde y texto azul petróleo |
| Botón destructivo | Borde y texto rojos; siempre pide confirmación |
| Botón en proceso | Desactivado, con indicador y texto "Guardando…" |
| Campo | Etiqueta siempre visible; error debajo, con ícono y texto |
| Aviso breve (toast) | Abajo, sobre las pestañas, durante 4 s |
| Carga inicial | Siluetas de tarjetas; no bloquean la navegación |
| Íconos | Ionicons, de 24 |

## Mensajes

Breves, en español y con "tú". Dicen qué pasó y qué se puede hacer.

| Situación | Mensaje | Acción |
|---|---|---|
| Guardado con conexión | Reporte enviado | |
| Guardado sin conexión | Reporte guardado. Se enviará cuando vuelva la conexión | |
| Sin conexión | Sin conexión. Puedes seguir creando reportes | |
| Dirección escrita sin conexión | Buscaremos esta dirección cuando vuelva la conexión | |
| Dirección no encontrada o con varias opciones | Necesitamos que confirmes la dirección para enviar este reporte | Revisar dirección |
| Lista vacía | Aún no hay reportes | Crear primer reporte |
| Búsqueda sin resultados | No encontramos reportes con esos filtros | Limpiar filtros |
| Error al cargar | No pudimos cargar los reportes | Reintentar |
| Error al sincronizar | No pudimos enviar este reporte | Reintentar |
| Cámara denegada | Sin acceso a la cámara. Puedes elegir una foto o continuar sin ella | Abrir ajustes |
| Eliminar | ¿Eliminar este reporte? No podrás recuperarlo | Cancelar / Eliminar |
| Conflicto | Un inspector ya revisó este reporte, así que tu edición no se aplicó | Ver reporte |

## Accesibilidad

- Todo botón con solo un ícono tiene etiqueta para el lector de pantalla.
- El orden de lectura sigue el orden visual.
- Las pantallas se prueban con la letra del teléfono al máximo.
- La vibración acompaña a un mensaje visible, nunca lo reemplaza.

## Fuera del MVP

Modo oscuro, animaciones decorativas, ilustraciones y fuentes propias.
