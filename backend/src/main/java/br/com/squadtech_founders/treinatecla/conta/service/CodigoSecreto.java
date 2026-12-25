package br.com.squadtech_founders.treinatecla.conta.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Os códigos que abrem alguma coisa: o do cookie do login e os dos links de
 * terminar a conta e de "Esqueci minha senha". O código vai para a pessoa, e o
 * banco guarda só o hash.
 */
final class CodigoSecreto {

	private static final SecureRandom SORTEIO = new SecureRandom();

	private CodigoSecreto() {
	}

	/** 32 bytes sorteados (256 bits): impossível de adivinhar. */
	static String sortear() {
		byte[] bytes = new byte[32];
		SORTEIO.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	/**
	 * SHA-256, e não bcrypt: o bcrypt é lento para proteger senha, que gente
	 * escolhe mal. O código já é um sorteio enorme, então não há o que adivinhar.
	 */
	static String hashDe(String codigo) {
		try {
			byte[] resumo = MessageDigest.getInstance("SHA-256").digest(codigo.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(resumo);
		}
		catch (NoSuchAlgorithmException erro) {
			throw new IllegalStateException("Todo Java tem o SHA-256", erro);
		}
	}

}
