let ficha = null, painel = null, alunoAtual = null, acesso = null; // acesso = login e senha recém-gerados, exibidos uma única vez

const cartaoAcesso = () => acesso && html`<div class="cartao acesso"><h2>Acesso de ${acesso.nome}</h2>
  <dl><dt>Login</dt><dd>${acesso.login}</dd><dt>Senha</dt><dd>${acesso.senha}</dd></dl>
  <p class="suave">Envie agora ao aluno. A senha não aparece de novo; se ela se perder, gere outra.</p>
  <div class="linha"><button class="forte" id="copiar">Copiar mensagem</button><button id="fechar">Já enviei</button></div></div>`;
function ligarAcesso(redesenhar) {
  if (!$('#copiar')) return;
  $('#copiar').onclick = async () => {
    const onde = window.SERVIDOR_LOCAL ? '' : `\n${location.origin}${location.pathname}`;
    try { await navigator.clipboard.writeText(`Seu acesso ao ROX TRAINING:${onde}\nLogin: ${acesso.login}\nSenha: ${acesso.senha}`); avisar('Mensagem copiada.'); } catch { avisar('Não deu para copiar. Selecione o login e a senha na tela.'); }
  };
  $('#fechar').onclick = () => { acesso = null; redesenhar(); };
}


async function carregarPainel() { const v = visita, r = await api('personal.painel'); if (v !== visita) return false; painel = r; return true; }
async function rotaPersonal(tela, id, extra) {
  if (tela === 'frases') return telaFrases();
  if (tela === 'conta') return telaConta(html`<h1>Configurações</h1>`);
  const deAluno = { aluno: telaAluno, treino: () => detalheTreino(extra), programacao: () => extra ? editarDia(Number(extra)) : telaProgramacao(), relatorios: () => telaSemanal(extra && `${extra.slice(0, 4)}-${extra.slice(4, 6)}-${extra.slice(6)}`), progressao: () => pintar(telaProgressao(ficha.progressao, escolher('Progressão de cargas', 'progressao'), extra, `progressao-${ficha.id}`)), avaliacoes: telaAvaliar, metas: telaMetas }[tela];
  if (!painel || !deAluno) { esperando(); if (!await carregarPainel()) return; }
  if (!deAluno) return tela === 'alunos' ? telaAlunos() : telaPainel();
  id = id || alunoAtual || painel.alunos[0]?.id;
  if (!id) return irPara('alunos');
  if (!ficha || ficha.id !== id || (tela === 'aluno')) { esperando(); const v = visita, f = await api('personal.ficha', { alunoId: id }); if (v !== visita) return; ficha = f; }
  alunoAtual = id;
  await deAluno();
  const s = $('#qual-aluno'); if (s) s.onchange = () => irPara(`${s.dataset.tela}-${s.value}`);
}
/** Título com troca de aluno, igual em todas as áreas do menu. */
const escolher = (titulo, tela) => html`<div class="linha entre"><h1 style="flex:1 1 240px">${titulo}</h1><label style="flex:1 1 220px;max-width:320px">Aluno<select id="qual-aluno" data-tela="${tela}">${painel.alunos.map((a) => html`<option value="${a.id}" ${a.id === ficha.id ? 'selected' : ''}>${a.nome}</option>`)}</select></label></div>`;

