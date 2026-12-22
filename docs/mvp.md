# GeoReporte: MVP

Define qué construimos para el examen y cuándo está listo. Los términos y reglas vienen de `domain.md`; la tecnología se define en `stack.md`.

## Objetivo

Demostrar este recorrido completo en un emulador o teléfono:

> Un vecino crea un reporte sin conexión, con foto y ubicación. Al volver la señal, el reporte se sincroniza y muestra su dirección. Un inspector lo encuentra, lo revisa y lo lleva hasta Resuelto.

## Pantallas

| Pantalla | Contenido |
|---|---|
| Acceso | Iniciar sesión y registrarse como vecino |
| Reportes (pestaña) | Lista, búsqueda, filtros y botón flotante para crear |
| Nuevo (pestaña) | Formulario con foto y ubicación; también se usa para editar |
| Resumen (pestaña) | Cantidad de reportes por estado y por categoría |
| Detalle | Datos completos y acciones según rol y estado |
| Menú lateral | Filtros rápidos, sincronizar ahora, estado de la red y cerrar sesión |

## Funciones y criterios de aceptación

Los indicadores (Ind.) corresponden a la rúbrica del examen.

### F1. Acceso y roles

- [ ] Un vecino puede registrarse, iniciar sesión y cerrarla.
- [ ] La sesión se conserva al cerrar la app, también sin conexión.
- [ ] Cada rol ve solo las acciones que le permite `domain.md`.
- [ ] El servidor también rechaza las acciones no permitidas.

### F2. Crear, editar y eliminar reportes (Ind. 5, 6 y 8)

- [ ] El formulario muestra un error claro en cada campo inválido.
- [ ] El botón de guardar se desactiva mientras se procesa el envío.
- [ ] Después de guardar, la app confirma y limpia el formulario.
- [ ] El autor puede editar o eliminar su reporte solo si está Pendiente.
- [ ] Eliminar pide confirmación.

### F3. Foto y ubicación (Ind. 7)

- [ ] Se puede tomar una foto o elegirla de la galería, con vista previa inmediata.
- [ ] La foto se reduce y comprime antes de enviarse.
- [ ] La ubicación se obtiene automáticamente, con un tiempo máximo de espera.
- [ ] Si falla el GPS, se puede escribir la dirección, con o sin conexión.
- [ ] Una dirección escrita sin conexión se busca al volver la señal; si hay dudas, el autor la confirma.
- [ ] Si se niega un permiso o falla el hardware, la app lo explica y permite continuar.
- [ ] El teléfono vibra al guardar.

### F4. Consultar y filtrar (Ind. 5, 6 y 9)

- [ ] La lista muestra miniatura, título, categoría, prioridad, estado y sincronización.
- [ ] Se puede buscar por texto y filtrar por estado y categoría.
- [ ] La lista carga por páginas y se actualiza al deslizar hacia abajo.
- [ ] Hay mensajes con una acción directa para lista vacía, búsqueda sin resultados y error.

### F5. Gestionar el estado (Ind. 8)

- [ ] El inspector solo ve los cambios de estado permitidos.
- [ ] Rechazar exige un motivo, visible después en el detalle.
- [ ] El inspector puede corregir la prioridad.

### F6. Uso sin conexión (Ind. 9)

- [ ] Al abrir la app se muestran de inmediato los últimos reportes guardados.
- [ ] Un aviso visible indica cuándo no hay conexión.
- [ ] Los reportes creados o editados sin conexión se conservan al cerrar la app.
- [ ] Al volver la señal se sincronizan solos y sin duplicarse.
- [ ] Si un envío falla, el usuario puede reintentarlo.
- [ ] Si hay un conflicto, se aplica la regla de `domain.md` y se avisa al autor.

Iniciar sesión por primera vez, cambiar el estado, corregir la prioridad y eliminar un reporte ya sincronizado requieren conexión.

### F7. Dirección y clima (Ind. 8)

- [ ] La app obtiene la calle y la comuna a partir de la ubicación.
- [ ] La app obtiene la temperatura y la condición climática al registrar.
- [ ] Si alguno de los servicios falla, el reporte se guarda igual.

## Metas medibles

Son metas iniciales. Se miden en el mismo dispositivo y con los mismos datos de prueba.

| Medida | Meta |
|---|---|
| Reportes guardados visibles al abrir la app con sesión iniciada | Menos de 2 s |
| Peso de cada foto enviada | Máximo 500 KB |
| Espera máxima del GPS antes de ofrecer escribir la dirección | 10 s |
| Solicitudes por búsqueda al escribir una palabra de corrido | 1 |
| Duplicados tras 10 envíos con cortes de red | 0 |
| Tamaño de las áreas táctiles | Mínimo 48 × 48 (la pauta pide 44 × 44) |

## Fuera del MVP

- Mapa interactivo. Es la primera mejora si sobra tiempo.
- Notificaciones push.
- Varias fotos por reporte.
- Historial de cambios de estado.
- Recuperación de contraseña.
- Detección de reportes duplicados sobre la misma incidencia.
- Publicación en tiendas de aplicaciones.

## Orden de construcción

1. Base: proyecto, navegación y estilos comunes.
2. Reportes: crear, listar, ver, editar y eliminar con el servidor.
3. Foto y ubicación.
4. Acceso, roles y cambios de estado.
5. Uso sin conexión y sincronización.
6. Dirección y clima.
7. Resumen, mediciones y pulido visual.
8. Capturas, informe y video.

El uso sin conexión se construye en el paso 5, pero el acceso a los datos se diseña desde el paso 2 para admitirlo.

## Listo para entregar

- [ ] Todos los criterios de aceptación se cumplen en un emulador o teléfono.
- [ ] Las metas están medidas y tienen capturas o registros como evidencia.
- [ ] El proyecto se instala desde cero siguiendo el `README.md`.
- [ ] El código no incluye dependencias, compilados ni claves privadas, y pesa menos de 5 MB.
- [ ] El informe cubre las partes A a D de la pauta.
- [ ] El video dura entre 5 y 8 minutos, participan todos y el enlace abre en modo incógnito.
