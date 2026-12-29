package br.com.squadtech_founders.treinatecla.treino.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import br.com.squadtech_founders.treinatecla.treino.dto.ComecoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.ModuloDoAlunoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.ModuloDoAlunoDto.RevisaoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.RespostaDaMissaoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.SessaoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.UnidadeDto;
import tools.jackson.databind.json.JsonMapper;

/**
 * Junta o progresso que chegou com o que a conta já tem (os métodos "juntar") e lê
 * ele de volta para outro computador (os "buscar"). O apagarTudo é o único que joga
 * fora.
 *
 * Aqui o SQL é escrito à mão, em vez de usar entidades do JPA como nos outros
 * módulos, por dois motivos:
 * - a regra de juntar cabe no próprio comando (INSERT ... ON DUPLICATE KEY
 *   UPDATE): criar ou atualizar é um passo só, sem buscar antes;
 * - são muitas linhas pequenas. Um convidado pode chegar com dezenas de sessões,
 *   cada uma com umas 50 teclas e transições. A lista vai inteira num parâmetro,
 *   em JSON, e o JSON_TABLE do MySQL transforma ela numa tabela. Cada método é
 *   um ou dois comandos, e não milhares.
 *
 * Dentro do JSON_TABLE, coluna de texto que é comparada com outra diz o collation:
 * sem isso ela usa o da conexão, que muda de um servidor para outro.
 *
 * CUIDADO com a ordem no UPDATE: o MySQL troca uma coluna por vez, de cima para
 * baixo, e a de baixo já enxerga o valor NOVO da de cima. Por isso a coluna que
 * decide quem ganha (tentativas, proxima_revisao, respondida_em) é sempre a última.
 */
@Repository
public class ProgressoRepository {

	private final JdbcClient banco;

	private final JsonMapper json;

	public ProgressoRepository(JdbcClient banco, JsonMapper json) {
		this.banco = banco;
		this.json = json;
	}

	/**
	 * Segura a linha do aluno até o fim da transação: dois pedidos dele ao mesmo
	 * tempo (duas abas) entram um de cada vez. false = a conta não existe mais.
	 */
	public boolean reservar(long alunoId) {
		return banco.sql("SELECT id FROM usuario WHERE id = :aluno FOR UPDATE")
				.param("aluno", alunoId)
				.query(Long.class)
				.optional()
				.isPresent();
	}

	/** O que já foi feito uma vez continua feito. */
	public void juntarComeco(long alunoId, ComecoDto comeco) {
		banco.sql("""
				INSERT INTO comeco_curso (usuario_id, papo_reto_visto, modulo0_concluido)
				VALUES (:aluno, :papoRetoVisto, :modulo0Concluido) AS novo
				ON DUPLICATE KEY UPDATE
				  papo_reto_visto   = comeco_curso.papo_reto_visto OR novo.papo_reto_visto,
				  modulo0_concluido = comeco_curso.modulo0_concluido OR novo.modulo0_concluido
				""")
				.param("aluno", alunoId)
				.param("papoRetoVisto", comeco.papoRetoVisto())
				.param("modulo0Concluido", comeco.modulo0Concluido())
				.update();
	}

