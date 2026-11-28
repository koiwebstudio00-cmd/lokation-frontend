# Alquileres · Plan 2: identidad visual, Pagos, Solicitudes y Personas

Continúa `PLAN_UX_ALQUILERES.md` (etapas 0 a 5, terminadas). Sigue valiendo todo lo
de ese plan: solo shadcn/ui instalado con el CLI, layout de la sección 4 (360, 390,
768 y 1280 px, claro y oscuro), registro de actividad de la sección 8, tenant_id y
RLS, textos en rioplatense, importes «ARS 420.000,00» y fechas dd/mm/aaaa.

Origen: revisión del 28/11/2026 sobre el módulo ya simplificado.

## 1. Diagnóstico

1. **Concordancia con el resto de la plataforma.** Inicio, Consultas y Propiedades
   usan tarjetas de indicadores con ícono, estados con color (azul, ámbar, verde,
   rojo) y tablas con más aire. Alquileres usa tarjetas grises sin ícono ni gráfico
   y columnas apretadas: se siente otro producto.
2. **Elementos de más.** El botón «Acciones» del Resumen y de Personas, la tarjeta
   «Próximos 30 días» y la columna «Pago del mes» en Contratos no ayudan a decidir
   ni a actuar.
3. **Pagos.** «Recibidos» y «Por cobrar» son la misma plata vista en dos momentos
   (lo que entra a la inmobiliaria) y están separadas. Los filtros no se entienden,
   falta buscar por DNI y por rango de fechas, y el detalle se abre en un panel
   lateral que no muestra el comprobante.
4. **Solicitudes.** Hoy es una tabla con número correlativo. En la práctica es una
   bandeja de conversaciones con inquilinos que esperan respuesta rápida.
5. **Personas.** La columna Contacto muestra «Sin teléfono»; no hay acciones por
   fila, notas internas ni borrado.
6. **Borrado.** No hay una regla única de quién borra qué ni de cuándo un borrado es
   lógico o físico.

## 2. Reglas transversales

### 2.1 Identidad visual

- **Tarjetas de indicadores** como las de Inicio y Consultas: `Card` con ícono de
  lucide en un fondo suave del color del indicador, número grande y una línea de
  contexto. Cada tarjeta lleva a la lista filtrada.
- **Colores por estado** como tokens en `globals.css` (`:root` y `.dark`), usados
  en `Badge` (variantes con cva en el archivo generado) y en gráficos:
  - Cobrado o vigente: verde.
  - Pendiente o borrador: ámbar.
  - Vencido o rescindido: rojo.
  - En curso o nueva: azul.
  - Finalizado, revertido o eliminado: gris.
- **Gráficos** con `chart` de shadcn (Recharts), los colores de arriba y leyenda.
- **Tablas:** anchos de columna fijos para importes y fechas, importes alineados a
  la derecha con un espacio claro antes de la columna siguiente y celdas con más
  aire. Mismo alto de fila y mismos encabezados que Propiedades y Consultas.
- **Filtros** con el patrón de Consultas: búsqueda ancha y selects con etiqueta
  visible. En celular, un botón «Filtros» que abre un `drawer`.
- **Fuera:** «Acciones» en los encabezados del Resumen y de Personas. «Exportar
  CSV» queda en el menú de la tabla (ícono de descarga), no como botón suelto.

### 2.2 Borrado lógico y físico

| Rol | Borrado lógico (a «Eliminados») | Borrado físico (definitivo) |
|---|---|---|
| Super admin | Sí | Sí |
| Admin (Dirección) | Sí | Sí |
| Vendedor | Sí, sobre lo que puede editar | No |
| Community | No | No |

- **Lógico:** marca `deleted_at` y `deleted_by_id`; desaparece de las listas y
  queda en la vista «Eliminados», desde donde se puede restaurar.
- **Físico:** solo desde «Eliminados» y solo sobre algo ya eliminado lógicamente.
- **Siempre** se pide confirmación con `AlertDialog`. El físico además pide escribir
  el nombre o código del elemento.
