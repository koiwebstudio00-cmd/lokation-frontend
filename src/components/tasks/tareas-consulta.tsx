import type { LeadDetalle } from "@/lib/types";
import { TareasVinculadas } from "./tareas-vinculadas";

/** La puede llevar un administrador o el vendedor actual de la consulta. */
export function TareasConsulta({ lead, admin }: { lead: LeadDetalle; admin: boolean }) {
  return <TareasVinculadas leadId={lead.id} admin={admin} me={lead.assigned_to ?? undefined}
    filtrar={(m) => m.rol === "admin" || (m.rol === "agente" && m.id === lead.assigned_to)} />;
}
