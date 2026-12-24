import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { stripJpegMetadata } from '../domain/jpegMetadata';
import { isPhotoWithinLimit, PHOTO_QUALITY_STEPS, photoResizeTarget } from '../domain/photoRules';

export type PhotoSource = 'camera' | 'library';

export type PhotoFailure = 'denied' | 'failed';

export class PhotoError extends Error {
  readonly reason: PhotoFailure;

  constructor(reason: PhotoFailure, message: string) {
    super(message);
    this.name = 'PhotoError';
    this.reason = reason;
  }
}

/**
 * Toma una foto o la elige de la galería. Devuelve la ruta local ya reducida y comprimida,
 * o null si el usuario cancela. Lanza PhotoError si falta el permiso o la foto no cabe.
 */
export async function pickPhoto(source: PhotoSource): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new PhotoError('denied', 'Sin acceso a la cámara. Puedes elegir una foto de la galería o continuar sin foto.');
    }
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

  if (result.canceled) return null;

  const asset = result.assets[0];
  return compressPhoto(asset.uri, asset.width, asset.height);
}

/**
 * Reduce el lado mayor a 1280 px y baja la calidad JPEG hasta quedar bajo 500 KB.
 * Las reglas de los tamaños están en domain/photoRules.ts.
 */
async function compressPhoto(uri: string, width: number, height: number): Promise<string> {
  const resize = photoResizeTarget(width, height);

  for (const quality of PHOTO_QUALITY_STEPS) {
    const context = ImageManipulator.manipulate(uri);
    if (resize) context.resize(resize);
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: quality });

    const size = new File(saved.uri).size;
    if (size !== null && isPhotoWithinLimit(size)) return saved.uri;
  }

  throw new PhotoError('failed', 'La foto es demasiado grande. Intenta con otra o toma una foto más cercana.');
}

/**
 * Lee los bytes de una foto lista para subir a Storage, sin metadatos (EXIF, GPS).
 * Es el único camino por donde la foto sale del celular.
 */
export async function readPhotoBytes(uri: string): Promise<Uint8Array> {
  return stripJpegMetadata(await new File(uri).bytes());
}
