# Ritmo · rotina e sono

Site estático (HTML, CSS e JavaScript puros, sem etapa de build) para organizar a rotina e acompanhar o sono. Login e dados ficam no Supabase. O site é publicado no GitHub Pages, pode ser instalado como app (PWA) e funciona sem internet depois do primeiro acesso.

Este arquivo explica como o código está organizado, para quem for dar manutenção. O guia de uso para quem usa o app está em [GUIA.md](GUIA.md).

## Arquivos

| Arquivo | O que tem |
| --- | --- |
| `index.html` | Todas as páginas: inicial, login e cadastro, Minha rotina, Sono, Ritual, Relaxar, Meu perfil e Configurações. Cada bloco começa com um comentário `PÁGINA:` ou `SEÇÃO:`. |
| `js/tema.js` | Roda antes do CSS: aplica o tema salvo, marca a sessão para a página não piscar e esconde o site se ele for aberto dentro de um iframe de outro endereço. |
| `js/app.js` | Todo o funcionamento: configuração, acesso ao banco, modo offline, telas, cálculos e relatório. Dividido em blocos com títulos em maiúsculas. |
| `js/idiomas.js` | Traduções para inglês e espanhol. |
| `js/esqueleto.js` | Skeleton loader em React: o formato de cada página enquanto a conta carrega. |
| `js/versao.js` | Número e data da versão. |
| `css/app.css` | Todo o visual. O topo tem um guia rápido e o arquivo é dividido em seções numeradas. |
| `vendor/supabase-js-2.117.3.js` | Biblioteca do Supabase servida pelo próprio site, com verificação de integridade (`integrity` no `<script>`). |
| `vendor/react-18.3.1.production.min.js`, `vendor/react-dom-18.3.1.production.min.js` | React 18 (licença MIT), também servido pelo próprio site e com `integrity`. Só o skeleton loader usa. |
| `vendor/LICENCAS.md` | Licenças das bibliotecas de `vendor/`. |
| `fonts/` | Fontes Comfortaa e Plus Jakarta Sans (`.woff2`) servidas pelo próprio site, com as licenças (`OFL-*.txt`). |
| `sw.js` | Service worker: cache dos arquivos do site para abrir sem internet. |
| `manifest.webmanifest`, `icons/`, `screenshots/` | Dados de instalação do app (nome, ícones, atalhos e capturas). |
| `supabase/migrations/` | Estrutura do banco, em ordem de data. |
| `scripts/verificar-segredos.sh` | Procura chaves secretas do Supabase no projeto. |
| `scripts/verificar-csp.sh` | Confere se a CSP está no lugar e se o HTML não tem script, estilo ou `onclick=` embutidos. |
| `scripts/preparar-publicacao.sh` | Monta a pasta `_site/` só com os arquivos públicos. |
| `.github/workflows/` | `verificar-segredos.yml` roda as verificações a cada push e pull request; `publicar.yml` publica no GitHub Pages se elas passarem. |
| `.github/dependabot.yml` | Atualizações das ações do GitHub. |
| `GUIA.md` | Guia de uso para quem usa o app. |

## Rodar no computador

Sirva a pasta com qualquer servidor estático, por exemplo:

```bash
npx serve .
```

Em `localhost`, no arquivo aberto direto ou numa pré-visualização, o site pode usar o **modo demonstração** (`DB_LOCAL`), que guarda tudo no navegador. No endereço oficial ele nunca liga (`podeUsarDemonstracao()`).

## Publicar

1. Troque o número e a data em `js/versao.js` (`MAIOR.MENOR.CORREÇÃO`). O número dá nome ao cache do app instalado, então sem trocá-lo quem instalou pode continuar com arquivos antigos. Ele também aparece em Configurações e num aviso na primeira abertura depois da atualização.
2. Rode as verificações:
   ```bash
   bash scripts/verificar-segredos.sh
   bash scripts/verificar-csp.sh
   ```
3. Envie para o ramo principal. O workflow **Publicar no GitHub Pages** roda as verificações de novo, monta `_site/` e publica. Se alguma falhar, nada vai ao ar.

O GitHub Pages precisa estar em *Settings > Pages > Source: GitHub Actions*.

As ações dos workflows ficam fixadas pelo commit exato, com a versão num comentário ao lado. Para atualizar, aceite o pull request do Dependabot ou troque o commit e o comentário juntos.

