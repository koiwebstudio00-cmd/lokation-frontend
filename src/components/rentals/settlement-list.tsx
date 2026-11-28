import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { formatDay, formatMoney, periodo, type BadgeVariant } from "@/lib/rental-labels";
import { ReceiptUpload, SettlementPay } from "./payment-detail";

export type Settlement = {
  id: string; contract_id: string; period: string; property: string; owner: string | null; gross: string; commission: string;
  expenses: string; net: string; currency: string; status: string; paid_at: string | null;
  attachments: { id: string; name: string; mime: string; kind: string }[];
};
export const SETTLEMENT_STATE: Record<string, [string, BadgeVariant]> = {
  preparada: ["Por pagar", "warning"], pagada: ["Pagado", "success"], cancelada: ["Cancelado", "secondary"],
};

/**
 * Pagos a propietarios (plan §6.6): período, propietario, cobrado, comisión,
 * gastos, neto y estado, con registrar pago y adjuntar comprobante o factura.
 * Se usa en Pagos → A propietarios y en la ficha de la persona.
 */
export function SettlementList({ rows }: { rows: Settlement[] }) {
  return (
    <ItemGroup className="rounded-lg border bg-card">
      {rows.map((s, i) => {
        const [label, variant] = SETTLEMENT_STATE[s.status] ?? [s.status, "secondary" as const];
        const invoice = s.attachments.find((a) => a.kind === "factura");
        const receipt = s.attachments.find((a) => a.kind === "comprobante");
        return (
          <div key={s.id}>
            {i > 0 && <ItemSeparator />}
            <Item size="sm">
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full truncate">{s.owner ?? "Propietario"} · {periodo(s.period)}</ItemTitle>
                <ItemDescription className="truncate">
                  <Link href={`/alquileres/contratos/${s.contract_id}?tab=pagos`} className="hover:underline">{s.property}</Link>
                </ItemDescription>
                <ItemDescription className="tabular-nums">
                  Cobrado {formatMoney(s.currency, s.gross)} · comisión {formatMoney(s.currency, s.commission)} · gastos {formatMoney(s.currency, s.expenses)}
                </ItemDescription>
              </ItemContent>
              <ItemActions className="flex-col items-end gap-1">
                <span className="text-sm font-medium tabular-nums">Neto {formatMoney(s.currency, s.net)}</span>
                <Badge variant={variant}>{label}{s.paid_at ? ` ${formatDay(s.paid_at)}` : ""}</Badge>
              </ItemActions>
              <div className="flex basis-full flex-wrap gap-2">
                {s.status === "preparada" && (
                  <SettlementPay contractId={s.contract_id} id={s.id} label={`${s.owner ?? "Propietario"} · ${periodo(s.period)} · neto ${formatMoney(s.currency, s.net)}`} />
                )}
                {s.status !== "cancelada" && (
                  <>
                    <ReceiptUpload settlementId={s.id} kind="comprobante" label={receipt ? "Reemplazar comprobante" : "Adjuntar comprobante"} />
                    <ReceiptUpload settlementId={s.id} kind="factura" label={invoice ? "Reemplazar factura" : "Adjuntar factura"} />
                  </>
                )}
                {[receipt, invoice].filter((a): a is NonNullable<typeof a> => Boolean(a)).map((a) => (
                  <a key={a.id} href={`/api/comprobantes/${a.id}?preview=1`} target="_blank" rel="noopener noreferrer"
                    className="inline-flex h-11 items-center text-sm underline-offset-4 hover:underline md:h-9">
                    {a.kind === "factura" ? "Ver factura" : "Ver comprobante"}
                  </a>
                ))}
              </div>
            </Item>
          </div>
        );
      })}
    </ItemGroup>
  );
}
