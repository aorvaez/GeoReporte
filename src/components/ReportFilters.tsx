import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { CATEGORIES, STATUSES, type Category, type Status } from '../domain/report';
import { categoryLabel, statusLabel } from '../domain/reportRules';
import { EMPTY_FILTER, type ReportFilter } from '../domain/reportFilters';
import { colors, radius, spacing, touch, typography } from '../theme';
import { Button } from './Button';

const SEARCH_DEBOUNCE_MS = 400;

type QuickView = 'all' | 'mine' | 'pending';

const QUICK_VIEWS: { value: QuickView; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'mine', label: 'Mis reportes' },
  { value: 'pending', label: 'Pendientes' },
];

/** Cuántos filtros de la hoja están activos (la búsqueda por texto no cuenta). */
function countActive(filter: ReportFilter): number {
  return (filter.status ? 1 : 0) + (filter.category ? 1 : 0) + (filter.mineOnly || filter.pendingOnly ? 1 : 0);
}

/**
 * Buscador a todo el ancho. El botón de embudo abre una hoja con los filtros;
 * los cambios se aplican al pulsar "Aplicar", así la lista no se mueve mientras se eligen.
 */
export function ReportFilters({
  filter,
  onChange,
}: {
  filter: ReportFilter;
  /** Recibe solo los campos que cambian; la pantalla los une con el filtro vigente. */
  onChange: (patch: Partial<ReportFilter>) => void;
}) {
  const [draft, setDraft] = useState(filter.text);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  // Copia de trabajo de los filtros mientras la hoja está abierta.
  const [pending, setPending] = useState<ReportFilter>(filter);
  const activeCount = countActive(filter);

  const onSearchChange = (text: string) => {
    setDraft(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange({ text }), SEARCH_DEBOUNCE_MS);
  };

  const openSheet = () => {
    setPending(filter);
    setOpen(true);
  };

  const apply = () => {
    onChange({
      status: pending.status,
      category: pending.category,
      mineOnly: pending.mineOnly,
      pendingOnly: pending.pendingOnly,
    });
    setOpen(false);
  };

  const clearSheet = () => setPending({ ...pending, ...EMPTY_FILTER, text: pending.text });

  const quick: QuickView = pending.mineOnly ? 'mine' : pending.pendingOnly ? 'pending' : 'all';

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          value={draft}
          onChangeText={onSearchChange}
          placeholder="Buscar por título"
          accessibilityLabel="Buscar por título"
          style={styles.search}
          returnKeyType="search"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={activeCount > 0 ? `Filtros, ${activeCount} activos` : 'Filtros'}
          onPress={openSheet}
          style={[styles.filterButton, activeCount > 0 && styles.filterButtonActive]}
        >
          <Ionicons name="filter-outline" size={22} color={activeCount > 0 ? colors.onPrimary : colors.primary} />
          {activeCount > 0 ? <Text style={styles.badge}>{activeCount}</Text> : null}
        </Pressable>
      </View>

      <Modal transparent animationType="slide" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Cerrar filtros">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <ScrollView>
              <Text style={styles.sheetTitle}>Filtros</Text>

              <Text style={styles.group}>Mostrar</Text>
              <Chips
                choices={QUICK_VIEWS}
                selected={quick}
                onSelect={(value) =>
                  setPending({ ...pending, mineOnly: value === 'mine', pendingOnly: value === 'pending' })
                }
              />

              <Text style={styles.group}>Estado</Text>
              <Chips
                choices={[{ value: 'all' as const, label: 'Todos' }, ...STATUSES.map((value) => ({ value, label: statusLabel(value) }))]}
                selected={pending.status ?? 'all'}
                onSelect={(value) => setPending({ ...pending, status: value === 'all' ? null : (value as Status) })}
              />

              <Text style={styles.group}>Categoría</Text>
              <Chips
                choices={[
                  { value: 'all' as const, label: 'Todas' },
                  ...CATEGORIES.map((value) => ({ value, label: categoryLabel(value) })),
                ]}
                selected={pending.category ?? 'all'}
                onSelect={(value) => setPending({ ...pending, category: value === 'all' ? null : (value as Category) })}
              />
            </ScrollView>

            <View style={styles.actions}>
              <Button label="Limpiar" variant="secondary" onPress={clearSheet} style={styles.action} />
              <Button label="Aplicar" onPress={apply} style={styles.action} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/** Fila de opciones que se ajusta a varias líneas. Cada opción tiene 48 px de alto mínimo. */
function Chips<T extends string>({
  choices,
  selected,
  onSelect,
}: {
  choices: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {choices.map((choice) => {
        const isSelected = choice.value === selected;
        return (
          <Pressable
            key={choice.value}
            accessibilityRole="radio"
            accessibilityLabel={choice.label}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(choice.value)}
            style={[styles.chip, isSelected && styles.chipSelected]}
          >
            <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>{choice.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.sm,
  },
  searchRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  search: {
    flex: 1,
    minHeight: touch.minSize,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    color: colors.ink,
    ...typography.body,
  },
  filterButton: {
    width: touch.minSize,
    height: touch.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
  },
  filterButtonActive: {
    backgroundColor: colors.primary,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 4,
    minWidth: 18,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: colors.hazard,
    borderRadius: 9,
    overflow: 'hidden',
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sheetTitle: {
    ...typography.screenTitle,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  group: {
    ...typography.meta,
    color: colors.muted,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: touch.minSize,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.field,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.meta,
    color: colors.ink,
  },
  chipTextSelected: {
    color: colors.onPrimary,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  action: {
    flex: 1,
  },
});
