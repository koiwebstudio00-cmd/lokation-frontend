# Cubiko · Implementación del módulo Alquileres

**Rediseño de propiedades administradas, contratos, cobros y solicitudes · 26 de noviembre de 2026**

Este documento indica qué construir, en qué orden y cómo comprobarlo para que un admin de inmobiliaria pueda ver y gestionar, desde una sola pestaña **Alquileres**, el estado de las propiedades que administra: contratos, inquilinos, propietarios, cobros, pagos al propietario y solicitudes.

Referencias:

- Diagnóstico y propuesta (incluye bocetos y el resultado de la prueba de flujos): https://claude.ai/artifact/9smuCGLkZShZJmxtDW9crK
- Design system del panel: https://claude.ai/artifact/BbrSE9mTx4GP9kix5vGd4p. Las reglas obligatorias están resumidas en la sección 2.
- Plan del módulo FIC en el backend: `../../back/docs/IMPLEMENTACION_MOD_FIC.md`. Este documento se apoya en él: titularidad por versiones, pagador habitual, ficha de persona, responsable del inmueble y alcance del rol Vendedor.

> **La interfaz debe seguir el design system establecido.** Ninguna pantalla nueva o modificada se da por terminada si no cumple la sección 2. `docs/design-system.md` está desactualizado (cita otro tema, otra fuente y otro radio). Mientras no se reemplace, manda la sección 2 de este documento.

---

## 1. Decisiones

### Tomadas

| # | Decisión |
| --- | --- |
| D-01 | Todo lo de alquileres vive bajo una sola entrada **Alquileres** del menú, con subnavegación: Panel, Propiedades, Contratos, Solicitudes y Personas. |
| D-02 | El Panel muestra sólo dos indicadores: **Ocupación** y **Cobros del mes**. Debajo, la lista **Para atender, por urgencia** y la columna **Próximos 30 días**. Se quitan las cifras de borradores y mantenimiento, y los saldos sin detalle. |
| D-03 | No existe un botón para generar cargos. El cargo mensual de alquiler se crea solo a partir de cada contrato vigente. El admin sólo registra cobros y, si hace falta, agrega un concepto extra a un período. |
| D-04 | En **Propiedades en administración** no se crean propiedades. Una propiedad entra a la lista cuando tiene un contrato. Una propiedad que se administra sin publicarse se da de alta en Propiedades con la opción **No publicar**. Se quitan «Incorporar existente», «Nueva propiedad privada» y la columna «Visibilidad». |
| D-05 | La propiedad es el centro: propietarios (titularidad FIC-03), contrato, inquilino, garantes, quién paga, cargos, cobros, pagos al propietario y solicitudes se ven desde la **ficha de alquiler** de la propiedad. |
| D-06 | «Nuevo borrador» pasa a **Nuevo contrato**, con un asistente de tres pasos. «Borrador» deja de mostrarse como acción; el estado visible es **Sin activar**. |
| D-07 | «Pagadores habituales» pasa a **Quién paga el alquiler**: el inquilino, u otra persona que se elige o se carga en el mismo formulario. Se elimina el campo «Motivo de la corrección» y la página suelta `/alquileres/contratos/[id]/pagadores`. |
| D-08 | «Mantenimiento» y «Consultas y reclamos» se unifican en **Solicitudes**: una tabla y un detalle en forma de conversación (estilo Slack), con adjuntos de ambas partes, notas internas y un panel lateral de datos. |
| D-09 | Ninguna tabla contiene formularios. Cada acción abre un `Dialog` o un `Sheet`. Toda acción destructiva o irreversible pide confirmación con `AlertDialog`. |
| D-10 | El administrador gestiona toda la cartera de su inmobiliaria y asigna responsables. El vendedor consulta su resumen y gestiona contratos, cobros y pagos al propietario de los inmuebles que cargó, incluso cuando el contrato lo creó el administrador. Puede crear, activar, finalizar y renovar esos contratos. En Clientes accede a las fichas que cargó. La asignación como responsable de un inmueble ajeno le da acceso a sus alertas y conserva el alcance de edición definido en FIC (P-37 y P-38). |

### Abiertas (valor por defecto para no frenar la implementación)

| # | Pregunta | Por defecto |
| --- | --- | --- |
| A-01 | ¿La entrada global **Clientes** desaparece del menú? | Sale del menú lateral. «Personas», dentro de Alquileres, abre `/clientes` filtrado por inquilino, propietario y garante. La ruta `/clientes` y las operaciones comerciales se conservan. |
| A-02 | ¿Qué día se crea el cargo del mes? | El día 1 de cada período, para todos los contratos vigentes. El vencimiento sale del `dueDay` del contrato. |
| A-03 | ¿Quién puede ser responsable de una solicitud? | Cualquier usuario activo de la inmobiliaria con rol Admin o Vendedor. Por defecto, el responsable del inmueble (FIC-04). |
| A-04 | ¿Quién paga el costo de una reparación? | Se registra como dato de la solicitud: inquilino, propietario o inmobiliaria. No genera cargos en esta etapa. |

