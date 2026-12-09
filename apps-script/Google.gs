/** LIGAÇÃO COM O GOOGLE: Planilhas (dados), Drive (fotos), menu e endereço web. */
const FUSO = 'America/Sao_Paulo';

function onOpen() {
  SpreadsheetApp.getUi().createMenu('ROX TRAINING')
    .addItem('1. Preparar planilha', 'menuPreparar')
    .addItem('2. Criar personal', 'menuCriarPersonal')
    .addItem('Nova senha de personal', 'menuSenhaPersonal').addToUi();
}
function menuPreparar() {
  const p = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(TABELAS).forEach(function (nome) {
    const aba = p.getSheetByName(nome) || p.insertSheet(nome);
    if (aba.getLastRow() > 0) return; // nunca mexe em aba que já tem dados
    aba.getRange(1, 1, 1, TABELAS[nome].length).setValues([TABELAS[nome]]).setFontWeight('bold');
    aba.setFrozenRows(1);
  });
  segredo_();
  Drive.Files.list({ pageSize: 1 }); // pede já a permissão do Drive, e confirma que o serviço está ativo
  SpreadsheetApp.getUi().alert('Planilha pronta. Agora use "2. Criar personal".');
}
function menuCriarPersonal() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Nome completo do personal', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const amb = ambienteGoogle_();
  mostrarAcesso_(amb.travar(function () { return criarUsuario(amb, 'personal', r.getResponseText()); }));
}
function menuSenhaPersonal() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Login do personal', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const amb = ambienteGoogle_(), login = r.getResponseText().trim().toLowerCase();
  const u = amb.ler('usuarios').find(function (x) { return x.papel === 'personal' && x.login === login; });
  if (!u) { ui.alert('Não há personal com esse login.'); return; }
  mostrarAcesso_(amb.travar(function () { return trocarSenha(amb, u); }));
}
function mostrarAcesso_(a) { SpreadsheetApp.getUi().alert('Anote agora, a senha não aparece de novo.\n\nLogin: ' + a.login + '\nSenha: ' + a.senha); }

function doPost(e) {
  let pedido = {};
  try { pedido = JSON.parse(e.postData.contents) || {}; } catch (erro) { /* cai em "Pedido desconhecido" */ }
  return ContentService.createTextOutput(JSON.stringify(atender(ambienteGoogle_(), pedido))).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return ContentService.createTextOutput('Servidor do ROX TRAINING no ar.'); }

function segredo_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SEGREDO');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SEGREDO', s); }
  return s;
}
function hex_(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }

