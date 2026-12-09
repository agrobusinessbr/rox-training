let dados = null, lidoEm = 0, foco = null, encerrou = false, cardios = [], resumo = null, receitaAtual = null;

// ---------- fila de séries ----------
// O aluno avança na hora; a série fica guardada no aparelho até o servidor confirmar.
// Reenviar é seguro: no servidor, a mesma série é corrigida, nunca duplicada.
const fila = {
  itens: [], enviando: null, erro: false,
  chave() { return 'fila:' + estado.usuario.id; },
  carregar() { this.itens = guardado.ler(this.chave()) || []; },
  por(item) { this.itens.push(item); guardado.gravar(this.chave(), this.itens); this.enviar(); },
  enviar() { return this.enviando ||= this.rodar().finally(() => { this.enviando = null; this.mostrar(); }); },
  async rodar() {
    this.erro = false;
    while (this.itens.length && estado.usuario) {
      this.mostrar();
      const chave = this.chave();
      try { await api('aluno.registrarSerie', this.itens[0]); } catch (e) {
        if (['rede', 'ocupado', 'interno', 'sessao'].includes(e.codigo)) { this.erro = true; return; } // fica guardada para nova tentativa
        this.itens = []; guardado.gravar(chave, null); // recusada de vez: volta ao que o servidor tem
        avisar(e.message); dados = null; foco = null; setTimeout(navegar); return;
      }
      this.itens.shift(); guardado.gravar(chave, this.itens.length ? this.itens : null);
    }
  },
  mostrar() {
    const s = $('#fila'); if (!s) return;
    s.textContent = !this.itens.length ? 'Tudo salvo.' : this.erro ? `Sem conexão. ${plural(this.itens.length, 'série guardada', 'séries guardadas')} neste aparelho.` : 'Salvando…';
  },
};
setInterval(() => { if (estado.usuario?.papel === 'aluno' && fila.itens.length) fila.enviar(); }, 8000);
addEventListener('online', () => { if (fila.itens.length) fila.enviar(); });


async function carregarTudo() {
  await fila.enviar();
  if (fila.itens.length) throw new ErroApi('rede', `${plural(fila.itens.length, 'série ainda não foi enviada', 'séries ainda não foram enviadas')}. Elas estão guardadas neste aparelho. Verifique a internet e tente de novo.`);
  const v = visita, r = await api('aluno.tudo');
  if (v !== visita) return false;
  dados = r; lidoEm = Date.now(); foco = null; encerrou = false;
  return true;
}
async function rotaAluno(tela, id, extra) {
  if (!dados || (tela === 'inicio' && Date.now() - lidoEm > 3e5)) { esperando(); if (!await carregarTudo()) return; }
  ({ treinos: telaTreinos, treino: telaTreino, resumo: telaResumo, peso: telaPeso, dieta: telaDieta, perfil: telaPerfil, evolucao: telaEvolucao, relatorio: telaRelatorio,
    progressao: () => pintar(telaProgressao(dados.progressao, html`<h1>Progressão de cargas</h1>`, id, 'progressao')), avaliacoes: telaAvaliacoes, conta: () => telaConta(html`<h1>Conta</h1>`) }[tela] || telaInicio)(id, extra);
}
const pesoAtual = () => dados.pesos.at(-1)?.peso;
const metasAtuais = () => calcularMetas(dados.perfil, pesoAtual(), dados.hoje);

