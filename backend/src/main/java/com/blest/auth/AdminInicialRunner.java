package com.blest.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import com.blest.auth.config.AdminProperties;
import com.blest.auth.domain.UsuarioAdmin;
import com.blest.auth.repository.UsuarioAdminRepository;

/**
 * Crea la cuenta de la dueña la primera vez que arranca la app (spec 001, RN-1: no hay pantalla de registro).
 * <p>
 * Spring ejecuta los {@link ApplicationRunner} una vez, apenas termina de arrancar. Si ya hay una admin,
 * no hace nada: por eso se puede reiniciar la app todas las veces que haga falta.
 */
@Component
public class AdminInicialRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicialRunner.class);

    private final UsuarioAdminRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final AdminProperties admin;

    public AdminInicialRunner(UsuarioAdminRepository repository, PasswordEncoder passwordEncoder,
            AdminProperties admin) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.admin = admin;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.count() > 0) {
            log.debug("Ya existe una admin: no se crea ninguna.");
            return;
        }

        if (!admin.estaCompleta()) {
            log.warn("No hay ninguna admin y faltan ADMIN_EMAIL / ADMIN_PASSWORD: "
                    + "nadie va a poder iniciar sesión hasta configurarlas y reiniciar.");
            return;
        }

        // Se guarda el hash BCrypt, nunca la contraseña (spec 001, RN-2).
        var nueva = new UsuarioAdmin(admin.email(), passwordEncoder.encode(admin.password()));
        repository.save(nueva);

        // Nunca loguear la contraseña: los logs los lee más gente y se guardan en muchos lados.
        log.info("Admin inicial creada: {}", nueva.getEmail());
    }
}
