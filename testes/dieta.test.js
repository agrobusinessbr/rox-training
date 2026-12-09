const test = require('node:test'), assert = require('node:assert/strict');
const { ALIMENTOS, RESTRICOES, calcularMetas, criarReceita, MOLDES } = require('../docs/dieta.js');
const P = { objetivo: 'emagrecimento', altura: 175, nascimento: '1990-01-01', sexo: 'm', atividade: 'moderada', proteina: null, carbo: null };
test('metas por kg, ajuste do personal e bloqueios', () => {
  const m = calcularMetas(P, 100, '2026-12-08'); assert.deepEqual([m.proteina, m.carbo], [200, 250]);
  assert.equal(calcularMetas({ ...P, proteina: 1.8, carbo: 3 }, 100, '2026-12-08').proteina, 180);
  assert.ok(calcularMetas({ ...P, nascimento: '2010-01-01' }, 70, '2026-12-08').bloqueio);
  assert.ok(calcularMetas(P, 55, '2026-12-08').bloqueio);
});
test('receita nunca usa restrição nem alimento recusado', () => {
  const metas = calcularMetas(P, 90, '2026-12-08');
  for (let n = 0; n < 6000; n++) {
    const restr = Object.keys(RESTRICOES).filter(() => Math.random() < 0.35), al = {};
    ALIMENTOS.forEach((a) => { const x = Math.random(); if (x < 0.2) al[a.id] = 'nao'; else if (x < 0.4) al[a.id] = 'gosto'; else if (x < 0.5) al[a.id] = 'casa'; });
    const r = criarReceita('calj'[n % 4], al, restr, n % 2 ? metas : null); if (!r) continue;
    r.itens.forEach((i) => { const a = ALIMENTOS.find((x) => x.id === i.id); assert.notEqual(al[i.id], 'nao'); assert.ok(!a.contem.some((c) => restr.includes(c)), i.id); assert.ok(!(restr.includes('carne') && a.contem.includes('peixe'))); });
  }
  assert.equal(Object.keys(MOLDES).length, 4);
});
