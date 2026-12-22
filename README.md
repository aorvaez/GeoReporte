# GeoReporte

App móvil para que vecinos e inspectores registren, consulten y gestionen incidencias urbanas (baches, luminarias apagadas, microbasurales, señalética dañada y fugas de agua), incluso sin conexión.

Proyecto del examen final de Desarrollo de Aplicaciones Móviles (IF206IINF), Instituto Profesional San Sebastián.

> Este README es una versión de trabajo. El informe técnico completo se agregará al terminar el proyecto.

## Requisitos

| Herramienta | Versión usada en el desarrollo |
|---|---|
| Node.js | 24.18.0 |
| npm | 11.16.0 |
| Expo SDK | 57 |
| Expo Go (celular) | Última versión desde Google Play |

Para la prueba en el celular se necesita Expo Go. Para usar el emulador, Android Studio con un AVD creado.

## Instalación

1. Clonar el repositorio:

   ```bash
   git clone https://github.com/aorvaez/GeoReporte.git
   ```

   También se puede descomprimir el archivo `.zip` de la entrega.
2. Entrar a la carpeta del proyecto:

   ```bash
   cd GeoReporte
   ```

3. Instalar las dependencias. Esto crea la carpeta `node_modules/`, que no se sube al repositorio:

   ```bash
   npm install
   ```

## Iniciar el proyecto

### En el celular con Expo Go

1. Conectar el celular y el computador a la misma red Wi-Fi.
2. Ejecutar:

   ```bash
   npx expo start
   ```

3. Abrir Expo Go en el celular y escanear el código QR que aparece en la terminal.

### En el emulador de Android

1. Abrir un AVD desde Android Studio.
2. Ejecutar:

   ```bash
   npx expo start --android
   ```

Si la terminal muestra el error `Unable to resolve`, detener el servidor con `Ctrl + C`, ejecutar `npx expo start --clear` y volver a intentar.

## Comandos útiles

| Comando | Para qué sirve |
|---|---|
| `npx expo start` | Inicia el servidor de desarrollo |
| `npx expo start --clear` | Inicia limpiando la caché |
| `npm run lint` | Revisa el estilo del código |
| `npm run typecheck` | Revisa los tipos de TypeScript |
| `npm test` | Ejecuta las pruebas |
| `npx expo install --check` | Confirma que las versiones de los paquetes son compatibles con Expo SDK 57 |

## Estructura del proyecto

```
src/
├── app/          # Pantallas y navegación (cada archivo es una ruta)
├── components/   # Componentes reutilizables
├── context/      # Estado compartido (sesión)
├── theme/        # Colores, espacios y tipografía
└── __tests__/    # Pruebas
docs/             # Documentos de contexto: brief, dominio, MVP, stack, diseño y arquitectura
```

Antes de modificar el código, conviene leer `docs/brief.md` y `docs/mvp.md`.

## Pendiente

- Variables de entorno de Supabase: se documentarán cuando se configure el backend (paso 2 del MVP).
- Servicios externos: OpenStreetMap Nominatim y Open-Meteo, según `docs/stack.md`.
