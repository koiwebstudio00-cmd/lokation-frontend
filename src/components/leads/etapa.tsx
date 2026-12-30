import { Bot, CalendarDays, Handshake, MessagesSquare, PhoneOutgoing, RefreshCcw,
  Moon, CircleCheck, CircleX, type LucideIcon } from "lucide-react";
import { ETAPAS, type Etapa, type EstadoLead } from "@/lib/types";
import { LeadEstadoBadge } from "./estado-badge";
import { cn } from "@/lib/utils";

export const etapas = Object.keys(ETAPAS) as Etapa[];
export const estilo: Record<Etapa, [LucideIcon, string]> = {
  con_agente: [Bot, "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200"],
  para_contactar: [PhoneOutgoing, "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"],
  en_seguimiento: [MessagesSquare, "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"],
  visita: [CalendarDays, "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-200"],
  negociacion: [Handshake, "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"],
  dormida: [Moon, "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"],
  recontacto: [RefreshCcw, "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200"],
  ganada: [CircleCheck, "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"],
  perdida: [CircleX, "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200"],
};

export function EtapaBadge({ etapa, estado }: { etapa?: Etapa; estado: EstadoLead }) {
  if (!etapa || !estilo[etapa]) return <LeadEstadoBadge estado={estado} />;
  const [Icono, color] = estilo[etapa];
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium", color)}>
    <Icono className="size-3.5" />{ETAPAS[etapa]}
  </span>;
}
