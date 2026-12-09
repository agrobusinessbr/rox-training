// node demo/montar.js  ->  gera docs/demo/index.html: o site de verdade com o servidor rodando dentro da página
const fs = require('node:fs'), path = require('node:path'), ler = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const script = (...fs_) => fs_.map((f) => `<script>\n${ler(f)}</script>`).join('\n');
const barra = `<style>#demo{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 16px;background:#f4f7f2;color:#10140a;font-size:14px}#demo span{flex:1 1 200px}#demo button{background:#10140a;color:#fff;border:0;font-size:14px;min-height:44px}</style>
<div id="demo"><span>Demonstração com dados fictícios. Nada fica salvo.</span><button data-login="personal">Ver como personal</button><button data-login="aluno">Ver como aluno</button></div>`;
let h = ler('docs/index.html')
  .replace('<title>ROX TRAINING</title>', '<title>Anilha Treinos</title>\n<meta name="claude:search" content="Demonstração de um aplicativo web para personal trainers, com visão do personal e visão do aluno. Programação de treinos, progressão de cargas, relatório semanal comparado, peso, metas, receitas e frase do dia, em preto e verde elétrico.">')
  .replace(/<link rel="(icon|apple-touch-icon)"[^\n]*\n/g, '')
  .replace('<link rel="stylesheet" href="estilo.css">', () => `<style>\n${ler('docs/estilo.css')}</style>`)
  .replace('<div id="app">', () => barra + '\n<div id="app">');
h = h.slice(0, h.indexOf('<script src')) + `<script>window.PASTA_IMG = '${process.argv[2] || '../img/'}';</script>\n` + script('apps-script/Nucleo.gs', 'apps-script/Evolucao.gs', 'testes/memoria.js', 'docs/config.js', 'demo/exemplo.js', 'docs/base.js', 'docs/exercicios.js', 'docs/dieta.js', 'docs/comum.js', 'docs/personal.js', 'docs/aluno.js', 'docs/app.js') + '\n</body>\n</html>\n';
fs.writeFileSync(process.argv[3] || path.join(__dirname, '../docs/demo/index.html'), h);