**Arquivo novo no site?** Acrescente em `PUBLICOS` (`scripts/preparar-publicacao.sh`) e, se ele precisar abrir sem internet, em `ARQUIVOS` (`sw.js`). O script de publicação falha se algum arquivo de `ARQUIVOS` não estiver publicado.

## Regras para editar

- **Nada de script ou estilo dentro do HTML.** A CSP (a `<meta>` logo depois do `charset`, no `<head>`) bloqueia `<script>` embutido, `<style>`, `onclick=` e `javascript:`. Comportamento vai em `js/app.js`, visual em `css/app.css`. O atributo `style="--var: ..."` é permitido e é usado para cores de eventos e barras.
- **Domínio novo** (API): libere na diretiva certa da CSP e rode `scripts/verificar-csp.sh`. Hoje o site só conversa com ele mesmo e com o Supabase do projeto. Fontes, estilos, scripts e imagens de terceiros não entram: eles mandariam o IP de quem visita para outra empresa, e o `verificar-csp.sh` falha se a CSP liberar um endereço externo para eles. Precisa de outra fonte ou biblioteca? Baixe o arquivo para `fonts/` ou `vendor/`.
- **Texto que vem do banco ou do usuário** entra na tela por `textContent` ou passa por `escaparHtml()`. Dados lidos do servidor ou do armazenamento local passam por `normalizarEvento`, `normalizarRegistro`, `normalizarCheckins`, `normalizarUsuario`, `lerCopia` e `lerFila` antes de serem usados.
- **Chaves do Supabase**: no site vai só a chave pública (`sb_publishable_...`). `chavePublica()` se recusa a iniciar com uma chave secreta ou `service_role`.
- **Cores e fontes** vêm dos tokens do `:root` em `css/app.css`. Usando os tokens, o tema escuro funciona sem regra extra. Texto precisa de contraste de 4,5:1 com o fundo (3:1 para contornos e ícones); o contorno de foco usa `--foco`, que vira pêssego nos painéis noturnos. O modo claro não usa branco puro: o fundo (`--bg`, `#E5EBEF`) e os cartões (`--surface`, `#EEF2F5`) são um cinza-azulado suave, para não cansar a vista. Só o relatório impresso continua branco, porque vai para o papel.
- **Acessibilidade**: botão só com ícone leva `aria-label`; botão com texto visível não leva `aria-label` (o nome falado precisa conter o que aparece). Tudo que é clicável precisa ser `button`, `a` ou campo de formulário, para funcionar pelo teclado.
- **Títulos** em português usam maiúscula só na primeira palavra.

## Como o código funciona

### Páginas e rotas

O site é uma página só, com rotas por `#`. `PAGINAS` lista as páginas (`<div id="view-NOME">`) e `mostrarRota()` mostra a página do endereço atual. `irPara()` troca de página pelo código.

- `#inicio` e as seções da página inicial são só para visitantes (`PAGINAS_SO_VISITANTES`). Com login, levam a Minha rotina.
- `#rotina`, `#sono`, `#ritual`, `#perfil` e `#configuracoes` exigem login. Começam com `hidden` no HTML e só aparecem depois que a sessão é confirmada no servidor (`auth.getUser()`).
- `#configuracoes/NOME` abre uma tela de Configurações (`dados`, `privacidade`, `relatorio`, `integracoes`, `lembretes`, `aparencia`, `idioma`, `problema`, `sugestao`, `feedback`, `termos`).
- `#ritual` não aparece nos menus: abre pelo botão **Iniciar ritual noturno**.

Para criar uma página: um `<div id="view-NOME" hidden>` no HTML, o nome em `PAGINAS` e, se for para o menu, um item em `NAV_LINKS`.

### Banco, modo offline e sessão

- `DB_CONFIG` (topo de `js/app.js`): endereço do Supabase, chave pública e `urlDoSite`, o endereço usado nos links de e-mail.
- `DB_SUPABASE`: acesso ao Supabase. `DB_LOCAL`: modo demonstração. `DB_OFFLINE`: envolve o Supabase com uma cópia local dos dados (`ritmo_copia_<id>`) e uma fila de alterações (`ritmo_fila_<id>`). `escolherBanco()` decide qual usar ao abrir.
- Sem internet, as alterações entram na fila e `sincronizar()` envia quando a conexão volta (evento `online`, ao voltar para a aba e a cada 30 s com fila pendente). Vale a última alteração enviada. Entrar, criar conta e excluir conta precisam de internet.
- `estado` guarda o usuário e os dados carregados. `definirUsuario()` carrega a conta e `atualizarTela()` redesenha.
- Login com fluxo PKCE. Tokens no endereço (`#access_token=...`) são recusados e apagados. O link de "Esqueci minha senha" volta com `?code=...` (ou `?token_hash=...&type=recovery`) e abre a tela de senha nova sem entrar na conta.

