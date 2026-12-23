import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CategoriaInicio, InicioCatalogo, TarjetaCatalogo } from '../catalogo-api';
import { Inicio } from './inicio';

describe('Inicio del catálogo', () => {
  let harness: RouterTestingHarness;
  let backend: HttpTestingController;

  const categoria = (id: number, nombre: string): CategoriaInicio => ({
    id,
    nombre,
    fotoUrl: `/api/public/fotos/c${id}-med.jpg`,
  });
  const prenda = (id: number, sinStock = false): TarjetaCatalogo => ({
    id,
    nombre: `Prenda ${id}`,
    precio: 18000,
    portadaUrl: `/api/public/fotos/p${id}-med.jpg`,
    sinStock,
  });
  const CATEGORIAS = [
    categoria(1, 'Tops'),
    categoria(2, 'Jeans'),
    categoria(3, 'Shorts'),
    categoria(4, 'Bodys'),
    categoria(6, 'Vestidos'),
  ];
  const datos = (cambios: Partial<InicioCatalogo> = {}): InicioCatalogo => ({
    categorias: CATEGORIAS,
    recienLlegadas: [prenda(1), prenda(2, true)],
    ...cambios,
  });

  const pantalla = () => harness.routeNativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => harness.fixture.whenStable();
  const pedido = () => backend.expectOne('/api/public/inicio');
  const portada = () => pantalla().querySelector<HTMLAnchorElement>('a:has(h1)')!;
  const categorias = () => [
    ...pantalla().querySelectorAll<HTMLElement>('ul[aria-label="Categorías"] > li'),
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: '', pathMatch: 'full', component: Inicio },
          { path: 'prendas/:id', children: [] },
        ]),
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/');
    await estable();
  });

  afterEach(() => backend.verify());

  async function responder(respuesta: InicioCatalogo) {
    pedido().flush(respuesta);
    await estable();
  }

  it('la portada se ve sin esperar al backend (CA-7)', async () => {
    expect(portada().textContent).toContain('de encaje');
    expect(portada().textContent).toContain('Ver vestidos');
    expect(portada().getAttribute('href')).toBe('/prendas');

    await responder(datos());
  });

  it('la portada lleva a su categoría, aunque no esté entre las cuatro que se ven (CA-7)', async () => {
    await responder(datos());

    expect(portada().getAttribute('href')).toBe('/prendas?categoriaId=6');
    expect(portada().textContent).toContain('Ver vestidos');
    expect(categorias().map((c) => c.textContent?.trim())).toEqual([
      'Tops',
      'Jeans',
      'Shorts',
      'Bodys',
    ]);
    expect(categorias()[1].querySelector('a')!.getAttribute('href')).toBe('/prendas?categoriaId=2');
  });

  it('si la categoría de la portada no está, lleva al catálogo sin filtro (CA-8)', async () => {
    await responder(datos({ categorias: [categoria(1, 'Tops')] }));

    expect(portada().textContent).toContain('Ver el catálogo');
    expect(portada().getAttribute('href')).toBe('/prendas');
  });

  it.each([
    [4, false],
    [3, true],
    [2, false],
    [1, true],
  ])('con %i categorías no quedan huecos (CA-10)', async (cantidad, ultimaAncha) => {
    await responder(datos({ categorias: CATEGORIAS.slice(0, cantidad) }));

    expect(categorias()).toHaveLength(cantidad);
    expect(categorias().at(-1)!.classList.contains('col-span-2')).toBe(ultimaAncha);
    expect(categorias().filter((c) => c.classList.contains('col-span-2')).length).toBe(
      ultimaAncha ? 1 : 0,
    );
  });

  it('sin categorías, la sección no aparece (CA-10)', async () => {
    await responder(datos({ categorias: [] }));

    expect(pantalla().querySelector('ul[aria-label="Categorías"]')).toBeNull();
    expect(texto()).toContain('Recién llegadas');
  });

  it('muestra las recién llegadas en el orden que llegan, con las sin stock marcadas (CA-11)', async () => {
    await responder(datos());

    const tarjetas = [...pantalla().querySelectorAll('app-tarjeta')];
    expect(tarjetas.map((t) => t.querySelector('a')!.getAttribute('href'))).toEqual([
      '/prendas/1',
      '/prendas/2',
    ]);
    expect(tarjetas[0].textContent).toContain('$ 18.000');
    expect(tarjetas[0].textContent).not.toContain('Sin stock');
    expect(tarjetas[1].textContent).toContain('Sin stock');
    expect(texto()).toContain('Ver todo el catálogo');
  });

  it('si falla, la portada sigue andando y "Reintentar" vuelve a pedir (CA-12)', async () => {
    pedido().flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(pantalla().querySelector('[role="alert"]')?.textContent).toContain('No pudimos cargar');
    expect(portada().textContent).toContain('Ver el catálogo');
    expect(portada().getAttribute('href')).toBe('/prendas');

    pantalla().querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await estable();
    await responder(datos());

    expect(pantalla().querySelector('[role="alert"]')).toBeNull();
    expect(categorias()).toHaveLength(4);
  });

  it('sin prendas activas lo dice, sin secciones vacías (CA-13)', async () => {
    await responder({ categorias: [], recienLlegadas: [] });

    expect(texto()).toContain('Todavía no hay prendas para mostrar');
    expect(texto()).not.toContain('Recién llegadas');
    expect(texto()).not.toContain('Ver todo el catálogo');
    expect(portada()).toBeTruthy();
  });

  it('al volver muestra lo que ya tenía y lo actualiza por atrás; si eso falla, queda lo anterior', async () => {
    await responder(datos());

    await harness.navigateByUrl('/prendas/1');
    await harness.navigateByUrl('/');
    await estable();
    expect(categorias()).toHaveLength(4); // antes de que conteste el backend
    await responder(datos({ categorias: CATEGORIAS.slice(0, 2) }));
    expect(categorias()).toHaveLength(2);

    await harness.navigateByUrl('/prendas/1');
    await harness.navigateByUrl('/');
    await estable();
    pedido().flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(categorias()).toHaveLength(2);
    expect(pantalla().querySelector('[role="alert"]')).toBeNull();
  });
});
