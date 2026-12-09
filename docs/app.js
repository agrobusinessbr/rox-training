let visita = 0; // muda a cada navegação: resposta atrasada de outra tela é ignorada
function limparTelas() { ficha = painel = acesso = dados = foco = resumo = null; alunoAtual = null; encerrou = false; cardios = []; receitaAtual = null; }
function sair() {
  if (estado.usuario.papel === 'aluno' && fila.itens.length) return avisar('Espere salvar as séries antes de sair.');
  encerrarSessao();
}
function telaEntrar() {
  pintar(html`<div><p class="marca gigante">${logoRox}<svg class="sub" viewBox="0 0 1612 170" aria-label="TRAINING"><text x="0" y="158" font-size="205" font-weight="700" textLength="1612">TRAINING</text></svg></p></div><p class="suave">Treinar. Registrar. Evoluir.</p><form id="entrar"><label>Login<input name="login" required autocomplete="username" autocapitalize="none" spellcheck="false"></label><label>Senha<input name="senha" type="password" required autocomplete="current-password"></label><button type="submit" class="forte grande">Entrar</button></form><p class="suave">Aluno: use o login e a senha que seu personal enviou.</p>`);
  const f = $('#entrar');
  aoEnviar(f, 'Entrando…', async () => { const u = await api('entrar', { login: f.login.value, senha: f.senha.value }); guardado.gravar('sessao', u); iniciarSessao(u); irPara(u.papel === 'personal' ? 'painel' : 'inicio'); });
}
function iniciarSessao(u) { estado.usuario = u; estado.token = u.token; if (u.papel === 'aluno') fila.carregar(); }
/** As rotas daqui só escolhem a tela. Quem protege os dados é o servidor. */
async function navegar() {
  const v = ++visita;
  scrollTo(0, 0);
  if (!estado.usuario) return telaEntrar();
  const partes = location.hash.slice(1).split('-');
  try { await (estado.usuario.papel === 'aluno' ? rotaAluno(...partes) : rotaPersonal(...partes)); } catch (e) { if (!(e instanceof ErroApi)) console.error(e); if (v === visita) falhou(e); }
}
addEventListener('hashchange', navegar);
if (!API_URL && !window.SERVIDOR_LOCAL) {
  pintar(html`<h1>Falta ligar o servidor</h1><p>Cole o endereço do Apps Script no arquivo config.js. O passo a passo está no README.md.</p>`);
} else {
  const salva = guardado.ler('sessao');
  if (salva?.token) iniciarSessao(salva);
  navegar();
}
