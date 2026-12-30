# Cubiko · Plan de simplificación de Alquileres (UI y UX)

**27 de noviembre de 2026 · panel (`app-dashboard`) y API (`backend`)**

Este plan reorganiza el módulo Alquileres alrededor de cinco preguntas que se hace quien lo usa todos los días:

1. **¿Cómo está la cartera hoy?** → Resumen.
2. **¿Qué alquileres tengo y en qué estado están?** → Contratos.
3. **¿Quién pagó, cuánto y con qué comprobante?** → Pagos.
4. **¿Qué consultas, mantenimientos y reclamos están abiertos?** → Solicitudes.
5. **¿Quiénes son mis inquilinos y propietarios?** → Personas.

Este documento es la única referencia del módulo para esta etapa. No depende de planes anteriores.

---

## 1. Diagnóstico del módulo actual

Revisión del código en `dev` (panel `3f426b2`, backend `29e26a5`).

### 1.1 Organización de la información

| Problema | Dónde | Efecto |
| --- | --- | --- |
| La propiedad y el contrato tienen fichas separadas de 7 pestañas cada una que repiten pagos, solicitudes, documentos e historial. | `alquileres/propiedades/[id]` y `alquileres/contratos/[id]` | El usuario no sabe en cuál buscar. Hay dos lugares para registrar lo mismo. |
| El listado principal es de **propiedades**, pero el trabajo diario es sobre **contratos**. | `alquileres/propiedades` | Hay que entrar a una propiedad para llegar al contrato. |
| El resumen del contrato es un párrafo con importe, inquilino, propietario, garantes, pagador y ajuste separados por puntos. | Ficha de propiedad, pestaña Resumen | Datos clave difíciles de leer. |
| Estados de contrato limitados: `borrador`, `vigente`, `finalizado`. No hay **rescindido** ni **eliminado**. | `RentalContractStatus` en `schema.prisma` | Una rescisión queda igual que un contrato cumplido. Un borrador cargado por error no se puede borrar. |
| No hay listado de **pagos recibidos**: solo cargos por cobrar (`/alquileres/cobros`). | `cobros/page.tsx` | No se puede responder «¿qué cobramos este mes?» ni encontrar un comprobante. |
| No existen comprobantes de pago. Solo un tipo de documento «comprobante» suelto en el contrato. | `RentalPayment`, `documents.ts` | No hay respaldo de cada cobro. |
| «Personas» abre `/clientes?role=alquiler`, que sale del módulo y mezcla compradores y contactos. | `rental-navigation.ts` | Se pierde el contexto de alquileres. |
| Las mismas secciones aparecen en el menú lateral y en una barra de pestañas superior. | `app-nav.tsx` + `RentalsNav` | Ruido visual y dos formas de navegar a lo mismo. |

### 1.2 Flujo de carga

| Problema | Dónde |
| --- | --- |
| **Registrar cobro** obliga a escribir importe, fecha y medio (texto libre). El primer campo es «Cambiar quién pagó este cobro», que es la excepción. Solo cobra un período por vez. | `PaymentForm` en `charges.tsx`, `cobrar.tsx` |
| **Nuevo contrato** exige que la propiedad ya exista. No tiene paso de revisión ni opción de guardar como borrador. | `nuevo-contrato.tsx` |
| «Quién paga el alquiler» es un formulario siempre abierto dentro de la pestaña Personas. | `PagadorContrato` en `pagador.tsx` |
| El encabezado del contrato muestra hasta cuatro botones. | `contratos/[id]/page.tsx` |
| Formularios con `Label` + `Input` sueltos y mensajes de éxito fijos en la página (`state.success`). | `charges.tsx`, `financials.tsx`, `documents.tsx`, `service-account-form.tsx` |

### 1.3 Componentes

| Problema | Dónde |
| --- | --- |
| Componentes propios dentro de `src/components/ui` que no son de shadcn: `page-tabs.tsx`, `status-badge.tsx`, `select-radix.tsx`. | `src/components/ui` |
| Componentes del módulo que reimplementan patrones de shadcn: `Listado` (tabla y tarjetas), `Paginas` (paginación), `DialogoOperacion` (diálogo genérico), `RentalOptionPicker` (buscador). | `src/components/rentals` |
| Diálogos largos (`max-h-[90dvh] overflow-y-auto`) que en el celular quedan apretados y con el botón de guardar fuera de vista. | `cobrar.tsx`, `dialogo-operacion.tsx` |
| Tablas que en móvil se convierten en tarjetas con todas las columnas apiladas, una debajo de la otra. | `listado.tsx` |

---

## 2. Principios

1. **El contrato es el centro.** Cada alquiler tiene **una sola ficha** con propiedad, personas, pagos, solicitudes y documentos.
2. **Una acción principal por pantalla.** Título, una línea de contexto, un botón principal y un menú «Acciones».
3. **Lo frecuente, en dos toques.** Registrar cobro y Nuevo alquiler se abren desde Resumen, Contratos, la ficha y Pagos.
4. **Precargar lo que el sistema ya sabe.** Saldo, fecha de hoy, pagador habitual, comisión de la categoría, propietario de la titularidad vigente.
5. **Ver primero, editar después.** Datos en tarjetas de lectura; editar abre un panel lateral o un diálogo.
6. **Un solo menú.** Las secciones viven en el menú lateral. Se quita la barra superior duplicada.
7. **Solo shadcn/ui** instalado con su CLI (sección 3).
8. **Diseñado para celular y escritorio a la vez** (sección 4). Ninguna pantalla se da por terminada sin revisarla en los dos.

---

