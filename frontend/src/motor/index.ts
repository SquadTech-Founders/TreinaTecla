// Motor de digitação: a porta de entrada. O resto do app importa daqui
// (import { registrarSessao } from '@/motor'), nunca dos arquivos de dentro.
//
// As regras são funções puras: recebem o contexto (catálogo de módulos +
// parâmetros), o estado do aluno e os eventos, e devolvem um estado NOVO, sem
// mexer no que receberam. O sorteio do conteúdo usa o gerador de números que
// quem chama passar (Math.random no app, um com semente nos testes). Nada de
// DOM, rede ou Vue aqui dentro (DEC-004: o motor roda 100% no navegador).
//
// Ordem em que as coisas acontecem numa sessão:
//   1. gerarExercicio / gerarTeste   monta o texto (treino puxa as teclas fracas)
//      gerarRecuperacao              o treino de quem reprovou, só com as teclas fracas
//      gerarFoco                     o treino de uma tecla só, escolhida no mapa de calor
//      gerarLetras                   letras soltas, para os jogos (src/jogos/)
//      gerarPalavrasSoltas           palavras sem fim, também para os jogos
//      gerarMistura                  palavras e exercícios juntos, também para os jogos
//   2. digitarCaractere              a cada tecla: cursor, erro e o evento (modo travado)
//   3. registrarSessao               analisa, atualiza as médias e, no teste, decide se aprovou
//   4. registrarRevisao              escada de revisões, no começo do dia (revisoesPendentes)
//   5. mapaDeCalor / nivelDeAjuda    o que mostrar na tela
//      metaDoDia / calcularEmbalo    quanto falta hoje e há quanto tempo a pessoa vem treinando
//      evolucaoPorDia                a precisão e o PPM de cada dia, para os gráficos

export { CONFIG_PADRAO, type ConfigMotor } from './config'
export {
  continuarDigitacao,
  digitarCaractere,
  errosSeguidos,
  iniciarDigitacao,
  pausarDigitacao,
  pularPara,
  terminouDigitacao,
  tipoDoErro,
  type Digitacao,
  type TipoErro,
} from './digitacao'
export { analisarSessao } from './analise'
export { aplicarObservacoes } from './metricas'
export {
  classificarTecla,
  mapaDeCalor,
  medianaTempoDasTeclas,
  ritmoDaTecla,
  transicoesMaisLentas,
} from './dominio'
export {
  compararComeco,
  desempenho,
  evolucaoPorDia,
  type Desempenho,
  type DiaDaEvolucao,
  type SessaoMedida,
} from './evolucao'
export { criarEstado, teclasAte } from './estado'
export {
  bateuNaUltima,
  calcularEmbalo,
  calcularMeta,
  diasTreinados,
  maiorEmbalo,
  metaDoDia,
  type MetaDoDia,
  type TempoTreinado,
} from './meta'
export {
  avancoDaEtapa,
  degrauDaRevisao,
  fecharSeCompletou,
  metaPpmDaRevisao,
  motivosParaNaoQualificar,
  registrarRevisao,
  registrarSessao,
  revisoesPendentes,
  teclasInstaveis,
  teclasParaRecuperar,
  type OpcoesSessao,
} from './progressao'
export {
  alternaMaos,
  gerarExercicio,
  gerarFoco,
  gerarLetras,
  gerarMistura,
  gerarPalavras,
  gerarPalavrasSoltas,
  gerarPratica,
  gerarRecuperacao,
  gerarTeste,
  palavrasDoModulo,
  teclasMaisFracas,
  temDuasMaos,
  type OpcoesExercicio,
  type OpcoesFoco,
  type OpcoesLetras,
  type OpcoesMistura,
  type OpcoesPalavrasSoltas,
  type OpcoesRecuperacao,
  type OpcoesTeste,
} from './gerador'
export { nivelDeAjuda, nivelDeAjudaDaTecla, nivelDeAjudaNoTeste } from './ajuda'
export { diaDoAluno, diasEntre, embaralhar, nomeTecla, semAcento, somarDias } from './util'
export type * from './tipos'