	/**
	 * Aula: vale a parte mais adiantada. Módulo dominado não volta a ser treino.
	 *
	 * Revisão: vale a que foi feita por último, e quem conta isso é a próxima data.
	 * Quem passa ganha uma data mais longe; quem não passa fica na mesma data, com
	 * uma falha a mais. COALESCE(LEAST(a, b), a, b) = o menor dos dois, ou o único
	 * que existir.
	 */
	public void juntarModulos(long alunoId, List<ModuloDoAlunoDto> modulos) {
		banco.sql("""
				INSERT INTO progresso_etapa (usuario_id, etapa_id, status, dominada_em,
				  revisao_nivel, revisao_falhas, proxima_revisao, aula_partes, aula_concluida)
				SELECT :aluno, etapa.id, IF(novo.dominada_em IS NULL, 'em_treino', 'dominada'), novo.dominada_em,
				  novo.nivel, novo.falhas, novo.proxima, novo.aula_partes, novo.aula_concluida
				FROM JSON_TABLE(:modulos, '$[*]' COLUMNS (
				  etapa_id       VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.etapaId',
				  dominada_em    DATE              PATH '$.dominadaEm',
				  nivel          TINYINT UNSIGNED  PATH '$.revisao.nivel',
				  falhas         SMALLINT UNSIGNED PATH '$.revisao.falhas',
				  proxima        DATE              PATH '$.revisao.proxima',
				  aula_partes    TINYINT UNSIGNED  PATH '$.aulaPartes',
				  aula_concluida BOOLEAN           PATH '$.aulaConcluida'
				)) AS novo
				JOIN etapa ON etapa.id = novo.etapa_id
				ON DUPLICATE KEY UPDATE
				  aula_partes = GREATEST(progresso_etapa.aula_partes, novo.aula_partes),
				  aula_concluida = progresso_etapa.aula_concluida OR novo.aula_concluida,
				  dominada_em = COALESCE(LEAST(progresso_etapa.dominada_em, novo.dominada_em),
					progresso_etapa.dominada_em, novo.dominada_em),
				  status = IF(progresso_etapa.dominada_em IS NULL, 'em_treino', 'dominada'),
				  revisao_nivel = CASE
					WHEN progresso_etapa.proxima_revisao IS NULL THEN novo.nivel
					WHEN novo.proxima > progresso_etapa.proxima_revisao THEN novo.nivel
					WHEN novo.proxima = progresso_etapa.proxima_revisao
					  AND novo.falhas > progresso_etapa.revisao_falhas THEN novo.nivel
					ELSE progresso_etapa.revisao_nivel
				  END,
				  revisao_falhas = CASE
					WHEN progresso_etapa.proxima_revisao IS NULL THEN novo.falhas
					WHEN novo.proxima > progresso_etapa.proxima_revisao THEN novo.falhas
					WHEN novo.proxima = progresso_etapa.proxima_revisao
					  THEN GREATEST(progresso_etapa.revisao_falhas, novo.falhas)
					ELSE progresso_etapa.revisao_falhas
				  END,
				  proxima_revisao = COALESCE(GREATEST(progresso_etapa.proxima_revisao, novo.proxima),
					progresso_etapa.proxima_revisao, novo.proxima)
				""")
				.param("aluno", alunoId)
				.param("modulos", json.writeValueAsString(modulos))
				.update();
	}

	/**
	 * Em cada tecla, vale a foto de quem treinou mais: ela já conta tudo o que veio
	 * antes. Tecla que já foi consolidada continua marcada.
	 */
	public void juntarUnidades(long alunoId, List<UnidadeDto> unidades) {
		banco.sql("""
				INSERT INTO estado_unidade (usuario_id, unidade, tentativas, acertos, precisao_ema, tempo_ema_ms,
				  consolidada_em)
				SELECT :aluno, nova.unidade, nova.tentativas, nova.acertos, nova.precisao, nova.tempo_ms,
				  nova.consolidada_em
				FROM JSON_TABLE(:unidades, '$[*]' COLUMNS (
				  unidade        VARCHAR(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin PATH '$.unidade',
				  tentativas     INT UNSIGNED PATH '$.tentativas',
				  acertos        INT UNSIGNED PATH '$.acertos',
				  precisao       DECIMAL(6,5) PATH '$.precisao',
				  tempo_ms       DECIMAL(7,1) PATH '$.tempoMs',
				  consolidada_em DATE         PATH '$.consolidadaEm'
				)) AS nova
				ON DUPLICATE KEY UPDATE
				  consolidada_em = COALESCE(LEAST(estado_unidade.consolidada_em, nova.consolidada_em),
					estado_unidade.consolidada_em, nova.consolidada_em),
				  acertos = IF(nova.tentativas > estado_unidade.tentativas, nova.acertos, estado_unidade.acertos),
				  precisao_ema = IF(nova.tentativas > estado_unidade.tentativas, nova.precisao, estado_unidade.precisao_ema),
				  tempo_ema_ms = IF(nova.tentativas > estado_unidade.tentativas, nova.tempo_ms, estado_unidade.tempo_ema_ms),
				  tentativas = GREATEST(estado_unidade.tentativas, nova.tentativas)
				""")
				.param("aluno", alunoId)
				.param("unidades", json.writeValueAsString(unidades))
				.update();
	}

