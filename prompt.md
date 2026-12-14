# [BACKEND] Implementar autenticación, autorización RBAC y seguridad multiusuario

**Etiquetas:** `backend`, `backend:security`  
**Prioridad:** Crítica  
**Área:** Backend / Seguridad  
**Requerimientos relacionados:** Registro y acceso de usuarios, RNF003, RNF005, RNF023 y RNF027.

### Descripción

Implementar un sistema centralizado de autenticación y autorización en el backend que permita gestionar de forma segura el registro, inicio y cierre de sesión de los usuarios, así como controlar el acceso a los endpoints y recursos según sus roles y permisos.

La implementación debe garantizar la protección de credenciales y datos personales, la validación de tokens, el aislamiento de información entre fincas y el control de operaciones concurrentes.

El desarrollo debe integrarse con la arquitectura existente, utilizando los modelos actuales del backend y evitando duplicar entidades o alterar funcionalidades que no estén relacionadas con esta implementación.

### Alcance funcional

**1. Gestión de usuarios y autenticación**
- Implementar los endpoints de registro, inicio y cierre de sesión.
- Validar los datos recibidos y evitar registros duplicados.
- Almacenar las contraseñas utilizando un algoritmo de hash seguro.
- Implementar autenticación mediante tokens o sesiones.
- Validar la vigencia, integridad y revocación de los tokens.
- Gestionar adecuadamente los errores de autenticación.

**2. Autorización basada en roles y permisos (RBAC)**
- Implementar un sistema centralizado de roles y permisos.
- Contemplar inicialmente los roles Productor, Operario y Técnico.
- Asociar permisos a operaciones y recursos específicos.
- Implementar middlewares para proteger los endpoints.
- Validar los permisos directamente en el backend, independientemente de las restricciones de la interfaz.
- Garantizar que los usuarios únicamente puedan acceder a los recursos de las fincas a las que están autorizados.

**3. Protección de datos y seguridad**
- Utilizar conexiones seguras mediante TLS en los entornos correspondientes.
- Proteger las credenciales y los datos sensibles.
- Validar y sanitizar las entradas recibidas.
- Implementar controles contra accesos no autorizados.
- Evitar la exposición de contraseñas, tokens y datos sensibles en respuestas y registros.
- Definir políticas de expiración y revocación de sesiones.

**4. Concurrencia y acceso multiusuario**
- Garantizar que varios usuarios puedan operar simultáneamente.
- Detectar conflictos cuando dos usuarios intenten modificar el mismo documento.
- Implementar control de concurrencia optimista mediante versiones de documentos cuando corresponda.
- Evitar sobrescrituras silenciosas de información.
- Retornar respuestas controladas cuando se detecten conflictos de actualización.

### Tareas técnicas

- [ ] Revisar la arquitectura actual del backend y los modelos existentes.
- [ ] Analizar el modelo `usuarios.js` y su integración con los demás modelos.
- [ ] Definir la estructura de roles y permisos sin duplicar información existente.
- [ ] Implementar registro e inicio de sesión.
- [ ] Implementar hash seguro de contraseñas.
- [ ] Implementar validación, expiración y revocación de tokens.
- [ ] Implementar cierre de sesión.
- [ ] Desarrollar middleware de autenticación.
- [ ] Desarrollar middleware de autorización RBAC.
- [ ] Aplicar controles de acceso a nivel de endpoint y recurso.
- [ ] Implementar aislamiento de datos por finca.
- [ ] Incorporar control de concurrencia en las operaciones de actualización que lo requieran.
- [ ] Implementar manejo uniforme de errores de autenticación y autorización.
- [ ] Documentar endpoints, roles y permisos.
- [ ] Ejecutar pruebas funcionales, de seguridad y concurrencia.

### Criterios de aceptación