## 3. Componentes: solo shadcn/ui con el instalador nativo

### 3.1 Regla

- Todo componente de interfaz se instala con `npx shadcn@latest add <componente>` y queda en `src/components/ui`. No se escriben componentes de UI propios ni se agregan otras librerías de componentes.
- Las dependencias que instala el CLI junto con un componente (por ejemplo `recharts` con `chart`, `react-day-picker` con `calendar`, `vaul` con `drawer`, `cmdk` con `command`) son parte del componente y se aceptan.
- Los componentes de `src/components/rentals` solo **componen** piezas de `ui/` con datos y acciones del módulo. No definen estilos de base propios.
- Personalización permitida, tal como la propone shadcn: agregar **variantes** con `cva` dentro del archivo generado (por ejemplo, tonos de estado en `badge.tsx`) y tokens en `src/app/globals.css` con valor para `:root` y `.dark`. Se documenta cada cambio en un comentario al inicio del archivo.
- Íconos solo de `lucide-react` (configurado en `components.json`). Toasts solo con `sonner`.

### 3.2 Instalación

Ya instalados y se conservan: `alert-dialog`, `avatar`, `badge`, `breadcrumb`, `button`, `card`, `checkbox`, `collapsible`, `dialog`, `dropdown-menu`, `field`, `input`, `label`, `native-select`, `progress`, `separator`, `sheet`, `sidebar`, `skeleton`, `sonner`, `switch`, `table`, `textarea`, `tooltip`.

A instalar:

```bash
npx shadcn@latest add tabs toggle-group command popover drawer calendar \
  chart pagination empty item input-group radio-group scroll-area spinner
```

| Componente | Uso en el módulo |
| --- | --- |
| `tabs` | Pestañas de la ficha del contrato y de la ficha de persona. |
| `toggle-group` | Filtros de estado como grupo de botones (Contratos, Pagos, Personas, Solicitudes). |
| `command` + `popover` | Buscador de propiedades, personas y contratos (patrón Combobox). En móvil, `command` dentro de `drawer`. |
| `drawer` | Formularios y buscadores en celular (patrón «diálogo responsive»). |
| `calendar` + `popover` | Selector de fechas (patrón Date Picker). |
| `chart` | Gráfico de cobros de los últimos 6 meses. |
| `pagination` | Paginación del servidor en todas las tablas. |
| `empty` | Estados vacíos. |
| `item` | Filas de listas cortas en tarjetas (cobros por realizar en móvil, personas del contrato, datos de lectura). |
| `input-group` | Búsqueda con ícono, importes con prefijo de moneda. |
| `radio-group` | «Quién paga», «Quién rescinde», medio de pago en móvil. |
| `scroll-area` | Pestañas y grupos de filtros con desplazamiento horizontal en móvil. |
| `spinner` | Estado de envío en botones. |

### 3.3 Reemplazos

| Hoy | Pasa a |
| --- | --- |
| `ui/page-tabs.tsx` | `tabs` (con `TabsList` dentro de `scroll-area` en móvil). Se elimina cuando no queden usos fuera del módulo. |
| `ui/status-badge.tsx` y `rentals/estado.tsx` | `badge` con variantes `success`, `warning`, `info` agregadas en `badge.tsx`, más las existentes `secondary` y `destructive`. Un solo mapa de estado → variante en `src/lib/rental-labels.ts`. |
| `ui/select-radix.tsx` | `select` (ya instalado) o `native-select`. Se elimina cuando no queden usos. |
| `rentals/listado.tsx` (`Listado`, `Paginas`, `Ver`) | `table` + `pagination` + `empty`, con la versión móvil descrita en 4.3. |
| `rentals/dialogo-operacion.tsx` | `dialog` en escritorio y `drawer` en móvil, con el hook `useIsMobile` que ya existe (`src/hooks/use-mobile.ts`). |
| `rentals/option-picker.tsx` | Combobox con `command` + `popover` (escritorio) o `drawer` (móvil). |
| `Input type="date"` | Date Picker con `calendar` + `popover`. |
| Filtros con `NativeSelect` + botón «Filtrar» | `toggle-group` para el estado (se aplica al tocar) y `native-select` para filtros secundarios, que se aplican al cambiar. |

`password-input.tsx` y otros componentes fuera de Alquileres no se tocan en este plan.

---

## 4. Layout para celular y escritorio

### 4.1 Puntos de corte

| Ancho | Nombre | Comportamiento general |
| --- | --- | --- |
| < 768 px | Celular | Una columna. Menú lateral como cajón. Tablas como listas de `item`. Formularios en `drawer`. Acción principal fija abajo. |
| 768–1023 px | Tableta | Dos columnas donde haga falta. Tablas con columnas reducidas. Formularios en `sheet` lateral. |
| ≥ 1024 px | Escritorio | Grillas de 2 a 4 columnas. Tablas completas. Formularios cortos en `dialog`, largos en `sheet`. |

Se usan los prefijos de Tailwind `md:` (768) y `lg:` (1024). Ancho máximo del contenido: el que ya da el layout del panel.

### 4.2 Reglas comunes

