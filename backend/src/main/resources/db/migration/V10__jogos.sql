-- ===========================================================================
-- V10__jogos.sql — as partidas dos jogos (H23)
-- ---------------------------------------------------------------------------
-- 'jogo': para as médias das teclas, é um treino. Tem um tipo próprio porque é
-- um extra: não conta como a rodada de treino de quem reprovou, nem libera a
-- revisão. O valor novo entra no FIM da lista, como na V8.
--
-- jogo e pontos: qual foi e quanto fez. NULL nas sessões que não são de jogo. O
-- recorde não é guardado: é a maior pontuação das sessões daquele jogo.
--
-- jogo é VARCHAR, e não ENUM: assim um jogo novo não precisa de migração.
-- ===========================================================================
ALTER TABLE sessao
  MODIFY tipo ENUM('treino', 'teste', 'revisao', 'recuperacao', 'foco', 'aula', 'jogo') NOT NULL,
  ADD COLUMN jogo VARCHAR(30) NULL AFTER dedo_certo,
  ADD COLUMN pontos INT UNSIGNED NULL AFTER jogo;
