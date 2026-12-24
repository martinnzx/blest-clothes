import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AlertaStock } from '../dashboard-api';
import { Alertas } from './alertas';

describe('Alertas de stock', () => {
  let fixture: ComponentFixture<Alertas>;

  const alerta = (id: number, cambios: Partial<AlertaStock> = {}): AlertaStock => ({
    prendaId: id,
    nombre: `Prenda ${id}`,
    portadaUrl: null,
    variantes: [{ talle: 'S', color: 'Negro', stock: 1 }],
    ...cambios,
  });

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const tarjetas = () => [...pantalla().querySelectorAll('a[href^="/admin/prendas/"]')];

  const boton = () => pantalla().querySelector('button');

  async function renderizar(lista: AlertaStock[]) {
    fixture = TestBed.createComponent(Alertas);
    fixture.componentRef.setInput('alertas', lista);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
  });

  it('muestra los tres textos de stock con sus colores y el enlace a la prenda', async () => {
    await renderizar([
      alerta(7, {
        nombre: 'Top Morley',
        portadaUrl: '/api/public/fotos/top-min.jpg',
        variantes: [
          { talle: 'S', color: 'Negro', stock: 0 },
          { talle: 'M', color: 'Blanco', stock: 1 },
          { talle: 'L', color: 'Rojo', stock: 2 },
        ],
      }),
    ]);
    boton()!.click(); // en la fila entran dos talles; desplegada se ven los tres
    await fixture.whenStable();

    expect(texto()).toContain('Para reponer');
    expect(tarjetas()).toHaveLength(1);
    expect(tarjetas()[0].getAttribute('href')).toBe('/admin/prendas/7');

    const lineas = [...tarjetas()[0].querySelectorAll('ul li')];
    expect(lineas.map((li) => li.textContent?.trim())).toEqual([
      'S negro: agotado',
      'M blanco: queda 1',
      'L rojo: quedan 2',
    ]);
    // Lo que todavía se puede reponer a tiempo resalta; lo agotado, no
    expect(lineas.map((li) => li.classList.contains('text-marca'))).toEqual([false, true, true]);
  });

  it('en la fila muestra hasta dos talles y cuántos faltan (CA-40)', async () => {
    const talles = ['S', 'M', 'L', 'XL'].map((talle) => ({ talle, color: 'Negro', stock: 0 }));
    await renderizar([alerta(1, { variantes: talles }), alerta(2)]);
    const lineas = () =>
      [...tarjetas()[0].querySelectorAll('ul li')].map((li) => li.textContent?.trim());

    expect(lineas()).toEqual(['S negro: agotado', 'M negro: agotado', 'y 2 más']);
    // Las dos prendas entran, pero no todos los talles: el botón aparece igual (CA-41)
    expect(boton()!.textContent?.trim()).toBe('Ver las 2');

    boton()!.click();
    await fixture.whenStable();
    expect(lineas()).toEqual([
      'S negro: agotado',
      'M negro: agotado',
      'L negro: agotado',
      'XL negro: agotado',
    ]);
  });

  it('si en la fila se ve todo, el botón no aparece (CA-41)', async () => {
    await renderizar([alerta(1), alerta(2), alerta(3), alerta(4), alerta(5)]);

    expect(tarjetas()).toHaveLength(5);
    expect(boton()).toBeNull();
  });

  it('con 6 alertas muestra 5 y "Ver las 6"; despliega todas y sigue abierta al cambiar los datos', async () => {
    const seis = [alerta(1), alerta(2), alerta(3), alerta(4), alerta(5), alerta(6)];
    await renderizar(seis);

    expect(tarjetas()).toHaveLength(5);
    expect(boton()!.textContent?.trim()).toBe('Ver las 6');
    expect(boton()!.getAttribute('aria-expanded')).toBe('false');

    boton()!.click();
    await fixture.whenStable();

    expect(tarjetas()).toHaveLength(6);
    expect(boton()!.textContent?.trim()).toBe('Ver menos');
    expect(boton()!.getAttribute('aria-expanded')).toBe('true');

    // Llegan datos nuevos con 7 alertas: la lista permanece desplegada y respeta el orden recibido
    fixture.componentRef.setInput('alertas', [...seis, alerta(7, { nombre: 'Alfa' })]);
    await fixture.whenStable();

    expect(tarjetas()).toHaveLength(7);
    expect(tarjetas().map((a) => a.getAttribute('href'))).toEqual([
      '/admin/prendas/1',
      '/admin/prendas/2',
      '/admin/prendas/3',
      '/admin/prendas/4',
      '/admin/prendas/5',
      '/admin/prendas/6',
      '/admin/prendas/7',
    ]);

    boton()!.click();
    await fixture.whenStable();
    expect(tarjetas()).toHaveLength(5);
    expect(boton()!.textContent?.trim()).toBe('Ver las 7');
  });

  it('sin alertas muestra el mensaje de que no hay nada para reponer', async () => {
    await renderizar([]);

    expect(texto()).toContain('No hay nada para reponer.');
    expect(tarjetas()).toHaveLength(0);
    expect(boton()).toBeNull();
  });
});
