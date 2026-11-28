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
  esperado: { label: "Esperado", theme: { light: "var(--chart-3)", dark: "var(--muted-foreground)" } },
  cobrado: { label: "Cobrado", color: "var(--chart-1)" },
} satisfies ChartConfig;

/** Cobros de los últimos 6 meses: esperado vs. cobrado, de una moneda (plan §6.1). */
export function CollectionsChart({
  currency,
  points,
}: {
  currency: string;
  points: { month: string; expected: string; collected: string }[];
}) {
  const data = points.map((p) => ({
    mes: new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" }).format(new Date(p.month)),
    esperado: Number(p.expected),
    cobrado: Number(p.collected),
  }));
  return (
    <ChartContainer config={config} className="aspect-auto h-52 w-full" aria-label={`Cobros de los últimos 6 meses en ${currency}`}>
      <BarChart data={data} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="mes" tickLine={false} axisLine={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">{config[name as keyof typeof config]?.label}</span>
                  <span className="font-medium tabular-nums">{formatMoney(currency, Number(value))}</span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="esperado" fill="var(--color-esperado)" radius={4} />
        <Bar dataKey="cobrado" fill="var(--color-cobrado)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
