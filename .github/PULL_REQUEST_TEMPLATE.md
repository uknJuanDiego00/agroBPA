## Descripción del Cambio

Explica de forma concreta qué funcionalidad se agrega, modifica o corrige y a qué módulo de AgroBPA pertenece.

- **Módulo / Área:** (ej. `auth`, `fincas`, `lotes`, `cultivos`, `semilleros`, `bitacora`, `alertas`, `iot`, `devops`)
- **Rama origen → Rama destino:** (ej. `feature/mi-cambio` → `develop`, o `develop` → `main`)

## Tipo de Cambio

- [ ] Nueva funcionalidad (`feature/*`)
- [ ] Corrección de error (`bugfix/*` / `hotfix/*`)
- [ ] Seguridad / RBAC / Aislamiento por finca
- [ ] Base de datos / Esquemas Mongoose / Índices
- [ ] Pruebas automatizadas
- [ ] Documentación / CI-CD

## Validaciones Realizadas

- [ ] Se probaron los cambios localmente (`npm run test:run` cuando aplica).
- [ ] Se verificó el aislamiento entre fincas y control de roles/permisos (si aplica al cambio).
- [ ] No se incluyeron archivos `.env`, tokens, contraseñas ni credenciales de MongoDB/JWT.
- [ ] Se actualizaron pruebas o documentación relacionada cuando fue necesario.

## Notas para Revisión

Indica riesgos, dependencias con otras ramas o puntos críticos que deba revisar el equipo.