// ---------- início e treinos ----------
function cartaoHoje() {
  const t = dados.treino, hoje = dados.dias[dados.diaSemana - 1], nome = DIAS[dados.diaSemana].toLowerCase();
  return html`<div class="cartao ${t?.concluido || (!t && !hoje.exercicios.length) ? '' : 'forte'}">${t?.concluido ? html`<h2>${t.nome} concluído</h2><p>Bom descanso até o próximo treino.</p>`
    : t ? html`<h2>${t.nome}</h2><p>Treino em andamento.</p><button class="grande" id="ir">Continuar treino</button>`
    : hoje.exercicios.length ? html`<h2>${hoje.nome}</h2><p>${plural(hoje.exercicios.length, 'exercício', 'exercícios')} para hoje, ${nome}.</p><button class="grande" id="ir">Iniciar treino</button>`
    : html`<h2>Hoje é descanso</h2><p>Não há treino programado para ${nome}.</p>`}</div>`;
}
function ligarHoje() {
  const ir = $('#ir');
  if (ir) ir.onclick = () => comBotao(ir, 'Abrindo…', async () => { if (!dados.treino) dados.treino = await api('aluno.iniciar'); cardios = guardado.ler('cardio:' + dados.treino.id) || []; irPara('treino'); });
}
function telaInicio() {
  const d = dados, previstos = d.dias.filter((x) => x.exercicios.length).length, m = metasAtuais(), novo = d.semanais.find((r) => r.status === 'publicado'), c = d.comentarios[0];
  pintar(html`<h1>Olá, ${estado.usuario.nome.split(' ')[0]}</h1>${novo && html`<a class="botao" href="#relatorio-${novo.id}">Novo relatório do seu personal: ver evolução</a>`}${cartaoHoje()}
    <div class="cartao"><h2>Sua semana</h2><div class="tres"><div class="num"><b>${d.concluidos}${previstos > 0 && ` de ${previstos}`}</b><span>Treinos feitos</span></div><div class="num"><b>${pesoAtual() ? num(pesoAtual()) : '–'}</b><span>Peso (kg)</span></div><div class="num"><b>${m.proteina ? m.proteina + ' g' : '–'}</b><span>Proteína por dia</span></div></div>${previstos > 0 && html`<div class="medidor"><i style="width:${Math.min(100, d.concluidos / previstos * 100)}%"></i></div>`}${d.ultimo && html`<p class="suave">Último treino: ${d.ultimo.nome}, ${data(d.ultimo.data)}, ${num(d.ultimo.volume)} kg no total.</p>`}</div>
    <section class="cartao"><h3>Frase do dia</h3><p class="frase">${d.frase.frase}</p><p class="suave">${d.frase.autor}</p><div class="linha"><button data-arte="1920">Para Stories</button><button data-arte="1080">Para o feed</button></div><div id="arte"></div></section>
    ${c && html`<section class="cartao"><h3>Comentário do personal</h3><p class="texto">${c.texto}</p><span class="suave">${data(c.em)}</span></section>`}`);
  ligarHoje();
  $$('[data-arte]').forEach((b) => { b.onclick = () => comBotao(b, 'Criando…', async () => mostrarArte($('#arte'), await arteFrase(d.frase, +b.dataset.arte), 'rox-frase-do-dia.png')); });
}
function telaTreinos() {
  pintar(html`<h1>Treinos</h1>${cartaoHoje()}<section><h2>Minha programação</h2><ul class="lista">${dados.dias.map((d) => { const cab = html`<span class="dia ${d.dia === dados.diaSemana ? 'hoje' : ''}"><i>${DIAS[d.dia].slice(0, 3)}</i><span><b>${d.exercicios.length ? d.nome : 'Descanso'}</b>${d.exercicios.length > 0 && html`<br><span class="suave">${plural(d.exercicios.length, 'exercício', 'exercícios')}</span>`}</span></span>`;
    return html`<li>${d.exercicios.length ? html`<details><summary>${cab}</summary><table><tbody>${d.exercicios.map((e) => html`<tr><td>${comMiniatura(e.nome, e.nome)}</td><td class="n">${previsto(e)}</td><td class="n">${cargaPrevista(e)}</td></tr>`)}</tbody></table></details>` : cab}</li>`; })}</ul></section>`);
  ligarHoje();
}

