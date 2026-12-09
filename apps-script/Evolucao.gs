/**
 * EVOLUÇÃO: progressão de cargas e comparação entre semanas.
 * Funções puras: recebem treinos montados (ver montarTreino) e devolvem números.
 */
const RECUO_RELEVANTE = 0.9; // com a mesma carga, só aponta queda se as repetições caírem mais de 10%

/** O histórico segue o nome do exercício, sem acento nem maiúscula: mudar a programação não o apaga. */
function chaveExercicio(nome) {
  return nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() || nome.toLowerCase();
}
function soma(l, f) { return l.reduce(function (a, x) { return a + f(x); }, 0); }
function maiorCarga(series) { return Math.max.apply(null, series.map(function (s) { return s.carga; })); }
function repsTotais(series) { return soma(series, function (s) { return s.reps; }); }
function volumeDe(series) { return soma(series, function (s) { return s.reps * s.carga; }); }
function porData(a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; }

/** Uma sessão por exercício e por treino, da mais antiga para a mais recente. */
function sessoesPorExercicio(treinos) {
  const mapa = {};
  treinos.slice().sort(porData).forEach(function (t) {
    t.exercicios.forEach(function (e) {
      const series = e.feitas.filter(function (s) { return s.reps > 0; });
      if (!series.length) return;
      const k = chaveExercicio(e.nome), item = mapa[k] = mapa[k] || { chave: k, nome: e.nome, sessoes: [] }, ultima = item.sessoes[item.sessoes.length - 1];
      item.nome = e.nome;
      if (ultima && ultima.treinoId === t.id) ultima.series = ultima.series.concat(series); // mesmo exercício duas vezes no treino
      else item.sessoes.push({ treinoId: t.id, data: t.data, series: series, alvo: { series: e.series, reps: e.reps, carga: e.carga } });
    });
  });
  return mapa;
}

/** Sugere subir a carga só quando as duas últimas sessões cumpriram tudo. Nunca altera a programação. */
function sugestaoDeCarga(sessoes) {
  const duas = sessoes.slice(-2);
  if (duas.length < 2) return null;
  const cumpriu = duas.every(function (s) {
    return s.alvo.carga > 0 && s.series.length >= s.alvo.series && s.series.every(function (x) {
      return x.reps >= s.alvo.reps && x.carga >= s.alvo.carga && (!x.rpe || x.rpe <= 8);
    });
  });
  if (!cumpriu || duas[1].alvo.carga > duas[0].alvo.carga) return null;
  const atual = Math.min.apply(null, duas[1].series.map(function (s) { return s.carga; }));
  const passo = atual < 20 ? 1 : Math.max(2.5, Math.floor(atual * 0.05 / 2.5) * 2.5);
  return { de: atual, para: atual + passo };
}

function progressaoDe(treinos) {
  const mapa = sessoesPorExercicio(treinos);
  return Object.keys(mapa).sort().map(function (k) {
    const e = mapa[k];
    return {
      chave: k, nome: e.nome, recorde: Math.max.apply(null, e.sessoes.map(function (s) { return maiorCarga(s.series); })),
      sugestao: sugestaoDeCarga(e.sessoes),
      sessoes: e.sessoes.slice(-12).map(function (s) { return { data: s.data, carga: maiorCarga(s.series), series: s.series }; }),
    };
  });
}

/** Compara duas sessões do mesmo exercício. */
function compararSessoes(atual, anterior) {
  if (!anterior) return 'primeiro';
  const ca = maiorCarga(atual), cb = maiorCarga(anterior), ma = repsTotais(atual) / atual.length, mb = repsTotais(anterior) / anterior.length;
  if (ca > cb) return ma >= mb - 0.5 ? 'mais_carga' : 'mais_carga_menos_reps';
  if (ca < cb) return 'menos_carga';
  const ra = repsTotais(atual), rb = repsTotais(anterior);
  if (ra > rb) return 'mais_reps';
  return ra < rb * RECUO_RELEVANTE ? 'menos_reps' : 'estavel';
}
/** A melhor sessão do período: maior carga e, no empate, mais repetições. */
function melhorSessao(sessoes) {
  return sessoes.slice().sort(function (a, b) { return maiorCarga(b.series) - maiorCarga(a.series) || repsTotais(b.series) - repsTotais(a.series); })[0] || null;
}
function resumoSessao(s) { return s ? { carga: maiorCarga(s.series), reps: s.series.map(function (x) { return x.reps; }) } : null; }
function bateuRecorde(sessoesDoPeriodo, anteriores) {
  return sessoesDoPeriodo.length > 0 && anteriores.length > 0 &&
    Math.max.apply(null, sessoesDoPeriodo.map(function (s) { return maiorCarga(s.series); })) > Math.max.apply(null, anteriores.map(function (s) { return maiorCarga(s.series); }));
}

