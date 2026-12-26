-- ===========================================================================
-- V8__treino_de_uma_tecla.sql — a sessão do tipo 'foco' (H21)
-- ---------------------------------------------------------------------------
-- É o treino de uma tecla só, escolhida no mapa de calor. Tem um tipo próprio
-- porque é um extra: não conta como a rodada de treino de quem reprovou, nem
-- libera a revisão (DEC-294). Salva como 'treino', não daria para separar.
--
-- O valor novo entra no FIM da lista: assim o MySQL só muda a definição da
-- coluna, sem reescrever as linhas que já existem.
-- ===========================================================================
ALTER TABLE sessao
  MODIFY tipo ENUM('treino', 'teste', 'revisao', 'recuperacao', 'foco') NOT NULL;