function telaTreino() {
  const t = dados.treino;
  if (!t || t.concluido) return irPara('treinos');
  const pendente = t.exercicios.findIndex((e) => e.feitas.length < e.series);
  if (!foco && (pendente < 0 || encerrou)) return telaCardio(t);
  const i = foco ? foco.ex : pendente, e = t.exercicios[i], n = foco ? foco.n : e.feitas.length + 1, corrigindo = n <= e.feitas.length, ant = e.anterior[n - 1], tempo = tempoDe(e.nome);
  const base = e.feitas[n - 1] || e.feitas.at(-1) || e, rpe = e.feitas[n - 1]?.rpe; // parte da série anterior; na primeira, do previsto
  pintar(html`<div><p class="suave">Exercício ${i + 1} de ${t.exercicios.length}</p><h1>${e.nome}</h1><p>Previsto: ${previsto(e)}${cargaPrevista(e) && `, ${cargaPrevista(e)}`}</p></div>
    ${urlImagem(e.nome) && html`<details class="como" ${e.feitas.length ? '' : 'open'}><summary><span>Como fazer</span></summary><img alt="Ilustração do movimento: ${e.nome}" src="${urlImagem(e.nome)}"></details>`}
    <div class="series" aria-label="Séries">${Array.from({ length: e.series }, (_, k) => { const feita = k < e.feitas.length; return html`<button class="${feita ? 'feita' : ''} ${k + 1 === n ? 'atual' : ''}" ${feita ? '' : 'disabled'} data-serie="${k + 1}" aria-label="Série ${k + 1}, ${feita ? 'registrada, tocar para corrigir' : 'não registrada'}">${k + 1}</button>`; })}</div>
    <form id="serie"><div><h2>${corrigindo ? 'Corrigir série' : 'Série'} ${n} de ${e.series}</h2><p class="suave">${ant ? html`Na última vez: <b>${tempo ? `${ant.reps} ${tempo.u}${ant.carga > 0 ? ', ' + kg(ant.carga) : ''}` : `${kg(ant.carga)} x ${ant.reps}`}</b>` : 'Primeiro registro desta série.'}${e.recorde > 0 && `. Recorde: ${kg(e.recorde)}`}</p></div>
      ${[['carga', 'Carga usada (kg)', 2.5, 'decimal'], ['reps', tempo ? `${tempo.rotulo} feitos` : 'Repetições feitas', tempo?.u === 's' ? 5 : 1, 'numeric']].filter(([k]) => k === 'reps' || tempo?.u !== 'min').map(([k, rot, passo, modo]) => html`<div><label for="${k}">${rot}</label><div class="ajuste"><button type="button" data-k="${k}" data-v="${-passo}" aria-label="Diminuir ${rot.toLowerCase()}">−</button><input id="${k}" inputmode="${modo}" autocomplete="off" value="${String(base[k]).replace('.', ',')}"><button type="button" data-k="${k}" data-v="${passo}" aria-label="Aumentar ${rot.toLowerCase()}">+</button></div></div>`)}
      ${n === e.series && html`<fieldset class="opcoes rpe"><legend>Esforço nesta série (opcional; 10 é o máximo)</legend>${[6, 7, 8, 9, 10].map((v) => html`<label><input type="radio" name="rpe" value="${v}" ${v === rpe ? 'checked' : ''}><span>${v}</span></label>`)}</fieldset>`}
      <button type="submit" class="forte grande">${corrigindo ? 'Salvar correção' : `Registrar série ${n}`}</button>${foco && html`<button type="button" class="leve" id="voltar">Voltar sem corrigir</button>`}</form>
    <p class="suave" id="fila" role="status"></p>${resumoExercicios(t)}
    <div class="linha entre"><a href="#treinos">Pausar e voltar ao menu</a>${!foco && html`<button class="leve perigo" id="encerrar">Encerrar antes do fim</button>`}</div>`);
  fila.mostrar(); ligarResumo();
  $$('[data-k]').forEach((b) => { b.onclick = () => { const c = $('#' + b.dataset.k); c.value = String(Math.max(0, (lerNumero(c.value) || 0) + Number(b.dataset.v))).replace('.', ','); }; });
  $$('[data-serie]').forEach((b) => { b.onclick = () => { foco = { ex: i, n: +b.dataset.serie }; telaTreino(); }; });
  if (foco) $('#voltar').onclick = () => { foco = null; telaTreino(); };
  else confirmar($('#encerrar'), 'Confirmar: ir para o cardio', '…', async () => { encerrou = true; telaTreino(); scrollTo(0, 0); });
  $('#serie').onsubmit = (ev) => {
    ev.preventDefault();
    const reps = lerNumero($('#reps').value), carga = $('#carga') ? lerNumero($('#carga').value) : 0, marcado = $('[name=rpe]:checked');
    if (!Number.isInteger(reps) || reps > 500) return avisar(`${tempo?.rotulo || 'Repetições'}: informe um número inteiro.`);
    if (!(carga <= 1000)) return avisar('Carga: informe um número de 0 a 1000.');
    const s = { numero: n, reps, carga, rpe: marcado ? +marcado.value : null };
    if (!corrigindo && reps > 0 && e.recorde > 0 && carga > Math.max(e.recorde, ...e.feitas.map((x) => x.carga))) avisar(`Recorde no ${e.nome}: ${kg(carga)}.`);
    e.feitas[n - 1] = s; fila.por({ treinoId: t.id, exercicio: i, ...s });
    foco = null; telaTreino(); scrollTo(0, 0);
  };
}
const resumoExercicios = (t) => html`<section><h2>${t.nome}</h2><ul class="lista">${t.exercicios.map((e, i) => html`<li class="linha entre">${comMiniatura(e.nome, html`${e.nome}<br><span class="suave">${e.feitas.length} de ${e.series} séries</span>`)}${e.feitas.length > 0 && html`<button class="leve" data-rever="${i}">Corrigir</button>`}</li>`)}</ul></section>`;
function ligarResumo() { $$('[data-rever]').forEach((b) => { b.onclick = () => { foco = { ex: +b.dataset.rever, n: 1 }; telaTreino(); scrollTo(0, 0); }; }); }

