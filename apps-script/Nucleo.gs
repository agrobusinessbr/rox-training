/**
 * NÚCLEO: regras, permissões e relatório. Não conhece Planilhas nem Drive.
 * Tudo que depende do Google chega pelo objeto `amb` (ver Google.gs). Por isso
 * o mesmo arquivo roda no Apps Script, nos testes e na demonstração.
 */
const TABELAS = {
  usuarios: ['id', 'papel', 'personal_id', 'nome', 'login', 'senha_hash', 'sal', 'senha_versao', 'criado_em'],
  dias_treino: ['id', 'aluno_id', 'dia_semana', 'nome', 'atualizado_em'],
  exercicios: ['id', 'dia_id', 'aluno_id', 'ordem', 'nome', 'series', 'reps', 'carga_kg'],
  treinos: ['id', 'aluno_id', 'data', 'nome', 'iniciado_em', 'concluido_em', 'plano_json'],
  series: ['id', 'treino_id', 'aluno_id', 'ordem_exercicio', 'exercicio', 'numero', 'reps', 'carga_kg', 'rpe', 'registrado_em'],
  cardio: ['id', 'treino_id', 'aluno_id', 'tipo', 'minutos', 'intensidade', 'registrado_em'],
  comentarios: ['id', 'aluno_id', 'treino_id', 'texto', 'criado_em'],
  pesos: ['id', 'aluno_id', 'peso_kg', 'registrado_em', 'corrigido_por'],
  perfis: ['id', 'aluno_id', 'objetivo', 'altura_cm', 'nascimento', 'sexo', 'atividade', 'proteina_gkg', 'carbo_gkg', 'ajustado_por', 'atualizado_em'],
  preferencias_dieta: ['id', 'aluno_id', 'alimentos_json', 'restricoes_json'],
  receitas: ['id', 'aluno_id', 'nome', 'receita_json', 'criado_em'],
  frases: ['id', 'personal_id', 'frase', 'autor', 'ativa'],
  relatorios_semanais: ['id', 'aluno_id', 'segunda', 'comparar', 'status', 'retrato_json', 'mensagem', 'proxima', 'notas_json', 'atualizado_em', 'publicado_em', 'visualizado_em'],
  avaliacoes: ['id', 'aluno_id', 'data', 'texto', 'peso_kg', 'gordura_pct', 'musculo_kg', 'agua_pct',
    'gordura_visceral', 'metabolismo_kcal', 'fotos_json', 'criado_em'],
};
const NUMERICAS = ['senha_versao', 'dia_semana', 'ordem', 'series', 'reps', 'carga_kg', 'ordem_exercicio', 'numero',
  'minutos', 'rpe', 'altura_cm', 'proteina_gkg', 'carbo_gkg', 'peso_kg', 'gordura_pct', 'musculo_kg', 'agua_pct', 'gordura_visceral', 'metabolismo_kcal'];

// [campo, nome, mínimo, máximo]
const BIOIMPEDANCIA = [
  ['peso_kg', 'Peso', 20, 400], ['gordura_pct', 'Gordura corporal', 1, 80], ['musculo_kg', 'Massa muscular', 5, 200],
  ['agua_pct', 'Água corporal', 10, 90], ['gordura_visceral', 'Gordura visceral', 0, 60], ['metabolismo_kcal', 'Metabolismo basal', 300, 6000],
];
const INTENSIDADES = ['moderada', 'media', 'dificil'];
const SESSAO_DIAS = 30;
const HORAS_TREINO_ABERTO = 48; // depois disso um treino não concluído não recebe mais séries
const CAUDA = 5000;             // treino aberto é recente: basta ler o fim da aba de séries
const SEMANAS_RELATORIO = 12;
const DIAS_AVALIACAO = 60;      // sem avaliação há mais tempo que isso: pendente no painel
const OBJETIVOS = ['emagrecimento', 'hipertrofia', 'manutencao'];
const ATIVIDADES = ['leve', 'moderada', 'alta'];
const FRASES_INICIAIS = ['A evolução mora na série que ninguém viu.', 'Hoje é só mais um treino. E é assim que se chega longe.', 'Carga se conquista. Técnica se respeita.',
  'Constância pesa mais do que pressa.', 'Faça o básico bem feito, de novo.', 'Descansar também é treinar.', 'Registre hoje. Compare amanhã. Evolua sempre.'];

// ---------- erros e validação ----------
function falha(codigo, mensagem) { const e = new Error(mensagem); e.codigo = codigo; return e; }
function texto(v, nome, max, opcional) {
  const t = typeof v === 'string' ? v.trim() : '';
  if (!t && !opcional) throw falha('invalido', 'Preencha: ' + nome + '.');
  if (t.length > max) throw falha('invalido', nome + ': use até ' + max + ' caracteres.');
  return t;
}
function numero(v, nome, min, max, inteiro) {
  const ok = typeof v === 'number' && isFinite(v) && v >= min && v <= max && (!inteiro || Math.floor(v) === v);
  if (!ok) throw falha('invalido', nome + ': informe um número' + (inteiro ? ' inteiro' : '') + ' de ' + min + ' a ' + max + '.');
  return Math.round(v * 100) / 100;
}
function lista(v, nome, max) {
  if (!Array.isArray(v)) throw falha('invalido', nome + ': lista inválida.');
  if (v.length > max) throw falha('invalido', nome + ': no máximo ' + max + '.');
  return v;
}

