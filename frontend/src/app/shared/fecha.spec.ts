import { formatearFecha, hoyEnArgentina } from './fecha';

describe('fecha', () => {
  it('calcula hoy en Argentina aunque en UTC ya sea el día siguiente', () => {
    // 2026-12-22 01:00 UTC son las 22:00 del 21/12 en Argentina (UTC-3)
    expect(hoyEnArgentina(new Date('2026-12-22T01:00:00Z'))).toBe('2026-12-21');
    // 2026-12-22 03:00 UTC ya son las 00:00 del 22/12 en Argentina
    expect(hoyEnArgentina(new Date('2026-12-22T03:00:00Z'))).toBe('2026-12-22');
  });

  it('rellena mes y día con dos dígitos', () => {
    expect(hoyEnArgentina(new Date('2026-01-05T15:00:00Z'))).toBe('2026-01-05');
  });

  it('formatea una fecha ISO a dd/mm/aaaa sin desfasar por zona horaria', () => {
    expect(formatearFecha('2026-12-21')).toBe('21/12/2026');
    expect(formatearFecha('2026-01-05')).toBe('05/01/2026');
  });
});
