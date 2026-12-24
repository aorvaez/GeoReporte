import {
  PHOTO_MAX_BYTES,
  PHOTO_MAX_EDGE_PX,
  PHOTO_QUALITY_STEPS,
  isPhotoWithinLimit,
  photoPathAfterSave,
  photoResizeTarget,
  photoStoragePath,
} from '../domain/photoRules';

describe('photoPathAfterSave', () => {
  const oldPath = 'r1/old.jpg';
  const newPath = 'r1/new.jpg';

  it('no cambia la ruta si se conserva la foto', () => {
    expect(photoPathAfterSave({ kind: 'keep' }, oldPath, null)).toBeUndefined();
  });

  it('usa la ruta nueva cuando se sube una foto', () => {
    expect(photoPathAfterSave({ kind: 'new', uri: 'file:///x.jpg' }, oldPath, newPath)).toBe(newPath);
    expect(photoPathAfterSave({ kind: 'new', uri: 'file:///x.jpg' }, null, newPath)).toBe(newPath);
  });

  it('quita la ruta si el autor quita la foto que tenía', () => {
    expect(photoPathAfterSave({ kind: 'none' }, oldPath, null)).toBeNull();
  });

  it('no envía nada si no había foto y no hay una nueva', () => {
    expect(photoPathAfterSave({ kind: 'none' }, null, null)).toBeUndefined();
  });
});

describe('photoStoragePath', () => {
  it('usa la carpeta del reporte y un nombre nuevo para cada foto', () => {
    expect(photoStoragePath('8f1c2a4e-0000-4000-8000-000000000001', 'b7d9e0aa-0000-4000-8000-000000000002')).toBe(
      '8f1c2a4e-0000-4000-8000-000000000001/b7d9e0aa-0000-4000-8000-000000000002.jpg',
    );
  });

  it('no incluye datos del autor', () => {
    const path = photoStoragePath('report-id', 'photo-id');
    expect(path).not.toMatch(/author|autor|user/i);
  });
});

describe('isPhotoWithinLimit', () => {
  it('acepta hasta 500 KB exactos y rechaza un byte más', () => {
    expect(PHOTO_MAX_BYTES).toBe(500 * 1024);
    expect(isPhotoWithinLimit(PHOTO_MAX_BYTES)).toBe(true);
    expect(isPhotoWithinLimit(PHOTO_MAX_BYTES + 1)).toBe(false);
  });

  it('rechaza tamaños que no son válidos', () => {
    expect(isPhotoWithinLimit(-1)).toBe(false);
    expect(isPhotoWithinLimit(Number.NaN)).toBe(false);
  });
});

describe('photoResizeTarget', () => {
  it('no agranda una foto que ya es pequeña', () => {
    expect(photoResizeTarget(800, 600)).toBeNull();
  });

  it('reduce el lado mayor a 1280 px y conserva la proporción', () => {
    expect(PHOTO_MAX_EDGE_PX).toBe(1280);
    expect(photoResizeTarget(4000, 3000)).toEqual({ width: 1280 });
    expect(photoResizeTarget(3000, 4000)).toEqual({ height: 1280 });
  });
});

describe('PHOTO_QUALITY_STEPS', () => {
  it('baja la calidad en cada paso y nunca sube', () => {
    const steps = [...PHOTO_QUALITY_STEPS];
    expect(steps.length).toBeGreaterThan(1);
    for (let i = 1; i < steps.length; i += 1) {
      expect(steps[i]).toBeLessThan(steps[i - 1]);
    }
    expect(steps.every((quality) => quality > 0 && quality <= 1)).toBe(true);
  });
});