// ---------- datas (texto AAAA-MM-DD; semana começa na segunda = 1) ----------
function somaDias(iso, n) { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function diaDaSemana(iso) { return new Date(iso + 'T12:00:00Z').getUTCDay() || 7; }

// ---------- senha e sessão ----------
function gerarSenha(amb) { // 8 de 31 símbolos, sem caracteres parecidos: cerca de 40 bits
  return amb.bytes(8).map(function (b) { return 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]; }).join('');
}
function hashSenha(amb, senha, sal) { // o segredo fica fora da planilha: vazar a planilha não permite testar senhas
  let h = sal + ':' + senha;
  for (let i = 0; i < 100; i++) h = amb.hmac(h);
  return h;
}
function novaSenha(amb) {
  const senha = gerarSenha(amb), sal = amb.id();
  return { senha: senha, sal: sal, senha_hash: hashSenha(amb, senha, sal) };
}
function igual(a, b) { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }
function criarToken(amb, u) {
  const corpo = [u.id, u.senha_versao, amb.agora().getTime() + SESSAO_DIAS * 864e5].join('.');
  return corpo + '.' + amb.hmac('sessao:' + corpo);
}
function usuarioDoToken(amb, token) {
  const p = String(token || '').split('.');
  const corpo = p.slice(0, 3).join('.');
  const u = p.length === 4 && igual(p[3], amb.hmac('sessao:' + corpo)) && Number(p[2]) > amb.agora().getTime()
    ? amb.ler('usuarios').find(function (x) { return x.id === p[0] && String(x.senha_versao) === p[1]; }) : null;
  if (!u) throw falha('sessao', 'Sua sessão terminou. Entre novamente.');
  return u;
}
function criarUsuario(amb, papel, nome, personalId) {
  nome = texto(nome, 'nome', 80);
  const partes = nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '').split(/\s+/).filter(Boolean);
  const base = (partes.length > 1 ? partes[0] + '.' + partes[partes.length - 1] : partes[0]) || 'usuario';
  const usados = amb.ler('usuarios').map(function (u) { return u.login; });
  let login = base, n = 2;
  while (usados.indexOf(login) >= 0) login = base + n++;
  const s = novaSenha(amb);
  const u = { id: amb.id(), papel: papel, personal_id: personalId || '', nome: nome, login: login,
    senha_hash: s.senha_hash, sal: s.sal, senha_versao: 1, criado_em: amb.agora().toISOString() };
  amb.inserir('usuarios', [u]);
  return { id: u.id, nome: nome, login: login, senha: s.senha };
}
function trocarSenha(amb, u) { // mudar a versão encerra as sessões abertas
  const s = novaSenha(amb);
  amb.atualizar('usuarios', u.id, { senha_hash: s.senha_hash, sal: s.sal, senha_versao: Number(u.senha_versao) + 1 });
  return { id: u.id, nome: u.nome, login: u.login, senha: s.senha };
}

