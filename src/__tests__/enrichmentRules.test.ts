import { addressFromParts, hourKeyUtc, pickHourlyWeather, weatherLabel } from '../domain/enrichmentRules';

describe('addressFromParts', () => {
  it('arma calle, número y comuna', () => {
    expect(
      addressFromParts({ road: 'Avenida Argentina', house_number: '1234', city: 'Valparaíso' }),
    ).toBe('Avenida Argentina 1234, Valparaíso');
  });

  it('usa la comuna aunque no haya número', () => {
    expect(addressFromParts({ road: 'Calle Blanco', municipality: 'Viña del Mar' })).toBe('Calle Blanco, Viña del Mar');
  });

  it('usa town o village si no hay city', () => {
    expect(addressFromParts({ village: 'Quilpué' })).toBe('Quilpué');
  });

  it('devuelve null si no hay ni calle ni comuna', () => {
    expect(addressFromParts({})).toBeNull();
    expect(addressFromParts({ country: 'Chile' })).toBeNull();
  });
});

describe('hourKeyUtc', () => {
  it('redondea a la hora en que se registró el reporte, en UTC', () => {
    expect(hourKeyUtc('2026-12-24T10:37:12.000Z')).toBe('2026-12-24T10:00');
  });
});

describe('weatherLabel', () => {
  it.each([
    [0, 'Despejado'],
    [2, 'Parcialmente nublado'],
    [61, 'Lluvia leve'],
    [95, 'Tormenta'],
  ])('código %i es %s', (code, label) => {
    expect(weatherLabel(code)).toBe(label);
  });

  it('un código desconocido se muestra como no disponible', () => {
    expect(weatherLabel(123)).toBe('Condición desconocida');
  });
});

describe('pickHourlyWeather', () => {
  const hourly = {
    time: ['2026-12-24T09:00', '2026-12-24T10:00', '2026-12-24T11:00'],
    temperature_2m: [14.2, 15.8, 16.1],
    weather_code: [3, 61, 2],
  };

  it('toma la temperatura y el código de la hora del reporte', () => {
    expect(pickHourlyWeather(hourly, '2026-12-24T10:00')).toEqual({ temperatureC: 15.8, weatherCode: 61 });
  });

  it('devuelve null si la hora no está en el pronóstico', () => {
    expect(pickHourlyWeather(hourly, '2026-12-24T12:00')).toBeNull();
  });

  it('devuelve null si falta la temperatura o el código de esa hora', () => {
    const partial = { time: ['2026-12-24T10:00'], temperature_2m: [null], weather_code: [61] };
    expect(pickHourlyWeather(partial, '2026-12-24T10:00')).toBeNull();
  });
});
