# Estrategia de Pruebas Automatizadas — AgroBPA

Esta estrategia se alinea con la arquitectura real observada en las ramas de backend de AgroBPA (`Node.js >= 20`, `Express 4.22`, `Mongoose 8.24`, `Vitest 5.1`, `Supertest 7.3` y `mongodb-memory-server 11.4`).

## 1. Niveles de Prueba en el Ecosistema

1. **Validación estática y de sintaxis** ([code-quality.yml](../../.github/workflows/code-quality.yml)):
   - Comprobación de sintaxis con `node --check` sobre todos los módulos JavaScript.
   - Ejecución condicional de ESLint/Prettier únicamente si el repositorio incorpora su configuración.
2. **Pruebas unitarias y de integración HTTP** ([tests.yml](../../.github/workflows/tests.yml)):
   - Ejecutadas con **Vitest** (`npx vitest run`) en matriz **Node.js 20 y 22**.
   - Generación de reporte JUnit (`test-results/junit.xml`) y cobertura V8 (`coverage/`).
3. **Pruebas de persistencia y transacciones MongoDB** ([database-tests.yml](../../.github/workflows/database-tests.yml)):
   - Instancia aislada `mongo:7.0` iniciada con `--replSet rs0`.
   - Verificación real de `ensureCollectionValidators()` (`$jsonSchema`), índices y transacciones (`mongoose.startSession()` + `session.withTransaction()`).
4. **Smoke test post-merge** ([post-merge.yml](../../.github/workflows/post-merge.yml)):
   - Arranque del servidor (`server.js` o `app.js`) conectado a MongoDB replica set efímero.
   - Verificación HTTP `200` de `/health` y `/api/health`.

## 2. Cobertura Existente vs. Cobertura Pendiente por Módulo

Según la auditoría de las ramas remotas:
- **Implementado en `origin/Camilo-BACKEND`**:
  - `backend/tests/integration/semilleros.test.js`: validadores `$jsonSchema`, índices (`IXSCAN`), autenticación/RBAC, aislamiento por finca, germinación acumulada, alertas de trasplante, traslados atómicos con transacción y concurrencia optimista (`__v`).
- **Implementado en `origin/feat/SergioSarmiento-Backend`**:
  - `tests/integration/auth.test.js`, `concurrency.test.js` y `rbac-finca.test.js`: registro, login con bloqueo por intentos fallidos, revocación por logout, rotación de refresh token, concurrencia optimista y aislamiento multi-finca.
- **Pendiente de implementación o integración en la rama `develop`**:
  - Módulos todavía en 0 bytes en `origin/main` / `origin/Camilo-BACKEND`: `actividades`, `auditoria` (controlador/rutas), `dispositivos_iot`, `etapas_cultivo`, `finanzas`, `labores_agricolas`, `lecturas_iot`, `monitoreos_fitosanitarios`, `reportes`, `usuarios` (controlador/rutas en `Camilo-BACKEND`).
  - Módulo `src/modules/bitacora` (`origin/JuanDiego00-Backend`): tiene archivos de pruebas (`bitacora.test.js`, `auditoria.test.js`, `checksum.test.js`) en 0 bytes.
  - Módulo meteorológico (`origin/HelverDuran-backend`): implementado con Sequelize/SQLite3; requiere decisión arquitectónica para alinearse con MongoDB/Mongoose antes de integrarse a la suite común.

## 3. Reglas de No Falsos Positivos

- Ningún workflow de pruebas utiliza `continue-on-error: true` para ocultar fallos.
- Si `package.json` no existe o no hay archivos `*.test.*` / `*.spec.*` no vacíos, [tests.yml](../../.github/workflows/tests.yml) falla explícitamente con `[CONFIG_ERROR]` o `[TEST_ERROR]`.