1. Un usuario puede registrarse con información válida y no puede duplicar una cuenta según los identificadores únicos definidos.
2. Las contraseñas nunca se almacenan en texto plano.
3. El inicio de sesión genera credenciales de autenticación válidas.
4. Los tokens vencidos, inválidos o revocados no permiten acceder a rutas protegidas.
5. Un usuario sin autenticación no puede acceder a endpoints privados.
6. Un usuario no puede ejecutar operaciones que no estén autorizadas para su rol.
7. La API impide acceder o modificar información perteneciente a fincas no autorizadas.
8. Los permisos se verifican en el backend y no dependen de la interfaz.
9. El cierre de sesión invalida las credenciales de sesión según la estrategia implementada.
10. Las actualizaciones concurrentes del mismo documento detectan conflictos y evitan sobrescrituras silenciosas.
11. Los errores no exponen información sensible.
12. Las pruebas demuestran el funcionamiento correcto de los controles de autenticación, autorización y concurrencia.

### Pruebas requeridas

- Registro con información válida e inválida.
- Registro con correo electrónico duplicado.
- Inicio de sesión con credenciales correctas e incorrectas.
- Acceso a endpoints sin token.
- Acceso con token inválido, vencido y revocado.
- Intentos de acceso con roles sin permisos suficientes.
- Acceso a recursos pertenecientes a otras fincas.
- Cierre de sesión y reutilización de tokens.
- Actualizaciones simultáneas sobre un mismo documento.
- Pruebas de carga con 50 usuarios concurrentes por finca como meta provisional de RNF027.

### Restricciones y consideraciones

- Mantener la arquitectura y convenciones existentes del proyecto.
- Utilizar MongoDB y los modelos actuales del backend.
- No duplicar el modelo de usuarios ni crear entidades innecesarias.
- No introducir un rol Administrador sin aprobación del equipo.
- No asumir permisos para Técnico sin definir previamente su alcance.
- No modificar funcionalidades ajenas a la issue.
- Mantener compatibilidad con los endpoints existentes.

### Resultado esperado

Un sistema de autenticación y autorización centralizado, seguro y escalable, integrado con los modelos actuales del backend, que permita controlar el acceso de los usuarios a las funcionalidades y recursos del sistema agrícola.


# ROL Y OBJETIVO

Actúa como un desarrollador Senior Full Stack especializado en Node.js, Express, MongoDB, Mongoose, arquitectura backend, ciberseguridad y sistemas de autenticación RBAC.

Tu objetivo es implementar completamente la issue:

**Implementar autenticación, autorización RBAC y seguridad multiusuario.**

Debes trabajar directamente sobre el código fuente del proyecto, comprender su arquitectura y realizar una implementación funcional, segura, mantenible y compatible con las funcionalidades existentes.

No quiero ejemplos aislados, pseudocódigo ni implementaciones incompletas. Necesito que trabajes sobre el backend real.

# 1. CONTEXTO DEL PROYECTO

El proyecto corresponde a un sistema de gestión de buenas prácticas agrícolas.

El backend utiliza una arquitectura basada en Node.js, Express y MongoDB.

Los modelos existentes del backend son los siguientes:

- actividades.js
- alertas.js
- auditoria.js
- ciclos_cultivo.js
- cultivos.js
- dispositivos_iot.js
- etapas_cultivo.js
- finanzas.js
- fincas.js
- labores_agricolas.js
- lecturas_iot.js
- lotes.js
- monitoreos_fitosanitarios.js
- reportes.js
- usuarios.js

**IMPORTANTE:** La imagen adjunta contiene la estructura de modelos que debe respetarse. Estos archivos representan las entidades actuales del sistema.

No debes reemplazar estos modelos, duplicarlos ni crear otros innecesariamente.

Antes de implementar cualquier modificación, inspecciona el contenido real de los modelos y determina cómo se relacionan entre sí.

# 2. ANÁLISIS PREVIO OBLIGATORIO

Antes de escribir código:

1. Inspecciona la estructura completa del backend.
2. Identifica los archivos de configuración, conexión a MongoDB, rutas, controladores, servicios y middlewares.
3. Analiza detalladamente `usuarios.js`.
4. Identifica cómo se relacionan los usuarios con las fincas.
5. Revisa si ya existen mecanismos de autenticación, roles, permisos, auditoría o validaciones.
6. Identifica posibles conflictos con funcionalidades existentes.
7. Determina qué archivos necesitan modificarse y cuáles deben crearse.

