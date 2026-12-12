-- ===========================================================================
-- palavras-exemplo.sql — DADOS DE TESTE (nunca vão para o banco de verdade)
-- ---------------------------------------------------------------------------
-- As 24 palavras de exemplo do schema.sql, com a máscara de bits já
-- calculada. 18 usam só a linha central; casa, ele, dia, não, você e também
-- exigem teclas (ou teclas mortas) que a linha central ainda não ensinou.
-- Usado por MigracoesTests com @Sql: roda dentro da transação do teste e é
-- desfeito no fim. O vocabulário real chega com o importador (H10).
-- ===========================================================================
INSERT INTO palavra (texto, mascara_teclas, zipf, origem) VALUES
  ('asa', 262145, 4.02, 'exemplo'), ('das', 262153, 6.41, 'exemplo'), ('dada', 9, 4.65, 'exemplo'),
  ('fada', 41, 3.81, 'exemplo'), ('fadas', 262185, 3.94, 'exemplo'), ('assada', 262153, 3.36, 'exemplo'),
  ('sala', 264193, 5.19, 'exemplo'), ('fala', 2081, 5.35, 'exemplo'), ('falsa', 264225, 4.39, 'exemplo'),
  ('salsa', 264193, 3.56, 'exemplo'), ('salada', 264201, 3.99, 'exemplo'), ('faça', 67108897, 5.17, 'exemplo'),
  ('laçada', 67110921, 2.07, 'exemplo'), ('falha', 2209, 4.49, 'exemplo'), ('haja', 641, 4.60, 'exemplo'),
  ('alga', 2113, 2.99, 'exemplo'), ('salgada', 264265, 3.61, 'exemplo'), ('agasalhada', 264393, 1.81, 'exemplo'),
  ('casa', 262149, 5.99, 'exemplo'), ('ele', 2064, 6.39, 'exemplo'), ('dia', 265, 6.23, 'exemplo'),
  ('não', 268460033, 7.06, 'exemplo'), ('você', 807419924, 6.50, 'exemplo'), ('também', 134746131, 6.31, 'exemplo');
