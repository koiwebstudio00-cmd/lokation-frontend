"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatDayTime } from "@/lib/rental-labels";

export type ActivityEntry = {
  id: string;
  createdAt: string;
  actorType: "usuario" | "portal" | "sistema";
  actorName: string;
  action: string;
  summary: string;
  reason: string | null;
  propertyTitle?: string | null;
  changes: Record<string, { antes: unknown; despues: unknown }>;
};

/** Nombres legibles de los campos que aparecen en «antes → después». */
const FIELD_LABELS: Record<string, string> = {
  status: "Estado", monthly_rent: "Alquiler", start_date: "Inicio", end_date: "Fin", due_day: "Día de vencimiento",
  currency: "Moneda", deposit: "Depósito", property_id: "Propiedad", owner_person_id: "Propietario",
  tenant_person_id: "Inquilino", closed_at: "Cierre", termination_date: "Fecha de rescisión",
  terminated_by: "Rescinde", termination_reason: "Motivo", deleted_at: "Eliminado", deleted_by_id: "Eliminado por",
  delete_reason: "Motivo de eliminación", amount: "Importe", paid_at: "Fecha de pago", method: "Medio",
  reference: "Referencia", note: "Nota", voided_at: "Revertido", void_reason: "Motivo del reverso",
  payer_person_id: "Pagó", period: "Período", due_date: "Vencimiento", concept: "Concepto",
  nombre: "Nombre", email: "Email", telefono: "Teléfono", roles: "Roles", dni: "DNI", cuit: "CUIT/CUIL",
  whatsapp: "WhatsApp", same_phone: "WhatsApp igual al teléfono", modalidad: "Forma de cobro", entidad: "Entidad", titular: "Titular", cuenta: "Cuenta",
  active: "Activo", gross: "Cobrado", commission: "Comisión", expenses: "Gastos", net: "Neto",
  commission_rate: "Comisión (%)", adjustment_method: "Método de ajuste", frequency_months: "Frecuencia (meses)",
  effective_period: "Desde", first_adjustment_period: "Primer ajuste", fixed_percent: "Ajuste fijo (%)",
  origin: "Origen", type: "Tipo", provider: "Proveedor", visibility: "Visibilidad", caracter: "Carácter", tipo: "Tipo", capacity: "Carácter", contact: "Contacto",
  title: "Asunto", priority: "Prioridad", percentage: "Porcentaje", motivo: "Motivo", relationship: "Relación",
};
const HIDDEN = new Set(["created_by_id", "created_by", "tenant_id", "renewed_from_id", "charge_id", "contract_id",
  "person_id", "account_id", "version_id", "voided_by_id", "paid_by_id", "cancelled_by_id", "ended_by", "detalle",
  "assignee_user_id", "portal_account_id", "requested_by_person_id", "commission_details", "number", "last_message_at"]);
/** Valores codificados que se muestran con su nombre. */
const VALUE_LABELS: Record<string, Record<string, string>> = {
  status: { borrador: "Borrador", vigente: "Vigente", finalizado: "Finalizado", rescindido: "Rescindido",
    preparada: "Por pagar", pagada: "Pagado", cancelada: "Cancelado", nueva: "Nueva", en_curso: "En curso",
    esperando_cliente: "Espera al cliente", resuelta: "Resuelta" },
  terminated_by: { inquilino: "Inquilino", propietario: "Propietario", mutuo: "De común acuerdo" },
  priority: { baja: "Baja", normal: "Normal", alta: "Alta", urgente: "Urgente" },
  modalidad: { transferencia: "Transferencia", efectivo: "Efectivo" },
  origin: { manual: "Manual", automatico: "Automático" },
};
const ACTOR_LABEL = { usuario: null, portal: "Portal", sistema: "Automático" } as const;

function show(value: unknown, field?: string) {
  if (field && typeof value === "string" && VALUE_LABELS[field]?.[value]) return VALUE_LABELS[field][value];
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Sí" : "No";
  if (typeof value === "number") return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(value);
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  }
  return typeof value === "string" ? value : JSON.stringify(value);
}

