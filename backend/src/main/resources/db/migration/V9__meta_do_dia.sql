-- ===========================================================================
-- V9__meta_do_dia.sql — a meta mínima diária e o embalo (H36)
-- ---------------------------------------------------------------------------
-- meta_min: quantos minutos o aluno tinha que treinar no dia desta sessão. A
-- meta cresce com as teclas dominadas (DEC-033), então a de um dia que já
-- passou não dá para calcular depois. NULL = sessão de antes desta migração.
--
-- 'aula': a prática de uma aula, que conta tempo para a meta (DEC-302). Tem um
-- tipo próprio porque não tem nota: não é treino, não aprova e não libera nada.
-- O valor novo entra no FIM da lista, como na V8.
-- ===========================================================================
ALTER TABLE sessao
  MODIFY tipo ENUM('treino', 'teste', 'revisao', 'recuperacao', 'foco', 'aula') NOT NULL,
  ADD COLUMN meta_min TINYINT UNSIGNED NULL AFTER duracao_ms;
