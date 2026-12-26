# Ritmo

Aplicação web para organizar a rotina e acompanhar o sono. A pessoa cadastra os compromissos do dia e diz quanto cada um cansa; o Ritmo calcula quanto ela precisa dormir e a que horas deitar. De manhã, o registro da noite mostra se o sono chegou ao recomendado e se o humor melhorou em relação à noite anterior.

O app funciona no navegador, pode ser instalado no celular ou no computador e abre sem internet depois do primeiro acesso.

[Abrir o Ritmo](https://devitalosilva.github.io/Ritmo/) · [Guia de uso](GUIA.md)

<p>
  <img src="screenshots/celular-rotina.png" width="190" alt="Minha rotina no celular, com os eventos do dia divididos por período">
  <img src="screenshots/celular-sono.png" width="190" alt="Página Sono no celular, com o relógio de 24 horas e a hora de deitar">
  <img src="screenshots/computador.png" width="520" alt="Página inicial do Ritmo no computador">
</p>

## Sumário

- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como os dados se ligam](#como-os-dados-se-ligam)
- [Cálculos](#cálculos)
- [Funcionamento sem internet](#funcionamento-sem-internet)
- [Interface](#interface)
- [Rodar no computador](#rodar-no-computador)
- [Limites dos cálculos](#limites-dos-cálculos)

## Tecnologias

| Camada | Tecnologia | Uso no projeto |
| --- | --- | --- |
| Marcação e estilo | HTML5 e CSS3 | Todas as páginas em um documento, tokens de cor, temas claro e escuro, layouts de celular e computador |
| Lógica | JavaScript, sem framework | Rotas, estado, telas, cálculos, sincronização e relatório |
| Carregamento | React 18 | Só o skeleton loader, com `React.createElement` e sem JSX |
| Back-end | Supabase | Autenticação e banco PostgreSQL |
| Banco | SQL e PL/pgSQL | Tabelas, validações e regras de acesso, versionadas em migrações |
| App instalável | Service Worker e Web App Manifest | Instalação e abertura sem internet |
| Gráficos | SVG | Relógio de 24 horas e gráfico de horas dormidas, sem biblioteca de gráficos |
| Áudio | Web Audio API | Sons da página Relaxar, sintetizados no navegador, sem arquivos de áudio |
| Publicação | GitHub Pages | Hospedagem e publicação a cada envio para o ramo principal |

O projeto não tem etapa de build. Os arquivos do repositório são os mesmos que o navegador recebe, e as bibliotecas e fontes ficam no próprio site.

## Arquitetura

```mermaid
flowchart TB
  PAGES["GitHub Pages"] -->|HTML, CSS e JS| SW
  subgraph NAV["Navegador"]
    SW["Service worker<br/>sw.js"] --> UI["Telas<br/>index.html e app.css"]
    UI -->|ação da pessoa| EST["Estado e cálculos<br/>app.js"]
    EST -->|redesenha| UI
    EST <--> DADOS["Camada de dados<br/>app.js"]
    DADOS <--> LOCAL[("Cópia local<br/>e fila de envio")]
  end
  DADOS <-->|HTTPS| SUPA[("Supabase<br/>autenticação e PostgreSQL")]
```

O Ritmo é uma página única com rotas por hash (`#inicio`, `#rotina`, `#sono`, `#ritual`, `#relaxar`, `#perfil` e `#configuracoes`). Quando o hash muda, `mostrarRota()` exibe a página correspondente e chama a função que a desenha.

Os dados carregados ficam em um objeto, `estado`: usuário, eventos, noites registradas e check-ins. Toda ação segue o mesmo caminho: a tela lê o formulário, a camada de dados grava, o `estado` é atualizado e a página é redesenhada. Os resultados dos cálculos não vão para o banco. O app os refaz a partir dos registros, então mudar um evento atualiza na hora o sono recomendado, a hora de deitar e o relatório.

A camada de dados tem mais de uma implementação com os mesmos métodos (`listarEventos`, `criarEvento`, `atualizarEvento`, `salvarRegistroSono` e outros): uma fala com o Supabase, outra acrescenta a cópia local e a fila de envio, e há uma versão de demonstração para rodar o projeto no próprio computador. As telas chamam os métodos sem saber qual delas está ativa.

Cada conta acessa somente os próprios dados. Essa regra é aplicada no banco, com Row Level Security, e não depende da interface.

## Estrutura de pastas

```text
.
├── index.html              páginas do site e do app
├── manifest.webmanifest    dados de instalação (nome, ícones, atalhos)
├── sw.js                   service worker: cache e abertura sem internet
├── css/
│   └── app.css             tokens, temas e componentes, em seções numeradas
├── js/
│   ├── tema.js             aplica o tema antes do primeiro desenho
│   ├── app.js              rotas, estado, dados, cálculos, telas e relatório
│   ├── esqueleto.js        skeleton loader em React
│   ├── idiomas.js          dicionário de inglês e espanhol
│   └── versao.js           número da versão, usado também no nome do cache
├── fonts/                  Comfortaa e Plus Jakarta Sans
├── icons/  screenshots/    ícones e capturas da instalação
├── vendor/                 React e cliente do Supabase
├── supabase/migrations/    estrutura do banco, em ordem de data
└── scripts/                verificação do código antes de publicar
```

## Como os dados se ligam

| Entidade | O que guarda |
| --- | --- |
| Perfil | Nome, tema, horário de acordar (um para todos os dias ou um por dia da semana) e lembretes |
| Evento | Nome, início, fim opcional, esforço (1 a 3), cor e frequência: diária, semanal, mensal ou dia único |
| Check-in do dia | Estresse, ansiedade e fadiga antes de dormir, passos do ritual, água, rotina mínima e dia de descanso |
| Noite | Hora de deitar e de acordar, tempo para adormecer, despertares, energia e humor ao acordar |

A data é o que une tudo. A noite é gravada com a data da manhã em que a pessoa acordou, enquanto os eventos e o check-in pertencem ao dia anterior. Para avaliar uma noite, o app junta o registro da data `D + 1` com os eventos e o check-in da data `D`:

```mermaid
flowchart LR
  EV["Eventos do dia D"] -->|carga| REC["Sono recomendado"]
  REC --> DEITAR["Hora de deitar"]
  AC["Horário de acordar<br/>em D + 1"] --> DEITAR
  REC --> DIF["Diferença para<br/>o recomendado"]
  NOITE["Noite registrada<br/>na manhã D + 1"] -->|sono estimado| DIF
  NOITE -->|humor ao acordar| RES["Resultado<br/>da noite"]
  CK["Check-in do dia D"] -->|tensão| RES
```

O check-in feito depois da meia-noite e antes das 5h conta para o dia anterior.

## Cálculos

As funções citadas ficam em `js/app.js`. Horários são convertidos para minutos a partir da meia-noite, e as contas que passam de um dia para o outro usam módulo 1440.

### Esforço do dia

`calcularSono()` soma a carga dos eventos que acontecem na data. Evento leve vale 1 ponto, médio vale 2 e pesado vale 3.

```text
carga         = leves × 1 + médios × 2 + pesados × 3
esforço médio = carga ÷ número de eventos
```

| Esforço médio | Classificação |
| --- | --- |
| Abaixo de 1,5 | Leve |
| De 1,5 a menos de 2,5 | Moderado |
| 2,5 ou mais | Intenso |

### Sono recomendado e hora de deitar

A base é de 7 horas. Cada evento acrescenta tempo conforme o esforço, até o limite de 9 horas:

```text
sono recomendado = mínimo(9h, 7h + leves × 5 min + médios × 10 min + pesados × 20 min)
hora de deitar   = hora de acordar no dia seguinte − sono recomendado − 15 min
```

Os 15 minutos são o tempo estimado para pegar no sono. O intervalo de 7 a 9 horas é o que a [National Sleep Foundation](https://www.thensf.org/sleep-duration) recomenda para adultos.

Com a hora de deitar definida, `eventoNaFaixa()` verifica se algum evento invade o horário de sono ou os 60 minutos do ritual noturno. A verificação também funciona para eventos que atravessam a meia-noite, como um plantão das 22:00 às 06:00.

### A pessoa dormiu bem?

O Ritmo não resume a noite em uma nota. Ele mostra a quantidade de sono, a eficiência e a percepção de quem dormiu.

```text
tempo na cama  = hora de acordar − hora de deitar
sono estimado  = tempo na cama − tempo para adormecer
eficiência (%) = sono estimado ÷ tempo na cama × 100
diferença      = sono estimado − sono recomendado para aquele dia
```

| Indicador | Leitura |
| --- | --- |
| Diferença | Zero ou mais: a noite atingiu o que a rotina pedia. Negativa: faltou sono |
| Sono estimado | O corte de 7 horas separa as noites nas comparações de humor |
| Eficiência | Quanto do tempo na cama foi de sono |
| Energia ao acordar | Informada pela pessoa, de 1 (muito baixa) a 5 (ótima) |

O número de despertares fica no histórico e no relatório, mas não é descontado do sono estimado, porque o app não sabe quanto cada um durou.

### Como está o humor da pessoa?

Antes de dormir, o check-in pede três notas de 1 (nenhum) a 5 (muito alto): estresse, ansiedade e fadiga mental. Ao acordar, a pessoa marca o humor de 1 (muito ruim) a 5 (muito bom).

Tensão alta é ruim e humor alto é bom, então as duas escalas apontam para lados opostos. Para comparar, `resultadoNoite()` inverte a tensão e a transforma em calma:

```text
tensão    = (estresse + ansiedade + fadiga) ÷ 3
calma     = 6 − tensão
resultado = humor ao acordar − calma ao deitar
```

| Resultado | Classificação | Significado |
| --- | --- | --- |
| +1 ou mais | Melhorou | Acordou melhor do que foi dormir |
| Entre −1 e +1 | Estável | Sem mudança relevante |
| −1 ou menos | Piorou | Acordou pior do que foi dormir |

O histórico cruza esses resultados com o sono. Ele compara o humor depois de noites com 7 horas ou mais e com menos de 7 horas, e conta em quantas noites de tensão alta (4 ou mais) a pessoa acordou com humor neutro ou melhor.

### Exemplo completo

Um dia com um evento leve, um médio e um pesado. A pessoa acorda às 07:00.

| Etapa | Conta | Resultado |
| --- | --- | --- |
| Carga | 1 + 2 + 3 | 6 pontos |
| Esforço médio | 6 ÷ 3 | 2,0 (moderado) |
| Sono recomendado | 7h + 5 + 10 + 20 min | 7h35 |
| Hora de deitar | 07:00 − 7h35 − 15 min | 23:10 |

Ela deitou às 23:30, levou 20 minutos para dormir e acordou às 07:00. No check-in, marcou estresse 4, ansiedade 3 e fadiga 5. De manhã, humor 4.

| Etapa | Conta | Resultado |
| --- | --- | --- |
| Tempo na cama | 23:30 às 07:00 | 7h30 |
| Sono estimado | 7h30 − 20 min | 7h10 |
| Eficiência | 430 ÷ 450 | 96% |
| Diferença | 7h10 − 7h35 | −25 min |
| Tensão | (4 + 3 + 5) ÷ 3 | 4,0 |
| Calma | 6 − 4 | 2,0 |
| Resultado da noite | 4 − 2 | +2,0 (melhorou) |

Faltaram 25 minutos para o recomendado, mas o humor subiu dois pontos.

### Tendências e sequência

As tendências mostram 7 ou 30 dias: média de sono, horário médio de deitar, energia média e percentual do ritual concluído. No horário médio, valores antes do meio-dia recebem 24 horas a mais. Assim, a média entre 23:00 e 01:00 dá meia-noite, e não meio-dia.

A sequência conta os dias seguidos com a noite registrada. Um dia de descanso planejado não soma, mas também não zera a contagem. Se o registro de hoje ainda não foi feito, a contagem parte de ontem.

O relatório reúne esses indicadores em uma página pronta para imprimir ou salvar em PDF e em um arquivo CSV.

### Calculadora da página inicial

É uma conta separada, para quem ainda não tem cadastro. Ela usa ciclos de 90 minutos: volta 5 ciclos (7h30) e 6 ciclos (9h) a partir da hora de acordar e desconta 15 minutos para adormecer. Para acordar às 07:00, sugere 23:15 e 21:45.

## Funcionamento sem internet

São dois mecanismos independentes. O service worker guarda os arquivos do site: página, scripts e estilos são buscados primeiro na rede e, sem conexão, vêm do cache; fontes, ícones e bibliotecas saem do cache e são atualizados em segundo plano. O número em `js/versao.js` dá nome ao cache, então cada versão nova descarta a anterior.

Os dados da conta passam por uma cópia local e uma fila:

```mermaid
sequenceDiagram
  participant P as Pessoa
  participant A as App
  participant F as Fila local
  participant S as Supabase
  P->>A: cria ou edita um evento
  alt com internet
    A->>S: grava
    S-->>A: evento salvo
  else sem internet
    A->>F: guarda a alteração
    A-->>P: mostra o evento na tela
    Note over A,S: a conexão volta
    A->>F: lê na ordem em que foi feita
    A->>S: envia cada alteração
    S-->>A: devolve a versão mais nova
  end
```

Alterações seguidas no mesmo item são juntadas antes do envio. Se dois aparelhos mudarem o mesmo registro, vale a última alteração enviada.

## Interface

- Os temas claro e escuro usam tokens CSS e podem seguir a preferência do aparelho.
- Até 768px de largura, o app usa barra inferior, botão de adicionar e formulários que sobem da base da tela. No computador, as páginas usam grades.
- O texto original é em português. Dentro do app, com login, dá para usar inglês ou espanhol: um `MutationObserver` traduz o que entra na tela a partir de um dicionário de frases e padrões.
- As cores de texto seguem o contraste mínimo do WCAG 2.1 AA, e a navegação funciona pelo teclado.
- As animações respeitam a preferência por menos movimento.

## Rodar no computador

Não há dependências para instalar. Sirva a pasta com qualquer servidor de arquivos estáticos:

```bash
npx serve .
```

Abra o endereço mostrado no terminal.

## Limites dos cálculos

Os resultados são estimativas feitas com o que a própria pessoa informa. O app não mede o sono por sensor. Os minutos por evento, os pontos de esforço e as faixas do resultado são parâmetros deste projeto e não vêm de um instrumento clínico. O Ritmo não faz diagnóstico e não substitui um profissional de saúde.

## Autor

Desenvolvido e mantido por Italo Silva ([@devitalosilva](https://github.com/devitalosilva)).