// ---------- leituras montadas ----------
function doAluno(linhas, alunoId) { return linhas.filter(function (l) { return l.aluno_id === alunoId; }); }
function programacaoDe(amb, alunoId) {
  const exercicios = doAluno(amb.ler('exercicios'), alunoId), porDia = {};
  doAluno(amb.ler('dias_treino'), alunoId).forEach(function (d) { porDia[d.dia_semana] = d; }); // a linha mais recente vence
  return [1, 2, 3, 4, 5, 6, 7].map(function (n) {
    const d = porDia[n];
    const ex = d ? exercicios.filter(function (e) { return e.dia_id === d.id; }).sort(function (a, b) { return a.ordem - b.ordem; }) : [];
    return { dia: n, nome: ex.length ? d.nome : '', exercicios: ex.map(function (e) { return { nome: e.nome, series: e.series, reps: e.reps, carga: e.carga_kg }; }) };
  });
}
function duracao(t) { // treino esquecido aberto não conta como treino de 8 horas
  const m = t.concluido_em ? Math.round((new Date(t.concluido_em) - new Date(t.iniciado_em)) / 6e4) : 0;
  return m > 0 && m <= 240 ? m : null;
}
function treinosDe(amb, alunoId) {
  const series = doAluno(amb.ler('series'), alunoId), cardios = doAluno(amb.ler('cardio'), alunoId);
  return doAluno(amb.ler('treinos'), alunoId).map(function (t) { return montarTreino(t, series, cardios); });
}
function montarTreino(t, series, cardios) {
  const feitas = series.filter(function (s) { return s.treino_id === t.id; });
  return {
    id: t.id, data: t.data, nome: t.nome, concluido: !!t.concluido_em, minutos: duracao(t),
    exercicios: JSON.parse(t.plano_json).map(function (e, i) {
      return Object.assign({}, e, { feitas: feitas.filter(function (s) { return s.ordem_exercicio === i; })
        .sort(function (a, b) { return a.numero - b.numero; })
        .map(function (s) { return { numero: s.numero, reps: s.reps, carga: s.carga_kg, rpe: s.rpe || null }; }) });
    }),
    cardio: cardios.filter(function (c) { return c.treino_id === t.id; })
      .map(function (c) { return { tipo: c.tipo, minutos: c.minutos, intensidade: c.intensidade }; }),
  };
}
/** Nenhum total de treino é gravado: tudo sai das linhas da aba `series`. */
function listaDeTreinos(treinos) {
  return treinos.slice().sort(porData).reverse().map(function (t) {
    return Object.assign({}, t, { seriesPrevistas: soma(t.exercicios, function (e) { return e.series; }), seriesFeitas: soma(t.exercicios, function (e) { return e.feitas.length; }),
      volume: Math.round(soma(t.exercicios, function (e) { return volumeDe(e.feitas); })) });
  });
}
function segundaDe(iso) { return somaDias(iso, 1 - diaDaSemana(iso)); }
function comentariosDe(amb, id) { return doAluno(amb.ler('comentarios'), id).reverse().map(function (c) { return { id: c.id, treinoId: c.treino_id, texto: c.texto, em: c.criado_em }; }); }
function avaliacoesDe(amb, id) {
  return doAluno(amb.ler('avaliacoes'), id).map(function (r) {
    const bio = {};
    BIOIMPEDANCIA.forEach(function (b) { if (r[b[0]] !== '') bio[b[0]] = r[b[0]]; });
    return { id: r.id, data: r.data, texto: r.texto, bio: bio, fotos: JSON.parse(r.fotos_json || '[]') };
  }).sort(porData).reverse();
}
function pesosDe(amb, id) { // registro corrigido continua na planilha, mas sai das contas
  return doAluno(amb.ler('pesos'), id).filter(function (p) { return !p.corrigido_por; }).map(function (p) { return { id: p.id, peso: p.peso_kg, em: p.registrado_em }; })
    .sort(function (a, b) { return a.em < b.em ? -1 : 1; });
}
function perfilDe(amb, id) {
  const p = doAluno(amb.ler('perfis'), id)[0];
  return p ? { objetivo: p.objetivo, altura: p.altura_cm, nascimento: p.nascimento, sexo: p.sexo, atividade: p.atividade, proteina: p.proteina_gkg || null, carbo: p.carbo_gkg || null } : null;
}
function semanaisDe(amb, id, soPublicados) {
  return doAluno(amb.ler('relatorios_semanais'), id).filter(function (r) { return !soPublicados || r.status !== 'rascunho'; }).map(function (r) {
    return { id: r.id, segunda: r.segunda, comparar: r.comparar, status: r.status, retrato: JSON.parse(r.retrato_json), mensagem: r.mensagem, proxima: r.proxima, notas: JSON.parse(r.notas_json || '{}') };
  }).sort(function (a, b) { return a.segunda < b.segunda ? 1 : -1; });
}
function fichaDoAluno(amb, aluno) {
  const hoje = amb.hoje(), inicio = somaDias(hoje, -7 * SEMANAS_RELATORIO), treinos = treinosDe(amb, aluno.id);
  return {
    id: aluno.id, nome: aluno.nome, login: aluno.login, hoje: hoje, segunda: segundaDe(hoje),
    programacao: programacaoDe(amb, aluno.id), treinos: listaDeTreinos(treinos.filter(function (t) { return t.data >= inicio; })),
    progressao: progressaoDe(treinos), comentarios: comentariosDe(amb, aluno.id), avaliacoes: avaliacoesDe(amb, aluno.id),
    pesos: pesosDe(amb, aluno.id), perfil: perfilDe(amb, aluno.id), semanais: semanaisDe(amb, aluno.id),
  };
}
function frasesDe(amb, personalId) {
  return amb.ler('frases').filter(function (f) { return f.personal_id === personalId; }).map(function (f) { return { id: f.id, frase: f.frase, autor: f.autor, ativa: f.ativa === 'sim' }; });
}
/** Escolhida pela data: todos os alunos do personal veem a mesma frase no dia. */
function fraseDoDia(amb, personalId) {
  const ativas = frasesDe(amb, personalId).filter(function (f) { return f.ativa; });
  const l = ativas.length ? ativas : FRASES_INICIAIS.map(function (f) { return { frase: f, autor: 'ROX TRAINING' }; });
  const f = l[Math.round(Date.parse(amb.hoje() + 'T12:00:00Z') / 864e5) % l.length];
  return { frase: f.frase, autor: f.autor };
}
/** Cada exercício do treino aberto leva o que o aluno fez na última vez. */
function comAnterior(treino, treinos) {
  const mapa = sessoesPorExercicio(treinos.filter(function (t) { return t.id !== treino.id; }));
  treino.exercicios.forEach(function (e) {
    const h = mapa[chaveExercicio(e.nome)];
    e.anterior = h ? h.sessoes[h.sessoes.length - 1].series.map(function (s) { return { reps: s.reps, carga: s.carga }; }) : [];
    e.recorde = h ? Math.max.apply(null, h.sessoes.map(function (s) { return maiorCarga(s.series); })) : null;
  });
  return treino;
}
function validaSegunda(amb, v, nome) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(Date.parse(v)) || diaDaSemana(v) !== 1 || v > amb.hoje()) throw falha('invalido', nome + ': escolha uma semana válida.');
  return v;
}
function analisar(amb, aluno, d) {
  const segunda = validaSegunda(amb, d.segunda, 'Semana'), comparar = validaSegunda(amb, d.comparar, 'Comparação');
  if (comparar >= segunda) throw falha('invalido', 'Compare com uma semana anterior.');
  return compararSemanas(treinosDe(amb, aluno.id), segunda, comparar, programacaoDe(amb, aluno.id));
}
function horasDesde(amb, iso) { return (amb.agora().getTime() - new Date(iso).getTime()) / 36e5; }
function treinoDoAluno(amb, u, id) {
  const t = amb.ler('treinos').find(function (x) { return x.id === id && x.aluno_id === u.id; });
  if (!t) throw falha('nao_encontrado', 'Treino não encontrado.');
  return t;
}
function exigirAberto(amb, t) {
  if (t.concluido_em) throw falha('fechado', 'Este treino já foi concluído.');
  if (horasDesde(amb, t.iniciado_em) > HORAS_TREINO_ABERTO) throw falha('fechado', 'Este treino ficou aberto tempo demais e não aceita mais registros.');
}