- **Encabezado de página.** Celular: título y descripción arriba, el botón principal pasa a una barra fija inferior (`fixed inset-x-0 bottom-0`, con `pb-[env(safe-area-inset-bottom)]`) y el menú «Acciones» queda como ícono junto al título. Escritorio: título a la izquierda, botón principal y «Acciones» a la derecha.
- **Filtros.** Celular: el `toggle-group` de estado en una fila con `scroll-area` horizontal; búsqueda debajo a todo el ancho; los filtros secundarios en un `drawer` abierto por un botón «Filtros (n)». Escritorio: todo en una fila.
- **Pestañas.** `TabsList` dentro de `scroll-area` horizontal en celular, sin cortar textos.
- **Formularios.** Celular: `drawer` desde abajo con el botón de guardar fijo al pie del drawer. Escritorio: `dialog` (hasta 6 campos) o `sheet` a la derecha (`sm:max-w-lg`). Campos en una columna en celular y en `md:grid-cols-2` en escritorio.
- **Objetivos táctiles** de al menos 44 px en celular (`h-11` en botones e ítems interactivos).
- **Importes** alineados a la derecha en tablas y con `tabular-nums`.
- **Sin desbordes horizontales** de página en 360 px: los textos largos se cortan con `truncate` o hacen salto de línea.

### 4.3 Tablas

- **Escritorio (`md:` en adelante):** `table` dentro de `card`, fila completa clicable, última columna con menú de acciones (`dropdown-menu`).
- **Celular:** cada registro es un `item` con: título (propiedad o persona), una línea secundaria (inquilino, período), y a la derecha el importe o el `badge` de estado. Tocar abre la ficha. Máximo tres datos por ítem; el resto está en la ficha.
- Paginación con `pagination` abajo, en celular solo «Anterior» y «Siguiente».
- Carga con `skeleton` con la misma forma que la tabla o la lista.

---

## 5. Navegación

### 5.1 Menú lateral → grupo «Alquileres»

| Ítem | Ruta | Contenido |
| --- | --- | --- |
| **Resumen** | `/alquileres` | Estado de la cartera y acciones rápidas. |
| **Contratos** | `/alquileres/contratos` | Tabla de alquileres con filtro de estado. Ficha en `/alquileres/contratos/[id]`. |
| **Pagos** | `/alquileres/pagos` | Pagos recibidos y comprobantes. Vistas: Recibidos, Por cobrar y A propietarios. |
| **Solicitudes** | `/alquileres/solicitudes` | Consultas, mantenimientos y reclamos. Contador de las que esperan respuesta. |
| **Personas** | `/alquileres/personas` | Inquilinos, propietarios y garantes. Ficha en `/alquileres/personas/[id]`. |

Se elimina `RentalsNav` de los dos `layout.tsx` de `/alquileres`.

### 5.2 Redirecciones (en `next.config.ts`)

| Desde | Hacia |
| --- | --- |
| `/alquileres/propiedades` | `/alquileres/contratos` |
| `/alquileres/propiedades/:id` | Página puente: si la propiedad tiene contrato vigente o por comenzar, abre su ficha; si no, `/alquileres/contratos?propiedad=:id` |
| `/alquileres/cobros` | `/alquileres/pagos?vista=por-cobrar` |
| `/alquileres/personas` y `/alquileres/personas/:id` (hoy redirigen a `/clientes`) | Pasan a ser las pantallas nuevas |

En la ficha comercial (`/propiedades/[id]`), «Ver alquiler» abre el contrato vigente.

---

## 6. Pantallas

### 6.1 Resumen (`/alquileres`)

**Encabezado:** «Resumen de alquileres» · «Estado al dd/mm/aaaa». Botón principal **Registrar cobro**; secundario **Nuevo alquiler**.

**Indicadores** (`card`, clicables, cada uno abre el listado filtrado):

| Tarjeta | Dato principal | Línea secundaria | Abre |
| --- | --- | --- | --- |
| Alquileres vigentes | `12` | «de 15 propiedades · 80 % ocupado» | Contratos, filtro Vigentes |
| Cobrado en el mes | `ARS 4.200.000` | `progress` + «de ARS 5.100.000» (una línea por moneda) | Pagos, Recibidos, mes actual |
| Por cobrar | `ARS 900.000` | «3 vencidos · 5 vencen en 7 días» | Pagos, Por cobrar |
| Solicitudes activas | `4` | «1 urgente · 2 esperan respuesta» | Solicitudes, Abiertas |

**Bloques:**

- **Cobros por realizar:** inquilino, propiedad, período, vence, saldo, estado y botón **Cobrar**. Vencidos primero. Hasta 8 y «Ver todos».
- **Solicitudes activas:** tipo (Consulta, Mantenimiento, Reclamo), asunto, propiedad, prioridad, estado y antigüedad. Hasta 5 y «Ver todas».
- **Cobros de los últimos 6 meses:** `chart` de barras esperado vs. cobrado, y debajo los totales del mes por medio de pago.
- **Próximos 30 días:** contratos que terminan, ajustes a aplicar y renovaciones a 90 días, con conteo y enlace.

**Layout:**

- Celular: indicadores en grilla de 2×2 con números en `text-xl`; luego Cobros por realizar, Solicitudes activas, Próximos 30 días y el gráfico al final. «Registrar cobro» fijo abajo; «Nuevo alquiler» en el menú del encabezado.
- Escritorio: indicadores en `lg:grid-cols-4`; debajo `lg:grid-cols-[2fr_1fr]` con Cobros y Solicitudes a la izquierda, gráfico y Próximos 30 días a la derecha.

**Vacío:** sin contratos, un solo `empty` «Todavía no cargaste alquileres» con **Nuevo alquiler**.

**Vendedor:** los mismos bloques limitados a los inmuebles que cargó.

### 6.2 Contratos (`/alquileres/contratos`)

**Encabezado:** «Alquileres» · «N contratos». Botón principal **Nuevo alquiler**. Acciones: Exportar CSV.

**Filtro de estado** (`toggle-group`, con conteo en cada opción):

