/**
 * PROXY DE COTAÇÕES — Boi Gordo Futuro (BGI) da B3
 * ------------------------------------------------------------------
 * Este pequeno serviço fica entre o aplicativo Confipar e a brapi.dev.
 * Ele existe por um motivo de segurança: o token da brapi NÃO pode
 * ficar dentro do aplicativo (qualquer pessoa veria abrindo o código).
 * O token fica aqui, guardado como "segredo" do Cloudflare, e o app
 * só conversa com este endereço.
 *
 * O app chama:   https://SEU-WORKER.workers.dev/bgi?tickers=BGIN26,BGIQ26,...
 * e recebe de volta um JSON enxuto: { itens: [ {ticker, price, change, history[]} ] }
 *
 * COMO PUBLICAR (o passo a passo detalhado está no README):
 *   1. Crie conta grátis em cloudflare.com
 *   2. Workers & Pages → Create → Worker → cole este arquivo
 *   3. Settings → Variables → adicione a variável secreta BRAPI_TOKEN
 *   4. Deploy. Copie o endereço .workers.dev e cole no app (botão "configurar")
 */

const CACHE_SEGUNDOS = 60 * 30;   // 30 min — cotação de boi não muda a cada segundo

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS liberado só para leitura simples (GET); ajuste se quiser restringir por origem.
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Cache-Control': 'public, max-age=' + CACHE_SEGUNDOS,
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    if (url.pathname !== '/bgi') {
      return new Response('Proxy de cotações BGI ativo. Use /bgi?tickers=BGIN26,BGIQ26', { status: 200, headers: cors });
    }

    const tickers = (url.searchParams.get('tickers') || '')
      .split(',').map(t => t.trim().toUpperCase()).filter(Boolean).slice(0, 12);
    if (!tickers.length) {
      return json({ erro: 'informe ?tickers=BGIN26,BGIQ26,...' }, 400, cors);
    }

    if (!env.BRAPI_TOKEN) {
      return json({ erro: 'BRAPI_TOKEN não configurado no Worker' }, 500, cors);
    }

    // Cache de borda do Cloudflare — evita bater na brapi a cada visita.
    const chave = new Request(url.toString(), request);
    const cache = caches.default;
    const hit = await cache.match(chave);
    if (hit) return hit;

    try {
      const itens = await Promise.all(tickers.map(t => buscarUm(t, env.BRAPI_TOKEN)));
      const resposta = json({ itens: itens.filter(Boolean), em: Date.now() }, 200, cors);
      ctx.waitUntil(cache.put(chave, resposta.clone()));
      return resposta;
    } catch (e) {
      return json({ erro: String(e && e.message || e) }, 502, cors);
    }
  }
};

/** Busca um contrato na brapi e devolve só o essencial. */
async function buscarUm(ticker, token) {
  // Endpoint de futuros da brapi. range/interval trazem o histórico p/ o mini-gráfico.
  const api = `https://brapi.dev/api/quote/${ticker}?range=1mo&interval=1d&token=${token}`;
  const r = await fetch(api, { cf: { cacheTtl: CACHE_SEGUNDOS } });
  if (!r.ok) return null;
  const data = await r.json();
  const q = data && data.results && data.results[0];
  if (!q) return null;

  const hist = (q.historicalDataPrice || [])
    .map(p => p.close).filter(v => typeof v === 'number').slice(-20);

  return {
    ticker,
    price:  q.regularMarketPrice ?? null,
    change: q.regularMarketChange ?? null,
    changePct: q.regularMarketChangePercent ?? null,
    history: hist,
  };
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
  });
}
