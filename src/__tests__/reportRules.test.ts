import {
  canDelete,
  canEdit,
  categoryLabel,
  priorityLabel,
  statusLabel,
  validateDraft,
  type ReportDraft,
} from '../domain/reportRules';
import type { Report } from '../domain/report';

const validDraft: ReportDraft = {
  title: 'Bache en Av. Marina',
  description: 'Hueco junto al cruce.',
  category: 'pothole',
  priority: 'medium',
  address: null,
  location: { latitude: -33.0472, longitude: -71.6127, accuracyM: 8 },
  photo: { kind: 'none' },
};

const baseReport: Report = {
  id: 'r1',
  title: 't',
  description: 'd',
  category: 'dump',
  priority: 'low',
  status: 'pending',
  latitude: 0,
  longitude: 0,
  accuracyM: null,
  address: null,
  temperatureC: null,
  weatherCode: null,
  photoPath: null,
  rejectionReason: null,
  createdAt: '2026-12-20T10:00:00.000Z',
  updatedAt: '2026-12-20T10:00:00.000Z',
  isMine: true,
};

describe('validateDraft', () => {
  it('acepta un borrador completo', () => {
    expect(validateDraft(validDraft)).toEqual({});
  });

  it('exige título y descripción sin contar espacios', () => {
    const errors = validateDraft({ ...validDraft, title: '   ', description: '' });

    expect(errors.title).toBeDefined();
    expect(errors.description).toBeDefined();
  });

  it('limita el título a 80 caracteres y la descripción a 500', () => {
    const errors = validateDraft({
      ...validDraft,
      title: 'a'.repeat(81),
      description: 'b'.repeat(501),
    });

    expect(errors.title).toBeDefined();
    expect(errors.description).toBeDefined();
  });

  it('exige ubicación: nunca se piden coordenadas, pero sin ubicación no se envía', () => {
    expect(validateDraft({ ...validDraft, location: null }).location).toBeDefined();
  });

  it('rechaza coordenadas fuera de rango', () => {
    const errors = validateDraft({
      ...validDraft,
      location: { latitude: 95, longitude: -71, accuracyM: null },
    });

    expect(errors.location).toBeDefined();
  });
});

describe('canEdit y canDelete', () => {
  it('el autor puede editar y eliminar su reporte mientras esté pendiente', () => {
    expect(canEdit(baseReport)).toBe(true);
    expect(canDelete(baseReport)).toBe(true);
  });

  it('nadie puede editar un reporte que ya no está pendiente', () => {
    const report = { ...baseReport, status: 'in_review' as const };

    expect(canEdit(report)).toBe(false);
    expect(canDelete(report)).toBe(false);
  });

  it('no se puede editar ni eliminar un reporte ajeno', () => {
    const report = { ...baseReport, isMine: false };

    expect(canEdit(report)).toBe(false);
    expect(canDelete(report)).toBe(false);
  });
});

describe('etiquetas en español', () => {
  it('traduce categorías, prioridades y estados', () => {
    expect(categoryLabel('water_leak')).toBe('Fuga de agua');
    expect(priorityLabel('high')).toBe('Alta');
    expect(statusLabel('in_progress')).toBe('En proceso');
  });
});
