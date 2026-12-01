# SR Conecta | Informe de QA y seguridad

## Dictamen de entrega

**30 de noviembre de 2026 · Revisión de la rama main · 4936a1c9d4aa1337388d077a9f86a8b62f22815b**

**Recomiendo aplazar la aprobación para producción.** La aplicación compila, las 369 pruebas locales de código, arquitectura y base de datos pasaron y el control de dependencias de producción informó cero avisos. Quedan cuatro riesgos altos que afectan a la privacidad en teléfonos compartidos, al aislamiento de las pruebas y a la recuperación de archivos. La suite de navegador del commit quedó omitida en GitHub.

| Prioridad de entrega | Qué puede pasar | Decisión propuesta |
| --- | --- | --- |
| S-01 · Alta | Un reporte guardado con sus fotos puede enviarse con la siguiente cuenta que inicie sesión. | Asociar los pendientes a su autor antes de reactivar el envío. |
| S-02 · Alta | Un teléfono compartido puede conservar una ficha personalizada y mostrarla sin consultar de nuevo los permisos. | Guardar únicamente una representación pública o aislar y purgar por identidad. |
| S-06 · Alta | Las herramientas de prueba pueden operar con privilegios en un proyecto equivocado o asignar un ámbito territorial mayor al previsto. | Verificar el destino y el municipio antes de preparar cuentas. |
| O-01 · Alta | Restaurar la base puede recuperar la ficha de una foto o un PDF y dejar el archivo irrecuperable. | Demostrar una restauración conjunta de base, archivos y permisos. |

**Qué se entrega.** Este informe identifica 20 hallazgos, distribuidos en 10 de seguridad y privacidad, 6 de calidad funcional y 4 de operación. Cada uno tiene evidencia, impacto, responsable propuesto y criterio de cierre. Cuatro tienen gravedad alta, quince media y uno baja. La gravedad expresa el posible daño y sus condiciones. La decisión de entrega también depende de la evidencia E2E pendiente.

**Qué acredita la revisión.** Los defectos de diseño se sustentan en el código de este commit. Cuando el efecto depende de una sesión vencida, un fallo de Storage, una configuración del proveedor o una carrera entre procesos, se indica esa condición. No se observó una intrusión ni se usaron cuentas de ciudadanos para probar los riesgos.

## Evidencias y alcance

| Comprobación | Resultado de esta revisión |
| --- | --- |
| Inventario | 494 archivos versionados, 11 módulos de dominio, 30 páginas App Router, 15 handlers bajo /api/v1 y 33 migraciones SQL. Se revisaron también el callback de autenticación, scripts, seis workflows, PWA, datos y documentación. |
| Código · npm run check | ESLint y los dos proyectos TypeScript pasaron. Vitest aprobó 154 de 154 pruebas en 26 archivos. La prueba de fronteras de módulos aprobó 8 de 8. |
| Base · npm run test:db | 207 de 207 en PostgreSQL embebido con PostGIS y servicios Supabase simulados. Se aplicaron las 33 migraciones. Se ejercitaron RLS, roles, idempotencia, moderación, adjuntos y retención. |
| Compilación · npm run build | Next.js 16.4.5, Node 24.19.0 y npm 11.17.0 en Windows. El primer intento falló al descargar fuentes. El segundo completó la compilación con acceso a Google Fonts. |
| Navegador · compilación local | Edge sin sesión en /entrar, /instalar y /offline a 320, 360 y 1280 px. Las nueve combinaciones devolvieron 200, sin desborde horizontal ni infracciones de las reglas axe WCAG 2 A/AA y 2.1 A/AA evaluadas. /perfil devolvió 307 hacia /entrar. La muestra bloqueó recursos externos y el service worker. |
| Navegador · suite completa | Playwright enumeró 45 casos en 17 archivos. El flujo de GitHub del SHA figura como omitido. La preparación global cambia cuentas y contadores. La revisión local se limitó a las nueve combinaciones anteriores. [Ejecución E2E](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/44442814634) |
| Restauración · npm run backup:check | Copia JSON local del 19/11. PGlite recuperó 27 tablas y 716 de 716 filas. El simulacro comprobó 56 claves foráneas entre tablas cargadas. El job remoto de copia del 30/11 también terminó correctamente. [Copia en GitHub](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/46511491352) |
| Seguridad · evidencia del SHA | El log de GitHub registró cero avisos en npm audit --omit=dev y una auditoría de catálogo sin problemas a las 20:48 del 30/11, hora de La Paz. La consulta de alertas abiertas de Dependabot devolvió cero. [Ejecución de seguridad](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/46548239109) |

