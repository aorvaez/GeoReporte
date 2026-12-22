# GeoReporte: brief

## En una frase

GeoReporte es una app móvil para que vecinos e inspectores registren, consulten y gestionen incidencias urbanas desde la calle, con foto y ubicación, incluso sin conexión.

## Problema

Los baches, las luminarias apagadas o los microbasurales se detectan en la calle, pero reportarlos ahí mismo es difícil: el usuario suele tener una sola mano libre y una señal inestable. Sin foto ni ubicación precisa, a la municipalidad le cuesta encontrar el problema y hacerle seguimiento.

## Para quién

| Rol | Qué necesita |
|---|---|
| Vecino | Reportar un problema en pocos pasos y saber en qué estado está |
| Inspector | Revisar incidencias en terreno, filtrarlas y actualizar su estado |

El cliente es una municipalidad o una empresa de mantenimiento urbano.

## Qué es

- Una app móvil única, con dos roles.
- Un registro de incidencias con título, categoría, prioridad, descripción, foto y coordenadas GPS.
- Una forma de consultar y filtrar las incidencias registradas.
- Una herramienta para que el inspector gestione el estado de cada incidencia.
- Una app que sigue siendo útil sin conexión: guarda los reportes en el dispositivo y los sincroniza al recuperar la señal.
- Una app conectada a servicios externos que complementan el reporte con datos como la dirección o el clima.

Categorías iniciales: baches en calzada, luminarias apagadas, microbasurales, señalética dañada y fugas de agua.

## Qué no es

- **No es un canal de emergencias.** No reemplaza a Bomberos, Carabineros ni SAMU, y no promete respuesta inmediata.
- **No es una red social.** No tiene comentarios, "me gusta", chat ni perfiles públicos.
- **No gestiona cuadrillas.** No asigna personal ni maneja órdenes de trabajo, presupuestos o inventario.
- **No incluye un panel web.** Tampoco reportería avanzada: todo ocurre en la app móvil.

## Principios

1. **Una sola mano:** las acciones principales quedan al alcance del pulgar.
2. **Ningún reporte se pierde:** la falta de señal no impide registrar.
3. **Pocos pasos:** el dispositivo aporta todo lo que pueda, como la ubicación.
4. **Estado visible:** el usuario siempre sabe si su reporte ya se sincronizó.
5. **Rendimiento comprobable:** las optimizaciones se miden y se documentan.

## Criterios de éxito

- Un vecino puede registrar una incidencia con foto y ubicación usando una mano.
- Un reporte creado sin conexión se conserva al cerrar la app y se sincroniza después, sin duplicarse.
- Un inspector puede encontrar una incidencia mediante filtros y cambiar su estado.
- Un vecino no puede realizar acciones reservadas al inspector.
- El equipo puede mostrar evidencia medida de las optimizaciones aplicadas.

## Contexto y restricciones

- Examen final de Desarrollo de Aplicaciones Móviles (IF206IINF), en equipo de hasta 3 integrantes. Se evalúa con una rúbrica de 9 indicadores y 100 puntos.
- Entregables: informe técnico, código fuente limpio y video de 5 a 8 minutos.
- El `README.md` final tendrá formato de informe, con portada, logo, integrantes, curso y profesor. Se exportará a PDF o Word, como pide la pauta.
- El enunciado original pide Ionic + Capacitor. Se autorizó usar Expo Go; las equivalencias están en `stack.md`.
- La documentación y la interfaz estarán en español.