	/**
	 * Sessão nova entra; sessão que a conta já tem (mesmo aluno, mesmo código) não
	 * duplica. A única coisa que pode mudar depois é a resposta de "usou o dedo
	 * certo?", que o aluno dá na tela do resultado, com a sessão já enviada.
	 */
	public void juntarSessoes(long alunoId, List<SessaoDto> sessoes) {
		String lista = json.writeValueAsString(sessoes);
		banco.sql("""
				INSERT INTO sessao (usuario_id, codigo, etapa_id, tipo, nivel_ajuda, usou_ajuda, iniciada_em, dia_local,
				  caracteres, acertos, erros, ppm, precisao, taxa_hesitacao, duracao_ms, meta_min, qualificou,
				  tecla_fraca, dedo_certo, jogo, pontos, formato)
				SELECT :aluno, nova.codigo, nova.etapa_id, nova.tipo, nova.nivel_ajuda, nova.usou_ajuda,
				  CAST(TRIM(TRAILING 'Z' FROM nova.iniciada_em) AS DATETIME(3)), nova.dia,
				  nova.caracteres, nova.acertos, nova.erros, nova.ppm, nova.precisao, nova.taxa_hesitacao,
				  nova.duracao_ms, nova.meta_min, nova.qualificou, nova.tecla_fraca, nova.dedo_certo,
				  nova.jogo, nova.pontos, nova.formato
				FROM JSON_TABLE(:sessoes, '$[*]' COLUMNS (
				  codigo         CHAR(36)          PATH '$.codigo',
				  etapa_id       VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci PATH '$.etapaId',
				  tipo           VARCHAR(20)       PATH '$.tipo',
				  nivel_ajuda    TINYINT UNSIGNED  PATH '$.nivelAjuda',
				  usou_ajuda     BOOLEAN           PATH '$.usouAjuda',
				  iniciada_em    VARCHAR(40)       PATH '$.iniciadaEm',
				  dia            DATE              PATH '$.dia',
				  caracteres     SMALLINT UNSIGNED PATH '$.caracteres',
				  acertos        SMALLINT UNSIGNED PATH '$.acertos',
				  erros          SMALLINT UNSIGNED PATH '$.erros',
				  ppm            DECIMAL(5,1)      PATH '$.ppm',
				  precisao       DECIMAL(5,4)      PATH '$.precisao',
				  taxa_hesitacao DECIMAL(5,4)      PATH '$.taxaHesitacao',
				  duracao_ms     INT UNSIGNED      PATH '$.duracaoMs',
				  meta_min       TINYINT UNSIGNED  PATH '$.metaMin',
				  qualificou     BOOLEAN           PATH '$.qualificou',
				  tecla_fraca    BOOLEAN           PATH '$.teclaFraca',
				  dedo_certo     VARCHAR(20)       PATH '$.dedoCerto',
				  jogo           VARCHAR(30)       PATH '$.jogo',
				  pontos         INT UNSIGNED      PATH '$.pontos',
				  formato        VARCHAR(30)       PATH '$.formato'
				)) AS nova
				LEFT JOIN etapa ON etapa.id = nova.etapa_id
				WHERE nova.etapa_id IS NULL OR etapa.id IS NOT NULL
				ON DUPLICATE KEY UPDATE dedo_certo = COALESCE(nova.dedo_certo, sessao.dedo_certo)
				""")
				.param("aluno", alunoId)
				.param("sessoes", lista)
				.update();

		// STRAIGHT_JOIN: lê a lista primeiro e acha cada sessão pelo código. Sem ele, o
		// MySQL poderia preferir varrer todas as sessões do aluno
		banco.sql("""
				INSERT INTO metrica_sessao_unidade (sessao_id, unidade, tentativas, erros, tempo_medio_ms)
				SELECT sessao.id, nova.unidade, nova.tentativas, nova.erros, nova.tempo_medio_ms
				FROM JSON_TABLE(:sessoes, '$[*]' COLUMNS (
				  codigo CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PATH '$.codigo',
				  NESTED PATH '$.porUnidade[*]' COLUMNS (
					unidade        VARCHAR(2) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin PATH '$.unidade',
					tentativas     SMALLINT UNSIGNED PATH '$.tentativas',
					erros          SMALLINT UNSIGNED PATH '$.erros',
					tempo_medio_ms DECIMAL(7,1)      PATH '$.tempoMedioMs'
				  )
				)) AS nova
				STRAIGHT_JOIN sessao ON sessao.usuario_id = :aluno AND sessao.codigo = nova.codigo
				WHERE nova.unidade IS NOT NULL
				ON DUPLICATE KEY UPDATE sessao_id = metrica_sessao_unidade.sessao_id
				""")
				.param("aluno", alunoId)
				.param("sessoes", lista)
				.update();
	}

