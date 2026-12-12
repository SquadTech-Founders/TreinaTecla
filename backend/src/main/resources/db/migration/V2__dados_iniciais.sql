-- ===========================================================================
-- V2__dados_iniciais.sql — dados que o curso precisa para funcionar
-- ---------------------------------------------------------------------------
-- tecla : as 31 teclas do ABNT2 que o curso usa (bit 0 a 30)
-- etapa : os 5 módulos do MVP, com os mesmos números do array ETAPAS do motor
--
-- Ficaram de fora, de propósito (DEC-061):
-- - palavras: o vocabulário real chega com o importador (H10). As palavras de
--   exemplo do schema.sql viraram dados de TESTE (src/test/resources).
-- - aluno de exemplo: também só existe nos testes.
-- - módulo 0 (aula de posicionamento, H11): não tem teste nem nota, então não
--   é uma etapa. Se a H11 precisar dele no banco, entra numa migração nova.
--
-- Mesma regra da V1: depois de aplicada, esta migração nunca é editada.
-- Mudou um número do curso? Migração nova com UPDATE.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Teclas: posição física (event.code), bit da máscara, mão, dedo e fileira
-- ---------------------------------------------------------------------------
INSERT INTO tecla (simbolo, codigo, bit, mao, dedo, fileira) VALUES
  ('a', 'KeyA',  0, 'esquerda', 'mindinho',  'central'),
  ('b', 'KeyB',  1, 'esquerda', 'indicador', 'inferior'),
  ('c', 'KeyC',  2, 'esquerda', 'medio',     'inferior'),
  ('d', 'KeyD',  3, 'esquerda', 'medio',     'central'),
  ('e', 'KeyE',  4, 'esquerda', 'medio',     'superior'),
  ('f', 'KeyF',  5, 'esquerda', 'indicador', 'central'),
  ('g', 'KeyG',  6, 'esquerda', 'indicador', 'central'),
  ('h', 'KeyH',  7, 'direita',  'indicador', 'central'),
  ('i', 'KeyI',  8, 'direita',  'medio',     'superior'),
  ('j', 'KeyJ',  9, 'direita',  'indicador', 'central'),
  ('k', 'KeyK', 10, 'direita',  'medio',     'central'),
  ('l', 'KeyL', 11, 'direita',  'anelar',    'central'),
  ('m', 'KeyM', 12, 'direita',  'indicador', 'inferior'),
  ('n', 'KeyN', 13, 'direita',  'indicador', 'inferior'),
  ('o', 'KeyO', 14, 'direita',  'anelar',    'superior'),
  ('p', 'KeyP', 15, 'direita',  'mindinho',  'superior'),
  ('q', 'KeyQ', 16, 'esquerda', 'mindinho',  'superior'),
  ('r', 'KeyR', 17, 'esquerda', 'indicador', 'superior'),
  ('s', 'KeyS', 18, 'esquerda', 'anelar',    'central'),
  ('t', 'KeyT', 19, 'esquerda', 'indicador', 'superior'),
  ('u', 'KeyU', 20, 'direita',  'indicador', 'superior'),
  ('v', 'KeyV', 21, 'esquerda', 'indicador', 'inferior'),
  ('w', 'KeyW', 22, 'esquerda', 'anelar',    'superior'),
  ('x', 'KeyX', 23, 'esquerda', 'anelar',    'inferior'),
  ('y', 'KeyY', 24, 'direita',  'indicador', 'superior'),
  ('z', 'KeyZ', 25, 'esquerda', 'mindinho',  'inferior'),
  ('ç', 'Semicolon',   26, 'direita', 'mindinho', 'central'),
  ('´', 'BracketLeft', 27, 'direita', 'mindinho', 'superior'),    -- tecla morta: ´ e (com Shift) `
  ('~', 'Quote',       28, 'direita', 'mindinho', 'central'),     -- tecla morta: ~ e (com Shift) ^
  ('shift', 'ShiftLeft', 29, 'esquerda', 'mindinho', 'inferior'), -- usar o Shift da mão oposta
  (' ', 'Space',       30, 'polegar', 'polegar',  'espaco');

-- ---------------------------------------------------------------------------
-- Módulos do MVP (linha central). Teclas são cumulativas.
-- sessoes/dias necessários: quantos TESTES aprovados e em quantos dias
-- diferentes. meta_ppm 0 = velocidade não é eliminatória (RN09).
-- ---------------------------------------------------------------------------
INSERT INTO etapa (id, modulo, nome, teclas_novas, foco, meta_ppm, precisao_min, sessoes_necessarias, dias_necessarios, revisar, sem_ajuda) VALUES
  ('asdf',          1, 'Módulo 1 · ASDF (mão esquerda)',         'asdf ', 'novas',       0,  0.960, 2, 1, FALSE, FALSE),
  ('jklc',          2, 'Módulo 2 · JKLÇ (mão direita)',          'jklç',  'novas',       0,  0.960, 2, 1, FALSE, FALSE),
  ('integracao',    3, 'Módulo 3 · Integração das duas mãos',    '',      'alternancia', 0,  0.960, 2, 2, FALSE, FALSE),
  ('gh',            4, 'Módulo 4 · G e H (indicadores)',         'gh',    'novas',       0,  0.960, 2, 1, FALSE, FALSE),
  ('linha_central', 5, 'Módulo 5 · Linha central: consolidação', '',      'tudo',        15, 0.970, 3, 3, TRUE,  TRUE);
