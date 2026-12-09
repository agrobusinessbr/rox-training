// ---------- HTML seguro: todo valor interpolado é escapado ----------
class Html { constructor(s) { this.s = s; } }
const escapar = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const paraHtml = (v) => v instanceof Html ? v.s : Array.isArray(v) ? v.map(paraHtml).join('') : v === null || v === undefined || v === false ? '' : escapar(v);
const html = (p, ...vs) => new Html(p.reduce((a, s, i) => a + paraHtml(vs[i - 1]) + s));
const $ = (s, raiz = document) => raiz.querySelector(s);
const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

// ---------- formatos ----------
const DIAS = ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const INTENSIDADE = { moderada: 'Moderada', media: 'Média', dificil: 'Difícil' };
const num = (n) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const kg = (n) => n ? num(n) + ' kg' : 'sem carga';
const data = (iso) => new Date(iso.length > 10 ? iso : iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const diaMes = (iso) => new Date(iso.length > 10 ? iso : iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const semanaTexto = (seg) => `${diaMes(seg)} a ${diaMes(outroDia(seg, 6))}`;
const outroDia = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const sinal = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
const lerNumero = (t) => { const s = String(t).trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN; };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// ---------- armazenamento local ----------
const guardado = {
  ler(k) { try { return JSON.parse(localStorage.getItem('rox:' + k)); } catch { return null; } },
  gravar(k, v) { try { v === null ? localStorage.removeItem('rox:' + k) : localStorage.setItem('rox:' + k, JSON.stringify(v)); } catch { /* segue só em memória */ } },
};

// ---------- servidor ----------
const estado = { usuario: null, token: null };
class ErroApi extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }
async function enviarPedido(pedido) {
  if (window.SERVIDOR_LOCAL) return window.SERVIDOR_LOCAL(pedido); // só a demonstração usa
  // Corpo como texto simples: o Apps Script não responde à checagem prévia (preflight) do navegador.
  const r = await fetch(API_URL, { method: 'POST', body: JSON.stringify(pedido), signal: AbortSignal.timeout(45000) });
  return r.json();
}
async function api(rota, dados) {
  let r;
  try { r = await enviarPedido({ rota, token: estado.token, dados }); } catch { throw new ErroApi('rede', 'Sem conexão com o servidor. Verifique a internet e tente de novo.'); }
  if (r.ok) return r.dados;
  if (r.codigo === 'sessao' && estado.token) { encerrarSessao(); avisar(r.erro); }
  throw new ErroApi(r.codigo, r.erro);
}
function encerrarSessao() { estado.token = estado.usuario = null; guardado.gravar('sessao', null); limparTelas(); fila.itens = []; irPara('entrar'); }

// ---------- interface ----------
let relogioAviso;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(relogioAviso); relogioAviso = setTimeout(() => a.classList.remove('ver'), 4500); }
function pintar(conteudo) {
  $('#app').innerHTML = (estado.usuario ? moldura(conteudo) : html`<main class="entrada">${conteudo}</main>`).s; // moldura: comum.js
  $$('[data-sair]').forEach((b) => { b.onclick = sair; });
}
const esperando = () => pintar(html`<p class="carregando">Carregando…</p>`);
function falhou(e) {
  if (e.codigo === 'sessao') return;
  pintar(html`<section><h2>Não foi possível carregar</h2><p>${e.message}</p><div><button class="forte" id="repetir">Tentar de novo</button></div></section>`);
  $('#repetir').onclick = () => { limparTelas(); navegar(); };
}
/** Trava o botão enquanto a ação roda; em erro, mantém o que foi digitado. */
async function comBotao(b, rotulo, acao) {
  const antes = b.textContent; b.disabled = true; b.textContent = rotulo;
  try { await acao(); } catch (e) { if (!(e instanceof ErroApi)) console.error(e); avisar(e.message); } finally { b.disabled = false; b.textContent = antes; }
}
function aoEnviar(form, rotulo, acao) { form.onsubmit = (e) => { e.preventDefault(); comBotao($('[type=submit]', form), rotulo, acao); }; }
/** Primeiro toque pede confirmação; o segundo executa. */
function confirmar(b, pergunta, rotulo, acao) {
  const antes = b.textContent; let pronto = false;
  b.onclick = () => {
    if (pronto) return comBotao(b, rotulo, acao);
    pronto = true; b.textContent = pergunta; setTimeout(() => { if (b.isConnected && !b.disabled) { pronto = false; b.textContent = antes; } }, 4000);
  };
}
function irPara(h) { if (location.hash === '#' + h) navegar(); else location.hash = h; }
