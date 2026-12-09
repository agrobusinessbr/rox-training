/** Imitação mínima dos serviços do Google, para exercitar Google.gs fora do Apps Script. */
const { createHmac, randomUUID } = require('node:crypto');
module.exports = function googleFalso(global) {
  const props = {}, cache = {}, arquivos = {}, abas = {};
  class Aba {
    constructor() { this.l = []; this.max = 1000; }
    getLastRow() { return this.l.length; } getMaxRows() { return this.max; } setFrozenRows() {}
    insertRowsAfter(_, n) { this.max += n; }
    deleteRows(ini, n) { if (ini < 2 || ini + n - 1 > this.l.length) throw new Error('deleteRows fora da faixa'); this.l.splice(ini - 1, n); this.max -= n; if (this.max < 2) throw new Error('não pode apagar todas as linhas'); }
    getRange(r, c, nr = 1, nc = 1) {
      const aba = this; let fmt = null;
      if (r < 1 || nr < 1 || r + nr - 1 > aba.max) throw new Error('faixa inválida');
      const faixa = {
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => aba.l[r - 1 + i]?.[c - 1 + j] ?? '')),
        setNumberFormats(f) { fmt = f; return faixa; }, setFontWeight: () => faixa,
        setValues(v) {
          if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('tamanho diferente da faixa');
          v.forEach((lin, i) => { const L = aba.l[r - 1 + i] ||= []; lin.forEach((x, j) => {
            if (typeof x === 'string' && x[0] === '=') throw new Error('virou fórmula: ' + x);
            if (fmt && fmt[i][j] !== '@' && typeof x === 'string' && x !== '') throw new Error('texto em coluna numérica');
            L[c - 1 + j] = x;
          }); }); return faixa;
        },
        setValue: (x) => faixa.setValues([[x]]),
      };
      return faixa;
    }
  }
  const planilha = { getSheetByName: (n) => abas[n] || null, insertSheet: (n) => (abas[n] = new Aba()) };
  Object.assign(global, {
    SpreadsheetApp: { getActiveSpreadsheet: () => planilha, flush() {}, getUi: () => ({ alert() {} }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache[k] || null, put: (k, v) => { cache[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ScriptApp: { getOAuthToken: () => 't' },
    ContentService: { MimeType: {}, createTextOutput: (t) => ({ t, setMimeType() { return this; } }) },
    Drive: { Files: { list() {}, create: (m, b) => { const id = randomUUID(); arquivos[id] = b; return { id }; }, update: (_, id) => { delete arquivos[id]; } } },
    UrlFetchApp: { fetch: (u) => ({ getContent: () => arquivos[u.match(/files\/(.+)\?/)[1]] }) },
    Utilities: { Charset: {}, getUuid: randomUUID, formatDate: (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d),
      computeHmacSha256Signature: (t, s) => [...new Int8Array(createHmac('sha256', s).update(t).digest())],
      base64Decode: (t) => Buffer.from(t, 'base64'), base64Encode: (b) => b.toString('base64'), newBlob: (b) => b },
  });
  return { abas };
};