**Límites de la evidencia.** La revisión automática de permisos rechazó el nuevo npm audit local porque enviaría el inventario al registro público. Se consultaron los resultados existentes de GitHub. Quedan sin un nuevo escaneo integral las dependencias de desarrollo y el lockfile de las pruebas SQL. La búsqueda local por patrones de claves privadas y tokens conocidos se hizo sobre el árbol actual y sin imprimir sus valores. El historial Git completo, dispositivos físicos y consolas de proveedores quedan fuera de esa comprobación.

## Identidad y datos sin conexión

### S-01 · Alta · Un pendiente puede cambiar de autor

**Evidencia.** OutboxItem conserva texto, fotos y clave de idempotencia en IndexedDB, sin identificador del autor. El sincronizador se monta con cualquier usuario autenticado y vuelve a enviar también los elementos marcados como pendientes de inicio de sesión. La API atribuye el nuevo envío a la sesión vigente. El botón de salida intenta borrar la cola, pero la expiración de la sesión no pasa por ese botón y sus errores de limpieza se descartan.

**Impacto.** Si otra persona entra en el mismo navegador, un borrador anterior que contenga ubicación, descripción o fotos puede quedar publicado o registrado a nombre de la nueva cuenta. La idempotencia evita ciertos duplicados, pero no vincula la cola local con la identidad.

**Cierre · PWA y backend.** Guardar el identificador verificado al crear el elemento, sincronizar exclusivamente los de esa cuenta y tratar los antiguos sin propietario como pendientes de decisión. Con identidades sintéticas, B envía cero elementos de A y A recupera su borrador tras volver a entrar. Véanse `src/lib/outbox.ts:7`, `src/lib/outbox.ts:112`, `src/app/(app)/layout.tsx:13`, `src/app/(app)/perfil/sign-out-button.tsx:19`.

### S-02 · Alta · La caché offline guarda HTML personalizado

**Evidencia.** El service worker admite el formulario autenticado y fichas de negocios, turismo y rutas. Guarda respuestas exitosas por petición y las recupera sin red. El layout añade información de la cuenta. Una ficha de negocio también puede incluir contenido pendiente, controles de miembro y el motivo de rechazo visible para ciertos roles. El borrado al salir depende de un mensaje al worker, sin confirmación de finalización.

**Impacto.** Con una entrada ya guardada y un cambio de identidad sin purga efectiva, el navegador puede mostrar información del usuario anterior sin una nueva decisión de RLS. El riesgo se limita al navegador que conservó esa entrada.

**Cierre · PWA.** Cachear una vista offline expresamente pública y respetar la sensibilidad de la respuesta, o particionar las vistas privadas por cuenta con invalidación confirmada. En un perfil de navegador compartido, B solo ve contenido público o propio mientras está desconectado. Véanse `public/sw.js:20`, `public/sw.js:99`, `src/lib/pwa.ts:14`, `src/app/(app)/negocios/[id]/page.tsx:38`.

### F-01 · Media · Un corte de red puede dejar las fotos sin reintento

**Evidencia e impacto.** El envío quita el elemento de IndexedDB en cuanto existe el reporte y antes de subir sus fotos. La interfaz puede avisar de un fallo si sigue abierta. Si se cierra o se corta la subida, pierde el trabajo pendiente de los adjuntos y el municipio recibe el reporte incompleto.

**Cierre · PWA y medios.** Persistir el ID del reporte y el estado de cada adjunto hasta confirmar su registro. Tras reiniciar la app durante una subida simulada, debe quedar un reporte con cada foto una sola vez. Véanse `src/lib/outbox.ts:101`, `src/modules/media/client/photos.ts:43`, `src/app/(app)/_components/outbox-sync.tsx:27`.

