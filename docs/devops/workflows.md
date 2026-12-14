# Ecosistema de Workflows GitHub Actions — AgroBPA

Este documento describe la arquitectura completa de automatización configurada en `.github/workflows/` para el proyecto **AgroBPA**, respetando el flujo de ramas `feature/*` / `bugfix/*` / `hotfix/*` → `develop` → `main`.

## 1. Mapa General de Workflows

| Workflow | Archivo | Disparadores | Responsabilidad |
| :--- | :--- | :--- | :--- |
| **Detección Centralizada** | [detect-project.yml](../../.github/workflows/detect-project.yml) | `workflow_call`, `workflow_dispatch` | Detecta `backend/`, raíz o subcarpeta válida con `package.json`, gestor/lockfile, versión de Node, scripts, framework de pruebas, ORM/ODM y rutas reales de salud. |
| **CI Principal** | [ci.yml](../../.github/workflows/ci.yml) | `pull_request` (`develop`, `main`), `push` (`develop`, `main`), `workflow_dispatch` | Orquesta detección centralizada, calidad, build, pruebas y validación MongoDB; actúa como gate obligatorio sin falsos positivos. |
| **Pruebas Automatizadas** | [tests.yml](../../.github/workflows/tests.yml) | `workflow_call`, `workflow_dispatch` | Ejecuta Vitest/Jest en Node 20 y 22 con secreto JWT efímero generado en memoria, genera reporte JUnit y cobertura V8. |
| **Validación MongoDB** | [database-tests.yml](../../.github/workflows/database-tests.yml) | `workflow_call`, `workflow_dispatch` | Levanta un contenedor aislado `mongo:7.0` como replica set (`rs0`), valida `$jsonSchema`, índices y transacciones. |
| **Calidad de Código** | [code-quality.yml](../../.github/workflows/code-quality.yml) | `workflow_call`, `workflow_dispatch` | Ejecuta `node --check` sobre archivos JS, detecta archivos 0 bytes y corre ESLint/Prettier solo si existen en el proyecto. |
| **Construcción y Validación** | [build.yml](../../.github/workflows/build.yml) | `workflow_call`, `workflow_dispatch` | Valida `npm ci`, `engines.node`, entrypoint (`server.js` / `app.js`), `--omit=dev` y ejecuta `npm run build` si existe. |
| **Seguridad Automatizada** | [security.yml](../../.github/workflows/security.yml) | `pull_request` (`develop`, `main`), `push` (`develop`, `main`), `schedule` semanal, `workflow_dispatch` | Ejecuta Gitleaks (con [gitleaks.toml](../../.github/workflows/gitleaks.toml)), detección de archivos sensibles, auditoría de permisos en workflows, `npm audit` (bloquea `high`/`critical`) y GitHub CodeQL. |
| **Control de Pull Requests** | [pull-request.yml](../../.github/workflows/pull-request.yml) | `pull_request` (`develop`, `main`) | Valida política de ramas origen→destino, descripción útil mínima y clasifica áreas modificadas (incluidos archivos sensibles). |
| **Validación Post-Merge** | [post-merge.yml](../../.github/workflows/post-merge.yml) | `push` (`develop`, `main`), `workflow_dispatch` | Arranca el servidor con su comando real y verifica HTTP `200` únicamente en los endpoints de salud reales detectados (`/health` y/o `/api/health`). |
| **Documentación** | [documentation.yml](../../.github/workflows/documentation.yml) | `pull_request` / `push` en `.md`, `docs/**`, `.env.example`, `workflow_dispatch` | Verifica `README.md`, `CONTRIBUTING.md`, enlaces relativos, bloques de código, `.env.example` y coherencia con `config/env.js`. |
| **Versionamiento y Releases** | [release.yml](../../.github/workflows/release.yml) | `workflow_dispatch` | Valida rama `main` y formato de versión; genera borrador de notas sin publicar automáticamente. |
| **Despliegue Controlado** | [deploy.yml](../../.github/workflows/deploy.yml) | `workflow_dispatch` | Separa `staging` (`develop`) y `production` (`main`) con GitHub Environments; bloqueado hasta configurar proveedor real. |

Además:
- [dependabot.yml](../../.github/dependabot.yml): revisiones semanales de `github-actions` y `npm`.
- [PULL_REQUEST_TEMPLATE.md](../../.github/PULL_REQUEST_TEMPLATE.md): plantilla estándar para Pull Requests.

## 2. Resolución de Estructura del Backend

Durante la auditoría del repositorio se observó que `develop` aún no contiene código integrado, mientras que las ramas de desarrollo ubican el backend en `backend/` (`origin/main`, `origin/Camilo-BACKEND`, `origin/HelverDuran-backend`) o en la raíz `/` (`origin/feat/SergioSarmiento-Backend`).

Por esta razón, [detect-project.yml](../../.github/workflows/detect-project.yml) centraliza una detección determinista reutilizada por CI, seguridad y post-merge:
1. Prioriza `backend/package.json` si existe.
2. En su defecto, evalúa `package.json` en la raíz o en subcarpetas válidas (hasta profundidad 2, ignorando `node_modules` y `.git`).
3. Si no existe ningún `package.json`, expone `project_status=no_project` para distinguir entre **validación pendiente por falta de implementación** y **error de código**, evitando que las puertas obligatorias aprueben en falso.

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
