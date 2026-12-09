// Peças usadas pelas duas áreas.
// Logomarca principal do manual ROX (lobo no O), em negativo. Mesmo desenho de logo-rox.svg.
const LOGO = 'M54 97H345C455 97 526 167 526 270C526 343 489 402 432 427L546 620H364L271 452H211V620H54ZM211 227V328H325C355 328 370 308 370 277C370 246 355 227 325 227ZM552 359A319 319 0 1 0 1190 359A319 319 0 1 0 552 359ZM651 359A220 220 0 1 0 1091 359A220 220 0 1 0 651 359ZM758 195L834 279L908 279L984 195L987 323L1030 395L938 437L899 523L844 523L804 437L712 395L755 323ZM782 346L847 377L838 399L794 383ZM960 346L895 377L905 399L948 383ZM843 467L898 467L871 496ZM1143 97L1311 97L1405 236L1498 97L1666 97L1488 359L1666 620L1498 620L1405 482L1311 620L1143 620L1321 359Z';
const logoRox = html`<svg class="rox" viewBox="54 40 1612 638" role="img" aria-label="ROX"><path fill-rule="evenodd" d="${LOGO}"/></svg>`;
const MEDIDAS = [['peso_kg', 'Peso', 'kg'], ['gordura_pct', 'Gordura corporal', '%'], ['musculo_kg', 'Massa muscular', 'kg'],
  ['agua_pct', 'Água corporal', '%'], ['gordura_visceral', 'Gordura visceral', 'nível'], ['metabolismo_kcal', 'Metabolismo basal', 'kcal']];
// situação -> [texto, cor]
const SITUACAO = { mais_carga: ['Mais carga', 'sobe'], mais_reps: ['Mais repetições', 'sobe'], mais_carga_menos_reps: ['Mais carga, menos repetições', ''], estavel: ['Estável', ''], primeiro: ['Primeiro registro', ''],
  sem_comparacao: ['Sem registro para comparar', ''], menos_reps: ['Menos repetições', 'olho'], menos_carga: ['Menos carga', 'olho'], nao_realizado: ['Não realizado', 'olho'] };
const seloSituacao = (e) => html`<span class="selo ${SITUACAO[e.situacao][1]}">${tempoDe(e.nome) ? SITUACAO[e.situacao][0].replace('repetições', 'tempo') : SITUACAO[e.situacao][0]}</span>${e.recorde && html` <span class="selo sobe">Recorde</span>`}`;
const sessaoTexto = (s, nome) => { const t = tempoDe(nome); return !s ? 'sem registro' : t ? `${s.reps.join(' / ')} ${t.u}${s.carga > 0 ? ', ' + kg(s.carga) : ''}` : `${kg(s.carga)}, ${s.reps.join(' / ')}`; };