- **Siempre** queda en el registro de actividad: quién, qué (con los datos
  enmascarados de la sección 8) y cuándo. El registro no se borra con el físico.
- **Lo financiero nunca se borra:** cobros, pagos a propietarios y cargos se
  revierten o anulan. Un contrato con cobros no se puede borrar físicamente.
- **Persona:** no se puede eliminar si tiene contratos vigentes o borradores.
  «Suprimir datos» (ya existente) sigue siendo la vía para anonimizar.
- **Backend:** el permiso se valida en la API y en la base. `app_rt` no tiene
  `DELETE` sobre las tablas del módulo. El borrado definitivo corre por una
  función de la base que exige `ctx_rol()` admin o super_admin, por ejemplo
  `rental_contract_purge()`. La interfaz solo oculta los botones.

## 3. Pantallas

### 3.1 Resumen (`/alquileres`)

- Sin «Acciones». Queda el botón principal «Registrar cobro» y «Nuevo alquiler».
- **Fila de indicadores**, cada uno con ícono y color:
  - Contratos vigentes.
  - Cobrado en el mes, con barra contra lo esperado.
  - Por cobrar, con la cantidad de vencidos en rojo.
  - Solicitudes abiertas, con las que esperan respuesta.
- **Cobranza de los últimos 6 meses:** barras apiladas de cobrado y pendiente.
- **Estado de la cartera:** anillo con vigentes, por vencer (90 días), borradores
  y rescindidos del año.
- **«Para hacer»** reemplaza a «Próximos 30 días». Es una lista con una acción
  concreta por renglón, ordenada por fecha:
  - Cobro vencido → «Cobrar».
  - Ajuste que corresponde aplicar → «Aplicar ajuste».
  - Contrato que vence en 60 días → «Renovar» o «Finalizar».
  - Pago al propietario pendiente → «Pagar».
  - Solicitud que espera respuesta hace más de 24 h → «Responder».
- **Solicitudes recientes:** las 5 últimas con su tipo en color.

### 3.2 Contratos (`/alquileres/contratos`)

- Columnas: Propiedad (con dirección debajo), Inquilino, Propietario, Alquiler,
  Vigencia, Estado y acciones.
- Sin «Pago del mes» ni su filtro.
- Más aire entre «Alquiler» y «Vigencia»: anchos fijos, importe a la derecha y
  vigencia en una línea («01/01/2026 → 31/12/2027»), con «vence en N días» debajo
  si faltan menos de 90.
- Las pestañas de estado usan los colores de 2.1 en el contador.

### 3.3 Pagos (`/alquileres/pagos`)

**Pestañas**

- **Recibidos:** todo lo que entra a la inmobiliaria. Cada fila es un cobro
  registrado o un cargo con saldo. Filtro de estado:
  - Cobrado.
  - Parcial.
  - Pendiente (no vencido).
  - Vencido.
  - Revertido.

  Por defecto se muestran todos menos los revertidos.
- **Realizados:** pagos a propietarios (liquidaciones), con estado Pendiente,
  Pagado o Anulado.

**Filtros (las dos pestañas)**

- Búsqueda por inquilino, propietario, propiedad o DNI (también CUIT). El DNI se
  busca solo con dígitos completos y no se muestra en la lista.
- Fecha desde y hasta (`Calendar` en modo rango dentro de un `Popover`).
- Medio de pago.

**Columnas de Recibidos**

- Fecha, Inquilino, Propiedad, Períodos, Medio, Importe, Comprobante y Estado.
- Importe con ancho fijo a la derecha y separado de Comprobante.
- Comprobante como ícono: clip si hay, «Adjuntar» si no.

**Detalle del cobro**

Un `Dialog` centrado en escritorio y un `drawer` en celular (ResponsiveDialog).

