package com.area.server;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Only our own web client may read answers from a browser, not any website. */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

	private final String webClientAddress;

	public CorsConfig(@Value("${WEB_CLIENT_ADDRESS:http://localhost:5173}") String webClientAddress) {
		this.webClientAddress = webClientAddress;
	}

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		registry.addMapping("/**").allowedOrigins(webClientAddress).allowedMethods("GET", "POST");
	}
}
