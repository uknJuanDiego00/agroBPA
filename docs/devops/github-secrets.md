# Configuración de Secretos, Variables y GitHub Environments

Ningún secreto real debe almacenarse en el repositorio. Las pruebas automatizadas en CI utilizan valores efímeros locales y bases de datos aisladas en memoria o contenedores temporales, completamente separados de staging y producción.

## 1. Entornos de GitHub (*GitHub Environments*)

Configurar en *Settings → Environments*:

1. **`staging`**:
   - **Deployment branches**: restricción a rama `develop`.
   - **Required reviewers**: opcional (1 revisor recomendado).
2. **`production`**:
   - **Deployment branches**: restricción estricta a rama `main`.
   - **Required reviewers**: obligatorio (mínimo 1–2 responsables).
   - **Wait timer**: opcional (p. ej. 5 minutos antes de desplegar).

## 2. Inventario de Secretos Requeridos

### A nivel de Environment (`staging` y `production`, con valores independientes)

| Nombre del Secreto | Obligatorio | Uso | Observaciones |
| :--- | :---: | :--- | :--- |
| `MONGODB_CNX` | Sí | Cadena de conexión a MongoDB del ambiente | Usar clúster aislado por ambiente (nunca compartir staging con producción). |
| `JWT_SECRET` | Sí | Firma de tokens de acceso/refresh | Secreto aleatorio distinto por ambiente, mínimo 32 caracteres. |
| `DEPLOY_WEBHOOK_URL` | Pendiente de proveedor | Endpoint o hook del proveedor de hosting | No asumido; configurar solo tras definir plataforma de despliegue. |

### A nivel de Repositorio (*Repository Secrets*)

| Nombre del Secreto | Obligatorio | Uso |
| :--- | :---: | :--- |
| `GITLEAKS_LICENSE` | Solo en organizaciones GitHub | Requerido por `gitleaks/gitleaks-action` v2 únicamente si el repositorio pertenece a una organización. En cuentas personales (`uknJuanDiego00/agroBPA`) funciona con `GITHUB_TOKEN`. |

## 3. Variables de Entorno y Repositorio (*Variables*)

Configurar en *Settings → Environments → Variables* (no sensibles):

| Variable | Alcance | Propósito |
| :--- | :--- | :--- |
| `APP_BASE_URL` | `staging` / `production` | URL base para validar `${APP_BASE_URL}/api/health` tras el despliegue en [deploy.yml](../../.github/workflows/deploy.yml). |
| `ENABLE_AUTO_RELEASE` | Repositorio | Debe ser `"true"` para habilitar publicación real en [release.yml](../../.github/workflows/release.yml) cuando exista política de versionamiento. |

## 4. Variables usadas durante CI / Pruebas (Efímeras, No Sensibles)

Los workflows [tests.yml](../../.github/workflows/tests.yml), [database-tests.yml](../../.github/workflows/database-tests.yml) y [post-merge.yml](../../.github/workflows/post-merge.yml) definen en tiempo de ejecución variables efímeras de prueba (`NODE_ENV=test`, `JWT_SECRET` de prueba, `MONGODB_CNX` apuntando al contenedor aislado `localhost:27018`/`27019` o `MongoMemoryReplSet`), sin tocar ninguna base de datos real.