function ambienteGoogle_() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet(), segredo = segredo_(), cache = CacheService.getScriptCache();
  let lidas = {};
  const aba = function (nome) {
    const a = planilha.getSheetByName(nome);
    if (!a) throw new Error('Falta a aba ' + nome + '. Rode "Preparar planilha".');
    return a;
  };
  const colunaId = function (a) { const n = a.getLastRow() - 1; return n > 0 ? a.getRange(2, 1, n, 1).getValues() : []; };
  // Texto que começa com = + - @ ' viraria fórmula: entra com um espaço antes, retirado na leitura.
  const celula = function (v) { return typeof v === 'string' && /^[=+\-@']/.test(v) ? ' ' + v : v; };

  const amb = {
    agora: function () { return new Date(); },
    hoje: function () { return Utilities.formatDate(new Date(), FUSO, 'yyyy-MM-dd'); },
    id: function () { return Utilities.getUuid().replace(/-/g, '').slice(0, 12); },
    bytes: function (n) { // UUIDs aleatórios passados por HMAC
      return Utilities.computeHmacSha256Signature(Utilities.getUuid() + Utilities.getUuid(), segredo).slice(0, n).map(function (b) { return b & 255; });
    },
    hmac: function (t) { return hex_(Utilities.computeHmacSha256Signature(t, segredo, Utilities.Charset.UTF_8)); },
    tentativas: function (login) { return Number(cache.get('erro:' + login) || 0); },
    errouSenha: function (login) { cache.put('erro:' + login, String(amb.tentativas(login) + 1), 900); },
    registrarErro: function (e) { console.error(e && e.stack || e); },
    travar: function (f) {
      const trava = LockService.getScriptLock();
      if (!trava.tryLock(20000)) throw falha('ocupado', 'Servidor ocupado. Tente de novo em instantes.');
      try { lidas = {}; const r = f(); SpreadsheetApp.flush(); return r; } finally { trava.releaseLock(); }
    },
    ler: function (nome, cauda) {
      const chave = nome + ':' + (cauda || '');
      if (lidas[chave]) return lidas[chave].slice();
      const a = aba(nome), cols = TABELAS[nome], fim = a.getLastRow(), ini = cauda ? Math.max(2, fim - cauda + 1) : 2;
      const valores = fim < 2 ? [] : a.getRange(ini, 1, fim - ini + 1, cols.length).getValues();
      lidas[chave] = valores.map(function (v) {
        const o = {};
        cols.forEach(function (c, i) { o[c] = typeof v[i] === 'string' ? v[i].trim() : v[i]; });
        return o;
      });
      return lidas[chave].slice();
    },
    inserir: function (nome, linhas) {
      const a = aba(nome), cols = TABELAS[nome], ini = a.getLastRow() + 1, falta = ini + linhas.length - 1 - a.getMaxRows();
      if (falta > 0) a.insertRowsAfter(a.getMaxRows(), falta + 200);
      const formato = cols.map(function (c) { return NUMERICAS.indexOf(c) >= 0 ? 'General' : '@'; }); // '@' impede data e login de virarem número
      a.getRange(ini, 1, linhas.length, cols.length)
        .setNumberFormats(linhas.map(function () { return formato; }))
        .setValues(linhas.map(function (l) { return cols.map(function (c) { return celula(l[c] === undefined ? '' : l[c]); }); }));
      lidas = {};
    },
    atualizar: function (nome, id, campos) {
      const a = aba(nome), i = colunaId(a).findIndex(function (l) { return l[0] === id; });
      if (i < 0) throw new Error('Linha não encontrada em ' + nome);
      Object.keys(campos).forEach(function (c) { a.getRange(i + 2, TABELAS[nome].indexOf(c) + 1).setValue(celula(campos[c])); });
      lidas = {};
    },
    apagar: function (nome, teste) {
      const a = aba(nome), linhas = amb.ler(nome);
      for (let fim = linhas.length - 1; fim >= 0; fim--) { // de baixo para cima, em blocos
        if (!teste(linhas[fim])) continue;
        let ini = fim;
        while (ini > 0 && teste(linhas[ini - 1])) ini--;
        if (a.getMaxRows() <= fim - ini + 2) a.insertRowsAfter(a.getMaxRows(), 10); // a planilha não aceita ficar só com o cabeçalho
        a.deleteRows(ini + 2, fim - ini + 1);
        fim = ini;
      }
      lidas = {};
    },
    // Escopo drive.file: o app só alcança os arquivos que ele mesmo criou, não o seu Drive.
    salvarFoto: function (base64, nome) {
      const p = PropertiesService.getScriptProperties();
      let pasta = p.getProperty('PASTA_FOTOS');
      if (!pasta) {
        pasta = Drive.Files.create({ name: 'ROX TRAINING - fotos dos alunos', mimeType: 'application/vnd.google-apps.folder' }).id;
        p.setProperty('PASTA_FOTOS', pasta);
      }
      return Drive.Files.create({ name: nome, parents: [pasta] }, Utilities.newBlob(Utilities.base64Decode(base64), 'image/jpeg', nome)).id;
    },
    lerFoto: function (id) {
      const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media',
        { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
      return Utilities.base64Encode(r.getContent());
    },
    apagarFoto: function (id) { try { Drive.Files.update({ trashed: true }, id); } catch (e) { console.error(e); } },
  };
  return amb;
}
