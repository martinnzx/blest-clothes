import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { ListaEditable } from './lista-editable';
import { TipoLista } from './config';

describe('ListaEditable', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  async function abrir(tipo: TipoLista, datos: unknown[]) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'lista', component: ListaEditable, data: { tipo } }]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/lista');
    backend.expectOne(`/api/admin/${tipo}`).flush(datos);
    await harness.fixture.whenStable();
  }

  afterEach(() => backend.verify());

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const filas = () => [...pantalla().querySelectorAll('li')];
  const boton = (dentro: Element, etiqueta: string) =>
    [...dentro.querySelectorAll('button')].find((b) => b.textContent?.trim() === etiqueta)!;
  const botonDe = (etiqueta: string) =>
    pantalla().querySelector<HTMLButtonElement>(`[aria-label="${etiqueta}"]`)!;
  const estable = () => harness.fixture.whenStable();
  async function responder(respuesta: boolean) {
    TestBed.inject(Confirmacion).responder(respuesta);
    await estable();
  }

  function escribir(input: HTMLInputElement, valor: string) {
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  async function agregar(nombre: string) {
    escribir(pantalla().querySelector<HTMLInputElement>('#nuevo-nombre')!, nombre);
    pantalla().querySelector('form')!.dispatchEvent(new Event('submit'));
    await estable();
  }

  const categorias = [
    { id: 1, nombre: 'Jeans', cantidadPrendas: 3 },
    { id: 2, nombre: 'Tops', cantidadPrendas: 0 },
  ];

  it('muestra cada categoría con su cantidad de prendas (CA-1)', async () => {
    await abrir('categorias', categorias);

    expect(texto()).toContain('Categorías');
    expect(filas()[0].textContent).toContain('Jeans');
    expect(filas()[0].textContent).toContain('3 prendas');
    expect(filas()[1].textContent).toContain('Sin prendas');
  });

  it('agrega una categoría y la ubica por nombre (CA-2)', async () => {
    await abrir('categorias', categorias);

    await agregar('Bodys');
    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/categorias' });
    expect(pedido.request.body).toEqual({ nombre: 'Bodys' });
    pedido.flush({ id: 3, nombre: 'Bodys', cantidadPrendas: 0 });
    await estable();

    expect(filas().map((li) => li.querySelector('p')?.textContent)).toEqual([
      'Bodys',
      'Jeans',
      'Tops',
    ]);
  });

  it('un nombre repetido muestra el mensaje del backend (CA-2)', async () => {
    await abrir('categorias', categorias);

    await agregar('tops');
    backend
      .expectOne('/api/admin/categorias')
      .flush(
        { detail: 'Ya existe una categoría con ese nombre' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(texto()).toContain('Ya existe una categoría con ese nombre');
  });

  it('sin nombre no manda nada', async () => {
    await abrir('categorias', categorias);

    await agregar('   ');

    expect(texto()).toContain('El nombre es obligatorio');
  });

  it('renombra una categoría (CA-3)', async () => {
    await abrir('categorias', categorias);

    botonDe('Editar Tops').click();
    await estable();
    escribir(filas()[1].querySelector<HTMLInputElement>('input')!, 'Remeras');
    filas()[1].querySelector('form')!.dispatchEvent(new Event('submit'));
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/categorias/2' })
      .flush({ id: 2, nombre: 'Remeras', cantidadPrendas: 0 });
    await estable();

    expect(texto()).toContain('Remeras');
    expect(texto()).not.toContain('Tops');
  });

  it('en uso: dice cuántas prendas lo usan, sin preguntar ni mandar nada (CA-54 del rediseño)', async () => {
    await abrir('categorias', categorias);

    botonDe('Borrar Jeans').click();
    await estable();

    expect(filas()[0].textContent).toContain('No se puede borrar: la usan 3 prendas.');
    expect(TestBed.inject(Confirmacion).pregunta()).toBeNull();
    backend.expectNone('/api/admin/categorias/1');
  });

  it('sin usar: pide confirmación antes de borrar (CA-4)', async () => {
    await abrir('categorias', categorias);

    botonDe('Borrar Tops').click();
    expect(TestBed.inject(Confirmacion).pregunta()).toMatchObject({
      titulo: '¿Borrar categoría "Tops"?',
      detalle: 'No está en uso.',
    });
    await responder(false);
    backend.expectNone('/api/admin/categorias/2'); // dijo que no: no se borra

    botonDe('Borrar Tops').click();
    await responder(true);
    backend
      .expectOne({ method: 'DELETE', url: '/api/admin/categorias/2' })
      .flush(null, { status: 204, statusText: 'No Content' });
    await estable();

    expect(filas()).toHaveLength(1);
  });

  it('si empezó a usarse mientras tanto, muestra el porqué del backend en la fila (CA-4)', async () => {
    await abrir('categorias', categorias);

    botonDe('Borrar Tops').click();
    await responder(true);
    backend
      .expectOne({ method: 'DELETE', url: '/api/admin/categorias/2' })
      .flush(
        { detail: 'No se puede borrar: tiene 1 prenda' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(filas()[1].textContent).toContain('No se puede borrar: tiene 1 prenda');
  });

  it('las tres listas son pestañas, con la actual marcada (CA-53 del rediseño)', async () => {
    await abrir('talles', []);

    const pestanas = [...pantalla().querySelectorAll('nav a')];
    expect(pestanas.map((a) => [a.getAttribute('href'), a.getAttribute('aria-current')])).toEqual([
      ['/admin/listas/categorias', null],
      ['/admin/listas/talles', 'page'],
      ['/admin/listas/colores', null],
    ]);
  });

  it('talles: se muestran en su orden y la flecha manda el orden nuevo (CA-5, CA-6)', async () => {
    await abrir('talles', [
      { id: 1, nombre: 'S', orden: 1, cantidadVariantes: 2 },
      { id: 2, nombre: 'M', orden: 2, cantidadVariantes: 0 },
    ]);
    expect(filas()[0].textContent).toContain('En 2 variantes');

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Bajar S"]')!.click();
    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/talles/orden' });
    expect(pedido.request.body).toEqual({ ids: [2, 1] });
    pedido.flush([
      { id: 2, nombre: 'M', orden: 1, cantidadVariantes: 0 },
      { id: 1, nombre: 'S', orden: 2, cantidadVariantes: 2 },
    ]);
    await estable();

    expect(filas().map((li) => li.querySelector('p')?.textContent)).toEqual(['M', 'S']);
  });

  it('talles: si el orden no se puede guardar, vuelve como estaba y avisa', async () => {
    await abrir('talles', [
      { id: 1, nombre: 'S', orden: 1, cantidadVariantes: 0 },
      { id: 2, nombre: 'M', orden: 2, cantidadVariantes: 0 },
    ]);

    pantalla().querySelector<HTMLButtonElement>('[aria-label="Subir M"]')!.click();
    backend
      .expectOne('/api/admin/talles/orden')
      .flush(
        { detail: 'La lista de talles cambió. Recargá la pantalla y probá de nuevo.' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(filas().map((li) => li.querySelector('p')?.textContent)).toEqual(['S', 'M']);
    expect(texto()).toContain('La lista de talles cambió');
  });

  it('colores: muestran su círculo y se crean con la muestra elegida (CA-7)', async () => {
    await abrir('colores', [{ id: 1, nombre: 'Negro', hex: '#000000', cantidadVariantes: 1 }]);
    const circulo = filas()[0].querySelector<HTMLElement>('span[aria-hidden]')!;
    expect(circulo.style.backgroundColor).toBe('rgb(0, 0, 0)');

    const muestra = pantalla().querySelector<HTMLInputElement>('input[type=color]')!;
    escribir(muestra, '#5b2a5e');
    await agregar('Uva');

    expect(backend.expectOne('/api/admin/colores').request.body).toEqual({
      nombre: 'Uva',
      hex: '#5B2A5E',
    });
  });

  it('si la lista no carga, muestra el error con Reintentar', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'lista', component: ListaEditable, data: { tipo: 'talles' } }]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/lista');
    backend.expectOne('/api/admin/talles').flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(texto()).toContain('No pudimos cargar la lista');
    boton(pantalla(), 'Reintentar').click();
    backend.expectOne('/api/admin/talles').flush([]);
    await estable();

    expect(texto()).toContain('Todavía no hay ninguno');
  });
});
