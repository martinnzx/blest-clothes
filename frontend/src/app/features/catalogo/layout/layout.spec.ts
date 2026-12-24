import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { AccionFija } from '../../../shared/ui/accion-fija';
import { Buscador } from '../buscador';
import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';
import { Layout } from './layout';

@Component({ template: '<p>pantalla de inicio</p>' })
class InicioFalso {}

@Component({ template: '<p>pantalla del catálogo</p>' })
class CatalogoFalso {}

@Component({
  imports: [AccionFija],
  template: '<app-accion-fija><a href="#">Consultar por WhatsApp</a></app-accion-fija>',
})
class PrendaFalsa {}

describe('Layout público del catálogo', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: Layout,
            children: [
              { path: '', pathMatch: 'full', component: InicioFalso, data: { cinta: true } },
              { path: 'prendas', component: CatalogoFalso },
              { path: 'prendas/:id', component: PrendaFalsa, data: { sinWhatsApp: true } },
            ],
          },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create('/');
    await harness.fixture.whenStable();
  });

  const pantalla = () => harness.fixture.nativeElement as HTMLElement;
  const destinos = () => [...pantalla().querySelectorAll<HTMLAnchorElement>('app-barra a')];
  const destino = (nombre: string) => destinos().find((a) => a.textContent?.includes(nombre))!;

  it('muestra la pantalla hija, el logo con el link al inicio y la barra, sin pie (CA-14)', () => {
    expect(pantalla().textContent).toContain('pantalla de inicio');
    expect(
      pantalla().querySelector('header a[aria-label="Blest, ir al inicio"]')?.getAttribute('href'),
    ).toBe('/');
    expect(destinos()).toHaveLength(4);
    expect(['Inicio', 'Catálogo', 'Buscar', 'WhatsApp'].every((n) => destino(n))).toBe(true);
    expect(pantalla().querySelector('footer')).toBeNull();
  });

  it('WhatsApp abre el mensaje general en otra pestaña (CA-16; CA-9 y CA-10 de la 004)', () => {
    const link = destino('WhatsApp');

    expect(link.textContent).toContain('(se abre WhatsApp)');
    expect(link.getAttribute('href')).toBe(linkWhatsApp(MENSAJE_GENERAL));
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('marca una sola pantalla como actual, también con filtros en la URL', async () => {
    const actuales = () =>
      destinos()
        .filter((a) => a.getAttribute('aria-current') === 'page')
        .map((a) => a.textContent?.trim());
    expect(actuales()).toEqual(['Inicio']);

    await harness.navigateByUrl('/prendas?categoriaId=3');
    await harness.fixture.whenStable();

    expect(actuales()).toEqual(['Catálogo']);
  });

  it('la cinta de avisos va solo en el inicio (CA-6)', async () => {
    expect(pantalla().textContent).toContain('Envíos a todo el país. Comprás por WhatsApp');

    await harness.navigateByUrl('/prendas');
    await harness.fixture.whenStable();

    expect(pantalla().textContent).not.toContain('Envíos a todo el país');
  });

  it('"Buscar" conserva los filtros y "Catálogo" los saca', async () => {
    await harness.navigateByUrl('/prendas?categoriaId=3');
    await harness.fixture.whenStable();
    expect(destino('Buscar').getAttribute('href')).toBe('/prendas?categoriaId=3');

    destino('Catálogo').click();
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/prendas');
  });

  it('"Buscar" pide el foco del buscador, salvo que se abra en otra pestaña (CA-15)', () => {
    const pedir = vi.spyOn(TestBed.inject(Buscador), 'pedir');

    destino('Buscar').dispatchEvent(new MouseEvent('click', { ctrlKey: true, cancelable: true }));
    expect(pedir).not.toHaveBeenCalled();

    destino('Buscar').click();
    expect(pedir).toHaveBeenCalledOnce();
  });

  it('en la computadora, los cuatro van en el encabezado, y en una prenda sin WhatsApp (CA-29)', async () => {
    const enElEncabezado = () =>
      [...pantalla().querySelectorAll<HTMLAnchorElement>('header a:not([aria-label])')].map((a) =>
        a.textContent?.replace('(se abre WhatsApp)', '').trim(),
      );
    const marcado = () =>
      pantalla().querySelector('header [aria-current="page"]')?.textContent?.trim();
    expect(enElEncabezado()).toEqual(['Inicio', 'Catálogo', 'Buscar', 'WhatsApp']);
    expect(marcado()).toBe('Inicio');

    await harness.navigateByUrl('/prendas/4');
    await harness.fixture.whenStable();

    expect(enElEncabezado()).toEqual(['Inicio', 'Catálogo', 'Buscar']);
    expect(marcado()).toBe('Catálogo');
  });

  it('una acción fija saca la barra, que vuelve al salir de esa pantalla (CA-25)', async () => {
    await harness.navigateByUrl('/prendas/4');
    await harness.fixture.whenStable();
    expect(pantalla().querySelector('app-barra')).toBeNull();

    await harness.navigateByUrl('/');
    await harness.fixture.whenStable();
    expect(pantalla().querySelector('app-barra')).toBeTruthy();
  });
});