---

## 2. Reglas de UI (design system obligatorio)

### 2.1 Base técnica

- Componentes de `src/components/ui` (shadcn/ui estilo `new-york` sobre `radix-ui`), Tailwind CSS 4, íconos de `lucide-react` y toasts de `sonner`. No se agregan librerías de componentes, de íconos ni de gráficos.
- Colores sólo por tokens (`bg-primary`, `text-muted-foreground`, `border-border`, `bg-muted`, etc.). No se usan hex ni paletas fijas de Tailwind (`amber-*`, `emerald-*`, `blue-*`) en componentes nuevos. Si falta un color semántico, se agrega un token en `src/app/globals.css` con valor para `:root` y para `.dark`.
- Tipografía: `text-2xl font-semibold` para el título de página, `text-sm` para la interfaz, `text-xs` para metadatos y `text-muted-foreground` para texto secundario.
- Radios: `rounded-xl` para tarjetas y superficies, `rounded-md` para controles. Sombras: `shadow-sm` en tarjetas, nada más fuerte salvo menús.
- Espaciado: escala de 4 px. Página con `space-y-6`, tarjetas con `p-4` o `p-5`, grillas con `gap-3` o `gap-4`.
- Modo claro y oscuro: cada pantalla se revisa en los dos.

### 2.2 Ajustes previos del design system (Etapa 0)

Antes de construir pantallas nuevas se corrigen estos puntos del design system, porque las pantallas los usan:

1. `--destructive` en modo claro hoy es casi negro (`#141413`). Pasa a un rojo (por ejemplo `oklch(0.577 0.245 27.3)`) para que «Eliminar», «Revertir» y «Finalizar» se lean como peligrosos.
2. Tokens de estado con variante oscura, en `oklch` y en pares fondo/texto: `--status-success-bg/fg`, `--status-warning-bg/fg`, `--status-danger-bg/fg`, `--status-info-bg/fg`, `--status-neutral-bg/fg`. Reemplazan los hex fijos de `--estado-*` y `--lead-*`.
3. Un componente `StatusBadge` (`src/components/ui/status-badge.tsx`) que recibe `tone` (`success`, `warning`, `danger`, `info`, `neutral`) y el texto. Todo estado de esta sección se muestra con él.
4. Un solo selector nativo: `NativeSelect`. No se usa `select.tsx` en pantallas nuevas.
5. `Toaster` sin `borderRadius: 0` y con el tema de `next-themes`.
6. Un componente `PageTabs` (`src/components/ui/page-tabs.tsx`): pestañas como enlaces con `?tab=`, `aria-current="page"` y desplazamiento horizontal en móvil. Se usa en el detalle de contrato, la ficha de alquiler y la subnavegación de Alquileres.

### 2.3 Patrones obligatorios

| Patrón | Regla |
| --- | --- |
| Encabezado de página | Título, una línea de descripción y, a la derecha, como máximo un botón principal (`Button` default) y un menú «Acciones» (`DropdownMenu`). |
| Listados | `Card` con `Table`. Columnas cortas; la última es un botón `Ver` (`variant="outline" size="sm"`) o un menú de acciones. En móvil (`md:hidden`), la tabla se reemplaza por tarjetas apiladas. Filtros arriba como chips o `NativeSelect`, y búsqueda. Paginación del servidor. |
| Formularios | Dentro de `Dialog` (cortos) o `Sheet` lateral (largos). `Field`, `FieldLabel`, `FieldDescription` y `FieldError` con el error de la API junto al campo. El botón de guardar se deshabilita mientras falten datos obligatorios o haya un envío en curso. |
| Confirmaciones | `AlertDialog` que dice qué pasa y qué no se puede deshacer. El botón de confirmar usa `variant="destructive"` cuando corresponde. |
| Resultado de una acción | `toast.success` o `toast.error` con un texto corto. No quedan mensajes fijos en la página después de otra acción. |
| Estados vacíos | `rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground`, con una frase que explica qué falta y, si corresponde, el botón que lo resuelve. |
| Carga | `loading.tsx` con `Skeleton` que respete la forma de la pantalla. |
| Importes | `ARS 420.000,00` con moneda siempre visible. Fechas `dd/mm/aaaa`; períodos `nov. 2026`. Nunca `2026-11`. |
| Textos | Español rioplatense con voseo, tildes correctas, mayúscula inicial en estados y opciones («En curso», «Titular», «Luz»). Sin avisos legales repetidos en cada bloque: si hacen falta, una vez, en `FieldDescription`. |
| Accesibilidad | Foco visible, cierre con Escape, el foco vuelve al disparador al cerrar un diálogo, objetivos táctiles de 44 px en móvil. |

