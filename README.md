# Cubiko AI · app-dashboard

Panel de gestión de cada inmobiliaria. Las referencias a Lokation en documentos anteriores corresponden al nombre histórico del proyecto.

## Mi sitio web

En **Configuración → Mi inmobiliaria → Datos de la inmobiliaria** (`/configuracion/inmobiliaria`), administración edita el nombre, la descripción, el contacto y la ubicación. Puede subir un solo logo y una foto de portada con vista previa. El sistema genera los textos alternativos a partir del nombre y la ciudad. **Mi sitio web** comparte el borrador y conserva las opciones avanzadas, como los horarios. Guardar mantiene intactos el nombre de cuenta, la web ya publicada y la integración personalizada. Para mostrar los cambios, revisar la vista previa y publicar desde **Mi sitio web**.

El editor administra General, Apariencia, Inicio, Catálogo, Contacto, Martina y SEO. La dirección del sitio y la vista previa se toman de `PUBLIC_SITE_URL` o `NEXT_PUBLIC_PUBLIC_SITE_URL`: con `https://*.dominio`, cada inmobiliaria tiene su subdominio. El servidor web debe autorizar el origen exacto del dashboard en `DASHBOARD_URL`. Guardá el borrador antes de abrir la vista previa en móvil, tablet o escritorio. Restaurar una revisión solo crea un borrador. Revisá la visibilidad de los inmuebles y los medios antes de publicar.

La sucursal se selecciona en Propiedades entre las publicadas. Las consultas incluyen origen y motivo. Un pedido de visita queda pendiente de confirmación y una tasación requiere revisión para convertirla en captación desde Consultas.


Administración puede personalizar la marca pública, navegación y botón de contacto en `/mi-sitio`. Guardar crea una revisión privada. Publicar muestra los datos del formulario. Retirar oculta la web y mantiene el borrador. Ante edición simultánea se solicita actualizar la página. La configuración de una web propia permanece separada de las revisiones gestionadas.

En **Secciones de inicio** se puede reordenar y mostrar u ocultar cada bloque. La portada acepta una imagen alternativa para celular. Además de la información institucional se pueden editar hasta seis servicios y seis sucursales. Si se oculta Contacto, configurar antes el botón de llamada o email. El backend conserva los campos ocultos en la revisión privada.

## Consultas y configuración

- **Consultas** admite `vista=tabla`, `vista=cards` y, con lectura comercial habilitada, `vista=pipeline`. El enlace tiene prioridad sobre la vista guardada. Para incluir todos los cierres de Mirador, abrir `/consultas?vista=pipeline&cierres=todos`.
- **Detalle** muestra el chat de WhatsApp, Instagram o TikTok con los datos de contacto en el encabezado. La columna derecha reúne la ficha de Martina, el resumen, la gestión del lead, las tareas y el historial con notas internas según los permisos. En pantallas chicas se abre con **Ficha y gestión**. TikTok solo tiene conversaciones de demostración. Al desactivar el tablero, un enlace a Pipeline vuelve a Tabla y la consulta muestra el detalle clásico.
- **Configuración → Integraciones** permite a administración vincular WhatsApp e Instagram y gestionar las claves de API en Personalizada. TikTok, Tokko Broker, Mercado Libre, Argenprop y Zonaprop figuran como próximas integraciones.
- **Configuración → Mi inmobiliaria** reúne Archivos y Tareas. Administración también accede a Equipo y Gestión comercial, donde configura reglas y plazos. Cada usuario ajusta sus avisos en Mi perfil.
- **Feedback** se abre en `/feedback`. Las notificaciones antiguas que apuntan a `/sugerencias-y-reportes` siguen funcionando por una reescritura de Next.js.

Next.js. El navegador usa la API mediante el servidor del dashboard; la autorización real reside en backend. Toda pantalla debe obtener marca, contenido y permisos del tenant actual. No incorporar nombres ni activos de clientes anteriores.

El documento [README.legacy.md](README.legacy.md) y los documentos importados describen el prototipo original y se conservan solo como referencia técnica. Plan vigente: [PLAN_IMPLEMENTACION.md](../docs/PLAN_IMPLEMENTACION.md).

## Evolución local de alquileres · 2026-10-13

El administrador dispone de resumen de alquileres, personas, contratos, servicios, cargos y cobros registrados, y mantenimiento. Desde el detalle de un contrato puede abrir vistas previas de inquilino y propietario. Estas vistas usan datos existentes y sólo están disponibles para administradores; todavía no hay acceso externo. La herramienta interna de liquidación permite ingresar comisión y gastos como importes manuales para simular un neto; no se guarda ni registra un pago al dueño.

También se añadieron orden de fotografías, borradores revisables de texto con IA, paginación y cierre de consultas con historial. La API debe estar disponible para probar estas pantallas. Ver [recorrido de dos inmobiliarias](../docs/RECORRIDO_DOS_TENANTS.md) y [plan de evolución](../docs/PLAN_EVOLUCION_LOKATION_2026-10.md).

