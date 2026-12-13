English: [README.md](README.md) | Português

# ai-roundtable

Uma IA sozinha tende a concordar com você. A ai-roundtable leva o mesmo plano a várias IAs ao mesmo tempo (ChatGPT, Gemini e Manus), **nas suas próprias contas**, e guarda uma resposta por IA para você comparar onde elas divergem.

Nasceu de uma falha real: o plano parecia perfeito para a IA que o ajudou a escrever, e só outra IA achou o erro. Em um teste de 06/12/2026, três IAs responderam em 4,5 minutos e uma delas apontou um detalhe que o autor ainda não tinha visto no plano.

Você leva o seu projeto a uma mesa onde várias IAs analisam ao mesmo tempo. Elas apontam pontos cegos, falhas, boas práticas, plano de melhoria e implementações, o que está bom e o que precisa melhorar. No fim, o Claude junta tudo o que as IAs disseram e entrega o seu projeto lapidado: um projeto que passou por uma banca de avaliadores e chega ao melhor resultado final.

## O que tem aqui

- `roundtable.js`: o robô. Roda **no seu computador**, abre o Chrome com as suas contas, manda o pedido, espera a resposta e grava um arquivo por IA.
- `fiscal.js`: o fiscal, sem IA. Barra e-mail, telefone, CPF, CNPJ, cartão, senha e chaves **antes** de qualquer pedido sair.
- `skill/ai-roundtable`: a skill para o Claude, que escreve o pedido, passa no fiscal e compara as respostas. Pronta em um arquivo: `ai-roundtable-skill.zip`.
- `sites.json`: onde cada site de IA é descrito (endereço, caixa de texto, lugar da resposta).

## O que ela faz, e o que não faz

- Faz: manda o mesmo pedido às IAs, uma rodada por vez, e guarda as respostas separadas.
- Se uma conta bate o limite do dia, para só aquela e segue com as outras.
- Barra dado pessoal e segredo antes de enviar.
- Não faz: não roda dentro do chat do Claude (o chat não alcança as suas contas). Não contorna senha, captcha nem verificação de robô: se o site pedir, o robô espera você resolver na janela.
- Não promete funcionar para sempre: os sites mudam a tela sem aviso. Veja "Quando um site muda a tela".

## Passo a passo (uma vez só)

Essa configuração é só uma vez. Depois, para usar, é só pedir dentro do Claude.

Você precisa de: computador com Windows, Mac ou Linux, o Google Chrome e uma conta em cada IA que quiser usar.

1. **Instale o Node.js** (versão 18 ou mais nova) em nodejs.org, botão "LTS", e aceite tudo.
2. **Baixe este repositório:** nesta página, botão verde "Code", depois "Download ZIP". Ele vem baixado como um arquivo ZIP (pasta compactada).
3. **Extraia o ZIP:** clique com o botão direito no arquivo, escolha **Extrair tudo** e clique em **Extrair**. Abra a pasta que apareceu.
4. **Abra o Prompt de Comando (a janela preta) na pasta certa:** com a pasta aberta, clique na barra de endereço, digite `cmd` e aperte Enter. Depois digite cada comando e aperte Enter: primeiro `npm install` (instala as peças do robô, só na primeira vez; espere terminar).
5. **Conecte as suas contas** (só na primeira vez): digite `node roundtable.js --login`. Abre um Chrome. Entre em cada site com a **sua** conta e depois **feche a janela**. O login fica guardado só neste computador, na pasta `perfil_chrome`, que nunca vai para o GitHub. Se um site mostrar "Um momento..." ou "Confirme que você é humano", isso é uma verificação humana, não um problema de login. O robô nunca tenta passar por ela: marque a caixinha você mesmo, uma vez, nessa janela e feche. Até lá, só aquele site fica pausado por 6 horas (um aviso fica salvo em `estado/`) e os outros seguem funcionando.
6. **Instale a skill no Claude:** baixe `ai-roundtable-skill.zip` neste repositório (clique no arquivo, depois no botão de baixar). No Claude, abra Customize > Skills, clique em + Add e envie o ZIP.

## Uso no dia a dia

1. No Claude (Claude Code, ou app de desktop com a pasta do robô conectada), escreva: "Leve este plano à mesa de IAs com a ai-roundtable" e conte o plano.
2. O Claude escreve o pedido, passa no fiscal, roda o robô (`node roundtable.js`), que manda às IAs ao mesmo tempo, cada uma na sua conta, e espera as respostas em `respostas/`.
3. O Claude volta com a comparação: onde as IAs concordam, onde divergem e o que só uma viu.
4. Depois ele **lapida o seu plano**, aproveitando o melhor que as IAs sugeriram sobre falhas e implementação, e mostra o que mudou e de qual IA veio. Você decide o que fica.

Sem acesso à sua pasta (conversa comum), o Claude escreve o pedido e você roda `node roundtable.js` e leva as respostas de volta.

Se uma IA não responder, o robô diz qual e por quê (limite de uso da sua conta, gratuita ou paga; sem crédito; tela mudou). A mesa nunca fica esperando quem parou: a análise segue com as IAs que responderam, e o atraso é o limite da sua conta, não falha do repositório. Nenhuma resposta é inventada.

## Quando um site muda a tela

Os sites trocam o código interno da tela. Foi o que aconteceu com o ChatGPT em dezembro de 2026: o robô procurava a resposta num lugar que deixou de existir e falhou por dias. Por isso o robô, quando não acha a resposta, escreve quantos elementos de resposta existem na tela. Se for 0, abra `sites.json` e atualize o campo `resp` do site (em Chrome: botão direito na resposta, "Inspecionar", e use o seletor do elemento que contém o texto da resposta).

## Termos de uso e cuidados (leia)

- Use só as **suas** contas e dentro dos termos de uso de cada site. Alguns sites podem restringir automação; a responsabilidade é de quem usa.
- Não mande dados de pessoas, de crianças, senhas ou segredos. O fiscal ajuda, mas não substitui o seu cuidado.
- As IAs erram e inventam. Trate o que só uma delas disse como "a confirmar".
- Gratuito pode ter limites e pode usar o que você escreve para treino: leia a política de cada site.

## Testes

```
npm test
```

O teste `tests/test_fiscal.js` confere o fiscal. O teste `tests/e2e_sites_falsos.js` sobe cinco sites de chat falsos no seu computador e roda o robô de verdade: três respondem, um bate no limite e só ele para, um muda a tela e o aviso diz onde corrigir, e um pedido com e-mail e senha é barrado. Não usa conta nenhuma. Precisa do Chrome (ou defina `RT_CHROME` com o caminho dele).

O que **não** é coberto por testes: os sites reais, que mudam. Nos sites reais, a versão privada do autor, da qual este robô foi extraído, respondeu com ChatGPT e Gemini em 12/12/2026; o Manus depende dos créditos da conta.

## Como foi construído

Luciana Silva identificou a falha (uma IA que concorda com tudo), definiu o critério (cada IA responde separada, dado pessoal nunca sai, um limite não trava as outras) e projetou a arquitetura: fila por arquivos, fiscal sem IA como portão de qualidade, pausa isolada por conta. Ela dirige o sistema multiagente que implementa e testa cada etapa.

## Licença

MIT.
