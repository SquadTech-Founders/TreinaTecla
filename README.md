# TreinaTecla

[![CI](https://github.com/SquadTech-Founders/TreinaTecla/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/SquadTech-Founders/TreinaTecla/actions/workflows/ci.yml)

Aprenda a digitar com os dez dedos, do zero à automatização.
Somente português do Brasil. Somente computador e notebook com teclado físico ABNT2.

Um produto **SquadTech Founders**: a SquadTech é a empresa, e o Founders é o grupo responsável pelo TreinaTecla.

**Situação:** em desenvolvimento · Marco **M0 — Fundação** concluído: histórias **H01**
(repositório), **H02** (banco de dados), **H02b** (primeiro endpoint: `GET /api/etapas`),
**H03** (layout base, rotas e tema claro/escuro) e **H04** (CI no GitHub Actions).
**M1 — Primeira demo:** concluído, com a **H05** (motor de digitação em TypeScript), a
**H06** (área de treino), a **H07** (acentos e checagem do teclado ABNT2), a **H08**
(teclado colorido por dedo, mãos e ajuda visual), a **H09** (aviso de teclado físico
ausente), a **H11** (Módulo 0 e "Papo reto antes de começar"), a **H10** (vocabulário
de palavras reais e `GET /api/vocabulario`), a **H17** (progresso salvo no navegador), a
**H12a** (módulo 1 do começo ao fim: aula, treino e teste, mais a Jornada) e a **H13** (tela
de resultado).
**M2 — Linha central:** todas as histórias prontas: a **H12b** (módulos 2 a 5: aula, treino e
teste, até fechar a linha central), a **H35** (cota mínima por tecla no treino e no teste), a
**H14** (avanço de módulo: X testes em Y dias diferentes), a **H15** (revisões espaçadas e
manutenção) e a **H16** (recuperação depois de reprovar).
**M3 — Contas:** todas as histórias prontas: a **H18** (cadastro e login), a **H33** ("Esqueci minha senha", com
link por e-mail), a **H33b** (a conta só nasce depois de confirmar o e-mail), a **H19** (o progresso
sobe para a conta, inclusive o que foi feito antes dela), a **H20** (o mesmo progresso em outro
computador) e a **H34** (configurações e perfil, com apagar o progresso).
**M4 — Visualização:** todas as histórias prontas: a **H21** (mapa de calor e treino de uma tecla só), a **H36**
(meta mínima diária e embalo) e a **H22** (progresso, com os gráficos por dia).
**M5 — Engajamento:** todas as histórias prontas: a **H23** (motor de jogos e a tela Jogos), a **H24** (Caça às letras
completo: 8 modos, o anel de tempo e a sugestão de hoje), a **H25** (Chuva de palavras, com 10 modos), a
**H26** (Torre de precisão, com 12 modos), a **H27** (os 6 formatos de treino que se revezam) e a **H28**
(missões fora do app).
**M6 — Beta:** em andamento. Prontas a **H29** (política de privacidade, termos de uso e excluir a conta), a
**H37** (página Sobre, com os créditos) e a **H30** (acessibilidade).

---

## Como o projeto está organizado

```
TreinaTecla/
├─ frontend/            Vue 3 + TypeScript + Vite (o motor de digitação roda aqui, no navegador)
│  └─ src/
│     ├─ motor/         O motor de digitação: regras do curso em TypeScript puro (sem tela, sem rede)
│     ├─ teclado/       O teclado ABNT2: desenho das teclas, dedo de cada uma, acentos, se há teclado físico e o layout
│     ├─ curso/         O roteiro das aulas, a situação de cada módulo, os números e os textos do resultado e o filtro do vocabulário
│     ├─ jogos/         O motor de jogos: o contrato, a partida, os modos de cada jogo, o recorde e a sugestão de hoje
│     ├─ progresso/     O formato do progresso salvo no navegador, juntar dois progressos, o que vai para a conta e o que chega dela
│     ├─ som/           Os barulhinhos do treino, feitos na hora pelo navegador (sem arquivo de som)
│     ├─ assets/        identidade.css (cores, fontes, raios), base.css e o logo da SquadTech
│     ├─ api/           Funções que chamam a API (etapas.ts → GET /api/etapas, vocabulario.ts → GET /api/vocabulario,
│     │                 conta.ts → /api/auth e /api/me, progresso.ts → /api/progresso)
│     ├─ composables/   useCapturaTeclas.ts (teclado em caracteres com tempo), useCurso.ts (busca módulos e vocabulário),
│     │                 useProximoPasso.ts (o que vem depois de um treino) e useLinkDoEmail.ts (as telas que abrem por link)
│     ├─ components/    base/ (botão, caixa de aviso), layout/ (cabeçalho, rodapé, logo, tema),
│     │                 treino/ (área de treino, o desenho de cada formato, cabeçalho e resumo da rodada),
│     │                 resultado/ (o resultado do teste, tecla por tecla e a pergunta do dedo),
│     │                 aula/ (tecla nova e os passos do módulo), jornada/ (o cartão de cada módulo, onde o progresso está, a espera da conta),
│     │                 teclado/ (teclado colorido, mãos e a ajuda visual que vai sumindo),
│     │                 modulo0/ (o "Testa a casa"), conta/ (o formulário de entrar e criar conta, o "Confere seu e-mail", o link vencido),
│     │                 missoes/ (a missão da semana, a pergunta de como foi e o cartão da Jornada),
│     │                 progresso/ (os gráficos por dia, os cartões e o quadro de dias treinados),
│     │                 jogos/ (a escolha do modo, a área do jogo, o desenho de cada um e o resumo da partida),
│     │                 configuracoes/ (o perfil, mudar nome e senha, os sons e apagar o progresso)
│     ├─ views/         Uma tela por rota (Início, Entrar, Checagem, Papo reto, Módulo 0, Jornada, Aula, Treino, Teste...)
│     ├─ router/        As rotas do app (e quem pode abrir o treino: teclado físico e checagem)
│     └─ stores/        Estado compartilhado (Pinia): o progresso do aluno, o que vai para a conta e o que chega dela, quem está logado, o tema, o som, o tamanho do texto, o layout do teclado, a posição das mãos e como a pessoa gosta de treinar
├─ backend/             API REST em Java 21 + Spring Boot 4.2 (contas, curso, sessões)
│  ├─ src/main/java/br/com/squadtech_founders/treinatecla/
│  │  ├─ curso/         Módulo "curso": catálogo de módulos e vocabulário
│  │  ├─ conta/         Módulo "conta": cadastro, login, senha e quem está conectado
│  │  ├─ treino/        Módulo "treino": o progresso guardado na conta
│  │  └─ compartilhado/ O que vale para todos os módulos: quem pode abrir cada endereço, o formato dos erros, o envio de e-mail e o que roda depois da resposta
│  ├─ src/main/resources/email/          O desenho dos e-mails (modelo.html), claro e escuro
│  └─ src/main/resources/db/migration/   Migrações do Flyway (V1 estrutura, V2 dados iniciais, V3 contas, V4 pedido de senha, V5 cadastro pendente, V6 progresso na conta, V7 recomeço, V8 treino de uma tecla, V9 meta do dia, V10 jogos, V11 formato do treino, V12 missões, V13 termos aceitos, R__vocabulario gerada)
├─ ferramentas/
│  └─ vocabulario/      Importador do vocabulário, em Python: gera o R__vocabulario.sql (só quem atualiza as palavras roda)
├─ .github/workflows/   ci.yml: o CI (build e testes do frontend, do backend e das ferramentas a cada PR)
├─ docker-compose.yml   Banco MySQL 8.4 e caixa de e-mail (Mailpit) de desenvolvimento, rodando no Docker
├─ .editorconfig        Mesmo estilo de arquivo em qualquer editor
├─ .gitattributes       Fins de linha (LF) e binários
└─ .gitignore           O que nunca vai para o repositório
```

Arquitetura: **monólito modular** com API REST. O motor de digitação roda 100% no
navegador, sem nenhuma requisição HTTP por tecla. O servidor só recebe a sessão
quando ela termina.

### Camadas do backend

O backend é dividido em módulos (`curso`, `conta` e `treino`). Dentro
de cada módulo, uma pasta por camada. O caminho de uma requisição, usando o
`GET /api/etapas` como exemplo:

```
navegador ──► controller ──► service ──► repository ──► MySQL
              EtapaController  EtapaService  EtapaRepository   (tabela etapa)
                   ▲                │
                   └── dto ◄─ mapper ◄── entity
                      EtapaDto  EtapaMapper  Etapa
```

| Camada | O que faz |
|---|---|
| `controller` | Só HTTP: recebe o pedido, chama o service e devolve a resposta |
| `service` | Regras de negócio e transação com o banco |
| `repository` | Consultas ao banco (Spring Data JPA cria a consulta pelo nome do método) |
| `entity` | A tabela vista como classe Java (JPA/Hibernate) |
| `dto` | O formato do JSON que a API devolve: é o contrato com o frontend |
| `mapper` | Converte entity em dto (funções puras, testadas sem banco) |

O Hibernate **não cria nem altera tabela** (`ddl-auto=validate`): ao subir, ele só
confere se as entidades batem com o banco. Quem manda na estrutura é o Flyway.

O módulo `treino` não tem `entity`: o `ProgressoRepository` escreve o SQL à mão, com o `JdbcClient` do
Spring. Veja o porquê em [Progresso guardado na conta](#progresso-guardado-na-conta-post-apiprogresso).

### Motor de digitação (`frontend/src/motor/`)

O coração do curso: analisa cada sessão, mantém a média de cada tecla, decide se
o teste foi aprovado, cuida da escada de revisões e gera o treino e o teste. É
TypeScript puro, sem tela e sem rede: roda inteiro no navegador.

| Arquivo | O que faz |
|---|---|
| `index.ts` | A porta de entrada: o resto do app importa só daqui (`@/motor`) |
| `config.ts` | Todos os parâmetros [H] (metas, pesos, intervalos), num lugar só |
| `tipos.ts` | Os tipos: evento de teclado, estado do aluno, resultados, conteúdo |
| `digitacao.ts` | Modo travado, tecla por tecla: cursor, erro, pausa e o evento de cada tecla |
| `analise.ts` | Eventos de teclado de uma sessão → precisão, PPM, travadas, histórico por tecla |
| `metricas.ts` | Média móvel de cada tecla e bigrama (a "foto atual") |
| `dominio.ts` | Estado de cada tecla (aquisição → consolidada), o mapa de calor e as transições mais lentas |
| `progressao.ts` | Treino x teste, motivos de reprovação, avanço de módulo e revisões |
| `resultado.ts` | Detalhes para a tela de resultado: cada tecla antes e depois, e as transições mais lentas |
| `gerador.ts` | Prática da aula, treino adaptativo, recuperação, treino de uma tecla só, letras e palavras soltas dos jogos e teste de conclusão (60% novo, 25% revisão, 15% reforço), com um mínimo de cada tecla |
| `ajuda.ts` | Nível de ajuda visual (1 a 5) |
| `meta.ts` | A meta mínima diária, o embalo e o recorde dele |
| `evolucao.ts` | A precisão e o PPM de cada dia, para os gráficos |
| `estado.ts` / `util.ts` | Estado inicial, cópia do estado, teclas liberadas; datas e sorteios |

Como o resto do app usa o motor:

```ts
import { CONFIG_PADRAO, criarEstado, diaDoAluno, gerarTeste, registrarSessao } from '@/motor'

const ctx = { etapas, config: CONFIG_PADRAO } // etapas = resposta do GET /api/etapas
let estado = criarEstado()

const teste = gerarTeste(ctx, estado, palavras) // teste.texto = o que o aluno digita
// ...a AreaTreino captura os eventos de teclado (veja "Área de treino", abaixo)...
const { estado: novo, resultado } = registrarSessao(ctx, estado, eventos, diaDoAluno(ctx))
estado = novo // resultado.qualificou, resultado.motivos, resultado.avancou...
```

- **Funções puras:** devolvem um estado novo e nunca mexem no que receberam.
- **Nenhum número de regra no código:** tudo o que é hipótese de projeto [H] fica no
  `config.ts`; o que é de cada módulo (meta de PPM, precisão mínima, testes e dias)
  vem do banco, pelo `GET /api/etapas`.
- **Os achados da simulação viraram testes:** um aluno fictício (`__tests__/simulacao.ts`)
  faz o curso com 12 sementes diferentes, e os testes conferem que a linha central sai
  em cerca de 4 semanas e que o J e o K não travam o aluno no módulo 2.

#### Cota mínima por tecla

Em português, algumas letras quase não aparecem: a linha central não tem nenhuma palavra com K e só
tem 5 com Ç. Sorteando só palavras, elas sumiam de algumas rodadas. Por isso, depois do sorteio, o
`gerador.ts` confere tecla por tecla (`completarCota`):

| Onde | Mínimo de cada tecla liberada | Parâmetro |
|---|---|---|
| Treino | Metade da "parte igual" (total de letras dividido pelo número de teclas). No módulo 5, 6 vezes ou mais por rodada | `COTA_MINIMA_TREINO` |
| Teste | 3 vezes, para nenhuma tecla ser aprovada sem cair no teste | `MIN_VEZES_TECLA_TESTE` |

Se falta alguma, um exercício motor com ela entra **no lugar** de uma palavra que não faz falta para
as outras, então a rodada continua com 30 itens. Partes iguais de verdade não dão certo: o A sozinho
é mais de um terço das letras, e quase não sobraria palavra real.

### O caminho do módulo (`/aula`, `/treino` e `/teste`)

Cada módulo tem seis passos (doc 01, seção 7). A aula cuida dos quatro primeiros:

```
aula: apresentação → aquisição → combinação → palavras reais  ──►  treino  ──►  teste
      (F D, depois S A)        (as quatro)                       (quantos     (2 aprovados
                                                                  quiser)      dominam o módulo 1)
```

- **Aula em duplas (DEC-109):** apresenta duas teclas, com o dedo e o movimento de cada uma,
  pratica só com elas e segue. Cada dupla pronta ganha um "feito" verde no topo. O roteiro está em
  `src/curso/aula.ts`: para abrir o próximo módulo, é só escrever a aula dele ali.
- **A aula de cada módulo:**

  | Módulo | Praticado em grupos | Depois, tudo junto | Palavras reais |
  |---|---|---|---|
  | 1 · ASDF | F D · S A | as quatro | as mais comuns |
  | 2 · JKLÇ | J K · L Ç | as quatro | com J, K, L ou Ç, somando o ASDF |
  | 3 · Integração | espelhos: F J · D K · S L · A Ç | as oito da casa | as que usam as duas mãos |
  | 4 · G e H | G H | F G H J (ir e voltar da casa) | com G ou H |
  | 5 · Consolidação | por dedo: F G H J · D K · S L · A Ç | as dez | qualquer uma |

  Os módulos 3 e 5 não têm tecla nova: a aula abre com uma tela que conta o que muda, e os números
  dela (testes, dias, PPM) vêm da API. A aula do 5 já é sem o teclado na tela, com o botão "Mostrar o teclado".
- **Sem ABNT2 no módulo 2:** antes da aula do Ç, um aviso oferece refazer a checagem ou seguir.
- **Módulo dominado continua aberto:** **Treinar de novo** e **Rever a aula** abrem
  `/treino?modulo=2` e `/aula?modulo=2`. Pedir um módulo trancado pelo endereço abre o da vez.
- **A aula não tem nota:** a prática não entra nas médias, porque com duas teclas na tela é fácil
  demais acertar. O que fica salvo é a parte em que a pessoa parou e o tempo digitando, que conta para
  a [meta do dia](#meta-do-dia-e-embalo).
- **Sem a aula feita,** `/treino` e `/teste` mandam para ela: nenhuma tecla aparece sem orientação.
- **Teste sempre liberado depois da aula.** Se alguma tecla ainda não chegou na meta, a tela diz
  qual é e deixa ir mesmo assim. Quem não passa treina e, se sobrou tecla fraca, faz a
  [recuperação](#recuperação-depois-de-reprovar-recuperacao). Aí o teste libera de novo.
- **Módulo que pede dias diferentes (RN15):** o 3 pede 2 testes em 2 dias, e o 5 pede 3 em 3. Os dias
  não precisam ser seguidos, e o dia vira às 4h (RN16). Quem faz a conta é o `avancoDaEtapa`, no motor.
  Se o teste de hoje já contou, as telas mostram um carimbo por dia, quando o próximo conta e por
  quê. **Nada é bloqueado:** dá para fazer outro teste no mesmo dia, mas ele não adianta o módulo. E
  reprovar nele não apaga o que já passou.
- **Ajuda no teste:** fazer com o teclado na tela (níveis 1 e 2) ou clicar em **Preciso de ajuda**
  (nível 3) marca o teste como "com ajuda". Nos módulos 1 a 4 ele vale do mesmo jeito; no 5, não.
  Por isso, no teste do 5 o teclado nunca aparece sozinho, e quem pede ajuda é avisado na hora.
- **O teste varia (RN08):** ele evita as palavras do último treino do módulo, enquanto sobrar
  vocabulário. Essa lista fica só na memória: recarregou a página, sorteia entre todas.
- **Perdeu o foco no teste,** ele espera e volta de onde parou. A espera fica fora da nota.
- **Módulo sem aula escrita não abre.** Os 5 da linha central têm. Quando o M7 trouxer o módulo 6,
  ele aparece como "Chegou a vez dele!" até a aula ficar pronta.
- **Dominou o módulo 5:** o resultado vira festa, e a Jornada mostra "Linha central dominada!" com
  **Continuar treinando**, agora só com o texto (nível 5). A partir daí ele entra nas
  [revisões](#revisões-espaçadas-revisao).

#### Conferir à mão (critério da H12a)

1. Numa janela anônima, abra http://localhost:5173, clique em **Bora começar** e vá até a Jornada.
2. **Começar a aula** e faça a primeira dupla (F e D). Feche a aba no meio da segunda, abra
   http://localhost:5173/jornada de novo e clique em **Continuar a aula**: volta onde parou, com
   o "F D" verde.
3. Termine a aula e clique em **Ir pro treino**. Faça uma rodada.
4. Clique em **Ir pro teste** logo depois da primeira rodada: aparece o aviso com as teclas que ainda
   não chegaram na meta.
5. Faça o teste errando de propósito. A tela diz o que faltou, e a Jornada tira o botão do teste
   até a próxima rodada de treino.
6. Treine até todas as teclas ficarem em 95% ou mais e passe em dois testes: o módulo 1 vira
   "Dominado", e o módulo 2 abre.

#### Conferir à mão (critério da H14)

1. Numa **janela anônima**, use o atalho da H12b (logo abaixo) com `indice = 2` e recarregue. É o
   Módulo 3, que pede 2 testes em 2 dias. A Jornada mostra dois carimbos: "hoje" e "falta".
2. Faça a aula e passe no teste. O resultado carimba o dia, diz que o próximo que conta é amanhã, a
   partir das 4h, e o botão roxo é **Treinar mais um pouco**.
3. Clique em **Fazer outro teste mesmo assim** e passe de novo: continua "1 de 2 dias".
4. Volte para a Jornada e clique em **Fazer o teste**: o aviso explica por que não adianta, com
   **Fazer o teste mesmo assim** do lado.
5. Para não esperar o dia seguinte, cole no console do F12 e recarregue. Ele passa os testes de hoje
   para 1 de dezembro:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   const modulo3 = salvo.aluno.etapas.integracao
   modulo3.sessoesQualificadas = modulo3.sessoesQualificadas.map(() => '2026-12-01')
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

   O segundo carimbo vira "hoje", e o próximo teste aprovado domina o módulo.

#### Conferir à mão (critério da H35)

1. Numa **janela anônima**, use o atalho da H12b (logo abaixo) com `indice = 4` e recarregue.
2. Faça a aula do módulo 5 e abra o treino. Conte o K e o Ç no texto: cada um aparece 6 vezes ou mais,
   quase sempre em itens com sublinhado pontilhado (exercício, e não palavra).
3. Abra o teste: o K aparece 3 vezes ou mais.

#### Conferir à mão (critério da H12b)

1. Com o módulo 1 dominado, abra a Jornada: o módulo 2 tem o botão roxo, e o 1 continua com
   **Treinar de novo** e **Rever a aula**.
2. Faça a aula do módulo 2. O A, o S, o D e o F continuam acesos no desenho, e as palavras do fim
   misturam as duas mãos ("sala", "faça").
3. Treine e passe nos dois testes: aparece **Bora pro Módulo 3**.
4. O módulo 3 pede testes em 2 dias diferentes, e o 5, em 3. Para ver sem esperar, use o atalho: numa
   **janela anônima**, abra a Jornada, cole no console do F12 (o `4` é o módulo 5, o `1` é o 2, e
   o `5` é o curso fechado) e recarregue:

   ```js
   const indice = 4
   const ids = ['asdf', 'jklc', 'integracao', 'gh', 'linha_central']
   const tecla = { tentativas: 500, acertos: 495, precisao: 0.99, tempoMs: 300, consolidadaEm: null }
   localStorage.setItem('treinatecla.teclado', 'abnt2')
   localStorage.setItem('treinatecla.progresso', JSON.stringify({
     versao: 5,
     comeco: { papoRetoVisto: true, modulo0Concluido: true },
     aulas: Object.fromEntries(ids.slice(0, indice).map((id) => [id, { partesFeitas: 9, concluida: true }])),
     aluno: {
       etapaAtual: indice,
       unidades: Object.fromEntries([...'asdfghjklç '].map((t) => [t, tecla])),
       etapas: indice === 4
         ? { linha_central: { status: 'em_treino', sessoesQualificadas: ['2026-12-01', '2026-12-02'], dominadaEm: null, revisao: null } }
         : {},
     },
     sessoes: [],
   }))
   ```

   Com `4`, faltam a aula do módulo 5 e um teste (97%, 15 PPM, sem pedir ajuda) para ver a festa.
   Com `5`, a Jornada já abre com a linha central dominada.

### Recuperação depois de reprovar (`/recuperacao`)

Quem não passa no teste nunca refaz o módulo. A volta tem no máximo dois passos antes do próximo teste:

```
teste não passou ──► rodada de treino ──► recuperação ──► teste liberado
                                          (só se sobrou tecla fraca)
```

- **Mira as teclas fracas:** as duas de menor média entre as que o teste ainda reprovaria
  (`QTD_TECLAS_RECUPERACAO`). O espaço fica de fora: ele já separa todos os itens de qualquer treino.
- **Uma rodada só, com três partes,** e o topo mostra em qual o aluno está:

  | Parte | O que tem | Teclado na tela |
  |---|---|---|
  | 1 · Vizinhas | A tecla fraca com as outras da mesma mão ("kj", "lk") | Completo (nível 1) |
  | 2 · Duas mãos | A tecla fraca alternando com a outra mão ("kd", "ksk") | Completo (nível 1) |
  | 3 · Palavras | Palavras reais com ela. Para o K, que não tem palavra na linha central, metade é exercício com ele e metade são outras palavras | Só pedindo (nível 3) |

  No módulo 1 ainda não há a outra mão: são duas partes, com as mesmas repetições no total.
- **Tamanho:** cada tecla fraca aparece umas 25 vezes (`RECUPERACAO_VEZES` e `RECUPERACAO_PALAVRAS`).
  Quem acerta todas leva a tecla de 90% para 95%. Dá uns 3 minutos a 10 PPM.
- **Sem tecla fraca, só a rodada de treino.** Acontece quando o que faltou foi travada, velocidade ou
  ajuda pedida. E, se a própria rodada já levar todas para a meta, o teste libera direto.
- **O caminho nunca cresce:** só pede recuperação quem já tinha tecla fraca no fim do teste. Se uma
  tecla cair durante a rodada de treino, a promessa da tela de resultado continua valendo.
- **Terminou, liberou,** mesmo que a tecla ainda não tenha chegado na meta. O aviso de "ainda tá cedo"
  antes do teste diz qual falta.
- **Na revisão,** continua um passo só: com tecla fraca, a rodada de treino vira a recuperação.
- **Para o motor é um treino:** mexe nas médias e nunca aprova. No histórico, o tipo é `recuperacao`.

| Arquivo | O que faz |
|---|---|
| `src/motor/progressao.ts` | `teclasParaRecuperar`: quais são as teclas fracas |
| `src/motor/gerador.ts` | `gerarRecuperacao`: monta as três partes |
| `src/stores/progresso.ts` | `caminhoDeVolta`: o que ainda falta para o teste liberar |
| `src/curso/recuperacao.ts` | O nome da recuperação e onde cada parte acaba |
| `src/composables/useProximoPasso.ts` | O próximo passo, igual para o treino e para a recuperação |
| `src/views/RecuperacaoView.vue` | A tela |

#### Conferir à mão (critério da H16)

1. Numa **janela anônima**, use o atalho da H12b (logo acima) com `indice = 1`. Antes de recarregar,
   cole também este, que dá a aula do módulo 2 como feita e deixa o K fraco:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   salvo.aulas.jklc = { partesFeitas: 9, concluida: true }
   salvo.aluno.unidades.k.precisao = 0.88
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

2. Recarregue, clique em **Fazer o teste** e em **Fazer o teste mesmo assim**. Digite até o fim: ele não
   passa por causa do K, e o caminho de volta tem três passos.
3. **Começar pelo treino** e termine a rodada. O botão roxo vira **Fazer a recuperação**, e o do teste
   não aparece.
4. Faça a recuperação. O teclado volta nas duas primeiras partes e some na terceira.
5. No fim, aparece **Ir pro teste**, e ele abre.

### Mapa de calor e treino de uma tecla (`/mapa-de-calor` e `/foco`)

O teclado com cada tecla na cor do quanto o aluno domina ela. Quem decide é o motor
(`classificarTecla`), a mesma regra que cuida do treino adaptativo:

| Estado | Regra [H] | Cor | Símbolo |
|---|---|---|---|
| Aquisição | Menos de 75 tentativas, ou precisão abaixo de 90% | Vermelho | Círculo vazio |
| Em desenvolvimento | Precisão abaixo de 95%, ou 1,5 vez mais lenta que as outras | Amarelo | Meio círculo |
| Estável | Precisa e no ritmo, mas ainda sem passar nas revisões | Azul | Círculo cheio |
| Consolidada | Estável, e passou nas revisões de 1, 3 e 7 dias | Verde | Certo |
| Em recuperação | Era consolidada e caiu: precisão abaixo de 92%, ou ficou lenta | Laranja | Seta para baixo |

- **Cor e símbolo (DEC-295):** amarelo e laranja são parecidos, e nem todo mundo vê as cores igual. O
  símbolo diz o estado sem depender delas.
- **Escolher uma tecla:** clicando no desenho ou nos botões embaixo dele, que também funcionam com Tab
  e leitor de tela. A tela abre na mais fraca. O cartão mostra os números, por que ela está naquele
  estado e o que falta.
- **Só tecla ensinada:** as do módulo da vez entram depois da aula dele. As outras ficam apagadas.
- **Treinar só ela (DEC-293):** uma rodada curta, só de exercício, com a tecla em todos os itens,
  alternando com as outras ("kjk", "dkd"). Nunca ela duas vezes seguidas. Aparece pelo menos 30 vezes
  (`FOCO_VEZES`), uns 2 minutos a 10 PPM. O espaço não tem, porque já aparece em todo treino.
- **O teclado na tela** segue a precisão da própria tecla: completo abaixo de 85%, sem acender a
  próxima abaixo de 92% e, daí para cima, só pedindo.
- **É um extra (DEC-294):** mexe na média da tecla, mas não aprova módulo, não conta como a rodada de
  treino de quem reprovou e não libera a revisão. Por isso a sessão tem um tipo próprio, `foco`.
- **No celular,** o mapa funciona inteiro, só com as letras e o espaço no desenho. O treino leva para o
  aviso de teclado.

| Arquivo | O que faz |
|---|---|
| `src/motor/dominio.ts` | `classificarTecla`, `mapaDeCalor`, `ritmoDaTecla` e `transicoesMaisLentas` |
| `src/motor/gerador.ts` | `gerarFoco`: a rodada de uma tecla só |
| `src/curso/mapa.ts` | O nome, a cor e a dica de cada estado, e até onde as teclas já foram ensinadas |
| `src/components/mapa/` | O cartão da tecla e o símbolo de cada estado |
| `src/components/teclado/TecladoVirtual.vue` | O desenho, com a opção `estados` |
| `src/views/MapaCalorView.vue`, `FocoView.vue` | As duas telas |

#### Conferir à mão (critério da H21)

1. Numa **janela anônima**, use o atalho da H12b (em "O caminho do módulo") com
   `indice = 1` e, antes de recarregar, cole também este, que deixa uma tecla em cada estado:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   salvo.aulas.jklc = { partesFeitas: 9, concluida: true }
   const u = salvo.aluno.unidades
   u.a.consolidadaEm = u.s.consolidadaEm = '2026-12-20'
   u.s.precisao = 0.91
   u.d.precisao = 0.93
   u.k.precisao = 0.88
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

2. Recarregue e abra o **Mapa de calor**. O A fica verde, o S laranja, o D amarelo, o F azul e o K
   vermelho, cada um com o seu símbolo. O K já vem escolhido.
3. Clique no D no desenho: o cartão muda. Volte para o K e clique em **Treinar só o K**.
4. Digite a rodada: todo item tem K. No fim, a tela mostra a média antes e agora.
5. **Voltar pro mapa de calor** abre com o K escolhido e a cor nova.
6. Estreite a janela para uns 400 px: o desenho fica só com as letras, sem rolagem para o lado.

### Meta do dia e embalo

Um mínimo por dia, sem limite máximo (DEC-033). O cartão **Meta de hoje** fica na Jornada, e o selo
**Embalo**, no topo das telas do app.

- **A meta:** 5 min, mais 1 min a cada 4 teclas dominadas (estáveis ou consolidadas), até 20 min.
  Os três números são [H] e ficam no `config.ts`: `META_BASE_MIN`, `META_TECLAS_POR_MINUTO` e
  `META_MAXIMA_MIN`. Na linha central inteira, são 11 teclas (com o espaço): a meta chega a 7 min.
- **O que conta:** treino, teste, revisão, recuperação, treino de uma tecla só, jogo e a prática da aula
  (DEC-302). É o tempo digitando: cada pausa conta no máximo 3 s.
- **O embalo (DEC-301):** bateu a meta, sobe 1. Perdeu um dia, desce 1, sem voltar para o zero.
  Hoje só conta como perdido quando acaba, e o dia vira às 4h (RN16).
- **A meta não muda no meio do dia (DEC-303):** quem decide é a primeira sessão, e cada sessão guarda a
  dela (`metaMin`). Dominou uma tecla agora? A meta só cresce amanhã.
- **O embalo não é guardado:** ele sai das sessões. Por isso dois computadores que juntam o que têm
  mostram o mesmo número. Se cada um começou o dia com uma meta, vale a menor.
- **A festa (DEC-304):** aparece no fim da sessão que bateu a meta, e só nela.

| Arquivo | O que faz |
|---|---|
| `src/motor/meta.ts` | As contas: a meta, o dia, o embalo e qual sessão bateu a meta |
| `src/curso/meta.ts` | Os textos |
| `src/components/meta/` | `CartaoMeta` (na Jornada) e `FestaDaMeta` (nos resultados) |
| `src/composables/useEmbalo.ts` | O embalo de hoje, para o selo, o cartão e a festa |

#### Conferir à mão (critério da H36)

1. Numa **janela anônima**, use o atalho da H12b (em "O caminho do módulo") com `indice = 1` e, antes
   de recarregar, cole também este. Ele bate a meta em 3 dias, pula ontem e deixa hoje quase lá:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   salvo.sessoes = [[4, 5], [3, 5], [2, 5], [0, 4.8]].map(([diasAtras, minutos]) => {
     const d = new Date(Date.now() - 4 * 3600000)
     d.setDate(d.getDate() - diasAtras)
     const dois = (n) => String(n).padStart(2, '0')
     return {
       tipo: 'treino', etapaId: 'asdf', iniciadaEm: d.toISOString(),
       dia: `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`,
       nivelAjuda: 3, usouAjuda: false, caracteres: 150, acertos: 147, erros: 3, ppm: 12, precisao: 0.98,
       taxaHesitacao: 0.02, duracaoMs: minutos * 60000, qualificou: false, teclaFraca: false, dedoCerto: null,
     }
   })
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

2. Recarregue a Jornada. O selo diz **Embalo: 2 dias** (3 batidos, menos o de ontem), e o cartão,
   **4 de 5 min**.
3. No módulo 1, clique em **Treinar de novo** e faça a rodada. No fim, aparece **Meta de hoje
   batida!**, com o embalo em 3 dias.
4. Faça mais uma rodada: a festa não volta.
5. Na Jornada, a barra fica verde. O selo diz **Embalo: 3 dias**.
6. **O mesmo número em outro computador:** com a API rodando, entre na sua conta nesta janela e clique
   em **Levar pra minha conta**. Depois, entre nela em outro navegador: o embalo é o mesmo.

### Missões fora do app (`/missoes`)

Técnica que só é usada aqui dentro se perde (P12). Depois que o aluno domina a linha central, aparece **uma
missão por semana** para levar os dez dedos para o dia a dia (critério da H28). Antes disso, a tela mostra um exemplo, trancado.

- **A semana é do aluno (DEC-382):** 7 dias inteiros, contando o dia em que o Módulo 5 foi dominado. O dia vira às
  4h (RN16).
- **São 6 missões, em rodízio (DEC-384),** só com o que a linha central ensina. Estão em `src/curso/missoes.ts`.
- **"Em quantos dias você conseguiu?"** abre no último dia. Quem esqueceu ainda conta na semana seguinte; depois
  disso, a missão fica para trás, sem cobrança.
- **A resposta decide a próxima (DEC-383):** "Nenhum" repete a missão, e as outras trazem a seguinte.
- **Não é treino:** não aprova módulo, não mexe nas médias e não conta para a meta do dia. O app não vê o que é
  digitado fora dele: só existe a resposta.
- **Qual é a missão da vez não fica guardado.** Ela é calculada a partir do dia em que o Módulo 5 foi dominado e das
  respostas, então é a mesma em qualquer computador. Só as respostas ficam salvas (tabela `resposta_missao`, da V12).

| Arquivo | O que faz |
|---|---|
| `src/curso/missoes.ts` | As 6 missões, a conta das semanas e os textos |
| `src/composables/useMissoes.ts` | A semana de agora e a passada, para as duas telas |
| `src/components/missoes/` | `CartaoMissao`, `PerguntaMissao` e `AvisoMissao` (o cartão da Jornada) |
| `src/views/MissoesView.vue` | A tela |

#### Conferir à mão (critério da H28)

1. Numa **janela anônima**, abra http://localhost:5173/missoes: aparece trancada, com o exemplo.
2. Use o [atalho da H12b](#conferir-à-mão-critério-da-h12b) com `indice = 5` e, antes de recarregar, cole também este.
   Ele faz de conta que o Módulo 5 foi dominado há 13 dias:

   ```js
   const diasAtras = 13
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   const d = new Date(Date.now() - 4 * 3600000)
   d.setDate(d.getDate() - diasAtras)
   const dois = (n) => String(n).padStart(2, '0')
   const dominadaEm = `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
   salvo.aluno.etapas.linha_central = { status: 'dominada', sessoesQualificadas: [], dominadaEm, revisao: null }
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

3. Abra a **Jornada**: embaixo da meta, o cartão **Missão da semana** pede para contar como foi a passada. Clique em
   **Contar como foi**.
4. Na semana passada, clique em **Nenhum**: a missão de agora vira a mesma. Troque para **3 a 6**: vira a seguinte.
5. Hoje é o último dia da missão de agora, então ela também tem a pergunta. Responda.
6. Recarregue: a semana passada foi para **Missões anteriores**.
7. **Em outro computador:** com a API rodando, entre na sua conta e clique em **Levar pra minha conta**. Entre nela em
   outro navegador: as respostas estão lá.

### Progresso (`/progresso`)

A evolução do aluno, com os dados das sessões dele. A precisão vem primeiro: a velocidade é
consequência.

- **Cartões:** precisão, velocidade e tempo seguem o período (7 dias, 30 dias ou Tudo). O embalo é o
  de hoje, com o maior que a pessoa já teve (DEC-308).
- **O que entra na precisão e na velocidade (DEC-309):** treino, teste, revisão e recuperação. A prática
  da aula, o treino de uma tecla só, os jogos e dois formatos de treino (Memória dos dedos e Dedo mestre)
  contam no tempo treinado, mas ficam fora desses dois.
- **Um ponto por dia treinado (DEC-310):** dia sem treino não abre buraco no gráfico. Ele aparece no
  quadro **Dias treinados**, que mostra as últimas 4 semanas.
- **M1, M2... (DEC-311):** uma linha em pé no primeiro dia de cada módulo. Chegam teclas novas, e é
  normal cair um pouco ali.
- **"+5 pontos":** compara os primeiros dias treinados do período com os últimos, até 3 de cada lado
  (`EVOLUCAO_DIAS_COMPARADOS` [H]). Quem caiu vê o número em cinza, e não em vermelho.
- **As contas somam teclas e tempo,** e não tiram a média das sessões: uma rodada grande pesa mais.
- **Nada novo é guardado:** tudo sai das sessões que já ficam no navegador e na conta.
- **Chart.js:** só as peças usadas, e só quem abre esta tela baixa a biblioteca. O canvas não entende
  `var(--roxo)`, então o componente lê a cor do tema e desenha de novo quando ele muda.

| Arquivo | O que faz |
|---|---|
| `src/motor/evolucao.ts` | A precisão e o PPM de cada dia, e quanto mudou |
| `src/motor/meta.ts` | `diasTreinados` e `maiorEmbalo` |
| `src/curso/evolucao.ts` | Quais sessões entram, onde cada módulo começou e os textos |
| `src/components/progresso/` | O gráfico, os cartões, o quadro de dias e o caminho dos módulos |
| `src/views/ProgressoView.vue` | A tela |

#### Conferir à mão (critério da H22)

1. Numa **janela anônima**, use o atalho da H12b (em "O caminho do módulo") com `indice = 1` e, antes
   de recarregar, cole também este. São 8 dias de treino, com o módulo 2 começando no quinto:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   salvo.aulas.jklc = { partesFeitas: 9, concluida: true }
   const treinos = [
     [40, 90, 6], [20, 91, 7], [18, 94, 9], [15, 96, 12],
     [6, 92, 9], [4, 95, 11], [2, 96, 13], [1, 97, 15],
   ]
   salvo.sessoes = treinos.map(([diasAtras, precisao, ppm], i) => {
     const d = new Date(Date.now() - 4 * 3600000)
     d.setDate(d.getDate() - diasAtras)
     const dois = (n) => String(n).padStart(2, '0')
     return {
       tipo: 'treino', etapaId: i < 4 ? 'asdf' : 'jklc', iniciadaEm: d.toISOString(),
       dia: `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`,
       nivelAjuda: 3, usouAjuda: false, caracteres: ppm * 25, acertos: precisao, erros: 100 - precisao,
       ppm, precisao: precisao / 100, taxaHesitacao: 0.02, duracaoMs: 5 * 60000, qualificou: false,
       teclaFraca: false, dedoCerto: null,
     }
   })
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

2. Recarregue e abra **Progresso**. Em 30 dias, são 7 pontos em cada gráfico, e a linha **M2** fica no
   dia em que a precisão caiu. O tempo diz **35 min em 7 dias**.
3. Clique em **7 dias**: ficam 4 pontos e 20 min. Em **Tudo**, são 8 pontos, e aparece o **M1**.
4. Passe o mouse num ponto: aparecem o dia e o número. Troque o tema: os gráficos mudam de cor.
5. Na Jornada, faça uma rodada de treino e volte: o dia de hoje entrou nos gráficos e no quadro.
6. Com o celular do F12 ligado, abra http://localhost:5173/treino e clique em **Ver meu progresso**.

### Jogos (`/jogos`)

Os jogos quebram a repetição do treino, cada um treinando uma habilidade. Todos rodam em cima do mesmo
motor (`src/jogos/`): um jogo novo é só um desenho e um jeito de contar ponto.

```
gerador do motor ──► partida.ts ──► AreaJogo ──► store progresso
(só tecla ensinada)  (modo travado,  (captura,     (registrarSessao: as médias
                      placar)         relógio)      das teclas, nunca aprova)
```

- **O contrato (`tipos.ts`, doc 02 §9.5):** o que pedir ao gerador, quanto vale cada tecla e quando acaba.
  Funções puras, como as do motor.
- **Todo jogo tem modos (H24):** cada modo é um contrato, com o seu id e o seu recorde. O id vai no campo
  `jogo` da sessão, então modo novo não pede migração. O endereço diz o modo
  (`/jogos/caca-letras?modo=relampago`); sem ele, a tela é a da escolha.
- **Caça às letras:** aparece uma letra, e a pessoa acha a tecla sem olhar pro teclado. As mais fracas
  aparecem mais, até o K, que não tem palavra na linha central. O relógio começa na primeira tecla e para
  na pausa, com a letra escondida.

  | Modo | O que muda | Configuração |
  |---|---|---|
  | Contra o relógio | 2 minutos, com o anel | `JOGO_DURACAO_MS` |
  | Relâmpago | 30 segundos, com o anel | `CACA_RELAMPAGO_MS` |
  | Sobrevivência | A certa dá tempo, e o erro tira o dobro. O anel é o fôlego | `CACA_FOLEGO_*` |
  | Sem errar | O primeiro erro acaba com a partida; 200 certas zeram o modo | `CACA_SEM_ERRAR_LETRAS` |
  | Tranquilo | 40 letras, sem relógio e sem anel | `CACA_TRANQUILO_LETRAS` |
  | Só as difíceis | Só as 3 teclas mais fracas, com o anel | `CACA_QTD_DIFICEIS` |
  | Pisca | A letra some depois de 0,6 s, e volta para quem errou | `CACA_PISCA_MS` |
  | Duas mãos | Uma letra de cada mão. Abre depois da aula do Módulo 2 | |

- **O anel do Caça às letras (`CACA_ANEL_*`)** é o tempo da letra. Acertou no tempo, ele aperta 3%; errou ou demorou, afrouxa
  20%. Assim ele para onde a pessoa acerta no tempo umas 6 letras em cada 7, seja ela rápida ou devagar.
  Acabou o anel: a letra não dá ponto, mas fica até a certa, e a sequência não quebra.
- **A Sobrevivência sempre acaba:** cada certa devolve 2% menos que a anterior, então nem quem nunca erra
  passa de 2 minutos.
- **Chuva de palavras (H25):** as palavras caem, e a pessoa digita antes de encostarem no chão. A da vez é
  sempre a mais baixa, e o espaço estoura ela. No chão, custa uma das 3 vidas.

  | Modo | O que muda | Configuração |
  |---|---|---|
  | Clássica | 2 minutos e 3 vidas | `JOGO_DURACAO_MS`, `CHUVA_VIDAS` |
  | Relâmpago | 30 segundos | `CHUVA_RELAMPAGO_MS` |
  | Tempestade | Sem relógio, e a chuva só acelera | `CHUVA_TEMPESTADE_ACELERA` |
  | Sem errar | O primeiro erro ou a primeira queda acaba; 40 palavras zeram o modo | `CHUVA_SEM_ERRAR_PALAVRAS` |
  | Garoa | 20 palavras, sem relógio e sem vidas: a chuva espera | `CHUVA_GAROA_PALAVRAS` |
  | Só as difíceis | Só palavras com as 3 teclas mais fracas | `CHUVA_QTD_DIFICEIS` |
  | Neblina | Acertou a primeira letra, o resto some, e volta para quem errou | |
  | Duas mãos | Só palavras que usam as duas mãos | |
  | Maré | Sem vidas: o erro e a queda sobem a água, e a palavra perfeita baixa | `CHUVA_MARE_*` |
  | Gotas grandes | Só palavras com 5 letras ou mais | `CHUVA_LETRAS_GRANDE` |

- **A chuva se ajusta (`CHUVA_*`):** começa um pouco mais devagar do que a pessoa digita. Estourou no alto do
  céu sem errar, acelera 7%; quase no chão, desacelera 10%; caiu, desacelera 30%. Assim ela para no ritmo em
  que a pessoa estoura a palavra no meio do caminho.
- **A palavra que cai não estraga a estatística:** as letras que faltavam não contam, e, por 0,8 s
  (`CHUVA_TOLERANCIA_MS`), a tecla errada que já vinha a caminho não vira erro na palavra seguinte.
- **Um modo da Chuva só abre com 8 palavras (`CHUVA_MIN_PALAVRAS`).** No Módulo 1 são 10, então o Duas mãos e o
  Gotas grandes abrem depois da aula do Módulo 2.
- **Não se repete:** uma palavra só volta depois de 4 outras (`JOGO_SEM_REPETIR`), e jogar de novo nunca começa
  com as mesmas palavras.
- **Torre de precisão (H26):** cada sequência inteira sem erro sobe um andar, e o espaço do fim confirma.
  Errou, a torre cai um andar na hora, uma vez só por sequência: a pessoa termina ela, que não sobe mais, e
  vem outra. Nenhum modo tem relógio.

  | Modo | O que muda | Configuração |
  |---|---|---|
  | Clássica | 12 sequências | `TORRE_SEQUENCIAS` |
  | Rapidinha | 5 sequências | `TORRE_RAPIDINHA_SEQUENCIAS` |
  | Arranha-céu | Vai até a 3ª queda, ou até 40 sequências | `TORRE_ARRANHA_CEU_*` |
  | Sem errar | O primeiro erro derruba a torre inteira e acaba; 25 sequências zeram o modo | `TORRE_SEM_ERRAR_SEQUENCIAS` |
  | Tranquila | O erro não derruba, só não deixa subir | |
  | Só as difíceis | Só sequências com as 3 teclas mais fracas | `TORRE_QTD_DIFICEIS` |
  | De cabeça | Na primeira tecla certa o resto some, e volta para quem errou | `TORRE_DE_CABECA_MAXIMO` |
  | Duas mãos | Palavras das duas mãos e exercícios que trocam a cada tecla. Abre depois da aula do Módulo 2 | |
  | Torre torta | O erro entorta 4 graus, a sequência perfeita endireita 2, e com 16 ela tomba | `TORRE_TORTA_*` |
  | Andares compridos | 6 sequências, que já começam grandes | `TORRE_COMPRIDOS_*` |
  | Dominó | Cada queda derruba um andar a mais que a anterior | |
  | Só palavras | Sem exercício motor. Abre com 8 palavras | `TORRE_MIN_PALAVRAS` |

- **A sequência se ajusta (`TORRE_TECLAS_*`):** ela começa com umas 6 teclas e ganha uma a cada andar. A torre
  caiu, a próxima é mais curta. De cada 3 itens, mais ou menos 1 é exercício motor (`TORRE_FRACAO_MOTOR`),
  com sublinhado pontilhado: é ele que traz o K.
- **O bônus da Torre (`TORRE_BONUS`):** a sequência perfeita dá 20 pontos, a segunda seguida dá 40, a terceira
  60, até 200. Um erro volta a conta para o começo.
- **Sugestão de hoje (`sugestao.ts`):** aparece na tela Jogos quando uma tecla rara (menos de 3 palavras:
  `MIN_PALAVRAS_POR_TECLA`) está entre as mais fracas e abaixo da precisão que o teste cobra. No mapa de
  calor, o cartão dessa tecla ganha um botão para o jogo. Os dois levam para o modo Só as difíceis.
- **Errar custa mais do que demorar (P01):** certa de primeira dá 10 pontos, e erro tira 20
  (`JOGO_PONTOS_ACERTO` e `JOGO_PONTOS_ERRO`). Corrigir não devolve, e os pontos não ficam negativos.
- **É um extra:** conta na meta do dia e na precisão das teclas, mas não aprova módulo, não conta como a
  rodada de quem reprovou, não libera a revisão e fica fora dos gráficos de precisão e velocidade.
- **No Caça às letras, o ritmo da tecla não muda:** numa letra solta, o tempo mede a reação, e não o ritmo de digitar. Se
  entrasse na média, jogar deixaria a tecla "lenta" no mapa de calor. Na Chuva e na Torre, com texto de verdade, ele conta.
- **O recorde** é de cada modo e sai das sessões, que sobem para a conta. Dois computadores mostram o
  mesmo.
- **Abrem depois da aula do Módulo 1.** No celular, a tela aparece, e jogar leva para o aviso de teclado.

| Arquivo | O que faz |
|---|---|
| `src/jogos/tipos.ts` | O contrato de todo jogo |
| `src/jogos/partida.ts` | O motor de jogos: a partida, tecla por tecla |
| `src/jogos/pontos.ts` | Quanto vale a certa e quanto tira o erro, igual em todos |
| `src/jogos/cacaLetras.ts` | As regras do Caça às letras e o que cada modo muda |
| `src/jogos/chuva.ts` | As regras da Chuva de palavras: a queda, o ajuste do ritmo e o que cada modo muda |
| `src/jogos/torre.ts` | As regras da Torre de precisão: a sequência, a queda, o bônus e o que cada modo muda |
| `src/jogos/catalogo.ts` | Os cartões da tela Jogos, os modos e o recorde |
| `src/jogos/sugestao.ts` | Qual tecla rara ficou para trás |
| `src/components/jogos/` | A escolha do modo, a área, o desenho de cada jogo, a capa do cartão e o resumo |
| `src/views/JogosView.vue`, `JogoView.vue` | A lista, e a escolha do modo com a partida |

#### Conferir à mão (critérios da H23 e da H24)

1. Numa **janela anônima**, abra http://localhost:5173/jogos: aparece o aviso de que os jogos abrem depois da
   aula do Módulo 1, e nenhum cartão tem o botão **Jogar**.
2. Use o atalho da H12b (em "O caminho do módulo") com `indice = 1` e, antes de recarregar, cole também o da
   H16 (em "Recuperação depois de reprovar"), que deixa o K fraco. Recarregue a Jornada: o cartão
   **Bateu o tédio?** diz que o jogo ajuda no K.
3. Clique em **Jogar Caça às letras**: aparecem os 8 modos. Escolha **Contra o relógio**. O tempo fica em
   2:00 até a primeira tecla. Só aparecem letras do ASDF e do JKLÇ, e o K sai mais que as outras.
4. Erre uma: a letra fica vermelha e espera, saem 20 pontos, e a sequência volta a zero. Erre de novo a
   mesma: aparece a dica do dedo.
5. Clique em **Pausar**: a letra some, e o tempo para. **Continuar** volta de onde estava.
6. Espere o tempo acabar. O resumo mostra os pontos e como cada tecla ficou. Jogue de novo e passe: **Novo
   recorde!**
7. **O anel:** acerte umas dez seguidas, e ele fecha mais rápido. Deixe um esvaziar e só então acerte: não dá
   ponto, a sequência continua, e o próximo vem mais folgado.
8. Clique em **Trocar de modo** e passe por todos. Na Sobrevivência, o tempo sobe na certa e desce no erro. No
   Sem errar, o primeiro erro acaba. No Tranquilo, o placar conta as letras que faltam. No Pisca, a letra vira
   "?". O recorde aparece no cartão do modo que você jogou.
9. **A sugestão:** abra **Jogos**. A caixa **Sugestão de hoje** cita o K, e o botão abre o Só as difíceis. No
   **Mapa de calor**, escolha o K: embaixo de **Treinar só o K** tem **Caçar o K num jogo**. Jogue até o K
   passar de 95%, e as duas somem.
10. **O mesmo recorde em outro computador:** com a API rodando, entre na sua conta e clique em **Levar pra
    minha conta**. Depois, entre nela em outro navegador e abra o Caça às letras.

#### Conferir à mão (critério da H25)

1. Com a aula do Módulo 1 feita (o atalho da H12b, em "O caminho do módulo", com `indice = 1`), abra **Jogos** e clique em **Jogar** na
   Chuva de palavras: são 10 modos, e o **Duas mãos** e o **Gotas grandes** dizem que abrem depois do Módulo 2.
2. Abra a **Clássica**. Nada cai até a primeira tecla. Só aparecem palavras com A, S, D e F.
3. Digite a palavra roxa. Na última letra ela pede o **espaço**, e só ele estoura.
4. Erre uma letra: a palavra fica vermelha e espera, e saem 20 pontos.
5. Pare de digitar: a palavra fica amarela, cai, o chão pisca, e um coração se apaga. A próxima vira a da vez.
6. Digite umas dez sem errar, e a chuva acelera. Deixe cair uma, e ela desacelera.
7. Clique em **Pausar**: a chuva para, e as palavras somem.
8. Passe pelos outros modos. Na Garoa, a palavra para em cima do chão e espera. Na Neblina, o resto da palavra
   vira pontinhos. Na Maré, a água sobe a cada erro.
9. Termine uma partida: o resumo mostra as palavras, e o recorde aparece no cartão do modo. **Jogar de novo**
   começa com outras palavras.

#### Conferir à mão (critério da H26)

1. Com a aula do Módulo 1 feita (como na H25), abra **Jogos** e clique em **Jogar** na Torre de precisão: são
   12 modos, e só o **Duas mãos** diz que abre depois do Módulo 2.
2. Abra a **Clássica** e digite a sequência inteira, com o espaço do fim: sobe um andar, e o placar ganha os
   pontos das teclas mais 20 de bônus. Na segunda perfeita, o bônus é 40.
3. Suba uns quatro andares: as sequências ficam mais compridas. As sublinhadas com pontinhos são exercício.
4. Erre uma tecla: a torre cai um andar na hora, saem 20 pontos, e a tela avisa que essa não sobe mais. Erre
   outra na mesma sequência: não cai de novo. Termine ela, e vem outra.
5. Faça as 12: o resumo mostra os andares de pé e a torre mais alta da partida.
6. Passe pelos outros modos. No Arranha-céu, a 3ª queda acaba. No De cabeça, o texto some na primeira tecla
   certa e volta no erro. Na Torre torta, o desenho inclina. No Dominó, cada queda derruba mais.

### Revisões espaçadas (`/revisao`)

A mão esquece o que não usa. Por isso, o módulo com `revisar` ligado no banco (hoje, só o 5) entra
numa escada depois de dominado: revisão em 1, 3, 7, 14, 30 e 60 dias e, depois, manutenção a cada 90
(`INTERVALOS_REVISAO` e `MANUTENCAO_DIAS`).

- **No topo da Jornada (RN19):** a escada fica sempre à vista, com um carimbo por degrau. No dia da
  revisão, o cartão ganha destaque e o único botão roxo da tela. Atrasou? Vale do mesmo jeito. Nada
  fica trancado por causa dela.
- **Curta:** uma rodada de 30 itens, uns 2 minutos, com o mesmo gerador do treino. Ela puxa as teclas
  mais fracas e garante um mínimo de cada uma.
- **O que ela pede:** 95% de precisão, 13 PPM (85% da meta do módulo, arredondados para cima) e 120
  caracteres. Travada não reprova.
- **Um degrau por vez, para cima e para baixo** (`registrarRevisao`, no motor):

  | O que aconteceu | A escada | E agora |
  |---|---|---|
  | Passou | Sobe um degrau | A próxima fica mais longe |
  | Não passou | Desce um degrau | Uma rodada de treino (com tecla fraca, a [recuperação](#recuperação-depois-de-reprovar-recuperacao)), e a revisão libera de novo, no mesmo dia |
  | Passou depois de não passar | Recupera um degrau | Uma falha e um acerto deixam tudo onde estava |
  | Pediu ajuda | Não mexe | Foi prática: a revisão continua esperando |

  No primeiro degrau não há de onde cair: quem falha e passa em seguida revisa de novo no dia seguinte.
- **Teclas consolidadas:** quem passa nas revisões de 1, 3 e 7 dias consolida as teclas que
  estiverem estáveis (`NIVEL_REVISAO_CONSOLIDA`).
- **Sem teclado na tela,** com o botão **Preciso de ajuda** (nível 3, `AJUDA_NA_REVISAO`).

| Arquivo | O que faz |
|---|---|
| `src/motor/progressao.ts` | A regra: `registrarRevisao`, `degrauDaRevisao` e `revisoesPendentes` |
| `src/curso/revisao.ts` | O que a tela diz: os carimbos e a data da próxima |
| `src/components/jornada/CartaoRevisao.vue` | O cartão do topo da Jornada |
| `src/views/RevisaoView.vue` | A tela da revisão |
| `src/components/resultado/ResultadoRevisao.vue` | O resultado e o próximo passo |

#### Conferir à mão (critério da H15)

1. Numa **janela anônima**, use o atalho da H12b (logo acima) com `indice = 5`. Antes de recarregar,
   cole também este, que põe a revisão de 7 dias para hoje:

   ```js
   const salvo = JSON.parse(localStorage.getItem('treinatecla.progresso'))
   salvo.aluno.etapas.linha_central = {
     status: 'dominada',
     sessoesQualificadas: ['2026-12-01', '2026-12-02', '2026-12-03'],
     dominadaEm: '2026-12-03',
     revisao: { nivel: 2, proxima: '2026-12-14', falhas: 0 },
   }
   localStorage.setItem('treinatecla.progresso', JSON.stringify(salvo))
   ```

2. Recarregue: a revisão é a primeira coisa da Jornada, com dois carimbos feitos e "7 dias: hoje".
3. Clique em **Fazer a revisão** e erre de propósito, umas dez vezes. O resultado diz o que faltou, e
   sobra um carimbo só.
4. Siga o botão roxo (**Fazer a recuperação** ou, sem tecla fraca, **Começar pelo treino**) e termine.
   Ele vira **Fazer a revisão**.
5. Passe: o carimbo volta, e a próxima fica para daqui a 7 dias.
6. Para ver a prática, cole de novo o trecho do passo 1, recarregue e clique em **Preciso de ajuda**
   no meio da revisão. No fim, a escada continua igual.

### Resultado do teste

Terminou o teste, a própria tela `/teste` mostra o resultado (`ResultadoTeste.vue`):

- **O que faltou, em português:** o motor devolve os motivos com os números, e o
  `curso/motivos.ts` escreve a frase ("Precisão 95,2% · a meta é 96%"). O que deu certo aparece
  embaixo, em verde.
- **Nenhum arredondamento engana:** precisão e velocidade são arredondadas para baixo, e as
  travadas, que têm máximo, para cima. Quem fez 95,96% nunca lê "96%, a meta é 96%".
- **Tecla por tecla:** o número grande é a média da tecla contando os treinos, porque é ela que
  aprova (RN14). Embaixo vão os erros só daquele teste. A mesma peça aparece no fim da rodada de
  treino.
- **Transições mais lentas:** até duas duplas de letras que levaram mais de 1,5 vez a mediana das
  duplas daquela sessão (`FATOR_LENTIDAO`, `MIN_ACERTOS_TRANSICAO` e `QTD_TRANSICOES_LENTAS`).
- **"Você usou o dedo certo?":** opcional. A resposta fica salva no resumo do teste (`dedoCerto`),
  mostra uma dica e não muda a nota: o navegador sabe a tecla, nunca o dedo.
- **Próximo passo:** outro teste, uma rodada de treino ou o módulo seguinte, com um botão roxo só. Se
  o próximo teste só conta em outro dia, o roxo é **Treinar mais um pouco**.

#### Conferir à mão (critério da H13)

1. Faça um teste errando de propósito, sempre na mesma tecla. A tela diz o que faltou, com a meta,
   e a tecla errada aparece em amarelo com a média e o número de erros.
2. Responda **Às vezes não** na pergunta do dedo: a dica troca na hora. No F12 (Application, Local
   Storage), a última sessão da chave `treinatecla.progresso` fica com `"dedoCerto": "as-vezes"`.
3. Clique em **Começar pelo treino** e termine a rodada: o resumo mostra como cada tecla ficou.
4. Passe em dois testes: o primeiro oferece **Fazer o próximo teste**, e o segundo mostra o módulo
   dominado e qual é o próximo.

### Área de treino (`/treino`)

É onde o aluno digita. Três peças, cada uma com um trabalho só:

```
teclado ──► useCapturaTeclas ──► digitacao.ts ──► AreaTreino ──► store progresso
            (qual caractere        (modo travado:     (mostra o       (registrarSessao
             e quando)              anda ou espera)    texto e o erro)  e grava no navegador)
```

- **Captura:** um `<textarea>` invisível com foco. O `keydown` diz **quando** a tecla
  desceu; o `input` diz **qual** caractere saiu, já pronto. É isso que faz o Ç, o Shift e
  os acentos funcionarem: no ABNT2, `´` e depois `a` chegam como um `á` só.
- **Evento:** cada tecla vira `{ esperado, digitado, t }`, com `t` em milissegundos. É o
  formato que o motor analisa. Backspace, Enter, colar e tecla segurada não viram evento.
- **Modo travado:** errou, a letra fica vermelha, treme e a tela diz qual tecla saiu. O
  cursor só anda com a tecla certa, e o erro continua contado.
- **Maiúscula e minúscula:** `A` no lugar de `a` é erro, e a tela explica (Caps Lock
  ligado, Shift a mais ou Shift faltando).
- **Acento sem querer:** o `~` é vizinho do `ç`. Sozinho ele não escreve nada, então a tela
  avisa na hora que o acento está esperando a próxima letra. Saiu `ã` no lugar de `a`?
  Conta como erro, e a tela diz que sobrou o acento.
- **Acento igual em todo sistema:** quando o acento e a letra não combinam, o Windows
  entrega `´s` e o Linux junta os dois num s acentuado; em `´` + espaço, o Windows entrega
  `´` e o Linux, `'`. O `teclado/acentos.ts` e a captura deixam os dois iguais ao Windows.
- **Pausa:** perdeu o foco (clicou fora, trocou de aba ou de janela, apertou Tab), pausa
  e para de escutar o teclado. Só volta com um clique. A pausa fica fora das médias.
- **Privacidade:** os ouvintes de teclado só existem com a área em foco, e nada é enviado
  para o servidor.
- **Progresso salvo:** quando a rodada termina, a store `progresso` passa os eventos pelo
  `registrarSessao` e grava o resultado neste navegador (veja
  [Progresso salvo no navegador](#progresso-salvo-no-navegador-modo-convidado)). Rodada
  fechada no meio não conta. O selo "Rodada" mostra as rodadas de hoje no módulo, contando a
  atual (o dia vira às 4h).

### Os 6 formatos de treino

O treino não aparece sempre do mesmo jeito (P03): o conteúdo sai do mesmo gerador, e o formato muda a cada
rodada. **O mesmo formato nunca vem duas vezes seguidas** (critério da H27).

| Formato | Como é | Treina | Quando abre |
|---|---|---|---|
| Linha corrida | O texto em linha, com o cursor andando | Fluidez | Sempre |
| Palavra em foco | Uma palavra gigante por vez, com as próximas embaixo | Precisão | Sempre |
| Ritmo | Metrônomo: uma tecla por batida | Regularidade | Sempre |
| Dedo mestre | Só as teclas de um par de dedos ou de uma mão | Independência dos dedos | Módulo 2 |
| Memória dos dedos | A sequência aparece por 3 segundos, some, e a pessoa digita | Lembrar sem olhar | 85% de precisão no módulo |
| Teclado invisível | Sem teclado, sem mãos e sem dica | Independência | 85% de precisão no módulo |

- **Quem escolhe:** o app sorteia, e **Trocar formato** muda até a primeira tecla. Quem marca **Quero
  escolher o formato em toda rodada** vê os cartões antes de cada uma.
- **O sorteio:** entre os formatos abertos, ele usa a metade que não sai há mais tempo
  (`FORMATO_FRACAO_DO_SORTEIO`). Assim nenhum some, e a ordem não vira rotina. A primeira rodada de todas
  é a linha corrida.
- **A regra vale em qualquer computador:** o formato fica salvo em cada sessão (coluna `formato`, da V11).
- **Quem reprovou ou não passou na revisão:** a rodada que libera a próxima tentativa não pode ser Memória
  nem Dedo mestre, porque eles podem deixar de fora justo a tecla que faltou.
- **Memória dos dedos:** 12 sequências de 5 letras, com as mais fracas saindo mais. O primeiro erro não
  conta qual era a letra; o segundo mostra. Só a precisão entra na média das teclas: o tempo ali é de lembrar.
- **Dedo mestre:** abre no par da tecla mais fraca.
- **Ritmo:** o metrônomo começa no ritmo do próprio aluno e muda de 5 em 5. A batida aparece na tela, e o
  som é opcional. As travadas aparecem durante a rodada e no fim.
- **Teste, revisão, recuperação e treino de uma tecla só** continuam em linha corrida.

| Arquivo | O que faz |
|---|---|
| `src/curso/formatosDeTreino.ts` | As regras: quais dá para fazer, qual o app sorteia e o texto de cada um |
| `src/components/treino/` | `LinhaCorrida`, `PalavraEmFoco` e `MemoriaDosDedos` (o desenho do texto), `EscolhaFormato`, `EscolhaAlvo` (os dedos) e `MetronomoDoRitmo` |
| `src/composables/` | `useSequenciaNaTela` (os 3 segundos da Memória) e `useMetronomo` |
| `src/stores/treino.ts` | Quem escolhe o formato, e o metrônomo ligado, com ou sem som |

#### Conferir à mão (critério da H27)

1. Numa **janela anônima**, use o [atalho da H12b](#conferir-à-mão-critério-da-h12b) com `indice = 4` e
   recarregue. Abra http://localhost:5173/treino?modulo=2: a primeira rodada é linha corrida.
2. Termine a rodada e clique em **Mais uma rodada**: o formato é outro. Faça mais duas: nunca repete.
3. Clique em **Trocar formato** antes de digitar. O que você acabou de fazer está travado, com o motivo.
4. **Memória dos dedos:** espere sumir e erre duas vezes a mesma letra. Ela aparece na caixinha.
5. **Ritmo:** mude o andamento e ligue o som. **Pausar** para o metrônomo.
6. **Dedo mestre:** troque de dedo. Só as teclas dele aparecem no texto.
7. Em **Trocar formato**, marque **Quero escolher o formato em toda rodada** e termine a rodada: a próxima
   já abre nos cartões.
8. Numa janela anônima nova, comece do zero: no Módulo 1, a Memória, o Teclado invisível e o Dedo mestre
   dizem quando abrem.

### Ajuda visual (teclado, mãos e dica)

Aparece dentro da área de treino e **vai sumindo** conforme o aluno acerta. Quem decide o
nível é o motor (`nivelDeAjuda`), pela precisão média das teclas do módulo; quem desenha é
o `AjudaVisual.vue`:

| Nível | O que aparece | Quando |
|---|---|---|
| 1 · completa | Teclado colorido, mãos, próxima tecla acesa e a frase "Próxima: D · dedo médio da mão esquerda" | Média abaixo de 85% |
| 2 · parcial | Só o teclado colorido, sem dizer qual é a próxima | Abaixo de 92% |
| 3 · sob demanda | Sem teclado. **Mostrar o teclado** traz ele de volta até o fim da rodada | De 92% para cima, sem teste aprovado |
| 4 · mínima | Só o texto. A dica do dedo aparece depois de 2 erros seguidos na mesma tecla (`ERROS_PARA_DICA`) | Com teste aprovado no módulo |
| 5 · independência | Só o texto | Linha central concluída |

- **Só muda entre uma rodada e outra:** o teclado nunca some no meio da digitação.
- **Dedo de cada tecla:** fica em `teclado/dedos.ts`, e um teste confere que é igual às
  colunas `mao` e `dedo` da tabela `tecla` do banco. São 4 cores, iguais nas duas mãos, mais
  o cinza do polegar. Tecla ainda não ensinada fica apagada.
- **Posição das mãos:** o aluno escolhe no seletor **Mãos** (do lado da dica, em cima ou
  embaixo do teclado), aqui ou nas [Configurações](#configurações-e-perfil-configuracoes). A escolha fica no `localStorage` (chave `treinatecla.maos`, valor
  `lado`, `cima` ou `baixo`), e trocar não pausa o treino.
- **Tela baixa:** com menos de 840 px de altura, texto e teclas encolhem, para caberem juntos
  num notebook de 1366 x 768.

Para ver os níveis 2 e 3, faça umas 3 ou 4 rodadas seguidas sem sair da tela.

### Aviso de teclado físico ausente (`/sem-teclado`)

O curso é só para teclado físico. No celular e no tablet, o app abre normal, mas a checagem
do teclado e o treino não: no lugar deles aparece o aviso "Opa, cadê o teclado?".

| Aparelho | O que acontece ao tentar treinar |
|---|---|
| Computador ou notebook | Nada muda: o aviso nem aparece |
| Celular ou tablet | Aviso, com **Ver meu progresso** e **Copiar link pro computador** |
| Apertou uma tecla de verdade no aviso | Segue para a checagem do layout e, depois dela, para o treino |

- **Como descobre:** o navegador não diz se há teclado. O app pergunta se o jeito principal de
  apontar é o dedo (`pointer: coarse`) e, se for, espera uma tecla com posição (`event.code`).
  O teclado da tela do celular não manda essa posição. O tamanho da janela não conta.
- **Quem decide é o router:** cada rota diz em `meta.precisaTeclado` se precisa de um teclado
  `'fisico'` ou já `'conferido'` (com a checagem feita). Os jogos e o teste usam o mesmo campo.
- **Notebook com tela de toque:** alguns se apresentam como tablet, principalmente no Firefox
  do Windows. Basta apertar uma tecla, e depois da checagem o aviso não volta.
- **Privacidade:** a tela só confere **se** chegou uma tecla. Não olha nem guarda qual foi.

#### Ver o aviso no PC

No Chrome ou no Edge, abra o app, aperte `F12` e depois `Ctrl + Shift + M`, escolha um
celular na lista do topo e recarregue a página. Se você já fez a checagem do teclado neste
navegador, o aviso não aparece: use uma janela anônima.

#### Ver num celular de verdade

Com o PC e o celular no mesmo Wi-Fi, rode `npx vite --host` dentro de `frontend/` (no lugar do
`npm run dev`) e abra no celular o endereço que aparece em **Network**. Se o Windows perguntar,
permita o acesso em redes privadas. Nesse endereço, que não tem HTTPS, o navegador não deixa
copiar o link, então a tela mostra o endereço por escrito.

### Checagem do teclado (`/checar-teclado`)

Antes do primeiro treino, a pessoa aperta a tecla logo à direita do L:

| O que saiu | O que acontece |
|---|---|
| `Ç` | ABNT2 confirmado |
| `;` ou outra coisa | O app avisa, mostra como trocar o layout no Windows e no Linux e deixa continuar mesmo assim. A Jornada continua avisando |
| Era outra tecla | A tela diz qual foi e pede de novo |

- **Como descobre:** o navegador informa a **posição** da tecla (`event.code`, sempre
  `Semicolon` para a vizinha do L) e o **caractere** que saiu (`event.key`). Posição certa +
  `ç` = ABNT2. Funciona igual no Chrome, no Edge e no Firefox.
- **Uma vez só:** o resultado fica no `localStorage` (chave `treinatecla.teclado`, valor
  `abnt2` ou `outro`). Sem ele, o router desvia o treino e o Módulo 0 para a checagem e, no fim
  do onboarding, devolve a pessoa para a tela que ela pediu. Para refazer, abra
  http://localhost:5173/checar-teclado.
- **Privacidade:** a tela só escuta o teclado com a caixa em foco, e guarda só o resultado.

#### Conferir os acentos à mão

Os testes automáticos imitam o Windows, o Linux e o Firefox, mas teclado de verdade só se
confere com teclado de verdade. Em cada navegador, com o layout ABNT2, abra o treino e,
com o cursor numa letra **que não seja A nem E**, aperte:

| Aperte | O recado tem que ser |
|---|---|
| só `~` | Isso aí é um acento: ele tá esperando a próxima letra. |
| `~` e depois `A` | Saiu Ã, mas aqui é ... |
| `´` e depois `A` | Saiu Á, mas aqui é ... |
| `Shift` + `~` e depois `E` | Saiu Ê, mas aqui é ... |
| `Shift` + `´` e depois `A` | Saiu À, mas aqui é ... |
| `´` e depois espaço | Saiu ´, mas aqui é ... |
| `´` e depois a letra pedida | O cursor anda, e a letra fica com o risco de erro |

A tela de treino mostra as palavras reais do módulo 1 (veja [Vocabulário](#vocabulário-ferramentasvocabulario)),
com exercício motor para a tecla que tem pouca palavra. O progresso fica salvo neste navegador
(veja [Progresso salvo no navegador](#progresso-salvo-no-navegador-modo-convidado)).

### Onboarding e Módulo 0 (`/papo-reto` e `/modulo-0`)

Quem começa do zero passa por dois passos antes do curso. O cabeçalho mostra "Passo 1 de 2" e
"Passo 2 de 2" só enquanto o onboarding não terminou:

```
Bora começar → checagem do teclado (passo 1) → Papo reto (passo 2) → Módulo 0 → Jornada
```

- **Papo reto antes de começar:** explica a curva de adaptação (quem já digita do seu jeito fica
  mais lento no começo, e isso passa). "Entendi" encerra o onboarding e leva para o Módulo 0. Se
  a checagem foi pedida pelo treino (`?depois=treino`), leva de volta para o treino. Abre também
  no celular, porque é só leitura.
- **Módulo 0 · Posicionamento das mãos**, em três partes, sem nota:

  | Parte | O que mostra |
  |---|---|
  | 1 · Ache o F e o J | O teclado com só o F e o J acesos, e como achar os risquinhos sem olhar |
  | 2 · Cada dedo tem a sua casa | Os oito dedos da casa, com as cores, e os dez dedos desenhados no teclado |
  | 3 · Testa a casa | Uma tecla da casa acende por vez, e a pessoa aperta com o dedo certo |

  O checklist da postura fica do lado nas três partes. No "Testa a casa", cada tecla acende
  `VEZES_TECLA_CASA` vezes (hoje 2, em `motor/config.ts`), nunca duas vezes seguidas. Errar só
  mostra um recado: nada é salvo nem vai para as métricas. Vale a **posição** da tecla
  (`event.code`), então funciona até num teclado que ainda não está em ABNT2.
- **O que fica salvo:** o papo reto visto e o Módulo 0 concluído, no progresso do aluno (veja
  [Progresso salvo no navegador](#progresso-salvo-no-navegador-modo-convidado)). A Jornada mostra
  o Módulo 0 como primeiro passo ou como "Concluído", com o botão "Rever". O Módulo 0 não vai
  para o banco, porque não tem teste nem nota.
- **Para ver de novo do zero:** abra uma janela anônima, ou apague a chave
  `treinatecla.progresso` no F12 (Application, Local Storage).

### Progresso salvo no navegador (modo convidado)

Sem conta, o progresso fica no `localStorage` deste navegador: fechar e abrir de novo continua
de onde parou (critério da H17). Com conta, continua sendo daqui que o app lê: o que muda
[sobe para a conta](#progresso-guardado-na-conta-post-apiprogresso) (H19), e o que foi feito em outro
computador [chega dela](#o-mesmo-progresso-em-outro-computador-get-apiprogresso) (H20).

- **Uma gaveta por dono:** quem está sem conta usa a chave `treinatecla.progresso`, e cada conta tem a
  dela (`treinatecla.progresso.conta-7`). A chave `treinatecla.progresso-dono` diz qual está aberta.
  Dentro de cada uma, um JSON que tem o número da versão do formato:

  ```json
  {
    "versao": 12,
    "comeco": { "papoRetoVisto": true, "modulo0Concluido": true },
    "aulas": { "asdf": { "partesFeitas": 9, "concluida": true } },
    "aluno": { "etapaAtual": 0, "unidades": { "f": { "tentativas": 120, "...": "..." } }, "etapas": {} },
    "sessoes": [{ "codigo": "0b9e...", "tipo": "treino", "etapaId": "asdf", "ppm": 9.8, "...": "..." }],
    "missoes": [{ "inicio": "2026-12-20", "missao": "vida-real", "resposta": "todos", "respondidaEm": "..." }],
    "mudancas": 12,
    "enviadas": 12,
    "recusou": 0,
    "recomecos": 0
  }
  ```

  | Parte | O que guarda |
  |---|---|
  | `comeco` | Papo reto visto e Módulo 0 concluído |
  | `aulas` | Até que parte o aluno foi na aula de cada módulo |
  | `aluno` | O estado do motor: módulo atual, a foto de cada tecla e bigrama, os testes aprovados e as revisões |
  | `sessoes` | O resumo de cada rodada, com os campos da tabela `sessao` (dia, tipo, nível de ajuda, PPM, precisão, travadas, se aprovou), a duração e a resposta de "usou o dedo certo?". Até a sessão chegar na conta, também quantas vezes cada tecla caiu e em quantas errou. Nunca a ordem do que foi digitado |
  | `missoes` | O que respondeu sobre a missão de cada semana (H28) |
  | `mudancas`, `enviadas` | Quantas vezes o progresso mudou, e até qual mudança a conta já tem |
  | `recusou` | O "não são meus" da pergunta sobre os treinos feitos sem conta |
  | `recomecos` | Quantas vezes o progresso da conta já tinha sido apagado quando esta cópia foi feita. `null`: sem conta, ou ainda não conversou com ela |

- **Quando grava:** quando a rodada, o teste ou uma parte da aula termina (nunca a cada tecla), ao responder a pergunta do dedo, ao clicar em "Entendi" no
  papo reto e ao concluir o Módulo 0. Rodada fechada no meio não conta.
- **O que fica de fora:** o tema, o tamanho do texto, os sons, o layout do teclado e a posição das
  mãos têm chaves próprias (`treinatecla.tema`, `.texto`, `.som`, `.teclado` e `.maos`), porque são
  do computador, não do aluno. Quem escolhe o formato do treino e o metrônomo também (`.treino`).
- **Versão do formato:** cada mudança no formato, até um campo ou um valor novo, sobe a
  `versao`, e o app ganha a conversão da versão anterior para a nova. Um app mais velho que
  encontra uma versão mais nova (outra aba com o app já atualizado) não grava por cima e pede
  para recarregar a página. As versões antigas viram a atual sozinhas, sem perder nada: a 2 (H12a)
  trouxe o `aulas`, a 3 (H13), o `dedoCerto`, a 4 (H15), as falhas da revisão e a sessão do tipo
  `revisao`, a 5 (H16), a sessão do tipo `recuperacao` e o `teclaFraca` (se sobrou tecla fraca no
  fim da sessão, sem dizer qual), a 6 (H19), o que o envio para a conta precisa, a 7 (H34), o
  `recomecos`, a 8 (H21), a sessão do tipo `foco`, a 9 (H36), a sessão do tipo `aula` e o `metaMin`
  (a meta do dia de cada sessão), a 10 (H23), a sessão do tipo `jogo`, com o jogo e os pontos, a 11
  (H27), o `formato` de cada treino (os antigos eram todos em linha corrida), e a 12 (H28), o `missoes`.
- **Quem usou o app antes da H17:** as chaves soltas `treinatecla.papo-reto` e
  `treinatecla.modulo0` viram o formato atual e são apagadas.
- **Duas abas abertas:** antes de gravar, a store relê o que está salvo, e o evento `storage`
  do navegador avisa quando a outra aba gravou. Uma rodada nunca apaga a da outra aba.
- **Quando dá problema:** tudo o que vem do `localStorage` é conferido campo por campo. Estado
  estragado: o antigo vai para `treinatecla.progresso-ilegivel`, o aluno recomeça do zero e a
  Jornada avisa. Uma sessão estranha no histórico só fica de fora. Navegador que não deixa
  gravar: o progresso vale até fechar a aba, e a Jornada mostra o aviso amarelo.

| Arquivo | O que faz |
|---|---|
| `src/progresso/formato.ts` | Funções puras: a versão, a conferência do que vem do `localStorage`, a conversão das chaves antigas e o resumo de cada sessão |
| `src/stores/progresso.ts` | A store: lê ao abrir, grava a cada mudança, ouve as outras abas e chama o motor quando a sessão termina |

#### Conferir à mão (critério da H17)

1. Abra http://localhost:5173/treino e faça duas rodadas. Anote o selo da rodada ("Rodada 3")
   e o nível da ajuda.
2. Feche o navegador inteiro (não só a aba) e abra de novo em http://localhost:5173/treino.
3. Tem que abrir na mesma rodada e no mesmo nível de ajuda. Na Jornada, o Módulo 0 continua
   do jeito que estava.
4. Para ver o que foi salvo: `F12` → **Application** → **Local Storage** →
   `http://localhost:5173` → `treinatecla.progresso`.
5. Para começar do zero: apague essa chave ali, ou abra uma janela anônima.

### Progresso guardado na conta (`POST /api/progresso`)

Quem está logado tem cada treino guardado na conta (H19). O app não espera o servidor para nada: grava no
navegador, segue, e o envio corre por fora.

```
terminou a sessão ──► grava no navegador ──► a tela segue
                              │
                              └──► POST /api/progresso ──► o banco junta com o que a conta já tem
                                        │ não deu?
                                        └──► tenta de novo sozinho: 5 s, 30 s, 2 min, 5 min...
```

- **Mandar duas vezes não duplica** (critério da H19). Cada sessão ganha um código (UUID) no navegador,
  e o banco tem `UNIQUE (usuario_id, codigo)`. Se a internet cai no meio, o app não sabe se o pedido
  chegou, e manda outra vez sem medo.
- **Junta, e nada anda para trás.** O que chega nunca apaga o que a conta já tem:

  | O quê | Qual vale |
  |---|---|
  | Papo reto, Módulo 0 e aulas | O que já foi feito continua feito |
  | Módulos | Dominado continua dominado |
  | Revisões | A que foi feita por último |
  | Cada tecla | A foto de quem treinou mais |
  | Sessões | Todas, cada uma uma vez só |
  | Missões | Uma resposta por semana, a que foi dada por último |

  A mesma regra existe dos dois lados: `ProgressoRepository.java` e `progresso/juntar.ts`.
- **O que foi feito sem conta:** quem entra e tem treinos sem conta naquele navegador vê, na Jornada,
  "Esses treinos são seus?". O app pergunta, em vez de levar sozinho, por causa do computador da escola ou
  da família: os treinos podem ser de outra pessoa. "Não são meus" só volta a perguntar se alguém treinar
  sem conta de novo.
- **Sair** manda o que falta, apaga a gaveta da conta deste navegador e mostra a de quem está sem conta
  (H20). Quem usar o computador depois não vê o progresso, nem no `F12`, nem mistura com ele. Se algum
  treino não conseguiu subir, a gaveta fica: ela é a única cópia, e sobe quando a pessoa entrar de novo.
  **Login que venceu** não troca nada: a pessoa continua treinando de onde parou.
- **Nunca na conta errada:** o progresso só vai com o token da conta dona dele. Se outra pessoa entrou em
  outra aba, o envio para.
- **Sessão impossível fica de fora,** e o resto entra: acima de 250 PPM
  (`treinatecla.treino.ppm-maximo`) ou com mais acertos que caracteres. Enquanto não há ranking, o servidor
  confia no resto (doc 02, seção 1.2).

**Por que SQL à mão, e não JPA?** A regra de juntar cabe no próprio comando (`INSERT ... ON DUPLICATE KEY
UPDATE`), sem buscar antes. E são muitas linhas pequenas: um convidado antigo chega com dezenas de sessões,
cada uma com umas 20 a 50 teclas e transições. A lista vai num parâmetro só, em JSON, e o `JSON_TABLE` do MySQL
transforma ela em tabela: são 7 comandos, e não milhares.

| Arquivo | O que faz |
|---|---|
| `treino/controller/ProgressoController.java` | O endereço. De quem é o progresso, só o token diz |
| `treino/service/ProgressoService.java` | Tudo ou nada, um pedido do aluno por vez, e a sessão impossível de fora |
| `treino/repository/ProgressoRepository.java` | O SQL que junta |
| `frontend/src/progresso/juntar.ts` | A mesma regra, para levar o que foi feito sem conta e para receber o que a conta tem |
| `frontend/src/progresso/envio.ts` | O que falta mandar, no formato da API, em lotes de 50 sessões |
| `frontend/src/stores/envio.ts` | Quando mandar, quando buscar e quando tentar de novo |
| `frontend/src/components/jornada/CartaoLevar.vue` | "Esses treinos são seus?" |
| `frontend/src/components/jornada/FaixaProgresso.vue` | Onde o progresso está: só aqui, na conta, esperando a internet ou o login |

#### Conferir à mão (critério da H19)

Com o banco, o Mailpit, o backend e o frontend de pé:

1. Numa janela anônima, abra http://localhost:5173, passe pela checagem do teclado e faça a aula do
   Módulo 1 e duas rodadas de treino, sem entrar na conta.
2. Entre na sua conta (ou [crie uma](#conferir-à-mão-critério-da-h33b)). Na Jornada aparece
   **"Esses treinos são seus?"**. Clique em **Levar pra minha conta**: a faixa diz "Tudo guardado na sua conta."
3. Veja no banco. O número das duas colunas tem que ser igual, e igual ao de treinos que você fez:

   ```sql
   SELECT u.email, COUNT(*) AS sessoes, COUNT(DISTINCT s.codigo) AS diferentes
   FROM sessao s JOIN usuario u ON u.id = s.usuario_id
   GROUP BY u.email;
   ```

4. **Mandar de novo não duplica.** No `F12` → **Application** → **Local Storage**, abra a chave
   `treinatecla.progresso.conta-...`, troque o `"enviadas"` para `0` e recarregue a página. O navegador manda
   tudo outra vez (aba **Network**, `progresso`, `204`), e a consulta do passo 3 dá os mesmos números.
5. **Sem servidor.** Abra o treino, pare o backend (`Ctrl + C`), termine a rodada e volte para a Jornada: a
   faixa diz que 1 treino espera. Suba o backend: em até 5 minutos, ou ao recarregar, ele sobe sozinho.
6. **Sair.** Pelo círculo no alto, clique em **Sair** e abra a Jornada: está zerada. Entre de novo: volta de
   onde parou.

### O mesmo progresso em outro computador (`GET /api/progresso`)

Entrou na conta em qualquer computador, continua de onde parou (H20):

```
entrou, abriu o app ou voltou para a janela
        │
        ├──► manda o que falta ──► POST /api/progresso
        │
        └──► busca ──► GET /api/progresso ──► junta com o que está aqui ──► a tela se atualiza
```

- **Primeiro manda, depois busca.** Se a busca der problema, o treino já está guardado. Só na primeira conversa
  de um navegador com a conta é o contrário: ele precisa saber em qual recomeço ela está
  (veja [Apagar o progresso](#apagar-o-progresso)).
- **Junta, e não troca.** O que chega passa pela mesma regra do envio (`juntar.ts`): treinou nos dois
  computadores, os treinos somam, e nada anda para trás. No empate, vale o da conta, e é isso que deixa os dois
  iguais.
- **Fecha o módulo, se for o caso.** Um teste aprovado em cada computador, os dois sem internet, pode
  completar o módulo só na hora de juntar.
- **Computador novo espera.** Sem nada para mostrar, a Jornada diz "Buscando seu progresso na conta..." e só
  depois abre os módulos. Assim, quem está no Módulo 4 não vê o 1 e acha que perdeu tudo. Se o servidor não
  responder, dá para tentar de novo ou treinar assim mesmo: o que a conta tem entra quando chegar.
- **Computador já usado não espera:** abre na hora com o que tem, e a busca corre por fora. A faixa da Jornada
  conta quantos treinos chegaram ("Chegaram 3 treinos da sua conta."), uma vez só.
- **Voltar para a janela também busca,** no máximo a cada 30 segundos (`INTERVALO_BUSCA_MS`). É o que atualiza o
  computador de casa que ficou aberto enquanto a pessoa treinava no trabalho.
- **Vem tudo, sempre.** Medido com um ano de treino (3.650 sessões): 189 KB na rede e uns 40 ms no servidor.
  Mandar só a diferença seria mais código para um problema que ainda não existe.
- **O que não vem:** as escolhas das Configurações e o layout do teclado, que são de cada computador. Por isso a
  checagem do teclado aparece de novo no computador novo.
- **Conferido antes de usar:** o que chega passa pela mesma conferência do que está salvo no navegador. Se não
  fizer sentido (app aberto há dias, servidor já atualizado), o progresso que está aqui não é tocado.

| Arquivo | O que faz |
|---|---|
| `treino/service/ProgressoService.java` | `buscar`: as consultas veem o banco no mesmo instante |
| `frontend/src/progresso/chegada.ts` | O que veio da API, no formato do navegador |
| `frontend/src/progresso/juntar.ts` | `receberDaConta`: junta sem marcar nada para mandar de volta |
| `frontend/src/stores/envio.ts` | Quando buscar, e quem está esperando |
| `frontend/src/components/jornada/EsperaDaConta.vue` | "Buscando seu progresso na conta..." e o aviso de quando não dá |

#### Conferir à mão (critério da H20)

Dois navegadores fazem o papel de dois computadores: o Chrome normal ("casa") e uma **janela anônima**, ou o
Edge ("trabalho").

1. **Casa:** entre na sua conta e faça duas rodadas de treino. A faixa diz "Tudo guardado na sua conta."
2. **Trabalho:** abra http://localhost:5173/entrar e entre na mesma conta. A Jornada abre no mesmo módulo, com
   as mesmas precisões em "Teclas do módulo", e a faixa diz quantos treinos chegaram.
3. **Trabalho:** clique em **Continuar treino**. O navegador é novo, então primeiro vem a checagem do teclado.
   Faça uma rodada inteira.
4. **Casa:** clique na janela que ficou aberta na Jornada. Em menos de um segundo, a faixa vira "Chegou 1 treino
   da sua conta."
5. **Trabalho:** clique em **Sair**. No `F12` → **Application** → **Local Storage**, não sobrou nenhuma chave
   `treinatecla.progresso.conta-...`.
6. **Sem servidor.** Pare o backend (`Ctrl + C`), abra outra janela anônima e tente entrar: a tela diz que não
   deu para falar com o servidor. Para ver a espera da Jornada: com o backend de pé, no `F12` → **Network**, troque
   "No throttling" por **3G**, e entre.

### Configurações e perfil (`/configuracoes`)

Tudo vale na hora do clique, sem botão de salvar (H34). A tela também funciona no celular.

| O quê | Onde fica | Detalhe |
|---|---|---|
| Tema | `treinatecla.tema` | Escuro, claro ou igual ao sistema. "Igual ao sistema" troca junto com o Windows, sem recarregar |
| Tamanho do texto no treino | `treinatecla.texto` | Menor (80%), normal ou maior (125%). Só o texto que a pessoa digita; para a página inteira, o zoom do navegador resolve |
| Sons do treino | `treinatecla.som` | Barulhinho de tecla e som quando erra. Os dois começam desligados |
| Acessibilidade | `treinatecla.acessibilidade` | As quatro opções da H30: veja [Acessibilidade](#acessibilidade) |
| Mãos | `treinatecla.maos` | O mesmo do seletor da tela de treino |
| Layout do teclado | `treinatecla.teclado` | Mostra o que a checagem descobriu, e refaz |
| Nome e senha | Conta | Só para quem está logado |

- **Do computador, e não da conta:** as seis primeiras ficam no `localStorage` e não sobem. A pessoa pode querer
  claro no trabalho e escuro em casa.
- **O som é feito na hora** (Web Audio), sem arquivo para baixar nem licença para cuidar. Se errar com os dois
  ligados, toca só o do erro. Navegador sem áudio fica mudo, e o treino segue.
- **Mudar a senha pede a atual.** Quem senta num computador que ficou aberto não consegue tomar a conta, nem ficar
  chutando: são 5 tentativas em 15 minutos, o mesmo limite do login. Os outros computadores saem da conta, este
  continua, e o aviso vai por e-mail.
- **Trocar o e-mail** ainda não dá: vai precisar confirmar o novo por link.

#### Apagar o progresso

Pede para escrever **APAGAR**. Com conta, apaga nela e em todos os computadores; a conta continua. As escolhas das
Configurações ficam.

O difícil é o outro computador. A regra é juntar, e nada anda para trás, então a cópia antiga dele devolveria tudo.
Por isso cada conta tem o **número do recomeço** (`comeco_curso.recomecos`), que sobe a cada vez que a pessoa apaga:

```
casa      apaga ──► DELETE /api/progresso ──► a conta vai do recomeço 0 para o 1
trabalho  (ainda no recomeço 0) ──► POST ──► 409: essa cópia é de antes de apagar
trabalho  busca ──► recomeço 1, diferente do seu ──► joga a cópia fora e fica com a da conta
```

- **Primeiro na conta, depois no navegador.** Se o servidor não responder, nada é apagado, e a tela avisa.
- **Treino feito sem internet no outro computador, antes de ele saber,** é da cópia antiga: sai junto com ela.
- **Computador novo não perde nada:** a gaveta nasce sem número (`null`), busca o da conta primeiro, e aí junta.

| Arquivo | O que faz |
|---|---|
| `frontend/src/views/ConfiguracoesView.vue` | A tela |
| `frontend/src/components/configuracoes/` | O perfil, os formulários de nome e senha, os sons, a acessibilidade e o apagar |
| `frontend/src/stores/tema.ts`, `texto.ts`, `som.ts`, `acessibilidade.ts`, `maos.ts` | Cada escolha, salva neste navegador |
| `frontend/src/som/sintetizador.ts` | A receita dos dois sons |
| `frontend/src/stores/envio.ts` | `apagarTudo`: primeiro na conta, depois aqui |
| `frontend/src/progresso/juntar.ts` | `ehDeOutroRecomeco`: quando a cópia daqui não vale mais |
| `treino/service/ProgressoService.java` | `apagar`, e o `juntar` que recusa a cópia antiga |
| `conta/service/SenhaService.java` | `mudar`: a troca de senha de quem está logado |

#### Conferir à mão (critério da H34)

O Chrome normal faz o papel de "casa", e uma **janela anônima**, o de "trabalho".

1. **Casa:** entre na sua conta e abra o círculo com a sua inicial → **Configurações**. Escolha **Igual ao sistema**,
   **Maior** e ligue os dois sons (cada um toca uma amostra). Feche o navegador e abra de novo: tudo continua.
2. No Windows, vá em **Configurações → Personalização → Cores** e troque o modo: o app troca junto.
3. Faça uma rodada de treino e erre de propósito: o texto está maior, e o erro tem outro som.
4. **Mudar nome** e **Mudar senha**. Com a senha atual errada, o recado aparece embaixo do campo. Com a certa, chega
   o aviso no Mailpit (http://localhost:8025).
5. **Trabalho:** entre na mesma conta, com a senha nova, e espere os treinos chegarem na Jornada. Deixe aberto.
6. **Casa:** em **Apagar todo o meu progresso**, escreva `APAGAR` e confirme. A Jornada volta para o começo.
7. **Trabalho:** espere 30 segundos, clique em outra janela e volte para esta. A Jornada também recomeça. Volte para
   a de casa: nada reapareceu.
8. No banco, a conta ficou no recomeço 1, e sem nenhuma sessão:

   ```sql
   SELECT u.email, c.recomecos, (SELECT COUNT(*) FROM sessao s WHERE s.usuario_id = u.id) AS sessoes
   FROM usuario u JOIN comeco_curso c ON c.usuario_id = u.id;
   ```

### Acessibilidade

Fora do treino, dá para usar o app inteiro só com o teclado (critério da H30), e quatro opções nas **Configurações**
mudam a tela para quem precisa. Tudo começa como o app sempre foi: quem não mexer não vê diferença.

| Opção | Começa | O que muda | Atributo na `<html>` |
|---|---|---|---|
| Reduzir animações | Igual ao sistema | Sem tremida, confete nem deslize. Na Chuva, as palavras continuam caindo | `data-animacoes="menos"` |
| Contraste alto | Desligado | Outras cores, uma versão para cada tema: texto com pelo menos 7 de contraste, e borda com pelo menos 3 | `data-contraste="alto"` |
| Roxo mais fácil de ler | Desligado | No tema escuro, texto roxo e botão roxo passam de 4,5 (o mínimo da WCAG, nível AA) | `data-roxo="legivel"` |
| Sublinhar o caractere atual | Ligado | O risco embaixo da letra da vez no treino, na Chuva de palavras e na Torre de precisão | `data-sublinhar="nao"` |

- **Quem muda a tela é o CSS.** A store só marca os atributos, e o `identidade.css` troca as variáveis. Nenhum componente
  sabe que as opções existem. O script do `index.html` marca antes de a página aparecer, para não piscar.
- **Animação nova já nasce obedecendo:** a regra está no `base.css` e vale para a página toda.
- **Sem as opções, o roxo do tema escuro fica um pouco abaixo do mínimo:** 4,47 no botão, 4,42 no link e 4,00 no menu, de
  4,5. É escolha do projeto (a cor da marca). O tema claro já passa.
- **Três roxos no `identidade.css`:** `--roxo` (logo, bordas, barras), `--roxo-texto` (texto e ícone) e `--roxo-botao`
  (fundo com texto em cima). O teste falha se trocar um pelo outro.
- **Sem o mouse:** o primeiro Tab de cada tela é **Pular pro conteúdo**. Na troca de tela, o foco vai para o conteúdo
  novo, e o leitor de tela diz o nome dela.
- **Os gráficos têm tabela:** "Ver os números em tabela", embaixo de cada um, na tela Progresso.

| Arquivo | O que faz |
|---|---|
| `frontend/src/stores/acessibilidade.ts` | Guarda as escolhas e marca os atributos |
| `frontend/src/components/configuracoes/EscolhaAcessibilidade.vue` | As quatro caixinhas |
| `frontend/src/assets/identidade.css`, `base.css` | As cores e medidas de cada opção, e a regra das animações |
| `frontend/src/App.vue` | O "Pular pro conteúdo" e o foco na troca de tela |

#### Conferir à mão (critério da H30)

1. **Largue o mouse.** Na Jornada, recarregue com F5 e aperte Tab: aparece **Pular pro conteúdo**. Enter, e o próximo
   Tab já cai no conteúdo.
2. Volte com Shift+Tab até o menu e entre em cada tela com Enter. Em todas, o contorno mostra onde você está, e dá
   para chegar em todo botão. Em **Progresso**, abra **Ver os números em tabela** com Enter.
3. Em **Configurações**, chegue na caixa **Acessibilidade** com o Tab e ligue **Contraste alto** com a barra de espaço.
   A cor muda na hora. Recarregue: continua, sem piscar. Troque o tema e veja o outro.
4. Desligue o contraste e ligue **Roxo mais fácil de ler**, no tema escuro: mudam os textos roxos e os botões. O logo não.
5. Ligue **Reduzir animações** e erre uma tecla no treino: a letra fica vermelha, sem tremer.
6. Desligue **Sublinhar o caractere atual**: no treino, sobra só o fundo roxo na letra da vez. Ligue de novo e abra a
   Chuva de palavras: a próxima letra tem o risco.

### Privacidade, termos e excluir a conta (`/privacidade` e `/termos`)

As duas páginas são texto, mas cada frase é uma promessa que o código cumpre (H29). Mudou o que o app guarda, ou por
quanto tempo? A página muda junto.

| O que a política promete | Quem cumpre |
|---|---|
| Excluir a conta apaga tudo do servidor, na hora | `ON DELETE CASCADE` em toda tabela com dado do aluno. O `MigracoesTests` fica vermelho se uma tabela nova esquecer |
| O e-mail de quem não terminou o cadastro some em 24 h + 1 h | `FaxinaDeDados`, de hora em hora (`treinatecla.faxina.*`) |
| O endereço de rede das tentativas some em menos de 2 h | Só na memória, em janelas de 15 minutos, e a mesma faxina |
| Sem conta, nada do treino sai do navegador | O progresso só vai para a API com login |

- **Excluir a conta** fica em Configurações → Privacidade e dados. Pede para escrever **EXCLUIR** e a senha. A palavra
  é contra o clique sem querer, e só a tela confere. A senha é contra quem senta num computador que ficou aberto, e
  quem confere é a API: 5 chutes em 15 minutos, na mesma contagem de mudar a senha.
- **Os outros computadores** saem da conta no próximo pedido. A cópia que ficou no navegador de lá, só a pessoa tira:
  com o login vencido, aparece **Tirar a conta deste navegador** nas Configurações.
- **O aceite dos termos** é na tela em que a conta nasce. O banco guarda a versão do texto (a data) e quando foi
  (`usuario.termos_versao` e `termos_aceitos_em`). Contas de antes da H29 ficam com `NULL`.
- **Mudou um dos textos?** Troque a data em dois lugares, juntos: `VERSAO_TERMOS` (`frontend/src/legal.ts`) e
  `treinatecla.termos.versao` (`application.properties`). Um teste confere. Quem estava com o texto antigo na tela
  recebe "Os termos mudaram enquanto essa página estava aberta".
- **Falta antes do beta público:** o e-mail de contato (`CONTATO`, em `frontend/src/legal.ts`). Enquanto for `null`, as
  duas páginas mostram o selo "Rascunho", e a página Sobre fica sem o "Fala com a gente".

| Arquivo | O que faz |
|---|---|
| `frontend/src/legal.ts` | A versão dos textos, o responsável e o contato |
| `frontend/src/views/PrivacidadeView.vue`, `TermosView.vue` | Os textos |
| `frontend/src/components/configuracoes/ExcluirConta.vue`, `TirarConta.vue` | Os dois botões |
| `conta/service/ContaService.java` | `excluir`: confere a senha, apaga e avisa por e-mail |
| `conta/service/FaxinaDeDados.java` | Apaga o que venceu, de hora em hora |

#### Conferir à mão (critério da H29)

Com o banco, o Mailpit, o backend e o frontend de pé. O Chrome normal faz o papel de "casa", e uma **janela anônima**,
o de "trabalho".

1. Abra http://localhost:5173/privacidade e http://localhost:5173/termos (os dois estão no rodapé) e leia os textos.
2. Em **Criar conta**, use um e-mail novo e abra o link no Mailpit (http://localhost:8025). Escolha nome e senha **sem**
   marcar a caixinha dos termos: o recado aparece nela. Marque e crie a conta.
3. Veja o aceite no banco:

   ```sql
   SELECT id, email, termos_versao, termos_aceitos_em FROM usuario;
   ```

4. **Trabalho:** entre na mesma conta e deixe aberto.
5. **Casa:** faça uma rodada de treino e abra **Configurações**. Em **Excluir minha conta**, escreva `EXCLUIR` com uma
   senha errada: o recado aparece no campo. Com a certa: "Pronto, conta excluída".
6. Rode de novo a consulta do passo 3: a conta sumiu. Troque o `7` pelo `id` que apareceu lá: zero em tudo.

   ```sql
   SELECT (SELECT COUNT(*) FROM sessao WHERE usuario_id = 7) AS sessoes,
          (SELECT COUNT(*) FROM estado_unidade WHERE usuario_id = 7) AS teclas,
          (SELECT COUNT(*) FROM login_aberto WHERE usuario_id = 7) AS logins;
   ```

7. No Mailpit, chegou "Sua conta do TreinaTecla foi excluída".
8. **Trabalho:** recarregue a página e abra **Configurações**: "Seu login venceu". Clique em **Tirar a conta deste
   navegador** e em **Tirar mesmo**: a tela volta a ser a de convidado.

### Conta e login (`/entrar`)

A conta é opcional: o curso inteiro funciona sem ela. Com ela, o progresso também fica guardado no
servidor: veja [Progresso guardado na conta](#progresso-guardado-na-conta-post-apiprogresso).

Quem está logado tem duas chaves, como num prédio:

| | Token de acesso (JWT) | Código de renovação |
|---|---|---|
| É como | O crachá do dia | A chave de casa |
| Vale | 15 minutos | 30 dias com **Continuar conectado**; sem marcar, até fechar o navegador (no máximo 12 horas) |
| Onde fica | Na memória da página, e vai no cabeçalho `Authorization` de cada pedido | Num cookie que o JavaScript não lê |
| Para que serve | Abrir os endereços da API | Só para pegar outro token (`/api/auth/refresh`) ou sair |

```
entrar ──► confere a senha ──► token (no corpo) + código (no cookie)
                                  │
     15 minutos depois ──► /api/auth/refresh ──► token novo + código novo (o velho morre)
```

**O que protege a conta** (critério de segurança da DEC-205):

- **Senha só como hash:** bcrypt, custo 12. Nem quem lê o banco descobre a senha.
- **O código também:** na tabela `login_aberto` fica só o SHA-256 dele.
- **Código velho derruba o login.** Ele troca a cada uso. Se um código já trocado reaparece, alguém
  guardou uma cópia, e o servidor encerra aquele login. Duas abas renovando juntas têm uma folga de
  30 segundos.
- **Chave dos tokens sorteada quando a API sobe:** não existe segredo no repositório para vazar. A
  API reiniciou? O navegador pega outro token com o cookie, sem ninguém perceber.
- **Limite de tentativas:** 5 erros no mesmo e-mail e na mesma rede, e a API pede para esperar até
  15 minutos. Há um limite mais folgado por rede e outro por e-mail.
- **Não entrega quem tem conta:** no login, senha errada e e-mail sem conta recebem a mesma resposta,
  no mesmo tempo. No cadastro também: veja [Criar conta](#criar-conta-entrar-e-terminar-conta).
- **Senha óbvia não passa:** mínimo de 8 caracteres, e nada de `Senha@123`, `flamengo10`, fileira do
  teclado ou o próprio nome. Não exige maiúscula nem símbolo: frase é melhor.
- **Tudo fechado, menos uma lista:** endereço novo já nasce pedindo login. O `PortasFechadasTests`
  bate em todos sem login e reclama se algum abrir.
- **Um aluno nunca vê os dados de outro:** o id do aluno sai sempre do token, assinado pelo servidor
  (`AlunoLogado`), e nenhum endereço aceita receber esse id.

Todos os números ficam no `application.properties` (`treinatecla.login.*`).

| Arquivo | O que faz |
|---|---|
| `compartilhado/seguranca/SegurancaConfig.java` | Quais endereços abrem sem login |
| `compartilhado/seguranca/AlunoLogado.java` | Quem está fazendo o pedido. É tudo o que os outros módulos sabem do login |
| `compartilhado/erro/TratadorDeErros.java` | Todo erro no mesmo formato (Problem Details), em português |
| `conta/service/LoginService.java` | Entrar, renovar e sair |
| `conta/service/ContaService.java` | Consultar a conta de quem está logado, e mudar o nome |
| `conta/service/RegrasDaSenha.java` | Que senha serve |
| `conta/service/LimiteDeTentativas.java` | O freio contra quem tenta adivinhar |
| `frontend/src/stores/conta.ts` | Quem está logado neste navegador |
| `frontend/src/components/layout/MenuConta.vue` | O círculo com a inicial: nome, e-mail, Configurações e Sair |

#### Conferir à mão (critério da H18)

Com o banco, o Mailpit, o backend e o frontend de pé:

1. Crie uma conta, seguindo os passos 1 a 5 de [Criar conta](#conferir-à-mão-critério-da-h33b).
2. Saia, pelo círculo da sua inicial no alto. Em **Entrar**, use o mesmo e-mail e a senha, marque
   **Continuar conectado** e entre.
3. Feche o navegador inteiro e abra http://localhost:5173 de novo: continua logado.
4. Abra uma segunda aba, clique no círculo e em **Sair**: a primeira aba sai junto.
5. Entre de novo **sem** marcar **Continuar conectado**, feche o navegador inteiro e abra: saiu. (Se
   o seu navegador estiver configurado para reabrir as abas da última vez, ele guarda o cookie; aí
   quem encerra é o servidor, em 12 horas.)
6. Erre a senha 5 vezes. Na sexta, nem a senha certa entra: a tela pede para esperar. Para não
   esperar, reinicie o backend: a contagem fica na memória.
7. Veja no banco que a senha não está lá:

   ```sql
   SELECT nome, email, senha_hash FROM usuario;
   ```

8. No PowerShell, veja o token abrindo a conta, e a porta fechada sem ele. Troque o e-mail e a senha
   pelos que você criou:

   ```powershell
   $corpo = @{ email = 'voce@teste.com'; senha = 'sua senha'; continuarConectado = $false } | ConvertTo-Json
   $acesso = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/login -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($corpo))
   Invoke-RestMethod -Uri http://localhost:8080/api/me -Headers @{ Authorization = "Bearer $($acesso.token)" }

   # Sem o token: 401
   curl.exe -s -i http://localhost:8080/api/me
   ```

### Criar conta (`/entrar` e `/terminar-conta`)

```
Criar conta ──► digita o e-mail ──► chega um link ──► escolhe nome e senha ──► a conta nasce,
                                     (24 horas,                                  e já entra
                                      uma vez só)
```

**Sem o clique no link, a conta não existe.** Até lá há só uma linha na tabela `cadastro_pendente`, com o
e-mail, o hash do código e o prazo. Isso resolve três coisas:

- **Ninguém descobre quem tem conta.** A tela diz "Mandamos um link" sempre, e a API responde `202` antes
  de olhar o banco, então nem o tempo entrega. Quem já tem conta recebe outro e-mail: "Você já tem conta".
- **Ninguém cria conta com o e-mail dos outros.** É por isso que a senha vem depois do clique. Se ela
  viesse antes, alguém digitaria o seu e-mail e uma senha dele, você clicaria no link sem desconfiar, e a
  sua conta nasceria com uma senha que ele sabe.
- **E-mail digitado errado aparece na hora,** e não no dia em que a pessoa esquecer a senha.

O link segue as mesmas regras do link da senha, explicadas logo abaixo: sorteado, guardado como hash,
depois do `#`, e só o último pedido vale. O e-mail da conta sai do link, nunca do formulário do passo 2.

- **Limite de pedidos:** 5 por e-mail e 40 por rede, a cada 15 minutos.
- **E-mail de quem desistiu não fica guardado:** a cada pedido novo, e também de hora em hora, a API apaga os vencidos.
- **Dois pedidos no mesmo instante:** às vezes o MySQL trava os dois (deadlock) e desfaz um. O
  `DepoisDaResposta` tenta de novo, até 3 vezes, para ninguém ficar sem o e-mail.

Os números ficam no `application.properties` (`treinatecla.cadastro.*`).

| Arquivo | O que faz |
|---|---|
| `conta/service/CadastroService.java` | Pedir o link, conferir e criar a conta |
| `compartilhado/DepoisDaResposta.java` | A fila do que roda depois da resposta. O "Esqueci minha senha" usa também |
| `frontend/src/components/conta/FormularioConta.vue` | O formulário das duas abas |
| `frontend/src/components/conta/ConfereEmail.vue` | "Confere seu e-mail": mandar de novo, corrigir o e-mail ou entrar |
| `frontend/src/views/TerminarContaView.vue` | A tela que abre pelo link |
| `frontend/src/composables/useLinkDoEmail.ts` | Confere o link ao abrir. A tela da senha nova usa também |

#### Conferir à mão (critério da H33b)

Com o banco, o Mailpit, o backend e o frontend de pé:

1. Abra http://localhost:5173/entrar, clique em **Criar conta** e envie em branco: cada campo diz o que
   falta.
2. Digite um e-mail (pode ser inventado), marque os 13 anos e clique em **Criar conta**: aparece "Confere
   seu e-mail".
3. A conta ainda não existe. Veja no banco: o e-mail está na primeira tabela e não está na segunda.

   ```sql
   SELECT email, expira_em FROM cadastro_pendente;
   SELECT nome, email FROM usuario;
   ```

4. Clique em **Mandar de novo** e abra http://localhost:8025: chegaram dois e-mails. O link do primeiro
   mostra "Esse link não vale mais".
5. Abra o link do segundo e marque os termos. Tente a senha `flamengo10`: não passa. Escolha nome e senha de verdade: você cai
   na Jornada, já logado, e a aba que estava em "Confere seu e-mail" vai junto.
6. Clique de novo no link que você usou: "Esse link não vale mais", com o botão **Entrar**.
7. Numa **janela anônima**, tente criar outra conta com o mesmo e-mail: a tela é igualzinha à do passo 2,
   mas o e-mail que chega é "Você já tem conta no TreinaTecla".
8. Ainda nela, clique em **Errei o e-mail**: o formulário volta com o e-mail lá, pronto para corrigir.

### Esqueci minha senha (`/esqueci-senha` e `/nova-senha`)

```
Recuperar senha ──► digita o e-mail ──► chega um link ──► cria a senha nova ──► já entra
                                         (30 minutos,      (os outros computadores
                                          uma vez só)       saem da conta)
```

Quem abre o link prova que lê aquele e-mail. Por isso, o código que vai nele é tratado como uma senha:

- **Sorteado e guardado só como hash:** 256 bits de sorteio, e na tabela `pedido_senha` fica só o SHA-256.
- **Vale 30 minutos, uma vez só, e só o último:** a tabela tem uma linha por conta. Pedir outro link
  troca a linha, e usar o link apaga.
- **Ninguém descobre quem tem conta:** a resposta é a mesma com ou sem conta. E no mesmo tempo, porque
  procurar a conta e mandar o e-mail acontecem numa fila, depois de a resposta sair.
- **O código não fica em log:** no link, ele vem depois do `#`, a parte do endereço que o navegador não
  manda para servidor nenhum. Para a API, ele vai no corpo de um POST.
- **O link nunca sai do pedido:** o começo dele vem do `application.properties`
  (`treinatecla.email.endereco-do-app`). Se viesse do cabeçalho `Host`, quem ataca mandaria a pessoa
  para um site falso.
- **Trocar a senha derruba todos os logins** e manda um segundo e-mail avisando. O token que já estava
  com alguém ainda abre a API por até 15 minutos, porque um JWT entregue não tem como ser cancelado.
- **Limite de pedidos:** 5 por e-mail e 30 por rede, a cada 15 minutos, para ninguém encher a caixa de
  entrada de outra pessoa.

**O e-mail** sai em HTML (claro e escuro) e em texto puro. A versão escura aparece quando o aparelho está
no modo escuro e o programa de e-mail entende isso (o Apple Mail, por exemplo). O Gmail não entende: nele
vale a clara, e no celular ele mesmo pode escurecer as cores. O desenho está em
`backend/src/main/resources/email/modelo.html`, que abre direto no navegador.

**Para onde o e-mail vai:** no desenvolvimento, para o **Mailpit** (http://localhost:8025), uma caixa de
entrada de mentira que sobe junto com o banco. Nada chega no Gmail de ninguém. Em produção (H31), o
serviço de verdade entra por variável de ambiente (`SPRING_MAIL_HOST` e companhia), sem mudar código.

Os números ficam no `application.properties` (`treinatecla.senha.*`).

| Arquivo | O que faz |
|---|---|
| `conta/service/SenhaService.java` | Pedir, conferir e trocar |
| `conta/service/EmailsDaConta.java` | O texto dos e-mails |
| `conta/service/CodigoSecreto.java` | Sorteia o código e calcula o hash. O login e o cadastro usam também |
| `compartilhado/email/ModeloDeEmail.java` | Põe o texto dentro do desenho |
| `compartilhado/email/EnviadorDeEmail.java` | Entrega para o servidor de e-mail |
| `frontend/src/views/EsqueciSenhaView.vue` | Pedir o link |
| `frontend/src/views/NovaSenhaView.vue` | A tela que abre pelo link |

#### Conferir à mão (critério da H33)

Com o banco, o Mailpit, o backend e o frontend de pé, e uma conta criada (H33b):

1. Entre na conta numa **janela anônima** e deixe aberta: ela faz o papel do outro computador.
2. Na janela normal, abra http://localhost:5173/entrar e clique em **Recuperar senha**. Digite o e-mail da
   conta e clique em **Mandar o link**.
3. Abra http://localhost:8025: o e-mail está lá. Para ver a versão escura, ponha o Windows no modo escuro.
4. Clique em **Criar senha nova** no e-mail. Digite duas senhas diferentes: a tela avisa. Tente
   `flamengo10`: não passa. Crie uma de verdade: você cai na Jornada, já logado.
5. Recarregue a janela anônima: ela saiu da conta.
6. No Mailpit chegou o segundo e-mail, "Sua senha do TreinaTecla mudou".
7. Clique de novo no link do primeiro e-mail: "Esse link não vale mais".
8. Peça o link para um e-mail que não tem conta: a tela diz a mesma coisa, e nada chega no Mailpit.

### Sobre e créditos (`/sobre`)

Quem faz o TreinaTecla e o que nele não é nosso: as palavras, as fontes e as bibliotecas (H37).

- **Critério:** tudo o que é de terceiros e chega no navegador do aluno tem autor e licença na página. O
  `creditos.spec.ts` monta o app como na produção, pega a lista de pacotes que o Vite achou e compara com os créditos.
- **Texto das licenças:** a MIT e a OFL pedem que ele acompanhe o app. Ele vem direto do pacote instalado
  (`import('.../LICENSE?raw')`), sem cópia no repositório: atualizou a biblioteca, o texto vai junto.
- **Entrou biblioteca nova?** O teste fica vermelho e diz o nome. Some um item em `BIBLIOTECAS`.
- **O backend fica de fora:** Spring, MySQL e companhia rodam no servidor e não vão para o navegador.

| Arquivo | O que faz |
|---|---|
| `frontend/src/creditos.ts` | A lista: nome, autor, para que serve, licença |
| `frontend/src/components/sobre/ListaCreditos.vue` | Desenha uma parte da lista e abre o texto da licença |
| `frontend/src/views/SobreView.vue` | A página |
| `frontend/src/legal.ts` | O link da SquadTech (`GITHUB`) e o e-mail (`CONTATO`) |

#### Conferir à mão (critério da H37)

Só com o frontend de pé (`npm run dev`):

1. Abra http://localhost:5173 e clique em **Sobre**, no rodapé.
2. Leia o texto da equipe e clique em **SquadTech Founders no GitHub**. Volte.
3. Em **O código**, clique em **Licença MIT** do Vue: o texto aparece, com o nome do autor.
4. Troque o tema e diminua a janela até ficar com largura de celular: nada passa da borda.
5. Clique em **Bora treinar**: abre a Jornada.

### Vocabulário (`ferramentas/vocabulario/`)

As palavras do curso são de verdade, e nenhuma pede tecla que o aluno ainda não aprendeu (RN01).
A lista sai de uma regra só (doc 01 §12.1):

```
palavra do wordfreq  →  que o dicionário VERO aceita  →  e que não está na lista de bloqueio
```

| Etapa | O que faz |
|---|---|
| Frequência | Palavras do português no **wordfreq 3.1.1**, com Zipf de 3 para cima (uma vez a cada milhão de palavras). Abaixo disso entra palavra que ninguém conhece |
| Formato | Só minúsculas, letras do ABNT2 e os acentos; 2 letras ou mais, com vogal (tira `kg`, `km`) |
| Dicionário | Só fica o que o **VERO** (o corretor do LibreOffice) aceita: sai `the`, `vc`, `nao` |
| Bloqueio | `bloqueio.txt`: palavrão, xingamento, ofensa, gíria sexual, drogas e suicídio, nome próprio, sigla, pedaço de palavra (`usá`, de `usá-lo`) e palavra que só aparece por causa de texto em outra língua (`are`, `too`). Regra moderada: `pau`, `vaca` e `sexo` ficam, e estrangeirismo do dia a dia também (`flash`, `show`, `internet`) |

Resultado: **25.880 palavras**. A linha central libera 43, e o módulo 1 já tem 10 (`da`, `as`,
`das`, `asa`, `asas`, `dada`, `dadas`, `fada`, `fadas`, `assada`). O J e o K quase não têm
palavra: o treino completa com exercício motor (doc 01 §12.3).

Como a lista chega ao aluno:

```
importar.py ──► R__vocabulario.sql ──► Flyway ──► tabela palavra ──► GET /api/vocabulario ──► navegador
 (só quando      (no repositório)     (sobe com   (máscara de       (ETag + gzip:             (filtra pela
  muda a lista)                        a API)      bits, Zipf)       ~250 KB, 304 se igual)    máscara)
```

- **Máscara de bits:** cada tecla é um bit (tabela `tecla`) e cada palavra guarda a soma dos bits
  que exige, contando a tecla morta do acento e o Shift. O navegador transforma as teclas já
  ensinadas em outra máscara, e a RN01 vira uma conta: `(mascara & ~liberadas) === 0`
  (`frontend/src/curso/vocabulario.ts`). É a mesma conta do SQL.
- **Migração repetível (`R__`):** o Flyway roda o `R__vocabulario.sql` de novo sempre que o
  conteúdo dele muda. É a única exceção à regra "migração aplicada nunca é editada", e só porque
  o arquivo é **gerado** pelo importador (DEC-148): ninguém edita à mão, e o CI confere.
- **Deploy:** o servidor não precisa de Python. O `R__vocabulario.sql` vai no `.jar`, e o Flyway
  aplica quando a API sobe, igual no PC.
- **Mudar o vocabulário** (bloquear uma palavra, mudar o corte): veja o
  [`ferramentas/vocabulario/README.md`](ferramentas/vocabulario/README.md).
- **Licenças:** wordfreq (dados CC BY-SA 4.0, Robyn Speer) e VERO (LGPLv3 / MPL). Cada palavra
  guarda a origem (`wordfreq 3.1.1 + VERO 5cf23af`), e a lista segue a CC BY-SA 4.0 (DEC-045).
  Os créditos estão na página Sobre (H37).

## Versões (confirmadas em 10/12/2026)

| Ferramenta | Versão | Observação |
|---|---|---|
| Node.js | 24 LTS | Mínimo aceito pelo frontend: 22.18 ou 24.12 |
| npm | o que vem com o Node | |
| Vue | 3.5 | A 3.6 ainda está em release candidate |
| Vite | 8 | |
| Vue Router / Pinia | 5 / 4 | |
| Chart.js | 4.6 | Os gráficos da tela Progresso (H22) |
| TypeScript | 6.0 | Travado pelo create-vue 3.24.0 (compatível com o vue-tsc). O 7 fica para depois |
| Vitest | 4.1 | Travado pelo create-vue 3.24.0. O 5 fica para depois |
| ESLint / Oxlint / Prettier | 10 / 1.82 / 3.9 | |
| Java (JDK) | 21 LTS | Eclipse Temurin 21.0.13.1 ou mais novo |
| Spring Boot | 4.2.0 | Escolhe as versões de Flyway (12.11), Hibernate (7.4), driver do MySQL e Testcontainers (2.0) |
| Maven | via Maven Wrapper | Não precisa instalar: o `mvnw` baixa a versão certa |
| MySQL | 8.4 LTS | Imagem `mysql:8.4` no Docker (sempre a última correção da linha 8.4) |
| Mailpit | 1.35 | Imagem `axllent/mailpit:v1.35` no Docker: a caixa de entrada de mentira do desenvolvimento (H33) |
| Docker Desktop | atual | Obrigatório para o banco, o Mailpit e os testes do backend |
| Python | 3.12 ou mais novo | **Só para o importador de vocabulário** (`ferramentas/`). O app não usa Python |
| wordfreq / spylls | 3.1.1 / 0.1.7 | Travados no `ferramentas/vocabulario/requirements.txt` (H10) |
| CI (GitHub Actions) | Ubuntu 26.04 | Com Node 24, Java 21 (Temurin) e Python 3.13. Definido em `.github/workflows/ci.yml` |

## Pré-requisitos (Windows)

- Git
- Node.js 24 LTS
- JDK 21 (Eclipse Temurin) com `JAVA_HOME` apontando para ele
- Docker Desktop **aberto** (o ícone da baleia na bandeja precisa estar parado, sem animação)
- Python 3.12+ **só se for mexer no vocabulário** (o app roda sem ele)

Confira no terminal:

```powershell
git --version
node -v            # v24.x
java -version      # 21.0.x
docker --version   # se der erro, o Docker Desktop não está instalado ou aberto
```

## Como rodar

São três partes: banco, backend e frontend. Use um terminal para cada uma
das duas últimas.

### 1. Banco de dados e e-mail (MySQL 8.4 e Mailpit no Docker)

Na **raiz** do repositório:

```powershell
docker compose up -d --wait
```

- `-d` deixa o banco rodando em segundo plano (o terminal fica livre).
- `--wait` só devolve o terminal quando o banco e o Mailpit estão prontos.
- Na primeira vez demora mais: o Docker baixa as imagens.
- Os e-mails que a API manda aparecem em http://localhost:8025.

O banco continua ligado até você desligar o Docker Desktop ou rodar
`docker compose stop`. Não precisa repetir o comando toda hora.

### 2. Backend · http://localhost:8080

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Ao subir, o **Flyway cria as tabelas sozinho**. Na primeira vez, o log mostra
algo como:

```
Migrating schema `treinatecla` to version "1 - estrutura"
Migrating schema `treinatecla` to version "2 - dados iniciais"
Migrating schema `treinatecla` to version "3 - contas"
Migrating schema `treinatecla` to version "4 - pedido senha"
Migrating schema `treinatecla` to version "5 - cadastro pendente"
Migrating schema `treinatecla` with repeatable migration "vocabulario"
Successfully applied 6 migrations to schema `treinatecla`, now at version v5
```

O vocabulário é uma migração **repetível**: não tem número de versão (por isso continua "v5") e
roda de novo só quando o arquivo muda. Nas próximas vezes aparece
`Schema `treinatecla` is up to date. No migration necessary.`

Para conferir se a API está de pé e falando com o banco, abra
http://localhost:8080/actuator/health. A resposta deve ter `"status":"UP"` e,
dentro de `components`, o `"db"` também `UP`.

Para ver o primeiro endpoint, abra http://localhost:8080/api/etapas: a resposta
é a lista dos 5 módulos do curso em JSON (veja [API](#api)).

> No Git Bash ou no Linux, use `./mvnw spring-boot:run`.

#### Pelo IntelliJ

Dá para editar e subir o backend pelo IntelliJ também. Duas configurações evitam problemas que
já apareceram:

1. **Acentos:** `File` → `Settings` → `Editor` → `File Encodings`. Deixe **Global Encoding**,
   **Project Encoding** e **Default encoding for properties files** em `UTF-8`. Todos os arquivos
   do projeto são UTF-8 (o `.editorconfig` diz isso, e o Maven compila em UTF-8); com o IntelliJ
   em `windows-1252`, os comentários com acento ou cedilha aparecem quebrados (`Ã§` no lugar
   de `ç`).
2. **Maven:** em `Settings` → `Build, Execution, Deployment` → `Build Tools` → `Maven`, o
   **Maven home path** em `Bundled (Maven 3)`; em `File` → `Project Structure` → `Project`, o
   **SDK** em `temurin-21`. Depois, clique em **Reload All Maven Projects** (o botão de setas na
   janela **Maven**). Com o projeto Maven carregado, o IntelliJ também lê do Maven que os
   arquivos são UTF-8.

### 3. Frontend · http://localhost:5173

```powershell
cd frontend
npm install      # só na primeira vez (ou quando o package.json mudar)
npm run dev
```

Abre a página inicial. O botão **Bora começar** leva para a **checagem do teclado** na
primeira vez e, depois dela, para a **Jornada** (http://localhost:5173/jornada), que
mostra os 5 módulos do curso buscados no backend e o próximo passo do aluno: o Módulo 0, a aula, o
treino ou o teste (veja [O caminho do módulo](#o-caminho-do-módulo-aula-treino-e-teste)). Se aparecer "Opa, a API não respondeu", o banco ou
o backend não estão rodando.

> Mudou o `package.json` (por exemplo, depois de um `git pull`)? Rode `npm install`
> antes do `npm run dev`. Na H03 entraram as fontes do app (`@fontsource/...`).
> Se o `npm run dev` já estava aberto, pare (`Ctrl + C`) e suba de novo depois do
> `npm install`: o Vite que já estava rodando não enxerga pacote novo.

O frontend chama a API por um endereço relativo (`/api/...`). No `npm run dev`,
o Vite repassa tudo o que começa com `/api` para o backend na porta 8080
(`server.proxy` no `frontend/vite.config.ts`). Para o navegador, frontend e API
estão no mesmo endereço, então o backend não precisa liberar CORS.

Para parar o backend ou o frontend: `Ctrl + C` no terminal.

## Identidade visual e tema

Toda a identidade visual provisória (cores dos temas escuro e claro, cores dos
dedos, fontes e raios de borda) fica em **um arquivo só**:
`frontend/src/assets/identidade.css`. Para trocar a cara do app, mexa só nele.

- Os componentes nunca escrevem cor nem fonte direto: usam as variáveis, como
  `var(--roxo)` e `var(--fonte-titulo)`.
- O teste `identidade.spec.ts` garante isso: ele falha se aparecer cor ou fonte
  escrita em outro arquivo, se um componente usar uma variável que não existe,
  ou se o tema claro e o escuro não tiverem as mesmas variáveis.
- As fontes (Chakra Petch e JetBrains Mono) vêm de pacotes npm (`@fontsource`) e
  são servidas pelo próprio app: o navegador do aluno não chama o Google Fonts.
- O tema escolhido no botão **Tema claro / Tema escuro** ou nas Configurações (onde
  também dá para seguir o sistema) fica salvo no `localStorage` do navegador (chave
  `treinatecla.tema`) e vira o atributo `data-tema` da tag `<html>`. Na primeira
  visita, vale o escuro.
- As opções de [Acessibilidade](#acessibilidade) são outros atributos da mesma tag, e as cores delas também ficam no
  `identidade.css`.

## API

| Método e rota | O que devolve |
|---|---|
| `GET /api/etapas` | Os módulos do curso, na ordem, com os parâmetros de cada um |
| `GET /api/vocabulario` | O vocabulário validado inteiro, com a versão (H10) |
| `POST /api/auth/cadastro` | Manda o link para criar a conta: `202` sempre, com `validadeEmMinutos` (H33b) |
| `POST /api/auth/cadastro/conferir` | O link ainda vale? `200` com o e-mail, ou `400` no campo `codigo` |
| `POST /api/auth/cadastro/concluir` | Cria a conta e já entra: `201` com o token, e o cookie |
| `POST /api/auth/login` | Entra: `200` com o token, e o cookie |
| `POST /api/auth/refresh` | Outro token, usando o cookie; `401` se precisa da senha de novo |
| `POST /api/auth/logout` | Sai deste navegador: `204` |
| `POST /api/auth/senha/pedir` | Manda o link por e-mail, se houver conta: `202` sempre, com `validadeEmMinutos` (H33) |
| `POST /api/auth/senha/conferir` | O link ainda vale? `200` com o e-mail da conta, ou `400` no campo `codigo` |
| `POST /api/auth/senha/trocar` | Troca a senha e entra: a mesma resposta do login |
| `POST /api/auth/senha/mudar` | Muda a senha de quem está logado: a mesma resposta do login (H34). **Pede o token** |
| `GET /api/me` | Número, nome e e-mail de quem está logado. **Pede o token** |
| `PATCH /api/me` | Muda o nome: `200` com a conta (H34). **Pede o token** |
| `POST /api/me/excluir` | Exclui a conta e tudo o que é dela: `204`, ou `400` no campo `senha` (H29). **Pede o token** |
| `POST /api/progresso` | Junta o progresso com o que a conta já tem: `204` (H19), ou `409` se a cópia é de antes de apagar. **Pede o token** |
| `GET /api/progresso` | Tudo o que a conta tem, no mesmo formato: `200` (H20). **Pede o token** |
| `DELETE /api/progresso` | Apaga todo o progresso, e a conta continua: `200` com o `recomecos` novo (H34). **Pede o token** |

Os dois primeiros e os de `/api/auth` abrem sem login, menos o `senha/mudar`. Todo o resto responde `401` sem o token.

### `/api/auth` e `GET /api/me`

Criar a conta tem dois passos. O primeiro (`POST /api/auth/cadastro`) manda
`{"email": "...", "temIdadeMinima": true}`. O segundo (`POST /api/auth/cadastro/concluir`), depois do clique
no link, manda:

```json
{
  "codigo": "o que vem no link, depois de #codigo=",
  "nome": "Ana",
  "senha": "o gato comeu a pipoca",
  "continuarConectado": false,
  "termosVersao": "2026-12-29"
}
```

O `termosVersao` é qual texto dos termos estava na tela quando a pessoa marcou a caixinha. Tem que ser o que vale agora
(`treinatecla.termos.versao`).

O login manda `email`, `senha` e `continuarConectado`. A resposta de criar a conta, do login e da renovação:

```json
{
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "expiraEmSegundos": 900,
  "usuario": { "id": 7, "nome": "Ana", "email": "ana@teste.com" }
}
```

O `id` serve só para o navegador separar o progresso de duas contas. A API nunca aceita ele de volta: de quem
é o pedido, só o token diz.

O código de renovação nunca aparece no JSON: ele vai no cookie `treinatecla_login`.

Os três primeiros de `/api/auth/senha` recebem, nesta ordem: `{"email": "..."}`, `{"codigo": "..."}` e
`{"codigo": "...", "senha": "..."}`. O `codigo` é o que vem no link, depois de `#codigo=`.
O `senha/mudar` recebe `{"senhaAtual": "...", "senha": "..."}`, e o `PATCH /api/me`, `{"nome": "..."}`.
O `POST /api/me/excluir` recebe `{"senha": "..."}`, responde `204` e apaga a conta com tudo o que é dela.

### `/api/progresso`

O mesmo formato na ida (`POST`) e na volta (`GET`), com seis partes, sempre. Na ida, o começo, os módulos, as
teclas e as missões vão inteiros, e as sessões, só as que a conta ainda não tem (até 100 por pedido). Um exemplo completo está em `backend/src/test/resources/contratos/progresso.json`:
um teste do frontend confere que o navegador monta exatamente esse JSON, e um do backend, que ele entra no banco
coluna por coluna.

```json
{
  "recomecos": 0,
  "comeco": { "papoRetoVisto": true, "modulo0Concluido": true },
  "modulos": [{ "etapaId": "asdf", "aulaPartes": 9, "aulaConcluida": true, "dominadaEm": "2026-12-23", "revisao": null }],
  "unidades": [{ "unidade": "f", "tentativas": 120, "acertos": 117, "precisao": 0.97312, "tempoMs": 301.3, "consolidadaEm": null }],
  "sessoes": [{ "codigo": "11111111-1111-4111-8111-111111111111", "tipo": "treino", "...": "..." }],
  "missoes": [{ "inicio": "2026-12-20", "missao": "vida-real", "resposta": "um-ou-dois", "respondidaEm": "2026-12-26T21:15:30.500Z" }]
}
```

Na volta, vêm todas as sessões, da mais antiga para a mais nova, com o `porUnidade` (o tecla por tecla de cada uma)
sempre vazio: o navegador não usa. O `tipo` da sessão é `treino`, `teste`, `revisao`, `recuperacao`, `foco` (o
treino de uma tecla só), `aula` (a prática da aula) ou `jogo` (uma partida). Só nela, o `jogo` diz qual foi
(`caca-letras`), e o `pontos`, quanto fez: nas outras, os dois são `null`. O `formato` diz em
qual formato foi o `treino` (`ritmo`), e é `null` nas outras. O `metaMin` é a meta do dia dela, em minutos, ou `null` nas
sessões de antes da H36. Dois dados não vêm porque dá para calcular: o módulo atual (o primeiro que falta
dominar) e os testes aprovados (saem das sessões).

Cada item de `missoes` é a resposta de uma semana: `nenhum`, `um-ou-dois`, `tres-a-seis` ou `todos`. O `inicio` é o
primeiro dia dela. Um app aberto desde antes da H28 não manda a lista: o que a conta tem fica como está.

### Erros

Todo erro sai no mesmo formato, o **Problem Details** (RFC 9457). A tela mostra o `detail`. O `campos`
só aparece quando o erro é de um campo do formulário:

```json
{
  "title": "Pedido inválido",
  "status": 400,
  "detail": "Confere os campos marcados.",
  "campos": { "senha": "Usa pelo menos 8 caracteres." }
}
```

| Status | Quando |
|---|---|
| `400` | Campo errado, ou JSON quebrado |
| `401` | Sem login, login vencido, ou e-mail e senha que não batem |
| `429` | Tentativas demais. O cabeçalho `Retry-After` diz quantos segundos esperar |

### `GET /api/etapas`

Exemplo (um item da lista):

```json
{
  "id": "asdf",
  "modulo": 1,
  "nome": "Módulo 1 · ASDF (mão esquerda)",
  "teclasNovas": ["a", "s", "d", "f", " "],
  "foco": "novas",
  "metaPpm": 0.0,
  "precisaoMin": 0.96,
  "sessoesNecessarias": 2,
  "diasNecessarios": 1,
  "revisar": false,
  "semAjuda": false
}
```

- `teclasNovas`: uma tecla por item; `" "` é o espaço. Lista vazia = módulo sem tecla nova.
- `foco`: o que conta como conteúdo novo no teste (`novas`, `alternancia` ou `tudo`).
- `metaPpm`: `0` = velocidade não é eliminatória. `precisaoMin`: `0.96` = 96%.
- `sessoesNecessarias` e `diasNecessarios`: quantos testes aprovados, em quantos dias diferentes.

O contrato completo (os 5 módulos) fica em
`backend/src/test/resources/contratos/etapas.json`, e um teste confere a resposta
da API contra ele.

### `GET /api/vocabulario`

```json
{
  "versao": "192cbe46b20536d8",
  "total": 25880,
  "palavras": [
    { "texto": "de", "mascara": 24, "zipf": 7.68 },
    { "texto": "que", "mascara": 1114128, "zipf": 7.44 }
  ]
}
```

- `palavras`: da mais comum para a menos comum; no empate, em ordem alfabética.
- `mascara`: soma de `1 << bit` das teclas que a palavra exige (`de` = d, bit 3, + e, bit 4 = 24).
- `versao`: muda sempre que alguma palavra muda. Vai também no cabeçalho `ETag`.
- **Cache:** a resposta vem com `Cache-Control: no-cache` e `ETag: W/"<versao>"`. O navegador
  guarda a cópia e pergunta antes de usar: se nada mudou, a API responde **304** sem corpo.
- **gzip:** são uns 1,3 MB de JSON, que vão comprimidos (uns 250 KB) para quem aceita gzip.

Para ver o 304 e o gzip no PowerShell (com a API de pé; é o `curl.exe` que vem com o Windows):

```powershell
# 1) Primeira vez: 200, com o ETag e "Content-Encoding: gzip"
curl.exe -s -o NUL -D - -H "Accept-Encoding: gzip" http://localhost:8080/api/vocabulario

# 2) Mande o ETag de volta: 304, sem corpo. O --% faz o PowerShell passar as aspas do jeito que
#    estão (sem ele, o PowerShell 5.1 come as aspas e a API nem reconhece o ETag)
curl.exe --% -s -o NUL -D - -H "If-None-Match: W/\"192cbe46b20536d8\"" http://localhost:8080/api/vocabulario
```

A versão `192cbe46b20536d8` é a deste vocabulário: no seu PC tem que dar a mesma.

## Banco de dados

| O quê | Valor |
|---|---|
| Servidor | `127.0.0.1`, porta **3307** (no container, o MySQL usa a 3306) |
| Banco | `treinatecla` |
| Usuário da API | `treinatecla` / senha `treinatecla` |
| Administrador | `root` / senha `root` |

São senhas **só de desenvolvimento**, válidas apenas no seu computador (o banco
só aceita conexão do próprio PC). Em produção, usuário e senha chegam por
variável de ambiente (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`,
`SPRING_DATASOURCE_PASSWORD`), sem mudar código.

**MySQL Workbench:** nova conexão com Hostname `127.0.0.1`, Port `3307`,
Username `treinatecla` e a senha acima.

**Quais migrações já rodaram?** No Workbench (ou no terminal, abaixo):

```sql
SELECT installed_rank, version, description, success FROM flyway_schema_history;
```

Comandos úteis (na raiz do repositório):

```powershell
docker compose ps        # está rodando? "healthy" = pronto
docker compose logs -f   # log do MySQL e do Mailpit (Ctrl + C para sair)
docker compose stop      # desliga os dois (os dados do banco continuam no volume)
docker compose down -v   # APAGA o banco inteiro; o Flyway recria tudo na próxima subida da API

# Terminal do MySQL dentro do container (pede a senha: treinatecla)
docker compose exec mysql mysql -u treinatecla -p --default-character-set=utf8mb4 treinatecla
```

**Regra das migrações:** migração já aplicada **nunca é editada**. Mudou a
estrutura ou um dado inicial? Crie uma migração nova em
`backend/src/main/resources/db/migration` com a próxima versão (`V13__descricao.sql`).
A exceção é o `R__vocabulario.sql`: ele é **gerado** pelo importador e o Flyway roda de novo
quando ele muda (DEC-148). Nunca edite ele à mão: mude o `ferramentas/vocabulario/` e rode o
importador.

**Quantas palavras tem o vocabulário?**

```sql
SELECT COUNT(*) FROM palavra;
-- As palavras da linha central (RN01 pela máscara de bits):
SELECT texto FROM palavra
WHERE (mascara_teclas & ~(SELECT BIT_OR(1 << bit) FROM tecla
                          WHERE simbolo IN ('a','s','d','f','g','h','j','k','l','ç',' '))) = 0
ORDER BY zipf DESC;
```

## Como testar

```powershell
# Frontend (dentro de frontend/)
npx vitest run     # testes unitários
npx vitest run src/motor   # só os testes do motor
npx vitest run treino      # só os testes da área, da tela e dos formatos de treino
npx vitest run progresso   # só os testes do progresso salvo e do que vai para a conta
npx vitest run envio       # só os testes da conversa com a conta (mandar e buscar)
npx vitest run conta       # só os testes da conta
npx vitest run Senha       # só os testes das telas de "Esqueci minha senha"
npx vitest run Configuracoes tema som texto   # só os testes das Configurações
npx vitest run Entrar Terminar   # só os testes das telas de entrar e criar conta
npm run build      # checagem de tipos + build de produção
npm run lint       # Oxlint + ESLint

# Backend (dentro de backend/) — precisa do Docker Desktop aberto
.\mvnw.cmd test

# Só uma classe de teste (estes nem precisam do Docker)
.\mvnw.cmd test "-Dtest=EtapaMapperTests"
.\mvnw.cmd test "-Dtest=RegrasDaSenhaTests,CadastroServiceTests,SenhaServiceTests,EmailsDaContaTests"

# Igual ao CI: testes + o .jar
.\mvnw.cmd verify

# Ferramentas (dentro de ferramentas/vocabulario/, com o Python 3.12+ e o requirements.txt)
python -m pytest testes        # testes das regras do importador
python importar.py --conferir  # o R__vocabulario.sql está em dia?
```

O CI roda tudo isso sozinho em cada PR: veja [Branch, PR e CI](#branch-pr-e-ci).

| Onde | Teste | O que confere |
|---|---|---|
| Backend | `MigracoesTests` | V1 a V13 e o vocabulário (repetível) aplicados, excluir a conta alcança toda tabela com dado do aluno, teclas, módulos, `c` ≠ `ç`, e-mail comparado letra por letra |
| Backend | `AutenticacaoControllerTests` | Critério da H18, de ponta a ponta: entrar, renovar e sair; mesma resposta para senha errada e e-mail sem conta; limite de tentativas; duas abas no mesmo instante; código roubado derruba o login |
| Backend | `CadastroControllerTests` | Critério da H33b, de ponta a ponta: a mesma resposta com ou sem conta; sem o clique, a conta não existe; ler o e-mail, escolher nome e senha e entrar; link vencido, usado, trocado por outro ou usado duas vezes no mesmo instante; só hash no banco; limite de pedidos; o e-mail de quem desistiu é apagado; sem concordar com os termos de agora, a conta não nasce (H29) |
| Backend | `SenhaControllerTests` | Critério da H33, de ponta a ponta: pedir o link, ler o e-mail, trocar e entrar; mesma resposta sem conta; link vencido, usado, trocado por outro ou usado duas vezes no mesmo instante; todos os logins caem; o cabeçalho `Host` não muda o link; limite de pedidos. E mudar a senha estando logado (H34): pede a atual, limita os chutes, respeita o "Continuar conectado" |
| Backend | `ProgressoControllerTests` | Critério da H19, de ponta a ponta: o progresso entra no banco coluna por coluna, mandar de novo não duplica, nem com oito abas juntas; nada anda para trás; a sessão de uma pessoa não toca na de outra; sessão impossível fica de fora, pedido estragado não grava nada, conta excluída leva tudo junto. E o da H20: o que um computador mandou volta igual no outro, a soma dos dois, cada um só com o seu, nunca pela metade. E o da H34: apagar leva tudo, a cópia antiga é recusada, e nenhum treino que chegava no mesmo instante sobrevive. O treino de uma tecla só (H21) volta com o tipo dele, a prática da aula (H36), com a meta do dia, a partida de um jogo (H23), com os pontos, e o treino (H27), com o formato. A resposta da missão (H28) volta igual, e vale a última |
| Backend | `CadastroServiceTests`, `SenhaServiceTests`, `EmailsDaContaTests` | A resposta sai antes de olhar o banco; servidor de e-mail fora do ar; os e-mails claro, escuro e em texto puro; sem banco |
| Backend | `ContaControllerTests` | Um aluno não vê a conta de outro (DEC-205): token mexido, sem assinatura, de outra chave, vencido, id de outra pessoa no pedido. E mudar o nome, só o próprio. Critério da H29: excluir a conta apaga os dados dela em todas as tabelas, e só os dela; pede a senha e limita os chutes |
| Backend | `ContaServiceTests`, `FaxinaDeDadosTests` | Exclui primeiro e avisa depois; senha trocada no meio; o que venceu some sozinho, de hora em hora |
| Backend | `PortasFechadasTests` | Todos os endereços da API, um por um: só os da lista abrem sem login, e nenhum recebe o id do aluno |
| Backend | `DepoisDaRespostaTests` | O banco travou: tenta de novo, até 3 vezes; outro erro não se repete, para o e-mail não sair duas vezes; sem banco |
| Backend | `TratadorDeErrosTests` | Erro inesperado não vaza detalhe do servidor; sem banco |
| Backend | `RegrasDaSenhaTests`, `LimiteDeTentativasTests`, `LoginServiceTests` | Que senha serve; a contagem das tentativas, até com mil juntas; quem não tem conta também passa pela conferência da senha; senha trocada no meio de um login; sem banco |
| Backend | `EtapaControllerTests` | `GET /api/etapas` de ponta a ponta, contra o contrato JSON |
| Backend | `EtapaMapperTests` | Teclas separadas uma por uma (espaço e `ç` incluídos), sem banco |
| Backend | `VocabularioRegrasTests` | Critério da H10, sobre as ~26 mil palavras: máscara de cada uma recalculada do zero em Java, RN01 módulo por módulo (conta de bits no MySQL = conferência letra por letra), nenhuma palavra da lista de bloqueio no banco, origem registrada |
| Backend | `VocabularioControllerTests` | `GET /api/vocabulario` de ponta a ponta: todas as ativas, ordem, máscara, ETag fraco, `no-cache`, 304 com a mesma versão |
| Backend | `VocabularioMapperTests` | Versão do vocabulário: igual para o mesmo conteúdo, outra para qualquer mudança; sem banco |
| Ferramentas | `test_regras.py` | Teclas de cada caractere (acento e Shift), máscara, formato, leitura da V2 e do bloqueio, ordem da seleção, SQL gerado |
| Frontend | `vocabulario.spec.ts` (`curso/`) | Bit de cada tecla igual ao da tabela `tecla`; RN01 pela máscara igual à conferência letra por letra no vocabulário inteiro, em cada módulo |
| Frontend | `App.spec.ts` | Moldura (cabeçalho, tela, rodapé) e navegação pelo menu; o "Pular pro conteúdo" e o foco na troca de tela (H30) |
| Frontend | `identidade.spec.ts` | Nenhuma cor ou fonte fora do `identidade.css` (critério da H03). O contraste de cada par de cores nas opções de Acessibilidade, e nenhum clique que o Tab não alcance (critério da H30) |
| Frontend | `acessibilidade.spec.ts` | As quatro opções: o padrão, a volta depois, o sistema pedindo menos animação, e o script do `index.html` marcando o mesmo que a store |
| Frontend | `rotas.spec.ts` | Uma rota por tela, título da aba, página não encontrada, os dois passos do onboarding; em celular, a checagem, o Módulo 0 e o treino não abrem (critério da H09) |
| Frontend | `tema.spec.ts` | Tema padrão, tema salvo, troca, igual ao sistema, navegador sem `localStorage`, e o script do `index.html` dando o mesmo tema que a store |
| Frontend | `ConfiguracoesView.spec.ts` | Critério da H34: cada escolha vale na hora e volta depois; mudar nome e senha, com os erros no campo; apagar só depois de escrever a palavra, primeiro na conta e depois aqui. Critério da H29 na tela: excluir a conta com a palavra e a senha; tirar a conta deste navegador |
| Frontend | `PaginasLegais.spec.ts`, `ContatoDaPolitica.spec.ts` | A versão dos termos igual à do backend, os prazos prometidos iguais aos da configuração, o selo de rascunho enquanto falta o contato |
| Frontend | `creditos.spec.ts`, `SobreView.spec.ts`, `ListaCreditos.spec.ts` | Critério da H37: monta o app como na produção e confere que toda biblioteca que vai nele tem crédito; a licença escrita é a do pacote; o texto só baixa quando a pessoa abre; sem e-mail de contato, a página não convida a escrever |
| Frontend | `som.spec.ts`, `sintetizador.spec.ts`, `texto.spec.ts` | Os sons começam desligados, o do erro toma o lugar do da tecla, o volume, navegador sem áudio; o tamanho do texto |
| Frontend | `CabecalhoApp.spec.ts` e outros de `components/` | Menu, tela atual marcada, botões, rodapé |
| Conta | `EntrarView.spec.ts`, `conta.spec.ts` (store e `api/`) | As duas abas, o recado de cada erro, clique duplo, 13 anos; o "Confere seu e-mail", mandar de novo e corrigir o e-mail; continuar logado ao reabrir, sair só quando o servidor confirma, duas abas, API fora do ar; nada de senha nem token no navegador; o token que vence no meio do caminho, e o pedido que não vai com o login de outra pessoa |
| Conta | `TerminarContaView.spec.ts` | Critério da H33b na tela: confere o link ao abrir, nome e senha, entra; link vencido ou usado leva para pedir outro ou entrar; API fora do ar |
| Conta | `EsqueciSenhaView.spec.ts`, `NovaSenhaView.spec.ts` | Pedir o link sem dizer quem tem conta, mandar de novo; conferir o link ao abrir, senhas diferentes, senha fraca, link vencido no meio do caminho, API fora do ar |
| Conta | `MenuConta.spec.ts`, `CampoTexto.spec.ts` | O círculo no lugar do "Entrar", o menu com o teclado e com o mouse, sair sem internet; rótulo, dica e erro ligados ao campo |
| Frontend | testes de `views/` | Página inicial e Não encontrada |
| Curso | `curso.spec.ts` | Um aluno faz os módulos 2 a 5 pelas telas de verdade, em dias diferentes, até fechar a linha central (critério da H12b). O módulo 5 só fecha com testes em 3 dias diferentes (critério da H14) |
| Curso | `RevisaoView.spec.ts`, `revisao.spec.ts` (`curso/`) | A revisão vencida no topo da Jornada (critério da H15); passar, não passar, treinar e recuperar o degrau; com ajuda vira prática; a manutenção; feita ou apagada em outra aba |
| Curso | `RecuperacaoView.spec.ts`, `recuperacao.spec.ts` (`curso/`) | Reprovou, treinou, a recuperação mira as teclas fracas, e o teste libera (critério da H16); as três partes e o teclado que some; duas partes no módulo 1; para onde vai quem não precisa dela |
| Curso | `MapaCalorView.spec.ts`, `mapa.spec.ts` (`curso/`) | As cores seguem os 5 estados, e clicar leva para o treino da tecla (critério da H21); abre na mais fraca; a dica de cada caso; tecla sem aula fica de fora; computador novo espera a conta |
| Curso | `FocoView.spec.ts` | A rodada só da tecla escolhida, a média antes e depois, a ajuda pela precisão dela, volta para o mapa quem não tem o que treinar |
| Jogos | `JogoView.spec.ts` | Uma partida inteira do Caça às letras (critério da H23): só tecla ensinada, as médias mudam, nada é aprovado; o relógio que espera e para, o recado e a dica do dedo, o recorde, a meta do dia. A escolha do modo e uma partida de vários deles (H24) |
| Jogos | `cacaLetras.spec.ts`, `sugestao.spec.ts` (`jogos/`) | Critério da H24: o anel aperta e afrouxa, e se ajusta à pessoa; cada modo com a sua regra; em todos, só tecla ensinada (RN01), errar pesa mais que demorar (P01) e a partida acaba; qual tecla rara sugerir |
| Jogos | `chuva.spec.ts` (`jogos/`), `JogoChuva.spec.ts` | Critério da H25: só palavra liberada, e a velocidade da queda se adapta; a palavra que cai, as vidas e a tecla que já vinha; cada modo com a sua regra; em todos, errar pesa mais que demorar (P01) e a partida acaba. Partidas pela tela, e jogar de novo com outras palavras |
| Jogos | `torre.spec.ts` (`jogos/`), `JogoTorre.spec.ts` | Critério da H26: o erro derruba a torre, e a sequência perfeita dá bônus; a sequência que cresce e encolhe com a altura; cada modo com a sua regra; em todos, só tecla ensinada (RN01), errar tira pontos (P01) e a partida acaba. Partidas pela tela |
| Jogos | `partida.spec.ts`, `catalogo.spec.ts` (`jogos/`), `useCronometro.spec.ts` | O contrato, quanto a pessoa levou em cada letra, o conteúdo que nunca acaba, os modos, o recorde de cada um, o relógio |
| Jogos | `JogosView.spec.ts` | Os três cartões, os modos, a sugestão de hoje (DEC-204), o que falta para abrir, API fora do ar |
| Curso | `meta.spec.ts` (`views/`, `curso/`), `useEmbalo.spec.ts` | O cartão da Jornada, a festa no fim de cada tipo de sessão e só na que bateu a meta, a meta que não muda no meio do dia, os textos, quem vira a noite treinando (H36) |
| Curso | `ProgressoView.spec.ts`, `evolucao.spec.ts` (`curso/`), `grafico.spec.ts` | Os números e os gráficos saem das sessões do aluno (critério da H22); o período; o que fica de fora; onde cada módulo começou; o recorde do embalo; os dias treinados; trocar o tema desenha de novo. O Chart.js entra de mentira, porque o navegador dos testes não tem canvas |
| Curso | `MissoesView.spec.ts`, `missoes.spec.ts` (`curso/`) | Depois da consolidação, uma missão por semana (critério da H28); o rodízio, o "nenhum" que repete, a pergunta no último dia e na semana seguinte, o histórico, a tela trancada, computador novo espera a conta |
| Curso | `dias.spec.ts` (`curso/`), `useAgora.spec.ts` | Os carimbos e quando um teste volta a contar, também de madrugada, antes das 4h; a tela aberta de um dia para o outro se atualiza |
| Curso | `AulaView.spec.ts`, `aula.spec.ts` | O roteiro e a aula de cada um dos 5 módulos, rever uma aula, o aviso de quem não tem ABNT2. No módulo 1, a aula inteira (critério da H12a): duplas, "feito", combinação e palavras reais; volta onde parou; não entra nas médias; toda tecla nova é apresentada antes de ser pedida |
| Curso | `TesteView.spec.ts`, `motivos.spec.ts` | Dois testes dominam o módulo, o que faltou em português, aviso de tecla fora da meta, treino antes de tentar de novo, com ajuda ou sem, o módulo 5 sem ajuda (RN17), palavras diferentes das do treino (RN08), o aviso de que o teste de hoje já contou, pausa sem mexer na nota, a pergunta do dedo salva |
| Resultado | `ResultadoTeste.spec.ts`, `numeros.spec.ts` | O que faltou e o que deu certo em português (critério da H13), os números com a meta, o próximo passo em cada situação |
| Resultado | `TeclaPorTecla.spec.ts` | A média e os erros da sessão em cada tecla, a tecla que chegou na meta, as transições lentas |
| Curso | `JornadaView.spec.ts`, `modulos.spec.ts` | O próximo passo em cada situação, a precisão de cada tecla, as mais fracas, módulos trancados, dominados e à espera da aula, o módulo pedido no endereço, a linha central dominada |
| Treino | `AreaTreino.spec.ts` | Eventos no formato do motor (critério da H06), cursor, recado do erro, maiúscula/minúscula, acento, foco e pausa |
| Treino | `useCapturaTeclas.spec.ts` | Caractere e tempo de cada tecla, acentos em três sequências de eventos (Windows, Linux, Firefox), acento esperando a letra, tecla segurada, nada capturado sem foco |
| Treino | `TreinoView.spec.ts` | Rodada de 30 itens com as palavras reais que o módulo 1 libera, números ao vivo, resumo, nova rodada, API e vocabulário fora do ar; fechar e abrir mantém a rodada e a ajuda (critério da H17), rodada pela metade não conta |
| Treino | `FormatosDeTreino.spec.ts` | Critério da H27: em 12 rodadas seguidas e depois de reabrir, o formato nunca se repete; trocar, escolher sempre e o motivo de cada trava; os 6 formatos pela tela |
| Treino | `formatosDeTreino.spec.ts` (`curso/`), `useMetronomo.spec.ts`, `treino.spec.ts` (store) | O sorteio em 50 sementes, também para quem reprovou e no comecinho do módulo 1; nenhum formato some; só tecla ensinada (RN01); o Dedo mestre; o andamento; o metrônomo que não atrasa; as escolhas salvas |
| Progresso | `progresso.spec.ts` (store) | Fechar e abrir mantém o progresso (critério da H17), o dia que vira às 4h e as rodadas de hoje, as chaves antigas, progresso estragado, versão mais nova, navegador bloqueando, sem espaço, duas abas; o caminho de volta pro teste (H16); uma gaveta por conta, levar e recusar o que foi feito sem conta (H19); sair sem deixar cópia, receber o que a conta tem (H20) |
| Progresso | `envio.spec.ts` (store), `progresso.spec.ts` (`api/`) | Critério da H19 no navegador: terminou, subiu; sem internet, espera e tenta cada vez com mais calma; a resposta que se perde não duplica; token e login vencidos; nunca na conta de outra pessoa. E o da H20: dois computadores na mesma conta, indo e voltando, com e sem internet, em 10 sorteios, terminam iguais; quando busca e quando espera. E o da H34: apagou num computador, o outro não traz nada de volta, nem com treino ou busca no caminho, em 6 sorteios |
| Progresso | `juntar.spec.ts`, `envio.spec.ts`, `chegada.spec.ts` (`progresso/`) | Juntar dois progressos sem nada andar para trás, em qualquer ordem e mesmo repetindo; o pedido igual ao contrato do backend, em lotes; o caminho de volta, do contrato para o navegador |
| Progresso | `formato.spec.ts` (`progresso/`) | Versão do formato; conferência campo por campo, aceitando tudo o que a simulação inteira produz; sessão estranha fica de fora; resumo com os campos da tabela `sessao` |
| Teclado | `ChecarTecladoView.spec.ts` | Ç confirma, `;` avisa e deixa seguir, outra tecla, foco, para onde vai depois (papo reto no começo; a tela pedida ao refazer) |
| Módulo 0 | `Modulo0View.spec.ts` | As três partes: F e J, a casa de cada dedo e o teste; só conclui depois do teste; checklist da postura nas três (critério da H11) |
| Módulo 0 | `TesteDaCasa.spec.ts`, `modulo0.spec.ts` | Tecla acesa e dedo, certo e errado pela posição, Tab e Shift de fora, nada sem foco; nenhuma tecla duas vezes seguidas |
| Onboarding | `PapoRetoView.spec.ts`, `CabecalhoApp.spec.ts` | Textos do mockup, para onde "Entendi" leva, "Passo 1 de 2" só no onboarding, o que fica salvo |
| Onboarding | `InicioView.spec.ts`, `JornadaView.spec.ts` | "Bora começar" leva para o passo que falta; o Módulo 0 na Jornada, feito ou não; a faixa do progresso, os avisos, a pergunta "Esses treinos são seus?" e a espera do computador novo (critério da H20) |
| Teclado | `SemTecladoView.spec.ts`, `fisico.spec.ts` | Aviso no celular, tecla de verdade libera, teclado da tela não, copiar o link |
| Teclado | `acentos.spec.ts`, `checagem.spec.ts` | Acento e letra que não combinam, layout pela tecla à direita do L |
| Teclado | `AjudaVisual.spec.ts` | Próxima tecla e dedo certos no nível 1, em todas as teclas da linha central (critério da H08); o que some em cada nível |
| Teclado | `abnt2.spec.ts`, `dedos.spec.ts` | O desenho tem as mesmas teclas, e cada uma o mesmo dedo, da tabela `tecla` do banco |
| Teclado | `TecladoVirtual.spec.ts`, `MaoDesenhada.spec.ts` | Cor por dedo, teclas apagadas, destaque, dedos por cima das teclas; no mapa de calor, a cor e o símbolo do estado, e o clique |
| Teclado | `EscolhaMaos.spec.ts`, `maos.spec.ts` (store) | As três posições das mãos, e a escolha salva |
| Teclado | `teclado.spec.ts` (store), `rotas.spec.ts` | Resultado salvo; se dá para treinar neste aparelho; sem checagem, `/treino` desvia |
| Motor | `digitacao.spec.ts` | Modo travado: cursor parado no erro, marca que fica, tipo do erro, pausa curta fora das médias |
| Motor | `simulacao.spec.ts` | Os achados da simulação (critério da H05): linha central em ~4 semanas, J e K sem travar o módulo 2, escada de revisões |
| Motor | `gerador.spec.ts` | RN01 (só teclas liberadas), exercício motor rotulado, 60/25/15, nada repetido em seguida, teste com 150 caracteres, achados 1 e 3, cota mínima por tecla (critério da H35); a recuperação mira as teclas fracas e leva elas para a meta (critério da H16); o treino de uma tecla só tem ela em todos os itens (H21) |
| Motor | `progressao.spec.ts` | Treino não aprova, motivos, avanço (X testes em Y dias), ajuda no módulo 5, escada 1-3-7-14-30-60 e manutenção, um degrau por vez para cima e para baixo |
| Motor | `meta.spec.ts` | Bater a meta soma 1 dia, e treinar menos não soma (critério da H36); cada dia perdido tira 1, nunca abaixo de zero; dois computadores com metas diferentes; sessão antiga sem meta |
| Motor | `evolucao.spec.ts` | A soma das teclas e do tempo, um ponto por dia, e a comparação dos primeiros dias com os últimos (H22) |
| Motor | `resultado.spec.ts` | Cada tecla antes e depois da sessão, as transições mais lentas |
| Motor | `metricas.spec.ts`, `dominio.spec.ts` | Média móvel (achado 2), os 5 estados de cada tecla, mapa de calor, transições mais lentas |
| Motor | `analise.spec.ts`, `ajuda.spec.ts`, `util.spec.ts` | Erro duplo no mesmo alvo, pausa, bigrama, travadas, letras soltas sem tempo (H23); níveis de ajuda; dia do aluno |

Os testes do motor leem o catálogo de módulos de
`backend/src/test/resources/contratos/etapas.json`, o mesmo contrato que o backend
confere no `GET /api/etapas`. O `progresso.json`, na mesma pasta, faz o mesmo papel no `/api/progresso`, na ida e na volta.

Os testes do backend **não usam o banco do docker-compose**. Cada execução
sobe um MySQL 8.4 descartável com o **Testcontainers**, roda as migrações nele,
confere o resultado e joga o container fora. Por isso o seu banco de
desenvolvimento nunca é afetado pelos testes. Os e-mails dos testes também não vão para o Mailpit:
caem na `CaixaDeEntrada`, uma classe dos testes que só guarda. Na primeira vez demora mais
(download da imagem).

## Branch, PR e CI

A `main` é protegida: ninguém faz commit direto nela. Cada história vai numa
branch própria, vira um **Pull Request (PR)** e só entra na `main` com o CI verde.

### O passo a passo de cada história

```powershell
# 1. Parte da main atualizada
git switch main
git pull

# 2. Cria a branch da história: h + número + assunto curto
git switch -c h05-motor

# 3. Cola os arquivos, roda os testes no PC e faz o commit
git add -A
git commit -m "feat(motor): porta o motor de progressão para TypeScript (H05)"

# 4. Manda a branch para o GitHub
git push -u origin h05-motor
```

5. No GitHub, clique em **Compare & pull request**. O título do PR segue o
   [padrão de commits](#padrão-de-commits), porque é ele que vira o commit na `main`.
6. Espere o CI (alguns minutos). Tudo verde → **Squash and merge** → **Delete branch**.
7. De volta ao PC: `git switch main` e `git pull`.

Precisa mudar algo depois de abrir o PR? Novo commit e `git push` na mesma branch:
o CI roda de novo e o comentário com os testes é atualizado. No **Squash and merge**,
todos os commits da branch viram um só na `main`.

### O que o CI confere

O CI fica em `.github/workflows/ci.yml` e roda numa máquina Linux zerada do GitHub
a cada PR e a cada commit que chega na `main`.

| Job | O que roda | Fica vermelho quando |
|---|---|---|
| **Frontend** | `npm ci`, testes (Vitest), `npm run build`, Oxlint e ESLint **sem** `--fix`, Prettier em modo conferência | Teste quebrado, erro de tipo, problema de lint (aviso também conta) ou arquivo fora do padrão do Prettier |
| **Backend** | Baixa o Maven do wrapper (até 5 tentativas) e roda `./mvnw verify`: compila, roda os testes num MySQL 8.4 descartável (Testcontainers) e gera o `.jar` | Erro de compilação, teste quebrado ou o Maven Central recusou o download do Maven 5 vezes seguidas |
| **Ferramentas** | Instala o Python 3.13 e o `requirements.txt`, roda os testes do importador (pytest) e `python importar.py --conferir` | Teste quebrado, ou o `R__vocabulario.sql` diferente do que o importador gera (alguém mudou o `bloqueio.txt` sem rodar o importador, ou editou o SQL à mão) |
| **Resultado dos testes** | Junta os relatórios das três partes e publica no PR | Nenhum relatório encontrado (tudo quebrou antes dos testes) |

### Onde ver o resultado

- **No PR, na lista de checks:** `CI / Frontend`, `CI / Backend` e `CI / Ferramentas` (verde ou
  vermelho) e os checks **Testes do frontend**, **Testes do backend** e **Testes das
  ferramentas**, com a contagem (ex.: `51 tests run, 51 passed, 0 skipped, 0 failed`).
- **No PR, no comentário do `github-actions`:** a tabela com os testes de cada lado
  e, se algo falhou, o nome do teste. O mesmo comentário é atualizado a cada push.
- **Na aba Files changed do PR:** o teste que falhou aparece marcado na linha do código.
- **Na aba Actions do repositório:** o log completo de cada passo.

### Rodar no PC o que o CI confere

Com as dependências instaladas (`npm install`):

```powershell
# Frontend (dentro de frontend/)
npx vitest run
npm run build
npx oxlint . --deny-warnings
npx eslint . --max-warnings 0
npx prettier --check --experimental-cli src/

# Backend (dentro de backend/, com o Docker Desktop aberto)
.\mvnw.cmd verify

# Ferramentas (dentro de ferramentas/vocabulario/)
python -m pytest testes
python importar.py --conferir
```

### Proteção da `main`

Regras ligadas no GitHub (**Settings → Rules → Rulesets**, regra "Proteção da main"):

- mudança na `main` só por PR (sem aprovação obrigatória: por enquanto, o projeto tem um dono só);
- os checks `Frontend`, `Backend` e `Ferramentas` precisam estar verdes para o merge;
- só **Squash and merge**: um commit por história na `main`;
- ninguém apaga a `main` nem reescreve o histórico dela (force push).

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| Página mostra "Opa, a API não respondeu" (no console do navegador: `502 Bad Gateway`) | O backend não está rodando na 8080. Suba o banco e o backend e clique em **Tentar de novo**. |
| `npm run dev` não sobe e mostra `vite:command-lock` e `Found another Vite dev process`, ou a página abre numa versão antiga | Outro `npm run dev` ficou rodando. A mensagem mostra o número dele (PID): rode `Stop-Process -Id <PID>`, depois `npm run dev`, e recarregue a página com `Ctrl + Shift + R`. Não use o `--bypass-lock` que o Vite sugere: ficariam dois servidores ao mesmo tempo. |
| Tela de erro do Vite com `[postcss] ENOENT: no such file or directory` e `@fontsource` no caminho | O pacote das fontes não foi instalado, ou o `npm run dev` já estava aberto antes do `npm install`. Rode `npm install` dentro de `frontend/`, pare o `npm run dev` (`Ctrl + C`) e suba de novo. |
| `Schema validation: wrong column type` ou `missing column` ao subir o backend | Uma entidade não bate com a tabela. Corrija a entidade ou crie uma migração nova (`V13__...`); nunca edite migração já aplicada. |
| `Port 8080 was already in use` ao subir o backend | Uma API antiga ainda está rodando (em outro terminal ou no IntelliJ). Rode `Get-NetTCPConnection -LocalPort 8080 -State Listen`, pare o processo da coluna `OwningProcess` com `Stop-Process -Id <número>` e suba de novo. |
| `Communications link failure` (com `Connection refused` no fim) ao subir o backend | O banco está desligado, geralmente porque o Docker Desktop foi fechado ou o PC reiniciou. Abra o Docker Desktop, espere a baleia parar e rode `docker compose up -d --wait` na raiz. |
| `Could not find a valid Docker environment` no `mvnw test` | O Docker Desktop está fechado. Abra e espere a baleia parar. |
| `port is already allocated` ou `ports are not available` no `docker compose up` | Outro programa (ou o próprio Windows) está usando a porta que aparece na mensagem: 3307 (banco), 1025 ou 8025 (Mailpit). Feche o programa, ou troque a porta no `docker-compose.yml` e, se for a 3307 ou a 1025, **também** no `application.properties`. |
| Comentários do Java com acento ou cedilha quebrados no IntelliJ (`Ã§` no lugar de `ç`) | O IntelliJ está lendo os arquivos como `windows-1252`, mas eles são UTF-8. Ajuste o **File Encodings** (veja [Pelo IntelliJ](#pelo-intellij)). Se algum arquivo continuar quebrado, clique na codificação no canto de baixo, à direita, escolha `UTF-8` e depois **Reload**. Nunca clique em **Convert**: ele grava o arquivo com os caracteres estragados. Depois, rode `git status`: se aparecer algum `.java` alterado sem você ter mexido, desfaça com `git restore <arquivo>`. |
| Entrei na conta, mas ao recarregar a página ela saiu | O cookie do login só viaja em HTTPS ou no `localhost`. Abriu o app pelo IP da rede (`http://192.168...`)? O navegador não guarda o cookie. Use http://localhost:5173, no Chrome, no Edge ou no Firefox. |
| "Muitas tentativas seguidas" ao entrar | Foram 5 erros em 15 minutos. Espere, ou, no desenvolvimento, reinicie o backend: a contagem fica na memória. |
| Esqueci a senha da conta de teste | Use o **Recuperar senha** da tela Entrar. O e-mail cai no Mailpit (http://localhost:8025), até de um endereço inventado. |
| Pedi o link para criar a conta e o e-mail não chegou | No desenvolvimento, ele nunca chega no seu e-mail de verdade: veja no Mailpit, http://localhost:8025. Não está lá? O Mailpit está desligado: o log do backend mostra `O e-mail do cadastro não saiu`. Rode `docker compose up -d --wait` na raiz e clique em **Mandar de novo**. |
| Pedi o link da senha e o e-mail não chegou | No desenvolvimento, ele nunca chega no seu e-mail de verdade: veja no Mailpit, http://localhost:8025. Não está lá? Ou aquele e-mail não tem conta (a tela não conta isso, de propósito), ou o Mailpit está desligado: o log do backend mostra `O e-mail da senha não saiu`. Rode `docker compose up -d --wait` na raiz e peça de novo. |
| O progresso sumiu (o treino voltou para "Rodada 1" e a ajuda completa) | Sem conta, ele mora só neste navegador. Limpar os dados do site, usar janela anônima ou abrir em outro navegador começa do zero. Com conta, é só entrar: ele volta. |
| Saí da conta e o progresso sumiu | É assim mesmo: ele está na sua conta e volta quando você entrar de novo. Quem usar o computador depois começa do zero. |
| Treinei muito rápido (ou segurando a tecla) e a sessão não apareceu no banco | Acima de 250 PPM, o servidor deixa a sessão de fora: o log do backend mostra `sessões impossíveis ficaram de fora`. Ela continua neste navegador até você sair da conta, mas não aparece em outro. |
| O aviso "Opa, cadê o teclado?" aparece no computador | O navegador acha que o aparelho é um tablet (notebook com tela de toque, ou o modo celular do `F12` ligado). Aperte qualquer tecla para seguir. |
| A checagem do teclado diz que não é ABNT2, mas o meu teclado tem Ç | O Windows está com outro layout ligado. Aperte `Windows + Espaço` até aparecer **Português (Brasil ABNT2)** e aperte a tecla de novo. |
| Migração falhou no meio e a API não sobe mais | O MySQL não desfaz `CREATE TABLE` que já rodou. No desenvolvimento: corrija o SQL, rode `docker compose down -v` e suba tudo de novo. |
| `ç` ou acento aparecem estranhos (`Ã§`) no terminal do MySQL | Faltou `--default-character-set=utf8mb4` no comando. O dado no banco está certo. |
| `push declined due to repository rule violations` (ou `GH013`) ao dar `git push` na `main` | A `main` é protegida. Crie uma branch (`git switch -c h05-...`), faça o push dela e abra um PR. |
| CI: passo **Lint** vermelho, mas no PC passa | No PC, o `npm run lint` corrige sozinho e a correção não foi para o commit. Rode `npm run lint` em `frontend/`, confira o `git status` e faça o commit. |
| CI: passo **Formatação (Prettier)** vermelho | Rode `npm run format` em `frontend/` e faça o commit dos arquivos que mudaram. |
| PR mostra **Testes do frontend** (ou do backend) com `0 ran` | Aquele lado quebrou antes dos testes (no `npm ci` ou na compilação, por exemplo). Abra o job vermelho na aba Checks e veja o primeiro passo que falhou. |
| Botão de merge bloqueado (`Required statuses must pass`) | Algum check obrigatório está vermelho ou ainda rodando. Espere ou corrija e faça push de novo. |
| CI: job **Backend** vermelho com `wget: Failed to fetch .../apache-maven-...` | O Maven Central recusou o download do Maven (ele limita os acessos vindos das máquinas do GitHub). O CI já tenta 5 vezes; se mesmo assim falhar, espere uns minutos e clique em **Re-run failed jobs** na execução vermelha. Não é erro no código. |
| CI: job **Ferramentas** vermelho com `R__vocabulario.sql está diferente do que o importador gera` | O `bloqueio.txt` (ou o `config.py`) mudou e o importador não rodou, ou alguém editou o SQL à mão. Rode `python importar.py` dentro de `ferramentas/vocabulario/` e faça o commit do `R__vocabulario.sql`. |
| `python` não é reconhecido, ou abre a Microsoft Store | O Python não está instalado (ou o atalho da Store está na frente). Instale o Python 3.12+ do python.org marcando **Add python.exe to PATH**, ou use `py` no lugar de `python`. |
| Importador: `O wordfreq instalado é o ...` | Outra versão do wordfreq dá outro vocabulário. Rode `python -m pip install -r requirements.txt` dentro de `ferramentas/vocabulario/` (de preferência num `.venv`). |
| Importador: `chegou diferente do esperado (SHA-256 não bate)` | O arquivo do VERO baixado não é o do commit travado (rede cortou no meio, ou proxy). Rode de novo; nada foi gravado. |
| CI: `The action mikepenz/action-junit-report ... is not allowed` | A organização só aceita actions do GitHub. Em **Settings → Actions → General** da organização, permita actions de terceiros (ou só essa). |

## Padrão de commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português:

```
tipo(escopo): descrição no imperativo
```

Exemplos: `feat(motor): adiciona estados de domínio por tecla` ·
`fix(treino): corrige captura do ç` · `docs: atualiza README` · `chore: atualiza dependências` ·
`ci: adiciona build e testes no GitHub Actions`.

Como o PR entra na `main` por **Squash and merge**, o **título do PR** vira o commit:
escreva o título no mesmo padrão.

## Licença

Ainda sem licença de código aberto: todos os direitos reservados.