## Login con Google y 2FA por etapas

Ver [configuración y pruebas](../docs/LOGIN_GOOGLE_2FA.md). Google usa Better Auth; las sesiones y los permisos de Lokation continúan en el backend.

## Interfaz y navegación · 2026-10-01

- shadcn/ui con Radix, sidebar basado en `sidebar-07` y superficies redondeadas.
- Tema tweakcn `cmlm09qdq000004l7a6e9681h`; tokens en `src/app/globals.css`. Tipografía del sistema.
- Claro, oscuro y sistema desde el botón **Cambiar tema** a la derecha del navbar. Preferencia local `cubiko-dashboard-theme`.
- **Mi cuenta** contiene Mi perfil y Cerrar sesión. El desplegable se abre encima del botón. Los submenús contraídos usan DropdownMenu.
- Los avisos fijos de Cubiko van arriba del contenido (`components/avisos/avisos-fijos.tsx`) hasta que cada persona los cierra o llega su fecha.
- **Soporte**, en Mi cuenta: el administrador deja que soporte de Cubiko vea el panel por 1, 4 o 24 horas y lo corta cuando quiere. Mientras dura hay un cartel arriba (`components/soporte/support-banner.tsx`). Quien mira entra por `/api/auth/soporte` y `me.soporte` viene en `true`; la API rechaza guardar.
- Si la sesión dejó de servir, las páginas van a `/api/auth/salir`, que borra las cookies antes de mostrar el ingreso.
- Lo que el plan no incluye no aparece en el menú, y su pantalla lo explica y lleva a Mi cuenta (`components/account/plan-feature.tsx`). Las funciones llegan en `/v1/auth/me`; la garantía es la API, que responde 403.
- El wrapper compartido de DropdownMenu activa por `click`, evita doble alternancia por `pointerdown` y conserva los eventos de teclado, foco y cierre de Radix.

El usuario reportó que los menús no abrían en su navegador. Se hicieron verificaciones en el navegador integrado y Chrome, pero la confirmación final de ambos menús en la sesión afectada está **pendiente**. Los cambios de posición y tooltip anteriores no bastaron para cerrar el incidente.

## Mejoras funcionales incorporadas

Analíticas con pestañas, comparación entre períodos, métricas del agente e inventario, distribución horaria y demanda por zona. `/analiticas/reporte?mes=AAAA-MM` muestra un reporte de la inmobiliaria actual; **Guardar como PDF** usa la impresión del navegador.

Consultas distingue fantasmas y derivaciones pendientes; el filtro **Necesita atención** consulta al backend. Propiedades incorpora **Punto de referencia**, filtro de zona sin completar y sugerencias de ciudad/zona del inventario propio. Se permite ingresar ubicaciones nuevas libremente.

## Preparación y comprobación local

1. En `backend`, ejecutar `npm run db:generate` y `npm run db:migrate:deploy`; levantar el backend y PostgreSQL.
2. En este repo, `npm install` y `npm run dev` en [localhost:3005](http://localhost:3005). Las variables locales `NEXT_PUBLIC_SITE_URL` y `BETTER_AUTH_URL` del panel y `FRONT_URL` y `ZERNIO_REDIRECT_BASE_URL` del backend deben usar el mismo origen.
3. Revisar inicio, propiedades, consultas y analíticas; abrir el reporte mensual.
4. Probar cuenta y tema con mouse, teclado y móvil; comprobar Escape, navegación al perfil y cierre de sesión.
5. Ejecutar `npm run lint` y `npm run build`.

Para repetir la validación del CRM, ejecutar `npm run test:google` y `npm run build -- --webpack`. Desde el backend, con la base local de prueba migrada, correr en serie `npm run test:bandeja:e2e` y `npm run test:pipeline:e2e`. El segundo recorrido verifica Tabla, Tarjetas y Pipeline en 360, 768, 1024 y 1440 px.

## Actualización: correos, notificaciones y web pública

Ver [guía de implementación y pruebas](../docs/CORREOS_NOTIFICACIONES_WEB.md).
Campana en navbar con contador, últimas cinco notificaciones y página `/notificaciones`. Lectura individual/global y actualización cada 45 segundos con pestaña visible.

## Lokation: opciones de sitio

Mi sitio web permite elegir el template administrado o una web propia conectada por API key de lectura. La elección persiste por inmobiliaria; las claves se guardan sólo en el servidor de la web propia. Guía manual de GitHub, Dokploy y Vercel: `../docs/DESPLIEGUE_DOKPLOY_LOKATION.md`.

La guía autenticada `/mi-sitio/api`, enlazada desde Mi sitio web, explica configuración de API key en servidor, catálogo paginado, ficha/fotos, consultas generales y por `property_id`, datos opcionales de la inmobiliaria, respuestas HTTP y límites. Los ejemplos muestran la URL de API configurada y el slug del tenant actual, sin incluir claves reales.