// ---------- visão geral e alunos ----------
function telaPainel() {
  const p = painel, a = p.alunos, max = Math.max(1, ...p.semanas.map((s) => s.treinos)), pend = a.filter((x) => x.avaliacaoPendente);
  if (!a.length) return telaAlunos();
  pintar(html`<div><p class="suave">${new Date(p.hoje + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p><h1>Visão geral</h1></div>
    <div class="quatro">${[[a.filter((x) => x.ativo).length, 'Alunos que treinaram em 30 dias'], [p.treinos30, 'Treinos concluídos em 30 dias'], [a.filter((x) => x.evoluindo).length, 'Alunos com progressão em 30 dias'], [pend.length, 'Sem avaliação há mais de 60 dias']].map(([n, t]) => html`<div class="cartao num"><b>${n}</b><span>${t}</span></div>`)}</div>
    <div class="grade"><section class="cartao"><h2>Treinos concluídos por semana</h2><div class="colunas">${p.semanas.map((s, i) => html`<div title="Semana de ${semanaTexto(s.segunda)}: ${s.treinos}"><b>${s.treinos}</b><i style="height:${Math.max(2, s.treinos / max * 100)}px"></i>${i === 3 ? 'Esta' : diaMes(s.segunda)}</div>`)}</div></section>
      <section class="cartao"><h2>Atividade recente</h2>${p.atividades.length ? html`<table><tbody>${p.atividades.map((x) => html`<tr><td><a href="#aluno-${x.alunoId}">${x.nome}</a><br><span class="suave">${x.texto}</span></td><td class="n suave">${data(x.em)}</td></tr>`)}</tbody></table>` : html`<p class="suave">Os treinos dos alunos aparecem aqui.</p>`}</section>
      ${pend.length > 0 && html`<section class="cartao"><h2>Avaliações pendentes</h2>${pend.map((x) => html`<p><a href="#avaliacoes-${x.id}">${x.nome}</a></p>`)}</section>`}</div>`);
}
function telaAlunos() {
  pintar(html`<h1>Meus alunos</h1>${cartaoAcesso()}<div class="grade">
    ${painel.alunos.length ? html`<ul class="lista">${painel.alunos.map((a) => html`<li><a class="item" href="#aluno-${a.id}"><span><b>${a.nome}</b><br><span class="suave">${a.ultimo ? 'Último treino: ' + data(a.ultimo) : 'Ainda não treinou'}</span></span><span class="n">${a.naSemana} de ${a.previstos}<br><span class="suave">na semana</span></span></a></li>`)}</ul>` : html`<p>Cadastre o primeiro aluno para montar a programação dele.</p>`}
    <form class="cartao" id="novo"><h2>Cadastrar aluno</h2><label>Nome completo<input name="nome" required maxlength="80" autocomplete="off"></label><button type="submit" class="forte">Cadastrar e gerar acesso</button></form></div>`);
  ligarAcesso(telaAlunos);
  aoEnviar($('#novo'), 'Cadastrando…', async () => {
    acesso = await api('personal.criarAluno', { nome: $('#novo').nome.value });
    painel.alunos.push({ id: acesso.id, nome: acesso.nome, ultimo: null, naSemana: 0, previstos: 0, avaliacaoPendente: true });
    painel.alunos.sort((a, b) => a.nome.localeCompare(b.nome)); telaAlunos(); scrollTo(0, 0);
  });
}
function telaAluno() {
  const f = ficha, nomeTreino = (id) => { const t = f.treinos.find((x) => x.id === id); return t ? `, sobre ${t.nome} (${data(t.data)})` : ''; };
  pintar(html`<div><a href="#alunos" class="suave">Meus alunos</a><h1>${f.nome}</h1></div>${acesso?.id === f.id && cartaoAcesso()}
    <nav class="abas">${[['programacao', 'Programação'], ['relatorios', 'Relatório semanal'], ['progressao', 'Cargas'], ['avaliacoes', 'Avaliações'], ['metas', 'Peso e metas']].map(([k, n]) => html`<a href="#${k}-${f.id}">${n}</a>`)}</nav>
    <div class="grade"><section><h2>Treinos das últimas 12 semanas</h2>${f.treinos.length ? html`<ul class="lista">${f.treinos.map((t) => html`<li><a class="item" href="#treino-${f.id}-${t.id}"><span><b>${t.nome}</b><br><span class="suave">${data(t.data)}${!t.concluido && ', não concluído'}</span></span><span class="n">${t.seriesFeitas} de ${t.seriesPrevistas} séries<br><span class="suave">${num(t.volume)} kg</span></span></a></li>`)}</ul>` : html`<p class="suave">Os treinos aparecem aqui assim que o aluno registrar a primeira série.</p>`}</section>
    <div style="display:grid;gap:22px"><section class="cartao"><h2>Comentários</h2>${formComentario()}${f.comentarios.map((c) => html`<div><p class="texto">${c.texto}</p><div class="linha entre"><span class="suave">${data(c.em)}${nomeTreino(c.treinoId)}</span><button class="leve perigo" data-apagar="${c.id}">Excluir</button></div></div>`)}</section>
    <section class="cartao"><h2>Acesso do aluno</h2><p>Login: <b>${f.login}</b></p><div><button id="senha">Gerar nova senha</button></div></section></div></div>`);
  ligarAcesso(telaAluno); ligarComentario('', telaAluno);
  confirmar($('#senha'), 'Confirmar: a senha atual deixa de valer', 'Gerando…', async () => { acesso = await api('personal.novaSenha', { alunoId: f.id }); telaAluno(); scrollTo(0, 0); });
  $$('[data-apagar]').forEach((b) => confirmar(b, 'Confirmar exclusão', 'Excluindo…', async () => { ficha = await api('personal.apagarComentario', { alunoId: f.id, id: b.dataset.apagar }); telaAluno(); }));
}
function detalheTreino(id) {
  const t = ficha.treinos.find((x) => x.id === id);
  if (!t) return irPara(`aluno-${ficha.id}`);
  const notas = ficha.comentarios.filter((c) => c.treinoId === id);
  pintar(html`<div><a href="#aluno-${ficha.id}" class="suave">${ficha.nome}</a><h1>${t.nome}</h1><p class="suave">${data(t.data)}, ${t.concluido ? 'concluído' : 'não concluído'}. ${t.seriesFeitas} de ${t.seriesPrevistas} séries, ${num(t.volume)} kg no total${t.minutos && `, ${t.minutos} min`}.</p></div>
    ${t.exercicios.map((e) => html`<section><div><h2>${e.nome}</h2><p class="suave">Previsto: ${e.series} x ${e.reps}, ${kg(e.carga)}</p></div>
      ${e.feitas.length ? html`<table><thead><tr><th>Série</th><th class="n">Repetições</th><th class="n">Carga</th></tr></thead><tbody>${e.feitas.map((s) => html`<tr><td>${s.numero}${s.rpe && html` <span class="suave">esforço ${s.rpe}</span>`}</td><td class="n">${s.reps}</td><td class="n">${kg(s.carga)}</td></tr>`)}</tbody></table>` : html`<p>Nenhuma série registrada.</p>`}</section>`)}
    <section><h2>Cardio</h2>${t.cardio.length ? t.cardio.map((c) => html`<p>${c.tipo}: ${c.minutos} min, ${INTENSIDADE[c.intensidade].toLowerCase()}</p>`) : html`<p class="suave">Nenhum cardio registrado.</p>`}</section>
    <section><h2>Comentários deste treino</h2>${notas.map((c) => html`<p class="texto">${c.texto}</p>`)}${formComentario()}</section>`);
  ligarComentario(id, () => detalheTreino(id));
}

