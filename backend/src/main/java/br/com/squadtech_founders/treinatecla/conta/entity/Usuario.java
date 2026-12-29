package br.com.squadtech_founders.treinatecla.conta.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Uma conta: uma linha da tabela usuario.
 *
 * A senha em si não existe em lugar nenhum: só o hash dela. Não há data de
 * nascimento: quem cria a conta confirma que tem 13 anos ou mais, e sem essa
 * confirmação a conta nem é criada (DEC-036).
 *
 * As colunas fuso, layout e criado_em ficam de fora por enquanto: o banco
 * preenche com o valor padrão, e nenhuma tela usa ainda.
 */
@Entity
@Table(name = "usuario")
public class Usuario {

	/** IDENTITY: quem dá o número é o AUTO_INCREMENT do MySQL. */
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	/** Nome ou apelido, do jeito que a pessoa quer ser chamada. */
	private String nome;

	/** Sempre em minúsculas. */
	private String email;

	private String senhaHash;

	/** Qual texto dos termos de uso a pessoa aceitou. null nas contas de antes da H29. */
	private String termosVersao;

	/** Quando aceitou, em UTC. */
	private LocalDateTime termosAceitosEm;

	protected Usuario() {
		// exigido pelo JPA
	}

	public Usuario(String nome, String email, String senhaHash) {
		this.nome = nome;
		this.email = email;
		this.senhaHash = senhaHash;
	}

	/** Anota com qual texto dos termos a pessoa concordou, e quando. */
	public void aceitarTermos(String versao, LocalDateTime agora) {
		this.termosVersao = versao;
		this.termosAceitosEm = agora;
	}

	public Long getId() {
		return id;
	}

	public String getNome() {
		return nome;
	}

	public String getEmail() {
		return email;
	}

	public String getSenhaHash() {
		return senhaHash;
	}

}