## Publicación y retirada de imágenes

### S-03 · Media · Una foto desautorizada puede quedar en el bucket público

**Evidencia.** El worker copia la imagen de una ficha al almacenamiento público y después confirma en SQL que siga aprobada. Si la aprobación cambió, intenta retirar la copia. En esa rama ignora el campo de error que devuelve Storage y finaliza el trabajo. Si falla la confirmación después de copiar y el siguiente intento ya encuentra la ficha desautorizada, también puede salir antes de limpiar.

**Impacto.** Un fallo parcial durante una reversión puede dejar accesible por URL una imagen de negocio, lugar o ruta. El worker excluye la evidencia de reportes ciudadanos de esta publicación.

**Cierre · Backend y medios.** Registrar una tarea duradera de retirada y reconciliar el estado de SQL con los objetos públicos. Una respuesta de error simulada durante la retirada debe dejar trabajo reintentable hasta confirmar la ausencia del objeto. Véanse `src/modules/media/server/worker.ts:66`, `supabase/migrations/20260924120140_media_alerts_editing.sql:128`.

### S-04 · Media · Quitar el avatar puede confirmar un borrado incompleto

**Evidencia.** El editor limpia la versión del perfil, descarta el error al eliminar el archivo y anuncia que quitó la foto. La ruta es pública y estable, y se sube con un año de caché. Al volver a añadir un avatar después de retirarlo, el contador puede reutilizar la versión 1.

**Impacto.** La foto puede desaparecer de la interfaz y seguir disponible en el origen por su URL anterior si falla el borrado. Una caché existente también puede mostrar la imagen antigua al reutilizarse una versión. El control sobre copias descargadas por terceros es distinto del borrado en el origen.

**Cierre · Perfil y medios.** Dar seguimiento al borrado en el servidor hasta confirmarlo, indicar cuando sigue pendiente y utilizar versiones que no se reutilicen. Probar retirada con fallo temporal y nueva alta con otra imagen. Verificar el objeto en origen y la URL de la foto nueva. Véanse `src/app/(app)/perfil/avatar-editor.tsx:49`, `src/modules/media/client/avatar.ts:36`, `supabase/migrations/20261021120000_security_review_fixes.sql:204`.

**Controles que conviene conservar.** La subida de evidencia usa un permiso generado en base y una carpeta propia. Para las fotos procesadas, Sharp comprueba el contenido, limita los píxeles y vuelve a codificar en WebP sin metadatos originales. La lectura privada utiliza URLs firmadas de cinco minutos. Hay pruebas de eliminación de EXIF y de permisos SQL. Véanse `src/modules/media/server/process-image.ts:19`, `src/modules/media/server/uploads.ts:57`, `supabase/ops/security_audit.sql`.

## Copias, privacidad y recuperación

### O-01 · Alta · El respaldo de la base deja fuera el contenido de Storage

