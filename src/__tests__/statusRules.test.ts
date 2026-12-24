import { canChangePriority, canChangeStatus } from '../domain/permissions';
import { isAllowedTransition, nextStatuses, validateRejectionReason } from '../domain/statusRules';
import { STATUSES } from '../domain/report';

describe('isAllowedTransition', () => {
  it.each([
    ['pending', 'in_review'],
    ['pending', 'rejected'],
    ['in_review', 'in_progress'],
    ['in_review', 'rejected'],
    ['in_progress', 'resolved'],
  ] as const)('permite de %s a %s', (from, to) => {
    expect(isAllowedTransition(from, to)).toBe(true);
  });

  it.each([
    ['pending', 'in_progress'],
    ['pending', 'resolved'],
    ['in_review', 'pending'],
    ['in_progress', 'rejected'],
    ['resolved', 'pending'],
    ['rejected', 'pending'],
    ['rejected', 'in_review'],
  ] as const)('rechaza de %s a %s', (from, to) => {
    expect(isAllowedTransition(from, to)).toBe(false);
  });

  it('no permite quedarse en el mismo estado', () => {
    for (const status of STATUSES) {
      expect(isAllowedTransition(status, status)).toBe(false);
    }
  });
});

describe('nextStatuses', () => {
  it('ofrece solo los estados del diagrama', () => {
    expect(nextStatuses('pending')).toEqual(['in_review', 'rejected']);
    expect(nextStatuses('in_progress')).toEqual(['resolved']);
  });

  it('no ofrece nada desde los estados finales', () => {
    expect(nextStatuses('resolved')).toEqual([]);
    expect(nextStatuses('rejected')).toEqual([]);
  });
});

describe('validateRejectionReason', () => {
  it('exige escribir un motivo sin contar espacios', () => {
    expect(validateRejectionReason('   ')).toBeTruthy();
  });

  it('acepta un motivo de hasta 500 caracteres', () => {
    expect(validateRejectionReason('Duplicado de otro reporte.')).toBeNull();
    expect(validateRejectionReason('a'.repeat(500))).toBeNull();
  });

  it('rechaza un motivo de más de 500 caracteres', () => {
    expect(validateRejectionReason('a'.repeat(501))).toBeTruthy();
  });
});

describe('permisos por rol', () => {
  it('solo el inspector cambia el estado y la prioridad', () => {
    expect(canChangeStatus('inspector')).toBe(true);
    expect(canChangePriority('inspector')).toBe(true);
    expect(canChangeStatus('resident')).toBe(false);
    expect(canChangePriority('resident')).toBe(false);
  });
});