### Celular e computador

- **Modo app**: com login e tela de até 768px, o `<html>` recebe `data-app` (`atualizarModoApp()`; `appAtivo()` responde se está ligado). O CSS desse modo fica na seção 31 de `css/app.css`.
- **Partes que mudam de lugar**: o site move os elementos (não copia), então eles levam junto tudo o que já fazem.
  - `MUDANCAS_CONTA`: com login, em qualquer tela, partes de Meu perfil vão para Configurações (marca `data-movido`).
  - `MUDANCAS_CELULAR`: só no modo app, o check-in emocional e o registro rápido saem da página Sono e vão para as folhas do botão + (marca `data-movido-celular`).
  - Ao sair da conta, girar a tela ou mudar o tamanho da janela, cada parte volta ao lugar de origem.
- **Folhas do +** (celular): `FOLHAS` diz o que cada opção abre; `abrirFolha()` e `fecharFolha()` cuidam do resto. No computador, as mesmas opções levam ao cartão da página Sono.
- **Menu da conta** (`#app-gaveta`): no celular abre pelo avatar, entrando pela esquerda; no computador, pelo botão da conta, entrando pela direita. Seção 32 do CSS.
- **Calendário**: fica em Minha rotina nas duas telas. No celular, logo abaixo dos eventos do dia (é a ordem do HTML).
- **Grades do computador** (seção 35 do CSS): Minha rotina mostra o dia no topo, o formulário e a lista de eventos lado a lado (a lista rola por dentro) e o calendário embaixo. Sono mostra a chamada do ritual no topo; embaixo, check-in emocional e horário de acordar à esquerda e registro rápido à direita.

### Skeleton loader (React)

Enquanto a sessão é conferida, cada página privada mostra um esqueleto no formato dela em vez de só "Carregando…".

- Os pontos de montagem são os elementos com `data-esqueleto="rotina | sono | ritual | perfil"` em `index.html`, dentro dos blocos `#...-carregando`. Quem decide quando esconder continua sendo o `js/app.js` (`estado.pronto`).
- Quem tem sessão salva e abre a página inicial vê o esqueleto da rotina (`.carregando-inicio`) até a sessão ser conferida.
- Os componentes ficam em `js/esqueleto.js` e usam `React.createElement`. Não há JSX nem build: JSX precisaria de um compilador rodando no navegador, e a CSP bloqueia isso.
- Sem React (arquivo bloqueado ou erro), aparece só o texto "Carregando…", e o site funciona igual.
- O estilo fica na seção 37 do CSS. Para quem pede menos movimento no aparelho, o brilho é desligado.
- Para trocar a versão do React, substitua os dois arquivos de `vendor/`, gere o `integrity` de novo (veja o comentário no `index.html`) e atualize `ARQUIVOS` em `sw.js`.

### Cookies essenciais

O site só grava cookies para a segurança da conta. `COOKIES_ESSENCIAIS` e `cookiesEssenciais` (`js/app.js`) cuidam disso:

| Cookie | Para que serve | Validade |
| --- | --- | --- |
| `ritmo_seg_tentativas` | Senhas erradas e espera do login e da exclusão da conta | 24 h depois da última falha |
| `ritmo_seg_recuperacao` | Espera entre dois pedidos de link de senha nova | 60 s |
| `ritmo_cookies` | Lembra que o aviso de cookies já foi visto | 1 ano |

- Todos são do próprio site, valem só no caminho do Ritmo (`Path`), usam `SameSite=Strict` e, em HTTPS, `Secure`. Não guardam dados pessoais nem a sessão de login.
- A sessão de login continua no armazenamento local, com o serviço de login. Um cookie criado pelo JavaScript não seria mais protegido que isso, e ainda iria junto em todo pedido ao servidor do GitHub Pages.
- Se o navegador bloquear cookies, os mesmos valores ficam no armazenamento local (chaves `cookie_...`), com a mesma validade.
- O aviso de cookies (`#aviso-cookies`) aparece até a pessoa tocar em Entendi. O botão Detalhes dos cookies abre a política na seção de cookies.
- Cookie novo? Acrescente em `COOKIES_ESSENCIAIS`, no comentário do bloco e na seção "Cookies e dados no aparelho" da política.

### Cálculo do sono

