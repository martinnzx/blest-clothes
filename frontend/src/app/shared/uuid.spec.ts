import { generarUuid } from './uuid';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('generarUuid', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('devuelve un UUID v4', () => {
    expect(generarUuid()).toMatch(UUID_V4);
  });

  it('funciona sin crypto.randomUUID, como al entrar por HTTP desde la red local', () => {
    const original = globalThis.crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array<ArrayBuffer>) => original.getRandomValues(bytes),
    });

    const uno = generarUuid();
    const otro = generarUuid();

    expect(uno).toMatch(UUID_V4);
    expect(otro).toMatch(UUID_V4);
    expect(uno).not.toBe(otro);
  });
});
