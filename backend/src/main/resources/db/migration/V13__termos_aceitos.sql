-- ===========================================================================
-- V13__termos_aceitos.sql — com quais termos a pessoa concordou (H29)
-- ---------------------------------------------------------------------------
-- Ao criar a conta, a pessoa concorda com os termos de uso. Aqui fica a prova:
-- qual era a versão do texto e quando foi.
--
-- termos_versao: a data em que aquele texto passou a valer ('2026-12-29'). A
-- versão atual está no application.properties (treinatecla.termos.versao).
--
-- NULL nas contas de antes da H29: elas nunca viram os termos, e inventar um
-- aceite seria mentira.
-- ===========================================================================
ALTER TABLE usuario
  ADD COLUMN termos_versao     VARCHAR(10) NULL,
  ADD COLUMN termos_aceitos_em DATETIME(6) NULL;   -- UTC, gravada pela API
