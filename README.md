# TreinaTecla

Aprenda a digitar com os dez dedos, do zero à automatização.
Somente português do Brasil. Somente computador e notebook com teclado físico ABNT2.

Um produto **SquadTech Founders**: a SquadTech é a empresa, e o Founders é o grupo responsável pelo TreinaTecla.

**Situação:** em desenvolvimento · Marco **M0 — Fundação** · histórias **H01** (repositório) e **H02** (banco de dados) concluídas.

---

## Como o projeto está organizado

```
TreinaTecla/
├─ frontend/            Vue 3 + TypeScript + Vite (o motor de digitação roda aqui, no navegador)
├─ backend/             API REST em Java 21 + Spring Boot 4.2 (contas, curso, sessões)
│  └─ src/main/resources/db/migration/   Migrações do Flyway (V1 estrutura, V2 dados iniciais)
├─ docker-compose.yml   Banco MySQL 8.4 de desenvolvimento, rodando no Docker
├─ .editorconfig        Mesmo estilo de arquivo em qualquer editor
├─ .gitattributes       Fins de linha (LF) e binários
└─ .gitignore           O que nunca vai para o repositório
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
| Spring Boot | 4.2.0 | Escolhe as versões de Flyway (12.11), driver do MySQL e Testcontainers (2.0) |
| Maven | via Maven Wrapper | Não precisa instalar: o `mvnw` baixa a versão certa |
| MySQL | 8.4 LTS | Imagem `mysql:8.4` no Docker (sempre a última correção da linha 8.4) |
| Docker Desktop | atual | Obrigatório para o banco e para os testes do backend |

## Pré-requisitos (Windows)

- Git
- Node.js 24 LTS
- JDK 21 (Eclipse Temurin) com `JAVA_HOME` apontando para ele
- Docker Desktop **aberto** (o ícone da baleia na bandeja precisa estar parado, sem animação)

Confira no terminal:

```powershell
git --version
node -v            # v24.x
java -version      # 21.0.x
docker --version   # se der erro, o Docker Desktop não está instalado ou aberto
```

## Como rodar

São três partes: banco, backend e frontend. Use um terminal para cada uma
das duas últimas.

### 1. Banco de dados (MySQL 8.4 no Docker)

Na **raiz** do repositório:

```powershell
docker compose up -d --wait
```

- `-d` deixa o banco rodando em segundo plano (o terminal fica livre).
- `--wait` só devolve o terminal quando o banco está pronto para conexões.
- Na primeira vez demora mais: o Docker baixa a imagem do MySQL.

O banco continua ligado até você desligar o Docker Desktop ou rodar
`docker compose stop`. Não precisa repetir o comando toda hora.

### 2. Backend · http://localhost:8080

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Ao subir, o **Flyway cria as tabelas sozinho**. Na primeira vez, o log mostra
algo como:

```
Migrating schema `treinatecla` to version "1 - estrutura"
Migrating schema `treinatecla` to version "2 - dados iniciais"
Successfully applied 2 migrations to schema `treinatecla`, now at version v2
```

Nas próximas vezes aparece `Schema `treinatecla` is up to date. No migration necessary.`

Para conferir se a API está de pé e falando com o banco, abra
http://localhost:8080/actuator/health. A resposta deve ter `"status":"UP"` e,
dentro de `components`, o `"db"` também `UP`.

> No Git Bash ou no Linux, use `./mvnw spring-boot:run`.

### 3. Frontend · http://localhost:5173

```powershell
cd frontend
npm install      # só na primeira vez (ou quando o package.json mudar)
npm run dev
```

Para parar o backend ou o frontend: `Ctrl + C` no terminal.

## Banco de dados

| O quê | Valor |
|---|---|
| Servidor | `127.0.0.1`, porta **3307** (no container, o MySQL usa a 3306) |
| Banco | `treinatecla` |
| Usuário da API | `treinatecla` / senha `treinatecla` |
| Administrador | `root` / senha `root` |

São senhas **só de desenvolvimento**, válidas apenas no seu computador (o banco
só aceita conexão do próprio PC). Em produção, usuário e senha chegam por
variável de ambiente (`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`,
`SPRING_DATASOURCE_PASSWORD`), sem mudar código.

**MySQL Workbench:** nova conexão com Hostname `127.0.0.1`, Port `3307`,
Username `treinatecla` e a senha acima.

**Quais migrações já rodaram?** No Workbench (ou no terminal, abaixo):

```sql
SELECT installed_rank, version, description, success FROM flyway_schema_history;
```

Comandos úteis (na raiz do repositório):

```powershell
docker compose ps        # está rodando? "healthy" = pronto
docker compose logs -f   # log do MySQL (Ctrl + C para sair)
docker compose stop      # desliga o banco (os dados continuam no volume)
docker compose down -v   # APAGA o banco inteiro; o Flyway recria tudo na próxima subida da API

# Terminal do MySQL dentro do container (pede a senha: treinatecla)
docker compose exec mysql mysql -u treinatecla -p --default-character-set=utf8mb4 treinatecla
```

**Regra das migrações:** migração já aplicada **nunca é editada**. Mudou a
estrutura ou um dado inicial? Crie uma migração nova em
`backend/src/main/resources/db/migration` com a próxima versão (`V3__descricao.sql`).

## Como testar

```powershell
# Frontend (dentro de frontend/)
npx vitest run     # testes unitários
npm run build      # checagem de tipos + build de produção
npm run lint       # Oxlint + ESLint

# Backend (dentro de backend/) — precisa do Docker Desktop aberto
.\mvnw.cmd test
```

Os testes do backend **não usam o banco do docker-compose**. Cada execução
sobe um MySQL 8.4 descartável com o **Testcontainers**, roda as migrações nele,
confere o resultado e joga o container fora. Por isso o seu banco de
desenvolvimento nunca é afetado pelos testes. Na primeira vez demora mais
(download da imagem).

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| `Communications link failure` ao subir o backend | O banco está desligado. Rode `docker compose up -d --wait` na raiz. |
| `Could not find a valid Docker environment` no `mvnw test` | O Docker Desktop está fechado. Abra e espere a baleia parar. |
| `port is already allocated` ou `ports are not available` no `docker compose up` | Outro programa (ou o próprio Windows) está usando a porta 3307. Feche o programa, ou troque a porta no `docker-compose.yml` **e** no `application.properties`. |
| Migração falhou no meio e a API não sobe mais | O MySQL não desfaz `CREATE TABLE` que já rodou. No desenvolvimento: corrija o SQL, rode `docker compose down -v` e suba tudo de novo. |
| `ç` ou acento aparecem estranhos (`Ã§`) no terminal do MySQL | Faltou `--default-character-set=utf8mb4` no comando. O dado no banco está certo. |

## Padrão de commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/) em português:

```
tipo(escopo): descrição no imperativo
```

Exemplos: `feat(motor): adiciona estados de domínio por tecla` ·
`fix(treino): corrige captura do ç` · `docs: atualiza README` · `chore: atualiza dependências`.

## Licença

Ainda sem licença de código aberto: todos os direitos reservados.
