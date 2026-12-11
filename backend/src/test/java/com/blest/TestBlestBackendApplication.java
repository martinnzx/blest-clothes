package com.blest;

import org.springframework.boot.SpringApplication;

public class TestBlestBackendApplication {

	public static void main(String[] args) {
		SpringApplication.from(BlestBackendApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
