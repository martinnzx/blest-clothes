import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { apretarEscape, simularDialogo } from '../../../testing/dialogo-de-prueba';
import { Confirmacion, HojaConfirmacion } from './confirmacion';

@Component({ template: '' })
class OtraPantalla {}

/** Termina de descargar la pantalla lenta. */
let descargar: () => void;
const pantallaLenta = () =>
  new Promise<typeof OtraPantalla>((r) => (descargar = () => r(OtraPantalla)));

describe('Confirmacion', () => {
  let fixture: ComponentFixture<HojaConfirmacion>;
  let confirmacion: Confirmacion;

  const dialogo = () =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>('dialog')!;
  const boton = (nombre: string) =>
    [...dialogo().querySelectorAll('button')].find((b) => b.textContent?.trim() === nombre)!;
  const unInstante = () => new Promise((r) => setTimeout(r));

  beforeAll(simularDialogo);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'otra', component: OtraPantalla },
          { path: 'lenta', loadComponent: pantallaLenta },
        ]),
      ],
    });
    fixture = TestBed.createComponent(HojaConfirmacion);
    confirmacion = TestBed.inject(Confirmacion);
    await fixture.whenStable();
  });

  async function preguntar(titulo = '¿Anular la venta?') {
    const respuesta = confirmacion.preguntar({
      titulo,
      detalle: 'El stock vuelve a las prendas.',
      accion: 'Anular venta',
      peligro: true,
    });
    await fixture.whenStable();
    return { respuesta }; // adentro de un objeto: si no, el await esperaría también la respuesta
  }

  it('sin preguntas está cerrada', () => {
    expect(dialogo().open).toBe(false);
  });

  it('muestra la pregunta, con "Volver" primero', async () => {
    const { respuesta } = await preguntar();

    expect(dialogo().open).toBe(true);
    const nombre = dialogo().querySelector(`#${dialogo().getAttribute('aria-labelledby')}`);
    expect(nombre?.textContent?.trim()).toBe('¿Anular la venta?');
    const detalle = dialogo().querySelector(`#${dialogo().getAttribute('aria-describedby')}`);
    expect(detalle?.textContent?.trim()).toBe('El stock vuelve a las prendas.');
    const botones = [...dialogo().querySelectorAll('button')].map((b) => b.textContent?.trim());
    expect(botones).toEqual(['Volver', 'Anular venta']);

    boton('Volver').click();
    await respuesta;
  });

  it('confirmar responde que sí y cierra la hoja', async () => {
    const { respuesta } = await preguntar();

    boton('Anular venta').click();

    expect(await respuesta).toBe(true);
    await fixture.whenStable();
    expect(dialogo().open).toBe(false);
  });

  it('"Volver" responde que no y cierra la hoja', async () => {
    const { respuesta } = await preguntar();

    boton('Volver').click();

    expect(await respuesta).toBe(false);
    await fixture.whenStable();
    expect(dialogo().open).toBe(false);
  });

  it('Escape responde que no', async () => {
    const { respuesta } = await preguntar();

    apretarEscape(dialogo());

    expect(await respuesta).toBe(false);
  });

  it('tocar afuera responde que no', async () => {
    const { respuesta } = await preguntar();

    dialogo().click();

    expect(await respuesta).toBe(false);
  });

  it('al cambiar de pantalla responde que no y cierra la hoja', async () => {
    const { respuesta } = await preguntar();

    await TestBed.inject(Router).navigateByUrl('/otra');

    expect(await respuesta).toBe(false);
    await fixture.whenStable();
    expect(dialogo().open).toBe(false);
  });

  it('si se preguntó mientras se descargaba la otra pantalla, al abrirse responde que no', async () => {
    const cambio = TestBed.inject(Router).navigateByUrl('/lenta');
    await unInstante();
    const respuesta = confirmacion.preguntar({ titulo: '¿Borrar la foto 1?', accion: 'Borrar' });

    descargar();
    await cambio;

    expect(await respuesta).toBe(false);
    await fixture.whenStable();
    expect(dialogo().open).toBe(false);
  });

  it('si solo cambian los filtros de la pantalla (una búsqueda que se aplica), la pregunta sigue', async () => {
    await preguntar();

    await TestBed.inject(Router).navigate([], { queryParams: { q: 'top' }, replaceUrl: true });
    await fixture.whenStable();

    expect(dialogo().open).toBe(true);
    confirmacion.responder(false);
  });

  it('una segunda pregunta contesta que no a la primera y ocupa su lugar', async () => {
    const primera = await preguntar('¿Borrar la foto 1?');
    const segunda = await preguntar('¿Borrar la foto 2?');

    expect(await primera.respuesta).toBe(false);
    await unInstante(); // el aviso de cierre de la primera no contesta la segunda
    expect(dialogo().open).toBe(true);
    expect(dialogo().textContent).toContain('¿Borrar la foto 2?');

    boton('Anular venta').click();
    expect(await segunda.respuesta).toBe(true);
  });

  it('se puede volver a preguntar después de una respuesta', async () => {
    const primera = await preguntar();
    boton('Volver').click();
    await primera.respuesta;
    await fixture.whenStable();

    const segunda = await preguntar();
    await unInstante();
    expect(dialogo().open).toBe(true);
    boton('Anular venta').click();

    expect(await segunda.respuesta).toBe(true);
  });
});
