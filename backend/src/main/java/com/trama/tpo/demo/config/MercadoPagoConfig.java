package com.trama.tpo.demo.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "mercado-pago")
public class MercadoPagoConfig {

    private String accessToken;

    private String webhookSecret;

    private String apiUrl;

    private String notificationUrl;

    private String successUrl;

    private String failureUrl;

    private String pendingUrl;
}