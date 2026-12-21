import {
  DatosMensaje,
  MENSAJE_GENERAL,
  NUMERO_WHATSAPP,
  linkWhatsApp,
  mensajePrenda,
} from './whatsapp';

describe('WhatsApp: mensajes y links', () => {
  const base: DatosMensaje = {
    nombre: 'Top morley',
    precio: 18000,
    url: 'https://blest.com.ar/prendas/12',
    sinStock: false,
    talle: null,
    color: null,
  };

  it('con stock, talle y color elegidos arma el mensaje completo', () => {
    expect(mensajePrenda({ ...base, talle: 'M', color: 'Negro' })).toBe(
      [
        '¡Hola! Me interesa esta prenda:',
        '*Top morley* - $ 18.000',
        'Talle: M · Color: Negro',
        'https://blest.com.ar/prendas/12',
      ].join('\n'),
    );
  });

  it('con stock y sin elegir talle ni color pregunta por ambos', () => {
    expect(mensajePrenda(base)).toBe(
      [
        '¡Hola! Me interesa esta prenda:',
        '*Top morley* - $ 18.000',
        '¿Qué talles y colores tienen?',
        'https://blest.com.ar/prendas/12',
      ].join('\n'),
    );
  });

  it('con stock y solo el talle elegido pregunta por los colores', () => {
    expect(mensajePrenda({ ...base, talle: 'M' })).toBe(
      [
        '¡Hola! Me interesa esta prenda:',
        '*Top morley* - $ 18.000',
        'Talle: M',
        '¿En qué colores la tienen?',
        'https://blest.com.ar/prendas/12',
      ].join('\n'),
    );
  });

  it('con stock y solo el color elegido pregunta por los talles', () => {
    expect(mensajePrenda({ ...base, color: 'Negro' })).toBe(
      [
        '¡Hola! Me interesa esta prenda:',
        '*Top morley* - $ 18.000',
        'Color: Negro',
        '¿En qué talles la tienen?',
        'https://blest.com.ar/prendas/12',
      ].join('\n'),
    );
  });

  it('sin stock pregunta si vuelve a entrar, sin precio, e ignora talle y color', () => {
    expect(mensajePrenda({ ...base, sinStock: true, talle: 'M', color: 'Negro' })).toBe(
      [
        '¡Hola! Vi esta prenda sin stock:',
        '*Top morley*',
        '¿Va a volver a entrar?',
        'https://blest.com.ar/prendas/12',
      ].join('\n'),
    );
  });

  it('tiene el mensaje general esperado', () => {
    expect(MENSAJE_GENERAL).toBe('¡Hola! Tengo una consulta.');
  });

  it('arma el link a wa.me codificando espacios, saltos de línea y caracteres especiales', () => {
    const mensaje = mensajePrenda({
      ...base,
      nombre: 'Vestido satén',
      talle: 'M',
      color: 'Bordó',
    });
    const prefijo = `https://wa.me/${NUMERO_WHATSAPP}?text=`;
    const link = linkWhatsApp(mensaje);

    expect(link.startsWith(prefijo)).toBe(true);
    expect(link).not.toMatch(/[\s\n]/);
    expect(decodeURIComponent(link.slice(prefijo.length))).toBe(mensaje);
  });

  it('el número de WhatsApp tiene solo dígitos', () => {
    expect(NUMERO_WHATSAPP).toMatch(/^\d+$/);
  });
});
