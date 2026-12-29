-- ===========================================================================
-- V11__formato_do_treino.sql — os formatos de treino que se revezam (H27)
-- ---------------------------------------------------------------------------
-- formato: em qual formato foi a rodada ('linha-corrida', 'ritmo'...). É dele
-- que sai a regra de nunca repetir o formato em duas rodadas seguidas, também
-- em outro computador. NULL nas sessões que não são de treino.
--
-- É VARCHAR, e não ENUM, como o jogo da V10: um formato novo não precisa de
-- migração.
--
-- Até aqui todo treino era em linha corrida: o UPDATE anota isso nos antigos.
-- ===========================================================================
ALTER TABLE sessao
  ADD COLUMN formato VARCHAR(30) NULL AFTER pontos;

UPDATE sessao SET formato = 'linha-corrida' WHERE tipo = 'treino';
