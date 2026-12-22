import * as Location from 'expo-location';

export type DeviceLocation = {
  latitude: number;
  longitude: number;
  accuracyM: number | null;
};

export type LocationFailure = 'denied' | 'timeout' | 'unavailable';

export class LocationError extends Error {
  readonly reason: LocationFailure;

  constructor(reason: LocationFailure, message: string) {
    super(message);
    this.name = 'LocationError';
    this.reason = reason;
  }
}

/** Espera máxima del GPS antes de ofrecer escribir la dirección (mvp.md). */
export const LOCATION_TIMEOUT_MS = 10_000;

/** Pide el permiso si hace falta y obtiene la posición actual, con tiempo máximo. */
export async function getCurrentLocation(): Promise<DeviceLocation> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    throw new LocationError(
      'denied',
      'Sin permiso de ubicación. Actívalo en ajustes o escribe la dirección.',
    );
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(
        new LocationError(
          'timeout',
          'El GPS tardó demasiado. Intenta en un lugar más abierto o escribe la dirección.',
        ),
      );
    }, LOCATION_TIMEOUT_MS);
  });

  try {
    const position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      timeout,
    ]);
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracyM: position.coords.accuracy ?? null,
    };
  } catch (caught) {
    if (caught instanceof LocationError) throw caught;
    // Casi siempre significa que el GPS del celular está apagado o no hay señal de posición.
    throw new LocationError('unavailable', 'No pudimos leer tu ubicación. Revisa que el GPS del celular esté encendido, o escribe la dirección.');
  } finally {
    clearTimeout(timer);
  }
}
