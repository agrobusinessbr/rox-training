// Metas e receitas. Roda no aparelho, sem custo de servidor e sem IA.
// Valores por 100 g do alimento pronto, aproximados: variam com marca, preparo e porção.
// [código, nome, grupo, refeições (c=café a=almoço l=lanche j=jantar), porção g, proteína, carboidrato, gordura, contém, preparo]
const ALIMENTOS = [
  ['ovo', 'Ovo', 'proteina', 'calj', 100, 13, 1, 10, 'ovo', 'Prepare mexido ou cozido, com pouco óleo.'],
  ['frango', 'Peito de frango', 'proteina', 'aj', 130, 31, 0, 4, 'carne', 'Tempere e grelhe até cozinhar por dentro.'],
  ['patinho', 'Carne magra (patinho)', 'proteina', 'aj', 120, 33, 0, 7, 'carne', 'Grelhe em fogo alto ou refogue moída.'],
  ['lombo', 'Lombo suíno', 'proteina', 'aj', 120, 33, 0, 7, 'carne', 'Asse ou grelhe até cozinhar por dentro.'],
  ['tilapia', 'Tilápia', 'proteina', 'aj', 150, 26, 0, 3, 'peixe', 'Grelhe por cerca de 3 minutos de cada lado.'],
  ['sardinha', 'Sardinha em lata', 'proteina', 'aj', 80, 25, 0, 14, 'peixe', 'Escorra o óleo antes de servir.'],
  ['atum', 'Atum em lata', 'proteina', 'alj', 100, 25, 0, 1, 'peixe', 'Escorra e misture com limão.'],
  ['tofu', 'Tofu', 'proteina', 'aj', 170, 10, 2, 6, 'soja', 'Corte em cubos e doure na frigideira.'],
  ['soja', 'Proteína de soja hidratada', 'proteina', 'aj', 150, 16, 10, 1, 'soja', 'Hidrate, esprema e refogue com temperos.'],
  ['iogurte', 'Iogurte natural', 'proteina', 'cl', 200, 4, 5, 3, 'leite', 'Sirva gelado.'],
  ['leite', 'Leite', 'proteina', 'cl', 250, 3.3, 5, 2, 'leite', 'Bata com a fruta ou sirva à parte.'],
  ['queijo_minas', 'Queijo minas frescal', 'proteina', 'cl', 60, 17, 3, 17, 'leite', 'Sirva em fatias.'],
  ['ricota', 'Ricota', 'proteina', 'cl', 80, 12, 4, 9, 'leite', 'Amasse com ervas e uma pitada de sal.'],
  ['bebida_soja', 'Bebida de soja sem açúcar', 'proteina', 'cl', 250, 3, 2, 2, 'soja', 'Bata com a fruta ou sirva à parte.'],
  ['grao_de_bico', 'Grão-de-bico', 'proteina', 'alj', 130, 9, 27, 3, '', 'Use cozido, com limão e temperos.'],
  ['arroz', 'Arroz branco', 'carbo', 'aj', 120, 2.5, 28, 0.3, '', 'Use cozido.'],
  ['arroz_integral', 'Arroz integral', 'carbo', 'aj', 120, 2.6, 26, 1, '', 'Use cozido.'],
  ['batata', 'Batata-inglesa', 'carbo', 'aj', 180, 1.5, 17, 0.1, '', 'Cozinhe ou asse.'],
  ['batata_doce', 'Batata-doce', 'carbo', 'calj', 150, 1, 19, 0.1, '', 'Cozinhe ou asse.'],
  ['mandioca', 'Mandioca', 'carbo', 'caj', 120, 0.6, 30, 0.3, '', 'Cozinhe bem, até ficar macia.'],
  ['macarrao', 'Macarrão', 'carbo', 'aj', 140, 5, 30, 1, 'gluten ovo', 'Cozinhe e sirva com molho de tomate.'],
  ['milho', 'Milho-verde', 'carbo', 'aj', 120, 3.3, 20, 1.3, '', 'Cozinhe ou use em conserva, escorrido.'],
  ['pao_frances', 'Pão francês', 'carbo', 'cl', 50, 9, 56, 3, 'gluten', 'Aqueça na chapa.'],
  ['pao_integral', 'Pão integral', 'carbo', 'cl', 50, 10, 46, 4, 'gluten', 'Aqueça na chapa ou na torradeira.'],
  ['tapioca', 'Tapioca', 'carbo', 'cl', 60, 0, 60, 0, '', 'Espalhe a goma na frigideira quente até firmar.'],
  ['cuscuz', 'Cuscuz de milho', 'carbo', 'caj', 130, 2.2, 25, 0.7, '', 'Hidrate o flocão e cozinhe no vapor.'],
  ['aveia', 'Aveia em flocos', 'carbo', 'cl', 35, 14, 64, 8, 'gluten', 'Misture na hora de servir.'],
  ['feijao', 'Feijão', 'leguminosa', 'aj', 100, 5, 14, 0.5, '', 'Use cozido, com caldo.'],
  ['lentilha', 'Lentilha', 'leguminosa', 'aj', 100, 7, 17, 0.5, '', 'Use cozida.'],
  ['ervilha', 'Ervilha', 'leguminosa', 'aj', 80, 5, 14, 0.4, '', 'Refogue rapidamente.'],
  ['brocolis', 'Brócolis', 'vegetal', 'aj', 100, 2.4, 5, 0.4, '', 'Cozinhe no vapor por 5 minutos.'],
  ['alface', 'Alface', 'vegetal', 'alj', 50, 1.4, 2, 0.2, '', 'Lave bem e sirva crua.'],
  ['tomate', 'Tomate', 'vegetal', 'calj', 80, 1, 4, 0.2, '', 'Corte em rodelas.'],
  ['cenoura', 'Cenoura', 'vegetal', 'aj', 80, 1, 8, 0.2, '', 'Rale crua ou cozinhe no vapor.'],
  ['couve', 'Couve', 'vegetal', 'aj', 60, 2.5, 5, 0.5, '', 'Refogue por 2 minutos.'],
  ['abobrinha', 'Abobrinha', 'vegetal', 'aj', 100, 1, 3, 0.2, '', 'Grelhe em rodelas.'],
  ['beterraba', 'Beterraba', 'vegetal', 'aj', 80, 1.5, 8, 0.1, '', 'Cozinhe ou rale crua.'],
  ['quiabo', 'Quiabo', 'vegetal', 'aj', 80, 2, 6, 0.2, '', 'Refogue até secar a baba.'],
  ['banana', 'Banana', 'fruta', 'cl', 90, 1.2, 23, 0.2, '', 'Corte em rodelas.'],
  ['maca', 'Maçã', 'fruta', 'cl', 130, 0.3, 14, 0.2, '', 'Sirva com casca, bem lavada.'],
  ['mamao', 'Mamão', 'fruta', 'cl', 160, 0.6, 11, 0.1, '', 'Corte em cubos.'],
  ['melancia', 'Melancia', 'fruta', 'cl', 200, 0.7, 8, 0.1, '', 'Corte em cubos.'],
  ['laranja', 'Laranja', 'fruta', 'cl', 150, 1, 11, 0.1, '', 'Sirva em gomos.'],
  ['manga', 'Manga', 'fruta', 'cl', 120, 0.6, 15, 0.3, '', 'Corte em cubos.'],
  ['abacaxi', 'Abacaxi', 'fruta', 'cl', 130, 0.7, 13, 0.1, '', 'Corte em rodelas.'],
  ['morango', 'Morango', 'fruta', 'cl', 130, 0.8, 7, 0.3, '', 'Lave bem antes de cortar.'],
  ['azeite', 'Azeite', 'gordura', 'aj', 8, 0, 0, 100, '', 'Regue por cima na hora de servir.'],
  ['abacate', 'Abacate', 'gordura', 'cl', 80, 1.5, 7, 12, '', 'Amasse com limão.'],
  ['castanhas', 'Castanhas', 'gordura', 'cl', 20, 15, 20, 55, 'castanhas', 'Pique e coloque por cima.'],
  ['pasta_amendoim', 'Pasta de amendoim', 'gordura', 'cl', 20, 25, 18, 50, 'amendoim', 'Use uma colher de sopa rasa.'],
].map(([id, nome, grupo, refeicoes, porcao, p, c, g, contem, preparo]) => ({ id, nome, grupo, refeicoes, porcao, p, c, g, contem: contem.split(' ').filter(Boolean), preparo }));
// Não são proibidos. O app explica e deixa a pessoa decidir.
const OCASIONAIS = [
  ['refrigerante', 'Refrigerante', 'Tem muito açúcar e não dá saciedade.', 'Água com gás e limão, ou a versão sem açúcar.'],
  ['fritura', 'Salgados fritos', 'Concentram muita gordura em pouco volume.', 'Assado no forno ou na fritadeira sem óleo.'],
  ['doces', 'Doces e chocolate', 'Têm muita caloria em porções pequenas.', 'Fruta no dia a dia e o doce em porção pequena.'],
  ['embutidos', 'Salsicha e embutidos', 'Têm bastante sal e gordura para pouca proteína.', 'Frango desfiado, ovo ou atum.'],
  ['biscoito', 'Biscoito recheado', 'Junta açúcar e gordura, e é fácil passar da porção.', 'Fruta com aveia ou pão com pasta de amendoim.'],
  ['pizza', 'Pizza e lanche de fast-food', 'A porção costuma passar da energia de uma refeição.', 'Em casa, com queijo magro e vegetais.'],
  ['alcool', 'Bebida alcoólica', 'Atrapalha o sono e a recuperação do treino.', 'Deixe para ocasiões e longe dos dias de treino.'],
].map(([id, nome, motivo, troca]) => ({ id, nome, motivo, troca }));
const GRUPOS = { proteina: 'Proteínas', carbo: 'Carboidratos', leguminosa: 'Feijões', vegetal: 'Verduras e legumes', fruta: 'Frutas', gordura: 'Gorduras' };
const RESTRICOES = { leite: 'Leite e lactose', ovo: 'Ovo', gluten: 'Glúten', peixe: 'Peixe', amendoim: 'Amendoim', castanhas: 'Castanhas', soja: 'Soja', carne: 'Não como carne nem frango' };
const OBJETIVO = { emagrecimento: 'Emagrecimento', hipertrofia: 'Hipertrofia', manutencao: 'Manutenção de peso' };
const ATIVIDADE = { leve: 'Leve (até 2 treinos)', moderada: 'Moderada (3 a 4)', alta: 'Alta (5 ou mais)' };
// g por kg de peso: proteína e, conforme a atividade, carboidrato
const FATORES = { emagrecimento: { p: 2, c: [2, 2.5, 3] }, hipertrofia: { p: 1.8, c: [3, 4, 5] }, manutencao: { p: 1.6, c: [3, 3.5, 4] } };