`calcularSono()` usa `SONO_CONFIG`: parte de 7h e soma 5 min por evento leve, 10 por médio e 20 por pesado, dentro da faixa de 7h a 9h. A hora de deitar soma 15 min para pegar no sono e usa o horário de acordar do dia seguinte (`horaAcordarEm()`, `deitarDaNoite()`). `eventoNaFaixa()` avisa quando um evento, do início ao fim, cai no horário de sono ou do ritual.

### Traduções

As telas são escritas em português. `js/idiomas.js` tem duas listas:

- `textos`: `["português", "english", "español"]`, com o texto exato que aparece na tela;
- `padroes`: expressões regulares para frases com números, horários e datas (`$1`, `$2` repetem os trechos capturados).

Um observador traduz tudo o que aparece depois (avisos, calendário, listas). O idioma vale só com login; a página inicial e o login ficam em português. O que a pessoa escreve não é traduzido.

**Mudou ou criou um texto?** Atualize a linha correspondente em `textos` (a chave é o português exato). Sem isso, o texto aparece em português nos outros idiomas.

### Onde mexer

| Para mudar | Procure |
| --- | --- |
| Nome do site e menu | `CONFIG`, `NAV_LINKS` |
| Frequência dos eventos e calendário | `FREQUENCIAS`, `ocorreEm()`, `descreverDias()`, `descreverMensal()`, `renderizarCalendario()` |
| Rotina mínima | `AGUA_META_COPOS`, `SONO_MINIMO_MINUTOS`, `RITUAL_PASSOS` (`essencial: true`) |
| Ritual | `RITUAL_MINUTOS`, `RITUAL_PASSOS` (não troque ids já usados), `renderizarPaginaRitual()` |
| Check-in emocional | `ESCALAS_EMOCIONAIS`, `NIVEIS_TENSAO`, `NIVEIS_HUMOR`, `resultadoNoite()`, `renderizarHistoricoEmocional()` |
| Sequência, tendências e histórico | `renderizarNoites()`, `calcularSequencia()`, `MARCOS_SEQUENCIA` |
| Relatório (PDF e CSV) | `linhasRelatorio()`, `resumoRelatorio()`, `htmlRelatorio()`, `gerarCsv()` |
| Relaxar | `SONS`, `MISTURAS`, `MAX_SONS`, `TECNICAS_RESPIRACAO` |
| Dicas de descanso | `DICAS` |
| Instalação no celular | `PASSOS_INSTALACAO`, `iniciarInstalacao()`, `sw.js` |
| Senha | `avaliarSenha()`, `SENHAS_COMUNS`, `iniciarMudarSenha()`, `iniciarRecuperacaoSenha()` |
| Feedback | `iniciarFeedback()`, `limparMensagem()` |
| Página inicial | `iniciarLanding()`, `FRASES_MARQUEE`, seção 22 do CSS |
| Integrações | `INTEGRACOES` |

## Banco de dados (Supabase)

Rode os arquivos de `supabase/migrations/` em ordem para recriar o banco. Para usar outro projeto, troque `url` e `chave` em `DB_CONFIG`.

| Tabela | Guarda |
| --- | --- |
| `perfis` | Nome, tema, hora de acordar (`hora_acordar` e `acordar_semana`, 7 horários de domingo a sábado) e lembretes. Criada por gatilho junto com o usuário. |
| `eventos` | Nome, início e fim (`horario_fim`, opcional; antes do início = termina no dia seguinte), esforço 1 a 3, cor, frequência (`diaria`, `semanal`, `mensal`, `unica`), dias e semanas, `essencial`. |
| `registros_sono` | Uma noite por data: deitar, acordar, latência, despertares, energia e humor. `origem` e `id_externo` ficam reservados para integrações. |
| `checkins_diarios` | Um dia por data: ritual, rotina mínima, dia de descanso, água e o check-in da noite (estresse, ansiedade e fadiga, os três juntos ou nenhum). |
| `integracoes` | Reservada para conexões futuras com apps de saúde. |
| `feedbacks` | Mensagens de Relatar problema, Sugerir funcionalidade e Feedback geral. O site só insere; a leitura é pelo painel do Supabase. Cada conta manda no máximo 5 por dia e 30 a cada 30 dias. |

Como as permissões funcionam:

