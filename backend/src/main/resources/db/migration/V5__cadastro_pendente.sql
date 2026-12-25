-- ===========================================================================
-- V5__cadastro_pendente.sql — confirmar o e-mail no cadastro (H33b)
-- ---------------------------------------------------------------------------
-- Quem pede para criar uma conta ainda não tem conta: tem uma linha aqui. Ela
-- só vira uma linha da tabela usuario quando a pessoa abre o link do e-mail e
-- escolhe o nome e a senha. Por isso não há nome nem senha nesta tabela.
--
-- O link leva um código sorteado, e aqui fica só o HASH dele (SHA-256). A chave
-- primária é o e-mail: pedir outro link troca a linha, e o anterior morre na
-- hora. Usar o link apaga a linha, e os vencidos são apagados a cada pedido novo.
--
-- O e-mail é comparado letra por letra, igual na tabela usuario (V3).
-- Datas em UTC, gravadas pela API.
-- ===========================================================================
CREATE TABLE cadastro_pendente (
  email       VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin PRIMARY KEY,
  codigo_hash VARCHAR(64)  CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  expira_em   DATETIME(6)  NOT NULL
);
