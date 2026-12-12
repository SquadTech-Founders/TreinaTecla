package br.com.squadtech_founders.treinatecla;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.context.jdbc.SqlConfig;
import org.springframework.transaction.annotation.Transactional;

/**
 * Confere as migrações do Flyway (V1 estrutura, V2 dados iniciais) num MySQL
 * 8.4 de verdade, o mesmo banco que roda no docker-compose e no deploy.
 *
 * Critério de aceite da H02: "o banco sobe e as migrações rodam sozinhas".
 * Ninguém roda SQL à mão aqui: a aplicação sobe, o Flyway aplica a V1 e a V2,
 * e os testes só conferem o resultado.
 *
 * {@code @Transactional}: tudo o que um teste insere é desfeito no fim dele
 * (rollback). Assim um teste nunca suja o banco do outro.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class MigracoesTests {

	/** As 11 teclas da linha central (módulos 1 a 5), incluindo o espaço. */
	private static final String TECLAS_LINHA_CENTRAL = "'a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç', ' '";

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	@DisplayName("O Flyway roda a V1 e a V2 sozinho, na ordem, sem erro")
	void asMigracoesRodamSozinhas() {
		List<String> versoes = jdbc.queryForList("""
				SELECT version FROM flyway_schema_history
				WHERE type = 'SQL' AND success
				ORDER BY installed_rank
				""", String.class);

		assertThat(versoes).containsExactly("1", "2");
	}

	@Test
	@DisplayName("A V2 cria as 31 teclas do curso, cada uma com um bit diferente, de 0 a 30")
	void criaAs31TeclasComUmBitCada() {
		Integer total = jdbc.queryForObject("SELECT COUNT(*) FROM tecla", Integer.class);
		Integer menorBit = jdbc.queryForObject("SELECT MIN(bit) FROM tecla", Integer.class);
		Integer maiorBit = jdbc.queryForObject("SELECT MAX(bit) FROM tecla", Integer.class);

		assertThat(total).isEqualTo(31);
		// bit é UNIQUE: 31 bits diferentes entre 0 e 30 = nenhum buraco
		assertThat(menorBit).isZero();
		assertThat(maiorBit).isEqualTo(30);
	}

	@Test
	@DisplayName("'c' e 'ç' são teclas diferentes, até dentro de uma chave primária")
	void cECedilhaSaoTeclasDiferentes() {
		Integer linhasComC = jdbc.queryForObject("SELECT COUNT(*) FROM tecla WHERE simbolo = 'c'", Integer.class);
		assertThat(linhasComC)
				.as("no collation padrão do MySQL, 'c' = 'ç' e viriam 2 linhas")
				.isEqualTo(1);

		jdbc.update("INSERT INTO usuario (nome, email, senha_hash) VALUES ('Aluno Teste', 'aluno@teste.com', 'hash-de-teste')");
		Long usuarioId = jdbc.queryForObject("SELECT id FROM usuario WHERE email = 'aluno@teste.com'", Long.class);
		jdbc.update("INSERT INTO estado_unidade (usuario_id, unidade) VALUES (?, 'c'), (?, 'ç'), (?, 'lh')",
				usuarioId, usuarioId, usuarioId);

		// tipo é uma coluna gerada: o próprio banco decide se é tecla ou bigrama
		List<String> unidades = jdbc.queryForList(
				"SELECT CONCAT(unidade, ' = ', tipo) FROM estado_unidade WHERE usuario_id = ?",
				String.class, usuarioId);

		assertThat(unidades).containsExactlyInAnyOrder("c = tecla", "ç = tecla", "lh = bigrama");
	}

	@Test
	@DisplayName("A V2 cria os 5 módulos do MVP na mesma ordem do motor")
	void criaOsCincoModulosNaOrdemDoMotor() {
		List<String> modulos = jdbc.queryForList("SELECT id FROM etapa ORDER BY modulo", String.class);

		assertThat(modulos).containsExactly("asdf", "jklc", "integracao", "gh", "linha_central");
	}

	@Test
	@DisplayName("Módulo 5 (consolidação): 3 testes em 3 dias diferentes, 97%, 15 ppm, com revisão e sem ajuda")
	void modulo5TemAsRegrasDaConsolidacao() {
		record Regra(int sessoes, int dias, BigDecimal precisaoMin, BigDecimal metaPpm, boolean revisar,
				boolean semAjuda) {
		}

		Regra regra = jdbc.queryForObject("""
				SELECT sessoes_necessarias, dias_necessarios, precisao_min, meta_ppm, revisar, sem_ajuda
				FROM etapa
				WHERE id = 'linha_central'
				""", (rs, linha) -> new Regra(
				rs.getInt("sessoes_necessarias"),
				rs.getInt("dias_necessarios"),
				rs.getBigDecimal("precisao_min"),
				rs.getBigDecimal("meta_ppm"),
				rs.getBoolean("revisar"),
				rs.getBoolean("sem_ajuda")));

		// BigDecimal com as mesmas casas das colunas: DECIMAL(4,3) e DECIMAL(4,1)
		assertThat(regra).isEqualTo(new Regra(3, 3, new BigDecimal("0.970"), new BigDecimal("15.0"), true, true));
	}

	@Test
	@DisplayName("O vocabulário começa vazio: as palavras reais chegam com a H10")
	void vocabularioComecaVazio() {
		Integer palavras = jdbc.queryForObject("SELECT COUNT(*) FROM palavra", Integer.class);

		assertThat(palavras).isZero();
	}

	@Test
	@Sql(scripts = "/sql/palavras-exemplo.sql", config = @SqlConfig(encoding = "UTF-8"))
	@DisplayName("RN01: com a linha central liberada, a máscara de bits só devolve palavras da linha central")
	void mascaraDeBitsSoLiberaPalavrasDaLinhaCentral() {
		// Palavra liberada = não exige nenhum bit fora das teclas liberadas
		List<String> liberadas = jdbc.queryForList("""
				SELECT texto FROM palavra
				WHERE ativa
				  AND (mascara_teclas & ~(SELECT BIT_OR(1 << bit) FROM tecla WHERE simbolo IN (%s))) = 0
				""".formatted(TECLAS_LINHA_CENTRAL), String.class);

		assertThat(liberadas)
				.containsExactlyInAnyOrder("asa", "das", "dada", "fada", "fadas", "assada", "sala", "fala", "falsa",
						"salsa", "salada", "faça", "laçada", "falha", "haja", "alga", "salgada", "agasalhada")
				// c, e, i, o, m, n, v, t, b e as teclas mortas (´ ~) ainda não foram ensinados
				.doesNotContain("casa", "ele", "dia", "não", "você", "também");
	}

}