const formComentario = () => html`<form id="comentar"><label>Novo comentário (o aluno vê na área dele)<textarea name="texto" required maxlength="2000"></textarea></label><div><button type="submit" class="forte">Publicar comentário</button></div></form>`;
function ligarComentario(treinoId, depois) {
  aoEnviar($('#comentar'), 'Publicando…', async () => { ficha = await api('personal.comentar', { alunoId: ficha.id, treinoId, texto: $('#comentar').texto.value }); avisar('Comentário publicado.'); depois(); });
}

// ---------- programação ----------
function telaProgramacao() {
  pintar(html`${escolher('Programação', 'programacao')}<p class="suave">A semana se repete até você mudar. O treino que o aluno já começou não é alterado, e o histórico de cada exercício continua.</p>
    <ul class="lista">${ficha.programacao.map((d) => html`<li><a class="item" href="#programacao-${ficha.id}-${d.dia}"><span class="dia"><i>${DIAS[d.dia].slice(0, 3)}</i><span><b>${d.exercicios.length ? d.nome : 'Descanso'}</b><br><span class="suave">${d.exercicios.length ? plural(d.exercicios.length, 'exercício', 'exercícios') : 'Montar treino'}</span></span></span></a></li>`)}</ul>`);
}
function editarDia(n) {
  const original = ficha.programacao[n - 1];
  if (!original) return irPara(`programacao-${ficha.id}`);
  const nomes = [...new Set([...ficha.progressao.map((e) => e.nome), ...ficha.programacao.flatMap((d) => d.exercicios.map((e) => e.nome))])].sort();
  const novo = () => ({ nome: '', series: 3, reps: 12, carga: 0 });
  const tinha = original.exercicios.length > 0;
  const d = { nome: original.nome, exercicios: tinha ? original.exercicios.map((e) => ({ ...e })) : [novo()] };
  const colher = () => {
    d.nome = $('#dia').nomeDia.value;
    d.exercicios = $$('.exercicio').map((x) => ({ nome: $('[name=nome]', x).value, series: $('[name=series]', x).value, reps: $('[name=reps]', x).value, carga: $('[name=carga]', x).value }));
  };
  const salvar = async (exercicios, msg) => { ficha = await api('personal.salvarDia', { alunoId: ficha.id, dia: n, nome: exercicios.length ? d.nome : '', exercicios }); avisar(msg); irPara(`programacao-${ficha.id}`); };
  const desenhar = () => {
    pintar(html`<div><a href="#programacao-${ficha.id}" class="suave">Programação de ${ficha.nome}</a><h1>${DIAS[n]}</h1></div>
      <form id="dia"><label>Nome do treino<input name="nomeDia" required maxlength="60" value="${d.nome}" placeholder="Ex.: Peito e tríceps"></label>
      ${d.exercicios.map((e, i) => html`<div class="exercicio"><label>Exercício ${i + 1}<input name="nome" required maxlength="80" list="exercicios" autocomplete="off" value="${e.nome}"></label>
        <div class="tres"><label>Séries<input name="series" inputmode="numeric" required value="${e.series}"></label><label>Repetições<input name="reps" inputmode="numeric" required value="${e.reps}"></label><label>Carga (kg)<input name="carga" inputmode="decimal" required value="${String(e.carga).replace('.', ',')}"></label></div>
        <div class="linha entre">${i ? html`<button type="button" class="leve" data-sobe="${i}">Mover para cima</button>` : html`<span></span>`}${d.exercicios.length > 1 && html`<button type="button" class="leve perigo" data-tira="${i}">Remover</button>`}</div></div>`)}
      <button type="button" id="mais">Adicionar exercício</button><datalist id="exercicios">${nomes.map((x) => html`<option value="${x}">`)}</datalist><p class="suave">Use carga 0 para exercícios com o peso do corpo. Repita o mesmo nome para manter o histórico do exercício.</p>
      <button type="submit" class="forte grande">Salvar ${DIAS[n].toLowerCase()}</button>${tinha && html`<button type="button" class="leve perigo" id="descanso">Tornar dia de descanso</button>`}</form>`);
    $('#mais').onclick = () => { colher(); d.exercicios.push(novo()); desenhar(); $$('.exercicio [name=nome]').pop().focus(); };
    $$('[data-tira]').forEach((b) => { b.onclick = () => { colher(); d.exercicios.splice(b.dataset.tira, 1); desenhar(); }; });
    $$('[data-sobe]').forEach((b) => { b.onclick = () => { colher(); const i = +b.dataset.sobe; d.exercicios.splice(i - 1, 0, d.exercicios.splice(i, 1)[0]); desenhar(); }; });
    aoEnviar($('#dia'), 'Salvando…', () => { colher(); return salvar(d.exercicios.map((e) => ({ nome: e.nome, series: lerNumero(e.series), reps: lerNumero(e.reps), carga: lerNumero(e.carga) })), 'Treino salvo.'); });
    if (tinha) confirmar($('#descanso'), 'Confirmar: apagar o treino deste dia', 'Salvando…', () => salvar([], 'Dia de descanso salvo.'));
  };
  desenhar();
}


