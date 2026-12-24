import { useCallback, useEffect, useState } from 'react';
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORIES, PRIORITIES, type Category, type Priority } from '../domain/report';
import {
  categoryLabel,
  priorityLabel,
  validateDraft,
  type DraftErrors,
  type PhotoChange,
  type ReportDraft,
} from '../domain/reportRules';
import { getCurrentLocation, LocationError, type DeviceLocation } from '../device/location';
import { pickPhoto, PhotoError, type PhotoSource } from '../device/camera';
import { searchAddress, type AddressCandidate } from '../services/geocoding';
import { colors, radius, spacing, touch, typography } from '../theme';
import { Button } from './Button';
import { OptionPicker } from './OptionPicker';

type ReportFormProps = {
  initial?: {
    title: string;
    description: string;
    category: Category;
    priority: Priority;
    address?: string | null;
  };
  /** Si existe, se usa en lugar de pedir el GPS al abrir el formulario. */
  initialLocation?: DeviceLocation | null;
  /** El reporte que se edita ya tiene foto: se conserva si el autor no la cambia. */
  hasInitialPhoto?: boolean;
  /** Enlace temporal de esa foto. Llega después de abrir el formulario, así que solo sirve para la vista previa. */
  initialPhotoUrl?: string | null;
  submitLabel: string;
  isSubmitting: boolean;
  onSubmit: (draft: ReportDraft) => void;
};

const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: categoryLabel(value) }));
const PRIORITY_OPTIONS = PRIORITIES.map((value) => ({ value, label: priorityLabel(value) }));

function locationMessage(caught: unknown): string {
  return caught instanceof LocationError ? caught.message : 'No pudimos obtener la ubicación.';
}

/**
 * Formulario de crear y editar. La ubicación viene del GPS o de una dirección escrita.
 * Nunca se piden coordenadas al usuario.
 */