### 2.4 Estados y su tono

| Entidad | Estado visible | Tono |
| --- | --- | --- |
| Contrato | Sin activar | neutral |
| | Por comenzar (vigente con inicio futuro) | info |
| | Vigente | success |
| | Por vencer (fin en 60 días o menos) | warning |
| | Finalizado | neutral |
| Período de cobro | Pagado | success |
| | Pendiente | neutral |
| | Parcial | warning |
| | Vencido | danger |
| Pago al propietario | Por pagar | warning |
| | Pagado | success |
| Propiedad | Alquilada | success |
| | Libre | neutral |
| | Por vencer | warning |
| Solicitud | Nueva | info |
| | En curso | warning |
| | Esperando al cliente | neutral |
| | Resuelta | success |
| | Cancelada | neutral |
| Prioridad | Urgente | danger |
| | Alta | warning |
| | Normal, Baja | neutral |

---

## 3. Navegación y rutas

Subnavegación común en `src/components/rentals/rentals-nav.tsx`, renderizada por `app/(app)/(admin)/alquileres/layout.tsx` y `app/(app)/(fichas)/alquileres/layout.tsx` (las dos agrupaciones comparten el segmento `/alquileres`).

| Ruta | Pantalla | Reemplaza |
| --- | --- | --- |
| `/alquileres` | Panel | Resumen actual |
| `/alquileres/propiedades` | Propiedades en administración (tabla nueva) | Listado actual |
| `/alquileres/propiedades/[id]` | Ficha de alquiler de la propiedad (nueva) | Salto a `/propiedades/[id]` |
| `/alquileres/contratos` | Contratos (tabla nueva) | Listado actual |
| `/alquileres/contratos/nuevo` | Asistente de nuevo contrato | Formulario de borrador |
| `/alquileres/contratos/[id]?tab=` | Detalle en pestañas | Página de 10 bloques |
| `/alquileres/solicitudes` | Solicitudes (nueva) | `/alquileres/mantenimiento` y `/alquileres/consultas` |
| `/alquileres/solicitudes/[id]` | Conversación de la solicitud (nueva) | `/alquileres/mantenimiento/[id]` |
| `/clientes` | Personas (filtro de rol de alquiler por defecto desde la subnavegación) | — |

Redirecciones permanentes en `next.config.ts`:

- `/alquileres/mantenimiento` → `/alquileres/solicitudes?tipo=reparacion`
- `/alquileres/mantenimiento/:id` → `/alquileres/solicitudes/:id` (los IDs se conservan en la migración)
- `/alquileres/consultas` → `/alquileres/solicitudes`
- `/alquileres/contratos/:id/pagadores` → `/alquileres/contratos/:id?tab=personas`
- `/alquileres/contratos/:id/vistas` se conserva como «Ver como inquilino» y «Ver como propietario» dentro del menú Acciones del contrato. Se corrige su texto: el portal ya existe.

Menú lateral (`src/components/nav/app-nav.tsx`): el grupo **Alquileres** pasa a tener Panel, Propiedades, Contratos, Solicitudes (con contador de las que esperan respuesta) y Personas. **Clientes** sale del menú (A-01). **Archivos** y **Tareas** quedan como están.

---

## 4. Modelo de datos y API (backend)

Todo cambio corre con RLS por `tenant_id`, usa claves compuestas con `tenant_id` y suma pruebas con dos inmobiliarias. Migraciones aditivas, salvo donde se indica.

### 4.1 Propiedad, propietarios y contrato

- **Administración automática.** `POST /v1/rental-contracts` marca `properties.managed = true`. Una migración de datos marca `managed = true` en toda propiedad que ya tenga un contrato (corrige el listado en «0 propiedades» que encontró la prueba).
- **Estado comercial.** Al activar un contrato, la propiedad pasa a `estado = alquilada` y deja de publicarse. Al finalizarlo, la API no cambia el estado: el panel pregunta «¿Volver a publicar la propiedad como disponible?».
- **Propietarios.** Fuente única: la titularidad vigente de FIC-03. El asistente propone como propietario contractual (`ownerPersonId`) al interlocutor vigente. Si la propiedad no tiene titularidad, el asistente permite cargarla en el mismo paso. El detalle del contrato muestra la titularidad sólo cuando difiere del propietario contractual.
- **Ficha de alquiler.** `GET /v1/rental-properties/:id/rental` (nueva): propiedad, titularidad vigente, responsable, contrato vigente o próximo con personas, últimos 6 períodos con estado, solicitudes abiertas, servicios, documentos y contratos anteriores.
- **Listado.** `GET /v1/rental-properties` devuelve también propietario principal y cantidad, inquilino, estado del contrato y fecha de fin, estado del pago del mes (`al_dia`, `pendiente`, `vencido` y monto) y solicitudes abiertas. Filtros: `ocupacion=alquilada|libre|por_vencer`, `deuda=true`, `solicitudes=true`.
- **Sin altas desde administración.** `POST /v1/rental-properties` y `/manage` dejan de usarse desde el panel. Se mantienen sólo mientras haya consumidores; la propiedad «No publicar» se crea por `POST /v1/properties` con el estado `privado` ya existente.

