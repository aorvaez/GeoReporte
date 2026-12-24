import { queueChange, retryDelayMs, classifyFailure, SyncFailure, type OutboxOp } from '../sync/syncRules';

const fields = {
  title: 'Bache',
  description: 'Hueco junto al cruce',
  category: 'pothole' as const,
  priority: 'medium' as const,
  latitude: -33.04,
  longitude: -71.61,
  accuracyM: 8,
  address: null,
};

function opOf(overrides: Partial<OutboxOp>): OutboxOp {
  return {
    reportId: 'r1',
    kind: 'create',
    fields,
    photoLocalUri: null,
    removePhoto: false,
    oldPhotoPath: null,
    photoPath: null,
    photoDone: false,
    remoteCreated: false,
    attempts: 0,
    nextAttemptAt: 0,
    lastError: null,
    createdAt: '2026-12-24T10:00:00.000Z',
    ...overrides,
  };
}

describe('retryDelayMs', () => {
  it('espera 2, 4, 8, 16 y 32 segundos', () => {
    expect([1, 2, 3, 4, 5].map(retryDelayMs)).toEqual([2000, 4000, 8000, 16000, 32000]);
  });

  it('después de 5 intentos deja de reintentar hasta la próxima activación', () => {
    expect(retryDelayMs(6)).toBeNull();
  });
});

describe('classifyFailure', () => {
  it.each([
    ['network', 'retry'],
    ['timeout', 'retry'],
    ['server', 'retry'],
    ['rate_limited', 'retry'],
    ['auth', 'auth'],
    ['conflict', 'conflict'],
    ['rejected', 'fatal'],
  ] as const)('%s se trata como %s', (kind, expected) => {
    expect(classifyFailure(new SyncFailure(kind, 'x'))).toBe(expected);
  });

  it('un error desconocido se reintenta para no perder datos', () => {
    expect(classifyFailure(new Error('algo raro'))).toBe('retry');
  });
});

describe('queueChange', () => {
  it('un reporte nuevo queda como crear, sin enviar', () => {
    const { op } = queueChange('r1', null, {
      kind: 'create',
      fields,
      photoLocalUri: null,
      createdAt: '2026-12-24T10:00:00.000Z',
    });
    expect(op?.kind).toBe('create');
    expect(op?.remoteCreated).toBe(false);
  });

  it('editar un reporte aún no enviado cambia su misma operación de crear', () => {
    const { op } = queueChange('r1', opOf({}), {
      kind: 'update',
      fields: { title: 'Bache grande' },
      oldPhotoPath: null,
    });
    expect(op?.kind).toBe('create');
    expect(op?.fields.title).toBe('Bache grande');
    expect(op?.fields.description).toBe('Hueco junto al cruce');
  });

  it('eliminar un reporte que nunca se envió descarta la operación', () => {
    const { op } = queueChange('r1', opOf({}), { kind: 'delete' });
    expect(op).toBeNull();
  });

  it('eliminar un reporte que ya existe en el servidor deja una operación de borrar', () => {
    const { op } = queueChange('r1', opOf({ remoteCreated: true }), { kind: 'delete' });
    expect(op?.kind).toBe('delete');
  });

  it('dos ediciones seguidas dejan una sola operación con los últimos valores', () => {
    const first = queueChange('r1', null, { kind: 'update', fields: { title: 'A' }, oldPhotoPath: null }).op;
    const second = queueChange('r1', first, { kind: 'update', fields: { title: 'B' }, oldPhotoPath: null }).op;
    expect(second?.kind).toBe('update');
    expect(second?.fields.title).toBe('B');
  });

  it('una foto nueva en edición queda pendiente de subir', () => {
    const { op } = queueChange('r1', null, {
      kind: 'update',
      fields: {},
      photoLocalUri: 'file:///foto.jpg',
      oldPhotoPath: 'r1/viejo.jpg',
    });
    expect(op?.photoLocalUri).toBe('file:///foto.jpg');
    expect(op?.photoDone).toBe(false);
    expect(op?.oldPhotoPath).toBe('r1/viejo.jpg');
  });

  it('quitar la foto en edición deja la marca de quitarla', () => {
    const { op } = queueChange('r1', null, {
      kind: 'update',
      fields: {},
      removePhoto: true,
      oldPhotoPath: 'r1/viejo.jpg',
    });
    expect(op?.removePhoto).toBe(true);
    expect(op?.photoLocalUri).toBeNull();
  });

  it('eliminar después de editar deja solo la operación de borrar', () => {
    const edited = queueChange('r1', opOf({ kind: 'update', remoteCreated: true }), {
      kind: 'update',
      fields: { title: 'X' },
      oldPhotoPath: null,
    }).op;
    const { op } = queueChange('r1', edited, { kind: 'delete' });
    expect(op?.kind).toBe('delete');
    expect(op?.photoLocalUri).toBeNull();
  });
});
