import { parseCandidates } from '../domain/geocodingRules';

describe('parseCandidates', () => {
  it('convierte coordenadas en texto a números y conserva el nombre legible', () => {
    const result = parseCandidates([
      { display_name: 'Av. Marina 123, Viña del Mar', lat: '-33.0242', lon: '-71.5518' },
    ]);

    expect(result).toEqual([
      { displayName: 'Av. Marina 123, Viña del Mar', latitude: -33.0242, longitude: -71.5518 },
    ]);
  });

  it('descarta resultados sin coordenadas válidas', () => {
    const result = parseCandidates([{ display_name: 'Algo', lat: 'x', lon: '1' }]);

    expect(result).toEqual([]);
  });
});