function telaCardio(t) {
  const guardar = () => guardado.gravar('cardio:' + t.id, cardios.length ? cardios : null);
  const faltam = t.exercicios.some((e) => e.feitas.length < e.series);
  pintar(html`<div><h1>Fez cardio hoje?</h1><p class="suave">Adicione cada atividade, ou conclua direto se não fez.</p></div>
    ${cardios.length > 0 && html`<ul class="lista">${cardios.map((c, i) => html`<li class="linha entre"><span><b>${c.tipo}</b><br><span class="suave">${c.minutos} min, ${INTENSIDADE[c.intensidade].toLowerCase()}</span></span><button class="leve perigo" data-tira="${i}">Remover</button></li>`)}</ul>`}
    <form class="cartao" id="cardio"><label>Atividade<select name="tipo">${['Bicicleta', 'Esteira', 'Elíptico', 'Escada', 'Remo', 'Corrida', 'Caminhada', 'Outra'].map((x) => html`<option>${x}</option>`)}</select></label><label id="outra" hidden>Qual atividade?<input name="qual" maxlength="40"></label>
      <label>Duração (minutos)<input name="minutos" inputmode="numeric" autocomplete="off"></label>
      <fieldset class="opcoes"><legend>Intensidade</legend>${Object.entries(INTENSIDADE).map(([k, n], i) => html`<label><input type="radio" name="intensidade" value="${k}" ${i ? '' : 'checked'}><span>${n}</span></label>`)}</fieldset><button type="submit">Adicionar cardio</button></form>
    <button class="forte grande" id="concluir">Concluir treino</button><p class="suave" id="fila" role="status"></p>
    ${faltam && html`<button class="leve" id="retomar">Voltar às séries que faltam</button>`}${resumoExercicios(t)}`);
  fila.mostrar(); ligarResumo();
  const f = $('#cardio');
  f.tipo.onchange = () => { $('#outra').hidden = f.tipo.value !== 'Outra'; };
  const adicionar = () => {
    const minutos = lerNumero(f.minutos.value), tipo = f.tipo.value === 'Outra' ? f.qual.value.trim() : f.tipo.value;
    if (!tipo) throw new Error('Escreva qual foi a atividade.');
    if (!Number.isInteger(minutos) || minutos < 1 || minutos > 600) throw new Error('Duração: informe os minutos, de 1 a 600.');
    if (cardios.length >= 10) throw new Error('São aceitas até 10 atividades por treino.');
    cardios.push({ tipo, minutos, intensidade: f.intensidade.value }); guardar();
  };
  f.onsubmit = (ev) => { ev.preventDefault(); try { adicionar(); telaCardio(t); } catch (e) { avisar(e.message); } };
  $$('[data-tira]').forEach((b) => { b.onclick = () => { cardios.splice(b.dataset.tira, 1); guardar(); telaCardio(t); }; });
  if (faltam) $('#retomar').onclick = () => { encerrou = false; telaTreino(); scrollTo(0, 0); };
  const c = $('#concluir');
  c.onclick = () => comBotao(c, 'Concluindo…', async () => {
    if (f.minutos.value.trim()) { adicionar(); f.reset(); } // preencheu e esqueceu de tocar em "Adicionar"
    await fila.enviar();
    if (fila.itens.length) throw new Error('Há séries ainda não enviadas. Verifique a internet e conclua de novo.');
    if (!dados) return;
    const r = await api('aluno.concluir', { treinoId: t.id, cardio: cardios });
    cardios = []; guardar(); await carregarTudo(); resumo = r.resumo; irPara('resumo');
  });
}

