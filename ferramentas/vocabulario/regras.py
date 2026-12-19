"""Regras do vocabulário, em funções puras.

Nada aqui acessa a rede, lê arquivo ou usa biblioteca de fora: quem faz isso
é o importar.py. Por isso estas regras têm teste unitário (testes/) que roda
em milissegundos, sem baixar nada.

A regra principal é a RN01 (doc 01 §12.1): uma palavra só aparece quando
todas as teclas que ela exige já foram ensinadas, contando a tecla morta do
acento e o Shift. A máscara de bits é o jeito rápido de conferir isso.
"""

from __future__ import annotations

import re
from collections import Counter
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field

# ---------------------------------------------------------------------------
# Teclas de cada caractere no ABNT2
# ---------------------------------------------------------------------------
# Letra sem acento (e o ç) é uma tecla só, com o próprio nome. Acento é tecla
# morta: "á" é ´ e depois a. O ^ e o ` saem das mesmas teclas com Shift:
# "â" = Shift + ~ e depois a; "à" = Shift + ´ e depois a.
TECLAS_DO_ACENTO: dict[str, tuple[str, ...]] = {
    "á": ("´", "a"),
    "é": ("´", "e"),
    "í": ("´", "i"),
    "ó": ("´", "o"),
    "ú": ("´", "u"),
    "à": ("´", "shift", "a"),
    "ã": ("~", "a"),
    "õ": ("~", "o"),
    "â": ("~", "shift", "a"),
    "ê": ("~", "shift", "e"),
    "ô": ("~", "shift", "o"),
}

# Só minúsculas (maiúscula exige Shift, que vem depois), sem hífen, número ou
# apóstrofo. O trema saiu da língua em 2009: u com trema não entra.
FORMATO = re.compile(r"[a-zçáéíóúàãõâêô]+")
VOGAL = re.compile(r"[aeiouáéíóúàãõâêô]")


def teclas_da_palavra(palavra: str) -> frozenset[str]:
    """As teclas que a palavra exige: "não" → {n, ~, a, o}."""
    teclas: set[str] = set()
    for caractere in palavra:
        teclas.update(TECLAS_DO_ACENTO.get(caractere, (caractere,)))
    return frozenset(teclas)


def mascara(palavra: str, bits: dict[str, int]) -> int:
    """Soma de (1 << bit) das teclas que a palavra exige: "de" → bit 3 + bit 4 = 8 + 16 = 24."""
    total = 0
    for tecla in teclas_da_palavra(palavra):
        if tecla not in bits:
            raise ValueError(f'"{palavra}" exige a tecla "{tecla}", que não está na tabela tecla')
        total |= 1 << bits[tecla]
    return total


def formato_valido(palavra: str, tamanho_minimo: int) -> bool:
    """Minúsculas do ABNT2, com pelo menos `tamanho_minimo` letras e uma vogal.

    A vogal tira símbolo de unidade e sigla que o dicionário aceita (kg, km, cm).
    """
    return (
        len(palavra) >= tamanho_minimo
        and FORMATO.fullmatch(palavra) is not None
        and VOGAL.search(palavra) is not None
    )


# ---------------------------------------------------------------------------
# Leitura do que já existe no repositório (texto entra, dado sai)
# ---------------------------------------------------------------------------
# Uma linha do INSERT INTO tecla da V2: ('a', 'KeyA',  0, 'esquerda', ...
_LINHA_TECLA = re.compile(r"\('([^']+)',\s*'\w+',\s*(\d+),")

# Uma linha do INSERT INTO etapa da V2: ('asdf', 1, 'Módulo 1 · ...', 'asdf ', 'novas', ...
_LINHA_ETAPA = re.compile(r"\('(\w+)',\s*(\d+),\s*'([^']*)',\s*'([^']*)',\s*'(?:novas|alternancia|tudo)'")


def ler_bits(sql: str) -> dict[str, int]:
    """O bit de cada tecla, lido do INSERT INTO tecla: {"a": 0, ..., " ": 30}."""
    bits = {simbolo: int(bit) for simbolo, bit in _LINHA_TECLA.findall(sql)}
    if not bits:
        raise ValueError("nenhuma tecla encontrada no SQL da tabela tecla")
    if len(set(bits.values())) != len(bits):
        raise ValueError("duas teclas com o mesmo bit no SQL da tabela tecla")
    return bits


@dataclass(frozen=True)
class Modulo:
    """Um módulo do curso, só com o que o resumo do importador precisa."""

    numero: int
    nome: str
    teclas_novas: str


def ler_modulos(sql: str) -> list[Modulo]:
    """Os módulos do INSERT INTO etapa, na ordem do curso."""
    modulos = [
        Modulo(int(numero), nome, teclas)
        for _id, numero, nome, teclas in _LINHA_ETAPA.findall(sql)
    ]
    return sorted(modulos, key=lambda modulo: modulo.numero)


