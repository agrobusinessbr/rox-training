/** Banco em memória com a mesma interface de ambienteGoogle_ (Google.gs). Usado na demonstração e nos testes. */
function ambienteMemoria(tabelas, opcoes) {
  const bd = {}, erros = {}, fotos = {};
  Object.keys(tabelas).forEach((t) => { bd[t] = []; });
  const amb = {
    bd, agora: () => new Date(), id: () => amb.bytes(6).map((b) => b.toString(16).padStart(2, '0')).join(''),
    hoje: () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(amb.agora()),
    bytes: (n) => [...crypto.getRandomValues(new Uint8Array(n))], hmac: opcoes.hmac,
    tentativas: (l) => erros[l] || 0, errouSenha: (l) => { erros[l] = (erros[l] || 0) + 1; },
    registrarErro: (e) => console.error(e), travar: (f) => f(),
    ler: (t, cauda) => bd[t].slice(cauda ? -cauda : 0).map((l) => ({ ...l })),
    inserir: (t, ls) => ls.forEach((l) => bd[t].push({ ...Object.fromEntries(tabelas[t].map((c) => [c, ''])), ...l })),
    atualizar: (t, id, campos) => Object.assign(bd[t].find((l) => l.id === id), campos),
    apagar: (t, teste) => { bd[t] = bd[t].filter((l) => !teste(l)); },
    salvarFoto: (b) => { const id = amb.id(); fotos[id] = b; return id; }, lerFoto: (id) => fotos[id], apagarFoto: (id) => { delete fotos[id]; },
  };
  return amb;
}
if (typeof module !== 'undefined') module.exports = { ambienteMemoria };