function telaResumo() {
  if (!resumo) return irPara('treinos');
  const avancos = resumo.filter((e) => e.recorde || SITUACAO[e.situacao][1] === 'sobe').length, sug = resumo.filter((e) => e.sugestao);
  pintar(html`<div><h1>Treino concluído</h1><p>${avancos ? `Você avançou em ${plural(avancos, 'exercício', 'exercícios')}.` : 'Treino registrado. A próxima comparação parte daqui.'}</p></div>
    <ul class="lista">${resumo.map((e) => html`<li><h3>${e.nome}</h3><p>${seloSituacao(e)}</p><p class="suave">Hoje: ${sessaoTexto(e.atual, e.nome)}<br>Antes: ${sessaoTexto(e.anterior, e.nome)}</p></li>`)}</ul>
    ${sug.length > 0 && html`<section class="cartao"><h2>Converse com seu personal</h2><p>Você cumpriu tudo nas duas últimas vezes. Se a execução estiver boa, ele pode subir a carga:</p>${sug.map((e) => html`<p>${e.nome}: de ${num(e.sugestao.de)} para <b>${num(e.sugestao.para)} kg</b></p>`)}</section>`}<a class="botao forte" href="#inicio">Voltar ao início</a>`);
}

// ---------- peso ----------
function telaPeso(corrige) {
  const l = dados.pesos, p = l.find((x) => x.id === corrige), dif = l.length > 1 ? l.at(-1).peso - l[0].peso : null;
  pintar(html`<h1>Meu peso</h1>${l.length > 0 && html`<div class="cartao"><div class="dois"><div class="num"><b>${num(l.at(-1).peso)} kg</b><span>Último registro, ${diaMes(l.at(-1).em)}</span></div>${dif !== null && html`<div class="num"><b>${sinal(dif)} kg</b><span>Desde ${diaMes(l[0].em)}</span></div>`}</div>${graficoLinha(l.slice(-12).map((x) => ({ rotulo: diaMes(x.em), valor: x.peso })), 'kg')}</div>`}
    <form class="cartao" id="peso"><h2>${p ? `Corrigir registro de ${diaMes(p.em)}` : 'Registrar peso'}</h2><label>Peso (kg)<input name="peso" inputmode="decimal" required autocomplete="off" value="${p ? num(p.peso) : ''}"></label><button type="submit" class="forte">${p ? 'Salvar correção' : 'Registrar peso'}</button>${p ? html`<a href="#peso">Voltar sem corrigir</a>` : html`<p class="suave">A data e a hora são gravadas sozinhas. Seu personal vê estes registros.</p>`}</form>
    ${l.length > 0 && html`<section><h2>Histórico</h2><ul class="lista">${[...l].reverse().map((x) => html`<li class="linha entre"><span><b>${num(x.peso)} kg</b><br><span class="suave">${new Date(x.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</span></span><a href="#peso-${x.id}">Corrigir</a></li>`)}</ul></section>`}`);
  const f = $('#peso');
  aoEnviar(f, 'Salvando…', async () => { dados.pesos = (await api('aluno.registrarPeso', { peso: lerNumero(f.peso.value), corrige: p?.id })).pesos; avisar('Peso salvo.'); irPara('peso'); });
}

