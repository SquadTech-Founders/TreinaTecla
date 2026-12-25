package br.com.squadtech_founders.treinatecla.conta.mapper;

import br.com.squadtech_founders.treinatecla.conta.dto.UsuarioDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;

/** Converte a entidade Usuario no que a tela pode ver. */
public final class UsuarioMapper {

	private UsuarioMapper() {
	}

	public static UsuarioDto paraDto(Usuario usuario) {
		return new UsuarioDto(usuario.getId(), usuario.getNome(), usuario.getEmail());
	}

}
