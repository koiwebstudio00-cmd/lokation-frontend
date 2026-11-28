"use client";

import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatMoney } from "@/lib/rental-labels";

const config = {
  cobrado: { label: "Cobrado", color: "var(--status-success-solid)" },
  pendiente: { label: "Pendiente", color: "var(--status-warning-solid)" },
} satisfies ChartConfig;

/** Cobranza de los últimos 6 meses (plan 2 §3.1): cobrado y pendiente apilados, de una moneda. */
export function CollectionsChart({
  currency,
  points,
}: {
  currency: string;
  points: { month: string; expected: string; collected: string }[];
}) {
  const data = points.map((p) => ({
    mes: new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" }).format(new Date(p.month)),
    cobrado: Number(p.collected),
    pendiente: Math.max(0, Number(p.expected) - Number(p.collected)),
  }));
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full" aria-label={`Cobranza de los últimos 6 meses en ${currency}`}>
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span className="size-2.5 rounded-[2px]" style={{ background: `var(--color-${String(name)})` }} />
                    {config[name as keyof typeof config]?.label}
                  </span>
                  <span className="font-medium tabular-nums">{formatMoney(currency, Number(value))}</span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="cobrado" stackId="mes" fill="var(--color-cobrado)" />
        <Bar dataKey="pendiente" stackId="mes" fill="var(--color-pendiente)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
