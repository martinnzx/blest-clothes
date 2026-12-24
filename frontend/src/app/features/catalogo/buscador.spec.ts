import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { Buscador } from './buscador';

describe('Buscador', () => {
  const deVerdad = document.createElement('input');
  const enfocar = () => deVerdad.focus();
  const provisorio = () => document.querySelector('body > input[aria-label="Buscar prendas"]');

  beforeEach(() => {
    document.body.append(deVerdad);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'prendas', children: [] },
          { path: 'otra', children: [] },
          { path: 'falla', loadComponent: () => Promise.reject(new Error('sin señal')) },
        ]),
      ],
    });
  });
  afterEach(() => {
    deVerdad.remove();
    provisorio()?.remove();
  });

  it('desde otra pantalla enfoca algo en el mismo toque, y después le pasa el foco al campo (CA-15)', () => {
    const buscador = TestBed.inject(Buscador);

    buscador.pedir(); // sin esperar: iOS solo abre el teclado en el mismo toque
    expect(document.activeElement).toBe(provisorio());
    expect(provisorio()).not.toBeNull();

    buscador.atender(enfocar);
    expect(document.activeElement).toBe(deVerdad);
    expect(provisorio()).toBeNull();
  });

  it('en el catálogo va directo al campo', () => {
    const buscador = TestBed.inject(Buscador);
    buscador.atender(enfocar);

    buscador.pedir();

    expect(document.activeElement).toBe(deVerdad);
    expect(provisorio()).toBeNull();
  });

  it('si se cierra el teclado antes de que abra el catálogo, no queda nada en la página', () => {
    TestBed.inject(Buscador).pedir();

    (document.activeElement as HTMLElement).blur();

    expect(provisorio()).toBeNull();
  });

  describe('lo que se escribe antes de que abra el catálogo', () => {
    function escribir(texto: string) {
      const campo = provisorio() as HTMLInputElement;
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
    }

    it('pasa al campo de verdad', () => {
      const buscador = TestBed.inject(Buscador);
      const recibir = vi.fn();
      buscador.pedir();
      escribir('vest');

      buscador.atender(recibir);

      expect(recibir).toHaveBeenCalledExactlyOnceWith('vest');
    });

    it('no se pierde si se cierra el teclado', () => {
      const buscador = TestBed.inject(Buscador);
      const recibir = vi.fn();
      buscador.pedir();
      escribir('vest');
      (document.activeElement as HTMLElement).blur();

      buscador.atender(recibir);

      expect(recibir).toHaveBeenCalledExactlyOnceWith('vest');
    });
  });

  describe('si el catálogo no se abre', () => {
    /** Como si se entrara al catálogo más tarde, por otro lado. */
    function entrarMasTarde() {
      const enfocarDespues = vi.fn();
      TestBed.inject(Buscador).atender(enfocarDespues);
      return enfocarDespues;
    }

    it('porque falló la descarga, no queda nada en la página ni el pedido anotado', async () => {
      TestBed.inject(Buscador).pedir();

      await TestBed.inject(Router)
        .navigateByUrl('/falla')
        .catch(() => undefined);

      expect(provisorio()).toBeNull();
      expect(entrarMasTarde()).not.toHaveBeenCalled();
    });

    it('porque se fue a otra pantalla, tampoco', async () => {
      TestBed.inject(Buscador).pedir();

      await TestBed.inject(Router).navigateByUrl('/otra');

      expect(provisorio()).toBeNull();
      expect(entrarMasTarde()).not.toHaveBeenCalled();
    });

    it('todavía: si "Buscar" reemplaza a otro cambio de pantalla en curso, el pedido sigue', async () => {
      const router = TestBed.inject(Router);
      const otro = router.navigateByUrl('/otra');
      TestBed.inject(Buscador).pedir();

      await Promise.all([otro, router.navigateByUrl('/prendas')]);

      expect(provisorio()).not.toBeNull();
      expect(entrarMasTarde()).toHaveBeenCalledOnce();
    });
  });
});
