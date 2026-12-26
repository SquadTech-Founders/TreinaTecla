-- ===========================================================================
-- V7__recomeco.sql — apagar o progresso e começar do zero (H34)
-- ---------------------------------------------------------------------------
-- recomecos: quantas vezes a pessoa apagou o progresso da conta.
--
-- Apagar as linhas não basta. Outro computador dela ainda tem a cópia antiga e,
-- como a regra é juntar (DEC-266), devolveria tudo. Com este número, a cópia
-- que ficou para trás é reconhecida: ela é de antes do último recomeço, e a
-- API recusa.
--
-- Fica na comeco_curso porque é do curso, e não da conta. A linha continua
-- existindo depois de apagar: é ela que lembra o número.
-- ===========================================================================
ALTER TABLE comeco_curso
  ADD COLUMN recomecos INT UNSIGNED NOT NULL DEFAULT 0;
