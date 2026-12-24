import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORIES, STATUSES, type Category, type Status } from '../domain/report';
import { categoryLabel, statusLabel } from '../domain/reportRules';
import { type ReportFilter } from '../domain/reportFilters';
import { colors, radius, spacing, touch, typography } from '../theme';

const SEARCH_DEBOUNCE_MS = 400;

type QuickView = 'all' | 'mine' | 'pending';
type Choice<T extends string> = { value: T; label: string };

const QUICK_VIEWS: Choice<QuickView>[] = [
  { value: 'all', label: 'Todos' },
  { value: 'mine', label: 'Mis reportes' },
  { value: 'pending', label: 'Pendientes' },
];

/**
 * Búsqueda y filtros de la lista, en una franja compacta (docs/design.md, "Reportes").
 * Cada filtro es un botón que abre su lista de opciones; así la lista de reportes queda visible.
 */
export function ReportFilters({
  filter,
  onChange,
}: {
  filter: ReportFilter;
  /** Recibe solo los campos que cambian; la pantalla los une con el filtro vigente. */
  onChange: (patch: Partial<ReportFilter>) => void;
}) {
  // El texto se escribe al instante; la búsqueda se aplica 400 ms después de la última tecla.
  const [draft, setDraft] = useState(filter.text);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const quick: QuickView = filter.mineOnly ? 'mine' : filter.pendingOnly ? 'pending' : 'all';

  const onSearchChange = (text: string) => {
    setDraft(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ text }), SEARCH_DEBOUNCE_MS);
  };

  const statusChoices: Choice<Status | 'all'>[] = [
    { value: 'all', label: 'Todos' },
    ...STATUSES.map((value) => ({ value, label: statusLabel(value) })),
  ];
  const categoryChoices: Choice<Category | 'all'>[] = [
    { value: 'all', label: 'Todas' },
    ...CATEGORIES.map((value) => ({ value, label: categoryLabel(value) })),
  ];

  return (
    <View style={styles.container}>
      <TextInput
        value={draft}
        onChangeText={onSearchChange}
        placeholder="Buscar por título"
        accessibilityLabel="Buscar por título"
        style={styles.search}
        returnKeyType="search"
      />
      <View style={styles.row}>
        <Dropdown
          label="Mostrar"
          choices={QUICK_VIEWS}
          value={quick}
          onChange={(value) => onChange({ mineOnly: value === 'mine', pendingOnly: value === 'pending' })}
        />
        <Dropdown
          label="Estado"
          choices={statusChoices}
          value={filter.status ?? 'all'}
          onChange={(value) => onChange({ status: value === 'all' ? null : value })}
        />
        <Dropdown
          label="Categoría"
          choices={categoryChoices}
          value={filter.category ?? 'all'}
          onChange={(value) => onChange({ category: value === 'all' ? null : value })}
        />
      </View>
    </View>
  );
}

/** Botón que muestra la opción elegida y abre la lista de opciones en una hoja. */
function Dropdown<T extends string>({
  label,
  choices,
  value,
  onChange,
}: {
  label: string;
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = choices.find((choice) => choice.value === value);
  const active = value !== choices[0].value;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? ''}`}
        onPress={() => setOpen(true)}
        style={[styles.dropdown, active && styles.dropdownActive]}
      >
        <Text style={[styles.dropdownLabel, active && styles.onActive]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.dropdownValue, active && styles.onActive]} numberOfLines={1}>
          {current?.label ?? ''} ▾
        </Text>
      </Pressable>

      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{label}</Text>
            {choices.map((choice) => {
              const selected = choice.value === value;
              return (
                <Pressable
                  key={choice.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => {
                    onChange(choice.value);
                    setOpen(false);
                  }}
                  style={styles.option}
                >
                  <Text style={styles.optionText}>{choice.label}</Text>
                  {selected ? <Text style={styles.check}>✓</Text> : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  search: {
    minHeight: touch.minSize,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    color: colors.ink,
    ...typography.body,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  dropdown: {
    flex: 1,
    minHeight: touch.minSize,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
  },
  dropdownActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dropdownLabel: {
    ...typography.meta,
    color: colors.muted,
  },
  dropdownValue: {
    ...typography.meta,
    color: colors.ink,
  },
  onActive: {
    color: colors.onPrimary,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sheetTitle: {
    ...typography.cardTitle,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  option: {
    minHeight: touch.minSize,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: {
    ...typography.body,
    color: colors.ink,
  },
  check: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
  },
});
