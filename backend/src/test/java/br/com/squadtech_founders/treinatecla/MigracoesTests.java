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
import org.springframework.transaction.annotation.Transactional;

/**
 * Confere as migrações do Flyway (V1 estrutura, V2 dados iniciais, V3 contas,
 * V4 pedido de senha, V5 cadastro pendente, V6 progresso na conta, V7 recomeço,
 * V8 treino de uma tecla, V9 meta do dia, V10 jogos, V11 formato do treino,
 * V12 missões, V13 termos aceitos e o vocabulário, R__vocabulario) num MySQL 8.4
 * de verdade, o mesmo banco que roda no docker-compose e no deploy.
 *
 * Critério de aceite da H02: "o banco sobe e as migrações rodam sozinhas".
 * Ninguém roda SQL à mão aqui: a aplicação sobe, o Flyway aplica as
 * migrações, e os testes só conferem o resultado. As regras do vocabulário
 * (RN01, bloqueio, origem) ficam no curso/VocabularioRegrasTests.
 *
 * {@code @Transactional}: tudo o que um teste insere é desfeito no fim dele
 * (rollback). Assim um teste nunca suja o banco do outro.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class MigracoesTests {

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	@DisplayName("O Flyway roda da V1 à V13 e depois o vocabulário (repetível) sozinho, na ordem, sem erro")
	void asMigracoesRodamSozinhas() {
		List<String> versionadas = jdbc.queryForList("""
				SELECT version FROM flyway_schema_history
				WHERE type = 'SQL' AND success AND version IS NOT NULL
				ORDER BY installed_rank
				""", String.class);
		// Migração repetível (R__) não tem versão: o Flyway guarda só a descrição
		List<String> repetiveis = jdbc.queryForList("""
				SELECT description FROM flyway_schema_history
				WHERE type = 'SQL' AND success AND version IS NULL
				""", String.class);

		assertThat(versionadas).containsExactly("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13");
		assertThat(repetiveis).containsExactly("vocabulario");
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
	@DisplayName("joao@ e joão@ são contas diferentes: o e-mail é comparado letra por letra")
	void emailComparadoLetraPorLetra() {
		String cria = "INSERT INTO usuario (nome, email, senha_hash) VALUES ('Aluno', ?, 'hash-de-teste')";
		jdbc.update(cria, "joao@teste.com");
		jdbc.update(cria, "joão@teste.com");

		assertThat(jdbc.queryForList("SELECT email FROM usuario WHERE email = 'joao@teste.com'", String.class))
				.as("no collation padrão, viriam os dois").containsExactly("joao@teste.com");
	}

	@Test
	@DisplayName("Excluir a conta não deixa nada para trás: toda tabela com dado do aluno some junto com ela")
	void todaTabelaDoAlunoSomeComAConta() {
		// Vigia das tabelas que ainda vão existir: esquecer o ON DELETE CASCADE deixa este teste vermelho
		List<String> comDadoDoAluno = jdbc.queryForList("""
				SELECT table_name FROM information_schema.columns
				WHERE table_schema = DATABASE() AND column_name = 'usuario_id' ORDER BY table_name
				""", String.class);
		List<String> somemJunto = jdbc.queryForList("""
				SELECT table_name FROM information_schema.referential_constraints
				WHERE constraint_schema = DATABASE() AND referenced_table_name = 'usuario' AND delete_rule = 'CASCADE'
				ORDER BY table_name
				""", String.class);

		assertThat(comDadoDoAluno).contains("sessao", "estado_unidade", "login_aberto", "resposta_missao");
		assertThat(somemJunto).isEqualTo(comDadoDoAluno);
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
	@DisplayName("O vocabulário chega pela migração repetível (R__vocabulario), com todas as palavras ativas")
	void vocabularioChegaPelaMigracaoRepetivel() {
		Integer palavras = jdbc.queryForObject("SELECT COUNT(*) FROM palavra", Integer.class);
		Integer inativas = jdbc.queryForObject("SELECT COUNT(*) FROM palavra WHERE NOT ativa", Integer.class);

		assertThat(palavras).isPositive();
		// palavra bloqueada nem entra no banco (DEC-150): ativa = false fica para o painel da H65
		assertThat(inativas).isZero();
	}

}
