import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Tarjeta de Inicio. Crece hasta un alto máximo y lo que no entra se desliza por dentro; `fijo` queda siempre a la vista. */
export function HomeCard({ icon: Icon, title, action, fijo, children }: { icon: LucideIcon; title: string; action?: React.ReactNode; fijo?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="flex max-h-[30rem] min-w-0 flex-col overflow-hidden">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b py-2.5 pr-2 pl-4">
        <h2 className="flex min-w-0 items-center gap-2 font-semibold"><Icon className="size-5 shrink-0 text-primary" /><span className="truncate">{title}</span></h2>
        {action}
      </div>
      {fijo}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
    </Card>
  );
}