const urlImagem = (nome) => ILUSTRACOES[nome] ? `${window.PASTA_IMG || 'img/'}${ILUSTRACOES[nome]}.webp` : '';
/** Miniatura com o fim do movimento; sem ilustração, não ocupa espaço. */
const miniatura = (nome) => urlImagem(nome) && html`<img class="mini" loading="lazy" alt="" src="${urlImagem(nome)}" width="48" height="48">`;
const comMiniatura = (nome, corpo) => html`<span class="com-mini">${miniatura(nome)}<span>${corpo}</span></span>`;
const ICONES = { inicio: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', treinos: 'M6 6v12M3 9v6M18 6v12M21 9v6M6 12h12', peso: 'M4 5h16v15H4zM8 9a5 5 0 018 0l-3 3h-2z', dieta: 'M7 3v18M4 3v5a3 3 0 006 0V3M17 21v-8M17 13c-4-1-3-10 0-10z', perfil: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0' };
const MENU_ALUNO = [['inicio', 'Início'], ['treinos', 'Treinos'], ['peso', 'Peso'], ['dieta', 'Dieta'], ['perfil', 'Perfil']];
const MENU_PERSONAL = [['painel', 'Visão geral'], ['alunos', 'Meus alunos'], ['programacao', 'Programação'], ['relatorios', 'Relatório semanal'], ['progressao', 'Progressão de cargas'], ['avaliacoes', 'Avaliações físicas'], ['metas', 'Peso e metas'], ['frases', 'Frases do dia'], ['conta', 'Configurações']];
function moldura(conteudo) {
  const tela = location.hash.slice(1).split('-')[0];
  if (estado.usuario.papel === 'personal') {
    const aqui = { aluno: 'alunos', treino: 'alunos' }[tela] || tela || 'painel';
    return html`<div class="painel"><details class="lateral" ${matchMedia('(min-width:900px)').matches ? 'open' : ''}><summary><span class="marca">${logoRox}<span>TRAINING<br>PERSONAL</span></span></summary><nav>${MENU_PERSONAL.map(([k, n]) => html`<a href="#${k}" ${k === aqui ? html`aria-current="page"` : ''}>${n}</a>`)}<button data-sair>Sair</button></nav></details><main>${conteudo}</main></div>`;
  }
  const aqui = { treino: 'treinos', resumo: 'treinos', evolucao: 'perfil', relatorio: 'perfil', progressao: 'perfil', avaliacoes: 'perfil', conta: 'perfil' }[tela] || tela || 'inicio';
  return html`<div class="topo"><a class="marca" href="#inicio">${logoRox}<span>TRAINING</span></a></div><main>${conteudo}</main>
    ${tela !== 'treino' && html`<nav class="rodape">${MENU_ALUNO.map(([k, n]) => html`<a href="#${k}" ${k === aqui ? html`aria-current="page"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONES[k]}"/></svg>${n}</a>`)}</nav>`}`;
}

/** Linha de uma série só. Toque ou passe o mouse em um ponto para ler o valor; a lista abaixo do gráfico traz todos. */
function graficoLinha(pontos, unidade) {
  if (pontos.length < 2) return '';
  const L = 360, A = 170, vs = pontos.map((p) => p.valor), min = Math.min(...vs), max = Math.max(...vs), folga = (max - min) * 0.15 || 1;
  const x = (i) => 26 + i * (L - 52) / (pontos.length - 1), y = (v) => 128 - (v - min + folga) / (max - min + 2 * folga) * 96, u = pontos.length - 1;
  const passo = Math.max(22, (L - 52) / u);
  return html`<div class="grafico"><svg viewBox="0 0 ${L} ${A}" role="img" aria-label="De ${num(vs[0])} a ${num(vs[u])} ${unidade}"><line x1="16" x2="${L - 16}" y1="136" y2="136" stroke="#303832"/>
    <polyline fill="none" stroke="#b8f34a" stroke-width="2" stroke-linejoin="round" points="${pontos.map((p, i) => x(i) + ',' + y(p.valor)).join(' ')}"/>
    ${pontos.map((p, i) => html`<g tabindex="0" data-ler="${p.rotulo}: ${num(p.valor)} ${unidade}"><rect x="${x(i) - passo / 2}" y="0" width="${passo}" height="150" fill="transparent"/><circle class="p" cx="${x(i)}" cy="${y(p.valor)}" r="4.5" fill="#b8f34a" stroke="#202820" stroke-width="2"/></g>`)}
    <text class="v" x="${x(0)}" y="${y(vs[0]) - 12}" text-anchor="${u > 2 ? 'start' : 'middle'}" dx="${u > 2 ? -8 : 0}">${num(vs[0])}</text><text class="v" x="${L - 12}" y="${y(vs[u]) - 12}" text-anchor="end">${num(vs[u])} ${unidade}</text>
    <text x="16" y="156">${pontos[0].rotulo}</text><text x="${L - 16}" y="156" text-anchor="end">${pontos[u].rotulo}</text></svg><p class="suave leitura" aria-live="polite"></p></div>`;
}
['pointerover', 'focusin', 'click'].forEach((ev) => document.addEventListener(ev, (e) => { const g = e.target.closest?.('[data-ler]'); if (g) $('.leitura', g.closest('.grafico')).textContent = g.dataset.ler; }));

/** Em que medir a evolução: kg; ou, sem carga, o tempo ou as repetições da melhor série. */
function medidaDe(e) {
  const t = tempoDe(e.nome), porKg = e.recorde > 0, u = porKg ? 'kg' : t ? t.u : 'rep', valor = (x) => porKg ? x.carga : Math.max(...x.series.map((k) => k.reps));
  return { u, porKg, valor, recorde: porKg ? e.recorde : Math.max(...e.sessoes.map(valor)), repeticoes: t ? t.rotulo : 'Repetições' };
}
function telaProgressao(lista, cabeca, i, base) {
  const e = lista[i];
  if (!lista.length) return html`${cabeca}<p>As cargas aparecem aqui depois do primeiro treino registrado.</p>`;
  if (!e) return html`${cabeca}<ul class="lista">${lista.map((x, k) => { const s = x.sessoes, m = medidaDe(x); return html`<li><a class="item" href="#${base}-${k}"><span><b>${x.nome}</b><br><span class="suave">Recorde: ${num(m.recorde)} ${m.u}${x.sugestao && '. Há sugestão de subir'}</span></span><span class="n"><b>${num(m.valor(s.at(-1)))} ${m.u}</b><br><span class="suave">${s.length > 1 ? `${sinal(m.valor(s.at(-1)) - m.valor(s[0]))} ${m.u}` : '1 treino'}</span></span></a></li>`; })}</ul>`;
  const s = e.sessoes, m = medidaDe(e), ult = m.valor(s.at(-1));
  return html`<div><a href="#${base}" class="suave">Todos os exercícios</a><h1>${e.nome}</h1></div>
    <div class="cartao"><div class="tres"><div class="num"><b>${num(ult)} ${m.u}</b><span>${m.porKg ? 'Última carga' : 'Último treino'}</span></div><div class="num"><b>${sinal(ult - m.valor(s[0]))} ${m.u}</b><span>Desde ${diaMes(s[0].data)}</span></div><div class="num"><b>${num(m.recorde)} ${m.u}</b><span>Recorde</span></div></div>${graficoLinha(s.map((x) => ({ rotulo: diaMes(x.data), valor: m.valor(x) })), m.u)}</div>
    ${e.sugestao && html`<div class="cartao"><h2>Sugestão: de ${num(e.sugestao.de)} para ${num(e.sugestao.para)} kg</h2><p class="suave">As duas últimas vezes cumpriram todas as séries e repetições. O personal confirma a execução e decide.</p></div>`}
    <section><h2>Últimos treinos</h2><table><thead><tr><th>Data</th>${m.porKg && html`<th class="n">Maior carga</th>`}<th class="n">${m.repeticoes}</th></tr></thead><tbody>${[...s].reverse().map((x) => html`<tr><td>${data(x.data)}</td>${m.porKg && html`<td class="n">${kg(x.carga)}</td>`}<td class="n">${x.series.map((k) => k.reps).join(' / ')}</td></tr>`)}</tbody></table></section>`;
}

function corpoSemanal(r, notas, campo) { // campo: função que desenha a caixa de comentário (só no painel do personal)
  return html`<div class="cartao"><div class="quatro"><div class="num"><b>${r.concluidos} de ${r.previstos}</b><span>Treinos concluídos</span></div><div class="num"><b>${r.variacaoVolume === null ? num(r.volume) + ' kg' : sinal(r.variacaoVolume) + '%'}</b><span>${r.variacaoVolume === null ? 'Volume total' : 'Volume de treino'}</span></div><div class="num"><b>${r.recordes}</b><span>${r.recordes === 1 ? 'Recorde pessoal' : 'Recordes pessoais'}</span></div><div class="num"><b>${r.minutos} min</b><span>De treino${r.minutosCardio > 0 && `, e ${r.minutosCardio} min de cardio`}</span></div></div>
      <p class="suave">Volume: ${num(r.volume)} kg nesta semana e ${num(r.volumeAnterior)} kg de ${semanaTexto(r.comparar)}.</p></div>
    <section><h2>Exercício por exercício</h2><ul class="lista">${r.exercicios.map((e) => html`<li><div class="linha entre"><h3>${e.nome}</h3>${e.variacao ? html`<b>${sinal(e.variacao)}%</b>` : ''}</div><p>${seloSituacao(e)}</p><p class="suave">Esta semana: ${sessaoTexto(e.atual, e.nome)}<br>Antes: ${sessaoTexto(e.anterior, e.nome)}</p>${campo ? campo(e) : notas[e.chave] && html`<p class="texto">${notas[e.chave]}</p>`}</li>`)}</ul></section>`;
}

function listaAvaliacoes(l, acoes) {
  return l.map((r) => html`<section class="cartao"><h2>${new Date(r.data + 'T12:00:00').toLocaleDateString('pt-BR')}</h2>${Object.keys(r.bio).length > 0 && html`<table><tbody>${MEDIDAS.filter(([k]) => k in r.bio).map(([k, n, u]) => html`<tr><td>${n}</td><td class="n">${u === 'nível' ? 'nível ' + num(r.bio[k]) : num(r.bio[k]) + ' ' + u}</td></tr>`)}</tbody></table>`}${r.texto && html`<p class="texto">${r.texto}</p>`}<div class="fotos" id="f-${r.id}"></div><div class="linha">${r.fotos.length > 0 && html`<button data-fotos="${r.id}">Ver ${plural(r.fotos.length, 'foto', 'fotos')}</button>`}${acoes && html`<button class="leve perigo" data-apagar="${r.id}">Excluir avaliação</button>`}</div></section>`);
}
function ligarFotos(l, rota, extra) {
  $$('[data-fotos]').forEach((b) => { b.onclick = () => comBotao(b, 'Abrindo fotos…', async () => {
    const r = l.find((x) => x.id === b.dataset.fotos), fotos = await Promise.all(r.fotos.map((fotoId) => api(rota, { ...extra, fotoId }))), alvo = $('#f-' + r.id);
    if (!alvo) return;
    alvo.innerHTML = fotos.map((x, i) => html`<img alt="Foto ${i + 1} da avaliação" src="data:image/jpeg;base64,${x.jpeg}">`.s).join(''); b.hidden = true;
  }); });
}

// ---------- imagens para compartilhar ----------
async function desenharArte(altura, pintura, topo) { // topo: altura em que entra a logomarca
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = altura;
  x.fillStyle = '#101211'; x.fillRect(0, 0, 1080, altura); x.fillStyle = '#b8f34a'; x.fillRect(0, 0, 1080, 24);
  const escrever = (t, y, tam, cor, peso = 700, max = 8) => { // devolve a posição após o texto
    x.font = `${peso} ${tam}px -apple-system, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`; x.fillStyle = cor;
    const linhas = []; let l = '';
    for (const p of String(t).split(/\s+/)) { if (l && x.measureText(l + ' ' + p).width > 900) { linhas.push(l); l = p; } else l = l ? l + ' ' + p : p; }
    linhas.push(l); if (linhas.length > max) { linhas.length = max; linhas[max - 1] += '…'; }
    linhas.forEach((s, i) => x.fillText(s, 90, y + i * tam * 1.28)); return y + linhas.length * tam * 1.28;
  };
  pintura(escrever, x);
  x.translate(90, topo); x.scale(0.14, 0.14); x.translate(-54, -40); x.fillStyle = '#ffffff'; x.fill(new Path2D(LOGO), 'evenodd');
  return c;
}
// Nos Stories a logo fica abaixo da faixa que o Instagram cobre com o nome do perfil.
const arteFrase = (f, altura) => desenharArte(altura, (e) => { const y = e(f.frase, altura > 1500 ? 880 : 420, f.frase.length > 110 ? 60 : 84, '#ffffff'); e(f.autor, y + 10, 42, '#aab5ac', 500); }, altura > 1500 ? 280 : 100);
/** Relatório da semana em gráficos. O conteúdo fica entre as faixas que o Instagram cobre no alto e embaixo. */
const arteSemana = (r, mensagem) => desenharArte(1920, (e, x) => {
  const VERDE = '#b8f34a', CINZA = '#59655b', SUAVE = '#aab5ac', BRANCO = '#ffffff', AMBAR = '#d8a657';
  const t = (s, px, y, tam, cor = BRANCO, peso = 500, lado = 'left', max) => {
    x.font = `${peso} ${tam}px -apple-system, system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`; x.fillStyle = cor; x.textAlign = lado;
    s = String(s); if (max && x.measureText(s).width > max) { while (s && x.measureText(s + '…').width > max) s = s.slice(0, -1); s = s.trim() + '…'; }
    x.fillText(s, px, y); x.textAlign = 'left';
  };
  const caixa = (px, y, w, h, cor, raio) => { x.fillStyle = cor; x.beginPath(); x.roundRect(px, y, w, h, raio); x.fill(); };
  t(semanaTexto(r.segunda), 990, 288, 38, SUAVE, 500, 'right');

  // 1. frequência em anel, com os números da semana ao lado
  const parte = Math.min(1, r.previstos ? r.concluidos / r.previstos : r.concluidos ? 1 : 0);
  x.lineWidth = 26; x.strokeStyle = '#303832'; x.beginPath(); x.arc(200, 492, 97, 0, 7); x.stroke();
  if (parte) { x.strokeStyle = VERDE; x.lineCap = parte < 1 ? 'round' : 'butt'; x.beginPath(); x.arc(200, 492, 97, -Math.PI / 2, -Math.PI / 2 + parte * 2 * Math.PI); x.stroke(); }
  t(`${r.concluidos}/${r.previstos}`, 200, 504, 56, BRANCO, 700, 'center'); t('treinos', 200, 540, 28, SUAVE, 500, 'center');
  [[r.variacaoVolume === null ? '–' : sinal(Math.round(r.variacaoVolume)) + '%', 'de volume', 370], [r.recordes, r.recordes === 1 ? 'recorde' : 'recordes', 640], [r.minutos + r.minutosCardio, 'minutos', 820]].forEach(([n, rot, px]) => { t(n, px, 500, 62, VERDE, 700, 'left', 250); t(rot, px, 542, 32, BRANCO); });
  let y = 690;

  // 2. volume das últimas semanas
  const h = (r.historico || [{ segunda: r.comparar, volume: r.volumeAnterior }, { segunda: r.segunda, volume: r.volume }]).filter((s, i, l) => l.slice(0, i + 1).some((k) => k.volume)), maior = Math.max(0, ...h.map((s) => s.volume));
  if (maior > 0) {
    t('Volume por semana', 90, y, 38, BRANCO, 700); t('carga x repetições, em kg', 990, y, 28, SUAVE, 500, 'right');
    const passo = 900 / h.length, base = y + 240;
    h.forEach((s, i) => {
      const meio = 90 + passo * (i + 0.5), alt = s.volume / maior * 160, atual = i === h.length - 1;
      if (s.volume) caixa(meio - 38, base - Math.max(alt, 4), 76, Math.max(alt, 4), atual ? VERDE : CINZA, [8, 8, 0, 0]);
      t(s.volume ? s.volume >= 1000 ? (s.volume / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : num(s.volume) : '–', meio, base - alt - 14, 28, atual ? BRANCO : SUAVE, 600, 'center'); t(diaMes(s.segunda), meio, base + 38, 26, SUAVE, 500, 'center');
    });
    y = base + 120;
  }

  // 3. maiores avanços de carga
  const av = r.exercicios.filter((k) => k.variacao > 0).sort((a, b) => b.variacao - a.variacao).slice(0, 5);
  if (av.length) {
    t('Maiores avanços de carga', 90, y, 38, BRANCO, 700); t(`contra ${semanaTexto(r.comparar)}`, 990, y, 28, SUAVE, 500, 'right'); y += 66;
    av.forEach((k) => { t(k.nome, 90, y, 32, BRANCO, 500, 'left', 350); const w = Math.max(8, k.variacao / av[0].variacao * 140); caixa(460, y - 24, w, 26, VERDE, [0, 6, 6, 0]); t(`+${Math.max(1, Math.round(k.variacao))}%`, 472 + w, y, 28, SUAVE, 600); t(`${num(k.anterior.carga)} para ${kg(k.atual.carga)}`, 990, y, 30, BRANCO, 600, 'right', 280); y += 58; });
    y += 44;
  }

  // 4. como ficaram os exercícios
  const grupos = [['Avançaram', VERDE, (k) => k.recorde || SITUACAO[k.situacao][1] === 'sobe'], ['Atenção', AMBAR, (k) => SITUACAO[k.situacao][1] === 'olho'], ['Estáveis ou novos', CINZA, () => true]], conta = [0, 0, 0];
  r.exercicios.forEach((k) => { conta[grupos.findIndex((g) => g[2](k))]++; });
  if (r.exercicios.length) {
    t('Exercícios da semana', 90, y, 38, BRANCO, 700); y += 28;
    let px = 90, lx = 90; const visiveis = [0, 2, 1].filter((i) => conta[i]), util = 900 - 6 * (visiveis.length - 1);
    visiveis.forEach((i) => { const w = conta[i] / r.exercicios.length * util; caixa(px, y, w, 34, grupos[i][1], 6); px += w + 6; });
    visiveis.forEach((i) => { const s = `${grupos[i][0]}: ${conta[i]}`; caixa(lx, y + 59, 22, 22, grupos[i][1], 5); t(s, lx + 34, y + 81, 30); lx += x.measureText(s).width + 84; });
    y += 160;
  }
  if (mensagem) e(mensagem, y, 34, SUAVE, 500, 2);
}, 240);
/** Mostra a imagem e tenta o compartilhamento do celular; sem ele, baixa o arquivo. */
async function mostrarArte(alvo, canvas, nome) {
  const url = canvas.toDataURL('image/png'), blob = await new Promise((r) => canvas.toBlob(r, 'image/png')), arquivo = new File([blob], nome, { type: 'image/png' });
  alvo.innerHTML = html`<img class="arte" src="${url}" alt="Imagem pronta para compartilhar"><div class="linha" style="justify-content:center"><button class="forte">Compartilhar imagem</button></div><p class="suave" style="text-align:center">Ou segure o dedo na imagem para salvar.</p>`.s;
  $('button', alvo).onclick = async () => {
    try { if (navigator.canShare?.({ files: [arquivo] })) return await navigator.share({ files: [arquivo] }); } catch (e) { if (e.name === 'AbortError') return; }
    if (window.SERVIDOR_LOCAL) return avisar('Nesta demonstração, segure o dedo na imagem para salvar.');
    const a = document.createElement('a'); a.href = url; a.download = nome; a.click();
  };
  alvo.scrollIntoView({ block: 'nearest' });
}

function telaConta(cabeca) {
  pintar(html`${cabeca}<p>Seu login: <b>${estado.usuario.login}</b></p><form class="cartao" id="senha"><h2>Trocar senha</h2><label>Senha atual<input type="password" name="atual" required autocomplete="current-password"></label><label>Nova senha (8 caracteres ou mais)<input type="password" name="nova" required minlength="8" autocomplete="new-password"></label><button type="submit" class="forte">Trocar senha</button></form><button data-sair>Sair</button><p class="suave">Ilustrações dos exercícios: <a href="https://repdb.co" rel="nofollow">Exercise data by RepDB (repdb.co)</a></p>`);
  const f = $('#senha');
  aoEnviar(f, 'Trocando…', async () => { const r = await api('conta.trocarSenha', { atual: f.atual.value, nova: f.nova.value }); estado.token = estado.usuario.token = r.token; guardado.gravar('sessao', estado.usuario); f.reset(); avisar('Senha trocada. Outros aparelhos foram desconectados.'); });
}
