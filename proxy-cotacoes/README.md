# Cotações do boi futuro (B3) — como ligar

O aplicativo mostra o preço de fechamento dos contratos **BGI** (boi gordo
futuro) direto da B3, o mesmo número que aparece na sua corretora. Enquanto
isso não está configurado, a faixa de cotações mostra "configurar fonte de
dados" e o resto do app funciona normalmente.

## Por que precisa de um "proxy"

Os dados vêm da **brapi.dev**, que reempacota o mercado da B3 para uso em
programas. Para usar a brapi é preciso um **token** (uma senha de acesso).
Esse token não pode ficar dentro do aplicativo — qualquer pessoa que abrisse o
código-fonte o veria e poderia gastar seu limite.

A solução é um **proxy**: um mini-serviço que guarda o token em segredo e fica
entre o app e a brapi. O app conversa só com o proxy; o token nunca sai de lá.
Usamos o **Cloudflare Workers**, que é gratuito para esse volume.

## Passo a passo (uma vez só, ~10 minutos)

**1. Pegue seu token da brapi**
- Crie conta em https://brapi.dev
- No painel, copie seu token. O plano gratuito cobre futuros de boi com
  atraso de cerca de 15 minutos — suficiente para consulta.

**2. Crie o Worker no Cloudflare**
- Crie conta grátis em https://cloudflare.com
- No menu, vá em **Workers & Pages → Create → Worker**
- Dê um nome, por exemplo `boi`, e clique em **Deploy** (ele cria um exemplo)
- Clique em **Edit code**, apague tudo e cole o conteúdo de
  `proxy-cotacoes/worker.js`. Clique em **Deploy** de novo.

**3. Guarde o token como segredo**
- No Worker, vá em **Settings → Variables and Secrets**
- Adicione uma variável do tipo **Secret**:
  - Nome: `BRAPI_TOKEN`
  - Valor: o token que você copiou da brapi
- Salve e faça **Deploy** mais uma vez.

**4. Ligue no aplicativo**
- O Worker tem um endereço tipo `https://boi.SEU-USUARIO.workers.dev`
- No app, na faixa de cotações, clique em **configurar fonte de dados** e cole
  esse endereço.

Pronto. A faixa passa a correr com os seis vencimentos, e no computador o
painel lateral mostra os mini-gráficos.

## O que o app faz com isso

- Mostra os **6 próximos vencimentos** a partir do mês atual. A janela anda
  sozinha: em julho vai de BGIN (jul) a BGIZ (dez); em agosto, de BGIQ (ago) a
  BGIF do ano seguinte (jan).
- O preço é o **de ajuste da B3, sem conversão** — igual à corretora, em reais
  por arroba de carcaça.
- É **consulta informativa**: nada disso entra no cálculo de confinamento. O
  campo "Valor de venda da @" continua sendo você quem preenche.
- Offline, mostra o último fechamento que baixou, com a data. O service worker
  cuida disso.

## Trocar depois

Para desligar ou trocar o endereço, clique de novo em **configurar fonte de
dados** e cole outro (ou deixe em branco para remover). Fica salvo só no seu
aparelho.

## Nota sobre a arroba

A B3 cota em **arroba de carcaça** (boi abatido). Sua calculadora trabalha em
**arroba de peso vivo** (boi na balança). São unidades diferentes: só coincidem
quando o rendimento de carcaça é exatamente 50%. Por isso o preço da B3 aparece
apenas para consulta, e não é jogado direto no cálculo — assim não há risco de
misturar as duas arrobas.
