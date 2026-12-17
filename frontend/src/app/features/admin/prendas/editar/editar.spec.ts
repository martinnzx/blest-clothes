import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { prendaDePrueba } from '../../../../../testing/prenda-de-prueba';
import { PrendaDetalle } from '../prendas-api';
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
          { path: 'admin/prendas/nueva', component: Editar },
          { path: 'admin/prendas/:id', component: Editar },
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
    pantalla().querySelector('form')!.dispatchEvent(new Event('submit'));
    await estable();
  }

  it('en /nueva crea la prenda y pasa a su pantalla de edición (CA-9)', async () => {
    await abrir('/admin/prendas/nueva');
    expect(texto()).toContain('Nueva prenda');
    expect(pantalla().querySelector('#precio')!.getAttribute('inputmode')).toBe('numeric');

    escribir('nombre', ' Top morley ');
    elegirCategoria(1); // Tops
    escribir('precio', '18.000');
    await guardar();

    const pedido = backend.expectOne({ method: 'POST', url: '/api/admin/prendas' });
    expect(pedido.request.body).toEqual({ nombre: 'Top morley', descripcion: null, precio: 18000, categoriaId: 1 });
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
    backend
      .expectOne({ method: 'PUT', url: '/api/admin/prendas/7' })
      .flush(
        { detail: 'Hay datos inválidos en el formulario.', errores: { nombre: 'El nombre es obligatorio' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await estable();

    expect(pantalla().querySelector('#nombre-error')!.textContent).toContain('El nombre es obligatorio');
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

    expect(texto()).toContain('Cambios guardados.');
  });

  it('un 409 (la categoría ya no existe) se muestra como error general', async () => {
    await abrir('/admin/prendas/7', prendaDePrueba());

    await guardar();
    backend
      .expectOne('/api/admin/prendas/7')
      .flush({ detail: 'La categoría elegida ya no existe. Recargá la pantalla y elegí otra.' }, { status: 409, statusText: 'Conflict' });
    await estable();

    expect(pantalla().querySelector('[role=alert]')!.textContent).toContain('La categoría elegida ya no existe');
  });

  it('una prenda que no existe lo dice', async () => {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/admin/prendas/99');
    backend.expectOne('/api/admin/categorias').flush([]);
    backend.expectOne('/api/admin/prendas/99').flush({ detail: 'No existe la prenda' }, { status: 404, statusText: 'Not Found' });
    await estable();

    expect(texto()).toContain('No encontramos esta prenda');
  });
});