// ---------- relatório semanal ----------
async function telaSemanal(seg) {
  const semanas = Array.from({ length: 12 }, (_, i) => outroDia(ficha.segunda, -7 * i)), comTreino = (s) => ficha.treinos.some((t) => t.data >= s && t.data <= outroDia(s, 6));
  const segunda = semanas.includes(seg) ? seg : semanas.slice(1).find(comTreino) || ficha.segunda, salvo = ficha.semanais.find((r) => r.segunda === segunda), cab = escolher('Relatório semanal', 'relatorios');
  const opcao = (s, sel) => html`<option value="${s}" ${s === sel ? 'selected' : ''}>${semanaTexto(s)}${s === ficha.segunda && ' (atual)'}${!comTreino(s) && ', sem treino'}</option>`;
  const ligarTroca = () => { $('#semana').onchange = () => irPara(`relatorios-${ficha.id}-${$('#semana').value.replace(/-/g, '')}`); };
  const seletor = html`<label>Semana<select id="semana">${semanas.map((s) => opcao(s, segunda))}</select></label>`;
  const botaoImagem = (r, texto) => { $('#imagem').onclick = () => comBotao($('#imagem'), 'Criando…', async () => mostrarArte($('#arte'), await arteSemana(r, texto()), 'rox-semana.png')); };
  if (salvo && salvo.status !== 'rascunho') {
    pintar(html`${cab}${seletor}<p><span class="selo sobe">${salvo.status === 'visualizado' ? 'Visualizado pelo aluno' : 'Publicado, ainda não visto'}</span></p><section class="cartao"><h2>Sua mensagem</h2><p class="texto">${salvo.mensagem}</p>${salvo.proxima && html`<h3>Próxima semana</h3><p class="texto">${salvo.proxima}</p>`}</section>${corpoSemanal(salvo.retrato, salvo.notas)}<button id="imagem">Criar imagem para compartilhar</button><div id="arte"></div>`);
    botaoImagem(salvo.retrato, () => salvo.mensagem); return ligarTroca();
  }
  const anteriores = Array.from({ length: 8 }, (_, i) => outroDia(segunda, -7 * (i + 1)));
  let comparar = salvo?.comparar || anteriores.find(comTreino) || anteriores[0], r, rasc = salvo || { mensagem: '', proxima: '', notas: {} };
  const v = visita, alunoId = ficha.id;
  const desenhar = () => {
    pintar(html`${cab}<form id="semanal"><div class="dois">${seletor}<label>Comparar com<select id="comparar">${anteriores.map((s) => opcao(s, comparar))}</select></label></div>
      ${segunda === ficha.segunda && html`<p class="suave">Esta semana ainda não terminou. Depois de publicado, o relatório não muda mais.</p>`}
      ${corpoSemanal(r, {}, (e) => html`<label>Comentário (opcional)<input data-nota="${e.chave}" maxlength="500" value="${rasc.notas[e.chave]}"></label>`)}
      <section class="cartao"><h2>Sua avaliação</h2><label>Mensagem para o aluno<textarea name="mensagem" maxlength="2000">${rasc.mensagem}</textarea></label><label>Próxima semana (opcional)<textarea name="proxima" maxlength="1000">${rasc.proxima}</textarea></label></section>
      <div class="linha"><button type="button" class="forte" id="publicar">Publicar relatório semanal</button><button type="submit">Salvar rascunho</button></div><p class="suave">O aluno só vê depois que você publicar.</p></form>`);
    ligarTroca(); const s = $('#qual-aluno'); s.onchange = () => irPara(`relatorios-${s.value}`);
    const f = $('#semanal'), colher = () => ({ mensagem: f.mensagem.value, proxima: f.proxima.value, notas: Object.fromEntries($$('[data-nota]').map((x) => [x.dataset.nota, x.value])) });
    const salvar = async (publicar) => { ficha = await api('personal.salvarSemanal', { alunoId, segunda, comparar, publicar, ...colher() }); avisar(publicar ? 'Relatório publicado.' : 'Rascunho salvo.'); if (publicar) { irPara(`relatorios-${alunoId}-${segunda.replace(/-/g, '')}`); } };
    aoEnviar(f, 'Salvando…', () => salvar(false)); confirmar($('#publicar'), 'Confirmar publicação', 'Publicando…', () => salvar(true));
    $('#comparar').onchange = async () => { const novo = $('#comparar').value; rasc = colher(); try { const x = await api('personal.analisarSemana', { alunoId, segunda, comparar: novo }); if (v === visita) { r = x; comparar = novo; } } catch (e) { avisar(e.message); } if (v === visita) desenhar(); };
  };
  esperando(); r = await api('personal.analisarSemana', { alunoId, segunda, comparar });
  if (v === visita) desenhar();
}

