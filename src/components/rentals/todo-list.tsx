import Link from "next/link";
import { CalendarClock, HandCoins, MessageCircle, TrendingUp, Wallet, type LucideIcon } from "lucide-react";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { adjustmentLabels, formatDay, formatMoney, periodo, tipoSolicitud, toneSoft, type Tone } from "@/lib/rental-labels";
import { since, until, type Todo, type TodoKind } from "@/lib/rental-summary";
import { cn } from "@/lib/utils";

export const TODO_META: Record<TodoKind, { icon: LucideIcon; tone: Tone; label: string }> = {
  cobro: { icon: Wallet, tone: "danger", label: "Cobros vencidos" },
  ajuste: { icon: TrendingUp, tone: "info", label: "Ajustes" },
  vencimiento: { icon: CalendarClock, tone: "warning", label: "Vencimientos" },
  pago_propietario: { icon: HandCoins, tone: "success", label: "Pagos a propietarios" },
  solicitud: { icon: MessageCircle, tone: "warning", label: "Seguimiento pendiente" },
};

function TodoAction({ item }: { item: Todo }) {
  const contract = `/alquileres/contratos/${item.contractId}`;
  const link = (href: string, label: string) => (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{label}</Link>
    </Button>
  );
  switch (item.kind) {
    case "cobro":
      return <CollectDialog contractId={item.contractId!} chargeId={item.id} label="Cobrar" variant="outline" size="sm" />;
    case "ajuste":
      return link("/alquileres/ajustes", "Revisar ajuste");
    case "vencimiento":
      return link(`${contract}?accion=renovar`, "Renovar");
    case "pago_propietario":
      return link(`${contract}?tab=pagos`, "Pagar");
    case "solicitud":
      return link(`/alquileres/solicitudes/${item.id}`, "Ver solicitud");
  }
}

function todoText(item: Todo, today: string) {
  const money = item.amount && item.currency ? formatMoney(item.currency, item.amount) : null;
  switch (item.kind) {
    case "cobro":
      return { title: item.title, detail: `Venció ${since(item.date, today)} · alquiler ${periodo(item.period!)} · ${item.subtitle}`, money };
    case "ajuste":
      return { title: item.title, detail: `Ajuste ${adjustmentLabels[item.subtitle ?? ""] ?? item.subtitle ?? ""} desde ${periodo(item.date)}`, money };
    case "vencimiento":
      return { title: item.title, detail: `${item.subtitle ? `${item.subtitle} · ` : ""}vence el ${formatDay(item.date)} (${until(item.date, today)})`, money };
    case "pago_propietario":
      return { title: item.title, detail: `${item.subtitle} · pago${item.period ? ` de ${periodo(item.period)}` : ""} listo para transferir`, money };
    case "solicitud":
      return { title: item.title, detail: `${tipoSolicitud[item.subtitle ?? ""] ?? "Solicitud"} · seguimiento del ${formatDay(item.date)}`, money };
  }
}

/** Lo que hay que resolver en alquileres, con su acción en cada renglón. */
export function TodoList({ items, today }: { items: Todo[]; today: string }) {
  return (
    <ItemGroup className="@container">
      {items.map((item, i) => {
        const meta = TODO_META[item.kind];
        const text = todoText(item, today);
        return (
          <div key={`${item.kind}-${item.id}`} role="listitem">
            {i > 0 && <ItemSeparator />}
            <Item size="sm" className="px-0 @md:flex-nowrap">
              <ItemMedia variant="icon" className={cn("size-9 rounded-lg border-0", toneSoft[meta.tone])}>
                <meta.icon />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full"><span className="truncate">{text.title}</span></ItemTitle>
                <ItemDescription className="line-clamp-2">{text.detail}</ItemDescription>
              </ItemContent>
              <ItemActions className="ml-auto gap-3 @max-md:w-full @max-md:justify-between @max-md:pl-11.5 @md:flex-col @md:items-end @md:gap-1.5">
                {text.money && <span className="text-sm font-medium whitespace-nowrap tabular-nums">{text.money}</span>}
                <TodoAction item={item} />
              </ItemActions>
            </Item>
          </div>
        );
      })}
    </ItemGroup>
  );
}
