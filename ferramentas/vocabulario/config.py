"""Parâmetros e fontes do importador de vocabulário.

Tudo o que muda o vocabulário fica aqui, num lugar só:
- os números marcados [H] são hipóteses de projeto (RN21), nunca fixos no
  meio do código;
- as fontes ficam travadas numa versão exata. Assim, rodar o importador de
  novo, em qualquer computador, gera o mesmo arquivo, byte a byte.
"""

from pathlib import Path

# --- Pastas -----------------------------------------------------------------
PASTA = Path(__file__).resolve().parent
RAIZ = PASTA.parent.parent
MIGRACOES = RAIZ / "backend" / "src" / "main" / "resources" / "db" / "migration"

# --- Regras (DEC-146) -------------------------------------------------------
# [H] Corte de frequência na escala Zipf: 3 = a palavra aparece uma vez a cada
# milhão de palavras. Abaixo disso entra muita palavra que ninguém conhece, e
# o treino sorteia pela tecla fraca, não pela fama da palavra.
ZIPF_MINIMO = 3.0

# [H] Palavra de uma letra só ("a", "e") é tecla, não palavra.
TAMANHO_MINIMO = 2

# --- Fontes (DEC-045, DEC-149) ----------------------------------------------
# Frequência: wordfreq (código Apache 2.0, dados CC BY-SA 4.0). Os dados vêm
# dentro do pacote, então a versão do pacote É a versão dos dados.
IDIOMA = "pt"
WORDFREQ_VERSAO = "3.1.1"

# Dicionário pt-BR: VERO, do LibreOffice (LGPLv3 / MPL). Baixado do espelho
# oficial no GitHub, num commit fixo, e conferido pelo SHA-256.
VERO_COMMIT = "5cf23af85b47be6e398add826da1a02175be4238"
VERO_URL = "https://raw.githubusercontent.com/LibreOffice/dictionaries/{commit}/pt_BR/{arquivo}"
VERO_ARQUIVOS = {
    "pt_BR.dic": "a38bfb26b68ece2834e79fe83e48d5792652970ace12db89d1b9674bf9933183",
    "pt_BR.aff": "21d8ad2a769a60e17e2b5ea4ef11d4d593a58b9e2a82d642ef82d6a4c5523865",
}

# Vai para a coluna palavra.origem (até 40 caracteres): de onde a palavra veio.
ORIGEM = f"wordfreq {WORDFREQ_VERSAO} + VERO {VERO_COMMIT[:7]}"

# --- Arquivos ---------------------------------------------------------------
# Os bits de cada tecla saem da tabela tecla, criada na V2: uma fonte só.
TECLAS_SQL = MIGRACOES / "V2__dados_iniciais.sql"
BLOQUEIO = PASTA / "bloqueio.txt"
SAIDA_SQL = MIGRACOES / "R__vocabulario.sql"
# Onde o dicionário baixado fica guardado (fora do Git: ver .gitignore)
CACHE = PASTA / ".cache"

# Palavras por INSERT no SQL gerado: comandos menores, um por bloco
LINHAS_POR_INSERT = 1000
