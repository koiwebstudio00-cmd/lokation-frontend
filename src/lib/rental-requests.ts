export const estados = {
  nueva: "Nueva",
  en_curso: "En curso",
  esperando_cliente: "Esperando al cliente",
  resuelta: "Resuelta",
  cancelada: "Cancelada",
};
export const prioridades = {
  urgente: "Urgente",
  alta: "Alta",
  normal: "Normal",
  baja: "Baja",
};
export const tipos = {
  reparacion: "Reparación",
  consulta: "Consulta",
  reclamo: "Reclamo",
  otro: "Otro",
};
export type Solicitud = {
  id: string;
  number: number;
  title: string;
  type: keyof typeof tipos;
  status: keyof typeof estados;
  priority: keyof typeof prioridades;
  requester: string;
  property: string;
  property_id: string;
  contract_id: string | null;
  awaiting_team: boolean;
  last_message_at: string;
  provider_name?: string;
  provider_phone?: string;
  cost?: string;
  cost_payer?: string;
  cost_currency?: string;
  assignee_user_id?: string;
};
export type ArchivoSolicitud = {
  id: string;
  nombre: string;
  mime: string;
  size: number;
};
export type Hilo = {
  item: Solicitud;
  messages: {
    id: string;
    kind: "evento" | "mensaje";
    body: string;
    author: string;
    role?: string;
    internal: boolean;
    created_at: string;
    attachments: ArchivoSolicitud[];
  }[];
};
export type ListaSolicitudes = {
  data: Solicitud[];
  meta: { page: number; limit: number; total: number };
};
export const tonoSolicitud = {
  nueva: "info",
  en_curso: "warning",
  esperando_cliente: "neutral",
  resuelta: "success",
  cancelada: "neutral",
} as const;
