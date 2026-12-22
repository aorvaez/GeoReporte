# GeoReporte

App móvil para que vecinos e inspectores registren y gestionen incidencias urbanas, incluso sin conexión. Es el examen final de Desarrollo de Aplicaciones Móviles (IF206IINF).

## Idioma

- Conversación, preguntas, documentación e interfaz: en español.
- Código: nombres en inglés, salvo las rutas de `src/app/`.

## Qué leer antes de trabajar

| Tema | Documento |
|---|---|
| Qué es y qué no es la app | `docs/brief.md` |
| Términos, estados, permisos y reglas | `docs/domain.md` |
| Funciones, criterios de aceptación y orden de construcción | `docs/mvp.md` |
| Paquetes, versiones y APIs externas | `docs/stack.md` |
| Colores, pantallas, componentes y mensajes | `docs/design.md` |
| Carpetas, base de datos, seguridad y sincronización | `docs/architecture.md` |

Si el código y un documento se contradicen, avisa antes de elegir. Si cambia una decisión, actualiza todos los documentos afectados en la misma tarea.

## Reglas que no se rompen

1. Expo SDK 57 y Expo Go. No agregues paquetes que Expo Go no incluya ni cambies de SDK sin preguntar.
2. Instala los paquetes de la app con `npx expo install`. Respeta las versiones de prueba fijadas en `docs/stack.md`.
3. Las pantallas no llaman directamente a Supabase, SQLite ni a los módulos del dispositivo.
4. `src/app/` contiene solo rutas. `src/domain/` contiene solo TypeScript puro.
5. Ningún reporte se pierde ni se duplica por falta de conexión.
6. Los permisos se validan en Supabase. Ocultar un botón no es seguridad.
7. Nunca se muestra quién creó un reporte ajeno, tampoco a los inspectores.
8. Nunca se piden coordenadas al usuario: se usa el GPS o una dirección escrita.
9. La clave secreta de Supabase nunca va en la app ni en Git. `.env` no se sube; `.env.example` sí, sin valores reales.
10. Nominatim: máximo 1 solicitud por segundo y sin autocompletado.
11. Los colores, espacios y tamaños salen de `src/theme/`.

## Fuera de alcance

Emergencias, funciones de red social, gestión de cuadrillas y panel web. Tampoco lo que `docs/mvp.md` deja fuera, salvo que el usuario lo pida.

## Comandos

Disponibles desde que se cree el proyecto Expo:

```bash
npx expo start            # Iniciar y abrir en Expo Go
npx expo lint             # Revisar el estilo del código
npx tsc --noEmit          # Revisar los tipos
npx jest                  # Ejecutar las pruebas
npx expo install --check  # Revisar las versiones de los paquetes
```

## Forma de trabajo

- Sigue el orden de construcción de `docs/mvp.md`, un paso a la vez.
- Consulta la documentación vigente antes de usar una librería.
- En `src/domain/` y `src/sync/`, escribe primero la prueba.
- Antes de cerrar una tarea, ejecuta `lint`, `tsc` y `jest`, e informa el resultado real.
- Indica qué falta probar en el celular: cámara, GPS y modo sin conexión no se dan por comprobados solo con Jest.
- Usa Conventional Commits. Haz commit o push solo si el usuario lo pide.

## Entrega

El `README.md` será el informe final, con portada, logo, integrantes, curso y profesor. Debe cubrir las partes A a D de la pauta y exportarse a PDF o Word. No inventes datos de la portada: pídelos.
