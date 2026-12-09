const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { EXERCICIOS, ILUSTRACOES, doGrupo, separarGrupos, nomeDosGrupos, tempoDe } = require('../docs/exercicios.js');
const ex = (...l) => l.map((nome) => ({ nome })), forma = (b) => b.map((x) => [x.grupo, x.exercicios.length]);
test('menu completo, sem repetição na subcategoria', () => {
  assert.equal(Object.keys(EXERCICIOS).length, 12);
  Object.values(EXERCICIOS).flatMap(Object.values).forEach((l) => assert.equal(new Set(l).size, l.length));
});
test('reabrir o dia devolve os mesmos grupos, mesmo com exercício em dois grupos', () => {
  assert.deepEqual(forma(separarGrupos('Bíceps + Antebraços', ex('Rosca direta W', 'Rosca martelo', 'Rosca inversa'))), [['Bíceps', 1], ['Antebraços', 2]]);
  assert.deepEqual(forma(separarGrupos('Peito + Tríceps', ex('Peck deck', 'Crucifixo inclinado', 'Tríceps corda'))), [['Peito', 2], ['Tríceps', 1]]);
});
test('treino antigo, fora do menu, não se perde nem muda de ordem', () => {
  const l = ex('Supino da casa', 'Peck deck', 'Tríceps corda', 'Outro meu'), b = separarGrupos('Peito e tríceps', l);
  assert.deepEqual(b.flatMap((x) => x.exercicios), l); assert.deepEqual(b.map((x) => x.grupo), ['Outros', 'Peito', 'Tríceps', 'Outros']);
});
test('nome cabe no servidor e tempo é reconhecido', () => {
  assert.ok(nomeDosGrupos(Object.keys(EXERCICIOS).map((grupo) => ({ grupo }))).length <= 60);
  assert.equal(nomeDosGrupos([{ grupo: 'Peito' }, { grupo: 'Tríceps' }, { grupo: 'Peito' }]), 'Peito + Tríceps');
  assert.ok(doGrupo('Cardio').every((n) => tempoDe(n).u === 'min')); assert.equal(tempoDe('Prancha frontal').u, 's'); assert.equal(tempoDe('Agachamento'), null);
});
test('toda ilustração aponta para um exercício do menu e um arquivo que existe', () => {
  const todos = Object.keys(EXERCICIOS).flatMap(doGrupo);
  for (const [nome, id] of Object.entries(ILUSTRACOES)) { assert.ok(todos.includes(nome), nome); assert.ok(fs.existsSync(path.join(__dirname, '../docs/img', id + '.webp')), id); }
});