def ler_bloqueio(texto: str) -> frozenset[str]:
    """As palavras da lista de bloqueio, separadas por espaço ou linha; # começa um comentário.

    Erro de digitação na lista não pode passar quieto: palavra fora do formato
    ou repetida para o importador com a linha do problema.
    """
    palavras: list[str] = []
    for numero, linha in enumerate(texto.splitlines(), start=1):
        for palavra in linha.split("#", 1)[0].split():
            if FORMATO.fullmatch(palavra) is None:
                raise ValueError(
                    f'bloqueio.txt, linha {numero}: "{palavra}" não é uma palavra em minúsculas do ABNT2'
                )
            palavras.append(palavra)
    repetidas = sorted(palavra for palavra, vezes in Counter(palavras).items() if vezes > 1)
    if repetidas:
        raise ValueError(f"bloqueio.txt: palavras repetidas: {', '.join(repetidas)}")
    return frozenset(palavras)


# ---------------------------------------------------------------------------
# Seleção: frequência, E dicionário, MENOS bloqueio
# ---------------------------------------------------------------------------
@dataclass(frozen=True)
class Palavra:
    """Uma palavra aceita, já no formato da tabela palavra."""

    texto: str
    mascara: int
    zipf: float


# Por que uma candidata ficou de fora (para o resumo do importador)
ABAIXO_DO_CORTE = "abaixo do corte de frequência"
FORA_DO_FORMATO = "fora do formato"
BLOQUEADA = "na lista de bloqueio"
FORA_DO_DICIONARIO = "fora do dicionário"


@dataclass
class Resultado:
    palavras: list[Palavra]
    descartadas: Counter[str] = field(default_factory=Counter)
    # Palavras da lista de bloqueio que apareceram (as outras nem chegaram perto)
    bloqueadas: set[str] = field(default_factory=set)


def selecionar(
    candidatas: Iterable[tuple[str, float]],
    no_dicionario: Callable[[str], bool],
    bloqueio: frozenset[str],
    bits: dict[str, int],
    zipf_minimo: float,
    tamanho_minimo: int,
) -> Resultado:
    """Aplica as regras, na ordem da mais barata para a mais cara.

    O dicionário fica por último porque é a conferência mais lenta. A saída
    vem da palavra mais comum para a menos comum; no empate, em ordem
    alfabética. Mesma entrada, mesma saída: o arquivo gerado nunca muda à toa.
    """
    aceitas: dict[str, Palavra] = {}
    resultado = Resultado(palavras=[])
    for texto, zipf in candidatas:
        if zipf < zipf_minimo:
            resultado.descartadas[ABAIXO_DO_CORTE] += 1
        elif not formato_valido(texto, tamanho_minimo):
            resultado.descartadas[FORA_DO_FORMATO] += 1
        elif texto in bloqueio:
            resultado.descartadas[BLOQUEADA] += 1
            resultado.bloqueadas.add(texto)
        elif not no_dicionario(texto):
            resultado.descartadas[FORA_DO_DICIONARIO] += 1
        else:
            aceitas[texto] = Palavra(texto, mascara(texto, bits), zipf)
    resultado.palavras = sorted(aceitas.values(), key=lambda p: (-p.zipf, p.texto))
    return resultado


def liberadas(palavras: Iterable[Palavra], teclas: Iterable[str]) -> list[str]:
    """As palavras que dá para digitar só com estas teclas (RN01)."""
    ensinadas = frozenset(teclas)
    return [p.texto for p in palavras if teclas_da_palavra(p.texto) <= ensinadas]


# ---------------------------------------------------------------------------
# O arquivo SQL
# ---------------------------------------------------------------------------
def gerar_sql(palavras: list[Palavra], cabecalho: str, origem: str, linhas_por_insert: int) -> str:
    """O R__vocabulario.sql inteiro: apaga o vocabulário e insere a lista nova.

    Uma palavra por linha: no Git, bloquear uma palavra aparece como uma linha
    a menos, fácil de revisar no PR.
    """
    if "'" in origem:
        raise ValueError("a origem não pode ter apóstrofo")
    partes = [
        cabecalho,
        f"SET @origem = '{origem}';",
        "",
        "DELETE FROM palavra;",
        "",
    ]
    for inicio in range(0, len(palavras), linhas_por_insert):
        bloco = palavras[inicio : inicio + linhas_por_insert]
        valores = ",\n".join(f"  ('{p.texto}', {p.mascara}, {p.zipf:.2f}, @origem)" for p in bloco)
        partes.append(f"INSERT INTO palavra (texto, mascara_teclas, zipf, origem) VALUES\n{valores};")
        partes.append("")
    return "\n".join(partes)


def numero(valor: int) -> str:
    """26659 → "26.659" (milhar com ponto, como se escreve no Brasil)."""
    return f"{valor:,}".replace(",", ".")