No supongas que una funcionalidad no existe sin comprobarlo.

Presenta un diagnóstico técnico breve y posteriormente ejecuta la implementación.

# 3. IMPLEMENTACIÓN DE AUTENTICACIÓN

Implementa un sistema de autenticación que contemple:

**Registro**
- Validación de los datos de entrada.
- Verificación de campos obligatorios.
- Validación de correo electrónico.
- Prevención de usuarios duplicados.
- Hash seguro de contraseñas utilizando Argon2id o bcrypt.
- Asociación correcta del usuario con su finca, cuando corresponda.

**Inicio de sesión**
- Validación de credenciales.
- Comparación segura de contraseñas.
- Generación de credenciales de autenticación.
- Manejo de errores sin revelar si una cuenta existe o no.
- Protección contra intentos automatizados de acceso.

**Sesiones y tokens**
- Implementar JWT con expiración configurable.
- Validar firma, expiración y estructura del token.
- Definir una estrategia segura de renovación de tokens.
- Permitir revocar sesiones al cerrar sesión.
- Evitar almacenar tokens o credenciales sensibles en texto plano cuando deban persistirse.
- Gestionar las claves mediante variables de entorno.

No inventes valores de configuración definitivos: utiliza variables de entorno y documenta los valores que deben configurarse.

# 4. IMPLEMENTACIÓN DE RBAC (ROLE-BASED ACCESS CONTROL)

Implementa un sistema centralizado de autorización basado en roles y permisos.

Los roles iniciales definidos en RNF005 son:

- Productor
- Operario
- Técnico

No agregues el rol Administrador sin autorización del equipo.

El significado y alcance del rol Técnico deben verificarse con los requerimientos del proyecto. Si no existe una definición suficiente, documenta la decisión pendiente y evita asignarle permisos arbitrarios.

El sistema debe permitir:

- Identificar el rol del usuario autenticado.
- Determinar qué operaciones puede ejecutar.
- Restringir el acceso a endpoints.
- Restringir operaciones de lectura, creación, modificación y eliminación.
- Validar permisos sobre recursos específicos.
- Evitar que un usuario modifique su propio rol o privilegios mediante peticiones manipuladas.
- Aplicar autorización en el backend, nunca depender exclusivamente del frontend.

Revisa los módulos existentes y determina los permisos necesarios para cada uno.

No asignes permisos basándote únicamente en el nombre del módulo. Utiliza los requerimientos y las relaciones reales del sistema.

# 5. AISLAMIENTO DE RECURSOS POR FINCA

Este punto es fundamental para el sistema agrícola.

Los usuarios no deben poder consultar, modificar o eliminar información de fincas a las que no tienen acceso.

Implementa controles de autorización a nivel de recurso:

- Verificar la pertenencia del usuario a la finca.
- Validar la finca asociada a cada recurso.
- Comprobar los permisos antes de ejecutar operaciones.
- Evitar vulnerabilidades IDOR mediante la manipulación de identificadores.
- No confiar en el ID de finca enviado desde el frontend sin verificarlo en el servidor.

Considera los modelos existentes: fincas, lotes, cultivos, actividades, labores agrícolas, dispositivos IoT, lecturas IoT, finanzas y demás entidades relacionadas.

# 6. PROTECCIÓN DE DATOS Y SEGURIDAD

Implementa las medidas necesarias para cumplir RNF003 y RNF023:

- Hash seguro de contraseñas.
- Validación y sanitización de entradas.
- Protección de endpoints.
- Gestión segura de tokens.
- Configuración de TLS en los entornos correspondientes.
- Protección de variables de entorno.
- Control de intentos de autenticación.
- Evitar exposición de información sensible en respuestas y logs.
- Aplicar privilegios mínimos en las conexiones a MongoDB.
- Registrar eventos relevantes de seguridad mediante el modelo `auditoria.js`, si su estructura lo permite.

No inventes campos para el modelo de auditoría. Primero inspecciona su esquema y adapta la implementación a su estructura.

