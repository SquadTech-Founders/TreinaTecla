-- ===========================================================================
-- V1__estrutura.sql — estrutura do banco do TreinaTecla (MySQL 8.4 LTS)
-- ---------------------------------------------------------------------------
-- Migração do Flyway. Roda UMA vez, sozinha, quando a API sobe num banco que
-- ainda não tem esta versão. O Flyway anota o que já rodou na tabela
-- flyway_schema_history (ele mesmo cria essa tabela).
--
-- REGRA: migração já aplicada NUNCA é editada. Precisa mudar a estrutura?
-- Cria uma migração nova (V3__..., V4__...).
--
-- Origem: schema.sql, a referência do MVP testada no MySQL. Ficou de fora o
-- DROP/CREATE DATABASE/USE: quem cria o banco é o Docker (ou o servidor, no
-- deploy), e o Flyway já roda dentro dele.
--
-- IDEIAS CENTRAIS
-- 1. Duas formas de guardar o desempenho por tecla:
--    estado_unidade         → FOTO ATUAL (média móvel), 1 linha por tecla/bigrama
--    metrica_sessao_unidade → HISTÓRICO por sessão (gráficos, recálculo)
-- 2. Eventos crus (cada tecla apertada) NÃO são guardados (DEC-018).
-- 3. Colunas que guardam teclas usam utf8mb4_0900_bin. No collation padrão
--    (utf8mb4_0900_ai_ci) 'ç' = 'c' e 'A' = 'a': numa chave primária, a tecla
--    Ç e a tecla C virariam a mesma linha. O _bin compara byte a byte e é
--    NO PAD (não ignora espaço no fim; o espaço também é uma tecla).
-- 4. Vocabulário com MÁSCARA DE BITS: cada tecla tem um bit; cada palavra
--    guarda a soma dos bits das teclas que exige. "Palavras liberadas" vira
--    uma conta de bits indexável, sem LIKE nem varrer letra por letra.
-- ===========================================================================

