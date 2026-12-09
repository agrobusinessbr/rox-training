// Rode com: node --test testes/rox.test.js (Node 20+, sem instalar nada)
// Os mesmos cenários passam pelo banco em memória e por Google.gs com os serviços imitados.
const test = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const { createHmac } = require('node:crypto');
const { ambienteMemoria } = require('./memoria.js');
const fonte = (f) => fs.readFileSync(path.join(__dirname, '../apps-script', f), 'utf8');
const FOTO = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5]).toString('base64');

function montar(tipo) {
  const g = { console };
  if (tipo === 'google') require('./google-falso.js')(g);
  vm.createContext(g);
  vm.runInContext(fonte('Nucleo.gs') + fonte('Evolucao.gs') + (tipo === 'google' ? fonte('Google.gs') : '') + ';this.T=TABELAS;', g);
  let amb, atender;
  if (tipo === 'google') {
    g.menuPreparar(); amb = g.ambienteGoogle_();
    atender = (p) => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(p) } }).t);
  } else {
    amb = ambienteMemoria(g.T, { hmac: (t) => createHmac('sha256', 'x').update(t).digest('hex') });
    atender = (p) => JSON.parse(JSON.stringify(g.atender(amb, JSON.parse(JSON.stringify(p)))));
  }
  const pedir = (token, rota, dados) => atender({ token, rota, dados });
  const ok = (...a) => { const r = pedir(...a); assert.ok(r.ok, a[1] + ': ' + r.erro); return r.dados; };
  const nega = (codigo, ...a) => assert.equal(pedir(...a).codigo, codigo, a[1]);
  const entrar = (a) => ok(null, 'entrar', { login: a.login, senha: a.senha }).token;
  const p1 = g.criarUsuario(amb, 'personal', 'Carla Mendes'), p2 = g.criarUsuario(amb, 'personal', 'Davi Rocha');
  return { g, amb, ok, nega, entrar, P1: entrar(p1), P2: entrar(p2) };
}
const EX = [{ nome: 'Supino reto', series: 2, reps: 10, carga: 40 }, { nome: '=Remada', series: 1, reps: 12, carga: 32.5 }];