// ---------- avaliações ----------
/** Reduz a foto e a regrava em JPEG, o que também remove a localização GPS do arquivo. */
async function prepararFoto(arquivo) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const f = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * f); c.height = Math.round(img.naturalHeight * f);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82).split(',')[1];
  } catch { throw new Error(`Não foi possível abrir ${arquivo.name}. Use uma foto JPEG ou PNG.`); } finally { URL.revokeObjectURL(url); }
}
function telaAvaliar() {
  pintar(html`${escolher('Avaliações físicas', 'avaliacoes')}<p class="suave">O aluno vê as próprias avaliações e fotos na área dele.</p>
    <div class="grade"><form class="cartao" id="tecnico"><h2>Nova avaliação</h2><label>Data<input type="date" name="data" required max="${ficha.hoje}" value="${ficha.hoje}"></label><div class="dois">${MEDIDAS.map(([k, n, u]) => html`<label>${n} (${u})<input name="${k}" inputmode="decimal" autocomplete="off"></label>`)}</div><label>Observações<textarea name="texto" maxlength="5000"></textarea></label><label>Fotos (até 6)<input type="file" name="fotos" accept="image/*" multiple></label><button type="submit" class="forte">Lançar avaliação</button></form>
    <div style="display:grid;gap:16px">${listaAvaliacoes(ficha.avaliacoes, true)}</div></div>`);
  const f = $('#tecnico'), alunoId = ficha.id, deNovo = () => irPara(`avaliacoes-${alunoId}`);
  aoEnviar(f, 'Enviando…', async () => {
    const bio = {}, arquivos = [...f.fotos.files], fotos = [];
    MEDIDAS.forEach(([k]) => { if (f[k].value.trim()) bio[k] = lerNumero(f[k].value); });
    if (arquivos.length > 6) throw new Error('Escolha até 6 fotos.');
    for (const a of arquivos) fotos.push(await prepararFoto(a));
    ficha = await api('personal.lancarAvaliacao', { alunoId, data: f.data.value, texto: f.texto.value, bio, fotos }); painel = null; avisar('Avaliação lançada.'); deNovo();
  });
  ligarFotos(ficha.avaliacoes, 'personal.foto', { alunoId });
  $$('[data-apagar]').forEach((b) => confirmar(b, 'Confirmar exclusão', 'Excluindo…', async () => { ficha = await api('personal.apagarAvaliacao', { alunoId, id: b.dataset.apagar }); painel = null; deNovo(); }));
}

