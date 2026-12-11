# Spec 001: Autenticación del administrador

**Estado:** ✅ aprobado (2026-12-10)

## Objetivo
Que solo la dueña de Blest Clothes pueda entrar al panel de administración para gestionar el stock, mientras el catálogo sigue siendo público.

## Actores
- **Admin:** la dueña del negocio. Hay un único usuario.
- **Clienta / visitante:** cualquier persona sin cuenta.

## Historias de usuario

### HU-001.1: Iniciar sesión
**Como** admin **quiero** ingresar con mi email y contraseña **para** acceder al panel de gestión.

Criterios de aceptación:
- **CA-1:** **Dado** que estoy en `/admin/login`, **cuando** ingreso email y contraseña correctos, **entonces** accedo al panel de administración.
- **CA-2:** **Dado** que ingreso credenciales incorrectas, **cuando** envío el formulario, **entonces** veo el mensaje "Email o contraseña incorrectos", sin indicar cuál de los dos falló.
- **CA-3:** **Dado** que dejo algún campo vacío o el email no tiene un formato válido, **cuando** intento enviar, **entonces** el formulario no se envía y se marca el campo con error.

### HU-001.2: Mantener la sesión
**Como** admin **quiero** que la sesión se mantenga mientras trabajo **para** no tener que loguearme a cada rato.

Criterios de aceptación:
- **CA-4:** **Dado** que inicié sesión, **cuando** recargo la página o navego por el panel, **entonces** sigo logueada.
- **CA-5:** **Dado** que pasaron **8 horas** desde que inicié sesión, **cuando** hago una acción en el panel, **entonces** se me redirige al login con el mensaje "Tu sesión expiró".

### HU-001.3: Cerrar sesión
**Como** admin **quiero** cerrar sesión **para** que nadie más use el panel desde mi dispositivo.

Criterios de aceptación:
- **CA-6:** **Dado** que estoy logueada, **cuando** toco "Cerrar sesión", **entonces** vuelvo al login y no puedo entrar al panel sin loguearme de nuevo.

### HU-001.4: Proteger el panel
**Como** dueña **quiero** que nadie sin login pueda ver ni modificar el stock **para** proteger la información del negocio.

Criterios de aceptación:
- **CA-7:** **Dado** que no inicié sesión, **cuando** intento entrar a cualquier ruta `/admin/**` (salvo el login), **entonces** se me redirige al login.
- **CA-8:** **Dado** que se llama a la API de administración sin credenciales válidas, **cuando** llega la solicitud, **entonces** se rechaza con 401 y no se modifica ningún dato.
- **CA-9:** **Dado** que soy una visitante sin cuenta, **cuando** entro al catálogo público, **entonces** lo veo sin que se me pida login.

## Reglas de negocio
- **RN-1:** existe un único usuario admin. No hay pantalla de registro: el usuario se crea en la configuración inicial del sistema.
- **RN-2:** la contraseña nunca se guarda en texto plano.

## Fuera de alcance
- Recuperar la contraseña por email (si se olvida, se resetea manualmente).
- Varios usuarios o roles.
- Login con Google o redes sociales.
- "Recordarme" por varios días.

## Preguntas resueltas
- [x] La sesión dura 8 horas.
- [x] El usuario se identifica con su email.