La normativa de protección de datos y la jurisdicción aplicable deben quedar documentadas como decisiones pendientes si todavía no están definidas por el equipo.

# 7. CONCURRENCIA MULTIUSUARIO

Implementa los controles necesarios para RNF027.

El sistema debe detectar modificaciones concurrentes sobre un mismo documento.

Utiliza mecanismos compatibles con MongoDB y Mongoose, como control de versiones y actualizaciones condicionales.

Requisitos:

- Evitar sobrescrituras silenciosas.
- Detectar conflictos entre actualizaciones.
- Retornar respuestas HTTP apropiadas para conflictos.
- Permitir que el cliente vuelva a consultar la información y decida cómo resolver el conflicto.
- No introducir bloqueos globales innecesarios.

La meta provisional es soportar 50 usuarios concurrentes por finca. No declares cumplido este objetivo sin realizar pruebas de carga reproducibles.

# 8. ESTRUCTURA Y CALIDAD DEL CÓDIGO

Respeta la arquitectura actual del proyecto.

Mantén una separación clara de responsabilidades entre:

- Modelos.
- Rutas.
- Controladores.
- Servicios.
- Middlewares.
- Validaciones.
- Configuración.

Evita:
- Duplicar lógica.
- Repetir validaciones innecesariamente.
- Introducir dependencias sin justificación.
- Modificar modelos sin necesidad.
- Romper endpoints existentes.
- Colocar toda la lógica de autenticación dentro de las rutas.
- Dejar código comentado, funciones vacías o implementaciones simuladas.

Si necesitas crear archivos nuevos, utiliza los nombres y convenciones existentes en el proyecto.

# 9. PRUEBAS OBLIGATORIAS

Realiza pruebas que permitan comprobar:

1. Registro exitoso.
2. Registro con datos inválidos.
3. Registro duplicado.
4. Inicio de sesión exitoso.
5. Inicio de sesión con contraseña incorrecta.
6. Acceso sin autenticación.
7. Acceso con token inválido.
8. Acceso con token expirado.
9. Cierre de sesión y revocación de credenciales.
10. Acceso con roles sin permisos suficientes.
11. Intento de modificar privilegios desde el cliente.
12. Acceso a recursos de otra finca.
13. Actualizaciones concurrentes del mismo documento.
14. Manejo de errores y respuestas HTTP.

Comprueba que las rutas protegidas realmente estén utilizando los middlewares correspondientes.

Si utilizas Postman, documenta los endpoints, métodos, cuerpos de petición y respuestas esperadas.

# 10. CRITERIOS DE FINALIZACIÓN

La tarea solamente puede considerarse terminada cuando:

- La autenticación funciona correctamente.
- Las contraseñas están protegidas mediante hash.
- Los tokens se validan y pueden revocarse.
- Los permisos se verifican desde el backend.
- Los recursos están protegidos según la finca correspondiente.
- Las rutas existentes siguen funcionando.
- Los conflictos de actualización se detectan.
- Las pruebas principales se ejecutan correctamente.
- Las variables de entorno necesarias están documentadas.
- No existen errores de integración introducidos por los cambios.

# 11. INFORME FINAL

Cuando termines, entrega un informe técnico con:

1. Diagnóstico inicial del backend.
2. Archivos nuevos creados.
3. Archivos existentes modificados.
4. Explicación de la arquitectura de autenticación implementada.
5. Funcionamiento del sistema RBAC.
6. Matriz de roles, permisos y módulos.
7. Funcionamiento del aislamiento por finca.
8. Medidas de seguridad implementadas.
9. Estrategia de concurrencia.
10. Endpoints implementados.
11. Pruebas ejecutadas y resultados.
12. Variables de entorno requeridas.
13. Decisiones pendientes de aprobación.
14. Problemas encontrados y posibles mejoras.

**REGLA PRINCIPAL:** Prioriza la seguridad, la integridad de los datos y la compatibilidad con la arquitectura existente. No marques como implementado ningún requisito que no hayas desarrollado y comprobado realmente.

Trabaja como responsable técnico del backend y entrega una implementación funcional, no solamente una propuesta.
continua con lo que ya hay