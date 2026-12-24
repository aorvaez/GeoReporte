import { runOutbox, type SyncHooks, type SyncRemote, type SyncStore } from '../sync/engine';
import { SyncFailure, type FailureKind, type OutboxOp, type ReportFields } from '../sync/syncRules';

const NOW = 1_000_000;

const fields: ReportFields = {
  title: 'Bache',
  description: 'Hueco junto al cruce',
  category: 'pothole',
  priority: 'medium',
  latitude: -33.04,
  longitude: -71.61,
  accuracyM: 8,
  address: null,
};

function op(overrides: Partial<OutboxOp>): OutboxOp {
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

type Script = Partial<Record<'createReport' | 'updateReport' | 'deleteReport' | 'uploadPhoto' | 'removePhoto', FailureKind[]>>;

function fakes(options: { online?: boolean; script?: Script; sessionRenewable?: boolean; ops: OutboxOp[] }) {
  const queue = new Map<OutboxOp['reportId'], OutboxOp>(options.ops.map((item) => [item.reportId, { ...item }]));
  const states = new Map<string, string>();
  const calls: string[] = [];
  const conflicts: string[] = [];
  const deletedFiles: string[] = [];
  const script = { ...options.script };

  function maybeFail(method: keyof Script) {
    const next = script[method]?.shift();
    calls.push(method);
    if (next) throw new SyncFailure(next, `${method} falló: ${next}`);
  }

  const store: SyncStore = {
    async listDue(now) {
      return [...queue.values()].filter((item) => item.nextAttemptAt <= now).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    },
    async save(item) {
      queue.set(item.reportId, { ...item });
    },
    async remove(reportId) {
      queue.delete(reportId);
    },
    async setReportState(reportId, state) {
      states.set(reportId, state);
    },
  };

  const remote: SyncRemote = {
    async createReport() {
      maybeFail('createReport');
    },
    async updateReport() {
      maybeFail('updateReport');
    },
    async deleteReport() {
      maybeFail('deleteReport');
    },
    async uploadPhoto() {
      maybeFail('uploadPhoto');
    },
    async removePhoto() {
      maybeFail('removePhoto');
    },
  };

  const hooks: SyncHooks = {
    now: () => NOW,
    isOnline: async () => options.online ?? true,
    newPhotoPath: (reportId) => `${reportId}/foto-nueva.jpg`,
    refreshSession: async () => options.sessionRenewable ?? false,
    onConflict: async (reportId) => {
      conflicts.push(reportId);
    },
    deleteLocalFile: async (uri) => {
      deletedFiles.push(uri);
    },
  };

  return { store, remote, hooks, queue, states, calls, conflicts, deletedFiles };
}

describe('runOutbox', () => {
  it('no envía nada sin conexión', async () => {
    const env = fakes({ online: false, ops: [op({})] });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });
    expect(outcome.synced).toBe(0);
    expect(env.calls).toEqual([]);
    expect(env.queue.has('r1')).toBe(true);
  });

  it('envía un reporte nuevo con foto y lo marca como sincronizado', async () => {
    const env = fakes({ ops: [op({ photoLocalUri: 'file:///foto.jpg' })] });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.synced).toBe(1);
    expect(env.calls).toEqual(['createReport', 'uploadPhoto', 'updateReport']);
    expect(env.queue.has('r1')).toBe(false);
    expect(env.states.get('r1')).toBe('synced');
  });

  it('no vuelve a crear el reporte si solo falló la subida de la foto', async () => {
    const env = fakes({ script: { uploadPhoto: ['network'] }, ops: [op({ photoLocalUri: 'file:///foto.jpg' })] });

    const first = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });
    expect(first.synced).toBe(0);
    expect(first.nextRetryAt).toBe(NOW + 2_000);
    expect(env.queue.get('r1')?.remoteCreated).toBe(true);

    // Forzado para no esperar la espera de 2 segundos.
    const second = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks, force: true });
    expect(second.synced).toBe(1);
    expect(env.calls.filter((call) => call === 'createReport')).toHaveLength(1);
  });

  it('después de enviar, borra la copia local de la foto', async () => {
    const env = fakes({ ops: [op({ photoLocalUri: 'file:///foto.jpg' })] });
    await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(env.deletedFiles).toEqual(['file:///foto.jpg']);
  });

  it('un corte de red detiene la cola y programa un reintento', async () => {
    const env = fakes({ script: { createReport: ['network'] }, ops: [op({})] });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.nextRetryAt).toBe(NOW + 2_000);
    expect(env.queue.get('r1')?.attempts).toBe(1);
    expect(env.queue.get('r1')?.lastError).toContain('createReport');
  });

  it('después de las 5 esperas de reintento, espera una nueva activación', async () => {
    // Cinco fallos ya tienen sus cinco esperas (2 a 32 s); el sexto deja de reintentar solo.
    const env = fakes({
      script: { createReport: ['server'] },
      ops: [op({ attempts: 5 })],
    });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks, force: true });

    expect(outcome.nextRetryAt).toBeNull();
    expect(env.queue.get('r1')?.attempts).toBe(6);
    expect(env.queue.get('r1')?.nextAttemptAt).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('un conflicto al editar descarta la operación y avisa al autor', async () => {
    const env = fakes({
      script: { updateReport: ['conflict'] },
      ops: [op({ kind: 'update', remoteCreated: true, fields: { title: 'Nuevo' } })],
    });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.failed).toBe(1);
    expect(env.queue.has('r1')).toBe(false);
    expect(env.conflicts).toEqual(['r1']);
  });

  it('renueva la sesión una vez si el servidor responde 401', async () => {
    const env = fakes({
      script: { updateReport: ['auth'] },
      sessionRenewable: true,
      ops: [op({ kind: 'update', remoteCreated: true, fields: { title: 'Nuevo' } })],
    });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.synced).toBe(1);
    expect(env.queue.has('r1')).toBe(false);
  });

  it('si la sesión no se puede renovar, se detiene sin borrar la cola', async () => {
    const env = fakes({
      script: { updateReport: ['auth'] },
      sessionRenewable: false,
      ops: [op({ kind: 'update', remoteCreated: true, fields: { title: 'Nuevo' } })],
    });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.stoppedForAuth).toBe(true);
    expect(env.queue.has('r1')).toBe(true);
  });

  it('un rechazo del servidor marca el reporte con error y no reintenta', async () => {
    const env = fakes({ script: { createReport: ['rejected'] }, ops: [op({})] });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.nextRetryAt).toBeNull();
    expect(env.states.get('r1')).toBe('error');
    expect(env.queue.has('r1')).toBe(true);
  });

  it('eliminar un reporte del servidor borra también su foto', async () => {
    const env = fakes({
      ops: [op({ kind: 'delete', remoteCreated: true, oldPhotoPath: 'r1/vieja.jpg' })],
    });
    await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(env.calls).toEqual(['deleteReport', 'removePhoto']);
    expect(env.queue.has('r1')).toBe(false);
  });

  it('quitar la foto la borra del servidor después de guardar', async () => {
    const env = fakes({
      ops: [op({ kind: 'update', remoteCreated: true, fields: {}, removePhoto: true, oldPhotoPath: 'r1/vieja.jpg' })],
    });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.synced).toBe(1);
    expect(env.calls).toEqual(['updateReport', 'removePhoto']);
  });

  it('sin forzar, no procesa operaciones que están esperando', async () => {
    const env = fakes({ ops: [op({ nextAttemptAt: Number.MAX_SAFE_INTEGER })] });
    const outcome = await runOutbox({ store: env.store, remote: env.remote, hooks: env.hooks });

    expect(outcome.synced).toBe(0);
    expect(env.calls).toEqual([]);
  });
});
