import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/__tests__/preparar.ts'],
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      // As telas são baixadas sob demanda. Num PC com Windows e antivírus, com uns 20
      // arquivos de teste rodando juntos, a primeira navegação até uma tela já passou de
      // 5 s (o padrão). Teste rápido continua rápido: isto é só o limite.
      testTimeout: 20_000,
      // No máximo 6 arquivos por vez. Sem isto, um PC de 20 threads abre uns 20 jsdom juntos, e
      // todos ficam lentos: a rodada levava 338 s e 14 testes estouravam o tempo. Com 6, 131 s.
      maxWorkers: Math.min(6, Math.max(1, availableParallelism() - 1)),
    },
  }),
)