| Opción | Incluye | Variante de `badge` |
| --- | --- | --- |
| **Vigentes** (por defecto) | Vigentes y por comenzar | `success` (por comenzar: `info`, «Comienza dd/mm/aaaa») |
| **Borradores** | Cargados sin activar | `secondary` |
| **Finalizados** | Terminaron en su fecha | `secondary` |
| **Rescindidos** | Terminados antes de su fecha | `warning` |
| **Eliminados** | Borradores eliminados | `destructive`. Solo Admin. |
| Todos | Todos menos Eliminados | — |

**Filtros secundarios:** búsqueda por propiedad, dirección, inquilino o propietario · Pago del mes (Al día, Pendiente, Vencido) · Vence en (30, 60, 90 días) · Responsable (solo Admin).

**Tabla (escritorio):** Propiedad (título y dirección), Inquilino, Propietario («Nombre y 1 más» si hay varios), Alquiler vigente, Vigencia (con «faltan N días» si son 90 o menos), Pago del mes, Estado y menú de fila (Ver, Registrar cobro, Activar, Restaurar).

**Lista (celular):** propiedad; debajo inquilino y alquiler; a la derecha `badge` de pago del mes. El estado del contrato se ve por el filtro activo.

### 6.3 Ficha del alquiler (`/alquileres/contratos/[id]`)

**Encabezado:**

- Propiedad (título) y dirección.
- Datos clave: estado · inquilino · alquiler vigente · saldo (en `destructive` si hay deuda) · próximo vencimiento.
- Botón principal según estado: **Registrar cobro** (vigente), **Activar contrato** (borrador), **Renovar** (finalizado o rescindido), **Restaurar** (eliminado).
- Acciones: Editar (borrador), Renovar, Ver como inquilino, Ver como propietario, Ver publicación, Cambiar responsable (Admin) y, separados al final, **Rescindir**, **Finalizar** o **Eliminar borrador**.

**Pestañas (`tabs`):**

| Pestaña | Contenido | Acciones |
| --- | --- | --- |
| **Resumen** | Tres `card` de lectura con `item`: **Contrato** (vigencia, alquiler inicial y vigente, día de vencimiento, depósito, actualización y próximo ajuste, comisión). **Personas** (inquilino, propietarios con %, garantes, quién paga; cada nombre abre su ficha y muestra el estado del portal). **Propiedad** (dirección, responsable, categoría de honorarios, servicios). Debajo, los últimos 6 períodos con su estado. | «Editar» en cada tarjeta abre un formulario solo con esos campos. |
| **Pagos** | Períodos: período, concepto, vence, importe, cobrado, saldo y estado. Cada fila se despliega (`collapsible`) con sus cobros: fecha, medio, importe y comprobante. Debajo, pagos al propietario del contrato. | Registrar cobro, Agregar concepto extra, Registrar pago al propietario. Por cobro: ver comprobante, adjuntar comprobante, revertir (`alert-dialog`). |
| **Solicitudes** | Solicitudes del contrato. | Nueva solicitud. |
| **Documentos** | Tabla única: nombre, tipo, persona, quién lo ve y fecha. | Subir documento. |
| **Historial** | Eventos del contrato y contratos anteriores de la misma propiedad. | — |

**Layout:**

- Celular: encabezado compacto (propiedad, estado y saldo; el resto en Resumen). Pestañas con desplazamiento horizontal. Tarjetas una debajo de otra. Botón principal fijo abajo.
- Escritorio: encabezado completo y fijo al hacer scroll (`sticky top-0`). En Resumen, `lg:grid-cols-3` para las tres tarjetas.

**Cierre del contrato:**

- **Finalizar** (llegó a su fecha): `alert-dialog` con fecha efectiva y saldo pendiente destacado.
- **Rescindir** (antes de su fecha): formulario con fecha efectiva, quién rescinde (`radio-group`: Inquilino, Propietario, De común acuerdo), motivo y penalidad opcional; confirmación final con `alert-dialog`.
- Después de cualquiera de los dos, se pregunta si la propiedad vuelve a publicarse.

**Eliminar borrador:** solo borradores sin cobros, solo Admin o el vendedor que lo cargó, con motivo. Queda en Eliminados y se puede restaurar. Un contrato con cobros no se elimina: se rescinde.

### 6.4 Nuevo alquiler (`/alquileres/contratos/nuevo`)

Asistente de **4 pasos**. Indicador arriba: «Paso 2 de 4 · Personas» con `progress`. En escritorio, una columna lateral con el resumen de lo cargado (`card`); en celular, ese resumen se ve en el paso 4.

1. **Propiedad:** combobox de propiedades; si llega desde una propiedad, viene elegida. **Cargar propiedad nueva** en línea (título, dirección, tipo, «No publicar en el sitio» activado por defecto con `switch`). Debajo, los propietarios de la titularidad vigente; si no hay, se eligen o se cargan en línea con porcentaje (100 % automático si es uno).
2. **Personas:** inquilino (combobox o **Cargar persona nueva**), garantes (cero o más) y quién paga (`radio-group`: El inquilino, Otra persona).
3. **Condiciones:** tres grupos con `field`: **Importe** (alquiler con `input-group` y moneda, día de vencimiento, depósito), **Vigencia** (inicio con Date Picker y duración en meses; la fecha de fin se calcula y se puede ajustar), **Actualización y comisión** (método, frecuencia, primer ajuste propuesto, comisión propuesta por la categoría).
4. **Revisar:** todo en tarjetas de lectura con «Cambiar» que vuelve al paso. Botones **Crear y activar** y **Guardar como borrador**.