// ---------- rotas ----------
// personal.* só roda para personal; aluno.* só roda para aluno.
// Em personal.*, quando vem alunoId, o vínculo é conferido ANTES da rota (ver atender).
// Em aluno.*, o aluno vem sempre da sessão, nunca dos dados enviados.
const LEITURAS = ['entrar', 'personal.painel', 'personal.ficha', 'personal.foto', 'personal.analisarSemana', 'personal.frases', 'aluno.tudo', 'aluno.foto'];
const SEM_ALUNO = ['personal.painel', 'personal.criarAluno', 'personal.frases', 'personal.salvarFrase', 'personal.apagarFrase'];

const ROTAS = {
  'entrar': function (amb, u, d) {
    const login = texto(d.login, 'login', 80).toLowerCase(), senha = texto(d.senha, 'senha', 80);
    if (amb.tentativas(login) >= 8) throw falha('bloqueado', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
    const x = amb.ler('usuarios').find(function (y) { return y.login === login; });
    const h = hashSenha(amb, senha, x ? x.sal : 'nenhum');
    if (!x || !igual(h, x.senha_hash)) { amb.errouSenha(login); throw falha('invalido', 'Login ou senha incorretos.'); }
    return { token: criarToken(amb, x), id: x.id, login: x.login, nome: x.nome, papel: x.papel };
  },

  'conta.trocarSenha': function (amb, u, d) {
    const nova = texto(d.nova, 'nova senha', 80);
    if (nova.length < 8) throw falha('invalido', 'A nova senha precisa ter ao menos 8 caracteres.');
    if (amb.tentativas(u.login) >= 8) throw falha('bloqueado', 'Muitas tentativas. Aguarde 15 minutos e tente de novo.');
    if (!igual(hashSenha(amb, String(d.atual || '').trim(), u.sal), u.senha_hash)) { amb.errouSenha(u.login); throw falha('invalido', 'A senha atual está incorreta.'); }
    const sal = amb.id(), versao = Number(u.senha_versao) + 1;
    amb.atualizar('usuarios', u.id, { sal: sal, senha_hash: hashSenha(amb, nova, sal), senha_versao: versao });
    return { token: criarToken(amb, { id: u.id, senha_versao: versao }) };
  },

  // ----- personal -----
  'personal.painel': function (amb, u) {
    const hoje = amb.hoje(), segunda = segundaDe(hoje), mes = somaDias(hoje, -29), todos = amb.ler('treinos'), series = amb.ler('series'), avals = amb.ler('avaliacoes'), dias = amb.ler('dias_treino'), pesos = amb.ler('pesos');
    const semanas = [3, 2, 1, 0].map(function (n) { return { segunda: somaDias(segunda, -7 * n), treinos: 0 }; }), atividades = [];
    let treinos30 = 0;
    const alunos = amb.ler('usuarios').filter(function (a) { return a.personal_id === u.id; }).map(function (a) {
      const minhas = doAluno(series, a.id), ts = doAluno(todos, a.id).map(function (t) { return Object.assign(montarTreino(t, minhas, []), { fim: t.concluido_em }); }), feitos = ts.filter(function (t) { return t.concluido; });
      feitos.forEach(function (t) {
        if (t.data >= mes) treinos30++;
        const s = semanas.find(function (x) { return t.data >= x.segunda && t.data <= somaDias(x.segunda, 6); });
        if (s) s.treinos++;
        atividades.push({ em: t.fim, alunoId: a.id, nome: a.nome, texto: 'Concluiu ' + t.nome });
      });
      doAluno(pesos, a.id).forEach(function (p) { if (!p.corrigido_por) atividades.push({ em: p.registrado_em, alunoId: a.id, nome: a.nome, texto: 'Registrou o peso' }); });
      const mapa = sessoesPorExercicio(ts), datas = feitos.map(function (t) { return t.data; }).sort(), av = doAluno(avals, a.id).map(function (x) { return x.data; }).sort().pop();
      return { id: a.id, nome: a.nome, ultimo: datas[datas.length - 1] || null, naSemana: datas.filter(function (x) { return x >= segunda; }).length,
        previstos: doAluno(dias, a.id).filter(function (x) { return x.nome !== 'Descanso'; }).length, ativo: datas.some(function (x) { return x >= mes; }),
        evoluindo: Object.keys(mapa).some(function (k) { const s = mapa[k].sessoes; return bateuRecorde(s.filter(function (x) { return x.data >= mes; }), s.filter(function (x) { return x.data < mes; })) ||
          s.some(function (x, i) { return i > 0 && x.data >= mes && ['mais_carga', 'mais_reps'].indexOf(compararSessoes(x.series, s[i - 1].series)) >= 0; }); }),
        avaliacaoPendente: !av || av < somaDias(hoje, -DIAS_AVALIACAO) };
    }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
    return { hoje: hoje, alunos: alunos, semanas: semanas, treinos30: treinos30, atividades: atividades.sort(function (a, b) { return a.em < b.em ? 1 : -1; }).slice(0, 8) };
  },
  'personal.frases': function (amb, u) { return { frases: frasesDe(amb, u.id), hoje: fraseDoDia(amb, u.id) }; },
  'personal.salvarFrase': function (amb, u, d) {
    const campos = { frase: texto(d.frase, 'frase', 220), autor: texto(d.autor, 'autor', 60), ativa: d.ativa === false ? 'nao' : 'sim' };
    if (d.id) {
      if (!frasesDe(amb, u.id).some(function (f) { return f.id === d.id; })) throw falha('nao_encontrado', 'Frase não encontrada.');
      amb.atualizar('frases', d.id, campos);
    } else amb.inserir('frases', [Object.assign({ id: amb.id(), personal_id: u.id }, campos)]);
    return ROTAS['personal.frases'](amb, u);
  },
  'personal.apagarFrase': function (amb, u, d) { amb.apagar('frases', function (f) { return f.id === d.id && f.personal_id === u.id; }); return ROTAS['personal.frases'](amb, u); },
  'personal.analisarSemana': function (amb, u, d, aluno) { return analisar(amb, aluno, d); },
  'personal.salvarSemanal': function (amb, u, d, aluno) {
    const retrato = analisar(amb, aluno, d), antigo = doAluno(amb.ler('relatorios_semanais'), aluno.id).find(function (r) { return r.segunda === retrato.segunda; });
    if (antigo && antigo.status !== 'rascunho') throw falha('fechado', 'O relatório desta semana já foi publicado e não muda mais.');
    const notas = {};
    retrato.exercicios.forEach(function (e) { const n = texto((d.notas || {})[e.chave], 'comentário de ' + e.nome, 500, true); if (n) notas[e.chave] = n; });
    const mensagem = texto(d.mensagem, 'mensagem para o aluno', 2000, !d.publicar), agora = amb.agora().toISOString();
    if (d.publicar && !retrato.exercicios.some(function (e) { return e.atual; })) throw falha('invalido', 'Não há séries registradas nesta semana para publicar.');
    const linha = { comparar: retrato.comparar, status: d.publicar ? 'publicado' : 'rascunho', retrato_json: JSON.stringify(retrato), mensagem: mensagem, proxima: texto(d.proxima, 'próxima semana', 1000, true),
      notas_json: JSON.stringify(notas), atualizado_em: agora, publicado_em: d.publicar ? agora : '' };
    if (antigo) amb.atualizar('relatorios_semanais', antigo.id, linha);
    else amb.inserir('relatorios_semanais', [Object.assign({ id: amb.id(), aluno_id: aluno.id, segunda: retrato.segunda, visualizado_em: '' }, linha)]);
    return fichaDoAluno(amb, aluno);
  },
  'personal.salvarMetas': function (amb, u, d, aluno) {
    if (!perfilDe(amb, aluno.id)) throw falha('invalido', 'O aluno ainda não preencheu o perfil na aba Dieta.');
    const auto = d.proteina === null;
    amb.atualizar('perfis', aluno.id, { proteina_gkg: auto ? '' : numero(d.proteina, 'Proteína (g/kg)', 1.2, 2.5), carbo_gkg: auto ? '' : numero(d.carbo, 'Carboidrato (g/kg)', 2, 7),
      ajustado_por: auto ? '' : u.id, atualizado_em: amb.agora().toISOString() });
    return fichaDoAluno(amb, aluno);
  },
  'personal.criarAluno': function (amb, u, d) { return criarUsuario(amb, 'aluno', d.nome, u.id); },
  'personal.novaSenha': function (amb, u, d, aluno) { return trocarSenha(amb, aluno); },
  'personal.ficha': function (amb, u, d, aluno) { return fichaDoAluno(amb, aluno); },
  'personal.salvarDia': function (amb, u, d, aluno) {
    const dia = numero(d.dia, 'Dia', 1, 7, true);
    const ex = lista(d.exercicios, 'Exercícios', 30).map(function (e, i) {
      const rot = 'Exercício ' + (i + 1);
      return { nome: texto(e.nome, 'nome do exercício ' + (i + 1), 80), series: numero(e.series, rot + ', séries', 1, 20, true),
        reps: numero(e.reps, rot + ', repetições', 1, 200, true), carga: numero(e.carga, rot + ', carga', 0, 1000) };
    });
    const nome = texto(d.nome, 'nome do treino', 60, !ex.length), novoId = amb.id();
    // Planilha não tem transação: grava o novo por inteiro e só então apaga o antigo.
    const antigos = doAluno(amb.ler('dias_treino'), aluno.id).filter(function (x) { return x.dia_semana === dia; }).map(function (x) { return x.id; });
    if (ex.length) amb.inserir('exercicios', ex.map(function (e, i) {
      return { id: amb.id(), dia_id: novoId, aluno_id: aluno.id, ordem: i + 1, nome: e.nome, series: e.series, reps: e.reps, carga_kg: e.carga };
    }));
    amb.inserir('dias_treino', [{ id: novoId, aluno_id: aluno.id, dia_semana: dia, nome: nome || 'Descanso', atualizado_em: amb.agora().toISOString() }]);
    amb.apagar('dias_treino', function (x) { return antigos.indexOf(x.id) >= 0; });
    amb.apagar('exercicios', function (x) { return antigos.indexOf(x.dia_id) >= 0; });
    return fichaDoAluno(amb, aluno);
  },
  'personal.comentar': function (amb, u, d, aluno) {
    const t = texto(d.texto, 'comentário', 2000);
    if (d.treinoId && !doAluno(amb.ler('treinos'), aluno.id).some(function (x) { return x.id === d.treinoId; })) throw falha('nao_encontrado', 'Treino não encontrado.');
    amb.inserir('comentarios', [{ id: amb.id(), aluno_id: aluno.id, treino_id: d.treinoId || '', texto: t, criado_em: amb.agora().toISOString() }]);
    return fichaDoAluno(amb, aluno);
  },
  'personal.apagarComentario': function (amb, u, d, aluno) {
    amb.apagar('comentarios', function (c) { return c.id === d.id && c.aluno_id === aluno.id; });
    return fichaDoAluno(amb, aluno);
  },
  'personal.lancarAvaliacao': function (amb, u, d, aluno) {
    const r = { id: amb.id(), aluno_id: aluno.id, data: String(d.data || ''), texto: texto(d.texto, 'observações', 5000, true), criado_em: amb.agora().toISOString() };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.data) || isNaN(new Date(r.data + 'T12:00:00Z').getTime()) || r.data > amb.hoje()) throw falha('invalido', 'Informe uma data válida, até hoje.');
    let medidas = 0;
    BIOIMPEDANCIA.forEach(function (b) {
      const v = (d.bio || {})[b[0]];
      if (v === undefined || v === null) { r[b[0]] = ''; return; }
      r[b[0]] = numero(v, b[1], b[2], b[3]); medidas++;
    });
    const fotos = lista(d.fotos || [], 'Fotos', 6).map(function (f) {
      if (typeof f !== 'string' || f.length > 3e6 || !/^\/9j\/[A-Za-z0-9+\/]+=*$/.test(f)) throw falha('invalido', 'Uma das fotos não é um JPEG válido.');
      return f;
    });
    if (!r.texto && !medidas && !fotos.length) throw falha('invalido', 'Preencha ao menos uma medida, uma observação ou uma foto.');
    r.fotos_json = JSON.stringify(fotos.map(function (f, i) { return amb.salvarFoto(f, aluno.login + '_' + r.data + '_' + (i + 1) + '.jpg'); }));
    amb.inserir('avaliacoes', [r]);
    return fichaDoAluno(amb, aluno);
  },
  'personal.apagarAvaliacao': function (amb, u, d, aluno) {
    const r = doAluno(amb.ler('avaliacoes'), aluno.id).find(function (x) { return x.id === d.id; });
    if (r) {
      JSON.parse(r.fotos_json || '[]').forEach(function (f) { amb.apagarFoto(f); });
      amb.apagar('avaliacoes', function (x) { return x.id === r.id; });
    }
    return fichaDoAluno(amb, aluno);
  },
  'personal.foto': function (amb, u, d, aluno) {
    const dono = doAluno(amb.ler('avaliacoes'), aluno.id).some(function (r) { return JSON.parse(r.fotos_json || '[]').indexOf(d.fotoId) >= 0; });
    if (!dono) throw falha('nao_encontrado', 'Foto não encontrada.');
    return { jpeg: amb.lerFoto(d.fotoId) };
  },

  // ----- aluno -----
  'aluno.tudo': function (amb, u) {
    const hoje = amb.hoje(), segunda = segundaDe(hoje), treinos = treinosDe(amb, u.id), dieta = doAluno(amb.ler('preferencias_dieta'), u.id)[0];
    // O de hoje; ou um aberto há menos de 4 h, para quem treina passando da meia-noite.
    const linha = doAluno(amb.ler('treinos'), u.id), l = linha.find(function (t) { return t.data === hoje; }) || linha.find(function (t) { return !t.concluido_em && horasDesde(amb, t.iniciado_em) < 4; });
    const atual = l ? treinos.find(function (t) { return t.id === l.id; }) : null, progressao = progressaoDe(treinos);
    return {
      hoje: hoje, diaSemana: diaDaSemana(hoje), dias: programacaoDe(amb, u.id), treino: atual ? comAnterior(atual, treinos) : null,
      concluidos: treinos.filter(function (t) { return t.concluido && t.data >= segunda; }).length,
      ultimo: listaDeTreinos(treinos).filter(function (t) { return t.concluido; }).map(function (t) { return { nome: t.nome, data: t.data, volume: t.volume, minutos: t.minutos }; })[0] || null,
      progressao: progressao, comentarios: comentariosDe(amb, u.id).slice(0, 5), avaliacoes: avaliacoesDe(amb, u.id), pesos: pesosDe(amb, u.id), perfil: perfilDe(amb, u.id),
      semanais: semanaisDe(amb, u.id, true), frase: fraseDoDia(amb, u.personal_id),
      alimentos: dieta ? JSON.parse(dieta.alimentos_json) : {}, restricoes: dieta ? JSON.parse(dieta.restricoes_json) : [],
      receitas: doAluno(amb.ler('receitas'), u.id).reverse().map(function (r) { return Object.assign(JSON.parse(r.receita_json), { id: r.id }); }),
    };
  },
  'aluno.foto': function (amb, u, d) { return ROTAS['personal.foto'](amb, null, d, u); },
  'aluno.verSemanal': function (amb, u, d) {
    const r = doAluno(amb.ler('relatorios_semanais'), u.id).find(function (x) { return x.id === d.id; });
    if (r && r.status === 'publicado') amb.atualizar('relatorios_semanais', r.id, { status: 'visualizado', visualizado_em: amb.agora().toISOString() });
    return {};
  },
  'aluno.registrarPeso': function (amb, u, d) {
    const id = amb.id(), peso = numero(d.peso, 'Peso', 20, 400);
    if (d.corrige && !pesosDe(amb, u.id).some(function (p) { return p.id === d.corrige; })) throw falha('nao_encontrado', 'Registro não encontrado.');
    const antigo = d.corrige ? amb.ler('pesos').find(function (p) { return p.id === d.corrige; }) : null;
    amb.inserir('pesos', [{ id: id, aluno_id: u.id, peso_kg: peso, registrado_em: antigo ? antigo.registrado_em : amb.agora().toISOString(), corrigido_por: '' }]);
    if (antigo) amb.atualizar('pesos', antigo.id, { corrigido_por: id });
    return { pesos: pesosDe(amb, u.id) };
  },
  'aluno.salvarPerfil': function (amb, u, d) {
    if (OBJETIVOS.indexOf(d.objetivo) < 0 || ATIVIDADES.indexOf(d.atividade) < 0 || ['f', 'm'].indexOf(d.sexo) < 0) throw falha('invalido', 'Preencha todas as opções.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.nascimento)) || d.nascimento < '1920-01-01' || d.nascimento > amb.hoje()) throw falha('invalido', 'Informe uma data de nascimento válida.');
    const antes = perfilDe(amb, u.id), p = { objetivo: d.objetivo, altura_cm: numero(d.altura, 'Altura (cm)', 100, 230), nascimento: d.nascimento, sexo: d.sexo, atividade: d.atividade, atualizado_em: amb.agora().toISOString() };
    if (!antes || antes.objetivo !== d.objetivo) Object.assign(p, { proteina_gkg: '', carbo_gkg: '', ajustado_por: '' }); // ajuste do personal valia para o objetivo antigo
    if (antes) amb.atualizar('perfis', u.id, p); else amb.inserir('perfis', [Object.assign({ id: u.id, aluno_id: u.id }, p)]);
    return { perfil: perfilDe(amb, u.id) };
  },
  'aluno.salvarDieta': function (amb, u, d) {
    const alimentos = {}, restricoes = lista(d.restricoes, 'Restrições', 20).map(function (r) { return texto(r, 'restrição', 30); });
    Object.keys(d.alimentos || {}).slice(0, 200).forEach(function (k) { if (/^[a-z_]{2,30}$/.test(k) && ['gosto', 'casa', 'nao'].indexOf(d.alimentos[k]) >= 0) alimentos[k] = d.alimentos[k]; });
    const l = { alimentos_json: JSON.stringify(alimentos), restricoes_json: JSON.stringify(restricoes) };
    if (doAluno(amb.ler('preferencias_dieta'), u.id).length) amb.atualizar('preferencias_dieta', u.id, l); else amb.inserir('preferencias_dieta', [Object.assign({ id: u.id, aluno_id: u.id }, l)]);
    return {};
  },
  'aluno.salvarReceita': function (amb, u, d) {
    const json = JSON.stringify(d.receita || {});
    if (json.length > 8000) throw falha('invalido', 'Receita grande demais.');
    if (doAluno(amb.ler('receitas'), u.id).length >= 100) throw falha('invalido', 'Você já tem 100 receitas salvas. Exclua alguma para salvar outra.');
    const id = amb.id();
    amb.inserir('receitas', [{ id: id, aluno_id: u.id, nome: texto(d.receita && d.receita.nome, 'nome da receita', 160), receita_json: json, criado_em: amb.agora().toISOString() }]);
    return { id: id };
  },
  'aluno.apagarReceita': function (amb, u, d) { amb.apagar('receitas', function (r) { return r.id === d.id && r.aluno_id === u.id; }); return {}; },
  'aluno.iniciar': function (amb, u) {
    const hoje = amb.hoje();
    let t = doAluno(amb.ler('treinos'), u.id).find(function (x) { return x.data === hoje; });
    if (t && t.concluido_em) throw falha('fechado', 'O treino de hoje já foi concluído.');
    if (!t) {
      const dia = programacaoDe(amb, u.id)[diaDaSemana(hoje) - 1];
      if (!dia.exercicios.length) throw falha('invalido', 'Não há treino programado para hoje.');
      // Cópia do previsto: se o personal mudar a programação, este treino não muda.
      t = { id: amb.id(), aluno_id: u.id, data: hoje, nome: dia.nome, iniciado_em: amb.agora().toISOString(), concluido_em: '', plano_json: JSON.stringify(dia.exercicios) };
      amb.inserir('treinos', [t]);
    }
    const todos = treinosDe(amb, u.id);
    return comAnterior(todos.find(function (x) { return x.id === t.id; }), todos);
  },
  'aluno.registrarSerie': function (amb, u, d) {
    const t = treinoDoAluno(amb, u, d.treinoId), plano = JSON.parse(t.plano_json);
    exigirAberto(amb, t);
    const i = numero(d.exercicio, 'Exercício', 0, plano.length - 1, true), n = numero(d.numero, 'Série', 1, plano[i].series, true);
    const reps = numero(d.reps, 'Repetições', 0, 500, true), carga = numero(d.carga, 'Carga', 0, 1000), rpe = d.rpe ? numero(d.rpe, 'Esforço', 1, 10, true) : '';
    const feitas = amb.ler('series', CAUDA).filter(function (s) { return s.treino_id === t.id; });
    const id = t.id + '-' + i + '-' + n; // chave natural: reenviar a mesma série corrige, nunca duplica
    if (feitas.some(function (s) { return s.id === id; })) { amb.atualizar('series', id, { reps: reps, carga_kg: carga, rpe: rpe }); return {}; }
    const antes = plano.slice(0, i).reduce(function (a, e) { return a + e.series; }, 0) + n - 1;
    if (feitas.length !== antes) throw falha('ordem', 'Registre as séries na ordem do treino.');
    amb.inserir('series', [{ id: id, treino_id: t.id, aluno_id: u.id, ordem_exercicio: i, exercicio: plano[i].nome, numero: n, reps: reps, carga_kg: carga, rpe: rpe, registrado_em: amb.agora().toISOString() }]);
    return {};
  },
  'aluno.concluir': function (amb, u, d) {
    const t = treinoDoAluno(amb, u, d.treinoId);
    const resumo = function () { return { resumo: resumoDoTreino(treinosDe(amb, u.id), t.id) }; };
    if (t.concluido_em) return resumo(); // reenvio após queda de conexão
    exigirAberto(amb, t);
    const cardios = lista(d.cardio || [], 'Cardio', 10).map(function (c, i) {
      if (INTENSIDADES.indexOf(c.intensidade) < 0) throw falha('invalido', 'Escolha a intensidade do cardio.');
      return { id: t.id + '-' + i, treino_id: t.id, aluno_id: u.id, tipo: texto(c.tipo, 'atividade', 40), minutos: numero(c.minutos, 'Minutos', 1, 600, true),
        intensidade: c.intensidade, registrado_em: amb.agora().toISOString() };
    });
    if (!cardios.length && !amb.ler('series', CAUDA).some(function (s) { return s.treino_id === t.id; })) throw falha('invalido', 'Registre ao menos uma série ou um cardio antes de concluir.');
    amb.apagar('cardio', function (c) { return c.treino_id === t.id; });
    if (cardios.length) amb.inserir('cardio', cardios);
    amb.atualizar('treinos', t.id, { concluido_em: amb.agora().toISOString() });
    return resumo();
  },
};

/** Porta única de entrada: sessão, perfil e vínculo são conferidos aqui, para todas as rotas. */
function atender(amb, pedido) {
  try {
    const rota = String(pedido.rota), dados = pedido.dados || {};
    if (!Object.prototype.hasOwnProperty.call(ROTAS, rota)) throw falha('invalido', 'Pedido desconhecido.');
    const executar = function () {
      let u = null, aluno = null;
      if (rota !== 'entrar') {
        u = usuarioDoToken(amb, pedido.token);
        const area = rota.split('.')[0];
        if (area !== 'conta' && area !== u.papel) throw falha('proibido', 'Seu perfil não tem acesso a esta área.');
        if (area === 'personal' && SEM_ALUNO.indexOf(rota) < 0) {
          aluno = amb.ler('usuarios').find(function (a) { return a.id === dados.alunoId && a.papel === 'aluno' && a.personal_id === u.id; });
          if (!aluno) throw falha('nao_encontrado', 'Aluno não encontrado.');
        }
      }
      return ROTAS[rota](amb, u, dados, aluno);
    };
    return { ok: true, dados: LEITURAS.indexOf(rota) >= 0 ? executar() : amb.travar(executar) };
  } catch (e) {
    if (!e.codigo) { amb.registrarErro(e); return { ok: false, codigo: 'interno', erro: 'Algo falhou no servidor. Tente de novo.' }; }
    return { ok: false, codigo: e.codigo, erro: e.message };
  }
}