/** Devolve metas ou o motivo de não calcular. Menores de 18 e peso baixo para a altura ficam com o profissional. */
function calcularMetas(perfil, peso, hoje) {
  if (!perfil) return { falta: 'perfil' };
  if (!peso) return { falta: 'peso' };
  const idade = Math.floor((Date.parse(hoje) - Date.parse(perfil.nascimento)) / 31557600000), imc = peso / (perfil.altura / 100) ** 2;
  if (idade < 18) return { bloqueio: 'As metas são calculadas só para adultos. Quem tem menos de 18 anos deve montar a alimentação com nutricionista ou médico.' };
  if (imc < 18.5 || (perfil.objetivo === 'emagrecimento' && imc < 20)) return { bloqueio: 'Com o peso e a altura informados, o app não calcula metas. Converse com nutricionista ou médico sobre o melhor caminho para você.' };
  const i = ['leve', 'moderada', 'alta'].indexOf(perfil.atividade), f = FATORES[perfil.objetivo], gp = perfil.proteina || f.p, gc = perfil.carbo || f.c[i];
  const basal = 10 * peso + 6.25 * perfil.altura - 5 * idade + (perfil.sexo === 'm' ? 5 : -161); // Mifflin-St Jeor
  return { gp, gc, proteina: Math.round(peso * gp), carbo: Math.round(peso * gc), gasto: Math.round(basal * [1.375, 1.55, 1.725][i] / 50) * 50, ajustada: !!perfil.proteina };
}

