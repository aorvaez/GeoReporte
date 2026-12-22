# Explicación de los archivos de contexto de GeoReporte

Este documento explica los archivos de contexto del proyecto en el orden en que se crearon. Sirve para entender por qué existe cada uno y cómo se relacionan.

## ¿Qué es un archivo de contexto?

Es un documento que fija decisiones antes de programar. Claude Code lee estos archivos y los usa como memoria del proyecto, así que no hay que repetirle el contexto en cada conversación. Para el equipo cumplen la misma función: dicen qué construimos, qué no, con qué y cómo.

La regla principal: **cada archivo responde una pregunta distinta y se construye sobre el anterior.** Si un archivo contradice a otro, se corrige el que está más abajo en el orden.

## Orden de creación

| # | Archivo | Pregunta que responde |
|---|---|---|
| 1 | `docs/brief.md` | ¿Qué es la app, para quién y qué no es? |
| 2 | `docs/domain.md` | ¿Qué conceptos, estados y reglas existen? |
| 3 | `docs/mvp.md` | ¿Qué construimos primero y cómo sabemos que está listo? |
| 4 | `docs/stack.md` | ¿Con qué tecnologías lo construimos? |
| 5 | `docs/design.md` | ¿Cómo se ve y cómo se usa? |
| 6 | `docs/architecture.md` | ¿Cómo se organizan el código, los datos y la sincronización? |
| 7 | `CLAUDE.md` | ¿Qué debe leer y respetar Claude Code antes de trabajar? |

---

## 1. `docs/brief.md`: el punto de partida

**Pregunta que responde:** ¿qué es GeoReporte y qué no es?

**Qué contiene:**
- Una frase que resume la app: registrar, consultar y gestionar incidencias urbanas desde la calle, con foto y ubicación, incluso sin conexión.
- El problema: reportar en la vía pública es difícil con una sola mano y señal inestable.
- Los dos roles: **vecino**, que reporta y sigue su caso; **inspector**, que revisa y cambia el estado.
- Lo que **no es**: canal de emergencias, red social, gestión de cuadrillas ni panel web.
- Principios y criterios de éxito.

**Decisiones principales:**
- Dos roles en una sola app.
- Fuera de alcance: emergencias, red social, cuadrillas y panel web.
- Expo Go, aunque el enunciado original pedía Ionic + Capacitor. Está autorizado por el docente.

**Por qué va primero:** todo lo demás se limita a lo que dice este archivo. Si algo no está aquí, no se construye.

---

## 2. `docs/domain.md`: el vocabulario y las reglas

**Pregunta que responde:** ¿qué significan las palabras y qué reglas se deben cumplir?

**Qué contiene:**
- Un glosario con términos que se usan y términos que se evitan. Por ejemplo, **incidencia** es el problema en la calle y **reporte** es su registro en la app.
- Los datos de un reporte: título, descripción, categoría, prioridad, foto, ubicación, dirección, clima, estado y autor.
- Los cinco estados: **Pendiente**, **En revisión**, **En proceso**, **Resuelto** y **Rechazado**, con sus transiciones permitidas.
- La **sincronización**, separada del estado: un reporte puede estar "Pendiente" y "Sin sincronizar" a la vez.
- Una tabla de permisos por rol.
- Trece reglas numeradas, por ejemplo: un reporte nuevo siempre empieza en Pendiente, rechazar exige un motivo y nunca se piden coordenadas al usuario.

**Decisiones principales:**
- Foto opcional, ubicación obligatoria.
- Si un autor edita sin conexión y el inspector ya cambió el estado, gana el servidor.
- Los inspectores no se registran solos: el equipo les crea la cuenta.

**Por qué va segundo:** el MVP y la base de datos usan estos mismos términos. Definirlos antes evita discusiones posteriores.

---

## 3. `docs/mvp.md`: qué se construye primero

**Pregunta que responde:** ¿cuál es la versión mínima que se entrega y cómo sabemos que está lista?

**Qué contiene:**
- Un objetivo: un vecino crea un reporte sin conexión con foto y ubicación; al volver la señal se sincroniza y un inspector lo lleva hasta Resuelto.
- Seis pantallas: acceso, reportes, nuevo, resumen, detalle y menú lateral.
- Siete grupos de funciones (F1 a F7) con criterios de aceptación que se pueden marcar.
- Metas medibles: por ejemplo, las fotos no superan 500 KB y no hay duplicados tras cortes de red.
- Lo que queda fuera del MVP: mapa, notificaciones, varias fotos y recuperación de contraseña.
- Un orden de construcción en ocho pasos.

**Decisiones principales:**
- El resumen reemplaza al mapa como tercera pestaña. El mapa es la primera mejora si sobra tiempo.
- Cambiar estado, corregir prioridad y eliminar un reporte ya sincronizado requieren conexión, para evitar conflictos.

**Por qué va tercero:** ya están claros los términos del dominio, así que se pueden describir las funciones sin ambigüedad.

---

## 4. `docs/stack.md`: con qué se construye

**Pregunta que responde:** ¿qué tecnologías usamos y por qué?