// ---------- dieta ----------
const AVISO_DIETA = html`<p class="suave">São estimativas gerais, não uma dieta. Gorduras, fibras e o total de energia também contam. Para um plano seu, procure um nutricionista.</p>`;
function telaDieta(aba = 'metas') {
  const abas = [['metas', 'Metas'], ['alimentos', 'Alimentos'], ['criar', 'Receitas'], ['receitas', 'Salvas']];
  const [corpo, ligar] = ({ metas: abaMetas, alimentos: abaAlimentos, criar: abaCriar, receitas: abaReceitas }[aba] || abaMetas)();
  pintar(html`<h1>Dieta</h1><nav class="abas">${abas.map(([k, n]) => html`<a href="#dieta-${k}" ${k === aba ? html`aria-current="page"` : ''}>${n}</a>`)}</nav>${corpo}`); ligar?.();
}
const radios = (nome, opcoes, valor, legenda) => html`<fieldset class="opcoes"><legend>${legenda}</legend>${Object.entries(opcoes).map(([k, n]) => html`<label><input type="radio" name="${nome}" value="${k}" required ${k === valor ? 'checked' : ''}><span>${n}</span></label>`)}</fieldset>`;
function abaMetas() {
  const p = dados.perfil || {}, m = metasAtuais();
  return [html`${m.proteina ? html`<div class="cartao"><h2>${OBJETIVO[p.objetivo]}</h2><div class="dois"><div class="num"><b>${m.proteina} g</b><span>Proteína por dia (${num(m.gp)} g por kg)</span></div><div class="num"><b>${m.carbo} g</b><span>Carboidrato por dia (${num(m.gc)} g por kg)</span></div></div><p class="suave">Gasto diário estimado: ${num(m.gasto)} kcal. ${m.ajustada ? 'Metas ajustadas pelo seu personal.' : 'Metas automáticas. Seu personal pode ajustar.'}</p></div>`
    : html`<div class="cartao"><p>${m.bloqueio || (m.falta === 'peso' ? html`Falta seu peso. <a href="#peso">Registrar peso</a>` : 'Preencha os dados abaixo para ver suas metas.')}</p></div>`}${AVISO_DIETA}
    <form class="cartao" id="perfil"><h2>Meus dados</h2>${radios('objetivo', OBJETIVO, p.objetivo, 'Objetivo')}${radios('atividade', ATIVIDADE, p.atividade, 'Atividade por semana')}${radios('sexo', { f: 'Feminino', m: 'Masculino' }, p.sexo, 'Sexo biológico (entra na conta do gasto)')}<div class="dois"><label>Altura (cm)<input name="altura" inputmode="numeric" required value="${p.altura}"></label><label>Nascimento<input type="date" name="nascimento" required max="${dados.hoje}" value="${p.nascimento}"></label></div><button type="submit" class="forte">Salvar dados</button></form>`,
  () => { const f = $('#perfil'); aoEnviar(f, 'Salvando…', async () => { dados.perfil = (await api('aluno.salvarPerfil', { objetivo: f.objetivo.value, atividade: f.atividade.value, sexo: f.sexo.value, altura: lerNumero(f.altura.value), nascimento: f.nascimento.value })).perfil; avisar('Dados salvos.'); telaDieta('metas'); scrollTo(0, 0); }); }];
}
function abaAlimentos() {
  const escolha = (a) => html`<li class="linha entre"><label for="a-${a.id}" style="font-size:16px">${a.nome}</label><select id="a-${a.id}" data-alimento="${a.id}" style="width:176px">${[['', 'Sem marcar'], ['gosto', 'Gosto'], ['casa', 'Tenho em casa'], ['nao', 'Não como']].map(([v, n]) => html`<option value="${v}" ${(dados.alimentos[a.id] || '') === v ? 'selected' : ''}>${n}</option>`)}</select></li>`;
  return [html`<p>Marque o que você gosta ou tem em casa. As receitas partem dessa lista, que só você vê.</p>
    <form id="alimentos"><fieldset class="opcoes cartao"><legend hidden></legend><h2 style="width:100%">Alergias e restrições</h2>${Object.entries(RESTRICOES).map(([k, n]) => html`<label><input type="checkbox" name="restricao" value="${k}" ${dados.restricoes.includes(k) ? 'checked' : ''}><span>${n}</span></label>`)}<p class="suave" style="width:100%">As receitas não usam esses itens, mas o app não controla traços nem contaminação. Com alergia, confira sempre o rótulo.</p></fieldset>
      ${Object.entries(GRUPOS).map(([g, n]) => html`<details><summary><h2>${n}</h2></summary><ul class="lista">${ALIMENTOS.filter((a) => a.grupo === g).map(escolha)}</ul></details>`)}
      <details><summary><h2>De vez em quando</h2></summary><ul class="lista">${OCASIONAIS.map((a) => html`<li><label class="linha" style="font-size:16px;display:flex"><input type="checkbox" data-ocasional="${a.id}" style="width:24px;min-height:24px;accent-color:#b8f34a" ${dados.alimentos[a.id] ? 'checked' : ''}>${a.nome}</label><div data-dica="${a.id}" ${dados.alimentos[a.id] ? '' : 'hidden'}><p><span class="selo olho">Atenção</span></p><p class="suave">${a.motivo} Consumir com frequência pode dificultar ${dados.perfil?.objetivo === 'hipertrofia' ? 'o ganho de massa com qualidade' : 'o seu objetivo'}. Nada é proibido. Uma troca possível: ${a.troca[0].toLowerCase() + a.troca.slice(1)}</p><button type="button" class="leve" data-tirar="${a.id}">Tirar da minha lista</button></div></li>`)}</ul></details>
      <button type="submit" class="forte grande">Salvar alimentos</button></form>`,
  () => {
    const marcar = (id, v) => { $(`[data-ocasional=${id}]`).checked = v; $(`[data-dica=${id}]`).hidden = !v; };
    $$('[data-ocasional]').forEach((c) => { c.onchange = () => marcar(c.dataset.ocasional, c.checked); }); $$('[data-tirar]').forEach((b) => { b.onclick = () => marcar(b.dataset.tirar, false); });
    aoEnviar($('#alimentos'), 'Salvando…', async () => {
      const alimentos = {}; $$('[data-alimento]').forEach((s) => { if (s.value) alimentos[s.dataset.alimento] = s.value; }); $$('[data-ocasional]:checked').forEach((c) => { alimentos[c.dataset.ocasional] = 'gosto'; });
      const restricoes = $$('[name=restricao]:checked').map((c) => c.value);
      await api('aluno.salvarDieta', { alimentos, restricoes }); Object.assign(dados, { alimentos, restricoes }); receitaAtual = null; avisar('Alimentos salvos.'); irPara('dieta-criar');
    });
  }];
}
const cartaoReceita = (r, acao) => html`<section class="cartao"><div><span class="suave">${REFEICOES[r.refeicao][0]}</span><h2>${r.nome}</h2></div><p><span class="selo ${r.nivel === 'boa' ? 'sobe' : 'olho'}">${r.nivel === 'boa' ? 'Boa combinação' : 'Ajuste recomendado'}</span></p><p class="suave">${r.motivo}</p>
  <table><tbody>${r.itens.map((i) => html`<tr><td>${i.nome}${i.sugestao && html` <span class="suave">(sugestão)</span>`}</td><td class="n">${i.qtd}</td></tr>`)}</tbody></table><details><summary><b>Como preparar</b></summary>${r.preparo.map((p) => html`<p class="suave">${p}</p>`)}</details>
  <div class="tres"><div class="num"><b>${r.p} g</b><span>Proteína</span></div><div class="num"><b>${r.c} g</b><span>Carboidrato</span></div><div class="num"><b>${r.g} g</b><span>Gordura</span></div></div><p class="suave">Valores aproximados, para o alimento pronto.</p>${acao}</section>`;
