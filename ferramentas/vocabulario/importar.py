"""Importador do vocabulário do TreinaTecla (H10).

Monta a lista de palavras reais do curso:

    palavra do wordfreq  ->  que o dicionário VERO aceita  ->  e fora da lista de bloqueio

Cada palavra sai com a máscara de bits das teclas que exige, o Zipf e a
origem, no arquivo backend/.../db/migration/R__vocabulario.sql. Quem põe esse
arquivo no banco é o Flyway, sozinho, quando a API sobe: no PC, no CI e no
deploy. Ninguém precisa de Python para o app funcionar; só quem atualiza o
vocabulário roda este script.

Como rodar (dentro de ferramentas/vocabulario, com o requirements.txt instalado):
    python importar.py              gera o R__vocabulario.sql de novo
    python importar.py --conferir   só confere se o arquivo está em dia (o CI usa)
"""

from __future__ import annotations

import argparse
import hashlib
import sys
import urllib.request
from collections.abc import Callable, Iterator
from importlib.metadata import version
from pathlib import Path

import config
import regras


def conferir_versao_do_wordfreq() -> None:
    """Outra versão do wordfreq = outros dados = outro vocabulário."""
    instalada = version("wordfreq")
    if instalada != config.WORDFREQ_VERSAO:
        raise SystemExit(
            f"O wordfreq instalado é o {instalada}, mas o vocabulário usa o {config.WORDFREQ_VERSAO}.\n"
            "Instale as versões certas: pip install -r requirements.txt"
        )


def sha256(conteudo: bytes) -> str:
    return hashlib.sha256(conteudo).hexdigest()


def baixar_vero() -> Path:
    """Baixa o dicionário VERO no commit travado (só na primeira vez) e confere o SHA-256."""
    pasta = config.CACHE / f"vero-{config.VERO_COMMIT[:7]}"
    pasta.mkdir(parents=True, exist_ok=True)
    for arquivo, esperado in config.VERO_ARQUIVOS.items():
        destino = pasta / arquivo
        if destino.exists() and sha256(destino.read_bytes()) == esperado:
            continue
        url = config.VERO_URL.format(commit=config.VERO_COMMIT, arquivo=arquivo)
        print(f"Baixando {arquivo} do VERO...")
        with urllib.request.urlopen(url, timeout=120) as resposta:
            conteudo = resposta.read()
        if sha256(conteudo) != esperado:
            raise SystemExit(f"{arquivo} chegou diferente do esperado (SHA-256 não bate). Nada foi gravado.")
        destino.write_bytes(conteudo)
    return pasta


def carregar_dicionario(pasta: Path) -> Callable[[str], bool]:
    """O VERO é um dicionário do Hunspell; o spylls lê esse formato em Python puro."""
    from spylls.hunspell import Dictionary

    print("Carregando o dicionário VERO...")
    return Dictionary.from_files(str(pasta / "pt_BR")).lookup


def candidatas() -> Iterator[tuple[str, float]]:
    """Todas as palavras do wordfreq em português, da mais comum para a menos comum."""
    from wordfreq import iter_wordlist, zipf_frequency

    for palavra in iter_wordlist(config.IDIOMA):
        yield palavra, zipf_frequency(palavra, config.IDIOMA)


def montar_cabecalho(total: int, tamanho_do_bloqueio: int) -> str:
    """O comentário do topo do SQL. Sem data nem hora: o arquivo só muda se o vocabulário mudar."""
    linhas = [
        "=" * 75,
        "R__vocabulario.sql — vocabulário validado do TreinaTecla",
        "-" * 75,
        "ARQUIVO GERADO: não edite à mão. Quem escreve este arquivo é o importador",
        "(ferramentas/vocabulario/importar.py), e o CI confere se ele está em dia.",
        "Para tirar uma palavra: ferramentas/vocabulario/bloqueio.txt e rode o",
        "importador de novo (o README de lá explica).",
        "",
        "Migração REPETÍVEL (R__, DEC-148): o Flyway roda este arquivo de novo",
        "sempre que o conteúdo dele muda, depois das migrações versionadas. Por",
        "isso ele começa apagando o vocabulário: cada versão traz a lista inteira.",
        "",
        "Regra (doc 01 §12.1): frequência, E dicionário pt-BR, MENOS lista de bloqueio",
        f"  frequência : wordfreq {config.WORDFREQ_VERSAO}, idioma {config.IDIOMA}, "
        f"Zipf >= {config.ZIPF_MINIMO:.2f} [H] (DEC-146)",
        f"  dicionário : VERO (LibreOffice), commit {config.VERO_COMMIT[:7]}",
        f"  formato    : minúsculas a-z, ç e os acentos do ABNT2; {config.TAMANHO_MINIMO}+ letras [H], com vogal",
        f"  bloqueio   : {regras.numero(tamanho_do_bloqueio)} palavras (DEC-147 e DEC-156)",
        f"Resultado: {regras.numero(total)} palavras, da mais comum para a menos comum.",
        "",
        "mascara_teclas = soma de (1 << bit) das teclas que a palavra exige, com os",
        "bits da tabela tecla (V2). Acento conta a tecla morta; ^ e ` contam o Shift.",
        "",
        "Licença: lista derivada do wordfreq (dados CC BY-SA 4.0, Robyn Speer) e do",
        "VERO (LGPLv3 / MPL, Raimundo Moura e equipe). Segue a CC BY-SA 4.0 (DEC-045).",
        "=" * 75,
    ]
    return "\n".join(f"-- {linha}".rstrip() for linha in linhas) + "\n"


