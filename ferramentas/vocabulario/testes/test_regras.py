"""Testes das regras do vocabulário (regras.py).

Rodam sem internet e sem as bibliotecas de fora: só Python. Dentro de
ferramentas/vocabulario:
    python -m pytest testes            (o mesmo que o CI roda)
    python -m unittest discover testes (sem instalar nada)
"""

import unittest
from collections import Counter

import config
import regras

V2 = config.TECLAS_SQL.read_text(encoding="utf-8")
BITS = regras.ler_bits(V2)


class TeclasDaPalavra(unittest.TestCase):
    def test_letra_sem_acento_e_uma_tecla_so(self):
        self.assertEqual(regras.teclas_da_palavra("casa"), {"c", "a", "s"})

    def test_o_c_cedilha_e_uma_tecla_diferente_do_c(self):
        self.assertEqual(regras.teclas_da_palavra("faça"), {"f", "a", "ç"})

    def test_til_e_agudo_contam_a_tecla_morta(self):
        self.assertEqual(regras.teclas_da_palavra("não"), {"n", "~", "a", "o"})
        self.assertEqual(regras.teclas_da_palavra("café"), {"c", "a", "f", "´", "e"})

    def test_circunflexo_e_crase_contam_o_shift(self):
        self.assertEqual(regras.teclas_da_palavra("você"), {"v", "o", "c", "~", "shift", "e"})
        self.assertEqual(regras.teclas_da_palavra("às"), {"´", "shift", "a", "s"})

    def test_cada_acento_do_portugues_no_abnt2(self):
        # doc 02 §2.2: ´ e ~ são teclas mortas; com Shift, as mesmas teclas dão ` e ^
        esperadas = {
            "á": {"´", "a"}, "é": {"´", "e"}, "í": {"´", "i"}, "ó": {"´", "o"}, "ú": {"´", "u"},
            "à": {"´", "shift", "a"},
            "ã": {"~", "a"}, "õ": {"~", "o"},
            "â": {"~", "shift", "a"}, "ê": {"~", "shift", "e"}, "ô": {"~", "shift", "o"},
        }
        for caractere, teclas in esperadas.items():
            with self.subTest(caractere=caractere):
                self.assertEqual(regras.teclas_da_palavra(caractere), teclas)
        # Todo acento que o formato aceita tem a sua regra (nenhum fica sem tecla morta)
        acentuadas = set("áéíóúàãõâêô")
        self.assertEqual(set(regras.TECLAS_DO_ACENTO), acentuadas)


class Mascara(unittest.TestCase):
    def test_soma_os_bits_das_teclas(self):
        # d é o bit 3 (vale 8) e e é o bit 4 (vale 16): 8 + 16 = 24
        self.assertEqual(regras.mascara("de", BITS), 24)

    def test_bate_com_as_mascaras_calculadas_na_h02(self):
        # Os mesmos números das palavras de exemplo do schema.sql (doc 02 §9.1)
        esperadas = {"faça": 67108897, "não": 268460033, "você": 807419924, "também": 134746131}
        for palavra, mascara in esperadas.items():
            with self.subTest(palavra=palavra):
                self.assertEqual(regras.mascara(palavra, BITS), mascara)

    def test_tecla_que_nao_existe_na_tabela_para_o_importador(self):
        sem_o_z = {tecla: bit for tecla, bit in BITS.items() if tecla != "z"}
        with self.assertRaisesRegex(ValueError, '"zero" exige a tecla "z"'):
            regras.mascara("zero", sem_o_z)


class Formato(unittest.TestCase):
    def test_aceita_minusculas_com_acento_e_cedilha(self):
        for palavra in ("casa", "pão", "você", "às", "coração"):
            with self.subTest(palavra=palavra):
                self.assertTrue(regras.formato_valido(palavra, 2))

    def test_recusa_o_que_o_curso_ainda_nao_ensina_ou_nao_e_palavra(self):
        recusadas = {
            "a": "uma letra só",
            "kg": "sem vogal (símbolo de unidade)",
            "Brasil": "maiúscula (exige Shift)",
            "guarda-chuva": "hífen",
            "linguiça2": "número",
            "ping\u00fcim": "trema (escrito como código, DEC-118)",
            "d'água": "apóstrofo",
        }
        for palavra, motivo in recusadas.items():
            with self.subTest(palavra=palavra, motivo=motivo):
                self.assertFalse(regras.formato_valido(palavra, 2))


class LeituraDaV2(unittest.TestCase):
    def test_le_as_31_teclas_com_um_bit_cada(self):
        self.assertEqual(len(BITS), 31)
        self.assertEqual(sorted(BITS.values()), list(range(31)))
        self.assertEqual(BITS["ç"], 26)
        self.assertEqual(BITS["shift"], 29)
        self.assertEqual(BITS[" "], 30)

    def test_le_os_5_modulos_na_ordem(self):
        modulos = regras.ler_modulos(V2)
        self.assertEqual([m.numero for m in modulos], [1, 2, 3, 4, 5])
        self.assertEqual([m.teclas_novas for m in modulos], ["asdf ", "jklç", "", "gh", ""])

    def test_bit_repetido_e_erro(self):
        sql = "('a', 'KeyA', 0, 'esquerda'), ('b', 'KeyB', 0, 'esquerda')"
        with self.assertRaisesRegex(ValueError, "mesmo bit"):
            regras.ler_bits(sql)