- RLS em todas as tabelas: cada pessoa só lê e altera o que é dela (`auth.uid()`).
- Acesso negado por padrão. Tabela, função ou sequência nova precisa de `GRANT` e política RLS explícitos, senão o site não consegue usar.
- `GRANT` por coluna: só as colunas editáveis aceitam `INSERT` e `UPDATE`. `id`, `usuario_id` (preenchido por `default auth.uid()`) e `criado_em` ficam travados. Coluna nova que o site grava precisa entrar no `GRANT`.
- Validações no banco: faixas de valores, tamanhos, formato da cor (`#RRGGBB`), nomes sem `<`, `>` ou caracteres de controle e regras de coerência entre colunas. Gatilhos limitam a quantidade de linhas por conta e pegam uma trava da conta antes de contar (`pg_advisory_xact_lock`), para o limite valer mesmo com pedidos simultâneos. Gatilho novo com contagem deve fazer o mesmo. Erro `23514` é uma dessas regras; `42501` é falta de permissão.
- `excluir_minha_conta()` é a única função chamável pela API. Ela apaga a própria conta (o resto sai em cascata) e exige senha digitada há menos de 10 minutos, conferida no token. O aviso do Security Advisor sobre essa função é esperado.

A autorização dos dados de saúde não fica numa tabela: vai nos metadados da conta (`raw_user_meta_data` em `auth.users`), como `consentimento_saude` (data e hora), `termos_versao` e `politica_versao`.

No painel do Supabase, *Authentication > URL Configuration* precisa ter o mesmo endereço de `DB_CONFIG.urlDoSite` em *Site URL* e *Redirect URLs*. O e-mail de senha nova depende de um SMTP próprio configurado em *Authentication > Emails*.

## Política de privacidade, Termos de uso e autorização

Os textos ficam em `index.html`: a política em Configurações > Privacidade (`#politica-privacidade`), acima de Mudar senha e Excluir conta, e os termos em Configurações > Termos de uso (`#termos-uso`). Os estilos ficam nas seções 36 e 38 de `css/app.css` e as traduções em `js/idiomas.js`.

Os links com `data-abrir-politica` ou `data-abrir-termos` (Criar conta, rodapé, aviso de cookies e janela de autorização) abrem o texto numa janela por cima da tela (`#politica-dialog`), com ou sem login. O texto não é copiado: `abrirPolitica()` leva o artigo para a janela e devolve ao fechar. O valor do atributo abre direto numa seção (`data-abrir-politica="cookies"` abre `#politica-cookies`).

Ao mudar algo relevante, troque a data em `POLITICA_PRIVACIDADE` ou `TERMOS_USO` (`js/app.js`). Quem já usa o app recebe um aviso na próxima abertura (`avisarPolitica()`), e o item Privacidade fica com um ponto até a pessoa abrir a tela (`marcarPoliticaVista()`). As datas mostradas no topo saem dessas constantes.

**Autorização dos dados de saúde** (LGPD, art. 11): sono, humor e emoções são dados sensíveis e só podem ser guardados com uma autorização específica e em destaque.

- No Criar conta, a caixa `#criar-saude` começa desmarcada e é obrigatória. `registroDeAutorizacao()` manda junto no cadastro a data e hora e as versões dos termos e da política.
- Quem criou a conta antes disso vê a janela `#consentimento-dialog` uma vez a cada abertura do app até autorizar (`pedirAutorizacaoSaude()`); o registro vai por `DB.registrarConsentimento()`.
- Para recusar ou revogar, a pessoa exclui a conta em Configurações > Privacidade.

Se o site passar a coletar um dado novo, usar um serviço novo ou mudar o tempo de guarda, a política precisa ser atualizada junto. Só peça o que alguma função usa: dado sem uso (como eram o celular e o sexo) não entra no cadastro.

## Lembretes e integrações

- Os lembretes do navegador funcionam com o site aberto numa aba. As preferências de e-mail, WhatsApp e Telegram já ficam no banco (`lembrete_ritual`, `lembrete_diario`, `hora_lembrete_diario`, `canais_lembrete`), mas o envio ainda não existe. O caminho previsto é uma Edge Function agendada.
- Integrações com apps de saúde: o login OAuth e os tokens devem ficar numa Edge Function, nunca no navegador. As noites importadas entram em `registros_sono` com `origem` e `id_externo`.

## Textos

Os textos falam com "você", em frases curtas e palavras do dia a dia. Erros dizem o que aconteceu e o que fazer ("Não deu para salvar agora. Tente de novo em instantes."). Evite frases de efeito, exageros e travessões. Cada seção da página inicial termina com uma frase que leva à próxima (`.ponte`), e cada página do app termina sugerindo o próximo passo (`.ponte-pagina`).
