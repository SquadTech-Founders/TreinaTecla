# Frontend · TreinaTecla

Vue 3 (Composition API, `<script setup>`) + TypeScript + Vite + Pinia + Vue Router.
Testes com Vitest. Lint com ESLint + Oxlint. Formatação com Prettier.

Criado com `npx create-vue@3.24.0 frontend --ts --router --pinia --vitest --eslint --prettier --bare`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (só na primeira vez ou quando o `package.json` mudar) |
| `npm run dev` | Sobe o servidor de desenvolvimento em http://localhost:5173 |
| `npx vitest run` | Roda os testes uma vez |
| `npm run test:unit` | Roda os testes em modo observação (aperte `q` para sair) |
| `npm run build` | Checa os tipos (vue-tsc) e gera a versão de produção em `dist/` |
| `npm run lint` | Procura problemas no código (Oxlint + ESLint) e corrige o que der |
| `npm run format` | Formata o código de `src/` com o Prettier |

## Pastas de `src/`

| Pasta | O que tem |
|---|---|
| `motor/` | O motor de digitação: as regras do curso em TypeScript puro (ver o `README.md` da raiz) |
| `teclado/` | O teclado ABNT2: desenho das teclas (`abnt2.ts`), o dedo de cada uma (`dedos.ts`), acentos (`acentos.ts`), se há teclado físico (`fisico.ts`) e a regra da checagem do layout (`checagem.ts`) |
| `curso/` | O conteúdo do curso, fora do motor: `modulo0.ts` (as teclas e a ordem do "Testa a casa"), `aula.ts` (o roteiro da aula de cada módulo), `modulos.ts` (a situação de cada módulo na Jornada, em qual o aluno treina e o módulo pedido no endereço), `motivos.ts` (o que faltou no teste, em português), `numeros.ts` (os números ao vivo e os do teste, cada um com a meta), `recuperacao.ts` (o nome da recuperação e onde cada parte acaba), `formatosDeTreino.ts` (os 6 formatos: quais dá para fazer, o sorteio e o texto de cada um), `mapa.ts` (o nome, a cor e a dica de cada estado do mapa de calor), `meta.ts` (os textos da meta do dia e do embalo), `evolucao.ts` (quais sessões entram na tela Progresso, o começo de cada módulo e os textos), `missoes.ts` (as 6 missões fora do app, a conta das semanas e os textos), `dias.ts` (o que a tela diz nos módulos que pedem dias diferentes), `revisao.ts` (os carimbos e a data das revisões) e `vocabulario.ts` (o bit de cada tecla e as palavras que o aluno já pode digitar, pela máscara: RN01) |
| `jogos/` | O motor de jogos: `tipos.ts` (o contrato de todo jogo), `partida.ts` (a partida, tecla por tecla), `cacaLetras.ts` (as regras do Caça às letras e os seus 8 modos), `chuva.ts` (as da Chuva de palavras e os seus 10), `torre.ts` (as da Torre de precisão e os seus 12), `pontos.ts` (quanto vale cada tecla, igual em todos), `catalogo.ts` (os cartões da tela Jogos, os modos e o recorde) e `sugestao.ts` (a tecla rara que ficou para trás) |
| `progresso/` | O formato do progresso salvo no navegador (`formato.ts`): a versão, a conferência do que vem do `localStorage`, a conversão das versões antigas e o resumo de cada sessão. Juntar dois progressos (`juntar.ts`), montar o que falta mandar para a conta (`envio.ts`) e entender o que chega dela (`chegada.ts`) |
| `som/` | `sintetizador.ts`: o som de tecla, o de erro e o da batida do metrônomo, feitos na hora com Web Audio |
| `assets/` | `identidade.css` (a identidade visual inteira: cores, fontes, raios), `base.css` (estilos globais e a regra de reduzir animações) e o logo da SquadTech |
| `api/` | Funções que chamam o backend: `etapas.ts` (`GET /api/etapas`), `vocabulario.ts` (`GET /api/vocabulario`), `conta.ts` (cadastro, login e senha, em `/api/auth`, e o nome, em `/api/me`) e `progresso.ts` (`/api/progresso`: mandar, buscar e apagar) |
| `components/base/` | Peças genéricas reaproveitadas nas telas: `BotaoAcao`, `CaixaAviso`, `CampoTexto` e `CampoMarcar` (rótulo, campo ou caixinha, dica e erro), `GrupoOpcoes` (uma escolha entre poucos botões), `RecadoErro` (o erro que não é de um campo só), `CarimbosDias` (os dias que o módulo pede e os degraus da escada de revisões), `ChuvaDeConfete` (as festas) |
| `components/layout/` | A moldura das telas: `CabecalhoApp`, `RodapeApp`, `LogoTreinaTecla`, `BotaoTema` e `MenuConta` (o círculo de quem está logado) |
| `components/treino/` | A área de treino: `AreaTreino`, o desenho do texto (`LinhaCorrida`, `PalavraEmFoco` e `MemoriaDosDedos`, com `letras.ts` e `letras.css` em comum), `EscolhaFormato`, `EscolhaAlvo` (o dedo ou a mão do Dedo mestre), `MetronomoDoRitmo`, `CabecalhoTreino`, `ResumoRodada` e `ResumoFoco` (o fim do treino de uma tecla só). `RecadoTecla` (o que saiu errado) e `CaixaPausa` também são dos jogos |
| `components/resultado/` | `ResultadoTeste` e `ResultadoRevisao` (com o `resultado.css` em comum), `TeclaPorTecla` (também no fim do treino) e `PerguntaDedo` |
| `components/aula/` | `TeclaNova` (a apresentação de uma tecla) e `PassosDoModulo` (o topo da aula) |
| `components/jornada/` | `CartaoModulo`: um módulo na Jornada. `CartaoRevisao`: a escada de revisões, no topo. `CartaoLevar`: "Esses treinos são seus?". `FaixaProgresso`: onde o progresso está. `EsperaDaConta`: o computador novo, enquanto o progresso não chega |
| `components/meta/` | `CartaoMeta` (a meta de hoje, na Jornada) e `FestaDaMeta` (no fim da sessão que bateu a meta) |
| `components/missoes/` | `CartaoMissao`, `PerguntaMissao` (em quantos dias conseguiu) e `AvisoMissao` (o cartão da Jornada) |
| `components/jogos/` | `EscolhaDoModo` (um cartão por modo, com o recorde), `AreaJogo` (captura, relógio, placar e recado, igual para todos), `CacaLetras`, `ChuvaPalavras` e `TorrePrecisao` (o desenho de cada jogo), `CapaDoJogo` (o desenho do cartão) e `ResumoJogo` |
| `components/mapa/` | `CartaoTecla` (os detalhes da tecla escolhida) e `SimboloEstado` (o símbolo de cada estado) |
| `components/progresso/` | `GraficoPorDia` (com a configuração do Chart.js em `grafico.ts`), `CartaoNumero`, `QuadroDeDias` e `CaminhoDosModulos` |
| `components/teclado/` | `AjudaVisual` (o que aparece em cada nível de ajuda), `TecladoVirtual` (o desenho: neutro, na cor dos dedos ou na dos estados), `MaoDesenhada` e `EscolhaMaos` (onde as mãos ficam) |
| `components/conta/` | `FormularioConta`: entrar e criar conta. `ConfereEmail`: o que aparece depois de pedir o link. `ContinuarConectado`: a caixinha. `CartaoConta`: a moldura das telas com um cartão só. `AvisoDoLink`: o link do e-mail não vale mais |
| `components/configuracoes/` | `PerfilConta` (quem está usando o app), `MudarNome`, `MudarSenha`, `EscolhaSom`, `EscolhaAcessibilidade`, `ApagarProgresso` e `CartaoConfig` (a moldura de cada assunto) |
| `components/sobre/` | `ListaCreditos`: uma parte dos créditos, com o texto de cada licença, baixado só quando a pessoa abre |
| `components/modulo0/` | `TesteDaCasa`: a parte 3 do Módulo 0 (acende uma tecla, a pessoa aperta) |
| `components/` | `AvisoApi`: o aviso de API fora do ar |
| `composables/` | Lógica reaproveitável com Vue: `useCapturaTeclas` (teclado → caracteres com tempo), `useRecado` (o que dizer quando sai a tecla errada), `useCronometro` (o relógio dos jogos, que para na pausa), `useSequenciaNaTela` (os segundos em que a sequência da Memória aparece), `useMetronomo` (a batida do Ritmo), `useCurso` (busca os módulos e o vocabulário), `useModulos` (só os módulos, para as telas de consulta), `useRarasAtrasadas` (as teclas raras que ficaram para trás, para sugerir o jogo), `useProximoPasso` (o que vem depois de um treino ou de uma recuperação), `useLinkDoEmail` (as telas que abrem pelo link de um e-mail), `useMissoes` (a missão da semana), `useEmbalo` (o embalo de hoje; no mesmo arquivo, `useHoje`, o dia do aluno) e `useAgora` (a hora, atualizada quando a pessoa volta para a aba) |
| `views/` | Uma tela por rota. O `teste.css` é a moldura em comum do teste e da revisão |
| `router/` | As rotas (`index.ts`) e para onde voltar depois de um desvio (`depois.ts`) |
| `stores/` | Estado compartilhado com Pinia: `tema.ts`, `texto.ts` (o tamanho do texto no treino), `som.ts`, `acessibilidade.ts` (as quatro opções, que viram atributos da `<html>`), `teclado.ts` (se há teclado físico e o layout descoberto na checagem), `maos.ts` (onde mostrar as mãos), `treino.ts` (quem escolhe o formato e o metrônomo), `conta.ts` (quem está logado, e o token dos pedidos), `envio.ts` (manda o progresso para a conta, busca o que foi feito em outro computador e apaga) e `progresso.ts` (o progresso do aluno, salvo neste navegador, uma gaveta por conta: papo reto, Módulo 0, aulas, estado do motor e o resumo de cada sessão). O `navegador.ts` não é store: lê e salva uma escolha no `localStorage` |
| `creditos.ts` | O que não é nosso e vai para o navegador: autor, licença e para que serve (página Sobre) |
| `legal.ts` | A versão dos termos, o responsável, o e-mail de contato e o link da SquadTech |
| `formatos.ts` | Como os números aparecem na tela (precisão, travadas, PPM, tempo, milissegundos, prazo, horas, dia) e a inicial do nome |