export function ReportForm({
  initial,
  initialLocation,
  hasInitialPhoto = false,
  initialPhotoUrl,
  submitLabel,
  isSubmitting,
  onSubmit,
}: ReportFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'pothole');
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'medium');
  const [location, setLocation] = useState<DeviceLocation | null>(initialLocation ?? null);
  const [address, setAddress] = useState<string | null>(initial?.address ?? null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isLocating, setLocating] = useState(!initialLocation);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [photo, setPhoto] = useState<PhotoChange>(hasInitialPhoto ? { kind: 'keep' } : { kind: 'none' });
  const [isPreparingPhoto, setPreparingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [addressQuery, setAddressQuery] = useState(initial?.address ?? '');
  const [candidates, setCandidates] = useState<AddressCandidate[]>([]);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [isSearchingAddress, setSearchingAddress] = useState(false);

  // Botón "Usar GPS": activa el estado de búsqueda y luego espera al GPS.
  const locate = useCallback(() => {
    setLocating(true);
    setLocationError(null);
    getCurrentLocation()
      .then((found) => {
        setLocation(found);
        setAddress(null);
      })
      .catch((caught: unknown) => setLocationError(locationMessage(caught)))
      .finally(() => setLocating(false));
  }, []);

  // Búsqueda inicial al montar. Los cambios de estado ocurren solo cuando responde el GPS.
  useEffect(() => {
    if (initialLocation) return;
    let active = true;
    getCurrentLocation()
      .then((found) => {
        if (active) setLocation(found);
      })
      .catch((caught: unknown) => {
        if (active) setLocationError(locationMessage(caught));
      })
      .finally(() => {
        if (active) setLocating(false);
      });
    return () => {
      active = false;
    };
    // Solo al montar: la ubicación inicial no debe repetirse al re-renderizar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Se busca solo al pulsar el botón, nunca mientras se escribe (política de Nominatim).
  const searchTypedAddress = () => {
    const query = addressQuery.trim();
    if (query.length < 5) {
      setAddressError('Escribe la dirección con calle y número, por ejemplo "Av. Argentina 1234, Valparaíso".');
      return;
    }
    setSearchingAddress(true);
    setAddressError(null);
    setCandidates([]);
    searchAddress(query)
      .then((found) => {
        if (found.length === 0) {
          setAddressError('No encontramos esa dirección. Intenta con calle, número y ciudad.');
        }
        setCandidates(found);
      })
      .catch((caught: unknown) => {
        setAddressError(
          caught instanceof TypeError
            ? 'Sin conexión: no podemos buscar la dirección ahora. Intenta cuando tengas internet.'
            : 'No pudimos buscar la dirección. Intenta de nuevo.',
        );
      })
      .finally(() => setSearchingAddress(false));
  };

  const chooseCandidate = (candidate: AddressCandidate) => {
    setLocation({ latitude: candidate.latitude, longitude: candidate.longitude, accuracyM: null });
    setAddress(candidate.displayName);
    setAddressQuery(candidate.displayName);
    setCandidates([]);
    setAddressError(null);
    setLocationError(null);
  };

  // Toma o elige una foto. Se reduce antes de mostrarla, así la vista previa es la que se enviará.
  const choosePhoto = (source: PhotoSource) => {
    setPreparingPhoto(true);
    setPhotoError(null);
    pickPhoto(source)
      .then((uri) => {
        if (uri) setPhoto({ kind: 'new', uri });
      })
      .catch((caught: unknown) => {
        setPhotoError(
          caught instanceof PhotoError ? caught.message : 'No pudimos preparar la foto. Intenta de nuevo.',
        );
      })
      .finally(() => setPreparingPhoto(false));
  };

  const previewUri = photo.kind === 'new' ? photo.uri : photo.kind === 'keep' ? initialPhotoUrl ?? null : null;

  const submit = () => {
    const draft: ReportDraft = { title, description, category, priority, address, location, photo };
    const found = validateDraft(draft);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(draft);
  };

  const busy = isLocating || isSearchingAddress || isPreparingPhoto;

  return (
    <View style={styles.form}>
      <View style={styles.photoBox}>
        <Text style={styles.label}>Foto (opcional)</Text>

        {previewUri ? (
          <Image
            source={{ uri: previewUri }}
            style={styles.preview}
            contentFit="cover"
            accessibilityLabel="Vista previa de la foto del problema"
          />
        ) : null}

        {isPreparingPhoto ? (
          <View style={styles.row}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.meta}>Preparando foto…</Text>
          </View>
        ) : null}

        <View style={styles.photoButtons}>
          <Button
            label="Tomar foto"
            variant="secondary"
            onPress={() => choosePhoto('camera')}
            disabled={busy}
            style={styles.half}
          />
          <Button
            label="Elegir de galería"
            variant="secondary"
            onPress={() => choosePhoto('library')}
            disabled={busy}
            style={styles.half}
          />
        </View>

        {previewUri ? (
          <Button label="Quitar foto" variant="secondary" onPress={() => setPhoto({ kind: 'none' })} disabled={busy} />
        ) : null}

        {photoError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {photoError}
          </Text>
        ) : null}
      </View>

      <Field label="Título" value={title} onChangeText={setTitle} error={errors.title} maxLength={80} />
      <Field
        label="Descripción"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        multiline
        maxLength={500}
      />

      <OptionPicker label="Categoría" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <OptionPicker label="Prioridad" options={PRIORITY_OPTIONS} value={priority} onChange={setPriority} />

      <View style={styles.locationBox}>
        <Text style={styles.label}>Ubicación</Text>

        {isLocating ? (
          <View style={styles.row}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.meta}>Buscando tu ubicación…</Text>
          </View>
        ) : location ? (
          <Text style={styles.value}>
            {address
              ? `Dirección: ${address}`
              : `GPS: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}${
                  location.accuracyM !== null ? ` (±${Math.round(location.accuracyM)} m)` : ''
                }`}
          </Text>
        ) : null}

        {locationError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {locationError}
          </Text>
        ) : null}
        {errors.location ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {errors.location}
          </Text>
        ) : null}

        <Button
          label={location && !address ? 'Actualizar con GPS' : 'Usar mi GPS'}
          variant="secondary"
          onPress={locate}
          disabled={busy}
        />

        <View style={styles.divider}>
          <View style={styles.line} />
          <Text style={styles.meta}>o escribe la dirección</Text>
          <View style={styles.line} />
        </View>

        <TextInput
          accessibilityLabel="Dirección"
          placeholder="Calle, número y ciudad"
          placeholderTextColor={colors.muted}
          value={addressQuery}
          onChangeText={setAddressQuery}
          maxLength={200}
          style={styles.input}
        />
        <Button
          label={isSearchingAddress ? 'Buscando dirección…' : 'Buscar dirección'}
          variant="secondary"
          onPress={searchTypedAddress}
          disabled={busy || addressQuery.trim().length === 0}
        />

        {addressError ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {addressError}
          </Text>
        ) : null}

        {candidates.map((candidate) => (
          <Pressable
            key={`${candidate.latitude},${candidate.longitude}`}
            accessibilityRole="button"
            accessibilityLabel={`Usar esta dirección: ${candidate.displayName}`}
            onPress={() => chooseCandidate(candidate)}
            style={({ pressed }) => [styles.candidate, pressed && styles.pressed]}
          >
            <Text style={styles.candidateText}>{candidate.displayName}</Text>
          </Pressable>
        ))}
      </View>

      <Button
        label={isSubmitting ? 'Guardando…' : submitLabel}
        onPress={submit}
        disabled={isSubmitting || busy}
        style={styles.submit}
      />
    </View>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  multiline?: boolean;
  maxLength: number;
};

function Field({ label, value, onChangeText, error, multiline = false, maxLength }: FieldProps) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        multiline={multiline}
        style={[styles.input, multiline && styles.multiline, error ? styles.inputError : null]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.md,
  },
  label: {
    ...typography.meta,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  input: {
    ...typography.body,
    minHeight: touch.minSize,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.ink,
  },
  multiline: {
    minHeight: 96,
    paddingTop: spacing.sm,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.danger,
  },
  photoBox: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  preview: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.field,
  },
  photoButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  half: {
    flex: 1,
  },
  locationBox: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.card,
    backgroundColor: colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginVertical: spacing.xs,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  value: {
    ...typography.body,
    color: colors.ink,
  },
  meta: {
    ...typography.meta,
    color: colors.muted,
  },
  error: {
    ...typography.meta,
    color: colors.danger,
  },
  candidate: {
    minHeight: touch.minSize,
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: radius.field,
    backgroundColor: colors.background,
  },
  candidateText: {
    ...typography.meta,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.85,
  },
  submit: {
    marginTop: spacing.sm,
  },
});
