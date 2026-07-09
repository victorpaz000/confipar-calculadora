# CONFIPAR Calculadora — aplicativo instalável

Aplicativo web progressivo (PWA). Instala na tela de início do celular, abre em
tela cheia sem barra do navegador, funciona sem internet e salva o último
cálculo no próprio aparelho.

## Arquivos

```
index.html                  o aplicativo inteiro (interface + motor de cálculo)
manifest.webmanifest        nome, cores e ícones do app instalado
sw.js                       service worker — faz o app abrir offline
vendor/html2canvas.min.js   exportação de PDF e imagem, sem depender de CDN
icons/                      ícones da tela de início
```

Para mexer no aplicativo, edite **apenas `index.html`**. Todo o resto é
infraestrutura e raramente muda.

## Publicar (GitHub Pages, gratuito)

Um PWA só instala se for servido por **HTTPS**. Abrir o arquivo direto do
celular (`file://`) mostra a página, mas não instala nem funciona offline.

1. Crie um repositório no GitHub, por exemplo `confipar-calculadora`.
2. Envie estes arquivos para a raiz do repositório.
3. Em **Settings → Pages**, escolha a branch `main` e a pasta `/ (root)`.
4. Em um ou dois minutos o endereço fica disponível:
   `https://SEU-USUARIO.github.io/confipar-calculadora/`

Qualquer hospedagem estática serve igual: Netlify, Cloudflare Pages, Vercel,
ou o servidor da própria Confipar.

## Instalar no celular

**Android (Chrome)** — abra o endereço. Aparece uma faixa verde no topo com o
botão **Instalar**. O Chrome também oferece "Adicionar à tela inicial" no menu.

**iPhone (Safari)** — abra o endereço, toque em **Compartilhar** e depois em
**Adicionar à Tela de Início**. O Safari não tem instalação automática; o
aplicativo mostra esse aviso sozinho quando detecta iOS.

Depois de instalado, o ícone da Confipar fica na tela de início e o app abre
sem a barra de endereço.

## Publicar uma atualização

Depois de editar o `index.html`, **troque o número da versão em `sw.js`**:

```js
const CACHE = 'confipar-v3';   →   const CACHE = 'confipar-v4';
```

Sem isso, os celulares que já instalaram continuam servindo a versão antiga do
cache. Trocando o número, o service worker apaga o cache velho e baixa o novo
na próxima abertura.

## O que o app guarda

Todos os campos preenchidos, o modo de custo, o modo de frete e as carretas
cadastradas ficam salvos no `localStorage` do aparelho. Nada é enviado para
servidor nenhum.

Os dois botões fazem coisas diferentes:

- **Novo Cálculo** — zera todos os campos e leva você para a aba Compra.
  A planilha fica em branco, pronta para digitar um lote novo.
- **Limpar Dados** — apaga o que está salvo no aparelho e recarrega o app com
  os valores de exemplo de fábrica (10 animais, 12 @, 100 dias...).

## Testar antes de publicar

No computador, dentro da pasta:

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080`. O `localhost` conta como origem segura, então o
service worker e a instalação funcionam mesmo sem HTTPS.