	/** Uma resposta por semana. Se já tem uma, vale a que foi dada por último. */
	public void juntarMissoes(long alunoId, List<RespostaDaMissaoDto> missoes) {
		banco.sql("""
				INSERT INTO resposta_missao (usuario_id, inicio, missao, resposta, respondida_em)
				SELECT :aluno, nova.inicio, nova.missao, nova.resposta, nova.respondida_em
				FROM (
				  SELECT inicio, missao, resposta, CAST(TRIM(TRAILING 'Z' FROM respondida_em) AS DATETIME(3)) AS respondida_em
				  FROM JSON_TABLE(:missoes, '$[*]' COLUMNS (
					inicio        DATE        PATH '$.inicio',
					missao        VARCHAR(30) PATH '$.missao',
					resposta      VARCHAR(20) PATH '$.resposta',
					respondida_em VARCHAR(40) PATH '$.respondidaEm'
				  )) AS lista
				) AS nova
				ON DUPLICATE KEY UPDATE
				  missao = IF(nova.respondida_em > resposta_missao.respondida_em, nova.missao, resposta_missao.missao),
				  resposta = IF(nova.respondida_em > resposta_missao.respondida_em, nova.resposta, resposta_missao.resposta),
				  respondida_em = GREATEST(resposta_missao.respondida_em, nova.respondida_em)
				""")
				.param("aluno", alunoId)
				.param("missoes", json.writeValueAsString(missoes))
				.update();
	}

	/**
	 * As sessões levam junto o tecla por tecla delas (ON DELETE CASCADE). A linha do
	 * começo do curso não é apagada: ela volta ao zero e soma mais um recomeço.
	 */
	public void apagarTudo(long alunoId) {
		for (String tabela : List.of("sessao", "estado_unidade", "progresso_etapa", "resposta_missao")) {
			banco.sql("DELETE FROM " + tabela + " WHERE usuario_id = :aluno").param("aluno", alunoId).update();
		}
		banco.sql("""
				INSERT INTO comeco_curso (usuario_id, recomecos) VALUES (:aluno, 1)
				ON DUPLICATE KEY UPDATE papo_reto_visto = FALSE, modulo0_concluido = FALSE, recomecos = recomecos + 1
				""")
				.param("aluno", alunoId)
				.update();
	}

	public boolean contaExiste(long alunoId) {
		return banco.sql("SELECT id FROM usuario WHERE id = :aluno")
				.param("aluno", alunoId)
				.query(Long.class)
				.optional()
				.isPresent();
	}

	/** Quantas vezes a pessoa já apagou o progresso. Sem linha na tabela: nunca. */
	public int buscarRecomecos(long alunoId) {
		return banco.sql("SELECT recomecos FROM comeco_curso WHERE usuario_id = :aluno")
				.param("aluno", alunoId)
				.query(Integer.class)
				.optional()
				.orElse(0);
	}

	/** Quem criou a conta e ainda não fez nada não tem linha na tabela. */
	public ComecoDto buscarComeco(long alunoId) {
		return banco.sql("SELECT papo_reto_visto, modulo0_concluido FROM comeco_curso WHERE usuario_id = :aluno")
				.param("aluno", alunoId)
				.query((linha, n) -> new ComecoDto(linha.getBoolean("papo_reto_visto"),
						linha.getBoolean("modulo0_concluido")))
				.optional()
				.orElse(new ComecoDto(false, false));
	}

