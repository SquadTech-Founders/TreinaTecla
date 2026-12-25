-- ===========================================================================
-- V4__pedido_senha.sql — "Esqueci minha senha" (H33)
-- ---------------------------------------------------------------------------
-- O link que vai por e-mail leva um código sorteado. Aqui fica só o HASH dele
-- (SHA-256): quem ler esta tabela não consegue trocar a senha de ninguém.
--
-- A chave primária é a própria conta, então cada uma tem no máximo UM pedido:
-- pedir outro link troca a linha, e o link anterior morre na hora. Usar o link
-- apaga a linha, e por isso ele funciona uma vez só.
--
-- Datas em UTC, gravadas pela API.
-- ===========================================================================
CREATE TABLE pedido_senha (
  usuario_id  BIGINT UNSIGNED PRIMARY KEY,
  codigo_hash VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  expira_em   DATETIME(6) NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE
);