// ---------- peso e metas ----------
function telaMetas() {
  const l = ficha.pesos, p = ficha.perfil, m = calcularMetas(p, l.at(-1)?.peso, ficha.hoje), alunoId = ficha.id;
  pintar(html`${escolher('Peso e metas', 'metas')}<div class="grade"><section class="cartao"><h2>Peso</h2>${l.length ? html`<div class="dois"><div class="num"><b>${num(l.at(-1).peso)} kg</b><span>Último registro, ${diaMes(l.at(-1).em)}</span></div>${l.length > 1 && html`<div class="num"><b>${sinal(l.at(-1).peso - l[0].peso)} kg</b><span>Desde ${diaMes(l[0].em)}</span></div>`}</div>${graficoLinha(l.slice(-12).map((x) => ({ rotulo: diaMes(x.em), valor: x.peso })), 'kg')}` : html`<p class="suave">O aluno ainda não registrou o peso.</p>`}</section>
    <section class="cartao"><h2>Metas nutricionais</h2>${m.proteina ? html`<p>Objetivo: <b>${OBJETIVO[p.objetivo]}</b>. ${m.ajustada ? 'Metas ajustadas por você.' : 'Metas automáticas.'}</p><div class="dois"><div class="num"><b>${m.proteina} g</b><span>Proteína por dia</span></div><div class="num"><b>${m.carbo} g</b><span>Carboidrato por dia</span></div></div>
      <form id="metas"><div class="dois"><label>Proteína (g por kg)<input name="proteina" inputmode="decimal" required value="${num(m.gp)}"></label><label>Carboidrato (g por kg)<input name="carbo" inputmode="decimal" required value="${num(m.gc)}"></label></div><div class="linha"><button type="submit" class="forte">Salvar ajuste</button>${m.ajustada && html`<button type="button" id="auto">Voltar ao automático</button>`}</div></form><p class="suave">Referência geral. A prescrição de dieta cabe ao nutricionista.</p>` : html`<p>${m.bloqueio || (m.falta === 'peso' ? 'O aluno ainda não registrou o peso.' : 'O aluno ainda não preencheu os dados na aba Dieta.')}</p>`}</section></div>`);
  const f = $('#metas'); if (!f) return;
  const salvar = async (proteina, carbo) => { ficha = await api('personal.salvarMetas', { alunoId, proteina, carbo }); avisar('Metas salvas.'); irPara(`metas-${alunoId}`); };
  aoEnviar(f, 'Salvando…', () => salvar(lerNumero(f.proteina.value), lerNumero(f.carbo.value)));
  if ($('#auto')) $('#auto').onclick = () => comBotao($('#auto'), 'Salvando…', () => salvar(null, null));
}