Reglas: volver atrás no pierde datos; «Continuar» se deshabilita mientras falten obligatorios, con el error en el campo (`FieldError`); salir con datos cargados pide confirmación. En celular, «Volver» y «Continuar» quedan fijos abajo. Al terminar, se abre la ficha con un `toast`.

### 6.5 Registrar cobro (diálogo global)

Un solo componente (`dialog` en escritorio, `drawer` en celular), abierto desde Resumen, Contratos, la ficha y Pagos.

1. **¿De quién?** Combobox por inquilino, propiedad o pagador. Si se abre desde un contrato, no aparece.
2. **Qué se cobra:** períodos con saldo, con `checkbox`. Marcados por defecto los vencidos y el del mes. Total visible.
3. **Datos del cobro**, precargados:
   - Importe: el total marcado (editable; si es menor, se aplica a los períodos más viejos y queda saldo).
   - Fecha: hoy (Date Picker).
   - Medio: Transferencia, Efectivo, Depósito, Cheque, Mercado Pago, Otro. Recuerda el último usado.
   - Pagó: el pagador habitual, con «Pagó otra persona» que abre el combobox.
   - Referencia y nota: plegadas en «Más datos» (`collapsible`).
   - **Comprobante** opcional: imagen o PDF.
4. **Guardar** → `toast` y, dentro del mismo diálogo, **Ver en Pagos** y **Registrar otro cobro**.

**Recibos:** en esta etapa no se generaban. Desde diciembre de 2026 cada cobro emite el suyo en PDF, con número por inmobiliaria. El comprobante adjunto es el archivo que manda quien paga.

### 6.6 Pagos (`/alquileres/pagos`)

**Encabezado:** «Pagos» · totales del período por moneda. Botón principal **Registrar cobro**. Acciones: Exportar CSV.

**Vistas** (`toggle-group`): **Recibidos** (por defecto), **Por cobrar**, **A propietarios**.

**Filtros:** mes (por defecto el actual), medio, comprobante (Con, Sin), búsqueda por inquilino o propiedad, mostrar revertidos.

**Recibidos (escritorio):** fecha, inquilino (y «Pagó: Nombre» si fue otra persona), propiedad, períodos, medio, importe, comprobante (ícono o «Adjuntar») y estado (Registrado, Revertido). Cada fila abre un `sheet` con la vista previa del comprobante, el desglose por período y las acciones: adjuntar o reemplazar comprobante y revertir cobro.

**Recibidos (celular):** fecha e inquilino; debajo propiedad y período; a la derecha importe e ícono de comprobante. El detalle se abre en `drawer`.

**Por cobrar:** períodos con saldo y botón **Cobrar** por fila.

**A propietarios:** período, propietario, cobrado, comisión, gastos, neto y estado (Por pagar, Pagado, Cancelado). Acciones: registrar pago al propietario y adjuntar su comprobante o la factura emitida por fuera.

### 6.7 Solicitudes (`/alquileres/solicitudes`)

Se conserva la pantalla actual (tabla y conversación). Cambios:

- Filtro de estado con `toggle-group` (Abiertas, Esperan respuesta, Resueltas, Canceladas) y de tipo (Consulta, Mantenimiento, Reclamo, Otro).
- Tabla y lista móvil según 4.3.
- En la conversación, el panel lateral de datos pasa a `sheet` en celular, abierto por un botón «Datos».
- Componentes migrados a los reemplazos de 3.3.

### 6.8 Personas (`/alquileres/personas`)

**Encabezado:** «Personas» · «Inquilinos, propietarios y garantes». Botón principal **Nueva persona** (nombre, DNI, CUIT/CUIL validado, teléfono, email y rol).

**Filtro** (`toggle-group`): Todas, **Inquilinos**, **Propietarios**, Garantes. Búsqueda por nombre, DNI, CUIT o email.

**Tabla (escritorio):** nombre (con DNI o CUIT debajo), roles (`badge`), contacto, alquileres vigentes, saldo (inquilinos; `destructive` si debe) y portal (Sin invitar, Invitación pendiente, Activo).

**Lista (celular):** nombre y roles; debajo teléfono; a la derecha saldo si debe.

**Ficha (`/alquileres/personas/[id]`):** encabezado con nombre, roles y contacto (teléfono y email como enlaces `tel:` y `mailto:`); botón principal **Editar datos**; Acciones: Invitar al portal, Ver en Clientes. Pestañas:

- **Datos:** personales y fiscales, forma de cobro y datos bancarios (propietarios), documentos del legajo.
- **Alquileres:** contratos donde participa y con qué rol (inquilino, propietario con %, garante, pagador).
- **Pagos:** cobros del inquilino o liquidaciones del propietario.
- **Portal:** estado del acceso.

`/clientes` sigue siendo la vista comercial completa. Una persona es la misma ficha en las dos vistas.

**Vendedor:** ve las personas que cargó o que participan en contratos de inmuebles que cargó.

---

## 7. Cambios de backend

