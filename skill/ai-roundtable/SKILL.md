---
name: ai-roundtable
description: Mesa redonda de IAs. Prepara um plano ou ideia para ser criticado por varias IAs ao mesmo tempo (ChatGPT, Gemini, Manus, nas contas do proprio usuario), barra dado pessoal antes de sair e compara onde as respostas concordam e divergem. Use quando o usuario quiser testar um plano contra pontos cegos, ou pedir uma segunda e terceira opiniao.
---

# ai-roundtable: levar o plano a uma mesa de IAs

Uma IA sozinha tende a concordar com voce (viés de concordância). Esta skill prepara o seu plano para ser criticado por varias IAs separadas e depois compara as respostas.

## O que cada parte faz (diga isso ao usuario, sem prometer mais)
- **Esta skill (dentro do Claude):** escreve o pedido de critica, confere dados pessoais e segredos com o fiscal, e compara as respostas que voltarem.
- **O robo `roundtable.js` (no computador do usuario):** manda o mesmo pedido para ChatGPT, Gemini e Manus ao mesmo tempo, nas contas do proprio usuario, e grava uma resposta por IA. Quem aciona o robo e voce, quando tem acesso a pasta dele. Ele NAO roda num chat comum sem acesso ao computador: precisa do Node.js, do Chrome e de uma configuracao unica (conectar as contas). O passo a passo esta no README do repositorio.

## Ciclo
1. **Entender o plano.** Pergunte ao usuario o plano em poucas linhas e o que ele mais teme. Nao invente detalhes.
2. **Escrever o pedido.** Use o modelo em `references/modelo_pedido.md`. Salve como `pedidos/NNN_nome.md` (NNN = 001, 002, ...). O pedido precisa se explicar sozinho: a IA do outro lado nao conhece o usuario.
3. **Fiscal.** Rode `node scripts/fiscal.js pedidos/NNN_nome.md`. Se disser BLOQUEADO, tire ou troque por nome ficticio e rode de novo. Se `node` nao existir no ambiente, confira a mao: sem e-mail, telefone, CPF, CNPJ, cartao, senha, chave ou token, nem nome de crianca. Nunca mande o pedido adiante bloqueado.
4. **Mandar para a mesa: quem manda e voce (Claude).** Se voce tem acesso ao computador e a pasta do robo (Claude Code, ou app de desktop com a pasta conectada), rode voce mesmo `node roundtable.js` na pasta do robo, espere as respostas aparecerem em `respostas/` (uma rodada leva alguns minutos; acompanhe `logs/`) e **volte ao usuario com a comparacao**, sem pedir que ele copie ou cole nada. Se aparecer PRECISA_LOGIN, a configuracao unica nao foi feita: guie o usuario pelo passo a passo do README (`node roundtable.js --login`, entrar nas proprias contas, fechar a janela). Se voce NAO tem acesso ao computador do usuario (conversa comum, sem pasta conectada), diga isso com clareza, entregue o pedido e o comando `node roundtable.js` e peca que o usuario rode e traga as respostas.
5. **Ler o que voltou, sem esperar quem parou.** As respostas ficam em `respostas/NNN_nome.<site>.md`. Leia todas. Se um site nao respondeu (limite de uso da conta, gratuita ou paga, sem credito, tela mudou), diga qual e por que (`estado/` e `logs/`), **siga a analise com as IAs que responderam** e nao fique esperando a que parou: nao e falha do repositorio, e o limite de uso da conta da pessoa. Nunca escreva uma resposta que nao chegou. Com uma unica resposta, compare-a com a sua propria avaliacao e avise que nao houve mesa completa.
6. **Comparar e lapidar.** Use `references/comparar.md`: onde concordam, onde divergem, o que so uma IA viu, o que voce, Claude, concorda e discorda. Depois **lapide o plano**: reescreva o plano do usuario aproveitando o melhor que as IAs sugeriram sobre falhas, riscos e implementacao, e entregue a versao melhorada junto com a lista do que mudou (e de qual IA veio cada mudanca) e do que voce deixou de fora e por que. O usuario decide o que fica.

## Regras
- Anonimize antes: nada de dados de pessoas, contas ou segredos no pedido.
- As IAs podem errar e inventar. Marque como "a confirmar" qualquer fato que venha de uma so resposta.
- Use somente as proprias contas do usuario, dentro dos termos de uso de cada site. O robo nao contorna senha, captcha nem verificacao de robo.
- Os sites mudam a tela sem aviso. Se o robo falhar com "o site mudou a tela", o conserto e atualizar `resp` em `sites.json` (README).