### 4.2 Contratos

- **Estados visibles derivados** en la respuesta (`display_status`): `sin_activar`, `por_comenzar`, `vigente`, `por_vencer`, `finalizado`. El enum de base (`borrador`, `vigente`, `finalizado`) no cambia.
- **Activación.** Se permite activar si `end_date >= hoy`, aunque el inicio sea futuro. Hoy se rechaza («La fecha actual debe estar dentro de la vigencia del contrato»).
- **Alta en un paso.** `POST /v1/rental-contracts` acepta además `guarantor_ids[]`, `payer` (`{ person_id }` o `{ nueva persona }`) y condiciones iniciales (comisión, método y frecuencia de actualización, primera actualización), en una transacción. Asigna el rol Garante a los garantes si no lo tienen.
- **Finalizar** (`POST /:id/finish`) exige `effective_date` y devuelve el saldo pendiente para que el panel lo muestre en la confirmación. **Renovar** (`POST /:id/renew`, nueva) crea un contrato sin activar con las mismas partes y condiciones.
- **Listado** `GET /v1/rental-contracts`: agrega `display_status`, días a fin, estado del pago del mes y propietario e inquilino resumidos. Filtros `status`, `vence_en_dias`, `deuda`. Orden por defecto: los que vencen antes.
- **Historial.** `rental_contract_events` registra también cobros, reversos, ajustes, pagos al propietario, cambios de garantes, de quién paga y de servicios.

### 4.3 Cargos, cobros y pagos al propietario

- **Cargos automáticos.** Un worker diario (mismo patrón que `src/modules/rentals/trash.worker.ts`, arrancado en `src/server.ts`) crea, a partir del día 1 (A-02), el cargo `concept = 'alquiler'` del período para cada contrato vigente que no lo tenga. Importe: el alquiler vigente según ajustes; vencimiento: `dueDay`. La restricción única `(contract_id, period, concept)` hace la operación idempotente. Migración: `rental_charges.created_by_id` pasa a nullable y se agrega `origin` (`automatico` | `manual`).
- **Conceptos extra.** `POST /v1/rental-contracts/:id/charges` queda para conceptos manuales (expensas, reparaciones a cargo del inquilino), con `concept` y `amount`.
- **Estado del período** derivado en la respuesta: `pagado`, `pendiente`, `parcial`, `vencido`.
- **Quién pagó.** `rental_payments.payer_person_id` (nullable, persona del tenant). Por defecto, el pagador vigente del contrato (FIC-01) o el inquilino.
- **Cartera.** `GET /v1/rental-charges` (nueva): cargos de todos los contratos con filtros `estado`, `periodo`, `moneda`, `property_id`, `person_id`.
- **Pagos al propietario.** Sin cambios de modelo. La «simulación de liquidación» se elimina de la vista del propietario: el diálogo de pago al propietario ya calcula la comisión pactada.

### 4.4 Solicitudes

Modelo nuevo que unifica `maintenance_requests`, `maintenance_events` y `rental_inquiries`:

| Tabla | Columnas principales |
| --- | --- |
| `rental_requests` | `id`, `tenant_id`, `number` (correlativo por inmobiliaria), `property_id`, `contract_id?`, `type` (`reparacion`, `reclamo`, `consulta`, `otro`), `title`, `priority` (`baja`, `normal`, `alta`, `urgente`), `status` (`nueva`, `en_curso`, `esperando_cliente`, `resuelta`, `cancelada`), `requested_by_person_id?`, `portal_account_id?`, `created_by_user_id?`, `assignee_user_id?`, `provider_name?`, `provider_phone?`, `cost?`, `cost_currency?`, `cost_payer?` (`inquilino`, `propietario`, `inmobiliaria`), `last_message_at`, `awaiting_team` (bool), `resolved_at?`, `created_at` |
| `rental_request_messages` | `id`, `tenant_id`, `request_id`, `author_user_id?`, `author_account_id?`, `kind` (`mensaje`, `evento`), `body`, `internal` (bool), `event` (json: cambio de estado, prioridad o responsable), `created_at` |
| `rental_request_attachments` | `id`, `tenant_id`, `message_id`, `storage_key`, `mime`, `size`, `original_name`, `created_at` |

