# GeoReporte: dominio

Define los conceptos y reglas de la app, sin entrar en tecnología. El alcance está en `brief.md`.

## Glosario

| Término | Significado | Evitar |
|---|---|---|
| **Incidencia** | Problema real en la vía pública, como un bache | Usarlo para el registro en la app |
| **Reporte** | Registro que una persona hace de una incidencia. Es lo que la app crea, muestra y gestiona | Ticket, caso, denuncia |
| **Autor** | Usuario que creó el reporte, sea vecino o inspector | Dueño, denunciante |
| **Vecino** | Usuario que crea reportes y sigue su avance | Ciudadano, cliente |
| **Inspector** | Usuario que además gestiona el estado de los reportes | Administrador, técnico |
| **Estado** | Avance de la atención del reporte | Confundirlo con la sincronización |
| **Sincronización** | Indica si los cambios guardados en el dispositivo ya llegaron al servidor | Llamarla "pendiente" |
| **Evidencia** | Foto que muestra la incidencia | Adjunto |
| **Ubicación** | Latitud y longitud del reporte; si vienen del GPS, incluyen su precisión | Confundirla con la dirección |
| **Dirección** | Calle y comuna legibles. Se obtienen a partir de la ubicación o las escribe el autor si falla el GPS | |

Dos reportes pueden describir la misma incidencia. La app no los fusiona.

## Datos de un reporte

| Dato | Origen | Obligatorio |
|---|---|---|
| Título | Autor | Sí |
| Descripción | Autor | Sí |
| Categoría | Autor | Sí |
| Prioridad | Autor; el inspector puede corregirla | Sí, "Media" por defecto |
| Evidencia | Cámara o galería | No, pero se recomienda |
| Ubicación | GPS o búsqueda de la dirección escrita | Sí, para enviarlo al servidor |
| Dirección | Servicio externo o autor | Solo si no hay GPS |
| Clima al registrar | Servicio externo | No |
| Estado | La app al crear; después, el inspector | Sí |
| Motivo de rechazo | Inspector | Solo si está rechazado |
| Autor y fecha de creación | La app | Sí |

**Categorías:** bache en calzada, luminaria apagada, microbasural, señalética dañada y fuga de agua.

**Prioridades:** baja, media y alta.

## Estados

```mermaid
stateDiagram-v2
    [*] --> Pendiente
    Pendiente --> EnRevision: inspector
    Pendiente --> Rechazado: inspector
    EnRevision --> EnProceso: inspector
    EnRevision --> Rechazado: inspector
    EnProceso --> Resuelto: inspector
    Resuelto --> [*]
    Rechazado --> [*]
```

| Estado | Significado |
|---|---|
| Pendiente | Creado; ningún inspector lo ha revisado |
| En revisión | Un inspector está comprobando si corresponde atenderlo |
| En proceso | Fue aceptado y se está solucionando |
| Resuelto | El problema se solucionó |
| Rechazado | No corresponde atenderlo; incluye un motivo |

## Sincronización

Es independiente del estado: un reporte puede estar "Pendiente" y "Sin sincronizar" a la vez.

| Valor | Significado |
|---|---|
| Sin sincronizar | Tiene cambios guardados solo en el dispositivo |
| Sincronizado | El servidor tiene la última versión |
| Error al sincronizar | Falló el envío; se puede reintentar |
| Dirección por confirmar | La dirección escrita no se encontró o tiene varias opciones; el autor debe revisarla |

"Sin conexión" describe al dispositivo, no al reporte.

## Permisos

| Acción | Vecino | Inspector |
|---|---|---|
| Crear reportes | Sí | Sí |
| Ver, buscar y filtrar todos los reportes | Sí | Sí |
| Editar o eliminar un reporte propio | Solo en Pendiente | Solo en Pendiente |
| Corregir la prioridad de cualquier reporte | No | Sí |
| Cambiar el estado | No | Sí |
| Eliminar un reporte ajeno | No | No; puede rechazarlo |

## Reglas

1. Se necesita una cuenta para usar la app. Cada cuenta tiene un solo rol.
2. Todo reporte nuevo comienza en Pendiente.
3. Solo se permiten los cambios de estado del diagrama.
4. Rechazar exige escribir un motivo.
5. Eliminar exige confirmación.
6. Nadie ve en la app quién creó un reporte ajeno, tampoco los inspectores.
7. Crear un reporte no requiere conexión.
8. Reintentar un envío nunca crea un reporte duplicado.
9. Si falla la dirección o el clima, el reporte se guarda igual y esos datos se completan después cuando sea posible.
10. La foto es opcional: negar el permiso de cámara no impide reportar.
11. Todo reporte necesita ubicación para enviarse. Si el GPS falla o se niega el permiso, el autor escribe la dirección y la app obtiene la ubicación a partir de ella. Sin conexión, el reporte queda en el dispositivo hasta poder buscarla. Nunca se piden coordenadas.
12. Si el autor edita sin conexión y un inspector ya cambió el estado, se conserva la versión del servidor y se avisa al autor que su edición no se aplicó.
13. El registro siempre crea vecinos. Las cuentas de inspector las prepara el equipo.
