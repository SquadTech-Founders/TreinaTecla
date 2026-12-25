-- ===========================================================================
-- V3__contas.sql — o que o cadastro e o login precisam (H18)
-- ---------------------------------------------------------------------------
-- A tabela usuario já existe desde a V1. Aqui entram um ajuste no e-mail e a
-- tabela dos logins abertos.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- E-mail comparado letra por letra.
-- No padrão do banco (utf8mb4_0900_ai_ci), 'joao@x.com' e 'joão@x.com' são
-- iguais: procurar um acharia a conta do outro. Com o _bin, cada e-mail é só
-- ele mesmo. A API grava sempre em minúsculas, então 'Ana@x.com' e
-- 'ana@x.com' continuam sendo a mesma conta.
-- 254 é o tamanho máximo de um endereço de e-mail.
-- ---------------------------------------------------------------------------
ALTER TABLE usuario
  MODIFY email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL;

-- ---------------------------------------------------------------------------
-- Logins abertos: uma linha por navegador em que a pessoa está conectada.
--
-- O navegador guarda um código secreto num cookie que o JavaScript não lê e
-- usa esse código para renovar o acesso. Aqui fica só o HASH dele (SHA-256):
-- quem ler esta tabela não consegue entrar na conta de ninguém.
--
-- O código troca a cada uso. O anterior fica anotado para o servidor perceber
-- se alguém tentar usar uma cópia velha (sinal de roubo): aí o login cai.
--
-- Datas em UTC, gravadas pela API.
-- ---------------------------------------------------------------------------
CREATE TABLE login_aberto (
  id                   BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id           BIGINT UNSIGNED NOT NULL,
  codigo_hash          VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  codigo_anterior_hash VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL,
  trocado_em           DATETIME(6) NOT NULL,   -- quando o código atual nasceu
  expira_em            DATETIME(6) NOT NULL,   -- depois disso, só entrando com a senha
  continuar_conectado  BOOLEAN     NOT NULL,   -- FALSE = o cookie some ao fechar o navegador
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  INDEX idx_codigo_anterior (codigo_anterior_hash)
);