- **Archivos** en el almacenamiento privado del VPS (`LOCAL_STORAGE_DIR/private`), con el mismo esquema de ticket de subida y descarga que los documentos de contrato. Formatos: JPG, PNG, WebP, PDF y MP4. Hasta 10 MB por archivo y 10 archivos por mensaje.
- **Rutas del panel:** `GET /v1/rental-requests` (filtros `status`, `type`, `priority`, `property_id`, `contract_id`, `awaiting_team`, `assignee`), `POST /v1/rental-requests`, `GET /v1/rental-requests/:id` (con mensajes y adjuntos), `POST /:id/messages` (texto, `internal` y adjuntos), `PATCH /:id` (estado, prioridad, responsable, proveedor y costo; cada cambio genera un mensaje `evento`).
- **Rutas del portal:** listar las solicitudes de sus contratos, crear una, responder y adjuntar. Nunca devuelven mensajes `internal`.
- **Reglas:** `awaiting_team = true` cuando el último mensaje no interno es del cliente. Responder desde el panel lo pone en `false` y, si la solicitud estaba `nueva`, la pasa a `en_curso`. Cada mensaje del equipo al cliente genera una notificación por correo al cliente (Resend), y cada mensaje del cliente una notificación al responsable.
- **Migración de datos:** cada `maintenance_request` conserva su `id` y pasa a `rental_requests` (`type = reparacion`); su descripción es el primer mensaje y cada `maintenance_event` un mensaje `evento`. Cada `rental_inquiry` pasa con `type` según su categoría; su descripción es el primer mensaje del cliente y su `response`, el mensaje del equipo. Las tablas viejas quedan en sólo lectura hasta validar y se eliminan en una migración posterior.

### 4.5 Panel

- `GET /v1/rental-overview` pasa a devolver `occupancy` (alquiladas y administradas) y `month_collections` por moneda (esperado = cargos con vencimiento en el mes; cobrado = cobros no revertidos de esos cargos).
- `GET /v1/rental-attention` (nueva), paginada y ordenada por urgencia. Tipos: `cobro_vencido`, `solicitud_urgente`, `solicitud_sin_responder`, `ajuste_pendiente`, `pago_propietario_pendiente`, `contrato_sin_activar`. Cada ítem trae entidad, persona, propiedad, monto o antigüedad y la acción sugerida.
- `GET /v1/rental-upcoming` (nueva): cobros que vencen en 7 días, contratos que terminan en 30, renovaciones a 90 y propiedades sin contrato, con conteos y enlaces filtrados.

---

## 5. Pantallas

En todas las pantallas se aplica la sección 2. Cada componente nuevo va en `src/components/rentals/`; cada acción del servidor, en `src/actions/`.

### 5.1 Panel (`/alquileres`)

- Encabezado: «Alquileres» y botón principal **Registrar cobro**, que abre un `Dialog` para buscar contrato o inquilino y luego el formulario de cobro.
- Dos tarjetas en una grilla de 2 columnas (`sm:grid-cols-2`):
  - **Ocupación:** porcentaje grande, la frase «N de M propiedades administradas están alquiladas» y una barra de progreso hecha con `div` y tokens.
  - **Cobros del mes:** «Cobrado ARS X de Y», una barra por moneda y el enlace «Ver cobros pendientes».
- **Para atender, por urgencia** (2/3 del ancho en escritorio): filas con una marca de color a la izquierda (danger para dinero vencido o urgencia, warning para respuesta o decisión pendiente), una descripción en una línea y un botón con la acción: Registrar cobro, Abrir, Responder, Aplicar ajuste, Registrar pago o Revisar. Vacía: «No hay nada pendiente. Buen trabajo.»
- **Próximos 30 días** (1/3): cuatro filas con conteo que abren el listado filtrado.
- Aceptación: con los datos de prueba, cada fila abre el elemento correcto y la acción se completa sin salir del panel, salvo «Abrir».

### 5.2 Propiedades en administración (`/alquileres/propiedades`)

- Sin botones de alta. Descripción: «Las propiedades aparecen acá cuando tienen un contrato.»
- Tabla: Propiedad (nombre y dirección), Propietario, Inquilino (o «Libre»), Contrato (`StatusBadge` y fecha de fin), Pago del mes (`StatusBadge` y monto si está vencido), Solicitudes abiertas y **Ver**.
- Filtros: Todas, Alquiladas, Libres, Por vencer, Con deuda, Con solicitudes. Búsqueda por nombre, dirección o persona.
- Vacía: «Todavía no hay propiedades con contrato. Creá un contrato desde Contratos o desde la ficha de una propiedad.»

### 5.3 Ficha de alquiler (`/alquileres/propiedades/[id]`)

