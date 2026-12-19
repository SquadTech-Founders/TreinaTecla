# Importador de vocabulário (H10)

Monta a lista de palavras reais do TreinaTecla e grava no arquivo que o Flyway põe no banco:
`backend/src/main/resources/db/migration/R__vocabulario.sql`.

```
palavra do wordfreq  →  que o dicionário VERO aceita  →  e que não está na lista de bloqueio
```

**Quem precisa rodar isto?** Só quem for **mudar o vocabulário** (bloquear uma palavra, mudar o
corte). O app, o CI e o deploy usam o `R__vocabulario.sql` que já está no repositório: o servidor
não precisa de Python, e a API aplica o arquivo sozinha quando sobe.

Por que Python, se o resto é Java e TypeScript? Porque o **wordfreq**, a fonte de frequência, só
existe em Python. É uma ferramenta de desenvolvimento: nada daqui roda dentro do app (DEC-149).

## O que tem nesta pasta

| Arquivo | O que faz |
|---|---|
| `importar.py` | O importador: baixa o dicionário, aplica as regras, grava o SQL e mostra o resumo |
| `regras.py` | As regras em funções puras (teclas de cada letra, máscara, formato, seleção, SQL). Sem rede e sem arquivo |
| `config.py` | Os números [H] (corte de Zipf, tamanho mínimo) e as fontes travadas (versão do wordfreq, commit e SHA-256 do VERO) |
| `bloqueio.txt` | As palavras que nunca entram, por categoria |
| `requirements.txt` | As bibliotecas, travadas na versão exata |
| `testes/test_regras.py` | Os testes das regras |

## As regras, na ordem

1. **Frequência:** todas as palavras do português no wordfreq 3.1.1, com **Zipf de 3 para cima** (uma vez a
   cada milhão de palavras; DEC-146). O treino sorteia pela tecla fraca, não pela fama da palavra:
   palavra rara apareceria tanto quanto palavra comum.
2. **Formato:** só minúsculas (maiúscula exige Shift), letras do ABNT2 e os acentos (á é í ó ú à ã õ
   â ê ô) e o ç. Duas letras ou mais, com pelo menos uma vogal: sai `a`, `e`, e sai `kg`, `km`.
3. **Bloqueio:** o `bloqueio.txt` (regra moderada, DEC-147, mais drogas e suicídio, DEC-156).
   Estrangeirismo que o dicionário aceita e o Brasil usa fica (`flash`, `hall`, `show`,
   `internet`: DEC-155); sai só a palavra que aparece porque o texto em volta era de outra língua.
4. **Dicionário:** só fica o que o VERO aceita. Sai `the`, `vc`, `nao`, `idéia` (grafia antiga).

Cada palavra aceita ganha a **máscara de bits** das teclas que exige, com os bits da tabela `tecla`
(lidos da `V2__dados_iniciais.sql`, a fonte única). O acento conta a tecla morta e o `^` e o `` ` ``
contam o Shift: `não` exige n, ~, a, o; `você` exige também o Shift.

## Como rodar (Windows, PowerShell)

Precisa do **Python 3.12 ou mais novo** (python.org; na instalação, marque **Add python.exe to
PATH**). Dentro desta pasta:

```powershell
cd ferramentas\vocabulario

# Só na primeira vez: um ambiente só para o importador, com as versões certas
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Gera o R__vocabulario.sql de novo (uns 15 segundos; na primeira vez baixa o VERO, ~5 MB)
.\.venv\Scripts\python.exe importar.py
```

> Chamar o `python.exe` de dentro do `.venv` dispensa o `Activate.ps1`, que o Windows costuma
> bloquear ("execução de scripts foi desabilitada"). No Linux: `python3 -m venv .venv` e
> `.venv/bin/python importar.py`.

O terminal mostra quantas palavras entraram, por que as outras ficaram de fora e as palavras de
cada módulo do MVP:

```
Palavras aceitas: 25.880
  fora, abaixo do corte de frequência: 234.234
  fora, fora do dicionário: 6.357
  fora, na lista de bloqueio: 782
  fora, fora do formato: 726
  (da lista de bloqueio, 44 nem estavam entre as candidatas)