- **Encabezado:** importe y moneda grandes, estado y fecha.
- **Datos:** medio de pago, referencia, quién pagó, quién lo registró y cuándo.
- **Desglose:** cada período y concepto con su importe.
- **Comprobante:**
  - Si es imagen, vista previa; si es PDF, primera página embebida.
  - «Descargar» y «Reemplazar».
  - Si no hay, «Adjuntar comprobante».
- **Alquiler:** propiedad e inquilino, con enlace a la ficha.
- **Acciones:** «Ver contrato», «Editar cobro» y «Revertir cobro» (con motivo).

**Editar cobro**

- Se pueden cambiar la fecha, el medio, la referencia, la nota y quién pagó.
- El importe y los períodos no se editan: para eso se revierte y se registra de
  nuevo, así el saldo de cada cargo no cambia por detrás.
- Cada edición queda en la actividad como antes → después.
- No se puede editar un cobro revertido ni uno incluido en un pago al propietario
  ya pagado.

### 3.4 Solicitudes (`/alquileres/solicitudes`)

Bandeja de conversaciones, con la misma estructura que el detalle de Consultas.

**Código único**

- Formato `TIPO-AAMM-NNNN`, por ejemplo `MAN-2611-0004`.
  - Tipos: CON (consulta), MAN (mantenimiento), REC (reclamo), OTR (otro).
  - AAMM es el mes de creación y NNNN el correlativo de la inmobiliaria.
- Es único por inmobiliaria y lo genera un trigger. Las solicitudes existentes
  conservan su id y reciben el código a partir de su número y fecha.
- Se muestra al inquilino en el portal y en los correos.

**Escritorio: tres columnas**

1. **Bandeja**, a la izquierda (360 px):
   - Búsqueda por código o inquilino.
   - Pestañas Abiertas, Esperan respuesta, Resueltas y Canceladas.
   - Filtros de tipo, prioridad y responsable.
   - Cada renglón muestra avatar con iniciales, inquilino, código, tipo en color,
     el último mensaje, la hora y un punto si hay mensajes sin leer.
2. **Chat**, al centro:
   - Burbujas con la del inquilino a la izquierda y las del equipo a la derecha.
   - Los cambios de estado aparecen como avisos centrados.
   - Separadores por día.
   - Imágenes y videos se ven en el hilo; los audios con reproductor.
   - Las notas internas en otro color y con candado; el inquilino no las ve.
3. **Panel**, a la derecha (340 px), en secciones:
   - **Inquilino:** nombre, teléfono, email y enlace a su ficha.
   - **Propietario:** nombre, teléfono y email.
   - **Solicitud:** código, tipo, fecha, estado, prioridad y responsable
     (editables).
   - **Otras solicitudes de esta persona:** cantidad, con enlace a la bandeja
     filtrada por persona.
   - **Archivos:** cuadrícula de lo que envió el inquilino, que se abre en un
     visor.

**Celular**

- Bandeja a pantalla completa. Al tocar una solicitud, el chat ocupa la pantalla.
- El panel se abre desde el encabezado del chat en un `drawer`.

**Entrada de mensajes** (en el panel y en el portal del inquilino)

- Campo de texto.
- Botón de clip que abre un menú con Fotos y videos, Documento y Audio, con el
  estilo de la referencia (íconos de color en una grilla dentro de un `Popover`).
- Micrófono que reemplaza a «Enviar» cuando el campo está vacío. Graba en el
  navegador con MediaRecorder, muestra el tiempo y deja cancelar.
- En el panel, un selector «Respuesta» o «Nota interna».

**Archivos**

- Imágenes JPG, PNG, WebP y HEIC: 10 MB.
- PDF: 10 MB.
- Audio WebM, OGG, M4A y MP3: 16 MB.
- Video MP4, MOV y WebM: 50 MB.
- Se guardan en el almacenamiento privado; el tipo se valida por contenido.

**Otros**

- **No leídos:** se marca por usuario al abrir la solicitud.
- **Actualización:** consulta cada 10 s mientras el chat está abierto, sin
  websockets.