	/** Na ordem do curso. */
	public List<ModuloDoAlunoDto> buscarModulos(long alunoId) {
		return banco.sql("""
				SELECT progresso.etapa_id, progresso.aula_partes, progresso.aula_concluida, progresso.dominada_em,
				  progresso.revisao_nivel, progresso.revisao_falhas, progresso.proxima_revisao
				FROM progresso_etapa AS progresso
				JOIN etapa ON etapa.id = progresso.etapa_id
				WHERE progresso.usuario_id = :aluno
				ORDER BY etapa.modulo
				""")
				.param("aluno", alunoId)
				.query((linha, n) -> {
					LocalDate proxima = linha.getObject("proxima_revisao", LocalDate.class);
					return new ModuloDoAlunoDto(
							linha.getString("etapa_id"),
							linha.getInt("aula_partes"),
							linha.getBoolean("aula_concluida"),
							linha.getObject("dominada_em", LocalDate.class),
							proxima == null ? null
									: new RevisaoDto(linha.getInt("revisao_nivel"), linha.getInt("revisao_falhas"), proxima));
				})
				.list();
	}

	public List<UnidadeDto> buscarUnidades(long alunoId) {
		return banco.sql("""
				SELECT unidade, tentativas, acertos, precisao_ema, tempo_ema_ms, consolidada_em
				FROM estado_unidade
				WHERE usuario_id = :aluno
				""")
				.param("aluno", alunoId)
				.query((linha, n) -> new UnidadeDto(
						linha.getString("unidade"),
						linha.getLong("tentativas"),
						linha.getLong("acertos"),
						linha.getDouble("precisao_ema"),
						linha.getObject("tempo_ema_ms", Double.class),
						linha.getObject("consolidada_em", LocalDate.class)))
				.list();
	}

	/**
	 * Da mais antiga para a mais nova, pela hora em que foram feitas: a de um
	 * computador que ficou sem internet chega depois, mas aconteceu antes.
	 *
	 * iniciada_em está em UTC. Lida como LocalDateTime, ela vem igual ao que está no
	 * banco; como Timestamp, o driver mexeria na hora por causa do fuso do servidor.
	 */
	public List<SessaoDto> buscarSessoes(long alunoId) {
		return banco.sql("""
				SELECT codigo, tipo, etapa_id, iniciada_em, dia_local, nivel_ajuda, usou_ajuda, caracteres, acertos,
				  erros, ppm, precisao, taxa_hesitacao, duracao_ms, meta_min, qualificou, tecla_fraca, dedo_certo,
				  jogo, pontos, formato
				FROM sessao
				WHERE usuario_id = :aluno
				ORDER BY iniciada_em, id
				""")
				.param("aluno", alunoId)
				.query((linha, n) -> new SessaoDto(
						UUID.fromString(linha.getString("codigo")),
						linha.getString("tipo"),
						linha.getString("etapa_id"),
						linha.getObject("iniciada_em", LocalDateTime.class).toInstant(ZoneOffset.UTC),
						linha.getObject("dia_local", LocalDate.class),
						linha.getInt("nivel_ajuda"),
						linha.getBoolean("usou_ajuda"),
						linha.getInt("caracteres"),
						linha.getInt("acertos"),
						linha.getInt("erros"),
						linha.getDouble("ppm"),
						linha.getDouble("precisao"),
						linha.getDouble("taxa_hesitacao"),
						linha.getLong("duracao_ms"),
						linha.getObject("meta_min", Integer.class),
						linha.getBoolean("qualificou"),
						linha.getBoolean("tecla_fraca"),
						linha.getString("dedo_certo"),
						linha.getString("jogo"),
						linha.getObject("pontos", Integer.class),
						linha.getString("formato"),
						List.of()))
				.list();
	}

	/** Da mais antiga para a mais nova. A hora está em UTC, como a iniciada_em das sessões. */
	public List<RespostaDaMissaoDto> buscarMissoes(long alunoId) {
		return banco.sql("""
				SELECT inicio, missao, resposta, respondida_em
				FROM resposta_missao
				WHERE usuario_id = :aluno
				ORDER BY inicio
				""")
				.param("aluno", alunoId)
				.query((linha, n) -> new RespostaDaMissaoDto(
						linha.getObject("inicio", LocalDate.class),
						linha.getString("missao"),
						linha.getString("resposta"),
						linha.getObject("respondida_em", LocalDateTime.class).toInstant(ZoneOffset.UTC)))
				.list();
	}

}