- Encabezado: nombre, dirección, `StatusBadge` de ocupación, responsable (FIC-04). Botón principal **Alquilar esta propiedad** si está libre, o **Ver contrato** si está alquilada. Menú Acciones: Ver publicación (ficha comercial), Cambiar responsable (sólo admin).
- `PageTabs`: **Resumen**, **Propietarios**, **Pagos**, **Solicitudes**, **Servicios**, **Documentos**, **Contratos anteriores**.
  - **Resumen:** tarjeta del contrato vigente (vigencia, alquiler actual, próxima actualización), tarjeta de personas (inquilino, garantes, quién paga) y franja de los últimos 6 períodos con su estado.
  - **Propietarios:** titularidad vigente (FIC-03) con porcentaje, carácter, interlocutor y forma de liquidación; **Cambiar titularidad** abre un `Sheet`.
  - **Pagos:** tabla de períodos y pagos al propietario.
  - **Solicitudes:** la tabla de 5.6 filtrada por la propiedad.
  - **Servicios:** tabla (tipo, prestador, número de cuenta, medidor, quién lo ve); agregar y editar en `Dialog`; desactivar con confirmación.
  - **Documentos:** tabla única (nombre, tipo, persona, quién lo ve, fecha) y **Subir documento** en `Dialog`.
- La ficha comercial (`/propiedades/[id]`) suma un enlace «Ver alquiler» cuando la propiedad está en administración.

### 5.4 Contratos (`/alquileres/contratos`)

- Botón principal **Nuevo contrato**.
- Tabla: Propiedad, Inquilino, Propietario, Fin (con «faltan N días» si son 90 o menos), Estado (`StatusBadge`), Pago del mes (`StatusBadge`) y **Ver**. Se quitan Importe inicial, Importe vigente, Administración y Actualización.
- Filtros: Todos, Vigentes, Por vencer, Sin activar, Finalizados, Con deuda.

### 5.5 Nuevo contrato (`/alquileres/contratos/nuevo`)

Asistente en una tarjeta con indicador de pasos. Se puede volver atrás sin perder datos. Se guarda al final.

1. **Propiedad:** buscador de propiedades (también llega preseleccionada desde la ficha). Muestra la titularidad vigente y propone el propietario contractual. Si no hay titularidad, se carga ahí.
2. **Personas:** inquilino (buscar o **Cargar persona nueva** en línea con nombre, DNI, CUIT, email y teléfono), garantes (cero o más, mismo buscador) y **Quién paga el alquiler** (ver 5.6.1).
3. **Condiciones:** importe y moneda, día de vencimiento (1 a 28), inicio y fin, comisión (propuesta desde la categoría de honorarios del inmueble, FIC-02), método y frecuencia de actualización, primera actualización (propuesta: inicio + frecuencia) y depósito (opcional).

Al confirmar: contrato **Sin activar** y redirección al detalle con `toast.success("Contrato creado")`. El detalle ofrece **Activar contrato**.

### 5.6 Detalle del contrato (`/alquileres/contratos/[id]`)

- **Encabezado fijo:** propiedad (enlace a la ficha de alquiler), inquilino, propietario, `StatusBadge`, alquiler actual, saldo pendiente y próximo vencimiento. Botón principal **Registrar cobro** (sólo vigente). Menú Acciones: Activar (sin activar), Editar (sin activar), Renovar, Ver como inquilino, Ver como propietario y Finalizar contrato (último, en rojo).
- **Finalizar contrato:** `AlertDialog` con fecha efectiva, motivo y el saldo pendiente destacado si existe. Luego pregunta si la propiedad vuelve a publicarse.
- `PageTabs`:

| Pestaña | Contenido | Acciones |
| --- | --- | --- |
| Cuenta | Tabla de períodos: período, concepto, vence, importe, cobrado, saldo, estado | Registrar cobro (`Dialog`). Menú por fila: ver cobros, revertir cobro (`AlertDialog` con motivo), agregar concepto extra |
| Propietario | Tabla de períodos cobrados: cobrado, comisión, gastos, neto, estado del pago | Registrar pago al propietario (`Dialog` con la comisión pactada calculada y editable con motivo). Cancelar con confirmación |
| Condiciones | Tres tarjetas: **Comisión de administración** («5 % del alquiler cobrado»), **Actualización del alquiler** («ICL cada 3 meses», última actualización y alquiler actual) y **Próximo ajuste** (mes; si toca, aviso warning y botón **Aplicar ajuste** con importe sugerido). Debajo, «Ver cambios anteriores» plegado | Editar condiciones (`Sheet`) |
| Personas | Inquilino, garantes y **Quién paga el alquiler**, cada uno con contacto, enlace a la ficha y estado del portal (Sin invitar, Invitación pendiente, Activo) | Agregar garante, Cambiar quién paga, Invitar al portal (con confirmación) |
| Documentos | Tabla única: nombre, tipo, persona, quién lo ve, fecha | Subir documento (`Dialog`: tipo, persona opcional, visibilidad y archivo) |
| Solicitudes | Solicitudes del contrato | Nueva solicitud |
| Historial | Línea de tiempo de todos los eventos (4.2) | — |

#### 5.6.1 Quién paga el alquiler

