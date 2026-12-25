package br.com.squadtech_founders.treinatecla.conta.service;

import java.time.Clock;
import java.time.Instant;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import br.com.squadtech_founders.treinatecla.conta.config.LoginConfig;
import br.com.squadtech_founders.treinatecla.conta.config.LoginPropriedades;
import br.com.squadtech_founders.treinatecla.conta.dto.AcessoDto;
import br.com.squadtech_founders.treinatecla.conta.entity.Usuario;
import br.com.squadtech_founders.treinatecla.conta.mapper.UsuarioMapper;

/**
 * Cria o token (JWT) que acompanha cada pedido de quem está logado.
 *
 * Um JWT não é segredo, é assinado: qualquer um consegue ler o que tem dentro,
 * mas ninguém consegue mudar sem quebrar a assinatura. Por isso ele leva só o
 * número da conta, nada de nome ou e-mail. E vale pouco tempo, porque não dá
 * para cancelar um token já entregue.
 */
@Component
public class GeradorDeToken {

	private final JwtEncoder codificador;

	private final Clock relogio;

	private final LoginPropriedades propriedades;

	public GeradorDeToken(JwtEncoder codificador, Clock relogio, LoginPropriedades propriedades) {
		this.codificador = codificador;
		this.relogio = relogio;
		this.propriedades = propriedades;
	}

	public AcessoDto acessoPara(Usuario usuario) {
		Instant agora = relogio.instant();
		JwtClaimsSet conteudo = JwtClaimsSet.builder()
				.issuer(LoginConfig.EMISSOR)
				.subject(usuario.getId().toString())
				.issuedAt(agora)
				.expiresAt(agora.plus(propriedades.validadeDoToken()))
				.build();
		JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();
		String token = codificador.encode(JwtEncoderParameters.from(cabecalho, conteudo)).getTokenValue();
		return new AcessoDto(token, propriedades.validadeDoToken().toSeconds(), UsuarioMapper.paraDto(usuario));
	}

}
