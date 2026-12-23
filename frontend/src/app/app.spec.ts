import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('es solo el lugar donde va cada pantalla: el encabezado y la barra los pone cada marco', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const app = fixture.nativeElement as HTMLElement;

    expect(app.querySelector('router-outlet')).toBeTruthy();
    expect(app.querySelector('header, nav, main')).toBeNull();
  });
});