const REFEICOES = { c: ['Café da manhã', 0.25], a: ['Almoço', 0.3], l: ['Lanche', 0.15], j: ['Jantar', 0.3] };
const MOLDES = { c: ['proteina', 'carbo', 'fruta'], a: ['proteina', 'carbo', 'leguminosa', 'vegetal', 'gordura'], l: ['proteina', 'fruta', 'gordura'], j: ['proteina', 'carbo', 'vegetal', 'gordura'] };
const permitido = (a, alimentos, restricoes) => alimentos[a.id] !== 'nao' && !a.contem.some((x) => restricoes.includes(x) || (restricoes.includes('carne') && x === 'peixe'));
/** Monta uma refeição com o que a pessoa tem e gosta; completa com uma sugestão quando falta um grupo. */
function criarReceita(refeicao, alimentos, restricoes, metas, sorteio = Math.random) {
  const tira = (l) => l[Math.floor(sorteio() * l.length)], itens = [];
  for (const grupo of MOLDES[refeicao]) {
    const base = ALIMENTOS.filter((a) => a.grupo === grupo && a.refeicoes.includes(refeicao) && permitido(a, alimentos, restricoes));
    const casa = base.filter((a) => alimentos[a.id] === 'casa'), gosto = base.filter((a) => alimentos[a.id]);
    const a = casa.length && sorteio() < 0.7 ? tira(casa) : gosto.length ? tira(gosto) : base.length ? tira(base) : null;
    if (a) itens.push({ ...a, gramas: a.porcao, sugestao: !alimentos[a.id] });
  }
  if (!itens.length) return null;
  const total = (k) => itens.reduce((s, i) => s + i[k] * i.gramas / 100, 0), parte = REFEICOES[refeicao][1];
  let nivel = 'boa', motivo = 'Junta fontes de proteína, carboidrato e fibras.';
  if (metas?.proteina) {
    for (const [grupo, k, alvo] of [['proteina', 'p', metas.proteina * parte], ['carbo', 'c', metas.carbo * parte]]) {
      const i = itens.find((x) => x.grupo === grupo); if (!i) continue;
      const fator = Math.min(1.7, Math.max(0.7, 1 + (alvo - total(k)) / (i[k] * i.gramas / 100 || 1)));
      i.gramas = i.id === 'ovo' ? Math.max(1, Math.round(i.gramas * fator / 50)) * 50 : Math.round(i.gramas * fator / 10) * 10;
    }
    if (total('p') < metas.proteina * parte * 0.7) { nivel = 'ajuste'; motivo = 'A proteína ficou abaixo da sua meta para esta refeição. Reforce em outra refeição do dia.'; }
    else if (total('c') > metas.carbo * parte * 1.3) { nivel = 'ajuste'; motivo = 'O carboidrato passou da sua meta para esta refeição. Diminua um pouco a porção.'; }
  }
  if (nivel === 'boa' && !itens.some((i) => i.grupo === 'proteina')) { nivel = 'ajuste'; motivo = 'Falta uma fonte de proteína que caiba nas suas restrições. Combine com seu nutricionista.'; }
  const nomes = itens.filter((i) => i.grupo !== 'gordura' || refeicao === 'l').map((i, k) => k ? i.nome.toLowerCase() : i.nome);
  return {
    refeicao, nome: nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0], nivel, motivo,
    itens: itens.map((i) => ({ id: i.id, nome: i.nome, qtd: i.id === 'ovo' ? (i.gramas / 50) + (i.gramas > 50 ? ' unidades' : ' unidade') : i.gramas + (['leite', 'bebida_soja'].includes(i.id) ? ' ml' : ' g'), sugestao: i.sugestao })),
    preparo: itens.map((i) => i.nome + ': ' + i.preparo[0].toLowerCase() + i.preparo.slice(1)), p: Math.round(total('p')), c: Math.round(total('c')), g: Math.round(total('g')),
  };
}
if (typeof module !== 'undefined') module.exports = { ALIMENTOS, OCASIONAIS, RESTRICOES, calcularMetas, criarReceita, MOLDES };
