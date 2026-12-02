/* =========================================================
   RITMO · SKELETON LOADER (React)
   Enquanto a conta carrega, cada página privada mostra um "esqueleto" com o formato
   dela (blocos cinza com brilho) em vez de só o texto "Carregando…".

   - React 18 fica no próprio site (vendor/), com verificação de integridade no <script>.
     Não há etapa de build nem JSX: os componentes usam React.createElement (h), porque
     JSX precisaria de um compilador rodando no navegador, e a CSP não deixa.
   - Onde aparece: elementos com data-esqueleto="rotina | sono | ritual | perfil" (index.html).
     O js/app.js continua decidindo quando esconder (o mesmo #...-carregando de antes).
   - Sem React (arquivo bloqueado ou erro), fica o texto "Carregando…" de sempre.
   - O brilho para quem pede menos movimento no aparelho (css/app.css, seção 37).
   ========================================================= */
(function () {
  "use strict";
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM || typeof ReactDOM.createRoot !== "function") return;
  var h = React.createElement;

  /* Peças básicas: um bloco (linha, título, botão), um círculo e um cartão */
  function Bloco(props) {
    return h("span", {
      className: "esq-bloco" + (props.classe ? " " + props.classe : ""),
      style: { "--esq-l": props.largura || "100%", "--esq-a": props.altura || "14px" },
    });
  }
  function Circulo(props) {
    return h("span", { className: "esq-bloco esq-circulo", style: { "--esq-l": props.tamanho, "--esq-a": props.tamanho } });
  }
  function Cartao(props) {
    return h("div", { className: "esq-cartao" + (props.classe ? " " + props.classe : "") }, props.children);
  }
  function Linhas(props) {
    var larguras = props.larguras || ["100%", "92%", "70%"];
    return h("div", { className: "esq-linhas" }, larguras.map(function (l, i) { return h(Bloco, { key: i, largura: l }); }));
  }
  function Topo() {
    return h("div", { className: "esq-topo" },
      h(Bloco, { largura: "86px", altura: "22px", classe: "esq-pilula" }),
      h(Bloco, { largura: "min(360px, 70%)", altura: "36px" }),
      h(Linhas, { larguras: ["min(560px, 100%)", "min(420px, 80%)"] }));
  }

  /* Uma página de cada tipo, no formato aproximado da página de verdade */
  var PAGINAS = {
    rotina: function () {
      var periodo = function (i) {
        return h("div", { className: "esq-item", key: i },
          h(Circulo, { tamanho: "36px" }),
          h("div", { className: "esq-linhas" }, h(Bloco, { largura: "40%", altura: "16px" }), h(Bloco, { largura: "75%" })));
      };
      var dias = [];
      for (var d = 0; d < 35; d += 1) dias.push(h(Bloco, { key: d, altura: "38px", classe: "esq-dia" }));
      return [
        h(Topo, { key: "topo" }),
        h(Cartao, { key: "hoje" }, h(Bloco, { largura: "120px", altura: "20px" }), [0, 1, 2].map(periodo)),
        h(Cartao, { key: "cal" }, h(Bloco, { largura: "140px", altura: "20px" }), h("div", { className: "esq-calendario" }, dias)),
      ];
    },
    sono: function () {
      return [
        h(Topo, { key: "topo" }),
        h(Cartao, { key: "painel", classe: "esq-painel" },
          h(Circulo, { tamanho: "168px" }),
          h("div", { className: "esq-linhas" },
            h(Bloco, { largura: "60%", altura: "26px" }),
            h(Bloco, { largura: "85%" }),
            h("div", { className: "esq-grade-4" }, [0, 1, 2, 3].map(function (i) { return h(Bloco, { key: i, altura: "54px" }); })))),
        h("div", { className: "esq-duas", key: "forms" },
          h(Cartao, null, h(Bloco, { largura: "55%", altura: "20px" }), h(Linhas, { larguras: ["100%", "100%", "100%", "40%"] })),
          h(Cartao, null, h(Bloco, { largura: "50%", altura: "20px" }), h(Linhas, { larguras: ["100%", "100%", "100%", "100%", "60%"] }))),
      ];
    },
    ritual: function () {
      var passo = function (i) {
        return h("div", { className: "esq-item", key: i }, h(Bloco, { largura: "22px", altura: "22px", classe: "esq-quadrado" }), h(Bloco, { largura: (55 + (i * 7) % 30) + "%" }));
      };
      return [
        h(Topo, { key: "topo" }),
        h(Cartao, { key: "passos" }, h(Bloco, { largura: "150px", altura: "20px" }), [0, 1, 2, 3, 4, 5].map(passo)),
      ];
    },
    perfil: function () {
      return [
        h("div", { className: "esq-topo esq-topo-perfil", key: "topo" },
          h(Circulo, { tamanho: "64px" }),
          h("div", { className: "esq-linhas" }, h(Bloco, { largura: "min(280px, 70%)", altura: "30px" }), h(Bloco, { largura: "min(200px, 50%)" }))),
        h("div", { className: "esq-grade-3", key: "numeros" }, [0, 1, 2].map(function (i) {
          return h(Cartao, { key: i }, h(Bloco, { largura: "50%" }), h(Bloco, { largura: "35%", altura: "28px" }));
        })),
        h(Cartao, { key: "grafico" }, h(Bloco, { largura: "160px", altura: "20px" }),
          h("div", { className: "esq-barras" }, [62, 80, 45, 90, 70, 55, 85].map(function (a, i) {
            return h(Bloco, { key: i, altura: a + "%", classe: "esq-barra" });
          }))),
      ];
    },
  };

  function Esqueleto(props) {
    var montar = PAGINAS[props.tipo] || PAGINAS.rotina;
    return h("div", { className: "esqueleto esqueleto-" + props.tipo, "aria-hidden": "true" }, montar());
  }

  /* Monta um esqueleto em cada data-esqueleto; o pai ganha .com-esqueleto (o texto vira só para leitor de tela) */
  function montarTodos() {
    document.querySelectorAll("[data-esqueleto]").forEach(function (alvo) {
      if (alvo.dataset.montado) return;
      try {
        ReactDOM.createRoot(alvo).render(h(Esqueleto, { tipo: alvo.dataset.esqueleto }));
        alvo.dataset.montado = "1";
        if (alvo.parentElement) alvo.parentElement.classList.add("com-esqueleto");
      } catch (e) { /* sem esqueleto: fica o texto */ }
    });
  }

  window.RitmoEsqueleto = { montarTodos: montarTodos, versaoReact: React.version };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montarTodos);
  else montarTodos();
})();
