import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { prendaDePrueba } from '../../../../../testing/prenda-de-prueba';
import { PrendaDetalle } from '../prendas-api';
import { AccionesFijas } from '../../../../shared/ui/accion-fija';
import { Avisos } from '../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { DESDE_LA_LISTA } from '../../layout/volver-a-lista';
import { Editar } from './editar';

describe('Editar prenda: datos', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'admin/prendas', children: [] },
          { path: 'admin/prendas/nueva', component: Editar },
          { path: 'admin/prendas/:id', component: Editar },
          { path: 'admin/ventas/nueva', children: [] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => harness.fixture.whenStable();

  /** Las secciones de abajo (variantes) piden los talles y los colores: acá no importan. */
  async function consumirSecciones() {
    await estable();
    backend.match('/api/admin/talles');
    backend.match('/api/admin/colores');
  }

  async function abrir(url: string, prenda?: PrendaDetalle) {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    backend.expectOne('/api/admin/categorias').flush([
      { id: 1, nombre: 'Tops', cantidadPrendas: 1 },
      { id: 2, nombre: 'Jeans', cantidadPrendas: 0 },
    ]);
    if (prenda) {
      backend.expectOne(`/api/admin/prendas/${prenda.id}`).flush(prenda);
      await consumirSecciones();
    }
    await estable();
  }

  function escribir(id: string, valor: string) {
    const campo = pantalla().querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  function elegirCategoria(indice: number) {
    const select = pantalla().querySelector<HTMLSelectElement>('#categoria')!;
    select.selectedIndex = indice;
    select.dispatchEvent(new Event('change'));
  }

  async function guardar() {
    // El de los datos: el stock tiene otro formulario, más arriba
    pantalla().querySelector('#nombre')!.closest('form')!.dispatchEvent(new Event('submit'));
    await estable();
  }

  it('en /nueva crea la prenda y pasa a su pantalla de edición (CA-9)', async () => {
    await abrir('/admin/prendas/nueva');
    expect(pantalla().querySelector('form')).toBeTruthy();
    expect(pantalla().querySelector('h1')).toBeNull(); // el título "Nueva prenda" lo pone el encabezado del panel
    expect(pantalla().querySelector('#precio')!.getAttribute('inputmode')).toBe('numeric');

    escribir('nombre', ' Top morley ');
    elegirCategoria(1); // Tops
    escribir('precio', '18.000');
    await guardar();

    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/prendas' });
    expect(pedido.request.body).toEqual({
      nombre: 'Top morley',
      descripcion: null,
      precio: 18000,
      categoriaId: 1,
    });
    pedido.flush(prendaDePrueba());
    await estable();

    expect(TestBed.inject(Router).url).toBe('/admin/prendas/7');
    backend.expectOne('/api/admin/categorias').flush([]);
    backend.expectOne('/api/admin/prendas/7').flush(prendaDePrueba());
    await consumirSecciones();
  });

  it('con datos que faltan o están mal no manda nada y marca cada campo (CA-10)', async () => {
    await abrir('/admin/prendas/nueva');

    escribir('precio', '1500,50');
    await guardar();

    expect(texto()).toContain('El nombre es obligatorio');
    expect(texto()).toContain('Elegí una categoría');
    expect(texto()).toContain('El precio tiene que ser un número entero mayor que 0');
    backend.expectNone('/api/admin/prendas');
    // El botón está fijo abajo: el foco lleva al primer campo que hay que corregir
    expect(document.activeElement).toBe(pantalla().querySelector('#nombre'));
  });

  it('en /nueva, "Crear prenda" reemplaza a la barra, y no se manda dos veces (CA-35 y CA-56 del rediseño)', async () => {
    await abrir('/admin/prendas/nueva');
    expect(pantalla().querySelector('app-accion-fija button')!.textContent).toContain(
      'Crear prenda',
    );
    expect(TestBed.inject(AccionesFijas).hay()).toBe(true);

    escribir('nombre', 'Top');
    elegirCategoria(1);
    escribir('precio', '18000');
    await guardar();
    await guardar(); // el Enter del teclado, con el pedido viajando
    backend.expectOne({ method: 'POST', url: '/api/admin/prendas' }).flush(null, {
      status: 500,
      statusText: 'Error',
    });
    await estable();

    expect(texto()).toContain('No pudimos conectarnos');
    const boton = pantalla().querySelector<HTMLButtonElement>('app-accion-fija button')!;
    expect(boton.disabled).toBe(false); // se puede reintentar con lo que ya estaba escrito
    expect(pantalla().querySelector<HTMLInputElement>('#nombre')!.value).toBe('Top');
  });

  it('el nombre de más de 100 caracteres también se marca (CA-10)', async () => {
    await abrir('/admin/prendas/nueva');

    escribir('nombre', 'x'.repeat(101));
    await guardar();

    expect(texto()).toContain('Puede tener hasta 100 caracteres');
  });

  it('un error de validación del backend aparece en su campo (CA-10)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    await guardar();
    backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7' }).flush(
      {
        detail: 'Hay datos inválidos en el formulario.',
        errores: { nombre: 'El nombre es obligatorio' },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await estable();

    expect(pantalla().querySelector('#nombre-error')!.textContent).toContain(
      'El nombre es obligatorio',
    );
  });

  it('edita una prenda existente y avisa que se guardó (CA-11)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());
    expect(pantalla().querySelector<HTMLInputElement>('#nombre')!.value).toBe('Top morley');
    expect(pantalla().querySelector<HTMLInputElement>('#precio')!.value).toBe('18000');

    escribir('precio', '19500');
    await guardar();
    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7' });
    expect(pedido.request.body.precio).toBe(19500);
    pedido.flush(prendaDePrueba({ precio: 19500 }));
    await estable();

    expect(TestBed.inject(Avisos).mensaje()).toBe('Datos guardados');
  });

  it('un 409 (la categoría ya no existe) se muestra como error general', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    await guardar();
    backend
      .expectOne('/api/admin/prendas/7')
      .flush(
        { detail: 'La categoría elegida ya no existe. Recargá la pantalla y elegí otra.' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(pantalla().querySelector('[role=alert]')!.textContent).toContain(
      'La categoría elegida ya no existe',
    );
  });

  it('una prenda que no existe lo dice', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas/99');
    backend.expectOne('/api/admin/categorias').flush([]);
    backend
      .expectOne('/api/admin/prendas/99')
      .flush({ detail: 'No existe la prenda' }, { status: 404, statusText: 'Not Found' });
    await estable();

    expect(texto()).toContain('No encontramos esta prenda');
  });

  // ---- Activar y borrar (T19) ----

  const interruptor = () => pantalla().querySelector<HTMLButtonElement>('[role=switch]')!;
  const botonBorrar = () =>
    [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Borrar prenda'),
    );
  const foto = { id: 1, orden: 1, url: '/f.jpg', urlMiniatura: '/f-min.jpg' };
  const variante = {
    id: 10,
    talle: { id: 1, nombre: 'S' },
    color: { id: 1, nombre: 'Negro', hex: '#000000' },
    stock: 3,
  };

  it('el interruptor activa una prenda con foto y variante (CA-23)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba({ fotos: [foto], variantes: [variante] }));
    expect(interruptor().getAttribute('aria-checked')).toBe('false');

    interruptor().click();
    const pedido = backend.expectOne({ method: 'PUT', url: '/api/admin/prendas/7/activa' });
    expect(pedido.request.body).toEqual({ activa: true });
    pedido.flush(prendaDePrueba({ activa: true, fotos: [foto], variantes: [variante] }));
    await estable();

    expect(interruptor().getAttribute('aria-checked')).toBe('true');
    expect(texto()).toContain('Se ve en el catálogo');
    expect(texto()).not.toContain('No se ve en el catálogo');
    expect(TestBed.inject(Avisos).mensaje()).toBe('Prenda activada');
  });

  it('si le falta algo para activarse, muestra qué (CA-24)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    interruptor().click();
    backend
      .expectOne('/api/admin/prendas/7/activa')
      .flush(
        { detail: 'Para activarla le falta al menos 1 foto y al menos 1 variante.' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(interruptor().getAttribute('aria-checked')).toBe('false');
    expect(texto()).toContain('Para activarla le falta al menos 1 foto y al menos 1 variante.');
  });

  it('desactivar conserva las variantes y las fotos (CA-26)', async () => {
    await abrir(
      '/admin/prendas/7',
      prendaDePrueba({ activa: true, fotos: [foto], variantes: [variante] }),
    );

    interruptor().click();
    expect(backend.expectOne('/api/admin/prendas/7/activa').request.body).toEqual({
      activa: false,
    });
  });

  it('al final de la pantalla hay un botón para volver al listado', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    const enlaces = [...pantalla().querySelectorAll('a')];
    const ultimo = enlaces[enlaces.length - 1];
    expect(ultimo.textContent).toContain('Volver a Prendas');
    expect(ultimo.getAttribute('href')).toBe('/admin/prendas');
  });

  it('una prenda activa no muestra el botón Borrar (CA-27)', async () => {
    await abrir(
      '/admin/prendas/7',
      prendaDePrueba({ activa: true, fotos: [foto], variantes: [variante] }),
    );

    expect(botonBorrar()).toBeUndefined();
  });

  it('una prenda inactiva se borra después de confirmar y vuelve al listado (CA-27)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    botonBorrar()!.click();
    expect(TestBed.inject(Confirmacion).pregunta()).toMatchObject({
      titulo: '¿Borrar "Top morley"?',
      detalle: 'Se borra para siempre, con su stock y sus fotos.',
    });
    TestBed.inject(Confirmacion).responder(true);
    await estable();
    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7' }).flush(null);
    await estable();

    expect(TestBed.inject(Router).url).toBe('/admin/prendas');
  });

  it('si el borrado termina cuando ya está en otra pantalla, no la saca de ahí', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());
    botonBorrar()!.click();
    TestBed.inject(Confirmacion).responder(true);
    await estable();
    // Se entró desde la lista de ventas: el Atrás existe, y la sacaría de la venta que está cargando
    await TestBed.inject(Router).navigateByUrl('/admin/ventas/nueva', { state: DESDE_LA_LISTA });
    const atras = vi.spyOn(TestBed.inject(Location), 'back');

    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7' }).flush(null);
    await estable();

    expect(atras).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/admin/ventas/nueva');
    expect(TestBed.inject(Avisos).mensaje()).toBe('Prenda borrada');
  });

  it('si la prenda se termina de crear cuando ya está en otra pantalla, tampoco', async () => {
    await abrir('/admin/prendas/nueva');
    escribir('nombre', 'Top morley');
    elegirCategoria(1);
    escribir('precio', '18000');
    await guardar();
    await harness.navigateByUrl('/admin/ventas/nueva');

    backend.expectOne({ method: 'POST', url: '/api/admin/prendas' }).flush(prendaDePrueba());
    await estable();

    expect(TestBed.inject(Router).url).toBe('/admin/ventas/nueva');
    expect(TestBed.inject(Avisos).mensaje()).toBe('Prenda creada');
  });

  it('si dice que no en la confirmación, no se borra nada', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    botonBorrar()!.click();
    TestBed.inject(Confirmacion).responder(false);
    await estable();

    backend.expectNone('/api/admin/prendas/7');
  });

  it('al borrarla no se manda el stock que quedó sin guardar', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba({ variantes: [variante] }));
    pantalla().querySelector<HTMLButtonElement>('[aria-label="Sumar uno, S negro"]')!.click();

    botonBorrar()!.click();
    TestBed.inject(Confirmacion).responder(true);
    await estable();
    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7' }).flush(null);
    await estable();

    expect(TestBed.inject(Router).url).toBe('/admin/prendas');
    backend.expectNone('/api/admin/prendas/7/variantes/10');
  });

  it('al salir de la pantalla se guarda el stock que estaba esperando (CA-46 del rediseño)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba({ variantes: [variante] }));
    pantalla().querySelector<HTMLButtonElement>('[aria-label="Sumar uno, S negro"]')!.click();

    await harness.navigateByUrl('/admin/prendas');

    const pedido = backend.expectOne('/api/admin/prendas/7/variantes/10');
    expect(pedido.request.body).toEqual({ stock: 4, stockAnterior: 3 });
    expect(pedido.request.keepalive).toBe(true);
    pedido.flush(null, { status: 500, statusText: 'Error' });
    // Ya no está la pantalla para mostrarlo: lo dice el aviso general
    expect(TestBed.inject(Avisos).errores()[0]).toContain(
      'No se guardó el stock de S negro de "Top morley"',
    );
  });

  it('las fotos van primero y los datos, después del stock (CA-44 del rediseño)', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba({ fotos: [foto], variantes: [variante] }));

    const orden = [
      ...pantalla().querySelectorAll('app-fotos, h1, [role=switch], app-variantes, form'),
    ]
      .filter((e) => !e.closest('app-variantes') || e.matches('app-variantes'))
      .map((e) => e.getAttribute('role') ?? e.tagName.toLowerCase());
    expect(orden).toEqual(['app-fotos', 'h1', 'switch', 'app-variantes', 'form']);
    expect(pantalla().querySelector('h1')!.textContent).toContain('Top morley');
  });

  // ---- Hallazgos del code review ----

  it('un precio con decimales no se acepta, aunque use punto (no se guarda multiplicado)', async () => {
    await abrir('/admin/prendas/nueva');
    escribir('nombre', 'Top');
    elegirCategoria(1);

    for (const precio of ['1500.50', '18.5', '1.50']) {
      escribir('precio', precio);
      await guardar();
      expect(texto()).toContain('El precio tiene que ser un número entero mayor que 0');
    }
    backend.expectNone('/api/admin/prendas');
  });

  it('el punto de miles sí se acepta', async () => {
    await abrir('/admin/prendas/nueva');
    escribir('nombre', 'Campera');
    elegirCategoria(1);
    escribir('precio', '1.500.000');
    await guardar();

    expect(
      backend.expectOne({ method: 'POST', url: '/api/admin/prendas' }).request.body.precio,
    ).toBe(1500000);
  });

  it('guardar los datos no borra de la pantalla una variante agregada mientras tanto', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    await guardar(); // el PUT queda viajando...
    const variante = {
      id: 10,
      talle: { id: 1, nombre: 'S' },
      color: { id: 1, nombre: 'Negro', hex: '#000000' },
      stock: 3,
    };
    const editar = harness.routeDebugElement!.componentInstance as Editar;
    editar['actualizar']({ variantes: [variante] }); // ...y mientras tanto se agrega una variante
    // La respuesta del PUT es de antes de la variante
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7' })
      .flush(prendaDePrueba({ nombre: 'Top nuevo' }));
    await estable();

    expect(texto()).toContain('Negro');
    expect(texto()).toContain('Top nuevo');
  });

  it('si falla cargar las categorías muestra el error y "Reintentar" vuelve a pedir', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas/nueva');
    backend.expectOne('/api/admin/categorias').flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(texto()).toContain('No pudimos cargar las categorías');
    expect(pantalla().querySelector('#categoria')).toBeNull();

    pantalla().querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    await estable();
    // Mientras carga lo dice, en vez de mostrar un desplegable vacío
    const cargando = pantalla().querySelector<HTMLSelectElement>('#categoria')!;
    expect(cargando.disabled).toBe(true);
    expect(cargando.textContent).toContain('Cargando categorías…');

    backend
      .expectOne('/api/admin/categorias')
      .flush([{ id: 1, nombre: 'Tops', cantidadPrendas: 1 }]);
    await estable();

    expect(pantalla().querySelector('[role=alert]')).toBeNull();
    expect(pantalla().querySelector<HTMLSelectElement>('#categoria')!.disabled).toBe(false);
    expect(texto()).toContain('Tops');
  });

  it('al editar, si las categorías llegan después que la prenda, queda elegida la suya', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas/7');
    backend.expectOne('/api/admin/prendas/7').flush(prendaDePrueba({ id: 7 }));
    await consumirSecciones();
    const { categoria } = prendaDePrueba({ id: 7 });

    backend.expectOne('/api/admin/categorias').flush([
      { id: categoria.id + 1, nombre: 'Otra', cantidadPrendas: 0 },
      { id: categoria.id, nombre: categoria.nombre, cantidadPrendas: 1 },
    ]);
    await estable();

    const select = pantalla().querySelector<HTMLSelectElement>('#categoria')!;
    expect(select.selectedOptions[0].textContent).toContain(categoria.nombre);
  });
});