- **Alta desde el equipo:** se conserva «Nueva solicitud» para cargar un pedido
  que llegó por teléfono, a nombre del inquilino.

### 3.5 Personas (`/alquileres/personas`)

- Sin «Acciones» en el encabezado.
- **Contacto:** solo lo que hay (teléfono o email). Si no hay nada, la celda queda
  vacía.
- **Portal:** estado en color (Activo, Invitado, Sin invitar, Desactivado).
- **Acciones por fila** (`DropdownMenu`):
  - «Ver detalle»: ficha de la persona.
  - «Editar».
  - «Activar acceso al portal» o «Desactivar acceso al portal».
  - «Eliminar» (lógico, con confirmación).
- **Ficha de la persona** (`/alquileres/personas/[id]`), reordenada en pestañas:
  - **Datos:** personales (DNI y CUIT solo para quien puede verlos) y de contacto.
  - **Contratos:** los activos primero.
  - **Pagos:** recibidos de ella como inquilina y realizados a ella como
    propietaria.
  - **Notas:** notas internas con autor y fecha; cada alta, edición o borrado
    queda en la actividad.
  - **Portal**.
  - **Actividad**.
- La pestaña «Eliminadas» solo se ve para Admin.

## 4. Backend

1. **Borrado:**
   - Columnas `deleted_at` y `deleted_by_id` donde falten (personas,
     solicitudes).
   - Políticas RLS de `DELETE` solo para admin y super_admin.
   - Endpoints `POST …/restore` y `DELETE …?permanent=1`.
   - Pruebas con dos inmobiliarias y los cuatro roles.
2. **Pagos:**
   - `GET /rental-payments` unificado (cobros y cargos con saldo), con búsqueda
     por DNI o CUIT, rango de fechas, medio y estado.
   - `PATCH /rental-payment-batches/:id` para editar fecha, medio, referencia,
     nota y pagador, con registro antes → después.
3. **Solicitudes:**
   - Columna `code` única por inmobiliaria, generada por trigger y completada
     para las existentes sin cambiar ids.
   - Tabla `rental_request_reads` para los no leídos.
   - Tipos de archivo y límites nuevos.
   - Filtro por persona.
4. **Personas:**
   - Tabla `rental_person_notes`, con RLS y actividad.
   - Columna de contacto sin textos de relleno.
5. **Resumen:** indicadores nuevos y la lista «Para hacer».

## 5. Etapas

Cada etapa se prueba en celular (360 y 390 px), tableta (768) y escritorio (1280),
en claro y oscuro, como Admin y como Vendedor. Las que cambian permisos se prueban
también como Community, desde el portal y con dos inmobiliarias. Cada etapa
termina con commits por tema en `dev` y un resumen.

- **Etapa 6 · Base visual y borrado:**
  - Tokens de color y variantes de `Badge`.
  - Tarjeta de indicador y estilo de tablas y filtros.
  - Regla de borrado en backend y la vista «Eliminados» de contratos.
- **Etapa 7 · Resumen y Contratos:** sección 3.1 y sección 3.2.
- **Etapa 8 · Pagos:** sección 3.3, con la edición de cobros.
- **Etapa 9 · Personas:** sección 3.5, con las notas y el borrado de personas.
- **Etapa 10 · Solicitudes:** sección 3.4, en el panel y en el portal del
  inquilino.

## 6. Decisiones

Tomadas el 28/11/2026:

1. **Formato del código:** `TIPO-AAMM-NNNN`.
2. **Qué se edita de un cobro:** fecha, medio, referencia, nota y pagador. El
   importe y los períodos se corrigen revirtiendo.
3. **Alcance de la regla de borrado:** este plan la aplica a Alquileres. El resto
   de la plataforma (Propiedades, Consultas, Clientes, Archivos) queda para un
   plan aparte.
4. **Archivos en solicitudes:** los límites de la sección 3.4.
