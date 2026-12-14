# Guía de Clasificación de Errores y Troubleshooting

Todos los workflows de AgroBPA etiquetan los fallos con códigos de categoría explícitos para acelerar el diagnóstico en los logs de GitHub Actions y en `$GITHUB_STEP_SUMMARY`.

## 1. Taxonomía de Errores

| Prefijo en Log | Significado | Causa habitual | Solución recomendada |
| :--- | :--- | :--- | :--- |
| `[PENDING_IMPLEMENTATION]` | Validación pendiente por falta de implementación | No existe `package.json`, servidor ejecutable o endpoint de salud todavía en la rama actual. | Integrar el código del backend en `develop`; no corresponde a un fallo de código ni de despliegue. |
| `[NOT_APPLICABLE]` | Validación no aplicable en el módulo actual | El paquete detectado usa un motor distinto (p. ej. Sequelize en lugar de Mongoose) o no hay archivos JS aún. | Verificar si el workflow corresponde al stack integrado. |
| `[CONFIG_ERROR]` | Error de configuración o estructura | Falta entrypoint (`server.js`/`app.js`), rama origen inválida o secreto de ambiente faltante. | Revisar estructura del paquete o secretos en el GitHub Environment. |
| `[DEPENDENCY_ERROR]` | Error de dependencias | Falta `package-lock.json` para `npm ci` o inconsistencia con `package.json`. | Ejecutar `npm install` localmente en el directorio del paquete y versionar `package-lock.json`. |
| `[CODE_ERROR]` | Error de sintaxis o arranque | Error reportado por `node --check` o caída del proceso al iniciar en [post-merge.yml](../../.github/workflows/post-merge.yml). | Revisar archivo y línea indicados en la anotación `::error file=...::`. |
| `[TEST_ERROR]` | Error en pruebas automatizadas | Fallo en aserciones Vitest/Supertest o ausencia de archivos de prueba. | Reproducir localmente con `npm run test:run` dentro del directorio del backend. |
| `[DB_CONNECTION_ERROR]` | Error de conexión o replica set MongoDB | Contenedor `mongo:7.0` no alcanzó estado `PRIMARY`, fallo en `$jsonSchema` o transacción abortada. | Revisar `database/baseAgroBPA.js` y verificar que la operación use sesión válida sobre replica set. |
| `[SECURITY_ERROR]` | Hallazgo de seguridad bloqueante | Secretos detectados por Gitleaks, `.env` rastreado en Git, vulnerabilidad `high`/`critical` en `npm audit` o permiso inseguro en workflow. | Rotar inmediatamente cualquier credencial expuesta, actualizar dependencia vulnerable o corregir el workflow. |
| `[PR_POLICY_ERROR]` | Incumplimiento de flujo de PR | Intento de PR hacia `main` desde rama distinta a `develop`/`hotfix/*` o descripción vacía (< 20 caracteres). | Cambiar la rama base a `develop` y completar la plantilla [PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md). |
| `[DOC_ERROR]` | Error en documentación | Falta `README.md`, enlace Markdown roto o bloque de código sin cerrar. | Restaurar `README.md` o corregir el enlace indicado por [documentation.yml](../../.github/workflows/documentation.yml). |
| `[INFRA_ERROR]` | Fallo de infraestructura del runner | Timeout levantando Docker o endpoint `/health` sin respuesta dentro del límite. | Reintentar el job desde GitHub Actions o revisar si el puerto configurado en `server.js` respeta `PUERTO`/`PORT`. |

## 2. Casos Frecuentes en AgroBPA

### Fallo inicial en `develop` antes de integrar el backend
Mientras `develop` no tenga `package.json` y `package-lock.json` integrados, `ci.yml`, `tests.yml`, `database-tests.yml`, `build.yml`, `post-merge.yml` y el job `dependency-audit` de `security.yml` fallarán intencionalmente con `[CONFIG_ERROR]`. Esto garantiza que no existan aprobaciones falsas en verde sin código probado.

### `README.md` faltante en `documentation.yml`
Si `README.md` fue eliminado o está vacío en la rama actual, `documentation.yml` emitirá `[DOC_ERROR] Falta README.md o se encuentra vacío`. Restaura `README.md` desde `origin/main` o redacta el definitivo antes de abrir el Pull Request.
