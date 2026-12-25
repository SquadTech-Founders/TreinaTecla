package br.com.squadtech_founders.treinatecla.conta.config;

import java.time.Duration;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Os números [H] do login. Os valores e a explicação de cada um ficam no
 * application.properties (treinatecla.login.*): nenhum número fixo no código.
 *
 * @param validadeDoToken         quanto vale o token que acompanha cada pedido
 * @param validadeConectado       quanto dura o login de quem marcou "Continuar conectado"
 * @param validadeSemConectar     o máximo de quem não marcou (o cookie some antes, ao fechar o navegador)
 * @param folgaDaTroca            por quanto tempo o código anterior ainda é aceito
 * @param custoDaSenha            custo do bcrypt: cada ponto a mais dobra o tempo
 * @param janelaDeTentativas      as tentativas são contadas dentro deste tempo
 * @param tentativasPorContaEIp   erros de senha para o mesmo e-mail, do mesmo endereço de rede
 * @param tentativasPorConta      erros de senha para o mesmo e-mail, vindos de qualquer lugar
 * @param tentativasPorIp         erros de senha do mesmo endereço de rede, em qualquer conta
 * @param cadastrosPorIp          contas criadas (ou recusadas) do mesmo endereço de rede
 */
@ConfigurationProperties("treinatecla.login")
public record LoginPropriedades(
		Duration validadeDoToken,
		Duration validadeConectado,
		Duration validadeSemConectar,
		Duration folgaDaTroca,
		int custoDaSenha,
		Duration janelaDeTentativas,
		int tentativasPorContaEIp,
		int tentativasPorConta,
		int tentativasPorIp,
		int cadastrosPorIp) {
}