for (const tipo of ['memoria', 'google']) {
  test(tipo + ': cada um só alcança o que é seu', () => {
    const { ok, nega, entrar, P1, P2 } = montar(tipo);
    const ana = ok(P1, 'personal.criarAluno', { nome: 'Ana Souza' }), outra = ok(P2, 'personal.criarAluno', { nome: 'Ana Souza' });
    assert.equal(ana.login, 'ana.souza'); assert.equal(outra.login, 'ana.souza2');
    const A = entrar(ana), B = entrar(outra);
    const rotas = ['ficha', 'novaSenha', 'salvarDia', 'comentar', 'apagarComentario', 'lancarAvaliacao', 'apagarAvaliacao', 'foto', 'analisarSemana', 'salvarSemanal', 'salvarMetas'];
    for (const r of rotas) {
      nega('nao_encontrado', P2, 'personal.' + r, { alunoId: ana.id });
      nega('proibido', A, 'personal.' + r, { alunoId: ana.id });
      nega('sessao', null, 'personal.' + r, { alunoId: ana.id });
    }
    nega('proibido', A, 'personal.painel'); nega('proibido', A, 'personal.criarAluno', { nome: 'x' }); nega('proibido', P1, 'aluno.tudo');
    assert.deepEqual(ok(P1, 'personal.painel').alunos.map((a) => a.id), [ana.id]);
    for (let d = 1; d < 8; d++) ok(P1, 'personal.salvarDia', { alunoId: ana.id, dia: d, nome: 'A', exercicios: EX });
    const t = ok(A, 'aluno.iniciar');
    nega('nao_encontrado', B, 'aluno.registrarSerie', { treinoId: t.id, exercicio: 0, numero: 1, reps: 1, carga: 1 });
    nega('nao_encontrado', B, 'aluno.concluir', { treinoId: t.id });
    nega('nao_encontrado', P2, 'personal.comentar', { alunoId: outra.id, treinoId: t.id, texto: 'x' });
    const f = ok(P1, 'personal.lancarAvaliacao', { alunoId: ana.id, data: '2026-01-05', bio: { peso_kg: 61.5 }, fotos: [FOTO] });
    const fotoId = f.avaliacoes[0].fotos[0];
    nega('nao_encontrado', P2, 'personal.foto', { alunoId: outra.id, fotoId });
    assert.equal(ok(P1, 'personal.foto', { alunoId: ana.id, fotoId }).jpeg, FOTO);
    assert.deepEqual(f.avaliacoes[0].bio, { peso_kg: 61.5 });
    assert.equal(ok(P1, 'personal.apagarAvaliacao', { alunoId: ana.id, id: f.avaliacoes[0].id }).avaliacoes.length, 0);
  });

  test(tipo + ': séries são a fonte do relatório', () => {
    const { amb, ok, nega, entrar, P1 } = montar(tipo);
    const ana = ok(P1, 'personal.criarAluno', { nome: 'Ana' }), A = entrar(ana), alunoId = ana.id;
    nega('invalido', A, 'aluno.iniciar');
    for (let d = 1; d < 8; d++) ok(P1, 'personal.salvarDia', { alunoId, dia: d, nome: 'A', exercicios: EX });
    const t = ok(A, 'aluno.iniciar'), s = (exercicio, numero, reps, carga) => ({ treinoId: t.id, exercicio, numero, reps, carga });
    assert.equal(ok(A, 'aluno.iniciar').id, t.id);
    nega('invalido', A, 'aluno.concluir', { treinoId: t.id });
    nega('ordem', A, 'aluno.registrarSerie', s(1, 1, 10, 10));
    ok(A, 'aluno.registrarSerie', s(0, 1, 10, 40));
    ok(A, 'aluno.registrarSerie', s(0, 1, 9, 40)); // reenvio corrige, não duplica
    // mudar a programação no meio não altera o treino em andamento
    let f;
    for (let d = 1; d < 8; d++) f = ok(P1, 'personal.salvarDia', { alunoId, dia: d, nome: 'B', exercicios: [EX[0]] });
    assert.equal(f.programacao.every((d) => d.nome === 'B' && d.exercicios.length === 1), true);
    assert.equal(amb.ler('exercicios').length, 7);
    ok(A, 'aluno.registrarSerie', s(0, 2, 8, 42.5)); ok(A, 'aluno.registrarSerie', s(1, 1, 12, 32.5));
    assert.equal(amb.ler('series').length, 3);
    const c = { treinoId: t.id, cardio: [{ tipo: 'Esteira', minutos: 20, intensidade: 'media' }] };
    nega('invalido', A, 'aluno.concluir', { treinoId: t.id, cardio: [{ tipo: 'Esteira', minutos: 20, intensidade: 'leve' }] });
    ok(A, 'aluno.concluir', c); ok(A, 'aluno.concluir', c);
    assert.equal(amb.ler('cardio').length, 1);
    nega('fechado', A, 'aluno.registrarSerie', s(0, 1, 1, 1)); nega('fechado', A, 'aluno.iniciar');
    f = ok(P1, 'personal.ficha', { alunoId });
    assert.deepEqual([f.treinos[0].seriesFeitas, f.treinos[0].seriesPrevistas, f.treinos[0].volume], [3, 3, 9 * 40 + 8 * 42.5 + 12 * 32.5]);
    assert.deepEqual(f.progressao.map((e) => [e.nome, e.recorde]), [['=Remada', 32.5], ['Supino reto', 42.5]]);
    const k = ok(P1, 'personal.comentar', { alunoId, treinoId: t.id, texto: '+ carga na próxima' });
    assert.equal(ok(A, 'aluno.tudo').comentarios[0].texto, '+ carga na próxima');
    ok(P1, 'personal.apagarComentario', { alunoId, id: k.comentarios[0].id });
    assert.equal(ok(A, 'aluno.tudo').comentarios.length, 0);
  });

  test(tipo + ': senha e sessão', () => {
    const { amb, ok, nega, entrar, P1 } = montar(tipo);
    const ana = ok(P1, 'personal.criarAluno', { nome: 'Ana' }), A = entrar(ana);
    assert.ok(!JSON.stringify(amb.ler('usuarios')).includes(ana.senha));
    nega('sessao', A.slice(0, -1) + (A.endsWith('0') ? '1' : '0'), 'aluno.tudo');
    const nova = ok(P1, 'personal.novaSenha', { alunoId: ana.id });
    nega('sessao', A, 'aluno.tudo'); entrar(nova);
    for (let i = 0; i < 8; i++) nega('invalido', null, 'entrar', { login: 'ana', senha: 'errada' });
    nega('bloqueado', null, 'entrar', { login: 'ana', senha: nova.senha });
    nega('invalido', null, 'constructor');
  });

  test(tipo + ': relatório semanal, peso, perfil, dieta e frases', () => {
    const { g, amb, ok, nega, entrar, P1, P2 } = montar(tipo);
    const ana = ok(P1, 'personal.criarAluno', { nome: 'Ana' }), bia = ok(P2, 'personal.criarAluno', { nome: 'Bia' }), alunoId = ana.id, A = entrar(ana), B = entrar(bia);
    const hoje = amb.hoje(), seg = g.somaDias(hoje, 1 - g.diaDaSemana(hoje)), S1 = g.somaDias(seg, -7), S2 = g.somaDias(seg, -14);
    ok(P1, 'personal.salvarDia', { alunoId, dia: 1, nome: 'A', exercicios: [EX[0], { nome: 'Agachamento', series: 1, reps: 8, carga: 60 }] });
    const treino = (id, data, linhas) => {
      const em = data + 'T20:00:00.000Z', nomes = [...new Set(linhas.map((l) => l[0]))];
      amb.inserir('treinos', [{ id, aluno_id: alunoId, data, nome: 'A', iniciado_em: em, concluido_em: data + 'T21:00:00.000Z', plano_json: JSON.stringify(nomes.map((nome) => ({ nome, series: linhas.filter((l) => l[0] === nome).length, reps: 10, carga: 40 }))) }]);
      const n = {}; amb.inserir('series', linhas.map(([nome, reps, carga]) => { n[nome] = (n[nome] || 0) + 1; return { id: `${id}-${nomes.indexOf(nome)}-${n[nome]}`, treino_id: id, aluno_id: alunoId, ordem_exercicio: nomes.indexOf(nome), exercicio: nome, numero: n[nome], reps, carga_kg: carga, rpe: '', registrado_em: em }; }));
    };
    treino('t1', S2, [['Supino reto', 10, 40], ['Supino reto', 10, 40], ['Agachamento', 8, 60], ['Máquina antiga', 10, 99]]);
    treino('t2', S1, [['SUPINO RETO', 10, 45], ['SUPINO RETO', 10, 45], ['Rosca', 10, 10]]);
    const pedido = { alunoId, segunda: S1, comparar: S2 };
    const c = ok(P1, 'personal.analisarSemana', pedido);
    assert.deepEqual(c.exercicios.map((e) => [e.chave, e.situacao, e.recorde]), [['agachamento', 'nao_realizado', false], ['rosca', 'primeiro', false], ['supino reto', 'mais_carga', true]]);
    assert.deepEqual([c.concluidos, c.previstos, c.recordes, c.minutos, c.volume, c.volumeAnterior], [1, 1, 1, 60, 1000, 800 + 480 + 990]);
    assert.equal(c.exercicios[2].variacao, 12.5);
    assert.deepEqual(c.historico.map((h) => h.volume), [0, 0, 0, 0, 2270, 1000]);
    nega('invalido', P1, 'personal.analisarSemana', { alunoId, segunda: S2, comparar: S1 });
    assert.equal(ok(P1, 'personal.ficha', { alunoId }).progressao.find((e) => e.chave === 'supino reto').sugestao.para, 47.5);
    ok(P1, 'personal.salvarSemanal', { ...pedido, mensagem: '', notas: {} });
    assert.equal(ok(A, 'aluno.tudo').semanais.length, 0); // rascunho não aparece
    nega('invalido', P1, 'personal.salvarSemanal', { ...pedido, publicar: true, mensagem: '' });
    ok(P1, 'personal.salvarSemanal', { ...pedido, publicar: true, mensagem: 'Boa!', notas: { 'supino reto': 'Ótimo' } });
    nega('fechado', P1, 'personal.salvarSemanal', { ...pedido, mensagem: 'x' });
    amb.atualizar('series', 't2-0-1', { carga_kg: 1 }); // o retrato publicado não muda
    const r = ok(A, 'aluno.tudo').semanais[0];
    assert.deepEqual([r.status, r.retrato.volume, r.notas['supino reto']], ['publicado', 1000, 'Ótimo']);
    ok(B, 'aluno.verSemanal', { id: r.id }); assert.equal(ok(A, 'aluno.tudo').semanais[0].status, 'publicado');
    ok(A, 'aluno.verSemanal', { id: r.id }); assert.equal(ok(P1, 'personal.ficha', { alunoId }).semanais[0].status, 'visualizado');

    const p = ok(A, 'aluno.registrarPeso', { peso: 700 / 10 + 10 }).pesos[0];
    nega('nao_encontrado', B, 'aluno.registrarPeso', { peso: 60, corrige: p.id });
    assert.deepEqual(ok(A, 'aluno.registrarPeso', { peso: 70, corrige: p.id }).pesos.map((x) => [x.peso, x.em]), [[70, p.em]]);
    assert.equal(amb.ler('pesos').length, 2);

    nega('invalido', P1, 'personal.salvarMetas', { alunoId, proteina: 2, carbo: 3 });
    const perfil = { objetivo: 'hipertrofia', altura: 170, nascimento: '1995-02-01', sexo: 'f', atividade: 'alta' };
    ok(A, 'aluno.salvarPerfil', perfil); ok(P1, 'personal.salvarMetas', { alunoId, proteina: 2, carbo: 3.5 });
    assert.equal(ok(A, 'aluno.salvarPerfil', perfil).perfil.carbo, 3.5);
    assert.equal(ok(A, 'aluno.salvarPerfil', { ...perfil, objetivo: 'manutencao' }).perfil.carbo, null);
    ok(A, 'aluno.salvarDieta', { alimentos: { ovo: 'nao', frango: 'casa', 'x<': 'gosto' }, restricoes: ['leite'] });
    assert.deepEqual(ok(A, 'aluno.tudo').alimentos, { ovo: 'nao', frango: 'casa' });
    const rec = ok(A, 'aluno.salvarReceita', { receita: { nome: 'Omelete' } });
    ok(B, 'aluno.apagarReceita', { id: rec.id }); assert.equal(ok(A, 'aluno.tudo').receitas.length, 1);

    const fr = ok(P1, 'personal.salvarFrase', { frase: 'Vai', autor: 'Eu' }).frases[0];
    nega('nao_encontrado', P2, 'personal.salvarFrase', { id: fr.id, frase: 'x', autor: 'x' });
    assert.equal(ok(A, 'aluno.tudo').frase.frase, 'Vai'); assert.notEqual(ok(B, 'aluno.tudo').frase.frase, 'Vai');
    const painel = ok(P1, 'personal.painel'); assert.equal(painel.semanas.reduce((x, y) => x + y.treinos, 0), 2); assert.equal(ok(P2, 'personal.painel').atividades.length, 0);
    nega('invalido', null, 'entrar', { login: 'ana', senha: 'errada' });
    nega('invalido', A, 'conta.trocarSenha', { atual: 'errada', nova: 'abcdefgh1' });
    const novo = ok(A, 'conta.trocarSenha', { atual: ana.senha, nova: 'abcdefgh1' }).token; nega('sessao', A, 'aluno.tudo'); ok(novo, 'aluno.tudo');
  });
}
