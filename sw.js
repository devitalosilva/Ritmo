/* =========================================================
   SERVICE WORKER DO RITMO
   Deixa o site instalável como app e faz ele abrir mesmo sem internet.

   - A página (index.html), o script (js/) e o estilo (css/) vêm sempre da rede
     primeiro, para página, script e estilo serem sempre da mesma versão. Sem
     internet, usam a última cópia guardada.
   - Biblioteca (vendor/, com a versão no nome), fontes (fonts/), ícones e capturas
     respondem com a cópia guardada e se atualizam em segundo plano.
   - Pedidos para outros endereços (Supabase) não passam por aqui:
     dados da conta nunca ficam guardados no cache.
   - O GitHub Pages manda guardar cada arquivo por 10 minutos. Para todo mundo receber
     a versão nova assim que ela é publicada, página, script e estilo sempre conferem
     com o servidor (cache: "no-cache"; sem mudança, a resposta é curta) e a instalação
     busca tudo de novo (cache: "reload").

   O nome do cache vem do número em js/versao.js (o mesmo que aparece em
   Configurações). A cada atualização, troque o número lá: o cache antigo é
   apagado quando a versão nova assume. Ao mudar a lista ARQUIVOS, troque também.
   ========================================================= */
importScripts("./js/versao.js");
const VERSAO = "ritmo-" + self.RITMO_VERSAO.numero;
const ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./css/app.css",
  "./js/tema.js",
  "./js/versao.js",
  "./js/idiomas.js",
  "./js/app.js",
  "./vendor/supabase-js-2.117.3.js",
  "./vendor/react-18.3.1.production.min.js",
  "./vendor/react-dom-18.3.1.production.min.js",
  "./js/esqueleto.js",
  "./fonts/comfortaa-latin-500-normal.woff2",
  "./fonts/comfortaa-latin-700-normal.woff2",
  "./fonts/plus-jakarta-sans-latin-400-normal.woff2",
  "./fonts/plus-jakarta-sans-latin-500-normal.woff2",
  "./fonts/plus-jakarta-sans-latin-600-normal.woff2",
  "./fonts/plus-jakarta-sans-latin-700-normal.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(VERSAO)
      .then((cache) => cache.addAll(ARQUIVOS.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(
        nomes.filter((nome) => nome.startsWith("ritmo-") && nome !== VERSAO).map((nome) => caches.delete(nome))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  const url = new URL(pedido.url);
  if (url.origin !== self.location.origin) return; // Supabase: direto pela rede

  // Página: rede primeiro; sem internet, a última cópia
  if (pedido.mode === "navigate") {
    evento.respondWith(
      fetch(new Request(pedido.url, { cache: "no-cache", credentials: "same-origin" }))
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(VERSAO).then((cache) => cache.put("./index.html", copia));
          }
          return resposta;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Script, estilo e manifesto: rede primeiro (mesma versão da página); sem internet, a cópia
  if (!/\/(vendor|fonts|icons|screenshots)\//.test(url.pathname)) {
    evento.respondWith(
      fetch(pedido, { cache: "no-cache" })
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(VERSAO).then((cache) => cache.put(pedido, copia));
          }
          return resposta;
        })
        .catch(() => caches.match(pedido, { ignoreSearch: true }))
    );
    return;
  }

  // Biblioteca, fontes, ícones e capturas: cópia guardada na hora e atualização em segundo plano
  evento.respondWith(
    caches.match(pedido).then((guardado) => {
      const daRede = fetch(pedido)
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            caches.open(VERSAO).then((cache) => cache.put(pedido, copia));
          }
          return resposta;
        })
        .catch(() => guardado);
      return guardado || daRede;
    })
  );
});
