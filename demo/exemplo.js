// Dados fictícios da demonstração. Senhas fixas só aqui.
(() => {
  const misturar = (t) => { let a = 0x811c9dc5, b = 0x1234567; for (const c of t) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 2654435761) + a | 0; } return (a >>> 0).toString(16) + (b >>> 0).toString(16); };
  const amb = ambienteMemoria(TABELAS, { hmac: misturar }); // sem segurança real: é só uma demonstração
  const pessoa = (papel, nome, login, dono) => {
    const u = criarUsuario(amb, papel, nome, dono), sal = amb.id();
    amb.atualizar('usuarios', u.id, { login, sal, senha_hash: hashSenha(amb, 'demo', sal) }); return u.id;
  };
  const p = pessoa('personal', 'Carla Mendes', 'personal'), ana = pessoa('aluno', 'Ana Souza', 'aluno', p); pessoa('aluno', 'Bruno Lima', 'bruno', p);
  const fichas = [
    ['Peito + Tríceps', [['Supino reto com barra', 3, 10, 30], ['Crucifixo inclinado', 3, 12, 10], ['Tríceps corda', 3, 12, 20]]],
    ['Costas + Bíceps', [['Puxada frontal aberta', 3, 10, 40], ['Remada baixa', 3, 10, 35], ['Rosca direta com barra', 3, 12, 15]]],
    ['Quadríceps + Panturrilhas', [['Agachamento', 4, 8, 50], ['Leg press', 3, 12, 120], ['Panturrilha em pé', 3, 15, 40]]],
  ].map(([nome, ex]) => ({ nome, exercicios: ex.map(([n, series, reps, carga]) => ({ nome: n, series, reps, carga })) }));
  const hoje = amb.hoje();
  fichas.forEach((f, i) => ROTAS['personal.salvarDia'](amb, null, { dia: (diaDaSemana(hoje) - 1 + i * 2) % 7 + 1, ...f }, { id: ana }));
  for (let s = 5; s >= 1; s--) fichas.forEach((f, i) => {
    const dia = somaDias(hoje, -7 * s + i * 2), id = amb.id(), em = dia + 'T21:00:00.000Z', menos = (s - 1) * 2.5;
    if (s === 3 && i === 1) return;
    amb.inserir('treinos', [{ id, aluno_id: ana, data: dia, nome: f.nome, iniciado_em: em, concluido_em: dia + 'T21:52:00.000Z', plano_json: JSON.stringify(f.exercicios.map((e) => ({ ...e, carga: Math.max(5, e.carga - menos) }))) }]);
    f.exercicios.forEach((e, k) => { const estavel = k === 2 && s < 3, recuo = i === 1 && k === 1 && s === 1; for (let n = 1; n <= e.series; n++) amb.inserir('series', [{ id: `${id}-${k}-${n}`, treino_id: id, aluno_id: ana, ordem_exercicio: k, exercicio: e.nome, numero: n, reps: e.reps - (n === e.series && k === 1 ? 1 : 0), carga_kg: Math.max(5, e.carga - (estavel ? 0 : recuo ? 5 : menos)), rpe: n === e.series ? 8 : '', registrado_em: em }]); });
    if (i !== 1) amb.inserir('cardio', [{ id: id + '-0', treino_id: id, aluno_id: ana, tipo: i ? 'Bicicleta' : 'Esteira', minutos: 20, intensidade: i ? 'moderada' : 'media', registrado_em: em }]);
  });
  [66.4, 66, 65.7, 65.1, 64.8, 64.2].forEach((peso, i) => amb.inserir('pesos', [{ id: amb.id(), aluno_id: ana, peso_kg: peso, registrado_em: somaDias(hoje, -36 + i * 7) + 'T10:15:00.000Z' }]));
  ROTAS['aluno.salvarPerfil'](amb, { id: ana }, { objetivo: 'hipertrofia', altura: 168, nascimento: '1994-05-10', sexo: 'f', atividade: 'moderada' });
  ROTAS['aluno.salvarDieta'](amb, { id: ana }, { alimentos: { ovo: 'casa', frango: 'casa', arroz: 'casa', feijao: 'casa', banana: 'casa', aveia: 'gosto', iogurte: 'gosto', batata_doce: 'gosto', tomate: 'gosto', brocolis: 'gosto', refrigerante: 'gosto', tilapia: 'nao' }, restricoes: ['amendoim'] });
  amb.inserir('comentarios', [{ id: amb.id(), aluno_id: ana, treino_id: '', texto: 'Hoje desça a barra do supino mais devagar, contando até três.', criado_em: somaDias(hoje, -1) + 'T15:00:00.000Z' }]);
  amb.inserir('avaliacoes', [{ id: amb.id(), aluno_id: ana, data: somaDias(hoje, -21), texto: 'Avaliação inicial.', peso_kg: 65.7, gordura_pct: 27.5, musculo_kg: 25.1, agua_pct: 52, gordura_visceral: 5, metabolismo_kcal: 1380, fotos_json: '[]', criado_em: hoje }]);
  const seg = segundaDe(hoje);
  ROTAS['personal.salvarSemanal'](amb, { id: p }, { segunda: somaDias(seg, -14), comparar: somaDias(seg, -21), publicar: true, mensagem: 'Boa semana, Ana. As cargas subiram sem perder repetições. Vamos consolidar antes de subir de novo.', proxima: 'Manter as cargas e caprichar na descida do agachamento.', notas: { 'supino reto com barra': 'Execução firme. Continue assim.' } }, { id: ana });
  window.SERVIDOR_LOCAL = async (pedido) => { await new Promise((r) => setTimeout(r, 250)); return JSON.parse(JSON.stringify(atender(amb, JSON.parse(JSON.stringify(pedido))))); };
  try { Object.keys(localStorage).filter((k) => k.startsWith('rox:')).forEach((k) => localStorage.removeItem(k)); } catch { /* sem armazenamento */ }
  // Entrada rápida nos dois perfis
  const barra = document.getElementById('demo');
  barra.onclick = async (e) => {
    const login = e.target.dataset.login; if (!login) return;
    limparTelas(); iniciarSessao(await api('entrar', { login, senha: 'demo' })); irPara(login === 'personal' ? 'painel' : 'inicio');
  };
})();
