package br.com.squadtech_founders.treinatecla.conta.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Liga o relógio do Spring, que chama sozinho os métodos com {@code @Scheduled}. */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
public class FaxinaConfig {
}