- `RadioGroup` (o dos botones de selección) con **El inquilino** (por defecto) y **Otra persona**.
- Con «Otra persona», un buscador de personas y, debajo, **Cargar sus datos**: nombre, DNI, CUIT/CUIL (obligatorio y validado, regla FIC-01), teléfono, email y relación (Familiar, Empresa, Garante, Otra).
- **Guardar** queda deshabilitado hasta tener una persona elegida o los datos obligatorios válidos. Hoy «Vincular pagador» se puede presionar sin elegir a nadie; eso es un error a corregir.
- Cambiar quién paga cierra el vínculo anterior sin pedir motivo; el historial guarda fecha y autor.
- Al registrar un cobro se propone la persona que paga y se puede cambiar para ese cobro.

### 5.7 Solicitudes (`/alquileres/solicitudes`)

- Botón principal **Nueva solicitud** (`Sheet`: propiedad, contrato opcional, tipo, prioridad, asunto, primer mensaje y adjuntos), para pedidos que entran por teléfono.
- Tabla: N.º, Asunto, Tipo, Propiedad, Pedido por, Prioridad (`StatusBadge`), Estado (`StatusBadge`), Última actividad y **Ver**. Las que esperan respuesta del equipo van primero, con un punto de color junto al asunto.
- Filtros: estado (por defecto «Abiertas»), tipo, prioridad, propiedad y responsable («Mías»).

### 5.8 Conversación de la solicitud (`/alquileres/solicitudes/[id]`)

Layout de dos columnas en escritorio (`lg:grid-cols-[1fr_280px]`). En móvil, el panel lateral pasa a un `Sheet` que se abre con un botón «Detalles».

- **Encabezado:** N.º y asunto, con `StatusBadge` de tipo, prioridad y estado.
- **Conversación** (columna principal, desplazable, el último mensaje abajo):
  - Mensaje: avatar con iniciales, nombre, rol («Inquilino», «Propietario», nombre del usuario del equipo), hora relativa y texto con saltos de línea.
  - Adjuntos: imágenes y videos en miniatura (abren un visor en `Dialog`); PDF y otros como chip con nombre y tamaño que descarga por ticket.
  - Nota interna: fondo con el token warning tenue, etiqueta «Nota interna · el cliente no la ve».
  - Eventos: línea centrada en `text-xs text-muted-foreground` («Laura pasó la solicitud a En curso»).
  - Separadores por día.
- **Redactor** (abajo, fijo): `Textarea` que crece, **Adjuntar** (varios archivos con vista previa y quitar antes de enviar), `Switch` **Nota interna** y **Enviar** (deshabilitado sin texto ni adjuntos). Ctrl/Cmd + Enter envía.
- **Panel lateral:** Estado y Prioridad (`NativeSelect`, guardan al cambiar), Propiedad y contrato (enlaces), Pedido por, Responsable, Proveedor o técnico (nombre y teléfono), Costo y quién lo paga, y **Archivos de la solicitud** (todos juntos). Botón **Marcar como resuelta** al pie.
- Actualización: se revalida al enviar y cada 30 segundos con la pestaña visible (mismo criterio que la campana de notificaciones).

### 5.9 Portal del inquilino y del propietario

`src/components/rentals/portal-inquiries.tsx` pasa a mostrar sus solicitudes con la misma conversación, sin notas internas ni panel lateral, con adjuntos y el formulario de nueva solicitud.

### 5.10 Personas (`/clientes`)

Sin rediseño completo en esta entrega. Cambios:

- En la ficha, una sola lista de contratos: se elimina el bloque duplicado «Vínculos con contratos» y el selector «Contrato del inmueble».
- Saldo del inquilino y pagos del propietario en la pestaña Contratos.
- Corregir errores encontrados en la prueba de flujos:
  - el alta borra nombre, email y teléfono si falla la validación de roles;
  - guardar con «Transferencia» incompleta falla sin mensaje;
  - después de invitar al portal no se muestra «Invitación pendiente»;
  - el diálogo de alta queda abierto tras guardar.

---

## 6. Etapas

Cada etapa se puede publicar por separado. Backend y panel de una misma etapa se publican juntos.

### Etapa 0 · Base de UI

- [x] Ajustes del design system de 2.2: `--destructive`, tokens de estado, `StatusBadge`, `PageTabs`, `Toaster` y `NativeSelect` como único selector.
- [x] Subnavegación de Alquileres y nuevo menú lateral (sección 3).

**Listo cuando:** `npm run lint` y `npm run build` pasan; los estados se ven bien en claro y oscuro; la subnavegación funciona con teclado y en móvil.

### Etapa 1 · Propiedades y contratos encadenados

- [x] Backend 4.1, 4.2 y 4.3 (incluido el worker de cargos y la migración de `managed`).
- [x] Pantallas 5.2, 5.3, 5.4, 5.5 y 5.6, con redirección de `/pagadores`.
- [x] Confirmaciones en finalizar, revertir cobro, cancelar pago al propietario e invitar al portal.

