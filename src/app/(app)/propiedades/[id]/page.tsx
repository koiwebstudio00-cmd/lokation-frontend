import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil, MapPin, BedDouble, Bath, Ruler, LayoutGrid, ClipboardList, KeyRound, StickyNote, ArrowLeft, AlertTriangle, Car, Lock, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { EstadoCompletitud } from "@/components/properties/estado-completitud";
import { MensajeGrupo } from "@/components/properties/mensaje-grupo";
import { EstadoSelect } from "@/components/properties/estado-select";
import { DestacarButton } from "@/components/properties/destacar-button";
import { DeletePropertyButton } from "@/components/properties/delete-property-button";
import { PhotoManager } from "@/components/properties/photo-manager";
import { PropertyGallery } from "@/components/properties/property-gallery";
import { PropertyMap } from "@/components/properties/property-map";
import { SharePropertyButton } from "@/components/properties/share-property-button";
import { TareasVinculadas } from "@/components/tasks/tareas-vinculadas";
import { getCurrentUser } from "@/lib/api";
import { propertyInfo } from "@/actions/nuevo-alquiler";
import { getProperty } from "@/lib/queries";
import { formatPrice } from "@/lib/utils";
import { etiquetaCampo } from "@/lib/completitud";
import { iconoCaracteristica } from "@/lib/iconos-caracteristicas";
import { mensajeGrupo } from "@/lib/mensaje-grupo";
import {
  DESTINOS,
  PLAZOS,
  AJUSTES,
  INDICES,
  MASCOTAS,
  AMOBLADO_OPCIONES,
  COCHERA_OPCIONES,
  SI_NO_CONVENIR,
  GARANTIAS,
  DEPOSITOS,
  DISPONIBILIDADES,
  LLAVES_OPCIONES,
  tipoConDormitorios,
} from "@/lib/types";

const OPERACION_LABEL = {
  venta: "Venta",
  alquiler: "Alquiler",
  ambos: "Venta y alquiler",
} as const;

/** Busca la etiqueta de un valor canónico en una lista de opciones. */
function labelOf(
  list: { value: string; label: string }[],
  value: string | null
): string | null {
  if (!value) return null;
  return list.find((o) => o.value === value)?.label ?? value;
}

