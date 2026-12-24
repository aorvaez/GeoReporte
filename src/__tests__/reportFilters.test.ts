import { EMPTY_FILTER, barRatio, buildFilterSql, hasActiveFilter, summarizeReports } from '../domain/reportFilters';

describe('buildFilterSql', () => {
  it('sin filtros no agrega condiciones', () => {
    expect(buildFilterSql(EMPTY_FILTER)).toEqual({ where: '', params: [] });
    expect(hasActiveFilter(EMPTY_FILTER)).toBe(false);
  });

  it('busca en el título sin distinguir mayúsculas y escapa % y _', () => {
    const result = buildFilterSql({ ...EMPTY_FILTER, text: '50%_bache' });
    expect(result.where).toBe("WHERE title LIKE ? ESCAPE '\\'");
    expect(result.params).toEqual(['%50\\%\\_bache%']);
  });

  it('combina estado, categoría, mis reportes y pendientes', () => {
    const result = buildFilterSql({
      text: '',
      status: 'in_review',
      category: 'pothole',
      mineOnly: true,
      pendingOnly: false,
    });
    expect(result.where).toBe('WHERE status = ? AND category = ? AND is_mine = 1');
    expect(result.params).toEqual(['in_review', 'pothole']);
  });

  it('"Pendientes" filtra por estado pendiente', () => {
    const result = buildFilterSql({ ...EMPTY_FILTER, pendingOnly: true });
    expect(result.where).toBe("WHERE status = 'pending'");
    expect(result.params).toEqual([]);
  });
});

describe('summarizeReports', () => {
  it('cuenta total, por estado y por categoría, incluidos los que tienen cero', () => {
    const summary = summarizeReports([
      { status: 'pending', category: 'pothole' },
      { status: 'pending', category: 'dump' },
      { status: 'resolved', category: 'pothole' },
    ]);
    expect(summary.total).toBe(3);
    expect(summary.byStatus.pending).toBe(2);
    expect(summary.byStatus.rejected).toBe(0);
    expect(summary.byCategory.pothole).toBe(2);
    expect(summary.byCategory.streetlight).toBe(0);
  });

  it('sin reportes todo queda en cero', () => {
    const summary = summarizeReports([]);
    expect(summary.total).toBe(0);
    expect(summary.byCategory.water_leak).toBe(0);
  });
});

describe('barRatio', () => {
  it('escala respecto al mayor valor y nunca supera 1', () => {
    expect(barRatio(2, 4)).toBe(0.5);
    expect(barRatio(4, 4)).toBe(1);
  });

  it('si el máximo es cero, la barra queda vacía', () => {
    expect(barRatio(0, 0)).toBe(0);
  });
});