Até o Módulo 1 · ASDF (mão esquerda): 10 palavras
  da as das dada asas dadas asa fadas fada assada
...
Gravado: backend/src/main/resources/db/migration/R__vocabulario.sql
SHA-256: 5c0abd0875406aa0aa52616e8cfa1e9ecc0ba384d487be85ac483949609fbbdb
```

**Sempre o mesmo resultado.** As versões estão travadas (`requirements.txt`, `config.py`) e o
arquivo não tem data nem hora. Com as mesmas regras, qualquer computador chega no mesmo SHA-256.

## Tirar uma palavra do vocabulário

1. Escreva a palavra no `bloqueio.txt`, na categoria certa. Cada forma conta separado: bloquear
   `safada` não bloqueia `safado`.
2. Rode `.\.venv\Scripts\python.exe importar.py`.
3. Confira com `git diff`: o `R__vocabulario.sql` tem que perder só as linhas das palavras que
   você bloqueou (uma palavra por linha, de propósito).
4. Faça o commit do `bloqueio.txt` **junto** com o `R__vocabulario.sql`.

Na próxima subida da API, o Flyway vê que o arquivo mudou e aplica de novo (é uma migração
repetível, DEC-148). Para mudar o corte de frequência ou o tamanho mínimo, mude o `config.py`:
são números [H], e mudar um deles pede uma decisão nova (DEC).

## Testes

```powershell
.\.venv\Scripts\python.exe -m pytest testes         # o mesmo que o CI roda
.\.venv\Scripts\python.exe importar.py --conferir   # o R__vocabulario.sql está em dia?
```

Os testes das regras rodam sem internet e sem baixar nada. Sem pytest, também dá:
`python -m unittest discover testes`.

O CI (job **Ferramentas**) roda os dois. O `--conferir` gera tudo de novo na memória e compara
com o arquivo do repositório: se alguém mexeu no `bloqueio.txt` e esqueceu de rodar o importador,
ou editou o SQL à mão, o CI fica vermelho.

As regras também são conferidas do outro lado, sem confiar neste importador: o
`VocabularioRegrasTests` (backend) recalcula em Java a máscara de cada palavra e a RN01 de cada
módulo, e o `vocabulario.spec.ts` (frontend) confere a conta de bits do navegador.

## Fontes e licenças

| Fonte | O que dá | Licença |
|---|---|---|
| [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1, de Robyn Speer | A frequência de cada palavra | Código Apache 2.0; **dados CC BY-SA 4.0** |
| [VERO](https://github.com/LibreOffice/dictionaries/tree/master/pt_BR), do LibreOffice (Raimundo Moura e equipe), commit `5cf23af` | Se a palavra existe em pt-BR | LGPLv3 / MPL |
| spylls 0.1.7 | Lê o dicionário do VERO (formato do Hunspell) em Python | MPL 2.0 (só a ferramenta) |

O wordfreq junta dados do Google Books Ngrams, OpenSubtitles, SUBTLEX, Wikipédia, Twitter, Reddit
e outros (a lista está no README dele). O VERO não vai no repositório: o importador baixa os dois
arquivos do espelho oficial do LibreOffice no GitHub, sempre no mesmo commit, e confere o SHA-256.

A lista gerada é derivada das duas fontes e segue a **CC BY-SA 4.0** (DEC-045). Cada palavra
guarda a origem na coluna `palavra.origem` (`wordfreq 3.1.1 + VERO 5cf23af`). Os créditos vão para
a página Sobre (H37), e as licenças são conferidas de novo antes de ir ao ar (H31).

## Depois (fora da H10)

- **H41:** dificuldade de cada palavra (1 a 6), calculada aqui (coluna `palavra.dificuldade`).
- **M7 (módulos 6+):** cada história de módulo novo confere as palavras que ele libera.
- **H55:** com mais de 31 teclas, a máscara no navegador passa para BigInt.
- Se uma migração nova mudar a tabela `tecla`, o importador passa a ler os bits dela também (hoje
  lê só a V2).
