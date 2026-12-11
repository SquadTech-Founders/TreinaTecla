# Frontend · TreinaTecla

Vue 3 (Composition API, `<script setup>`) + TypeScript + Vite + Pinia + Vue Router.
Testes com Vitest. Lint com ESLint + Oxlint. Formatação com Prettier.

Criado com `npx create-vue@3.24.0 frontend --ts --router --pinia --vitest --eslint --prettier --bare`.

## Comandos

| Comando | O que faz |
|---|---|
| `npm install` | Instala as dependências (só na primeira vez ou quando o `package.json` mudar) |
| `npm run dev` | Sobe o servidor de desenvolvimento em http://localhost:5173 |
| `npx vitest run` | Roda os testes uma vez |
| `npm run test:unit` | Roda os testes em modo observação (aperte `q` para sair) |
| `npm run build` | Checa os tipos (vue-tsc) e gera a versão de produção em `dist/` |
| `npm run lint` | Procura problemas no código (Oxlint + ESLint) e corrige o que der |
| `npm run format` | Formata o código de `src/` com o Prettier |

Instruções completas do projeto: veja o `README.md` na raiz do repositório.