Os testes ficam numa pasta `__tests__/` ao lado do que eles testam.

## Rotas

| Endereço | Tela | Cabeçalho |
|---|---|---|
| `/` | Página inicial | público, com "Entrar" |
| `/entrar` | Entrar ou criar conta, e o "Confere seu e-mail"; com `?aba=criar`, abre em "Criar conta"; quem já está logado vai para a Jornada | público |
| `/terminar-conta` | Escolher nome e senha. Abre pelo link do e-mail, com o código depois do `#` | público |
| `/esqueci-senha` | Esqueci minha senha: pedir o link por e-mail | público |
| `/nova-senha` | Criar a senha nova. Abre pelo link do e-mail, com o código depois do `#` | público |
| `/checar-teclado` | Checagem do teclado ABNT2 (passo 1 do onboarding) | público, com "Passo 1 de 2" |
| `/papo-reto` | Papo reto antes de começar: a curva de adaptação (passo 2) | público, com "Passo 2 de 2" |
| `/sem-teclado` | Aviso "Opa, cadê o teclado?" (no celular, no lugar da checagem e do treino) | público |
| `/jornada` | Jornada: o Módulo 0, os módulos do curso e o próximo passo do aluno | com o menu do app |
| `/modulo-0` | Módulo 0 · Posicionamento das mãos (três partes, sem nota) | próprio, sem menu |
| `/aula` | Aula do módulo da vez; com `?modulo=1`, revê a de um já dominado | próprio, sem menu |
| `/treino` | Treino do módulo da vez, nos 6 formatos que se revezam; com `?modulo=1`, treina de novo um já dominado | próprio, sem menu |
| `/foco` | Treino de uma tecla só, com `?tecla=k`; sem uma tecla já ensinada, vai para o mapa de calor | próprio, sem menu |
| `/recuperacao` | Recuperação de quem reprovou: treino curto, só com as teclas fracas; sem nenhuma, vai para o treino | próprio, sem menu |
| `/teste` | Teste de conclusão do módulo: o único que aprova | próprio, sem menu |
| `/revisao` | Revisão de um módulo dominado; sem nenhuma vencida, volta para a Jornada | próprio, sem menu |
| `/configuracoes` | Configurações e perfil: tema, texto, sons, teclado, nome, senha, apagar o progresso e excluir a conta | com o menu do app |
| `/mapa-de-calor` | Mapa de calor: cada tecla na cor do estado dela; com `?tecla=k`, abre com o K escolhido | com o menu do app |
| `/progresso` | Progresso: os gráficos por dia, os cartões e o quadro de dias treinados | com o menu do app |
| `/jogos` | Jogos: um cartão por jogo e a sugestão de hoje | com o menu do app |
| `/jogos/caca-letras` | A escolha do modo do Caça às letras e, com `?modo=`, a partida; sem nenhuma aula feita, vai para a tela Jogos | próprio, sem menu |
| `/jogos/chuva-palavras` | O mesmo, para a Chuva de palavras | próprio, sem menu |
| `/jogos/torre-precisao` | O mesmo, para a Torre de precisão | próprio, sem menu |
| `/missoes` | Missões fora do app: a da semana, como foi e as anteriores; antes do Módulo 5 dominado, um exemplo trancado | com o menu do app |
| `/privacidade` | Política de privacidade | público |
| `/termos` | Termos de uso | público |
| `/sobre` | Sobre: quem faz o TreinaTecla e os créditos, com o texto das licenças | público |
| qualquer outro | Página não encontrada | público |

Logado, o círculo com a inicial da pessoa toma o lugar do "Entrar" e do atalho de Configurações, em
todas as telas com o cabeçalho público ou do app.

Instruções completas do projeto: veja o `README.md` na raiz do repositório.
