package br.com.squadtech_founders.treinatecla.conta.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Alguém pediu para criar uma conta com este e-mail e ainda não abriu o link:
 * uma linha da tabela cadastro_pendente (V5). Não é uma conta. As datas são em
 * UTC.
 */
@Entity
@Table(name = "cadastro_pendente")
public class CadastroPendente {

	/** A chave é o próprio e-mail, em minúsculas: pedir outro link troca este. */
	@Id
	private String email;

	/** SHA-256 do código que está no link. */
	private String codigoHash;

	private LocalDateTime expiraEm;

	protected CadastroPendente() {
		// exigido pelo JPA
	}

	public String getEmail() {
		return email;
	}

	public String getCodigoHash() {
		return codigoHash;
	}

	public LocalDateTime getExpiraEm() {
		return expiraEm;
	}

}
