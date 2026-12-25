package br.com.squadtech_founders.treinatecla.conta.service;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Que senha serve. Funções puras: sem banco e sem Spring.
 *
 * A regra é tamanho mais "não ser óbvia". Não exige maiúscula, número nem
 * símbolo: isso só faz a pessoa escrever "Senha@123", que é das primeiras que
 * quem ataca tenta. Uma frase comprida é mais forte e mais fácil de lembrar.
 */
public final class RegrasDaSenha {

	/** Está escrito também no campo da tela ("Mínimo de 8 caracteres"). */
	static final int MINIMO = 8;

	/** O bcrypt só lê os primeiros 72 bytes. Letra com acento ocupa 2. */
	static final int MAXIMO_BYTES = 72;

	private static final String OBVIA = "Essa é das primeiras que alguém tentaria. Que tal uma frase?";

	/** Fileiras do teclado, alfabeto e números: "asdfghjk" não é senha. */
	private static final List<String> SEQUENCIAS = List.of("abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjklc",
			"zxcvbnm", "qazwsxedcrfvtgbyhnujmikolp");

	/** Palavras manjadas, sem acento. Valem também com número ou símbolo nas pontas. */
	private static final Set<String> MANJADAS = Set.of("senha", "minhasenha", "suasenha", "password", "passw", "admin",
			"administrador", "usuario", "teste", "testando", "mudar", "trocar", "entrar", "acesso", "login", "letmein",
			"welcome", "iloveyou", "teamo", "teamomuito", "amor", "meuamor", "amorzinho", "princesa", "familia",
			"minhafamilia", "deus", "jesus", "jesuscristo", "deusefiel", "jesusteama", "deusnocomando", "brasil",
			"brazil", "saopaulo", "flamengo", "corinthians", "palmeiras", "santos", "vasco", "gremio", "internacional",
			"cruzeiro", "atletico", "botafogo", "fluminense", "bahia", "futebol", "pokemon", "naruto", "minecraft",
			"freefire", "roblox", "superman", "batman", "dragon", "monkey", "football", "sunshine", "princess",
			"computador", "teclado", "digitar", "digitacao", "treinar", "treinatecla", "squadtech", "asdfjkl",
			"asdfjklc", "escola", "professor", "estudante", "felicidade", "saudade", "estrela", "borboleta",
			"chocolate", "gatinho", "cachorro");

	private RegrasDaSenha() {
	}

	/** O que está errado na senha, em português, ou vazio se ela serve. */
	public static Optional<String> problema(String senha, String nome, String email) {
		if (senha.codePointCount(0, senha.length()) < MINIMO) {
			return Optional.of("Usa pelo menos " + MINIMO + " caracteres.");
		}
		if (senha.getBytes(StandardCharsets.UTF_8).length > MAXIMO_BYTES) {
			return Optional.of("Ficou comprida demais. Usa até " + MAXIMO_BYTES + " letras (com acento, conta 2).");
		}

		String letras = soLetrasENumeros(senha);
		if (letras.isEmpty()) { // só símbolos: "********" não serve, "#!$%&*(+" serve
			return repete(senha) ? Optional.of(OBVIA) : Optional.empty();
		}
		if (letras.chars().allMatch(Character::isDigit)) {
			return Optional.of("Só número é fácil de adivinhar. Mistura umas letras.");
		}

		// "Flamengo10!" e "123flamengo" viram "flamengo"
		String miolo = letras.replaceAll("^\\d+|\\d+$", "");
		boolean obvia = MANJADAS.contains(miolo)
				|| repete(miolo)
				|| ehSequencia(miolo)
				|| ehDaPropriaPessoa(miolo, nome, email);
		return obvia ? Optional.of(OBVIA) : Optional.empty();
	}

	/** Um pedaço de até 4 letras repetido do começo ao fim: aaaaaaaa, abcabcabc, casacasa. */
	private static boolean repete(String texto) {
		return texto.matches("(.{1,4})\\1+");
	}

	private static boolean ehSequencia(String miolo) {
		String aoContrario = new StringBuilder(miolo).reverse().toString();
		return SEQUENCIAS.stream().anyMatch(fileira -> fileira.contains(miolo) || fileira.contains(aoContrario));
	}

	/** O nome (inteiro ou uma parte dele) ou o começo do e-mail. */
	private static boolean ehDaPropriaPessoa(String miolo, String nome, String email) {
		if (miolo.equals(soLetrasENumeros(nome)) || miolo.equals(soLetrasENumeros(email))) {
			return true;
		}
		String antesDoArroba = soLetrasENumeros(email.split("@", 2)[0]).replaceAll("^\\d+|\\d+$", "");
		if (miolo.equals(antesDoArroba)) {
			return true;
		}
		for (String parte : nome.split("\\s+")) {
			if (miolo.equals(soLetrasENumeros(parte))) {
				return true;
			}
		}
		return false;
	}

	/** Minúsculas, sem acento e sem símbolo: "Coração 10!" vira "coracao10". */
	private static String soLetrasENumeros(String texto) {
		return Normalizer.normalize(texto.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
				.replaceAll("[^a-z0-9]", "");
	}

}