| # | Cambio | Detalle |
| --- | --- | --- |
| B-1 | Estado **rescindido** | `ALTER TYPE rental_contract_status ADD VALUE 'rescindido'`. Columnas `termination_date`, `terminated_by` (`inquilino`, `propietario`, `mutuo`), `termination_reason`. `POST /v1/rental-contracts/:id/rescind`, con penalidad opcional como concepto extra del último período. `finish` solo acepta una fecha efectiva igual o posterior a la fecha de fin menos 30 días. Los contratos ya finalizados antes de su fecha de fin se revisan en datos reales antes de migrarlos. |
| B-2 | **Eliminar y restaurar** borradores | Columnas `deleted_at`, `deleted_by_id`, `delete_reason`. `DELETE /v1/rental-contracts/:id` (solo borrador sin cobros) y `POST /:id/restore`. Los listados excluyen eliminados salvo con `status=eliminado`. RLS: el vendedor solo elimina los suyos. |
| B-3 | Listado de contratos | `GET /v1/rental-contracts` acepta `status` (vigente, borrador, finalizado, rescindido, eliminado, todos), `pago_del_mes`, `vence_en_dias`, `responsable`; devuelve `counts` por estado y propietarios resumidos. |
| B-4 | **Resumen** | `GET /v1/rental-summary`: indicadores, cobros por realizar (8), solicitudes activas (5), serie de 6 meses esperado/cobrado, totales por medio y próximos 30 días. Reemplaza `rental-overview`, `rental-attention` y `rental-upcoming`. |
| B-5 | **Cobro en varios períodos** | `POST /v1/rental-contracts/:id/payments` con `charge_ids[]`, `amount`, `paid_at`, `method`, `payer_person_id`, `reference`, `note`, `idempotency_key`. Crea un lote (`rental_payment_batches`) y un `rental_payment` por cargo, aplicando a los más viejos primero. Revertir revierte el lote completo. |
| B-6 | **Comprobantes** | `rental_payment_attachments` (lote, storage key, tipo, nombre, tamaño) con `src/lib/storage.ts` y los tickets de transferencia existentes. Imagen o PDF, hasta 10 MB. Mismo mecanismo para el comprobante o factura de cada pago al propietario. |
| B-7 | Listado de pagos | `GET /v1/rental-payments` con los filtros de 6.6 y `totals` por moneda y medio. `GET /v1/rental-settlements` con adjuntos. |
| B-8 | Personas de alquiler | `GET /v1/rental-people` acepta `role` (inquilino, propietario, garante) y devuelve contratos vigentes, saldo y estado del portal. |
| B-9 | Propiedad mínima | `POST /v1/properties` acepta el alta mínima del asistente (título, dirección, tipo, no publicada) para Admin y Vendedor. |
| B-10 | Medio de pago | `method` pasa de texto libre a enum. Los valores conocidos se mapean; el resto queda como `otro` con el texto original en `reference`. |

Todo con `tenant_id`, RLS y pruebas con dos inmobiliarias, Admin, Vendedor propio y ajeno, Community y portal. No se generan recibos ni PDF (se agregaron en diciembre de 2026).

---

## 8. Registro de actividad

**Requisito:** toda operación del módulo deja un registro con **quién** la hizo, **qué** hizo (con los datos que cambiaron) y **cuándo** (fecha y hora). Ninguna pantalla ni endpoint nuevo se da por terminado sin su registro.

### 8.1 Qué existe hoy

| Mecanismo | Qué cubre | Qué falta |
| --- | --- | --- |
| `rental_contract_events` con `actor_id`, `action`, `details` y `created_at`. Solo lectura e inserción para la app: no se puede editar ni borrar. | Editar y activar borrador, finalizar y cambiar condiciones (desde el código). Cobro, reverso, ajuste, pago al propietario, garantes, pagador y servicios (por trigger `rental_operation_event`). | El trigger guarda solo el ID y la operación, **no qué cambió** (importe, medio, motivo). Un pago al propietario pagado y uno cancelado quedan iguales. |
| `vault_activity` con actor y nombre del actor. | Documentos y carpetas de Archivos. | — |
| `rental_request_messages` de tipo `evento`. | Cambios de estado y datos de las solicitudes. | — |
| Columnas sueltas de autor (`created_by_id`, `paid_by_id`, `cancelled_by_id`, `assigned_by`, versiones de titularidad). | Quién creó cada registro. | Quién lo modificó después, y qué valores tenía antes. |

**Operaciones sin registro:**

- **Alta del contrato**, **renovación** y **republicación** de la propiedad.
- **Concepto extra** agregado a un período.
- **Servicios** cargados cuando la propiedad no tiene contrato vigente: el trigger no encuentra contrato y descarta el evento.
- **Datos de personas** (`PATCH /clients/:id`) y **ficha fiscal y bancaria** (`PUT` de `fic_profiles`): se sobrescriben sin autor ni valores anteriores. Es el caso más delicado, porque incluye la cuenta bancaria del propietario.
- **Quitar el acceso al portal**: solo pasa `active` a `false`, sin autor ni fecha.
- **Categorías de honorarios** y su asignación a inmuebles: sin autor.
- **Acciones del sistema** (cargos mensuales del worker) y **del portal**: el trigger las descarta porque solo registra a Admin y Vendedor.

**En la pantalla:** la pestaña Historial del contrato muestra la fecha (sin hora) y el tipo de evento, pero **no quién lo hizo**: la API no devuelve el actor.

### 8.2 Diseño

**Tabla única `rental_activity`** (append-only):

| Columna | Contenido |
| --- | --- |
| `id`, `tenant_id`, `created_at` | Fecha y hora con zona horaria |
| `actor_type` | `usuario`, `portal` o `sistema` |
| `actor_id`, `actor_name` | ID y nombre al momento de la operación (el nombre se guarda para que el registro no cambie si después se edita el usuario) |
| `action` | Código estable: `contrato.creado`, `contrato.rescindido`, `cobro.registrado`, `cobro.revertido`, `persona.editada`, `ficha_bancaria.editada`, `portal.acceso_quitado`, etc. |
| `entity_type`, `entity_id` | Registro afectado |
| `contract_id`, `property_id`, `person_id` | Vínculos para filtrar desde cada ficha (pueden ser nulos) |
| `summary` | Frase legible: «Registró un cobro de ARS 420.000,00 por transferencia (oct. y nov. 2026)» |
| `changes` | JSON con los campos que cambiaron: `{ "monthly_rent": { "antes": "400000.00", "despues": "420000.00" } }` |
| `reason` | Motivo, cuando la operación lo pide (reverso, rescisión, eliminación) |

