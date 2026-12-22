import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { prendaDePrueba } from '../../../../../../testing/prenda-de-prueba';
import { PrendaDetalle, Variante } from '../../prendas-api';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Variantes } from './variantes';

describe('Variantes', () => {
  let fixture: ComponentFixture<Variantes>;
  let backend: HttpTestingController;
  /** La última prenda que el componente le pasó al padre. */
  let avisada: PrendaDetalle | undefined;

  const negro = { id: 1, nombre: 'Negro', hex: '#000000' };
  const blanco = { id: 2, nombre: 'Blanco', hex: '#FFFFFF' };
  const s = { id: 1, nombre: 'S' };
  const m = { id: 2, nombre: 'M' };
  const sNegro: Variante = { id: 10, talle: s, color: negro, stock: 3 };

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();
  const boton = (dentro: Element, etiqueta: string) =>
    [...dentro.querySelectorAll('button')].find((b) => b.textContent?.trim() === etiqueta)!;
  const conflicto = (detail: string) =>
    [{ detail }, { status: 409, statusText: 'Conflict' }] as const;

  async function abrir(prenda: PrendaDetalle) {
    fixture = TestBed.createComponent(Variantes);
    fixture.componentRef.setInput('prenda', prenda);
    avisada = undefined;
    fixture.componentInstance.cambio.subscribe((p) => {
      avisada = p;
      fixture.componentRef.setInput('prenda', p); // lo que hace el padre
    });
    await estable();
    backend.expectOne('/api/admin/talles').flush([
      { id: 1, nombre: 'S', orden: 1, cantidadVariantes: 1 },
      { id: 2, nombre: 'M', orden: 2, cantidadVariantes: 0 },
    ]);
    backend.expectOne('/api/admin/colores').flush([
      { ...blanco, cantidadVariantes: 0 },
      { ...negro, cantidadVariantes: 1 },
    ]);
    await estable();
  }

  function elegir(etiqueta: string, valor: string) {
    const select = pantalla().querySelector<HTMLSelectElement>(`select[aria-label="${etiqueta}"]`)!;
    select.value = valor;
    select.dispatchEvent(new Event('change'));
  }

  function escribir(selector: string, valor: string) {
    const input = pantalla().querySelector<HTMLInputElement>(selector)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  async function agregar(talle: string, color: string, stock: string) {
    elegir('Talle', talle);
    elegir('Color', color);
    escribir('[aria-label="Stock de la variante nueva"]', stock);
    await estable();
    pantalla().querySelector('form')!.dispatchEvent(new Event('submit'));
    await estable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('agrega una variante y la ubica por el orden del talle (CA-12)', async () => {
    await abrir(prendaDePrueba({ variantes: [{ id: 11, talle: m, color: negro, stock: 1 }] }));

    await agregar('1', '2', '5');
    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/variantes' });
    expect(pedido.request.body).toEqual({ talleId: 1, colorId: 2, stock: 5 });
    pedido.flush({ id: 12, talle: s, color: blanco, stock: 5 });
    await estable();

    expect(avisada!.variantes.map((v) => v.id)).toEqual([12, 11]); // S antes que M
    expect(TestBed.inject(Avisos).mensaje()).toBe('Variante agregada');
    expect(pantalla().querySelectorAll('li')[0].textContent).toContain('S · Blanco');
  });

  it('una combinación repetida muestra el mensaje del backend (CA-13)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));

    await agregar('1', '1', '2');
    backend
      .expectOne('/api/admin/prendas/7/variantes')
      .flush(...conflicto('Esa combinación de talle y color ya existe'));
    await estable();

    expect(texto()).toContain('Esa combinación de talle y color ya existe');
  });

  it('sin talle o con un stock negativo o con decimales no manda nada (CA-14)', async () => {
    await abrir(prendaDePrueba());

    await agregar('', '1', '2');
    expect(texto()).toContain('Elegí el talle y el color');

    await agregar('1', '1', '-1');
    expect(texto()).toContain('El stock tiene que ser un número entero, de 0 en adelante');

    await agregar('1', '1', '2.5');
    expect(texto()).toContain('El stock tiene que ser un número entero, de 0 en adelante');
  });

  it('cambia el stock de una fila: "Guardar" aparece solo si cambió (CA-14)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    const fila = () => pantalla().querySelector('li')!;
    expect(boton(fila(), 'Guardar')).toBeUndefined();

    escribir('[aria-label="Stock de S Negro"]', '0');
    await estable();
    boton(fila(), 'Guardar').click();
    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' });
    expect(pedido.request.body).toEqual({ stock: 0, stockAnterior: 3 });
    pedido.flush({ ...sNegro, stock: 0 });
    await estable();

    expect(avisada!.variantes[0].stock).toBe(0);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Stock guardado');
    expect(boton(fila(), 'Guardar')).toBeUndefined();
  });

  it('un stock inválido se marca en la fila', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));

    escribir('[aria-label="Stock de S Negro"]', '-3');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    await estable();

    expect(pantalla().querySelector('li')!.textContent).toContain(
      'El stock tiene que ser un número entero',
    );
  });

  it('quita una variante después de confirmar (CA-16)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    boton(pantalla().querySelector('li')!, 'Quitar').click();
    expect(confirmar).toHaveBeenCalledWith('¿Quitar la variante S · Negro?');
    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7/variantes/10' }).flush(null);
    await estable();

    expect(avisada!.variantes).toEqual([]);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Variante quitada');
    confirmar.mockRestore();
  });

  it('la última variante de una prenda activa no se quita: el porqué aparece en la fila (CA-25)', async () => {
    await abrir(prendaDePrueba({ activa: true, variantes: [sNegro] }));
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);

    boton(pantalla().querySelector('li')!, 'Quitar').click();
    backend
      .expectOne('/api/admin/prendas/7/variantes/10')
      .flush(
        ...conflicto('Es la última variante de una prenda activa. Desactivá la prenda primero.'),
      );
    await estable();

    expect(pantalla().querySelector('li')!.textContent).toContain('Desactivá la prenda primero');
    confirmar.mockRestore();
  });

  it('"Agregar nuevo" crea el talle sin salir de la prenda y lo deja elegido (CA-15)', async () => {
    await abrir(prendaDePrueba());

    elegir('Talle', 'nuevo');
    await estable();
    escribir('[aria-label="Nombre del talle nuevo"]', 'XXL');
    await estable();
    boton(pantalla(), 'Crear').click();
    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/talles' });
    expect(pedido.request.body).toEqual({ nombre: 'XXL' });
    pedido.flush({ id: 30, nombre: 'XXL', orden: 3, cantidadVariantes: 0 });
    await estable();

    const talle = pantalla().querySelector<HTMLSelectElement>('select[aria-label="Talle"]')!;
    expect(talle.selectedOptions[0].textContent?.trim()).toBe('XXL');
    expect(pantalla().querySelector('[aria-label="Nombre del talle nuevo"]')).toBeNull();
  });

  it('"Agregar nuevo" también crea colores, con su muestra (CA-15)', async () => {
    await abrir(prendaDePrueba());

    elegir('Color', 'nuevo');
    await estable();
    escribir('[aria-label="Nombre del color nuevo"]', 'Celeste');
    escribir('[aria-label="Muestra del color nuevo"]', '#87ceeb');
    await estable();
    boton(pantalla(), 'Crear').click();
    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/colores' });
    expect(pedido.request.body).toEqual({ nombre: 'Celeste', hex: '#87CEEB' });
    pedido.flush({ id: 40, nombre: 'Celeste', hex: '#87CEEB', cantidadVariantes: 0 });
    await estable();

    const color = pantalla().querySelector<HTMLSelectElement>('select[aria-label="Color"]')!;
    expect(color.selectedOptions[0].textContent?.trim()).toBe('Celeste');
  });

  it('el stock se guarda solo al salir del campo, sin tocar "Guardar" (hallazgo del code review)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    const campo = pantalla().querySelector<HTMLInputElement>('[aria-label="Stock de S Negro"]')!;

    escribir('[aria-label="Stock de S Negro"]', '7');
    campo.dispatchEvent(new Event('change')); // lo que hace el navegador al salir del campo
    await estable();
    // Si después toca "Guardar" (que también dispara el change), no sale un segundo pedido
    boton(pantalla().querySelector('li')!, 'Guardar')?.click();

    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' });
    expect(pedido.request.body).toEqual({ stock: 7, stockAnterior: 3 });
    pedido.flush({ ...sNegro, stock: 7 });
    await estable();

    expect(avisada!.variantes[0].stock).toBe(7);
  });

  it('salir del campo sin cambiar nada no manda nada', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));

    pantalla().querySelector('[aria-label="Stock de S Negro"]')!.dispatchEvent(new Event('change'));

    backend.expectNone('/api/admin/prendas/7/variantes/10');
  });

  it('si el stock cambió mientras tanto (una venta), lo dice y muestra el actual sin pisarlo', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] })); // muestra 3
    escribir('[aria-label="Stock de S Negro"]', '8');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush(...conflicto('El stock cambió mientras tanto: ahora es 1.'));
    backend
      .expectOne('/api/admin/prendas/7')
      .flush(prendaDePrueba({ variantes: [{ ...sNegro, stock: 1 }] }));
    await estable();

    expect(avisada!.variantes[0].stock).toBe(1);
    expect(texto()).toContain('ahora es 1');
    expect(pantalla().querySelector('li [role="status"]')).toBeNull(); // no pregunta si fue una venta
  });

  // ---- Aviso al bajar el stock a mano (CA-27) ----

  it('bajar el stock muestra el aviso con el número anterior y link a Nueva venta, y desaparece al volver a escribir', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] })); // stock 3

    escribir('[aria-label="Stock de S Negro"]', '2');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush({ ...sNegro, stock: 2 });
    await estable();

    const aviso = pantalla().querySelector('li [role="status"]') as HTMLElement;
    expect(aviso).not.toBeNull();
    expect(aviso.textContent).toContain(
      '¿Fue una venta? Volvé a poner 3 y registrala en Ventas: el stock baja solo.',
    );
    expect(aviso.querySelector('a')!.getAttribute('href')).toBe('/admin/ventas/nueva');

    // Al volver a escribir en esa fila desaparece
    escribir('[aria-label="Stock de S Negro"]', '3');
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();
  });

  it('subir el stock o fallar al guardar no muestra el aviso de venta', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] })); // stock 3

    // Subir a 5 → sin aviso
    escribir('[aria-label="Stock de S Negro"]', '5');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush({ ...sNegro, stock: 5 });
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();

    // Intentar bajar a 1 con error del backend → sin aviso
    escribir('[aria-label="Stock de S Negro"]', '1');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();
  });
});
