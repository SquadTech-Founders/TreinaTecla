-- ===========================================================================
-- V6__progresso_na_conta.sql — o progresso do aluno sobe para a conta (H19)
-- ---------------------------------------------------------------------------
-- As tabelas sessao, metrica_sessao_unidade, estado_unidade e progresso_etapa
-- existem desde a V1, mas estavam vazias: até aqui, o progresso só morava no
-- navegador. Enquanto isso, o app ganhou o que elas não tinham onde guardar.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Sessões
--
-- codigo: um UUID que o NAVEGADOR sorteia quando a sessão termina. É ele que
-- deixa mandar a mesma sessão de novo sem duplicar: se a internet cai no meio,
-- o app não sabe se a primeira tentativa chegou, e manda outra vez.
-- O UNIQUE é por aluno: o código de um nunca esbarra no de outro.
--
-- etapa_id pode ser NULL: treino de quem já concluiu todos os módulos.
-- iniciada_em ganha os milissegundos, para voltar igual ao que saiu.
-- ---------------------------------------------------------------------------
ALTER TABLE sessao
  ADD COLUMN codigo      CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL AFTER usuario_id,
  MODIFY     etapa_id    VARCHAR(20) NULL,
  MODIFY     tipo        ENUM('treino', 'teste', 'revisao', 'recuperacao') NOT NULL,
  MODIFY     iniciada_em DATETIME(3) NOT NULL,                            -- UTC
  ADD COLUMN duracao_ms  INT UNSIGNED NOT NULL AFTER taxa_hesitacao,      -- sem as pausas longas
  ADD COLUMN tecla_fraca BOOLEAN NOT NULL AFTER qualificou,               -- sobrou alguma no fim (RN14)
  ADD COLUMN dedo_certo  ENUM('sim', 'as-vezes', 'nao-reparei') NULL AFTER tecla_fraca, -- NULL = não respondeu
  ADD UNIQUE KEY uk_sessao_codigo (usuario_id, codigo);

-- ---------------------------------------------------------------------------
-- Módulos: até onde a pessoa foi na aula, e as revisões em que não passou desde
-- a última aprovada (cada uma desce um degrau da escada, DEC-213).
-- ---------------------------------------------------------------------------
ALTER TABLE progresso_etapa
  ADD COLUMN aula_partes     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN aula_concluida  BOOLEAN          NOT NULL DEFAULT FALSE,
  ADD COLUMN revisao_falhas  SMALLINT UNSIGNED NULL AFTER revisao_nivel;

-- ---------------------------------------------------------------------------
-- O começo do curso, que acontece uma vez só. Não fica na tabela usuario porque
-- é do curso, e não da conta: quem cuida dela é o módulo "treino".
-- ---------------------------------------------------------------------------
CREATE TABLE comeco_curso (
  usuario_id        BIGINT UNSIGNED PRIMARY KEY,
  papo_reto_visto   BOOLEAN NOT NULL DEFAULT FALSE,
  modulo0_concluido BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
);
