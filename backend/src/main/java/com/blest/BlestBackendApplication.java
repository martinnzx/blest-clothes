package com.blest;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan // registra las clases @ConfigurationProperties (ej. JwtProperties)
public class BlestBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(BlestBackendApplication.class, args);
	}

}