**Evidencia e impacto.** El workflow ejecuta pg_dump sobre cuatro esquemas y cifra el resultado. El esquema storage contiene el catálogo de objetos. El proceso del repositorio no copia los bytes de evidencias, fotos, avatares y PDF. Una restauración relacional puede quedar en verde con objetos irrecuperables. Podría existir un mecanismo externo, pendiente de acreditar. [Documentación de Supabase sobre copias](https://supabase.com/docs/guides/platform/backups)

**Cierre · Operaciones.** Copiar los objetos con acceso restringido y una retención coherente con las bajas. Restaurar en un proyecto aislado un reporte con evidencia privada, una foto pública y un informe. Comparar conteos, hashes y permisos, y documentar cuánto dato se podría perder y cuánto tarda el servicio en volver. Véase `.github/workflows/backup.yml:52`.

### S-05 · Media · Las instantáneas locales concentran datos en JSON

**Evidencia e impacto.** El script extrae todas las filas de las tablas públicas del proyecto vinculado y escribe JSON sin cifrado propio. Había 14 archivos con esa extensión en backups/. El directorio está excluido de Git. Quien reciba una copia de la carpeta de trabajo podría recibir también datos personales o de suscripciones, según el contenido de las tablas. La revisión no observó publicación de esos archivos.

**Cierre · Operaciones.** Cifrar en origen, limitar acceso y retención e inventariar las copias existentes antes de disponer de ellas. Verificar que el paquete de entrega excluya respaldos, configuración local y trazas, y que una copia nueva solo se lea con la clave autorizada. Véanse `scripts/backup-snapshot.mjs:24`, `.gitignore:34`.

### O-02 · Media · Una restauración parcial puede recibir un resultado satisfactorio

**Evidencia e impacto.** El simulacro toma las tablas que figuran en el archivo y comprueba las relaciones cuando ambos extremos están cargados. El JSON local incluye public. Una tabla esperada que falte por completo en la entrada puede quedar fuera de las comparaciones. La prueba local de 716 filas acredita consistencia dentro de esa muestra.

**Cierre · Datos y QA.** Definir por tipo de copia un inventario obligatorio de esquemas y tablas, validar su integridad y verificar una restauración del dump cifrado reciente. Un fixture incompleto debe fallar e identificar la tabla ausente. Véanse `scripts/restore-check.mjs:180`, `scripts/restore-check.mjs:240`, `scripts/restore-check.mjs:258`.

## Entornos, pruebas y privilegios

### S-06 · Alta · La preparación de pruebas admite un destino o un ámbito equivocado

**Evidencia e impacto.** El script de cuentas rechaza una etiqueta que contenga «prod», pero admite su ausencia. Los helpers E2E usan la URL y la clave de servicio configuradas, y el arranque global modifica contadores y reputación. En el alta de roles, un municipio no localizado se convierte en NULL, valor de alcance provincial en el modelo. Una configuración errónea puede afectar el proyecto equivocado o conceder demasiado alcance al moderador de prueba. No se observó una asignación indebida.

**Cierre · Plataforma e identidad.** Exigir la referencia exacta de un proyecto de pruebas permitido antes de cualquier escritura. Resolver y comprobar el municipio, abortar si falta y contrastar el ámbito del rol existente. El preflight debe fallar sin escrituras ante destino desconocido o municipio ausente. Véanse `scripts/staging-test-users.mjs:13`, `scripts/staging-test-users.mjs:35`, `tests/e2e/global-setup.ts:6`, `tests/e2e/helpers.ts:6`, `supabase/migrations/20260924120020_identity.sql:54`.

### S-07 · Media · Secretos de infraestructura disponibles en pasos generales de CI

**Evidencia e impacto.** Los jobs declaran a nivel global credenciales de producción o la clave de servicio de staging. Las heredan la instalación de paquetes, las pruebas y otras acciones que no las necesitan. El riesgo requiere que uno de esos componentes actúe de forma indebida. No se observó divulgación.

**Cierre · DevOps.** Aislar verificaciones sin secretos, restringir cada credencial al paso y destino que la usa y fijar a revisiones inmutables las acciones privilegiadas. En el workflow corregido, instalación y lint deben completar con acceso nulo a credenciales de publicación. Véanse `.github/workflows/deploy.yml:26`, `.github/workflows/e2e.yml:35`. [Guía de seguridad de GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)

### S-08 · Media · Los fallos autenticados pueden dejar datos de sesión en artefactos

**Evidencia e impacto.** Playwright conserva trazas al fallar y GitHub sube el informe y test-results durante 14 días. Las pruebas interactúan con sesiones de ciudadano, moderador y administrador mediante OTP. Si una traza conserva campos, tráfico o instantáneas sensibles, quienes lean el artefacto pueden verlos. La corrida consultada quedó omitida y no se inspeccionaron trazas reales.

**Cierre · QA y DevOps.** Reducir o desactivar capturas durante autenticación, restringir lectores y retención, y validar con credenciales ficticias y marcadores inocuos que el artefacto publicable queda saneado. Véanse `playwright.config.ts:29`, `tests/e2e/helpers.ts:20`, `.github/workflows/e2e.yml:89`.

## Seguridad de la API y de los registros

### S-09 · Media · La comprobación de origen depende del proxy

**Evidencia.** El control de las API mutables compara el host del encabezado Origin con varios hosts posibles, incluido X-Forwarded-Host. El esquema queda fuera de la comparación. Las rutas comprobadas también verifican la sesión y la base aplica sus permisos.

**Impacto condicionado.** La decisión es más permisiva que una comparación de origen completo. Su alcance real depende de cómo el proveedor normalice los encabezados, de HTTPS y del envío de cookies por el navegador. No se demostró una acción cruzada en producción.

**Cierre · Backend y plataforma.** Contrastar orígenes completos con configuración de confianza, definir explícitamente el caso sin Origin y documentar qué encabezados normaliza el intermediario. Cubrir en pruebas unitarias las decisiones esperadas de protocolo, puerto y proxy. Véanse `src/lib/same-origin.ts:7`, `src/lib/api-auth.ts:10`, `src/lib/same-origin.test.ts`.

### S-10 · Media · Algunos errores de diagnóstico pueden incluir secretos

**Evidencia.** El auditor SQL pasa la cadena de conexión como argumento y, cuando no hay diagnóstico por stderr, imprime el mensaje de la excepción del proceso. Ese mensaje puede contener la línea de invocación. Separadamente, el registro de Next elimina la query de la ruta, pero conserva texto y pila de la excepción, que pueden contener valores aportados por otra biblioteca.

**Impacto condicionado.** Una incidencia de ejecución podría trasladar una credencial o información personal a consola, Vercel o Sentry, según el error y la configuración. No se encontró evidencia de una credencial expuesta en la ejecución consultada.

**Cierre · Plataforma y backend.** Pasar credenciales al cliente SQL por un canal apropiado, registrar códigos y mensajes saneados por defecto y filtrar texto y pilas antes de persistir o enviar. Con excepciones sintéticas que contengan un marcador, este debe quedar ausente en todos los destinos. Véanse `scripts/db-audit.mjs:16`, `scripts/db-audit.mjs:22`, `src/lib/error-report.ts:26`, `src/instrumentation.ts`.

**Controles revisados.** Next genera un nonce por petición y aplica cabeceras de seguridad. El acceso a rutas mutables verifica los claims, y los clientes privilegiados están en módulos de servidor. En base, la batería local comprueba RLS, privilegios de ejecución, permisos por columna y separación municipal. Cron y worker usan credenciales distintas. El informe semanal emplea almacenamiento privado y la descarga tiene auditoría. Las pruebas dan evidencia sobre estos controles concretos. Véanse `src/proxy.ts`, `src/lib/internal-auth.ts`, `supabase/ops/security_audit.sql`, `supabase/migrations/20260925120000_report_download_audit.sql`.

## Calidad funcional y continuidad

### F-02 · Media · Falta evidencia de los recorridos completos del candidato

El workflow E2E del SHA figura como omitido. El caso de CAPTCHA se salta si falta la clave de prueba, y la prueba offline arranca después de que el worker obtenga control. Las nueve comprobaciones públicas locales no ejercitan moderación, correo, fotos, push ni el envío de la cola. **Cierre · QA.** Adjuntar resultados y omisiones justificadas en staging aislado, con recorridos para visitante, ciudadano, emprendedor, moderador y administrador. Incluir WebKit/iOS o dispositivo físico además de Chromium. Véanse `tests/e2e/captcha.spec.ts:13`, `tests/e2e/sin-conexion.spec.ts:13`, `playwright.config.ts`. [Estado del workflow](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/44442814634)

### F-03 · Media · Una caída de datos puede parecer una ficha inexistente

La consulta principal de negocio lee data sin distinguir error de ausencia. Ante un fallo, devuelve null y la página ejecuta notFound(). Otras lecturas secundarias pueden devolver listas vacías. El visitante puede concluir que un negocio, horario o servicio desapareció. **Cierre · Negocios y QA.** Distinguir recurso inexistente o invisible, datos secundarios vacíos y dependencia caída. Con un repositorio simulado, una caída debe mostrar recuperación temporal y una ficha ausente debe mantener su tratamiento de privacidad. Véanse `src/modules/businesses/server/queries.ts:35`, `src/app/(app)/negocios/[id]/page.tsx:38`.

### F-04 · Media · El mapa desconectado puede conservar alertas antiguas

El worker limita el número de entradas de mapa, pero no su antigüedad. El mapa avisa que se ve lo último cargado. Falta una fecha o caducidad que permita decidir si una alerta de tránsito sigue siendo útil. **Cierre · Mapas y PWA.** Acordar vigencia por capa, mostrar cuándo se actualizó y retirar o marcar como históricas las alertas vencidas. En un reloj de prueba, el estado de una alerta antigua debe quedar inequívoco sin perder cartografía estática útil. Véanse `public/sw.js:80`, `src/app/(app)/_components/explorer/explorer.tsx:129`.

### F-05 · Media · Un trabajo con reserva vencida puede cerrarse desde la ejecución anterior

SQL permite retomar trabajos cuyo bloqueo expiró. El cierre comprueba el ID y el estado running, sin identificar qué intento tiene ahora la reserva. Si se solapan un cierre tardío y una nueva toma, el intento anterior puede dar por terminado el trabajo del nuevo. **Cierre · Backend y datos.** Asociar la finalización a un identificador o versión de reserva. Una prueba con reloj controlado debe aceptar solo el cierre del propietario vigente y conservar la idempotencia del efecto. Véanse `supabase/migrations/20260924120130_worker_maintenance.sql:10`, `supabase/migrations/20260924120130_worker_maintenance.sql:37`, `src/modules/jobs/server/runner.ts:67`.

### F-06 · Media · El monitor puede mostrar salud con trabajos sin entregar

La base informa pendientes, bloqueos vencidos y trabajos agotados. El indicador HTTP decide la salud únicamente por la edad del pendiente más antiguo. Un trabajo agotado o bloqueado con la cola pendiente vacía puede coexistir con un 200. El monitor de GitHub comprueba el resultado HTTP. **Cierre · Operaciones.** Definir alertas para trabajos vencidos o agotados nuevos, con reconocimiento para evitar avisos permanentes. Validar las señales con contadores sintéticos. Véanse `src/modules/jobs/server/runner.ts:74`, `src/app/api/v1/health/route.ts:10`, `.github/workflows/uptime.yml:25`.

## Publicación y cobertura transversal

### O-03 · Media · La integración continua puede aprobar sin construir el candidato

El workflow CI ejecuta check y la suite SQL. El build depende de flujos adicionales. Para el SHA se observaron E2E y deploy omitidos. El repositorio documenta publicación Git de Vercel y una transición futura al workflow que migra antes de publicar. Solo con el repositorio no se puede confirmar qué protección de rama o integración externa exige hoy el build. **Cierre · DevOps.** Exigir build del SHA en el control de publicación y acreditar una única vía efectiva con el esquema compatible. Hacer visible un control omitido. Para el auditor programado, la ausencia de conexión hoy puede terminar con advertencia y código cero. Véanse `.github/workflows/ci.yml:27`, `.github/workflows/deploy.yml:22`, `.github/workflows/security.yml:42`, `DEPLOYMENT.md:131`, `vercel.json`. [Estado del despliegue](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/44442814647)

### O-04 · Baja · La compilación necesita las fuentes de Google

El primer build falló al descargar Lexend y Nunito. Con acceso a esas fuentes, el mismo árbol compiló. Un runner sin salida o una caída del proveedor puede interrumpir la publicación. **Cierre · Frontend.** Si la entrega requiere una compilación reproducible sin esa red, versionar o provisionar las fuentes permitidas, documentar su licencia y construir en un runner limpio. Véase `src/app/layout.tsx:2`.

| Área | Evidencia presente | Evidencia que falta para aceptar |
| --- | --- | --- |
| Mapa, turismo, rutas y negocios | Módulos separados, validaciones SQL, capas públicas y datos OSM con fuentes. El directorio project es un prototipo de referencia. | Validación municipal de los tres trazados, fichas y créditos tras edición, búsqueda real en móvil y fecha de los datos offline. |
| Rendimiento y accesibilidad | Muestra axe y tamaños actuales en páginas públicas. El mapa carga los primeros puntos al recibir la vista y la galería sirve la foto principal desde Storage. La auditoría del 18/11 documentó tiempos y peso. | Medir mapa y fichas del candidato en móvil y red lenta. Registrar LCP, CLS, tiempo hasta los primeros puntos y bytes de galería. Completar teclado, lector de pantalla y formularios con error. |
| Identidad y administración | OTP, permisos en base, validación territorial y estados de moderación. La configuración versionada indica 3.600 s de vigencia OTP. | Confirmar ajustes efectivos del proveedor, CAPTCHA del proveedor y del cliente, entrega SMTP institucional y control de propietarios. El valor de producción no se deduce del TOML. |
| Incidencias, notificaciones e informes | Pruebas SQL de estados, roles, preferencias, adjuntos y KPI. Existe generación programada de PDF y control de descarga. | Recorrido real en staging desde reporte hasta notificación, foto y PDF, incluido un destinatario fuera de ámbito y recuperación tras un fallo temporal. |
| Operación | GitHub informó éxito del monitor y del respaldo el 30/11. Las bases y secretos efectivos de los entornos requieren comprobación del propietario. | Adjuntar identificación no sensible de producción y staging, orden de migración/publicación, acta de restauración y destinatario de alertas. [Monitor del SHA](https://github.com/Pavel0990/CERTIC-MAPS-SR/actions/runs/46449407594) |

## Plan de corrección y decisión final

| Orden y responsable propuesto | Trabajo | Evidencia exigida para cerrar |
| --- | --- | --- |
| 1 · Plataforma e identidad | Cerrar S-06. Separar el destino de pruebas y revisar las cuentas privilegiadas de prueba existentes con el propietario. | Identificadores de entorno enmascarados, alcance territorial revisado y preflight sin escrituras si hay discrepancia. |
| 2 · PWA y backend | Cerrar S-01 y S-02. Atender F-01 en la misma entrega de la cola. Incluir datos instalados antes de actualizar. | Pruebas de expiración, cambio de cuenta, reintento, corte durante foto y migración de la caché existente. |
| 3 · Operaciones y datos | Cerrar O-01, verificar O-02 y reducir la exposición S-05. | Restauración aislada con objetos identificados por hash, recuentos SQL, permisos y tiempos medidos. |
| 4 · Medios, backend y DevOps | Resolver los hallazgos restantes de retirada, privilegios, trazas, registros, colas y publicación. | Cada ID enlaza a cambio revisado, prueba de regresión y evidencia saneada o a una aceptación de riesgo con dueño y fecha. |
| 5 · QA, producto y municipio | Ejecutar F-02 sobre el SHA candidato. Validar contenido y recorridos prioritarios en teléfono. | Resultado de cada rol, omisiones justificadas, accesibilidad manual, rendimiento medido y conformidad del responsable de contenido. |

**Puerta de entrega propuesta.** Autorizar producción cuando estén cerrados los cuatro altos, haya una restauración con archivos y permisos, y consten build, pruebas locales y E2E esenciales del mismo candidato. Un fallo de privacidad entre cuentas, restauración incompleta o control esencial omitido mantiene la entrega pendiente. Para los riesgos medios o bajos que se decida aceptar, registrar consecuencia, responsable, fecha de revisión y alternativa operativa.

**Evidencia para la segunda revisión.** Registrar SHA, entorno y fecha, ID de cada hallazgo, resultado esperado y observado, enlace al cambio y a la ejecución. Distinguir corregido, abierto, aceptado y sin evidencia. Compartir resultados agregados y datos sintéticos. El prompt de verificación entregado junto al informe permite repetir esta decisión sobre otro commit.

**Referencias del proyecto.** La auditoría anterior sirve como antecedente de usabilidad y rendimiento. Los documentos de operación registran decisiones y pendientes que necesitan confirmación actual por el propietario. Véanse `docs/audit/15-revision-18-11.md`, `docs/ESTADO-Y-PENDIENTES.md`, `data/README.md`, `DEPLOYMENT.md` y `supabase/ops/security_audit.sql`.
