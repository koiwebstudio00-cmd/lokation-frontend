"use client";

import Link from "next/link";
import { Label, Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item";

const config = {
  vigentes: { label: "Vigentes", color: "var(--status-success-solid)" },
  porVencer: { label: "Vencen en 90 días", color: "var(--status-warning-solid)" },
  borradores: { label: "Borradores", color: "var(--status-info-solid)" },
  rescindidos: { label: "Rescindidos este año", color: "var(--status-danger-solid)" },
} satisfies ChartConfig;

const links: Record<keyof typeof config, string> = {
  vigentes: "/alquileres/contratos?status=vigente",
  porVencer: "/alquileres/contratos?status=vigente&vence=90",
  borradores: "/alquileres/contratos?status=borrador",
  rescindidos: "/alquileres/contratos?status=rescindido",
};

export type Portfolio = { vigentes: number; porVencer: number; borradores: number; rescindidos: number; finalizados: number };

/** Estado de la cartera (plan 2 §3.1): anillo con leyenda que lleva a cada lista. */
export function PortfolioChart({ portfolio }: { portfolio: Portfolio }) {
  const keys = Object.keys(config) as (keyof typeof config)[];
  const data = keys.map((key) => ({ key, value: portfolio[key], fill: `var(--color-${key})` }));
  const active = portfolio.vigentes + portfolio.porVencer;
  return (
    // Se acomoda al ancho de la tarjeta: anillo arriba si es angosta, al costado si hay lugar.
    <div className="@container">
      <div className="grid items-center gap-4 @md:grid-cols-[10rem_1fr]">
        <ChartContainer config={config} className="mx-auto aspect-square h-40" aria-label="Estado de la cartera">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="key" hideLabel />} />
            <Pie data={data.filter((d) => d.value > 0)} dataKey="value" nameKey="key" innerRadius={48} outerRadius={70} strokeWidth={2}>
              <Label
                content={({ viewBox }) =>
                  viewBox && "cx" in viewBox && "cy" in viewBox ? (
                    <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-semibold">{active}</tspan>
                      <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 20} className="fill-muted-foreground text-xs">vigentes</tspan>
                    </text>
                  ) : null
                }
              />
            </Pie>
          </PieChart>
        </ChartContainer>
        <ItemGroup>
          {keys.map((key) => (
            <Item key={key} asChild size="sm" className="px-1 py-1.5">
              <Link href={links[key]}>
                <ItemContent>
                  <ItemTitle className="font-normal">
                    <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: config[key].color }} aria-hidden="true" />
                    {config[key].label}
                  </ItemTitle>
                </ItemContent>
                <ItemActions className="text-sm font-medium tabular-nums">{portfolio[key]}</ItemActions>
              </Link>
            </Item>
          ))}
        </ItemGroup>
      </div>
    </div>
  );
}