def gerar() -> tuple[bytes, regras.Resultado, frozenset[str]]:
    """Roda as regras e devolve o SQL pronto (em bytes, sempre UTF-8 com LF)."""
    conferir_versao_do_wordfreq()
    bits = regras.ler_bits(config.TECLAS_SQL.read_text(encoding="utf-8"))
    bloqueio = regras.ler_bloqueio(config.BLOQUEIO.read_text(encoding="utf-8"))
    no_dicionario = carregar_dicionario(baixar_vero())
    print("Aplicando as regras (leva uns segundos)...")
    resultado = regras.selecionar(
        candidatas(), no_dicionario, bloqueio, bits, config.ZIPF_MINIMO, config.TAMANHO_MINIMO
    )
    cabecalho = montar_cabecalho(len(resultado.palavras), len(bloqueio))
    sql = regras.gerar_sql(resultado.palavras, cabecalho, config.ORIGEM, config.LINHAS_POR_INSERT)
    return sql.encode("utf-8"), resultado, bloqueio


def resumir(resultado: regras.Resultado, bloqueio: frozenset[str]) -> None:
    """O que a pessoa vê no terminal: quantas entraram, quantas saíram e por quê."""
    print()
    print(f"Palavras aceitas: {regras.numero(len(resultado.palavras))}")
    for motivo, quantidade in resultado.descartadas.most_common():
        print(f"  fora, {motivo}: {regras.numero(quantidade)}")
    nao_apareceram = len(bloqueio) - len(resultado.bloqueadas)
    print(f"  (da lista de bloqueio, {regras.numero(nao_apareceram)} nem estavam entre as candidatas)")

    # O vocabulário de cada módulo do MVP (teclas acumuladas): é o que o aluno vai ver
    ensinadas = ""
    for modulo in regras.ler_modulos(config.TECLAS_SQL.read_text(encoding="utf-8")):
        if not modulo.teclas_novas:
            continue  # módulo sem tecla nova tem o mesmo vocabulário do anterior
        ensinadas += modulo.teclas_novas
        palavras = regras.liberadas(resultado.palavras, ensinadas)
        print()
        print(f"Até o {modulo.nome}: {len(palavras)} palavras")
        print("  " + " ".join(palavras))


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(errors="replace")  # terminal sem UTF-8 não derruba o script
    leitor = argparse.ArgumentParser(description="Gera o vocabulário do TreinaTecla.")
    leitor.add_argument(
        "--conferir",
        action="store_true",
        help="não grava nada: só confere se o R__vocabulario.sql está em dia",
    )
    argumentos = leitor.parse_args(argv)

    sql, resultado, bloqueio = gerar()
    resumir(resultado, bloqueio)
    print()

    if argumentos.conferir:
        atual = config.SAIDA_SQL.read_bytes() if config.SAIDA_SQL.exists() else b""
        if atual == sql:
            print(f"OK: {config.SAIDA_SQL.name} está em dia (SHA-256 {sha256(sql)}).")
            return 0
        print(f"ERRO: {config.SAIDA_SQL.name} está diferente do que o importador gera.")
        print("Rode python importar.py dentro de ferramentas/vocabulario e faça o commit do arquivo.")
        return 1

    # write_bytes, e não write_text: no Windows, write_text trocaria o LF por CRLF
    config.SAIDA_SQL.write_bytes(sql)
    print(f"Gravado: {config.SAIDA_SQL.relative_to(config.RAIZ).as_posix()}")
    print(f"SHA-256: {sha256(sql)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