-- Padrão do banco: utf8mb4 (acentos, ç, emoji) comparando sem diferenciar
-- maiúsculas nem acentos. Toda tabela criada abaixo herda esse padrão, mesmo
-- que o servidor esteja configurado diferente (ex.: o MySQL do deploy).
ALTER DATABASE CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- ---------------------------------------------------------------------------
-- Usuário (o modo convidado guarda tudo no navegador; ao criar conta, sobe)
-- ---------------------------------------------------------------------------
CREATE TABLE usuario (
  id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  senha_hash  VARCHAR(100) NOT NULL,             -- BCrypt (Spring Security)
  fuso        VARCHAR(40)  NOT NULL DEFAULT 'America/Sao_Paulo',
  layout      ENUM('ABNT2') NOT NULL DEFAULT 'ABNT2',
  criado_em   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------------
-- Teclas do ABNT2: posição física (event.code), dedo, mão, fileira e bit.
-- Base do teclado virtual, da indicação do dedo e da máscara do vocabulário.
-- Os dados entram na V2.
-- ---------------------------------------------------------------------------
CREATE TABLE tecla (
  simbolo  VARCHAR(5)  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin PRIMARY KEY, -- 'a', 'ç', '´', ' '
  codigo   VARCHAR(20) NOT NULL UNIQUE,         -- KeyboardEvent.code: KeyA, Semicolon...
  bit      TINYINT UNSIGNED NOT NULL UNIQUE,    -- 0..63
  mao      ENUM('esquerda', 'direita', 'polegar') NOT NULL,
  dedo     ENUM('mindinho', 'anelar', 'medio', 'indicador', 'polegar') NOT NULL,
  fileira  ENUM('superior', 'central', 'inferior', 'espaco') NOT NULL
);

-- ---------------------------------------------------------------------------
-- Módulos/etapas do curso (mesmo conteúdo do array ETAPAS do motor).
-- Os números de cada etapa são hipóteses [H]: ficam aqui, no banco, e não
-- fixos no código (RN21). Os dados entram na V2.
-- ---------------------------------------------------------------------------
CREATE TABLE etapa (
  id                  VARCHAR(20)      PRIMARY KEY,
  modulo              TINYINT UNSIGNED NOT NULL UNIQUE,
  nome                VARCHAR(80)      NOT NULL,
  teclas_novas        VARCHAR(20)      CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  foco                ENUM('novas', 'alternancia', 'tudo') NOT NULL DEFAULT 'novas',
  meta_ppm            DECIMAL(4,1)     NOT NULL DEFAULT 0,      -- 0 = sem exigência (RN09)
  precisao_min        DECIMAL(4,3)     NOT NULL DEFAULT 0.960,
  sessoes_necessarias TINYINT UNSIGNED NOT NULL,
  dias_necessarios    TINYINT UNSIGNED NOT NULL,
  revisar             BOOLEAN          NOT NULL DEFAULT FALSE,
  sem_ajuda           BOOLEAN          NOT NULL DEFAULT FALSE
);

-- ---------------------------------------------------------------------------
-- Progresso do aluno em cada etapa. Os testes aprovados NÃO ficam aqui:
-- saem da tabela sessao (sem dado duplicado para ficar inconsistente).
-- ---------------------------------------------------------------------------
CREATE TABLE progresso_etapa (
  usuario_id      BIGINT UNSIGNED NOT NULL,
  etapa_id        VARCHAR(20)     NOT NULL,
  status          ENUM('em_treino', 'dominada') NOT NULL DEFAULT 'em_treino',
  dominada_em     DATE NULL,
  revisao_nivel   TINYINT UNSIGNED NULL,   -- degrau da escada (0..6; 6+ = manutenção)
  proxima_revisao DATE NULL,
  PRIMARY KEY (usuario_id, etapa_id),
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  FOREIGN KEY (etapa_id)   REFERENCES etapa(id),
  INDEX idx_revisao (usuario_id, proxima_revisao)
);

-- ---------------------------------------------------------------------------
-- Sessões: treino, teste ou revisão. dia_local = "dia do aluno" (fuso dele,
-- virando às 4h), calculado no app — não dá para usar DATE(iniciada_em).
-- ---------------------------------------------------------------------------
CREATE TABLE sessao (
  id             BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id     BIGINT UNSIGNED NOT NULL,
  etapa_id       VARCHAR(20)  NOT NULL,
  tipo           ENUM('treino', 'teste', 'revisao') NOT NULL,
  modo_entrada   ENUM('travado', 'livre') NOT NULL DEFAULT 'travado',
  nivel_ajuda    TINYINT UNSIGNED NOT NULL,        -- 1..5
  usou_ajuda     BOOLEAN      NOT NULL DEFAULT FALSE,
  iniciada_em    DATETIME     NOT NULL,            -- UTC
  dia_local      DATE         NOT NULL,
  caracteres     SMALLINT UNSIGNED NOT NULL,
  acertos        SMALLINT UNSIGNED NOT NULL,
  erros          SMALLINT UNSIGNED NOT NULL,
  ppm            DECIMAL(5,1) NOT NULL,
  precisao       DECIMAL(5,4) NOT NULL,            -- 0.9731 = 97,31%
  taxa_hesitacao DECIMAL(5,4) NOT NULL,
  qualificou     BOOLEAN      NOT NULL,            -- teste aprovado / revisão passou
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  FOREIGN KEY (etapa_id)   REFERENCES etapa(id),
  INDEX idx_progresso (usuario_id, etapa_id, tipo, qualificou, dia_local)
);

-- ---------------------------------------------------------------------------
-- FOTO ATUAL por tecla/bigrama (espelho de estado.unidades do motor).
-- tipo é coluna GERADA: o banco calcula sozinho, nunca fica errado.
-- ---------------------------------------------------------------------------
CREATE TABLE estado_unidade (
  usuario_id     BIGINT UNSIGNED NOT NULL,
  unidade        VARCHAR(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  tipo           VARCHAR(7) GENERATED ALWAYS AS (IF(CHAR_LENGTH(unidade) = 1, 'tecla', 'bigrama')) STORED,
  tentativas     INT UNSIGNED NOT NULL DEFAULT 0,
  acertos        INT UNSIGNED NOT NULL DEFAULT 0,
  precisao_ema   DECIMAL(6,5) NOT NULL DEFAULT 0.50000,
  tempo_ema_ms   DECIMAL(7,1) NULL,
  consolidada_em DATE NULL,                        -- marca para o estado "em recuperação"
  atualizado_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (usuario_id, unidade),
  FOREIGN KEY (usuario_id) REFERENCES usuario(id) ON DELETE CASCADE,
  INDEX idx_fracas (usuario_id, tipo, precisao_ema)
);

-- ---------------------------------------------------------------------------
-- HISTÓRICO por sessão e tecla (vem de resumo.porUnidade do motor)
-- ---------------------------------------------------------------------------
CREATE TABLE metrica_sessao_unidade (
  sessao_id      BIGINT UNSIGNED NOT NULL,
  unidade        VARCHAR(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
  tentativas     SMALLINT UNSIGNED NOT NULL,
  erros          SMALLINT UNSIGNED NOT NULL,
  tempo_medio_ms DECIMAL(7,1) NULL,
  PRIMARY KEY (sessao_id, unidade),
  FOREIGN KEY (sessao_id) REFERENCES sessao(id) ON DELETE CASCADE
);

-- ---------------------------------------------------------------------------
-- VOCABULÁRIO validado. mascara_teclas = soma de (1 << bit) das teclas que a
-- palavra exige (acentos incluem a tecla morta, e ^ ` incluem o Shift).
-- Calculada pelo importador de vocabulário (H10), nunca à mão.
-- zipf = frequência na escala Zipf (0 a 8; 7 = palavra muito comum).
-- A tabela começa VAZIA: as palavras reais chegam com a H10.
-- ---------------------------------------------------------------------------
CREATE TABLE palavra (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  texto          VARCHAR(40) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL UNIQUE,
  mascara_teclas BIGINT UNSIGNED NOT NULL,
  tamanho        TINYINT UNSIGNED AS (CHAR_LENGTH(texto)) STORED,
  zipf           DECIMAL(3,2) NOT NULL,
  dificuldade    TINYINT UNSIGNED NULL,          -- 1..6 (calculada; ver documento 02)
  ativa          BOOLEAN NOT NULL DEFAULT TRUE,  -- FALSE = bloqueada (inadequada, estrangeira...)
  origem         VARCHAR(40) NOT NULL,           -- de onde veio (licença!)
  INDEX idx_mascara (ativa, mascara_teclas)
);
