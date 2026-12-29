package br.com.squadtech_founders.treinatecla.treino.controller;

import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.corpoDe;
import static br.com.squadtech_founders.treinatecla.conta.ApiComLogin.tokenDe;
import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.IntStream;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.context.WebApplicationContext;

import br.com.squadtech_founders.treinatecla.TestcontainersConfiguration;
import br.com.squadtech_founders.treinatecla.conta.ApiComLogin;
import br.com.squadtech_founders.treinatecla.treino.dto.ComecoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.ProgressoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.SessaoDto;
import br.com.squadtech_founders.treinatecla.treino.dto.UnidadeDto;
import tools.jackson.databind.json.JsonMapper;

/**
 * Critério de aceite da H19: mandar a mesma sessão de novo não duplica, e o
 * progresso do convidado entra na conta. E o da H20: outro computador recebe o
 * mesmo progresso. E o da H34: quem apaga começa do zero, e nada volta. De ponta a ponta, no MySQL 8.4 do Testcontainers.
 *
 * O contratos/progresso.json é o pedido que o navegador monta de verdade: um teste
 * do frontend confere que ele manda exatamente esse arquivo, e outro, que ele
 * entende a volta.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class ProgressoControllerTests {

	private final ApiComLogin api;

	private final JdbcTemplate jdbc;

	private final JsonMapper json;

	private final String contrato;

	private String ana;

	ProgressoControllerTests(@Autowired WebApplicationContext contexto, @Autowired JdbcTemplate jdbc,
			@Autowired JsonMapper json) throws IOException {
		this.api = ApiComLogin.montar(contexto);
		this.jdbc = jdbc;
		this.json = json;
		this.contrato = new ClassPathResource("contratos/progresso.json").getContentAsString(StandardCharsets.UTF_8);
	}

	@BeforeEach
	void aAnaTemConta() {
		ana = contaNova("ana");
	}

	@AfterEach
	void apagaAsContas() {
		jdbc.update("DELETE FROM usuario");
	}

	/** Cria uma conta e devolve o token dela. */
	private String contaNova(String nome) {
		return tokenDe(api.cadastrar(nome, ApiComLogin.emailNovo(nome)));
	}

	private void manda(String token, String json) {
		assertThat(api.mandarProgresso(token, json)).hasStatus(HttpStatus.NO_CONTENT);
	}

	/** O que outro computador recebe, com o login desta pessoa. */
	private ProgressoDto busca(String token) {
		var resposta = api.buscarProgresso(token);
		assertThat(resposta).hasStatusOk();
		return json.readValue(corpoDe(resposta), ProgressoDto.class);
	}

	/** A mesma sessão, como ela volta: sem o tecla por tecla. */
	private static SessaoDto semTeclas(SessaoDto s) {
		return new SessaoDto(s.codigo(), s.tipo(), s.etapaId(), s.iniciadaEm(), s.dia(), s.nivelAjuda(), s.usouAjuda(),
				s.caracteres(), s.acertos(), s.erros(), s.ppm(), s.precisao(), s.taxaHesitacao(), s.duracaoMs(),
				s.metaMin(), s.qualificou(), s.teclaFraca(), s.dedoCerto(), s.jogo(), s.pontos(), s.formato(), List.of());
	}

	private int quantos(String tabela) {
		return jdbc.queryForObject("SELECT COUNT(*) FROM " + tabela, Integer.class);
	}

	/** Cada linha vira um texto com as colunas separadas por " | ", e NULL vira "-". */
	private List<String> linhas(String colunas, String resto) {
		StringBuilder juntas = new StringBuilder();
		for (String coluna : colunas.split(", ")) {
			juntas.append(", COALESCE(").append(coluna).append(", '-')");
		}
		return jdbc.queryForList("SELECT CONCAT_WS(' | '" + juntas + ") FROM " + resto, String.class);
	}

	/** Um pedido só com estes módulos, estas unidades e estas sessões. */
	private static String pedido(String modulos, String unidades, String sessoes) {
		return """
				{"recomecos": 0, "comeco": {"papoRetoVisto": false, "modulo0Concluido": false},
				 "modulos": [%s], "unidades": [%s], "sessoes": [%s]}
				""".formatted(modulos, unidades, sessoes);
	}

	private static String modulo(String etapaId, int partes, boolean concluida, String dominadaEm, String revisao) {
		return """
				{"etapaId": "%s", "aulaPartes": %d, "aulaConcluida": %s, "dominadaEm": %s, "revisao": %s}
				""".formatted(etapaId, partes, concluida, dominadaEm == null ? null : "\"" + dominadaEm + "\"", revisao);
	}

	private static String revisao(int nivel, int falhas, String proxima) {
		return modulo("linha_central", 9, true, "2026-12-03", """
				{"nivel": %d, "falhas": %d, "proxima": "%s"}
				""".formatted(nivel, falhas, proxima));
	}

	private static String unidade(String unidade, int tentativas, String precisao, String consolidadaEm) {
		return """
				{"unidade": "%s", "tentativas": %d, "acertos": %d, "precisao": %s, "tempoMs": 300, "consolidadaEm": %s}
				""".formatted(unidade, tentativas, tentativas - 1, precisao,
				consolidadaEm == null ? null : "\"" + consolidadaEm + "\"");
	}

	private static String sessao(UUID codigo, String etapaId, double ppm, String dedoCerto) {
		return """
				{"codigo": "%s", "tipo": "teste", "etapaId": %s, "iniciadaEm": "2026-12-23T12:00:00Z",
				 "dia": "2026-12-23", "nivelAjuda": 3, "usouAjuda": false, "caracteres": 150, "acertos": 148,
				 "erros": 2, "ppm": %s, "precisao": 0.9867, "taxaHesitacao": 0.02, "duracaoMs": 90000,
				 "qualificou": true, "teclaFraca": false, "dedoCerto": %s,
				 "porUnidade": [{"unidade": "a", "tentativas": 20, "erros": 1, "tempoMedioMs": 310.5}]}
				""".formatted(codigo, etapaId == null ? null : "\"" + etapaId + "\"", ppm,
				dedoCerto == null ? null : "\"" + dedoCerto + "\"");
	}

	@Nested
	@DisplayName("Critério da H19")
	class Criterio {

		@Test
		@DisplayName("O progresso do convidado entra na conta, coluna por coluna")
		void oProgressoEntraNaConta() {
			manda(ana, contrato);

			assertThat(linhas("papo_reto_visto, modulo0_concluido", "comeco_curso")).containsExactly("1 | 1");
			assertThat(linhas(
					"etapa_id, status, dominada_em, aula_partes, aula_concluida, revisao_nivel, revisao_falhas, proxima_revisao",
					"progresso_etapa ORDER BY etapa_id"))
					.containsExactly(
							"asdf | dominada | 2026-12-23 | 9 | 1 | - | - | -",
							"jklc | em_treino | - | 4 | 0 | - | - | -",
							"linha_central | dominada | 2026-12-20 | 0 | 0 | 1 | 0 | 2026-12-24");
			assertThat(linhas("unidade, tipo, tentativas, acertos, precisao_ema, tempo_ema_ms, consolidada_em",
					"estado_unidade ORDER BY tentativas"))
					.containsExactly(
							"ç | tecla | 8 | 5 | 0.61000 | - | -",
							"as | bigrama | 30 | 29 | 0.93000 | 280.0 | -",
							"f | tecla | 120 | 117 | 0.97312 | 301.3 | 2026-12-22");
			assertThat(linhas("codigo, tipo, etapa_id, iniciada_em, dia_local, nivel_ajuda, usou_ajuda",
					"sessao ORDER BY iniciada_em"))
					.containsExactly(
							"11111111-1111-4111-8111-111111111111 | treino | asdf | 2026-12-22 21:00:00.123 | 2026-12-22 | 2 | 0",
							"22222222-2222-4222-8222-222222222222 | teste | asdf | 2026-12-23 04:30:00.000 | 2026-12-22 | 3 | 0");
			assertThat(linhas(
					"caracteres, acertos, erros, ppm, precisao, taxa_hesitacao, duracao_ms, meta_min, qualificou, tecla_fraca, dedo_certo",
					"sessao ORDER BY iniciada_em"))
					.containsExactly(
							"140 | 131 | 9 | 10.4 | 0.9357 | 0.0610 | 161500 | 5 | 0 | 1 | -",
							"152 | 150 | 2 | 11.2 | 0.9868 | 0.0500 | 160000 | 5 | 1 | 0 | as-vezes");
			assertThat(linhas("unidade, tentativas, erros, tempo_medio_ms", "metrica_sessao_unidade ORDER BY tentativas"))
					.containsExactly("ç | 2 | 2 | -", "as | 7 | 0 | 390.0", "f | 12 | 1 | 412.4");
		}

		@Test
		@DisplayName("Mandar tudo de novo, três vezes, não duplica nada")
		void mandarDeNovoNaoDuplica() {
			for (int vez = 1; vez <= 3; vez++) {
				manda(ana, contrato);
			}

			assertThat(quantos("sessao")).isEqualTo(2);
			assertThat(linhas("COUNT(*), SUM(tentativas)", "metrica_sessao_unidade"))
					.as("nem linha a mais, nem número somado duas vezes").containsExactly("3 | 21");
			assertThat(quantos("estado_unidade")).isEqualTo(3);
			assertThat(quantos("progresso_etapa")).isEqualTo(3);
			assertThat(quantos("comeco_curso")).isEqualTo(1);
		}

		@Test
		@DisplayName("Oito abas mandando as mesmas sessões no mesmo instante: nenhuma falha, e cada uma entra uma vez só")
		void variasAbasJuntas() throws Exception {
			List<String> noventa = IntStream.range(0, 90)
					.mapToObj(i -> sessao(UUID.randomUUID(), "asdf", 11, null)).toList();
			// Metade manda de trás para a frente: sem uma trava por aluno, daria deadlock
			List<String> pedidosDasAbas = List.of(pedido("", "", String.join(",", noventa)),
					pedido("", "", String.join(",", noventa.reversed())));
			CountDownLatch largada = new CountDownLatch(1);
			try (ExecutorService abas = Executors.newFixedThreadPool(8)) {
				List<Future<?>> pedidos = new ArrayList<>();
				for (int aba = 0; aba < 8; aba++) {
					String destaAba = pedidosDasAbas.get(aba % 2);
					pedidos.add(abas.submit(() -> {
						largada.await();
						manda(ana, destaAba);
						manda(ana, contrato);
						return null;
					}));
				}
				largada.countDown();
				for (Future<?> pedido : pedidos) {
					pedido.get();
				}
			}

			assertThat(quantos("sessao")).isEqualTo(92);
			assertThat(quantos("metrica_sessao_unidade")).isEqualTo(93);
		}

	}

	@Nested
	@DisplayName("Critério da H20: o mesmo progresso em outro computador")
	class OutroComputador {

		@Test
		@DisplayName("O que um computador mandou volta igual no outro, só sem o tecla por tecla das sessões")
		void voltaIgual() {
			manda(ana, contrato);

			ProgressoDto mandado = json.readValue(contrato, ProgressoDto.class);
			ProgressoDto recebido = busca(ana);

			assertThat(recebido.comeco()).isEqualTo(mandado.comeco());
			assertThat(recebido.modulos()).as("na ordem do curso").isEqualTo(mandado.modulos());
			assertThat(recebido.unidades()).containsExactlyInAnyOrderElementsOf(mandado.unidades());
			assertThat(recebido.sessoes()).isEqualTo(
					mandado.sessoes().stream().map(ProgressoControllerTests::semTeclas).toList());
		}

		@Test
		@DisplayName("O treino de uma tecla só (H21) sobe e volta com o tipo dele, e não vira um treino comum")
		void oTreinoDeUmaTeclaVoltaIgual() {
			UUID codigo = UUID.randomUUID();
			manda(ana, pedido("", "", sessao(codigo, "asdf", 12, null).replace("\"teste\"", "\"foco\"")));

			assertThat(linhas("codigo, tipo", "sessao")).containsExactly(codigo + " | foco");
			assertThat(busca(ana).sessoes()).extracting(SessaoDto::tipo).containsExactly("foco");
		}

		@Test
		@DisplayName("A prática da aula (H36) sobe e volta com o tipo dela e com a meta do dia, e a sessão antiga vem sem meta")
		void aPraticaDaAulaVoltaComAMeta() {
			UUID aula = UUID.randomUUID();
			UUID antiga = UUID.randomUUID();
			manda(ana, pedido("", "", String.join(",",
					sessao(antiga, "asdf", 10, null).replace("2026-12-23T12:00", "2026-12-21T12:00"),
					sessao(aula, "asdf", 12, null).replace("\"teste\"", "\"aula\"")
							.replace("\"duracaoMs\": 90000", "\"duracaoMs\": 90000, \"metaMin\": 6"))));

			assertThat(linhas("tipo, meta_min", "sessao ORDER BY iniciada_em")).containsExactly("teste | -", "aula | 6");
			assertThat(busca(ana).sessoes()).extracting(SessaoDto::metaMin).containsExactly(null, 6);
		}

		@Test
		@DisplayName("A partida de um jogo (H23) sobe e volta com o nome do jogo e os pontos, até de um que ainda não existe")
		void aPartidaVoltaComOsPontos() {
			String semPontos = sessao(UUID.randomUUID(), "asdf", 12, null).replace("2026-12-23T12:00", "2026-12-21T12:00");
			String partida = sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"teste\"", "\"jogo\"");
			manda(ana, pedido("", "", String.join(",", semPontos,
					partida.replace("\"dedoCerto\"", "\"jogo\": \"caca-letras\", \"pontos\": 1240, \"dedoCerto\""),
					sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"teste\"", "\"jogo\"")
							.replace("2026-12-23T12:00", "2026-12-24T12:00")
							.replace("\"dedoCerto\"", "\"jogo\": \"jogo-novo\", \"pontos\": 0, \"dedoCerto\""))));

			assertThat(linhas("tipo, jogo, pontos", "sessao ORDER BY iniciada_em"))
					.containsExactly("teste | - | -", "jogo | caca-letras | 1240", "jogo | jogo-novo | 0");
			assertThat(busca(ana).sessoes()).extracting(SessaoDto::jogo).containsExactly(null, "caca-letras", "jogo-novo");
			assertThat(busca(ana).sessoes()).extracting(SessaoDto::pontos).containsExactly(null, 1240, 0);
		}

		@Test
		@DisplayName("O formato do treino (H27) sobe e volta, até de um que ainda não existe, e o app antigo não manda nada")
		void oFormatoDoTreinoVolta() {
			String antigo = sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"teste\"", "\"treino\"");
			manda(ana, pedido("", "", String.join(",", antigo.replace("2026-12-23T12:00", "2026-12-21T12:00"),
					sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"teste\"", "\"treino\"")
							.replace("\"dedoCerto\"", "\"formato\": \"ritmo\", \"dedoCerto\""),
					sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"teste\"", "\"treino\"")
							.replace("2026-12-23T12:00", "2026-12-24T12:00")
							.replace("\"dedoCerto\"", "\"formato\": \"formato-novo\", \"dedoCerto\""))));

			assertThat(linhas("tipo, formato", "sessao ORDER BY iniciada_em"))
					.containsExactly("treino | -", "treino | ritmo", "treino | formato-novo");
			assertThat(busca(ana).sessoes()).extracting(SessaoDto::formato).containsExactly(null, "ritmo", "formato-novo");
		}

		@Test
		@DisplayName("A resposta da missão (H28) volta igual, e o app antigo, que não manda nenhuma, não apaga a que tem")
		void aRespostaDaMissaoVolta() {
			manda(ana, contrato);
			manda(ana, pedido("", "", ""));

			assertThat(linhas("inicio, missao, resposta, respondida_em", "resposta_missao"))
					.containsExactly("2026-12-20 | vida-real | um-ou-dois | 2026-12-26 21:15:30.500");
			assertThat(busca(ana).missoes()).isEqualTo(json.readValue(contrato, ProgressoDto.class).missoes());
		}

		@Test
		@DisplayName("As datas vão como texto, em UTC, em qualquer fuso do servidor")
		void asDatasVaoComoTexto() {
			manda(ana, contrato);

			assertThat(corpoDe(api.buscarProgresso(ana)))
					.contains("\"iniciadaEm\":\"2026-12-22T21:00:00.123Z\"")
					.contains("\"dia\":\"2026-12-22\"")
					.contains("\"proxima\":\"2026-12-24\"");
		}

		@Test
		@DisplayName("Treinou em dois computadores: os dois recebem a soma, na ordem em que aconteceu")
		void aSomaDosDois() {
			UUID cedo = UUID.randomUUID();
			UUID tarde = UUID.randomUUID();
			manda(ana, pedido(modulo("asdf", 9, true, "2026-12-23", null), unidade("f", 120, "0.97", null),
					sessao(tarde, "asdf", 11, null)));
			// Este ficou sem internet: chegou depois, mas foi feito antes
			manda(ana, pedido(modulo("asdf", 3, false, null, null), unidade("f", 90, "0.99", null),
					sessao(cedo, "asdf", 10, "sim").replace("2026-12-23T12:00", "2026-12-21T12:00")));

			ProgressoDto recebido = busca(ana);

			assertThat(recebido.sessoes()).extracting(SessaoDto::codigo).containsExactly(cedo, tarde);
			assertThat(recebido.modulos()).singleElement().satisfies(asdf -> {
				assertThat(asdf.aulaPartes()).isEqualTo(9);
				assertThat(asdf.dominadaEm()).isEqualTo("2026-12-23");
			});
			assertThat(recebido.unidades()).singleElement().satisfies(f -> {
				assertThat(f.tentativas()).isEqualTo(120);
				assertThat(f.precisao()).isEqualTo(0.97);
			});
		}

		@Test
		@DisplayName("Conta nova, sem nada feito: tudo vazio, e não um erro")
		void contaNovaVemVazia() {
			assertThat(busca(ana)).isEqualTo(
					new ProgressoDto(0, new ComecoDto(false, false), List.of(), List.of(), List.of(), List.of()));
		}

		@Test
		@DisplayName("Cada um recebe só o seu")
		void cadaUmSoOSeu() {
			manda(ana, contrato);
			String bia = contaNova("bia");
			manda(bia, pedido("", unidade("j", 5, "0.8", null), ""));

			ProgressoDto daBia = busca(bia);

			assertThat(daBia.unidades()).singleElement().satisfies(j -> assertThat(j.unidade()).isEqualTo("j"));
			assertThat(daBia.modulos()).isEmpty();
			assertThat(daBia.sessoes()).isEmpty();
			assertThat(daBia.comeco()).isEqualTo(new ComecoDto(false, false));
		}

		@Test
		@DisplayName("Buscou no instante em que chegavam treinos: as teclas e as sessões contam a mesma história")
		void nuncaPelaMetade() throws Exception {
			try (ExecutorService outroComputador = Executors.newSingleThreadExecutor()) {
				// Cada envio traz uma sessão a mais e uma tentativa a mais no F: as duas contas têm de bater
				Future<?> envios = outroComputador.submit(() -> {
					for (int n = 1; n <= 100; n++) {
						manda(ana, pedido("", unidade("f", n, "0.9", null), sessao(UUID.randomUUID(), "asdf", 11, null)));
					}
				});
				do {
					ProgressoDto recebido = busca(ana);
					long tentativas = recebido.unidades().stream().mapToLong(UnidadeDto::tentativas).sum();
					assertThat((long) recebido.sessoes().size()).isEqualTo(tentativas);
				}
				while (!envios.isDone());
				envios.get();
			}
			assertThat(busca(ana).sessoes()).hasSize(100);
		}

		@Test
		@DisplayName("O navegador não guarda a resposta: no computador da escola, não sobra cópia no disco")
		void semCache() {
			assertThat(api.buscarProgresso(ana)).hasHeader("Cache-Control",
					"no-cache, no-store, max-age=0, must-revalidate");
		}

	}

	@Nested
	@DisplayName("Junta, e nada anda para trás (DEC-266)")
	class Juntar {

		@Test
		@DisplayName("O navegador do trabalho, no começo do curso, não derruba o que a conta já tem")
		void quemTaAtrasNaoApaga() {
			manda(ana, contrato);

			manda(ana, pedido(
					modulo("asdf", 2, false, null, null) + "," + modulo("jklc", 1, false, null, null),
					unidade("f", 50, "0.5", null), sessao(UUID.randomUUID(), "asdf", 9.5, null)));

			assertThat(linhas("papo_reto_visto, modulo0_concluido", "comeco_curso")).containsExactly("1 | 1");
			assertThat(linhas("etapa_id, status, dominada_em, aula_partes, aula_concluida",
					"progresso_etapa WHERE etapa_id <> 'linha_central' ORDER BY etapa_id"))
					.containsExactly("asdf | dominada | 2026-12-23 | 9 | 1", "jklc | em_treino | - | 4 | 0");
			assertThat(linhas("tentativas, acertos, precisao_ema, tempo_ema_ms, consolidada_em",
					"estado_unidade WHERE unidade = 'f'"))
					.containsExactly("120 | 117 | 0.97312 | 301.3 | 2026-12-22");
			assertThat(quantos("sessao")).as("mas o treino novo soma no histórico").isEqualTo(3);
		}

		@Test
		@DisplayName("Na tecla, vale a foto de quem treinou mais, mesmo se a média caiu")
		void valeQuemTreinouMais() {
			manda(ana, contrato);

			manda(ana, pedido("", unidade("f", 130, "0.91", null), ""));

			assertThat(linhas("tentativas, acertos, precisao_ema, tempo_ema_ms, consolidada_em",
					"estado_unidade WHERE unidade = 'f'"))
					.as("a tecla que já foi consolidada continua marcada (RN18)")
					.containsExactly("130 | 129 | 0.91000 | 300.0 | 2026-12-22");
		}

		@Test
		@DisplayName("Na escada de revisões, vale a que foi feita por último")
		void valeARevisaoMaisNova() {
			record Passo(String oQue, String chega, String fica) {
			}
			List<Passo> passos = List.of(
					new Passo("primeira vez", revisao(2, 0, "2026-12-20"), "2 | 0 | 2026-12-20"),
					new Passo("não passou", revisao(2, 1, "2026-12-20"), "2 | 1 | 2026-12-20"),
					new Passo("chegou atrasado o de antes", revisao(2, 0, "2026-12-20"), "2 | 1 | 2026-12-20"),
					new Passo("passou e recuperou", revisao(2, 0, "2026-12-27"), "2 | 0 | 2026-12-27"),
					new Passo("um computador antigo", revisao(5, 3, "2026-12-10"), "2 | 0 | 2026-12-27"),
					new Passo("um computador sem revisão", modulo("linha_central", 9, true, null, null),
							"2 | 0 | 2026-12-27"));

			for (Passo passo : passos) {
				manda(ana, pedido(passo.chega(), "", ""));
				assertThat(linhas("revisao_nivel, revisao_falhas, proxima_revisao", "progresso_etapa"))
						.as(passo.oQue()).containsExactly(passo.fica());
			}
		}

		@Test
		@DisplayName("A resposta de \"usou o dedo certo?\" chega depois, e um reenvio velho não apaga ela")
		void aRespostaDoDedoChegaDepois() {
			UUID codigo = UUID.randomUUID();
			manda(ana, pedido("", "", sessao(codigo, "asdf", 11.2, null)));
			assertThat(linhas("dedo_certo", "sessao")).containsExactly("-");

			manda(ana, pedido("", "", sessao(codigo, "asdf", 99, "sim")));
			assertThat(linhas("dedo_certo, ppm", "sessao")).as("só a resposta muda").containsExactly("sim | 11.2");

			manda(ana, pedido("", "", sessao(codigo, "asdf", 11.2, null)));
			assertThat(linhas("dedo_certo", "sessao")).containsExactly("sim");
		}

		@Test
		@DisplayName("Na missão da semana, vale a resposta dada por último, chegue ela antes ou depois")
		void valeAUltimaRespostaDaMissao() {
			manda(ana, contrato);

			manda(ana, contrato.replace("um-ou-dois", "nenhum").replace("21:15:30.500", "21:15:30.499"));
			assertThat(linhas("resposta", "resposta_missao")).as("uma mais antiga").containsExactly("um-ou-dois");

			manda(ana, contrato.replace("um-ou-dois", "todos").replace("vida-real", "volta-pra-casa")
					.replace("21:15:30.500", "21:15:30.501"));
			assertThat(linhas("inicio, missao, resposta, respondida_em", "resposta_missao")).as("uma mais nova")
					.containsExactly("2026-12-20 | volta-pra-casa | todos | 2026-12-26 21:15:30.501");
		}

	}

	@Nested
	@DisplayName("Critério da H34: apagar o progresso")
	class Apagar {

		private static final List<String> TABELAS = List.of("progresso_etapa", "estado_unidade", "sessao",
				"metrica_sessao_unidade", "resposta_missao");

		private void apaga(String token, int numeroNovo) {
			assertThat(api.apagarProgresso(token)).hasStatusOk();
			assertThat(busca(token)).as("como uma conta nova, só que com outro número").isEqualTo(
					new ProgressoDto(numeroNovo, new ComecoDto(false, false), List.of(), List.of(), List.of(), List.of()));
		}

		@Test
		@DisplayName("Apaga tudo o que é do curso, e a conta continua")
		void apagaTudo() {
			manda(ana, contrato);

			assertThat(corpoDe(api.apagarProgresso(ana))).contains("\"recomecos\":1");

			for (String tabela : TABELAS) {
				assertThat(quantos(tabela)).as(tabela).isZero();
			}
			assertThat(quantos("usuario")).isEqualTo(1);
			assertThat(busca(ana).recomecos()).isEqualTo(1);
		}

		@Test
		@DisplayName("O computador que ainda tinha a cópia antiga não devolve nada")
		void aCopiaAntigaNaoVolta() {
			manda(ana, contrato);
			apaga(ana, 1);

			assertThat(api.mandarProgresso(ana, contrato)).hasStatus(HttpStatus.CONFLICT);
			for (String tabela : TABELAS) {
				assertThat(quantos(tabela)).as(tabela).isZero();
			}

			manda(ana, contrato.replace("\"recomecos\": 0", "\"recomecos\": 1"));
			assertThat(busca(ana).sessoes()).as("quem já sabe do recomeço guarda normal").hasSize(2);
			apaga(ana, 2);
		}

		@Test
		@DisplayName("Apagar sem nunca ter treinado também vale: o outro computador pode ter treinos esperando")
		void apagarSemNada() {
			apaga(ana, 1);
			assertThat(api.mandarProgresso(ana, contrato)).hasStatus(HttpStatus.CONFLICT);
		}

		@Test
		@DisplayName("A Ana apaga o dela, e o da Bia fica")
		void soODela() {
			String bia = contaNova("bia");
			manda(ana, contrato);
			manda(bia, contrato);

			apaga(ana, 1);

			assertThat(busca(bia).recomecos()).isZero();
			assertThat(busca(bia).sessoes()).hasSize(2);
			assertThat(quantos("metrica_sessao_unidade")).isEqualTo(3);
		}

		@Test
		@DisplayName("Apagou no instante em que chegavam treinos: nenhum treino de antes sobrevive")
		void apagarComTreinoChegando() throws Exception {
			try (ExecutorService outroComputador = Executors.newSingleThreadExecutor()) {
				CountDownLatch jaChegouAlgum = new CountDownLatch(1);
				// Manda um treino atrás do outro, até a API dizer que o progresso foi apagado
				Future<Boolean> avisado = outroComputador.submit(() -> {
					for (int n = 1; n <= 2000; n++) {
						var resposta = api.mandarProgresso(ana,
								pedido("", unidade("f", n, "0.9", null), sessao(UUID.randomUUID(), "asdf", 11, null)));
						jaChegouAlgum.countDown();
						if (corpoDe(resposta).contains("apagado em outro computador")) {
							return true;
						}
					}
					return false;
				});
				jaChegouAlgum.await();
				assertThat(api.apagarProgresso(ana)).hasStatusOk();
				assertThat(avisado.get()).isTrue();
			}
			for (String tabela : TABELAS) {
				assertThat(quantos(tabela)).as(tabela).isZero();
			}
		}

	}

	@Nested
	@DisplayName("O que não entra")
	class NaoEntra {

		@Test
		@DisplayName("O mesmo código na conta de outra pessoa não toca na sessão da Ana")
		void cadaUmComOSeu() {
			manda(ana, contrato);
			String bia = contaNova("bia");

			manda(bia, contrato.replace("\"as-vezes\"", "\"sim\"").replace("\"ppm\": 11.2", "\"ppm\": 20")
					.replace("\"as\"", "\"sd\""));

			assertThat(linhas("ppm, dedo_certo", "sessao WHERE tipo = 'teste' ORDER BY ppm"))
					.containsExactly("11.2 | as-vezes", "20.0 | sim");
			assertThat(linhas("sessao.ppm, GROUP_CONCAT(unidade ORDER BY tentativas)",
					"metrica_sessao_unidade JOIN sessao ON sessao.id = sessao_id GROUP BY sessao.id ORDER BY sessao.id"))
					.as("a tecla treinada por uma não aparece na outra")
					.containsExactly("10.4 | ç,as,f", "10.4 | ç,sd,f");
		}

		@Test
		@DisplayName("Sessão impossível ou de um módulo que não existe fica de fora, e o resto entra")
		void sessaoImpossivelFicaDeFora() {
			UUID boa = UUID.randomUUID();
			UUID semModulo = UUID.randomUUID();

			manda(ana, pedido(modulo("nao_existe", 1, false, null, null), "",
					String.join(",", sessao(UUID.randomUUID(), "asdf", 250.1, null),
							sessao(UUID.randomUUID(), "asdf", 12, null).replace("\"acertos\": 148", "\"acertos\": 151"),
							sessao(UUID.randomUUID(), "nao_existe", 11, null), sessao(boa, "asdf", 250, null),
							sessao(semModulo, null, 11, null))));

			assertThat(linhas("codigo, etapa_id", "sessao ORDER BY ppm DESC"))
					.as("sem módulo = o curso já tinha acabado")
					.containsExactly(boa + " | asdf", semModulo + " | -");
			assertThat(quantos("progresso_etapa")).isZero();
		}

		@Test
		@DisplayName("Pedido estragado: 400, e nada fica pela metade")
		void pedidoEstragado() {
			for (String estragado : List.of(
					contrato.replace("0.9868", "98.68"),
					contrato.replace("22222222-2222-4222-8222-222222222222", "não é um código"),
					contrato.replace("\"tipo\": \"teste\"", "\"tipo\": \"prova\""),
					contrato.replace("\"metaMin\": 5", "\"metaMin\": 0"),
					contrato.replace("\"jogo\": null", "\"jogo\": \"<b>\""),
					contrato.replace("\"pontos\": null", "\"pontos\": -1"),
					contrato.replace("\"formato\": null", "\"formato\": \"<b>\""),
					contrato.replace("\"tentativas\": 120", "\"tentativas\": -1"),
					contrato.replace("um-ou-dois", "sempre"),
					contrato.replace("\"vida-real\"", "\"<b>\""),
					contrato.replace("\"sessoes\"", "\"sessao\""),
					contrato.replace("\"recomecos\": 0,", ""),
					contrato.replace("\"recomecos\": 0", "\"recomecos\": -1"),
					"{}")) {
				assertThat(api.mandarProgresso(ana, estragado)).hasStatus(HttpStatus.BAD_REQUEST);
			}
			assertThat(quantos("comeco_curso")).isZero();
			assertThat(quantos("sessao")).isZero();
		}

		@Test
		@DisplayName("Quebrou no meio, já no banco: volta tudo, e não fica nada pela metade")
		void tudoOuNada() {
			// O Java aceita o ano 10000, e o MySQL não: o erro só aparece no passo das sessões
			String quebraNoFim = contrato.replace("2026-12-23T04:30:00.000Z", "+10000-01-01T00:00:00Z");

			assertThat(api.mandarProgresso(ana, quebraNoFim)).hasStatus(HttpStatus.INTERNAL_SERVER_ERROR);

			for (String tabela : List.of("comeco_curso", "progresso_etapa", "estado_unidade", "sessao", "resposta_missao")) {
				assertThat(quantos(tabela)).as(tabela).isZero();
			}
		}

		@Test
		@DisplayName("Conta excluída: o token que sobrou não grava nem lê nada, e o que ela tinha foi junto")
		void contaExcluida() {
			manda(ana, contrato);
			jdbc.update("DELETE FROM usuario");

			assertThat(api.mandarProgresso(ana, contrato)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.buscarProgresso(ana)).hasStatus(HttpStatus.UNAUTHORIZED);
			assertThat(api.apagarProgresso(ana)).hasStatus(HttpStatus.UNAUTHORIZED);
			for (String tabela : List.of("comeco_curso", "progresso_etapa", "estado_unidade", "sessao",
					"metrica_sessao_unidade", "resposta_missao")) {
				assertThat(quantos(tabela)).as(tabela).isZero();
			}
		}

	}

}
