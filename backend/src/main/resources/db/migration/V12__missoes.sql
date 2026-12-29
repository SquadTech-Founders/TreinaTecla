-- ===========================================================================
-- V12__missoes.sql — as missões fora do app (H28)
-- ---------------------------------------------------------------------------
-- Uma linha por semana respondida: em quantos dias o aluno conseguiu cumprir a
-- missão. Semana sem resposta não tem linha. Qual é a missão da vez não fica
-- guardado: o app calcula, a partir do dia em que o Módulo 5 foi dominado e das
-- respostas.
--
-- inicio: o primeiro dia da semana, no dia do aluno (RN16).
--
-- missao é VARCHAR, e não ENUM, como o jogo da V10: uma missão nova não precisa
-- de migração.
--
-- respondida_em, em UTC, decide quem ganha quando dois computadores respondem a
-- mesma semana: vale a resposta dada por último.
-- ===========================================================================
CREATE TABLE resposta_missao (
  usuario_id    BIGINT UNSIGNED NOT NULL,
  inicio        DATE            NOT NULL,
  missao        VARCHAR(30)     NOT NULL,
  resposta      ENUM('nenhum', 'um-ou-dois', 'tres-a-seis', 'todos') NOT NULL,
  respondida_em DATETIME(3)     NOT NULL,                                  -- UTC
  PRIMARY KEY (usuario_id, inicio),
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
);
