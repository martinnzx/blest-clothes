import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { MENSAJE_GENERAL, linkWhatsApp } from '../whatsapp';
import { Layout } from './layout';

@Component({ template: '<p>pantalla del catálogo</p>' })
class CatalogoFalso {}

describe('Layout público del catálogo', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: Layout,
            children: [{ path: '', component: CatalogoFalso }],
          },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create('/');
  });

  const pantalla = () => harness.fixture.nativeElement as HTMLElement;

  it('muestra la pantalla hija y el link general de WhatsApp en el pie (CA-9, CA-10)', () => {
    expect(pantalla().textContent).toContain('pantalla del catálogo');

    const link = pantalla().querySelector<HTMLAnchorElement>('footer a')!;
    expect(link).toBeTruthy();
    expect(link.textContent).toContain('Escribinos por WhatsApp');
    expect(link.textContent).toContain('(se abre WhatsApp)');
    expect(link.getAttribute('href')).toBe(linkWhatsApp(MENSAJE_GENERAL));
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