**Cómo se escribe:**

- Un **trigger genérico** `AFTER INSERT OR UPDATE OR DELETE` en cada tabla del módulo calcula `changes` comparando `OLD` y `NEW` (solo los campos que cambiaron, sin `updated_at`). Así ninguna operación nueva puede olvidarse de registrar.
- El backend completa `action`, `summary` y `reason` en la misma transacción mediante una variable de sesión (`set_config('rental.activity', ...)`) que el trigger lee. Si falta, el trigger usa un `action` genérico (`tabla.insert`, `tabla.update`) para que el registro igual exista.
- Las acciones del portal se registran con `actor_type='portal'` y las del worker con `actor_type='sistema'`.
- **Datos sensibles:** en `changes` se enmascaran CBU, CVU y número de cuenta (`CBU ···· 4521`) y también DNI y CUIT/CUIL (`20-····-9`, `DNI ····678`). El registro inmutable nunca contiene esos datos completos.
- **Historial de la ficha de persona** (`rental_person_history`): cada cambio de datos personales, fiscales o bancarios guarda aparte los valores anteriores **completos**, con autor y fecha. Solo lo ve el Admin, desde la ficha de la persona. A diferencia de `rental_activity`, se puede borrar: cuando una persona pide la supresión de sus datos, se eliminan su ficha y su historial, y en `rental_activity` quedan solo las entradas enmascaradas. La supresión también queda registrada como `persona.datos_suprimidos`.
- **Inmutable:** la app (`app_rt`) no tiene `UPDATE` ni `DELETE` sobre la tabla; la escritura pasa solo por la función `SECURITY DEFINER` del trigger. No se purga con la papelera ni con la retención de Archivos.
- `rental_contract_events` se migra a `rental_activity` conservando fecha y actor, y se retira su trigger. `vault_activity` y los eventos de solicitudes se mantienen y se muestran juntos en las vistas de 8.3.

### 8.3 Dónde se ve

- **Ficha del alquiler → Historial:** línea de tiempo con `dd/mm/aaaa hh:mm · Nombre · resumen`. Cada entrada se despliega (`collapsible`) con los cambios en formato «Campo: antes → después» y el motivo. Filtro por tipo (Contrato, Pagos, Personas, Documentos, Solicitudes).
- **Ficha de persona → Historial:** cambios de sus datos, ficha bancaria, portal y participación en contratos, enmascarados. El Admin ve además el botón **Ver valores anteriores**, que muestra los datos completos de `rental_person_history`, y la acción **Suprimir datos** en el menú Acciones.
- **Pagos → detalle de un cobro:** quién lo registró y cuándo; si fue revertido, quién, cuándo y por qué.
- **Alquileres → Actividad** (`/alquileres/actividad`, solo Admin, en el menú Acciones de Resumen): todo el registro de la inmobiliaria con filtros por usuario, tipo de operación, contrato, persona y rango de fechas, y Exportar CSV.
- En celular, cada entrada es un `item` con nombre y hora arriba y el resumen debajo; los cambios se abren en `drawer`.

### 8.4 Backend

| # | Cambio |
| --- | --- |
| B-11 | Tabla `rental_activity`, función y trigger genérico, enmascarado de datos bancarios, permisos de solo inserción por función y RLS por inmobiliaria (el Vendedor ve la actividad de sus contratos y personas). |
| B-12 | Helper `withActivity(tx, { action, summary, reason })` en `src/modules/rentals` para fijar la variable de sesión. Se usa en todas las rutas de escritura del módulo, incluidas portal y worker. |
| B-13 | `GET /v1/rental-activity` con filtros (`contract_id`, `person_id`, `property_id`, `actor_id`, `action`, `desde`, `hasta`) y paginación. `GET /v1/rental-contracts/:id` deja de devolver `events` y la ficha consulta este endpoint. |
| B-14 | Migración de `rental_contract_events` a `rental_activity` y retiro de `rental_operation_event`. |
| B-15 | Tabla `rental_person_history` (persona, campo, valor anterior completo, autor, fecha) escrita por trigger en `rental_people` y `fic_profiles`. Lectura solo Admin (`GET /v1/clients/:id/history`). `POST /v1/clients/:id/suppress` (solo Admin, con motivo y confirmación) borra datos personales, ficha e historial de la persona, siempre que no tenga contratos vigentes. |

---

## 9. Etapas

Cada etapa se publica sola (migraciones → backend → panel).

### Etapa 0 · Base de componentes

- [ ] Instalar los componentes de 3.2 con el CLI.
- [ ] Variantes `success`, `warning`, `info` en `badge.tsx` con tokens para claro y oscuro.
- [ ] Patrón de diálogo responsive (`dialog` / `drawer` con `useIsMobile`) y Combobox (`command` + `popover`/`drawer`), armados en `src/components/rentals` solo con piezas de `ui/`.
- [ ] Barra fija de acción principal para celular.

**Listo cuando:** `npm run lint` y `npm run build` pasan, y una pantalla de prueba muestra cada pieza bien en 360 px y 1280 px, claro y oscuro.

### Etapa 1 · Navegación, Resumen y Contratos

