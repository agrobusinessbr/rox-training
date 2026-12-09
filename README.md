# ROX TRAINING

Treinar. Registrar. Evoluir. App web para personal e alunos, feito a partir do roteiro "ROX TRAINING" no ChatGPT.

## O que tem

**Aluno:** início com resumo da semana e frase do dia (imagem para Stories e feed), treino guiado série a série com a carga da última vez, esforço opcional, cardio, resumo de avanços ao concluir, peso com histórico, dieta (metas, alimentos, receitas), relatórios semanais, progressão de cargas e avaliações.

**Personal:** visão geral, alunos e acessos, programação, relatório semanal comparado, progressão de cargas, avaliações com bioimpedância e fotos, peso e metas, frases do dia e configurações.

## Arquitetura

```
docs/ (GitHub Pages)  --HTTPS-->  apps-script/ (Apps Script)  -->  Google Planilhas (dados)
                                  login, permissões, regras   -->  Google Drive (fotos)
```

- `Nucleo.gs`: permissões e rotas. `Evolucao.gs`: comparação de cargas e semanas. `Google.gs`: Planilhas e Drive.
- `docs/dieta.js`: metas e receitas. Roda no aparelho, sem IA e sem custo.

## Planilha (uma aba por tabela)

`usuarios`, `dias_treino`, `exercicios`, `treinos`, `series` (fonte de verdade das cargas), `cardio`, `comentarios`, `avaliacoes`, `pesos`, `perfis`, `preferencias_dieta`, `receitas`, `frases`, `relatorios_semanais`.

Diferenças em relação ao roteiro, para simplificar:

- O relatório semanal usa uma aba, não três. A planilha não tem transação, e uma linha só nunca fica gravada pela metade.
- O catálogo de alimentos fica em `docs/dieta.js`, não na planilha. O aluno escolhe nesse catálogo; ainda não dá para digitar um alimento novo.
- Cada treino guarda uma cópia do que estava previsto. Não há uma tela para navegar por versões antigas da programação.

## Regras de evolução

1. **Histórico por exercício**, pelo nome. Mudar a programação não apaga nada. O personal escolhe no menu Grupo muscular > Subcategoria > Exercício, que fica em `docs/exercicios.js`. Cardio é medido em minutos e pranchas em segundos.
2. **Comparação semanal** de segunda a domingo, usando a melhor sessão de cada exercício. Situações: mais carga, mais repetições, mais carga com menos repetições, estável, menos repetições (queda acima de 10%), menos carga, não realizado e primeiro registro.
3. **Exercício trocado pelo personal** não aparece como perda.
4. **Recorde** é a maior carga já registrada no exercício, comparada ao histórico anterior.
5. **Sugestão de carga** só quando as duas últimas sessões cumpriram todas as séries e repetições, com esforço até 8 quando informado. O app nunca muda a carga sozinho.
6. **Relatório publicado não muda mais.** Estados: rascunho, publicado, visualizado.

## Regras de dieta

- Proteína e carboidrato em gramas por quilo: emagrecimento 2,0 e 2 a 3; hipertrofia 1,8 e 3 a 5; manutenção 1,6 e 3 a 4. O carboidrato varia com a atividade. O personal pode ajustar.
- O app não calcula metas para menores de 18 anos nem para quem está com peso baixo para a altura.
- As receitas respeitam alergias marcadas e itens "não como". O app não controla traços nem contaminação.
- Os valores dos alimentos são aproximados. Peça a um nutricionista para revisar `docs/dieta.js` antes de usar com alunos reais.

## Decisões que o roteiro deixou em aberto

| Dúvida | Opção adotada |
|---|---|
| Quem controla as metas? | O app calcula e o personal pode ajustar |
| O personal vê os alimentos e receitas do aluno? | Não. Vê só peso, objetivo e metas |
| O aluno vê as avaliações e fotos? | Sim, só as próprias |
| Corrigir um peso errado? | Cria um registro novo; o original fica na planilha, marcado como corrigido |
| O aluno pode fazer o treino de outro dia? | Não, só o do dia |

## Colocar no ar (use um computador)

1. Crie uma planilha em branco no Google Planilhas. Nela, abra **Extensões > Apps Script**.
2. Apague o conteúdo de `Código.gs` e cole `apps-script/Nucleo.gs`. Crie mais dois arquivos de script, `Evolucao` e `Google`, e cole os arquivos de mesmo nome. Em **Configurações do projeto**, marque a opção de mostrar o arquivo `appsscript.json` e substitua o conteúdo pelo de `apps-script/appsscript.json`. Salve.
3. Recarregue a planilha. No menu **ROX TRAINING**, clique em **1. Preparar planilha** e aceite todas as permissões. Se o Google avisar que o app não foi verificado, é o seu próprio script; siga em Avançado. Se nada acontecer depois de autorizar, clique de novo.
4. Clique em **2. Criar personal** e anote o login e a senha.
5. No Apps Script: **Implantar > Nova implantação > App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Copie o endereço que termina em `/exec` e cole em `docs/config.js`, entre as aspas.
6. Salve o `config.js` no repositório. No GitHub, em **Settings > Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/docs`. O app fica no endereço do Pages, e a demonstração em `/demo/`.

Ao mudar o código do Apps Script, use **Gerenciar implantações > Editar > Nova versão**. Assim o endereço continua o mesmo.

## Cuidados

- **Quem abre a planilha vê os dados de todos os alunos.** Não a compartilhe.
- Peso, fotos, bioimpedância e alergias são dados de saúde, sensíveis pela LGPD. Tenha o consentimento por escrito e use verificação em duas etapas na conta Google.
- Não edite a coluna `id` nem mude a ordem das colunas ou das linhas.
- Serve bem a um piloto com algumas dezenas de alunos. Com muitas dezenas de milhares de séries, fica lento e é hora de um banco de dados.

## Créditos

Ilustrações dos exercícios: [Exercise data by RepDB (repdb.co)](https://repdb.co). Uso permitido dentro do app, com este crédito visível; as imagens não podem ser redistribuídas como acervo nem usadas em IA generativa. O crédito também aparece na tela Conta.

## Testes

`node --test testes/rox.test.js testes/dieta.test.js testes/exercicios.test.js` (Node 20 ou mais novo, sem instalar nada). `node demo/montar.js` gera a demonstração em `docs/demo/`.