function visibleChanges(entry: ActivityEntry) {
  return Object.entries(entry.changes ?? {}).filter(([field, change]) =>
    !HIDDEN.has(field) && !field.endsWith("_id") && !(entry.reason && change.despues === entry.reason));
}

function ChangeList({ entry }: { entry: ActivityEntry }) {
  const changes = visibleChanges(entry);
  return (
    <dl className="grid gap-2 text-sm">
      {changes.map(([field, change]) => (
        <div key={field} className="min-w-0">
          <dt className="text-muted-foreground">{FIELD_LABELS[field] ?? field}</dt>
          <dd className="break-words">
            {change.antes === null || change.antes === undefined ? (
              show(change.despues, field)
            ) : (
              <>
                <span className="text-muted-foreground line-through">{show(change.antes, field)}</span> → {show(change.despues, field)}
              </>
            )}
          </dd>
        </div>
      ))}
      {entry.reason && (
        <div>
          <dt className="text-muted-foreground">Motivo</dt>
          <dd className="break-words">{entry.reason}</dd>
        </div>
      )}
    </dl>
  );
}

function Entry({ entry, showProperty }: { entry: ActivityEntry; showProperty: boolean }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const detail = visibleChanges(entry).length > 0 || Boolean(entry.reason);
  const head = (
    <ItemContent className="min-w-0">
      <ItemDescription className="flex flex-wrap items-center gap-x-2 tabular-nums">
        <span>{formatDayTime(entry.createdAt)}</span>
        <span aria-hidden>·</span>
        <span className="font-medium text-foreground">{entry.actorName}</span>
        {ACTOR_LABEL[entry.actorType] && <Badge variant="outline">{ACTOR_LABEL[entry.actorType]}</Badge>}
      </ItemDescription>
      <ItemTitle className="w-full font-normal break-words whitespace-normal">{entry.summary}</ItemTitle>
      {showProperty && entry.propertyTitle && <ItemDescription className="truncate">{entry.propertyTitle}</ItemDescription>}
    </ItemContent>
  );
  if (!detail) return <Item size="sm">{head}</Item>;
  if (isMobile) {
    return (
      <>
        <Item size="sm" asChild>
          <button type="button" className="min-h-11 w-full text-left" onClick={() => setOpen(true)} aria-label={`Ver cambios: ${entry.summary}`}>
            {head}
            <ChevronDown className="size-4 -rotate-90 text-muted-foreground" />
          </button>
        </Item>
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{entry.summary}</DrawerTitle>
              <DrawerDescription>
                {formatDayTime(entry.createdAt)} · {entry.actorName}
              </DrawerDescription>
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <ChangeList entry={entry} />
            </div>
          </DrawerContent>
        </Drawer>
      </>
    );
  }
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Item size="sm">
        {head}
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" aria-label={open ? "Ocultar cambios" : "Ver cambios"}>
            Cambios
            <ChevronDown className={open ? "rotate-180 transition-transform" : "transition-transform"} />
          </Button>
        </CollapsibleTrigger>
      </Item>
      <CollapsibleContent className="px-4 pb-3">
        <div className="rounded-md bg-muted/50 p-3">
          <ChangeList entry={entry} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Línea de tiempo del registro de actividad (plan §8.3). */
export function ActivityTimeline({
  entries,
  showProperty = false,
  emptyText = "Todavía no hay actividad registrada.",
}: {
  entries: ActivityEntry[];
  showProperty?: boolean;
  emptyText?: string;
}) {
  if (!entries.length) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Sin actividad</EmptyTitle>
          <EmptyDescription>{emptyText}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ItemGroup className="rounded-lg border">
      {entries.map((entry, index) => (
        <div key={entry.id}>
          {index > 0 && <ItemSeparator />}
          <Entry entry={entry} showProperty={showProperty} />
        </div>
      ))}
    </ItemGroup>
  );
}
