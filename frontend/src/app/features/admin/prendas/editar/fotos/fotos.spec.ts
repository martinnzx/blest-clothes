import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { prendaDePrueba } from '../../../../../../testing/prenda-de-prueba';
import { Foto, PrendaDetalle } from '../../prendas-api';
import { AchicarImagen, NO_SE_PUDO_LEER } from './achicar-imagen';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../../shared/ui/confirmacion';
import { Fotos } from './fotos';

describe('Fotos', () => {
  let fixture: ComponentFixture<Fotos>;
  let backend: HttpTestingController;
  let avisada: PrendaDetalle | undefined;
  const achicar = vi.fn<(archivo: Blob) => Promise<Blob>>();

  const foto = (id: number, orden = id): Foto => ({
    id,
    orden,
    url: `/api/public/fotos/f${id}.jpg`,
    urlMiniatura: `/api/public/fotos/f${id}-min.jpg`,
  });

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();
  /** Deja correr las promesas pendientes (el achicado es asíncrono). */
  const promesas = () => new Promise((r) => setTimeout(r));
  async function responder(respuesta: boolean) {
    TestBed.inject(Confirmacion).responder(respuesta);
    await promesas();
  }
  const conflicto = (detail: string, status = 409) =>
    [{ detail }, { status, statusText: 'Error' }] as const;

  async function abrir(prenda: PrendaDetalle) {
    fixture = TestBed.createComponent(Fotos);
    fixture.componentRef.setInput('prenda', prenda);
    avisada = undefined;
    fixture.componentInstance.cambio.subscribe((p) => {
      avisada = p;
      fixture.componentRef.setInput('prenda', p);
    });
    await estable();
  }

  /** Simula que la dueña eligió una foto en el selector del celular. */
  async function elegirFoto() {
    const input = pantalla().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', {
      value: [new File(['foto'], 'IMG_0001.HEIC')],
      configurable: true,
    });
    input.dispatchEvent(new Event('change'));
    await promesas();
    await estable();
  }

  beforeEach(() => {
    achicar.mockReset().mockResolvedValue(new Blob(['jpeg'], { type: 'image/jpeg' }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AchicarImagen, useValue: { achicar } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('el selector acepta fotos de la cámara o la galería (CA-17)', async () => {
    await abrir(prendaDePrueba());

    expect(pantalla().querySelector('input[type=file]')!.getAttribute('accept')).toBe('image/*');
    expect(pantalla().querySelector('input[type=file]')!.hasAttribute('capture')).toBe(false);
  });

  it('achica la foto, muestra "Subiendo…" y la suma al final (CA-17)', async () => {
    await abrir(prendaDePrueba({ fotos: [foto(1)] }));

    await elegirFoto();
    expect(achicar).toHaveBeenCalled();
    expect(texto()).toContain('Subiendo…');

    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/fotos' });
    expect((pedido.request.body as FormData).get('archivo')).toBeInstanceOf(Blob);
    pedido.flush(foto(2));
    await estable();

    expect(texto()).not.toContain('Subiendo…');
    expect(avisada!.fotos.map((f) => f.id)).toEqual([1, 2]);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Foto subida');
    expect(pantalla().querySelectorAll('img')[1].getAttribute('src')).toBe(
      '/api/public/fotos/f2-min.jpg',
    );
  });

  it('la primera foto se marca como portada', async () => {
    await abrir(prendaDePrueba({ fotos: [foto(1), foto(2)] }));

    const [primera, segunda] = [...pantalla().querySelectorAll('li')];
    expect(primera.textContent).toContain('Portada');
    expect(segunda.textContent).not.toContain('Portada');
  });

  it('si el navegador no puede leer la foto, lo dice y no sube nada (CA-18)', async () => {
    achicar.mockRejectedValue(new Error('no se pudo'));
    await abrir(prendaDePrueba());

    await elegirFoto();

    expect(texto()).toContain(NO_SE_PUDO_LEER);
  });

  it('si el backend la rechaza, muestra su mensaje (CA-18)', async () => {
    await abrir(prendaDePrueba());

    await elegirFoto();
    backend
      .expectOne('/api/admin/prendas/7/fotos')
      .flush(...conflicto('El archivo es demasiado pesado.', 413));
    await estable();

    expect(texto()).toContain('El archivo es demasiado pesado.');
  });

  it('con 8 fotos no ofrece agregar otra y lo explica (CA-19)', async () => {
    await abrir(prendaDePrueba({ fotos: [1, 2, 3, 4, 5, 6, 7, 8].map((id) => foto(id)) }));

    expect(pantalla().querySelector('input[type=file]')).toBeNull();
    expect(texto()).toContain('Llegaste al máximo de 8 fotos');
  });

  it('mover una foto manda el orden nuevo, y la primera pasa a ser la portada (CA-20)', async () => {
    await abrir(prendaDePrueba({ fotos: [foto(1), foto(2)] }));

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Mover la foto 2 antes"]')!.click();
    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/fotos/orden' });
    expect(pedido.request.body).toEqual({ ids: [2, 1] });
    pedido.flush([foto(2, 1), foto(1, 2)]);
    await estable();

    expect(avisada!.fotos.map((f) => f.id)).toEqual([2, 1]);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Orden guardado');
    expect(pantalla().querySelector('li')!.querySelector('img')!.getAttribute('src')).toBe(
      '/api/public/fotos/f2-min.jpg',
    );
  });

  it('borra una foto después de confirmar y renumera las que quedan (CA-21)', async () => {
    await abrir(prendaDePrueba({ fotos: [foto(1), foto(2)] }));

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Borrar la foto 1"]')!.click();
    await responder(false);
    backend.expectNone('/api/admin/prendas/7/fotos/1');

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Borrar la foto 1"]')!.click();
    expect(TestBed.inject(Confirmacion).pregunta()?.titulo).toBe('¿Borrar la foto 1?');
    await responder(true);
    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7/fotos/1' }).flush(null);
    await estable();

    expect(avisada!.fotos).toEqual([foto(2, 1)]);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Foto borrada');
  });

  it('la última foto de una prenda activa no se borra: muestra el porqué (CA-25)', async () => {
    await abrir(prendaDePrueba({ activa: true, fotos: [foto(1)] }));

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Borrar la foto 1"]')!.click();
    await responder(true);
    backend
      .expectOne('/api/admin/prendas/7/fotos/1')
      .flush(...conflicto('Es la última foto de una prenda activa. Desactivá la prenda primero.'));
    await estable();

    expect(texto()).toContain('Desactivá la prenda primero');
  });

  it('mientras sube una foto no se puede mover ni borrar otra (hallazgo del code review)', async () => {
    await abrir(prendaDePrueba({ fotos: [foto(1), foto(2)] }));

    await elegirFoto();
    const botones = [...pantalla().querySelectorAll<HTMLButtonElement>('li button')];
    expect(botones.every((b) => b.disabled)).toBe(true);

    backend.expectOne('/api/admin/prendas/7/fotos').flush(foto(3));
    await estable();
    expect(
      pantalla().querySelector<HTMLButtonElement>('[aria-label="Mover la foto 2 antes"]')!.disabled,
    ).toBe(false);
  });
});