function abaCriar() {
  const r = receitaAtual, marcados = ALIMENTOS.some((a) => ['gosto', 'casa'].includes(dados.alimentos[a.id])), m = metasAtuais();
  return [html`${!marcados && html`<p>Sua lista está vazia, então tudo virá como sugestão. <a href="#dieta-alimentos">Marcar meus alimentos</a></p>`}<div class="dois">${Object.entries(REFEICOES).map(([k, [n]]) => html`<button data-ref="${k}" class="${r?.refeicao === k ? 'forte' : ''}">${n}</button>`)}</div>
    ${r && cartaoReceita(r, html`<div class="linha"><button class="forte" id="guardar">Salvar receita</button><button id="outra-receita">Outra combinação</button></div>`)}${AVISO_DIETA}`,
  () => {
    const gerar = (k) => { receitaAtual = criarReceita(k, dados.alimentos, dados.restricoes, m.proteina ? m : null); if (!receitaAtual) avisar('Nenhum alimento cabe nas suas restrições para esta refeição.'); telaDieta('criar'); };
    $$('[data-ref]').forEach((b) => { b.onclick = () => gerar(b.dataset.ref); });
    if (r) { $('#outra-receita').onclick = () => gerar(r.refeicao); $('#guardar').onclick = () => comBotao($('#guardar'), 'Salvando…', async () => { const x = await api('aluno.salvarReceita', { receita: r }); dados.receitas.unshift({ ...r, id: x.id }); receitaAtual = null; avisar('Receita salva.'); irPara('dieta-receitas'); }); }
  }];
}
function abaReceitas() {
  return [dados.receitas.length ? dados.receitas.map((r) => cartaoReceita(r, html`<div><button class="leve perigo" data-apagar="${r.id}">Excluir receita</button></div>`)) : html`<p>As receitas que você salvar ficam aqui. <a href="#dieta-criar">Criar a primeira</a></p>`,
    () => $$('[data-apagar]').forEach((b) => confirmar(b, 'Confirmar exclusão', 'Excluindo…', async () => { await api('aluno.apagarReceita', { id: b.dataset.apagar }); dados.receitas = dados.receitas.filter((r) => r.id !== b.dataset.apagar); telaDieta('receitas'); }))];
}

