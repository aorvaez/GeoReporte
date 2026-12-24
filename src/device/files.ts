import { File, Paths } from 'expo-file-system';

/**
 * Copia la foto comprimida a la carpeta de documentos. La caché del sistema puede borrarla,
 * y una foto no enviada debe sobrevivir hasta que vuelva la conexión.
 */
export async function keepPhoto(uri: string): Promise<string> {
  const name = `foto-${Date.now()}-${Math.floor(Math.random() * 1e6)}.jpg`;
  const destination = new File(Paths.document, name);
  await new File(uri).copy(destination);
  return destination.uri;
}

/** Borra una foto local. Si ya no existe, no pasa nada. */
export async function deleteKeptPhoto(uri: string): Promise<void> {
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Un archivo que no se puede borrar no debe bloquear la app.
  }
}