**Listo cuando:** se recorre de punta a punta, con el admin y con un vendedor, el caso «propiedad publicada → contrato desde la ficha → activación → cargo creado solo → cobro parcial de otra persona → cobro total → pago al propietario → renovación». Además, «Propiedades en administración» muestra todas las propiedades con contrato.

### Etapa 2 · Solicitudes

- [x] Backend 4.4 con migración de mantenimiento y consultas.
- [x] Pantallas 5.7, 5.8 y 5.9, y redirecciones.

**Listo cuando:** un inquilino crea una solicitud con foto desde el portal; el equipo la ve marcada «esperando respuesta», agrega una nota interna (el inquilino no la ve), responde con un PDF y la resuelve; el inquilino ve el hilo y recibe el aviso. Las solicitudes y consultas anteriores aparecen migradas con su historial.

### Etapa 3 · Panel

- [x] Backend 4.5.
- [x] Pantalla 5.1.

**Listo cuando:** con datos de dos inmobiliarias, cada indicador y cada fila coinciden con un recuento manual, y ninguna inmobiliaria ve datos de la otra.

---

### Verificación local del 26/11/2026

La API y el panel se probaron con las inmobiliarias `demo-a` y `demo-b`. El recuento independiente de propiedades con contrato, cargos, pagos y solicitudes coincidió con los indicadores del panel, los cuatro conteos próximos y cada elemento de la lista de atención.

| Inmobiliaria | Rol | Alquiladas / administradas | Elementos para atender |
| --- | --- | --- | --- |
| Demo A | Administrador | 1 / 3 | 5 |
| Demo A | Vendedor | 1 / 2 | 3 |
| Demo B | Administrador | 1 / 2 | 5 |
| Demo B | Vendedor | 1 / 2 | 5 |

- PostgreSQL conservó los identificadores de las 9 solicitudes históricas y la asociación y fecha de los 8 eventos de mantenimiento.
- Las pruebas de integración recorrieron la contratación, la emisión idempotente del cargo, el cobro parcial con otro pagador, el pago al propietario, la finalización con saldo, la republicación y la renovación con inicio futuro. También comprobaron el aislamiento entre inmobiliarias y entre vendedores de la misma inmobiliaria.
- La prueba del portal cargó una imagen, recibió la respuesta con PDF, verificó su descarga por ticket y comprobó la privacidad de la nota interna. Un pedido registrado por teléfono quedó visible para la persona del contrato que lo hizo.
- En Chrome se abrieron las pantallas con ambos roles, 375 y 1280 px y temas claro y oscuro. Se verificaron las pestañas de propiedad y contrato, la navegación con teclado y el retorno del foco al cerrar el diálogo de cobro.
- La entrega de correo en una casilla real y el cotejo individual con los 33 hallazgos del informe externo siguen pendientes. Los conteos de esta tabla corresponden a los datos de demostración al momento de la prueba.

## 7. Pruebas

- **Backend:** Vitest con PostgreSQL de prueba (`npm run test:prepare` y `npm test` en `back/`). Cada ruta nueva o modificada se prueba con dos inmobiliarias, con admin, vendedor (propio y ajeno), community y portal. Casos mínimos:
  - worker de cargos idempotente (correrlo dos veces el mismo día);
  - activación con inicio futuro;
  - finalizar con saldo;
  - pagador con CUIT inválido rechazado;
  - el portal nunca recibe mensajes internos;
  - la migración de solicitudes conserva IDs y orden.
- **Panel:** `npm run lint` y `npm run build`. Recorrido manual por etapa en escritorio (1280 px) y móvil (375 px), en claro y oscuro, con teclado.
- **Regresión:** los 33 problemas registrados en la prueba de flujos del 26/11/2026 (sección «Pruebas de flujo» del informe) se revisan uno por uno. Cada uno queda corregido o documentado como fuera de alcance.

## 8. Datos y despliegue

- La base local tiene datos de prueba creados durante el análisis, con el prefijo «PRUEBA»: tres clientes, una propiedad, un contrato finalizado y un pedido de mantenimiento. Además, la consulta del seed «Consulta de alquiler demo A» quedó respondida y en estado «En gestión». El seed no los borra.
- Orden de despliegue por etapa: migraciones, backend y luego panel. Los cargos mensuales se emiten para todas las inmobiliarias, sin variable que los active (diciembre de 2026).
- Antes de la Etapa 2, respaldar `maintenance_requests`, `maintenance_events` y `rental_inquiries`.

## 9. Fuera de alcance

- Cobros bancarios, facturas o transferencias reales al propietario. Cada cobro genera un recibo en PDF, que no es un comprobante fiscal (diciembre de 2026).
- Cargos automáticos de servicios o expensas a partir de facturas.
- Índices de actualización consultados en línea (ICL, IPC): el importe sugerido se sigue confirmando a mano.
- Rediseño completo de la ficha de persona y de Archivos.