// ---------- perfil e evolução ----------
function telaPerfil() {
  pintar(html`<h1>${estado.usuario.nome}</h1><ul class="lista">${[['evolucao', 'Minha evolução', 'Relatórios semanais do personal'], ['progressao', 'Progressão de cargas', 'Histórico e recordes por exercício'], ['avaliacoes', 'Avaliações físicas', 'Bioimpedância e fotos'], ['dieta', 'Objetivo e meus dados', 'Altura, atividade e metas'], ['conta', 'Conta', 'Trocar senha e sair']].map(([k, n, t]) => html`<li><a class="item" href="#${k}"><span><b>${n}</b><br><span class="suave">${t}</span></span></a></li>`)}</ul>
    ${dados.comentarios.length > 0 && html`<section><h2>Comentários do personal</h2><ul class="lista">${dados.comentarios.map((c) => html`<li><p class="texto">${c.texto}</p><span class="suave">${data(c.em)}</span></li>`)}</ul></section>`}`);
}
function telaEvolucao() {
  pintar(html`<h1>Minha evolução</h1>${dados.semanais.length ? html`<ul class="lista">${dados.semanais.map((r) => html`<li><a class="item" href="#relatorio-${r.id}"><span><b>${semanaTexto(r.segunda)}</b><br><span class="suave">${r.retrato.concluidos} de ${r.retrato.previstos} treinos, ${plural(r.retrato.recordes, 'recorde', 'recordes')}</span></span>${r.status === 'publicado' ? html`<span class="selo sobe">Novo</span>` : r.retrato.variacaoVolume !== null && html`<span class="n">${sinal(r.retrato.variacaoVolume)}%</span>`}</a></li>`)}</ul>` : html`<p>Quando seu personal publicar o relatório da semana, ele aparece aqui.</p>`}`);
}
function telaRelatorio(id) {
  const r = dados.semanais.find((x) => x.id === id);
  if (!r) return irPara('evolucao');
  pintar(html`<div><a href="#evolucao" class="suave">Minha evolução</a><h1>Semana de ${semanaTexto(r.segunda)}</h1></div><section class="cartao"><h2>Mensagem do seu personal</h2><p class="texto">${r.mensagem}</p>${r.proxima && html`<h3>Próxima semana</h3><p class="texto">${r.proxima}</p>`}</section>${corpoSemanal(r.retrato, r.notas)}<button id="imagem">Criar imagem para compartilhar</button><div id="arte"></div>`);
  $('#imagem').onclick = () => comBotao($('#imagem'), 'Criando…', async () => mostrarArte($('#arte'), await arteSemana(r.retrato, r.mensagem), 'rox-minha-semana.png'));
  if (r.status === 'publicado') api('aluno.verSemanal', { id }).then(() => { r.status = 'visualizado'; }, () => {});
}
function telaAvaliacoes() {
  pintar(html`<h1>Avaliações físicas</h1>${dados.avaliacoes.length ? listaAvaliacoes(dados.avaliacoes) : html`<p>As avaliações lançadas pelo seu personal aparecem aqui.</p>`}`); ligarFotos(dados.avaliacoes, 'aluno.foto', {});
}