**Qué contiene:**
- Expo SDK 57 con React Native y TypeScript.
- Expo Router para la navegación, con pestañas, menú lateral y rutas protegidas por sesión.
- Supabase como backend: cuentas, base de datos, fotos y permisos por rol.
- Módulos de Expo para cámara, GPS, red, vibración y SQLite. Cada uno se verificó en la documentación del SDK 57 para confirmar que funciona en Expo Go.
- Nominatim para convertir coordenadas en dirección y viceversa. Open-Meteo para el clima.
- Una tabla de equivalencias entre los componentes de Ionic que pide la pauta y los de Expo.
- Riesgos por comprobar en el celular.

**Decisiones principales:**
- Supabase en lugar de MockAPI, porque permite aplicar permisos por rol en el servidor.
- SQLite para la caché y la cola de envíos, en lugar de AsyncStorage.
- Context y `useReducer` para el estado, sin librerías externas.
- Se descartaron: el editor de texto enriquecido, Zustand, Redux y Firebase.

**Por qué va cuarto:** las tecnologías se eligen según lo que exige el MVP, no al revés.

---

## 5. `docs/design.md`: cómo se ve y se usa

**Pregunta que responde:** ¿qué colores, pantallas, componentes y mensajes tiene la app?

**Qué contiene:**
- La idea visual: sobria y clara, con una **cinta de seguridad amarilla y negra** como rasgo propio. La cinta se usa poco y nunca lleva texto.
- Paleta de colores con su contraste calculado según WCAG. El amarillo no se usa para texto porque su contraste sobre blanco es de solo 1,6:1.
- Los cinco estados, cada uno con color, ícono y texto.
- Tipografía, espacios y tamaños de área táctil.
- Un bosquejo de cada pantalla.
- Componentes y reglas de cada uno.
- Mensajes en español para cada situación: lista vacía, error, sin conexión, dirección por confirmar, entre otros.

**Decisiones principales:**
- Azul petróleo como color principal.
- Sin modo oscuro en el MVP.
- Si falla el GPS, el usuario escribe la **dirección**, nunca las coordenadas. Sin conexión, la app busca la dirección cuando vuelve la señal.

**Por qué va quinto:** el diseño necesita las pantallas del MVP y los límites del stack, por ejemplo qué componentes existen.

---

## 6. `docs/architecture.md`: cómo se organiza todo

**Pregunta que responde:** ¿cómo se ordenan las carpetas, los datos y la sincronización?

**Qué contiene:**
- Un diagrama de capas. Las pantallas no llaman directamente a Supabase, SQLite ni a los módulos del celular.
- Las carpetas de `src/`, con una función clara para cada una.
- Los patrones de diseño que se usan: componentes, MVVM, repositorio, adapter, observer e inyección de dependencias. Son la base de la Parte A del informe.
- Las tablas `profiles`, `reports` y `app_config` en Supabase, con sus columnas y valores.
- La seguridad: RLS en todas las tablas, una vista que oculta al autor, funciones para que solo el inspector cambie el estado y un bucket de fotos privado.
- Los datos en el celular: `reports`, `outbox` y `meta`.
- El flujo de crear un reporte, paso a paso.
- La sincronización: reintentos con espera creciente, resolución de conflictos y descarga por páginas.

**Decisiones principales:**
- El autor de un reporte nunca se muestra en la app, tampoco a los inspectores.
- Cerrar sesión borra los datos locales, para que otra persona en el mismo celular no los vea.
- Las fotos se guardan con un nombre que no revela al autor.

**Por qué va sexto:** une las decisiones anteriores en una estructura que el código puede seguir.

---

## 7. `CLAUDE.md`: las reglas para Claude Code

**Pregunta que responde:** ¿qué debe leer y respetar Claude Code al trabajar en el proyecto?

**Qué contiene:**
- El idioma: conversación, documentación e interfaz en español; código con nombres en inglés.
- Una tabla que indica qué documento leer para cada tema.
- Once reglas que no se rompen, por ejemplo: Expo SDK 57, no tocar las claves secretas y nunca mostrar el autor de un reporte.
- Lo que queda fuera de alcance.
- Los comandos del proyecto: iniciar, revisar el estilo, revisar los tipos, ejecutar pruebas.
- La forma de trabajo: un paso a la vez, pruebas primero en la lógica y pedir confirmación antes de cualquier commit.

**Por qué va último:** resume y enlaza todo lo anterior. Claude Code lo carga al iniciar cada sesión, así que es el primer archivo que lee.

---

## Cómo se conectan

```
brief  →  domain  →  mvp  →  stack  →  design  →  architecture  →  CLAUDE
(qué)     (qué significa) (cuándo)  (con qué)   (cómo se ve)    (cómo se organiza)  (reglas de trabajo)
```

Si cambia una decisión, se actualizan todos los documentos afectados en la misma tarea. Por ejemplo, cuando decidimos que el autor queda oculto, hubo que corregirlo en `domain.md`, `stack.md` y `architecture.md`.

## Orden de lectura sugerido para un compañero nuevo

1. `CLAUDE.md`: reglas generales (5 minutos).
2. `docs/brief.md`: qué es la app.
3. `docs/domain.md`: vocabulario y reglas.
4. `docs/mvp.md`: qué se entrega.
5. `docs/architecture.md` y `docs/stack.md`: cómo se construye.
6. `docs/design.md`: cómo se ve.

## Pendiente

- Datos de la portada del informe: logo, integrantes, curso y profesor.
- Comprobaciones durante la construcción: clima de una hora pasada, permisos por columna en Supabase y fotos en caché sin conexión.
- Probar cámara, GPS y modo sin conexión en un celular real con Expo Go.
