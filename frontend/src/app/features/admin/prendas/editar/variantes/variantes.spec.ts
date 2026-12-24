import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { prendaDePrueba } from '../../../../../../testing/prenda-de-prueba';
import { PrendaDetalle, Variante } from '../../prendas-api';
import { Avisos } from '../../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../../shared/ui/confirmacion';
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
  const quitar = () =>
    pantalla().querySelector<HTMLButtonElement>('[aria-label="Quitar S negro"]')!;
  const mas = () =>
    pantalla().querySelector<HTMLButtonElement>('[aria-label="Sumar uno, S negro"]')!;
  const menos = () =>
    pantalla().querySelector<HTMLButtonElement>('[aria-label="Restar uno, S negro"]')!;
  const numero = () =>
    pantalla().querySelector<HTMLInputElement>('[aria-label="Stock de S negro"]')!.value;
  const URL_S_NEGRO = '/api/admin/prendas/7/variantes/10';
  /** Lo que se ve: "Negro: S 3". */
  const filas = () =>
    [...pantalla().querySelectorAll('h3 + ul')].flatMap((lista) =>
      [...lista.querySelectorAll('li')].map(
        (li) =>
          `${lista.previousElementSibling!.textContent!.trim()}: ${li.querySelector('span')!.textContent!.trim()} ${li.querySelector('input')!.value}`,
      ),
    );
  /** Con el reloj falso no se puede esperar a whenStable: avanza el tiempo y deja que Angular dibuje. */
  const pasar = (ms: number) => vi.advanceTimersByTimeAsync(ms);
  async function responder(respuesta: boolean) {
    TestBed.inject(Confirmacion).responder(respuesta);
    await estable();
  }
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
    boton(pantalla(), 'Agregar talle o color')?.click(); // con talles cargados, el formulario está cerrado
    await estable();
    elegir('Talle', talle);
    elegir('Color', color);
    escribir('[aria-label="Stock del talle y color nuevo"]', stock);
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

  afterEach(() => {
    vi.useRealTimers();
    backend.verify();
  });

  it('agrega una variante y la ubica por el orden del talle (CA-12)', async () => {
    await abrir(prendaDePrueba({ variantes: [{ id: 11, talle: m, color: negro, stock: 1 }] }));

    await agregar('1', '2', '5');
    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/variantes' });
    expect(pedido.request.body).toEqual({ talleId: 1, colorId: 2, stock: 5 });
    pedido.flush({ id: 12, talle: s, color: blanco, stock: 5 });
    await estable();

    expect(avisada!.variantes.map((v) => v.id)).toEqual([12, 11]); // S antes que M
    expect(TestBed.inject(Avisos).mensaje()).toBe('Talle y color agregado');
    expect(filas()).toEqual(['Blanco: S 5', 'Negro: M 1']);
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
    expect(texto()).toContain('Elegí un talle y un color');

    await agregar('1', '1', '-1');
    expect(texto()).toContain('El stock tiene que ser un número entero, de 0 en adelante');

    await agregar('1', '1', '2.5');
    expect(texto()).toContain('El stock tiene que ser un número entero, de 0 en adelante');
  });

  it('cambia el stock de una fila: "Guardar" aparece solo si cambió (CA-14)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    const fila = () => pantalla().querySelector('li')!;
    expect(boton(fila(), 'Guardar')).toBeUndefined();

    escribir('[aria-label="Stock de S negro"]', '0');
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

    escribir('[aria-label="Stock de S negro"]', '-3');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    await estable();

    expect(pantalla().querySelector('li')!.textContent).toContain(
      'El stock tiene que ser un número entero',
    );
  });

  it('quita una variante después de confirmar (CA-16)', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));

    quitar().click();
    expect(TestBed.inject(Confirmacion).pregunta()?.titulo).toBe('¿Quitar S negro?');
    await responder(true);
    backend.expectOne({ method: 'DELETE', url: '/api/admin/prendas/7/variantes/10' }).flush(null);
    await estable();

    expect(avisada!.variantes).toEqual([]);
    expect(TestBed.inject(Avisos).mensaje()).toBe('Talle y color quitado');
  });

  it('la última variante de una prenda activa no se quita: el porqué aparece en la fila (CA-25)', async () => {
    await abrir(prendaDePrueba({ activa: true, variantes: [sNegro] }));

    quitar().click();
    await responder(true);
    backend
      .expectOne('/api/admin/prendas/7/variantes/10')
      .flush(
        ...conflicto('Es la última variante de una prenda activa. Desactivá la prenda primero.'),
      );
    await estable();

    expect(pantalla().querySelector('li')!.textContent).toContain('Desactivá la prenda primero');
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
    const campo = pantalla().querySelector<HTMLInputElement>('[aria-label="Stock de S negro"]')!;

    escribir('[aria-label="Stock de S negro"]', '7');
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

    pantalla().querySelector('[aria-label="Stock de S negro"]')!.dispatchEvent(new Event('change'));

    backend.expectNone('/api/admin/prendas/7/variantes/10');
  });

  it('si el stock cambió mientras tanto (una venta), lo dice y muestra el actual sin pisarlo', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] })); // muestra 3
    escribir('[aria-label="Stock de S negro"]', '8');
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

    escribir('[aria-label="Stock de S negro"]', '2');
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
    escribir('[aria-label="Stock de S negro"]', '3');
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();
  });

  it('subir el stock o fallar al guardar no muestra el aviso de venta', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] })); // stock 3

    // Subir a 5 → sin aviso
    escribir('[aria-label="Stock de S negro"]', '5');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush({ ...sNegro, stock: 5 });
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();

    // Intentar bajar a 1 con error del backend → sin aviso
    escribir('[aria-label="Stock de S negro"]', '1');
    await estable();
    boton(pantalla().querySelector('li')!, 'Guardar').click();
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7/variantes/10' })
      .flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(pantalla().querySelector('li [role="status"]')).toBeNull();
  });

  // ---- El stock con − y + (CA-45 a CA-47 del rediseño visual) ----

  it('agrupa por color, en orden, y dice cuándo queda poco', async () => {
    await abrir(
      prendaDePrueba({
        variantes: [
          sNegro,
          { id: 11, talle: s, color: blanco, stock: 0 },
          { id: 12, talle: m, color: negro, stock: 1 },
          { id: 13, talle: m, color: blanco, stock: 2 },
        ],
      }),
    );

    expect(filas()).toEqual(['Blanco: S 0', 'Blanco: M 2', 'Negro: S 3', 'Negro: M 1']);
    const textos = [...pantalla().querySelectorAll('li')].map((li) => li.textContent!.trim());
    expect(textos[0]).toContain('Agotado');
    expect(textos[1]).toContain('Quedan 2');
    expect(textos[2]).toBe('S');
    expect(textos[3]).toContain('Queda 1');
  });

  it('cinco toques seguidos son un solo pedido, 1,5 segundos después del último', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    for (let i = 0; i < 5; i++) {
      mas().click();
      await pasar(300);
    }
    expect(numero()).toBe('8'); // se ve en el acto
    await pasar(1100);
    backend.expectNone(URL_S_NEGRO);
    await pasar(200);

    const pedido = backend.expectOne(URL_S_NEGRO);
    expect(pedido.request.body).toEqual({ stock: 8, stockAnterior: 3 });
    pedido.flush({ ...sNegro, stock: 8 });
    await pasar(5000); // y no queda ningún otro pendiente
    expect(avisada!.variantes[0].stock).toBe(8);
  });

  it('volver al número guardado antes de tiempo no manda nada', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    mas().click();
    menos().click();
    await pasar(5000);

    backend.expectNone(URL_S_NEGRO);
    expect(numero()).toBe('3');
  });

  it('no baja de 0', async () => {
    await abrir(prendaDePrueba({ variantes: [{ ...sNegro, stock: 1 }] }));
    vi.useFakeTimers();

    menos().click();
    menos().click(); // el botón todavía no se redibujó
    await pasar(100);
    expect(numero()).toBe('0');
    expect(menos().disabled).toBe(true);
    await pasar(1500);

    const pedido = backend.expectOne(URL_S_NEGRO);
    expect(pedido.request.body).toEqual({ stock: 0, stockAnterior: 1 });
    pedido.flush({ ...sNegro, stock: 0 });
  });

  it('un toque durante el guardado se guarda después, partiendo de lo que ya quedó guardado', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    mas().click();
    await pasar(1500);
    const primero = backend.expectOne(URL_S_NEGRO);
    mas().click();
    await pasar(1500);
    backend.expectNone(URL_S_NEGRO); // de a uno: el primero sigue viajando

    primero.flush({ ...sNegro, stock: 4 });
    await pasar(0);
    expect(numero()).toBe('5'); // la respuesta no pisa lo que se tocó después
    const segundo = backend.expectOne(URL_S_NEGRO);
    expect(segundo.request.body).toEqual({ stock: 5, stockAnterior: 4 });
    segundo.flush({ ...sNegro, stock: 5 });
    await pasar(5000);
    expect(numero()).toBe('5');
  });

  it('si el guardado termina antes de los 1,5 segundos del último toque, ese toque sale a su tiempo', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    mas().click();
    await pasar(1500);
    const primero = backend.expectOne(URL_S_NEGRO);
    mas().click();
    primero.flush({ ...sNegro, stock: 4 });
    await pasar(1000);
    backend.expectNone(URL_S_NEGRO);
    await pasar(500);

    const segundo = backend.expectOne(URL_S_NEGRO);
    expect(segundo.request.body).toEqual({ stock: 5, stockAnterior: 4 });
    segundo.flush({ ...sNegro, stock: 5 });
  });

  it('salir de la pantalla durante un guardado también guarda lo que se tocó después', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    mas().click();
    await pasar(1500);
    const primero = backend.expectOne(URL_S_NEGRO);
    mas().click();
    fixture.destroy();
    primero.flush({ ...sNegro, stock: 4 });

    const segundo = backend.expectOne(URL_S_NEGRO);
    expect(segundo.request.body).toEqual({ stock: 5, stockAnterior: 4 });
    segundo.flush({ ...sNegro, stock: 5 });
  });

  it('al pasar a otra app o bloquear el celular guarda en el acto, una sola vez', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

    mas().click();
    document.dispatchEvent(new Event('visibilitychange'));

    backend.expectOne(URL_S_NEGRO).flush({ ...sNegro, stock: 4 });
    await pasar(5000);
    backend.expectNone(URL_S_NEGRO);
    visible.mockRestore();
  });

  it('si falla, el número queda y "Guardar" lo reintenta', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    mas().click();
    await pasar(1500);
    backend.expectOne(URL_S_NEGRO).flush(null, { status: 500, statusText: 'Error' });
    await pasar(100);
    expect(pantalla().querySelector('li [role=alert]')!.textContent).toContain(
      'No pudimos conectarnos',
    );
    expect(numero()).toBe('4');

    boton(pantalla().querySelector('li')!, 'Guardar').click();
    const reintento = backend.expectOne(URL_S_NEGRO);
    expect(reintento.request.body).toEqual({ stock: 4, stockAnterior: 3 });
    reintento.flush({ ...sNegro, stock: 4 });
    await pasar(100);
    expect(pantalla().querySelector('li [role=alert]')).toBeNull();
  });

  it('bajar en dos veces pregunta por el número de antes de empezar', async () => {
    await abrir(prendaDePrueba({ variantes: [sNegro] }));
    vi.useFakeTimers();

    for (const stock of [2, 1]) {
      menos().click();
      await pasar(1500);
      backend.expectOne(URL_S_NEGRO).flush({ ...sNegro, stock });
      await pasar(100);
    }

    expect(pantalla().querySelector('li [role=status]')!.textContent).toContain('Volvé a poner 3');
  });

  describe('si otro talle cambió por una venta (hallazgos del code review del rediseño)', () => {
    const mNegro: Variante = { id: 12, talle: m, color: negro, stock: 3 };
    const URL_M_NEGRO = '/api/admin/prendas/7/variantes/12';
    const deM = (que: string) =>
      pantalla().querySelector<HTMLButtonElement>(`[aria-label="${que}, M negro"]`)!;
    const numeroDeM = () =>
      pantalla().querySelector<HTMLInputElement>('[aria-label="Stock de M negro"]')!.value;
    /** S se quiso guardar y dio conflicto: se vendió 1 de S y 2 de M. */
    async function chocarConLaVenta() {
      backend
        .expectOne(URL_S_NEGRO)
        .flush(...conflicto('El stock cambió mientras tanto: ahora es 2.'));
      backend.expectOne('/api/admin/prendas/7').flush(
        prendaDePrueba({
          variantes: [
            { ...sNegro, stock: 2 },
            { ...mNegro, stock: 1 },
          ],
        }),
      );
      await pasar(100); // y se dibuja
    }

    it('lo que se agregó, se guardó o se quitó mientras se traía el stock actual queda como está', async () => {
      const mBlanco: Variante = { id: 13, talle: m, color: blanco, stock: 5 };
      const sBlanco: Variante = { id: 14, talle: s, color: blanco, stock: 2 };
      const antes = [sNegro, mNegro, mBlanco];
      await abrir(prendaDePrueba({ variantes: antes }));
      menos().click();
      await estable();
      boton(pantalla(), 'Guardar').click();
      backend
        .expectOne(URL_S_NEGRO)
        .flush(...conflicto('El stock cambió mientras tanto: ahora es 1.'));
      const actual = backend.expectOne('/api/admin/prendas/7'); // queda viajando...
      await estable();

      // ...y mientras tanto agrega un talle, guarda otro y quita otro
      await agregar('1', '2', '2');
      backend.expectOne({ method: 'POST', url: '/api/admin/prendas/7/variantes' }).flush(sBlanco);
      await estable();
      deM('Sumar uno').click();
      await estable();
      boton(deM('Sumar uno').closest('li')!, 'Guardar').click();
      backend.expectOne(URL_M_NEGRO).flush({ ...mNegro, stock: 4 });
      await estable();
      pantalla().querySelector<HTMLButtonElement>('[aria-label="Quitar M blanco"]')!.click();
      await responder(true);
      backend.expectOne('/api/admin/prendas/7/variantes/13').flush(null);
      await estable();

      // La respuesta es de antes de esos tres cambios
      actual.flush(prendaDePrueba({ variantes: [{ ...sNegro, stock: 1 }, mNegro, mBlanco] }));
      await estable();

      expect(filas()).toEqual(['Blanco: S 2', 'Negro: S 1', 'Negro: M 4']);
    });

    it('lo que volvió a su número no se manda al salir', async () => {
      await abrir(prendaDePrueba({ variantes: [sNegro, mNegro] }));
      vi.useFakeTimers();
      deM('Sumar uno').click();
      deM('Restar uno').click();
      menos().click();
      await pasar(1500);
      await chocarConLaVenta();

      expect(numeroDeM()).toBe('1');
      fixture.destroy();
      backend.expectNone(URL_M_NEGRO);
    });

    it('lo que quedó sin guardar viaja con el stock que se veía, y el backend lo rechaza', async () => {
      await abrir(prendaDePrueba({ variantes: [sNegro, mNegro] }));
      vi.useFakeTimers();
      menos().click();
      await pasar(1400);
      deM('Sumar uno').click();
      await pasar(100);
      await chocarConLaVenta();
      await pasar(1500);

      const pedido = backend.expectOne(URL_M_NEGRO);
      expect(pedido.request.body).toEqual({ stock: 4, stockAnterior: 3 });
      pedido.flush({ ...mNegro, stock: 4 });
    });
  });

  it('si no cargan los talles o los colores lo dice, y "Reintentar" los vuelve a pedir (CA-58)', async () => {
    fixture = TestBed.createComponent(Variantes);
    fixture.componentRef.setInput('prenda', prendaDePrueba());
    await estable();
    backend.expectOne('/api/admin/talles').flush(null, { status: 500, statusText: 'Error' });
    backend.expectOne('/api/admin/colores').flush([{ ...negro, cantidadVariantes: 1 }]);
    await estable();

    expect(texto()).toContain('No pudimos cargar los talles y los colores');
    expect(pantalla().querySelector('form')).toBeNull();

    boton(pantalla(), 'Reintentar').click();
    await estable();
    backend
      .expectOne('/api/admin/talles')
      .flush([{ id: 1, nombre: 'S', orden: 1, cantidadVariantes: 1 }]);
    backend.expectOne('/api/admin/colores').flush([{ ...negro, cantidadVariantes: 1 }]);
    await estable();

    expect(texto()).not.toContain('No pudimos cargar');
    const talles = pantalla().querySelector('select[aria-label="Talle"]')!;
    expect(talles.textContent).toContain('S');
  });

  it('sin talles, el formulario ya está abierto; con talles, lo abre el botón y queda abierto', async () => {
    await abrir(prendaDePrueba());
    expect(pantalla().querySelector('form')).toBeTruthy();

    fixture.componentRef.setInput('prenda', prendaDePrueba({ variantes: [sNegro] }));
    await estable();
    expect(pantalla().querySelector('form')).toBeNull();

    boton(pantalla(), 'Agregar talle o color').click();
    await estable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Talle');
  });
});