- [ ] **Registro de actividad primero:** B-11 a B-15, antes que cualquier otro cambio de backend, para que toda operación nueva nazca registrada.
- [ ] Pestaña Historial de la ficha del alquiler y pantalla Actividad (8.3).
- [ ] Menú lateral de 5.1, sin barra superior, y redirecciones de 5.2.
- [ ] B-1, B-2, B-3, B-4.
- [ ] Pantallas 6.1 y 6.2.

**Listo cuando:** cada indicador y fila del Resumen abre lo correcto; los conteos del filtro coinciden con la base; un borrador se elimina y se restaura; un contrato se rescinde y aparece en Rescindidos.

### Etapa 2 · Ficha del alquiler y Nuevo alquiler

- [ ] Pantalla 6.3 y página puente de `/alquileres/propiedades/:id`.
- [ ] B-9 y pantalla 6.4.

**Listo cuando:** con Admin y con Vendedor, desde el celular, se carga un alquiler completo con propiedad, propietario e inquilino nuevos sin salir del asistente.

### Etapa 3 · Cobros, comprobantes y Pagos

- [ ] B-5, B-6, B-7, B-10.
- [ ] Diálogo 6.5 y pantalla 6.6.

**Listo cuando:** se cobran dos períodos vencidos en un solo cobro con comprobante; el cobro aparece en Pagos con su comprobante; al revertirlo, los dos períodos vuelven a tener saldo.

### Etapa 4 · Solicitudes y Personas

- [ ] Ajustes de 6.7.
- [ ] B-8 y pantallas 6.8.

**Listo cuando:** el filtro Inquilinos muestra solo inquilinos con su saldo; la ficha de un propietario muestra sus inmuebles con porcentaje y sus liquidaciones; un vendedor no ve personas de otros vendedores.

### Etapa 5 · Limpieza

- [ ] Retirar `alquileres/propiedades/[id]`, `alquileres/cobros`, `RentalsNav`, `Listado`, `DialogoOperacion`, `RentalOptionPicker`, `estado.tsx` y los endpoints reemplazados.
- [ ] Eliminar `ui/page-tabs.tsx`, `ui/status-badge.tsx` y `ui/select-radix.tsx` si ya no tienen usos en el resto del panel; si los tienen, dejar anotado dónde.
- [ ] Pasar los formularios que queden a `field` y `toast`, sin mensajes fijos.

**Listo cuando:** el código del panel ya no menciona ningún componente ni endpoint retirado; `npm run lint`, `npm run build` y las pruebas del backend pasan; las rutas viejas redirigen a las nuevas.

---

## 10. Pruebas

- **Backend** (`npm run test:prepare` y `npm test`): rescisión con y sin penalidad; `finish` rechazado antes de término; eliminar borrador con y sin cobros; restaurar; cobro en lote parcial y total; idempotencia del lote; reverso del lote; adjuntos con tipo y tamaño inválidos; aislamiento entre inmobiliarias y entre vendedores en cada endpoint nuevo.
- **Registro de actividad:** cada ruta de escritura del módulo tiene una prueba que verifica que se creó su entrada con actor, acción, cambios y hora; las acciones del portal y del worker quedan con su `actor_type`; la app no puede modificar ni borrar entradas; los datos bancarios, el DNI y el CUIT aparecen enmascarados en el registro y completos solo en el historial de la persona para el Admin; suprimir los datos de una persona borra su ficha e historial y conserva las entradas enmascaradas del registro; un Vendedor no ve actividad de contratos ajenos ni otra inmobiliaria la de esta.
- **Panel** (`npm run lint` y `npm run build`).
- **Revisión visual por pantalla:** 360, 390, 768 y 1280 px; claro y oscuro; teclado (foco visible, Escape cierra, el foco vuelve al disparador); sin desborde horizontal; botón principal visible sin hacer scroll en celular.
- **Recorrido final** (Admin y Vendedor, en celular y escritorio): Resumen → Nuevo alquiler con todo nuevo → Crear y activar → cargo del mes → Registrar cobro con comprobante → Pagos muestra el cobro → pago al propietario con factura adjunta → Rescindir → Republicar → contrato en Rescindidos → el inquilino en Personas sin alquileres vigentes.

---

## 11. Decisiones

### Tomadas

| # | Decisión |
| --- | --- |
| T-1 | Solicitudes se mantiene como ítem del menú. |
| T-2 | No se generan recibos ni PDF en esta etapa. El respaldo de cada cobro es el comprobante adjunto. Reemplazada en diciembre de 2026: cada cobro emite su recibo. |
| T-3 | Solo componentes de shadcn/ui instalados con su CLI, con variantes y tokens como única personalización. |
| T-4 | Cada pantalla se diseña y verifica para celular y escritorio. |
| T-5 | El contrato es el centro del módulo y tiene una sola ficha. |
| T-6 | Toda operación del módulo registra quién, qué (con valores anteriores y nuevos) y cuándo, en un registro que no se puede editar ni borrar. |
| T-7 | En ese registro, DNI, CUIT y datos bancarios se guardan enmascarados. Los valores anteriores completos van a un historial de la persona, visible solo para el Admin y borrable ante un pedido de supresión. |

### Abiertas (valor por defecto para no frenar)

| # | Pregunta | Por defecto |
| --- | --- | --- |
| A-1 | Nombre del ítem de contratos en el menú | «Contratos», con «Alquileres» como título de página. |
| A-2 | ¿Quién puede eliminar un borrador? | Admin, y el vendedor que lo cargó. |
| A-3 | ¿Garantes en Personas? | Sí, como filtro aparte; también aparecen en «Todas». |
| A-4 | ¿La penalidad de rescisión genera un cargo? | Sí, opcional, como concepto extra del último período. |
