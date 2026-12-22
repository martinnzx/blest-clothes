import { ItemParaAgregar, VentaEnCurso } from './venta-en-curso';

const topNegro: ItemParaAgregar = {
  varianteId: 1,
  prenda: 'Top Morley',
  talle: 'M',
  color: 'Negro',
  precio: 18000,
  stock: 3,
};

const vestidoRojo: ItemParaAgregar = {
  varianteId: 2,
  prenda: 'Vestido Satin',
  talle: 'S',
  color: 'Rojo',
  precio: 35000,
  stock: 2,
};

function crearVenta(fecha = '2026-12-21') {
  let contador = 0;
  return new VentaEnCurso(fecha, () => `clave-${++contador}`);
}

describe('VentaEnCurso', () => {
  it('arranca vacía, con la fecha inicial y sin poder confirmarse', () => {
    const venta = crearVenta('2026-12-21');

    expect(venta.lineas()).toEqual([]);
    expect(venta.fecha()).toBe('2026-12-21');
    expect(venta.medioPago()).toBeNull();
    expect(venta.subtotal()).toBe(0);
    expect(venta.total()).toBe(0);
    expect(venta.sePuedeConfirmar()).toBe(false);
    expect(venta.avisoDescuento()).toBe(false);
    expect(venta.clave()).toBe('clave-1');
  });

  it('agrega combinaciones y si se repite suma 1 sin pasar el stock', () => {
    const venta = crearVenta();

    venta.agregar(topNegro);
    venta.agregar(topNegro);
    venta.agregar(topNegro);
    venta.agregar(topNegro); // stock es 3: no pasa de 3

    expect(venta.lineas()).toHaveLength(1);
    expect(venta.lineas()[0].cantidad).toBe(3);
    expect(venta.subtotal()).toBe(54000);
    expect(venta.total()).toBe(54000);
    expect(venta.sePuedeConfirmar()).toBe(true);
  });

  it('ignora combinaciones sin stock', () => {
    const venta = crearVenta();
    const claveInicial = venta.clave();

    venta.agregar({ ...topNegro, stock: 0 });

    expect(venta.lineas()).toEqual([]);
    expect(venta.clave()).toBe(claveInicial);
  });

  it('acota cambiarCantidad entre 1 y el mínimo entre stock y 999', () => {
    const venta = crearVenta();
    const muchoStock: ItemParaAgregar = { ...topNegro, varianteId: 9, stock: 1500 };

    venta.agregar(topNegro);
    venta.cambiarCantidad(topNegro.varianteId, 10);
    expect(venta.lineas()[0].cantidad).toBe(3);

    venta.cambiarCantidad(topNegro.varianteId, 0);
    expect(venta.lineas()[0].cantidad).toBe(1);

    venta.agregar(muchoStock);
    venta.cambiarCantidad(muchoStock.varianteId, 1200);
    expect(venta.lineas()[1].cantidad).toBe(999);
  });

  it('quita líneas y actualiza subtotal y sePuedeConfirmar', () => {
    const venta = crearVenta();
    venta.agregar(topNegro);
    venta.agregar(vestidoRojo);

    venta.quitar(topNegro.varianteId);
    expect(venta.lineas().map((l) => l.varianteId)).toEqual([2]);
    expect(venta.subtotal()).toBe(35000);

    venta.quitar(vestidoRojo.varianteId);
    expect(venta.lineas()).toEqual([]);
    expect(venta.sePuedeConfirmar()).toBe(false);
  });

  it('permite editar el total a mano y al cambiar líneas vuelve al calculado con aviso (CA-11)', () => {
    const venta = crearVenta();
    venta.agregar(topNegro);
    venta.escribirTotal(15000);

    expect(venta.subtotal()).toBe(18000);
    expect(venta.total()).toBe(15000);
    expect(venta.avisoDescuento()).toBe(false);
    expect(venta.sePuedeConfirmar()).toBe(true);

    // Al agregar otra prenda vuelve al calculado y enciende el aviso
    venta.agregar(vestidoRojo);
    expect(venta.total()).toBe(53000);
    expect(venta.avisoDescuento()).toBe(true);

    // Descartar el aviso lo apaga
    venta.descartarAvisoDescuento();
    expect(venta.avisoDescuento()).toBe(false);

    // Volver a escribir otro total también apaga el aviso
    venta.escribirTotal(50000);
    venta.quitar(vestidoRojo.varianteId);
    expect(venta.avisoDescuento()).toBe(true);
    venta.escribirTotal(16000);
    expect(venta.avisoDescuento()).toBe(false);
  });

  it('deshabilita confirmar con total inválido (null, 0, negativo o decimal)', () => {
    const venta = crearVenta();
    venta.agregar(topNegro);

    for (const invalido of [null, 0, -500, 1500.5, Number.NaN]) {
      venta.escribirTotal(invalido);
      expect(venta.sePuedeConfirmar()).toBe(false);
    }

    venta.escribirTotal(15000);
    expect(venta.sePuedeConfirmar()).toBe(true);
  });

  it('renueva la clave de idempotencia ante cualquier cambio de la venta', () => {
    const venta = crearVenta();
    const claves = new Set<string>([venta.clave()]);

    venta.agregar(topNegro);
    claves.add(venta.clave());

    venta.cambiarCantidad(topNegro.varianteId, 2);
    claves.add(venta.clave());

    venta.escribirTotal(30000);
    claves.add(venta.clave());

    venta.alternarMedioPago('EFECTIVO');
    claves.add(venta.clave());

    venta.alternarMedioPago('EFECTIVO'); // lo saca → vuelve a null
    expect(venta.medioPago()).toBeNull();
    claves.add(venta.clave());

    venta.cambiarFecha('2026-12-20');
    claves.add(venta.clave());

    expect(claves.size).toBe(7);

    // Descartar aviso NO cambia la venta ni la clave
    const claveActual = venta.clave();
    venta.descartarAvisoDescuento();
    expect(venta.clave()).toBe(claveActual);
  });

  it('arma el pedido para el POST con la clave actual y las líneas', () => {
    const venta = crearVenta('2026-12-21');
    venta.agregar(topNegro);
    venta.agregar(topNegro);
    venta.agregar(vestidoRojo);
    venta.escribirTotal(65000);
    venta.alternarMedioPago('TRANSFERENCIA');

    expect(venta.aPedido()).toEqual({
      clave: venta.clave(),
      fecha: '2026-12-21',
      total: 65000,
      medioPago: 'TRANSFERENCIA',
      lineas: [
        { varianteId: 1, cantidad: 2 },
        { varianteId: 2, cantidad: 1 },
      ],
    });
  });
});
