import { stripJpegMetadata } from '../domain/jpegMetadata';

// Ayudante: arma un segmento JPEG con marcador, longitud (incluye los 2 bytes de longitud) y datos.
function segment(marker: number, payload: number[]): number[] {
  const length = payload.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...payload];
}

const EXIF_PAYLOAD = [...'Exif'].map((c) => c.charCodeAt(0)).concat(0, 0, 0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00);
const JFIF_PAYLOAD = [...'JFIF'].map((c) => c.charCodeAt(0)).concat(0, 1, 1, 0, 0, 1, 0, 1, 0, 0);
const COMMENT_PAYLOAD = [...'GPS: -33.04, -71.61'].map((c) => c.charCodeAt(0));

// Datos de la imagen: contienen FF 00 y un FF seguido de un valor que no es marcador.
// Así se comprueba que la limpieza no interpreta nada después del inicio de la imagen.
const ENTROPY_DATA = [0x12, 0xff, 0x00, 0x34, 0xff, 0x00, 0x56];

function buildJpeg(): Uint8Array {
  return Uint8Array.from([
    0xff, 0xd8,
    ...segment(0xe0, JFIF_PAYLOAD), // APP0: se conserva
    ...segment(0xe1, EXIF_PAYLOAD), // APP1 con EXIF: se quita
    ...segment(0xfe, COMMENT_PAYLOAD), // COM: se quita
    ...segment(0xdb, [0, 1, 2, 3]), // DQT: se conserva
    0xff, 0xda, 0x00, 0x04, 0x01, 0x00, // SOS: inicio de la imagen
    ...ENTROPY_DATA,
    0xff, 0xd9, // EOI
  ]);
}

const EXPECTED = Uint8Array.from([
  0xff, 0xd8,
  ...segment(0xe0, JFIF_PAYLOAD),
  ...segment(0xdb, [0, 1, 2, 3]),
  0xff, 0xda, 0x00, 0x04, 0x01, 0x00,
  ...ENTROPY_DATA,
  0xff, 0xd9,
]);

describe('stripJpegMetadata', () => {
  it('quita EXIF y comentarios, y conserva el resto en el mismo orden', () => {
    expect(Array.from(stripJpegMetadata(buildJpeg()))).toEqual(Array.from(EXPECTED));
  });

  it('no contiene texto de ubicación ni la cabecera EXIF', () => {
    // Se compara byte a byte: no depende de codificaciones de texto del entorno.
    const asText = (data: Uint8Array) => String.fromCharCode(...Array.from(data));
    const text = asText(stripJpegMetadata(buildJpeg()));
    expect(text).not.toContain('Exif');
    expect(text).not.toContain('GPS');
  });

  it('mantiene la imagen completa: empieza con SOI y termina con EOI', () => {
    const output = stripJpegMetadata(buildJpeg());
    expect(Array.from(output.subarray(0, 2))).toEqual([0xff, 0xd8]);
    expect(Array.from(output.subarray(output.length - 2))).toEqual([0xff, 0xd9]);
  });

  it('rechaza un archivo que no es JPEG', () => {
    expect(() => stripJpegMetadata(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0, 0]))).toThrow();
  });

  it('rechaza un JPEG cortado a mitad de un segmento', () => {
    const truncated = buildJpeg().subarray(0, 10);
    expect(() => stripJpegMetadata(truncated)).toThrow();
  });
});
