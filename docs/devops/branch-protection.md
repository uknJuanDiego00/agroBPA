# Protección de Ramas y Reglas de Integración — AgroBPA

La estrategia oficial de ramas de AgroBPA separa el desarrollo diario, la integración y la estabilidad productiva:

- `main`: código estable, revisado y validado. Nunca recibe commits directos ni merges sin validación completa.
- `develop`: rama principal de integración y pruebas.
- `feature/*`: desarrollo de nuevas funcionalidades.
- `bugfix/*`: corrección de defectos no urgentes hacia `develop`.
- `hotfix/*`: correcciones urgentes sujetas a los mismos controles de seguridad y pruebas.

> [!IMPORTANT]
> Los archivos YAML por sí solos no bloquean un repositorio en GitHub. Es indispensable configurar **GitHub Rulesets** o **Branch Protection Rules** desde *Settings → Branches / Rules* con privilegios administrativos.

## 1. Reglas Recomendadas para `develop`

- **Require a pull request before merging**: activado.
  - **Required approvals**: mínimo `1`.
  - **Dismiss stale pull request approvals when new commits are pushed**: activado.
  - **Require conversation resolution before merging**: activado.
- **Require status checks to pass before merging**: activado.
  - **Require branches to be up to date before merging**: activado.
  - Checks obligatorios recomendados:
    - `CI Quality Gate` (de [ci.yml](../../.github/workflows/ci.yml))
    - `Política de Ramas, Descripción y Clasificación de Cambios` (de [pull-request.yml](../../.github/workflows/pull-request.yml))
    - `Detección de Secretos y Archivos Sensibles` (de [security.yml](../../.github/workflows/security.yml))
    - `Auditoría de Dependencias (npm audit)` (de [security.yml](../../.github/workflows/security.yml))
    - `Auditoría de Permisos y Seguridad en Workflows` (de [security.yml](../../.github/workflows/security.yml))
- **Block force pushes**: activado.
- **Restrict deletions**: activado.

## 2. Reglas Recomendadas para `main`

- **Require a pull request before merging**: activado (solo desde `develop` o `hotfix/*`, validado además por [pull-request.yml](../../.github/workflows/pull-request.yml)).
  - **Required approvals**: mínimo `1` o `2` (con *Require review from Code Owners* si se configura `CODEOWNERS`).
  - **Dismiss stale pull request approvals when new commits are pushed**: activado.
  - **Require conversation resolution before merging**: activado.
- **Require status checks to pass before merging**: activado y estricto (*up to date*).
  - Checks obligatorios recomendados:
    - `CI Quality Gate`
    - `Política de Ramas, Descripción y Clasificación de Cambios`
    - `Detección de Secretos y Archivos Sensibles`
    - `Auditoría de Dependencias (npm audit)`
    - `Auditoría de Permisos y Seguridad en Workflows`
    - `Análisis Estático (GitHub CodeQL)` (una vez exista código JS en la rama)
- **Do not allow bypassing the above settings** (*Include administrators*): activado.
- **Allow force pushes**: desactivado.
- **Allow deletions**: desactivado.

## 3. Nota sobre `CONTRIBUTING.md`

En el repositorio actual, [CONTRIBUTING.md](../../CONTRIBUTING.md) indica en su sección 6 abrir Pull Requests hacia `main`. Cuando el equipo actualice la guía de contribución, se recomienda alinear ese texto al flujo real `feature/*` → `develop` → `main`.