// ---------- frases ----------
async function telaFrases() {
  esperando();
  const v = visita; let r = await api('personal.frases');
  if (v !== visita) return;
  const desenhar = () => {
    pintar(html`<h1>Frases do dia</h1><div class="grade"><section class="cartao"><h3>Hoje seus alunos veem</h3><p class="frase">${r.hoje.frase}</p><p class="suave">${r.hoje.autor}</p></section>
      <form class="cartao" id="frase"><h2>Nova frase</h2><label>Frase<textarea name="frase" required maxlength="220"></textarea></label><label>Autor<input name="autor" required maxlength="60"></label><button type="submit" class="forte">Adicionar frase</button><p class="suave">Use frases suas ou com autoria confirmada.</p></form></div>
      ${r.frases.length ? html`<ul class="lista">${r.frases.map((f) => html`<li><p><b>${f.frase}</b></p><div class="linha entre"><span class="suave">${f.autor}${!f.ativa && ', pausada'}</span><button class="leve" data-pausar="${f.id}">${f.ativa ? 'Pausar' : 'Reativar'}</button><button class="leve perigo" data-apagar="${f.id}">Excluir</button></div></li>`)}</ul>` : html`<p class="suave">Enquanto você não cadastrar frases, o app usa as do próprio ROX TRAINING.</p>`}`);
    const f = $('#frase'); aoEnviar(f, 'Adicionando…', async () => { r = await api('personal.salvarFrase', { frase: f.frase.value, autor: f.autor.value }); desenhar(); });
    $$('[data-pausar]').forEach((b) => { b.onclick = () => comBotao(b, 'Salvando…', async () => { const x = r.frases.find((y) => y.id === b.dataset.pausar); r = await api('personal.salvarFrase', { ...x, ativa: !x.ativa }); desenhar(); }); });
    $$('[data-apagar]').forEach((b) => confirmar(b, 'Confirmar exclusão', 'Excluindo…', async () => { r = await api('personal.apagarFrase', { id: b.dataset.apagar }); desenhar(); }));
  };
  desenhar();
}