class ListaDeBloqueio(unittest.TestCase):
    def test_aceita_varias_por_linha_comentario_e_linha_vazia(self):
        texto = "# palavrões\nfoda porra\n\n  merda   # comentário no fim\n"
        self.assertEqual(regras.ler_bloqueio(texto), {"foda", "porra", "merda"})

    def test_palavra_fora_do_formato_diz_a_linha(self):
        with self.assertRaisesRegex(ValueError, 'linha 2: "Safada"'):
            regras.ler_bloqueio("foda\nSafada\n")

    def test_palavra_repetida_e_erro(self):
        with self.assertRaisesRegex(ValueError, "repetidas: foda"):
            regras.ler_bloqueio("foda porra\nfoda\n")

    def test_a_lista_do_repositorio_e_valida(self):
        bloqueio = regras.ler_bloqueio(config.BLOQUEIO.read_text(encoding="utf-8"))
        # doc 01 §12.1: "safada" aparecia entre as primeiras da linha central
        self.assertIn("safada", bloqueio)
        self.assertIn("maconha", bloqueio)  # temas pesados (DEC-156)
        # estrangeirismo que o dicionário aceita e o Brasil usa fica (DEC-155)
        self.assertNotIn("flash", bloqueio)


class Selecao(unittest.TestCase):
    DICIONARIO = {"casa", "sala", "safada", "faça", "não", "asa"}

    def selecionar(self, candidatas, bloqueio=frozenset()):
        return regras.selecionar(
            candidatas,
            no_dicionario=self.DICIONARIO.__contains__,
            bloqueio=frozenset(bloqueio),
            bits=BITS,
            zipf_minimo=3.0,
            tamanho_minimo=2,
        )

    def test_frequencia_formato_bloqueio_e_dicionario(self):
        resultado = self.selecionar(
            [
                ("casa", 5.99),
                ("the", 5.50),  # fora do dicionário
                ("safada", 4.00),  # bloqueada
                ("a", 7.00),  # fora do formato
                ("asa", 3.00),  # bem no corte: entra
                ("sala", 2.99),  # abaixo do corte
            ],
            bloqueio={"safada"},
        )
        self.assertEqual([p.texto for p in resultado.palavras], ["casa", "asa"])
        self.assertEqual(
            resultado.descartadas,
            Counter(
                {
                    regras.FORA_DO_DICIONARIO: 1,
                    regras.BLOQUEADA: 1,
                    regras.FORA_DO_FORMATO: 1,
                    regras.ABAIXO_DO_CORTE: 1,
                }
            ),
        )
        self.assertEqual(resultado.bloqueadas, {"safada"})

    def test_bloqueada_sai_mesmo_estando_no_dicionario(self):
        resultado = self.selecionar([("safada", 4.0), ("casa", 5.0)], bloqueio={"safada"})
        self.assertEqual([p.texto for p in resultado.palavras], ["casa"])

    def test_da_mais_comum_para_a_menos_comum_e_empate_em_ordem_alfabetica(self):
        resultado = self.selecionar([("sala", 4.0), ("casa", 5.0), ("asa", 4.0)])
        self.assertEqual([p.texto for p in resultado.palavras], ["casa", "asa", "sala"])

    def test_cada_palavra_sai_com_a_mascara_e_o_zipf(self):
        resultado = self.selecionar([("não", 7.06)])
        self.assertEqual(resultado.palavras, [regras.Palavra("não", 268460033, 7.06)])

    def test_liberadas_segue_a_rn01(self):
        resultado = self.selecionar([("casa", 5.0), ("sala", 4.0), ("faça", 4.0), ("não", 7.0)])
        linha_central = "asdfghjklç "
        self.assertEqual(regras.liberadas(resultado.palavras, linha_central), ["faça", "sala"])


class ArquivoSql(unittest.TestCase):
    PALAVRAS = [regras.Palavra("de", 24, 7.68), regras.Palavra("não", 268460033, 7.06), regras.Palavra("asa", 262145, 3.0)]

    def test_apaga_antes_e_insere_uma_palavra_por_linha(self):
        sql = regras.gerar_sql(self.PALAVRAS, "-- topo\n", "origem x", linhas_por_insert=2)
        self.assertTrue(sql.startswith("-- topo\n\nSET @origem = 'origem x';\n\nDELETE FROM palavra;\n"))
        self.assertIn("  ('não', 268460033, 7.06, @origem);", sql)
        self.assertIn("  ('asa', 262145, 3.00, @origem);", sql)  # sempre duas casas
        self.assertEqual(sql.count("INSERT INTO palavra"), 2)  # 2 por INSERT: 2 + 1
        self.assertTrue(sql.endswith(";\n"))

    def test_origem_com_apostrofo_e_recusada(self):
        with self.assertRaises(ValueError):
            regras.gerar_sql(self.PALAVRAS, "", "d'água", linhas_por_insert=10)

    def test_numero_com_milhar_brasileiro(self):
        self.assertEqual(regras.numero(25992), "25.992")


if __name__ == "__main__":
    unittest.main()
