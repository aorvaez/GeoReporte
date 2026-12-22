import type { NewReport, ReportEdit } from '../domain/report';
import { toInsertRow, toReport, toUpdateRow, type ReportRow } from '../services/reportMapper';

const row: ReportRow = {
  id: '3f2b1c9e-0000-4000-8000-000000000001',
  title: 'Bache en Av. Marina',
  description: 'Hueco de unos 40 cm junto al cruce.',
  category: 'pothole',
  priority: 'high',
  status: 'pending',
  latitude: -33.0472,
  longitude: -71.6127,
  accuracy_m: 8.5,
  address: 'Av. Marina 123, Viña del Mar',
  temperature_c: 21.4,
  weather_code: 3,
  photo_path: '3f2b1c9e-0000-4000-8000-000000000001/foto.jpg',
  rejection_reason: null,
  created_at: '2026-12-20T14:30:00.000Z',
  updated_at: '2026-12-20T14:31:00.000Z',
  is_mine: true,
};

describe('toReport', () => {
  it('convierte la fila del servidor a los nombres del dominio', () => {
    const report = toReport(row);

    expect(report.accuracyM).toBe(8.5);
    expect(report.temperatureC).toBe(21.4);
    expect(report.weatherCode).toBe(3);
    expect(report.photoPath).toBe(row.photo_path);
    expect(report.isMine).toBe(true);
    expect(report.createdAt).toBe(row.created_at);
  });

  it('no expone ningún dato del autor', () => {
    const report = toReport(row);

    expect(Object.keys(report)).not.toContain('author_id');
    expect(Object.keys(report)).not.toContain('authorId');
  });
});

describe('toInsertRow', () => {
  it('usa null para los datos opcionales que no se enviaron', () => {
    const input: NewReport = {
      id: row.id,
      title: 'Luminaria apagada',
      description: 'Sin luz desde ayer.',
      category: 'streetlight',
      priority: 'medium',
      latitude: -33.04,
      longitude: -71.61,
      createdAt: '2026-12-21T09:00:00.000Z',
    };

    const insert = toInsertRow(input);

    expect(insert.accuracy_m).toBeNull();
    expect(insert.address).toBeNull();
    expect(insert.photo_path).toBeNull();
    expect(insert.created_at).toBe(input.createdAt);
  });

  it('nunca envía estado, autor ni motivo de rechazo', () => {
    const insert = toInsertRow({
      id: row.id,
      title: 'x',
      description: 'y',
      category: 'dump',
      priority: 'low',
      latitude: 0,
      longitude: 0,
      createdAt: row.created_at,
    });

    expect(insert).not.toHaveProperty('status');
    expect(insert).not.toHaveProperty('author_id');
    expect(insert).not.toHaveProperty('rejection_reason');
  });
});

describe('toUpdateRow', () => {
  it('incluye solo los campos que cambiaron', () => {
    const edit: ReportEdit = { title: 'Bache más grande', priority: 'high' };

    expect(toUpdateRow(edit)).toEqual({ title: 'Bache más grande', priority: 'high' });
  });

  it('no permite cambiar el estado aunque llegue en el objeto', () => {
    const edit = { title: 'x', status: 'resolved' } as unknown as ReportEdit;

    expect(toUpdateRow(edit)).toEqual({ title: 'x' });
  });

  it('acepta null para borrar un dato opcional', () => {
    expect(toUpdateRow({ address: null })).toEqual({ address: null });
  });
});
