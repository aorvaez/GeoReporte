// Quita los metadatos de un JPEG (EXIF, XMP, IPTC y comentarios) sin tocar la imagen.
// Funciones puras: sin React ni Expo. Un JPEG con metadatos puede revelar la ubicación exacta.

const MARKER_PREFIX = 0xff;
const SOI = 0xd8; // inicio de imagen
const EOI = 0xd9; // fin de imagen
const SOS = 0xda; // inicio de datos de imagen: lo que sigue no son segmentos
const APP1 = 0xe1; // EXIF y XMP
const APP13 = 0xed; // IPTC y datos de Photoshop
const COM = 0xfe; // comentarios

const METADATA_MARKERS = new Set([APP1, APP13, COM]);

/**
 * Devuelve una copia del JPEG sin segmentos de metadatos.
 * Lanza un error si el archivo no es un JPEG válido o está cortado: en ese caso no se sube.
 */
export function stripJpegMetadata(bytes: Uint8Array): Uint8Array {
  if (bytes.length < 4 || bytes[0] !== MARKER_PREFIX || bytes[1] !== SOI) {
    throw new Error('El archivo no es un JPEG válido.');
  }

  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let position = 2;

  while (position < bytes.length) {
    if (bytes[position] !== MARKER_PREFIX) throw invalidJpeg();

    // Un 0xFF repetido es relleno: se salta hasta el marcador real.
    if (bytes[position + 1] === MARKER_PREFIX) {
      position += 1;
      continue;
    }

    const marker = bytes[position + 1];

    if (marker === EOI) {
      parts.push(bytes.subarray(position, position + 2));
      position += 2;
      break;
    }

    // Después de SOS vienen los datos comprimidos de la imagen: se copian tal cual.
    if (marker === SOS) {
      parts.push(bytes.subarray(position));
      position = bytes.length;
      break;
    }

    // Marcadores sin longitud: reinicio (RST0-RST7) y TEM.
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      parts.push(bytes.subarray(position, position + 2));
      position += 2;
      continue;
    }

    if (position + 4 > bytes.length) throw invalidJpeg();

    // La longitud cuenta sus propios 2 bytes, pero no el marcador.
    const length = (bytes[position + 2] << 8) | bytes[position + 3];
    const end = position + 2 + length;
    if (length < 2 || end > bytes.length) throw invalidJpeg();

    if (!METADATA_MARKERS.has(marker)) {
      parts.push(bytes.subarray(position, end));
    }
    position = end;
  }

  return concatenate(parts);
}

function concatenate(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function invalidJpeg(): Error {
  return new Error('El JPEG está dañado o incompleto.');
}