export default async function PropiedadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, me] = await Promise.all([getProperty(id), getCurrentUser()]);

  if (!detail) notFound();

  const { property, vendedor, images: gallery } = detail;
  const isOwner = me?.id === property.user_id;
  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  // El admin gestiona todas las propiedades del tenant (la RLS ya lo permite),
  // no solo las propias. El vendedor solo las suyas.
  const puedeGestionar = me?.rol !== "community" && (isOwner || esAdmin);
  // Datos internos y mensaje para el grupo: solo admin y vendedores (la API
  // tampoco le manda los datos internos a community).
  const verInterno = esAdmin || me?.rol === "agente";
  const puedeGestionarAlquiler = me?.funciones.includes("alquileres") && (me?.rol === "admin" || (me?.rol === "agente" && isOwner))
    && (property.managed || property.operacion === "alquiler" || property.operacion === "ambos");
  const alquiler = puedeGestionarAlquiler ? await propertyInfo(property.id) : null;
  const faltan = property.faltantes;

  const facts = [
    property.ambientes != null && {
      icon: LayoutGrid,
      label: `${property.ambientes} amb.`,
    },
    property.dormitorios != null && {
      icon: BedDouble,
      label: property.dormitorios === 0 ? "Monoambiente" : `${property.dormitorios} dorm.`,
    },
    property.banios != null && { icon: Bath, label: `${property.banios} ${property.banios === 1 ? "baño" : "baños"}` },
    property.sup_cubierta != null && {
      icon: Ruler,
      label: `${property.sup_cubierta} m² cub.`,
    },
    property.sup_total != null && {
      icon: Ruler,
      label: `${property.sup_total} m² tot.`,
    },
    property.medidas_lote && { icon: Ruler, label: `Lote ${property.medidas_lote}` },
    property.cochera && {
      icon: Car,
      label:
        property.cochera === "no_tiene"
          ? "Sin cochera"
          : `Cochera ${labelOf(COCHERA_OPCIONES, property.cochera)}${property.cochera_cubierta ? " cubierta" : ""}`,
    },
  ].filter(Boolean) as { icon: typeof Ruler; label: string }[];

  const ubicacion = [property.direccion, property.zona, property.ciudad]
    .filter(Boolean)
    .join(" · ");
  // El punto de referencia va aparte y no dentro de `ubicacion`: es una ayuda
  // para encontrar la propiedad, no parte de la dirección.
  const referencia = property.punto_referencia?.trim() || null;

  const mapsHref =
    property.link_maps ??
    (property.lat != null && property.lng != null
      ? `https://www.google.com/maps?q=${property.lat},${property.lng}`
      : null);

  const plazoLabel =
    property.plazo_contrato === "otro"
      ? property.plazo_otro && `${property.plazo_otro} meses`
      : labelOf(PLAZOS, property.plazo_contrato);
  const ajusteLabel =
    property.ajuste === "otro" ? property.ajuste_otro : labelOf(AJUSTES, property.ajuste);
  const indiceLabel =
    property.indice_ajuste === "fijo"
      ? property.indice_fijo_pct != null
        ? `Fijo ${property.indice_fijo_pct}%`
        : "Fijo"
      : property.indice_ajuste === "otro"
        ? property.indice_otro
        : labelOf(INDICES, property.indice_ajuste);
  const depositoLabel =
    property.deposito === "dolares" || property.deposito === "otro"
      ? property.deposito_detalle
        ? property.deposito === "dolares"
          ? `USD ${property.deposito_detalle}`
          : property.deposito_detalle
        : labelOf(DEPOSITOS, property.deposito)
      : labelOf(DEPOSITOS, property.deposito);
  const fecha = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "");
  const disponibilidadLabel =
    property.disponibilidad === "mostrar_desde"
      ? `Se puede mostrar a partir del ${fecha(property.disponible_desde)}`
      : property.disponibilidad === "se_desocupa"
        ? `Alquilado, se desocupa el ${fecha(property.disponible_desde)}`
        : labelOf(DISPONIBILIDADES, property.disponibilidad);
  const paraVivir = [
    ["Amoblado", labelOf(AMOBLADO_OPCIONES, property.amoblado)],
    ["Mascotas", labelOf(MASCOTAS, property.mascotas)],
    ["Acepta niños", labelOf(SI_NO_CONVENIR, property.acepta_ninos)],
  ].filter(([, v]) => v) as [string, string][];
  const caracteristicas = [
    ["Ambientes", property.ambientes_lista],
    ["Comodidades", property.comodidades],
    ["Servicios", property.servicios],
  ].filter(([, v]) => (v as string[]).length > 0) as [string, string[]][];
  const internos = verInterno ? property.datos_internos : null;

  const alquilerItems =
    property.operacion === "alquiler" || property.operacion === "ambos"
      ? ([
          ["Destino", labelOf(DESTINOS, property.destino)],
          ["Plazo de contrato", plazoLabel],
          ["Ajuste", ajusteLabel],
          ["Índice de ajuste", indiceLabel],
          ["Expensas", property.expensas],
          ["Garantía", labelOf(GARANTIAS, property.garantia)],
          ["Depósito", depositoLabel],
        ].filter(([, v]) => v) as [string, string][])
      : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {property.administrationOnly && <p role="status" className="rounded-lg border bg-muted p-4 text-sm">Propiedad de administración privada. No se ofrece en la web, exportaciones ni agente de IA, aunque cambies su estado comercial.</p>}
      <Button asChild variant="outline" size="sm">
          <Link href="/propiedades" prefetch={false}>
            <ArrowLeft /> Volver
          </Link>
        </Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs uppercase text-muted-foreground">
            {OPERACION_LABEL[property.operacion]} · {tipoConDormitorios(property.tipo, property.dormitorios)}
          </p>
          <h1 className="text-2xl font-semibold">{property.titulo}</h1>
          <p className="text-xl font-semibold tabular-nums text-primary">
            {property.operacion === "ambos" ? "Venta: " : ""}
            {formatPrice(property.precio, property.moneda)}
            {property.operacion === "ambos" && property.precio_alquiler != null && (
              <span className="text-muted-foreground">
                {" · Alquiler: "}
                {formatPrice(property.precio_alquiler, property.moneda_alquiler ?? property.moneda)}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {alquiler && !("error" in alquiler) && (
            <Button asChild>
              {alquiler.activeContractId
                ? <Link href={`/alquileres/contratos/${alquiler.activeContractId}`}><ClipboardList /> Ver contrato</Link>
                : <Link href={`/alquileres/contratos/nuevo?propiedad=${property.id}`}><KeyRound /> Registrar alquiler</Link>}
            </Button>
          )}
          {!property.administrationOnly && property.estado !== "borrador" && <SharePropertyButton url={property.link_publico} estado={property.estado} />}
          <EstadoCompletitud estado={property.estado} faltantes={faltan} />
        </div>
      </div>

      {puedeGestionar && (
        <div className="rounded-xl flex flex-wrap items-center gap-2 border bg-background p-3">
          {alquiler && ("error" in alquiler || (property.managed && !alquiler.activeContractId)) && (
            <Button asChild variant="outline" size="sm">
              <Link href={`/alquileres/contratos?propiedad=${id}&status=todos`}>Ver contratos de la propiedad</Link>
            </Button>
          )}
          <EstadoSelect propertyId={property.id} estado={property.estado} />
          {esAdmin && (
            <DestacarButton propertyId={property.id} destacada={property.destacada} />
          )}
          <Button asChild variant="outline" size="sm">
            <Link href={`/propiedades/${property.id}/editar`} prefetch={false}>
              <Pencil /> Editar
            </Link>
          </Button>
          <DeletePropertyButton propertyId={property.id} titulo={property.titulo} />
        </div>
      )}

      {faltan.length > 0 && (
        <Alert>
          <AlertTriangle />
          <AlertTitle>
            {property.estado === "borrador"
              ? "Borrador: no lo ven el sitio ni el asistente de IA hasta que se publique"
              : "A esta propiedad le faltan datos"}
          </AlertTitle>
          <AlertDescription>
            <p>Falta: {faltan.map(etiquetaCampo).join(", ")}.</p>
            {puedeGestionar && (
              <Button asChild size="sm" variant="outline" className="mt-2">
                <Link href={`/propiedades/${property.id}/editar`} prefetch={false}>
                  <Pencil /> Completar
                </Link>
              </Button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {gallery.length > 0 && (
        <PropertyGallery images={gallery} title={property.titulo} />
      )}

      {/* Gestión de fotos */}
      {puedeGestionar && (
        <div className="rounded-xl border bg-background p-4">
          <PhotoManager propertyId={property.id} images={gallery} />
        </div>
      )}

      <div className="rounded-xl space-y-4 border bg-background p-4 sm:p-6">
        {(ubicacion || mapsHref) && (
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <MapPin className="size-4 shrink-0 text-muted-foreground" />
            {ubicacion}
            {mapsHref && (
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline underline-offset-2"
              >
                Ver en el mapa
              </a>
            )}
          </p>
        )}

        {referencia && (
          <p className="text-sm text-muted-foreground">Referencia: {referencia}</p>
        )}

        {facts.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
            {facts.map((f) => (
              <span key={f.label} className="flex items-center gap-1.5">
                <f.icon className="size-4 text-muted-foreground" /> {f.label}
              </span>
            ))}
          </div>
        )}

        {caracteristicas.map(([titulo, items]) => (
          <div key={titulo}>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{titulo}</h2>
            <div className="flex flex-wrap gap-1.5">
              {items.map((item) => {
                const Icono = iconoCaracteristica(item);
                return (
                  <Badge key={item} variant="secondary" className="gap-1.5">
                    <Icono className="size-3.5" aria-hidden /> {item}
                  </Badge>
                );
              })}
            </div>
          </div>
        ))}

        {(paraVivir.length > 0 || disponibilidadLabel) && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
            {paraVivir.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            {disponibilidadLabel && (
              <div className="col-span-2">
                <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" aria-hidden /> Disponibilidad
                </dt>
                <dd>{disponibilidadLabel}</dd>
              </div>
            )}
          </dl>
        )}

        {property.lat != null && property.lng != null && (
          <PropertyMap initialLat={property.lat} initialLng={property.lng} readOnly />
        )}

        {alquilerItems.length > 0 && (
          <div>
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <KeyRound className="size-4" /> Condiciones de alquiler
            </h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
              {alquilerItems.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted-foreground">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {property.descripcion && (
          <div>
            <h2 className="mb-1 text-sm font-semibold text-muted-foreground">
              Descripción
            </h2>
            <p className="whitespace-pre-wrap text-sm">{property.descripcion}</p>
          </div>
        )}

        {property.requisitos && (
          <div>
            <h2 className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <ClipboardList className="size-4" /> Requisitos de alquiler
            </h2>
            <p className="whitespace-pre-wrap text-sm">{property.requisitos}</p>
          </div>
        )}

        {internos && (internos.llaves || internos.visitas || internos.garantia_detalle) && (
          <div className="rounded-xl border bg-muted/40 p-3">
            <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
              <Lock className="size-4" /> Datos internos
            </h2>
            <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
              {internos.llaves && (
                <div>
                  <dt className="text-xs text-muted-foreground">Llaves</dt>
                  <dd>{labelOf(LLAVES_OPCIONES, internos.llaves)}</dd>
                </div>
              )}
              {internos.visitas && (
                <div>
                  <dt className="text-xs text-muted-foreground">Visitas</dt>
                  <dd className="whitespace-pre-wrap">{internos.visitas}</dd>
                </div>
              )}
              {internos.garantia_detalle && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">Qué pide el propietario</dt>
                  <dd className="whitespace-pre-wrap">{internos.garantia_detalle}</dd>
                </div>
              )}
            </dl>
            <p className="mt-2 text-xs text-muted-foreground">
              Solo para el equipo: no salen al sitio, al asistente de IA ni a Community.
            </p>
          </div>
        )}

        {property.notas && (
          <div className="rounded-xl border border-[var(--estado-reservada-bg)] bg-[var(--estado-reservada-bg)]/30 p-3">
            <h2 className="mb-1 flex items-center gap-1.5 text-sm font-semibold">
              <StickyNote className="size-4" /> Notas internas
            </h2>
            <p className="whitespace-pre-wrap text-sm">{property.notas}</p>
          </div>
        )}

        <p className="border-t pt-3 text-xs text-muted-foreground">
          Cargada por {vendedor ?? "—"} ·{" "}
          {new Date(property.created_at).toLocaleDateString("es-AR")}
        </p>
      </div>

      {me && verInterno && <TareasVinculadas property={{ id: property.id, titulo: property.titulo, direccion: property.direccion }} admin={me.rol === "admin"} me={me.id} />}

      {verInterno && <MensajeGrupo mensaje={mensajeGrupo(property, vendedor)} />}
    </div>
  );
}
