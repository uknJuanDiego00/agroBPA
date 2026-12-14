# Ecosistema de Workflows GitHub Actions — AgroBPA

Este documento describe la arquitectura completa de automatización configurada en `.github/workflows/` para el proyecto **AgroBPA**, respetando el flujo de ramas `feature/*` / `bugfix/*` / `hotfix/*` → `develop` → `main`.

## 1. Mapa General de Workflows

| Workflow | Archivo | Disparadores | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **CI Principal** | [ci.yml](../../.github/workflows/ci.yml) | `pull_request` (`develop`, `main`), `push` (`develop`, `main`), `workflow_dispatch` | Orquesta detección de entorno, calidad, build, pruebas y validación MongoDB; actúa como gate obligatorio. |
| **Pruebas Automatizadas** | [tests.yml](../../.github/workflows/tests.yml) | `workflow_call`, `workflow_dispatch` | Ejecuta Vitest + Supertest en Node 20 y 22, genera reporte JUnit y cobertura V8. |
| **Validación MongoDB** | [database-tests.yml](../../.github/workflows/database-tests.yml) | `workflow_call`, `workflow_dispatch` | Levanta un contenedor aislado `mongo:7.0` como replica set (`rs0`), valida `$jsonSchema`, índices y transacciones. |
| **Calidad de Código** | [code-quality.yml](../../.github/workflows/code-quality.yml) | `workflow_call`, `workflow_dispatch` | Ejecuta `node --check` sobre archivos JS, detecta archivos 0 bytes y corre ESLint/Prettier solo si existen en el proyecto. |
| **Construcción y Validación** | [build.yml](../../.github/workflows/build.yml) | `workflow_call`, `workflow_dispatch` | Valida `npm ci`, `engines.node`, entrypoint (`server.js` / `app.js`), `--omit=dev` y ejecuta `npm run build` si existe. |
| **Seguridad Automatizada** | [security.yml](../../.github/workflows/security.yml) | `pull_request` (`develop`, `main`), `push` (`develop`, `main`), `schedule` semanal, `workflow_dispatch` | Ejecuta Gitleaks, auditoría de permisos en workflows, `npm audit` (bloquea `high`/`critical`) y GitHub CodeQL. |
| **Control de Pull Requests** | [pull-request.yml](../../.github/workflows/pull-request.yml) | `pull_request` (`develop`, `main`) | Valida política de ramas origen→destino, descripción útil mínima y clasifica áreas modificadas (incluidos archivos sensibles). |
| **Validación Post-Merge** | [post-merge.yml](../../.github/workflows/post-merge.yml) | `push` (`develop`, `main`), `workflow_dispatch` | Arranca el servidor contra MongoDB aislado y verifica HTTP `200` en `/health` y `/api/health`. |
| **Documentación** | [documentation.yml](../../.github/workflows/documentation.yml) | `pull_request` / `push` en `.md`, `docs/**`, `.env.example`, `workflow_dispatch` | Verifica `README.md`, `CONTRIBUTING.md`, enlaces relativos, bloques de código, `.env.example` y OpenAPI JSON. |
| **Versionamiento y Releases** | [release.yml](../../.github/workflows/release.yml) | `workflow_dispatch` | Valida rama `main` y formato de versión; genera borrador de notas sin publicar automáticamente. |
| **Despliegue Controlado** | [deploy.yml](../../.github/workflows/deploy.yml) | `workflow_dispatch` | Separa `staging` (`develop`) y `production` (`main`) con GitHub Environments; bloqueado hasta configurar proveedor real. |

Además:
- [dependabot.yml](../../.github/dependabot.yml): revisiones semanales de `github-actions` y `npm`.
- [PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md): plantilla estándar para Pull Requests.

## 2. Resolución de Estructura del Backend

Durante la auditoría del repositorio se observó que `develop` aún no contiene código integrado, mientras que las ramas de desarrollo ubican el backend en `backend/` (`origin/main`, `origin/Camilo-BACKEND`, `origin/HelverDuran-backend`) o en la raíz `/` (`origin/feat/SergioSarmiento-Backend`).

Por esta razón, los workflows implementan una detección determinista:
1. Priorizan `backend/package.json` si existe.
2. En su defecto, evalúan `package.json` en la raíz.
3. Si ninguno existe, los workflows obligatorios fallan explícitamente con `[CONFIG_ERROR]` para evitar falsos positivos.

## 3. Ejecución Manual y Ejemplos

Desde la pestaña **Actions** de GitHub (o con GitHub CLI):

```bash
# Ejecutar CI completo manualmente sobre develop
gh workflow run ci.yml --ref develop

# Ejecutar solo validación de MongoDB replica set
gh workflow run database-tests.yml --ref develop

# Ejecutar validación previa (dry_run) de despliegue a staging
gh workflow run deploy.yml --ref develop -f environment=staging -f dry_run=true
```

## 4. Incorporación de Nuevos Workflows

Todo nuevo archivo en `.github/workflows/` debe cumplir:
1. Declarar `permissions` con privilegio mínimo (nunca `write-all`).
2. Fijar todas las acciones externas a SHA completo de 40 caracteres hexadecimales.
3. Definir `timeout-minutes` y `concurrency`.
4. No usar `pull_request_target` para ejecutar código de Pull Requests externos.
5. Pasar la auditoría automática en `workflow-permissions-audit` de [security.yml](../../.github/workflows/security.yml).
