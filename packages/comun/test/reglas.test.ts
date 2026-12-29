import test from 'node:test';
import assert from 'node:assert/strict';
import { cromoSvg, tazoSvg, cabeceraSvg, tipoVigente, porcentajeBoceto, textoSobre, colorFranja, hoy, primerError, CambioTipo, Registro, AVATAR_INICIAL, TIPO_IDS, type DatosCromo } from '../src/index.ts';

const cromo: DatosCromo = { id: 'a1', cod: '001', nombre: 'Ana', apellidos: '<script>alert(1)</script>', deporte: 'Fútbol & más', dorsal: '7', color1: '#D2142F', color2: '#FFFFFF', foto: '/x".png', avatar: AVATAR_INICIAL, tipo: { id: 'temp', evento: '', dias: null }, tazos: [] };

test('Preparándose pasa a Compitiendo el día de la prueba y vuelve a En temporada al terminar', () => {
  const t = { tipo: 'prep', inicio: '2027-05-10', fin: '2027-05-12' } as const;
  assert.deepEqual(['2027-05-09', '2027-05-10', '2027-05-12', '2027-05-13'].map((d) => tipoVigente(t, d)), ['prep', 'comp', 'comp', 'temp']);
  assert.equal(tipoVigente({ tipo: 'prep', inicio: '2027-05-10' }, '2027-05-11'), 'temp');
});
test('Acaba de ganar dura 30 días y Compitiendo termina con la prueba', () => {
  assert.equal(tipoVigente({ tipo: 'oro', inicio: '2027-01-01' }, '2027-01-30'), 'oro');
  assert.equal(tipoVigente({ tipo: 'oro', inicio: '2027-01-01' }, '2027-01-31'), 'temp');
  assert.equal(tipoVigente({ tipo: 'comp', fin: '2027-01-02' }, '2027-01-02'), 'comp');
  assert.equal(tipoVigente({ tipo: 'comp', fin: '2027-01-02' }, '2027-01-03'), 'temp');
  assert.equal(tipoVigente({ tipo: 'equipo' }, '2030-01-01'), 'equipo');
});
test('el día se calcula en hora peninsular', () => assert.equal(hoy(new Date('2027-06-30T22:30:00Z')), '2027-07-01'));
test('el boceto se colorea entre los 60 días y el día de la prueba', () => assert.deepEqual([90, 60, 30, 0].map(porcentajeBoceto), [6, 6, 50, 100]));
test('el texto contrasta con la franja', () => {
  assert.equal(textoSobre('#FFD400'), '#14141E'); assert.equal(textoSobre('#1746D1'), '#FFFFFF');
  assert.equal(colorFranja('#FFFFFF', '#0B8A52'), '#0B8A52'); assert.equal(colorFranja('#FFFFFF', '#FFFFFF'), '#1C1C28');
});
test('todos los tipos se dibujan y ningún texto de usuario entra sin escapar', () => {
  for (const id of TIPO_IDS) for (const f of [cromoSvg, cabeceraSvg]) {
    const s = f({ ...cromo, tipo: { id, evento: '<b>', dias: 10 } });
    assert.ok(!s.includes('<script') && !s.includes('<b>') && !s.includes('x".png'), id); assert.ok(!/undefined|NaN/.test(s), id);
    assert.equal(s.match(/<g[ >]/g)!.length, s.match(/<\/g>/g)!.length, id);
  }
  assert.ok(!tazoSvg({ titulo: '"><img>', anio: 2026, metal: 'oro', dibujo: 'copa' }, 'url(x)', '#FFFFFF').includes('<img'));
});
test('los esquemas dan mensajes que se entienden', () => {
  assert.equal(primerError(CambioTipo, { tipo: 'prep', evento: 'Copa' }), 'Indica cuándo empieza.');
  assert.equal(primerError(CambioTipo, { tipo: 'equipo' }), null);
  assert.equal(primerError(Registro, { nombre: 'A', apellidos: 'B', usuario: '@ana.b', correo: 'x@y.es', clave: '12345678' }), null);
  assert.match(primerError(Registro, { nombre: '', apellidos: 'B', usuario: 'ana', correo: 'x@y.es', clave: '12345678' })!, /Nombre/);
});
