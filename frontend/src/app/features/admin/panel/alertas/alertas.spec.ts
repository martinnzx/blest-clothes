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

    expect(texto()).toContain('Stock bajo');
    expect(texto()).toContain('1 prenda');
    expect(tarjetas()).toHaveLength(1);
    expect(tarjetas()[0].getAttribute('href')).toBe('/admin/prendas/7');

    const lineas = [...tarjetas()[0].querySelectorAll('ul li')];
    expect(lineas.map((li) => li.textContent?.trim())).toEqual([
      'S · Negro: agotado',
      'M · Blanco: queda 1',
      'L · Rojo: quedan 2',
    ]);
    expect(lineas[0].classList.contains('text-error')).toBe(true);
    expect(lineas[1].classList.contains('text-alerta')).toBe(true);
    expect(lineas[2].classList.contains('text-alerta')).toBe(true);
  });

  it('con 5 alertas exactas muestra todas sin botón "Ver todas"', async () => {
    await renderizar([alerta(1), alerta(2), alerta(3), alerta(4), alerta(5)]);

    expect(texto()).toContain('5 prendas');
    expect(tarjetas()).toHaveLength(5);
    expect(pantalla().querySelector('button')).toBeNull();
  });

  it('con 6 alertas muestra 5 con "Ver todas (6)", despliega todas y sigue abierta al cambiar datos', async () => {
    const seis = [alerta(1), alerta(2), alerta(3), alerta(4), alerta(5), alerta(6)];
    await renderizar(seis);

    expect(texto()).toContain('6 prendas');
    expect(tarjetas()).toHaveLength(5);

    const boton = pantalla().querySelector('button')!;
    expect(boton.textContent?.trim()).toBe('Ver todas (6)');

    boton.click();
    await fixture.whenStable();

    expect(tarjetas()).toHaveLength(6);
    expect(pantalla().querySelector('button')).toBeNull();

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
  });

  it('sin alertas muestra el mensaje de que no hay nada para reponer', async () => {
    await renderizar([]);

    expect(texto()).toContain('No hay nada para reponer.');
    expect(tarjetas()).toHaveLength(0);
    expect(pantalla().querySelector('button')).toBeNull();
  });
});
