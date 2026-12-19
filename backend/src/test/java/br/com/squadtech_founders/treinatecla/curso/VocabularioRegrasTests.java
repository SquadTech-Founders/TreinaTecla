package br.com.squadtech_founders.treinatecla.curso;

import static java.util.Map.entry;
import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.curso.mapper.EtapaMapper;

/**
 * As regras do vocabulário conferidas no banco de verdade, sobre TODAS as
 * palavras, a cada build (doc 01 §12.1, doc 02 §14). É o critério de aceite
 * da H10: "teste RN01 passa; nenhuma palavra bloqueada ativa; licença
 * registrada".
 *
 * A ideia é não confiar no importador: este teste recalcula, do zero e em
 * Java, as teclas que cada palavra exige, com uma tabela de acentos própria.
 * Se o importador (em Python) errar uma máscara, os dois discordam e o teste
 * quebra. Os textos originais do curso tinham "geladeira" na etapa sem R e C,
 * e ninguém viu; é esse tipo de erro que este teste pega.
 *
 * RN01: uma palavra só aparece quando todas as teclas que ela exige já foram
 * ensinadas, contando a tecla morta do acento e o Shift.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class VocabularioRegrasTests {

	/** Onde fica a lista de bloqueio, a partir da pasta backend/ (onde o Maven roda os testes). */
	private static final Path BLOQUEIO = Path.of("..", "ferramentas", "vocabulario", "bloqueio.txt");

	/**
	 * Como cada caractere com acento é digitado no ABNT2 (doc 02 §2.2): acento é
	 * tecla morta, e o ^ e o ` saem com Shift. Letra sem acento é ela mesma.
	 */
	private static final Map<String, List<String>> TECLAS_DO_ACENTO = Map.ofEntries(
			entry("á", List.of("´", "a")),
			entry("é", List.of("´", "e")),
			entry("í", List.of("´", "i")),
			entry("ó", List.of("´", "o")),
			entry("ú", List.of("´", "u")),
			entry("à", List.of("´", "shift", "a")),
			entry("ã", List.of("~", "a")),
			entry("õ", List.of("~", "o")),
			entry("â", List.of("~", "shift", "a")),
			entry("ê", List.of("~", "shift", "e")),
			entry("ô", List.of("~", "shift", "o")));

	/** Uma linha da tabela palavra. */
	private record Linha(String texto, long mascara) {
	}

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	@DisplayName("Toda palavra só usa teclas do curso, e a máscara guardada é igual à recalculada")
	void mascaraDeCadaPalavraEstaCerta() {
		Map<String, Integer> bits = bitsDasTeclas();
		List<String> problemas = new ArrayList<>();

		for (Linha palavra : palavras()) {
			Set<String> teclas = teclasExigidas(palavra.texto());
			if (!bits.keySet().containsAll(teclas)) {
				problemas.add(palavra.texto() + ": exige tecla que não está na tabela tecla");
				continue;
			}
			long recalculada = mascaraDe(teclas, bits);
			if (recalculada != palavra.mascara()) {
				problemas.add(palavra.texto() + ": máscara " + palavra.mascara() + ", esperada " + recalculada);
			}
		}

		assertThat(problemas).as("palavras com máscara errada").isEmpty();
	}

	@Test
	@DisplayName("RN01, módulo por módulo: a conta de bits no MySQL libera exatamente as palavras com teclas já ensinadas")
	void rn01ModuloPorModulo() {
		Map<String, Integer> bits = bitsDasTeclas();
		List<Linha> todas = palavras();
		Set<String> ensinadas = new HashSet<>();

		for (Map<String, Object> etapa : jdbc.queryForList("SELECT id, teclas_novas FROM etapa ORDER BY modulo")) {
			ensinadas.addAll(EtapaMapper.separarTeclas((String) etapa.get("teclas_novas")));
			long liberadas = mascaraDe(ensinadas, bits);

			// O jeito do app (doc 02 §9.1): uma conta de bits, direto no MySQL
			List<String> peloBanco = jdbc.queryForList(
					"SELECT texto FROM palavra WHERE ativa AND (mascara_teclas & ~?) = 0", String.class, liberadas);

			// O jeito "na mão", sem bits: todas as teclas da palavra já foram ensinadas?
			List<String> naMao = todas.stream()
					.map(Linha::texto)
					.filter(texto -> ensinadas.containsAll(teclasExigidas(texto)))
					.toList();

			assertThat(peloBanco)
					.as("palavras liberadas até o módulo %s", etapa.get("id"))
					.isNotEmpty() // P07: desde o módulo 1, o teste tem palavra de verdade
					.containsExactlyInAnyOrderElementsOf(naMao);
		}
	}

	@Test
	@DisplayName("Na linha central entram fala, salada e flash; casa, não e você ainda não")
	void exemplosDaLinhaCentral() {
		List<String> linhaCentral = jdbc.queryForList("""
				SELECT texto FROM palavra
				WHERE ativa AND (mascara_teclas & ~(
				  SELECT BIT_OR(1 << bit) FROM tecla
				  WHERE simbolo IN ('a','s','d','f','g','h','j','k','l','ç',' ')
				)) = 0
				""", String.class);

		assertThat(linhaCentral)
				.contains("fala", "sala", "salada", "faça", "haja")
				// estrangeirismo do dia a dia fica (DEC-155)
				.contains("flash", "hall")
				// c e e ainda não foram ensinados; ~ é tecla morta; você também exige o Shift
				.doesNotContain("casa", "ele", "não", "você");
	}

	@Test
	@DisplayName("Nenhuma palavra da lista de bloqueio está no vocabulário (nem como inativa)")
	void nenhumaPalavraBloqueada() throws IOException {
		assertThat(BLOQUEIO).as("a lista de bloqueio (rode os testes dentro de backend/)").exists();
		Set<String> bloqueadas = new HashSet<>();
		for (String linha : Files.readAllLines(BLOQUEIO, StandardCharsets.UTF_8)) {
			String semComentario = linha.split("#", 2)[0].strip();
			if (!semComentario.isEmpty()) {
				bloqueadas.addAll(Arrays.asList(semComentario.split("\\s+")));
			}
		}
		List<String> todas = jdbc.queryForList("SELECT texto FROM palavra", String.class);

		assertThat(bloqueadas).as("a lista de bloqueio (doc 01 e DEC-156)").contains("safada", "maconha");
		assertThat(todas).as("palavras bloqueadas no banco").doesNotContainAnyElementsOf(bloqueadas);
		// Os outros exemplos do doc 01 §12.1 nem passam pelo dicionário
		assertThat(todas).doesNotContain("the", "all");
	}

	@Test
	@DisplayName("Toda palavra tem a origem registrada: fonte de frequência e dicionário, com a versão (licença)")
	void origemRegistrada() {
		List<String> origens = jdbc.queryForList("SELECT DISTINCT origem FROM palavra", String.class);

		assertThat(origens)
				.isNotEmpty()
				.allMatch(origem -> origem.matches("wordfreq \\S+ \\+ VERO \\p{XDigit}{7}"),
						"no formato \"wordfreq <versão> + VERO <commit>\"");
	}

	// ---------------------------------------------------------------------

	private List<Linha> palavras() {
		return jdbc.query("SELECT texto, mascara_teclas FROM palavra WHERE ativa",
				(rs, numero) -> new Linha(rs.getString("texto"), rs.getLong("mascara_teclas")));
	}

	/** O bit de cada tecla, direto da tabela tecla: {"a" = 0, ..., " " = 30}. */
	private Map<String, Integer> bitsDasTeclas() {
		Map<String, Integer> bits = new HashMap<>();
		for (Map<String, Object> tecla : jdbc.queryForList("SELECT simbolo, bit FROM tecla")) {
			bits.put((String) tecla.get("simbolo"), ((Number) tecla.get("bit")).intValue());
		}
		return bits;
	}

	/** Soma de (1 << bit) das teclas. */
	private static long mascaraDe(Set<String> teclas, Map<String, Integer> bits) {
		long mascara = 0;
		for (String tecla : teclas) {
			mascara |= 1L << bits.get(tecla);
		}
		return mascara;
	}

	/** As teclas que a palavra exige: "não" → {n, ~, a, o}. */
	private static Set<String> teclasExigidas(String palavra) {
		Set<String> teclas = new HashSet<>();
		palavra.codePoints()
				.mapToObj(Character::toString)
				.forEach(caractere -> teclas.addAll(TECLAS_DO_ACENTO.getOrDefault(caractere, List.of(caractere))));
		return teclas;
	}

}