/** Mostrado ao aluno quando conclui o treino. */
function resumoDoTreino(treinos, treinoId) {
  const mapa = sessoesPorExercicio(treinos);
  return Object.keys(mapa).map(function (k) {
    const s = mapa[k].sessoes, i = s.findIndex(function (x) { return x.treinoId === treinoId; });
    if (i < 0) return null;
    return { nome: mapa[k].nome, situacao: compararSessoes(s[i].series, i ? s[i - 1].series : null), atual: resumoSessao(s[i]), anterior: resumoSessao(s[i - 1]),
      recorde: bateuRecorde([s[i]], s.slice(0, i)), sugestao: sugestaoDeCarga(s.slice(0, i + 1)) };
  }).filter(Boolean);
}

/** Semana (segunda a domingo) contra outra semana anterior, exercício por exercício. */
function compararSemanas(treinos, segunda, comparar, programacao) {
  const dentro = function (seg) { const fim = somaDias(seg, 6); return function (x) { return x.data >= seg && x.data <= fim; }; };
  const naAtual = dentro(segunda), naOutra = dentro(comparar), mapa = sessoesPorExercicio(treinos), exercicios = [];
  const previstos = {};
  programacao.forEach(function (d) { d.exercicios.forEach(function (e) { previstos[chaveExercicio(e.nome)] = true; }); });
  Object.keys(mapa).sort().forEach(function (k) {
    const s = mapa[k].sessoes, atuais = s.filter(naAtual), a = melhorSessao(atuais), b = melhorSessao(s.filter(naOutra));
    if (!a && !(b && previstos[k])) return; // exercício trocado pelo personal não aparece como perda
    const aa = resumoSessao(a), bb = resumoSessao(b);
    exercicios.push({ chave: k, nome: mapa[k].nome, situacao: a ? (b ? compararSessoes(a.series, b.series) : s[0].data < segunda ? 'sem_comparacao' : 'primeiro') : 'nao_realizado',
      atual: aa, anterior: bb, variacao: aa && bb && bb.carga > 0 ? Math.round((aa.carga / bb.carga - 1) * 1000) / 10 : null,
      recorde: bateuRecorde(atuais, s.filter(function (x) { return x.data < segunda; })) });
  });
  const total = function (f) { return Math.round(soma(treinos.filter(f), function (t) { return soma(t.exercicios, function (e) { return volumeDe(e.feitas); }); })); };
  const va = total(naAtual), vb = total(naOutra), feitos = treinos.filter(naAtual);
  return {
    segunda: segunda, comparar: comparar, concluidos: feitos.filter(function (t) { return t.concluido; }).length,
    previstos: programacao.filter(function (d) { return d.exercicios.length; }).length,
    historico: [5, 4, 3, 2, 1, 0].map(function (n) { const s = somaDias(segunda, -7 * n); return { segunda: s, volume: total(dentro(s)) }; }),
    volume: va, volumeAnterior: vb, variacaoVolume: vb > 0 ? Math.round((va / vb - 1) * 1000) / 10 : null,
    minutos: soma(feitos, function (t) { return t.minutos || 0; }), minutosCardio: soma(feitos, function (t) { return soma(t.cardio, function (c) { return c.minutos; }); }),
    recordes: exercicios.filter(function (e) { return e.recorde; }).length, exercicios: exercicios,
  };
}
