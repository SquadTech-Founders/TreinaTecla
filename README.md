# TreinaTecla

Aprenda a digitar com os dez dedos, do zero à automatização.
Somente português do Brasil. Somente computador e notebook com teclado físico ABNT2.

Um produto **SquadTech Founders**: a SquadTech é a empresa, e o Founders é o grupo responsável pelo TreinaTecla.

**Situação:** em desenvolvimento · Marco **M0 — Fundação** · história **H01** (repositório) concluída.

---

## Como o projeto está organizado

```
TreinaTecla/
├─ frontend/       Vue 3 + TypeScript + Vite (o motor de digitação roda aqui, no navegador)
├─ backend/        API REST em Java 21 + Spring Boot 4.2 (contas, curso, sessões)
├─ .editorconfig   Mesmo estilo de arquivo em qualquer editor
├─ .gitattributes  Fins de linha (LF) e binários
└─ .gitignore      O que nunca vai para o repositório
```

Arquitetura: **monólito modular** com API REST. O motor de digitação roda 100% no
navegador, sem nenhuma requisição HTTP por tecla. O servidor só recebe a sessão
quando ela termina.

## Versões (confirmadas em 10/12/2026)

| Ferramenta | Versão | Observação |
|---|---|---|
| Node.js | 24 LTS | Mínimo aceito pelo frontend: 22.18 ou 24.12 |
| npm | o que vem com o Node | |
| Vue | 3.5 | A 3.6 ainda está em release candidate |
| Vite | 8 | |
| Vue Router / Pinia | 5 / 4 | |
| TypeScript | 6.0 | Travado pelo create-vue 3.24.0 (compatível com o vue-tsc). O 7 fica para depois |
| Vitest | 4.1 | Travado pelo create-vue 3.24.0. O 5 fica para depois |
| ESLint / Oxlint / Prettier | 10 / 1.82 / 3.9 | |
| Java (JDK) | 21 LTS | Eclipse Temurin 21.0.13.1 ou mais novo |
| Spring Boot | 4.2.0 | |
| Maven | via Maven Wrapper | Não precisa instalar: o `mvnw` baixa a versão certa |
| MySQL | 8.4 LTS | Entra na H02, rodando no Docker |
| Docker Desktop | atual | Entra na H02 |

## Pré-requisitos (Windows)

- Git
- Node.js 24 LTS
- JDK 21 (Eclipse Temurin) com `JAVA_HOME` apontando para ele

Confira no terminal:

```powershell
git --version
node -v         # v24.x
java -version   # 21.0.x
```

## Como rodar

Cada parte sobe com **um comando**. Use dois terminais.

### Frontend · http://localhost:5173

```powershell
cd frontend
npm install      # só na primeira vez (ou quando o package.json mudar)
npm run dev
```

### Backend · http://localhost:8080

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Para conferir se a API está de pé, abra http://localhost:8080/actuator/health. A resposta
deve ser `{"status":"UP"}`.

> No Git Bash ou no Linux, use `./mvnw spring-boot:run`.

Para parar qualquer um dos dois: `Ctrl + C` no terminal.

## Como testar

```powershell
# Frontend (dentro de frontend/)
npx vitest run     # testes unitários
npm run build      # checagem de tipos + build de produção
npm run lint       # Oxlint + ESLint

# Backend (dentro de backend/)
.\mvnw.cmd test
```

## Padrão de commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português:

```
tipo(escopo): descrição no imperativo
```

Exemplos: `feat(motor): adiciona estados de domínio por tecla` ·
`fix(treino): corrige captura do ç` · `docs: atualiza README` · `chore: atualiza dependências`.

## Licença

Ainda sem licença de código aberto: todos os direitos reservados.
