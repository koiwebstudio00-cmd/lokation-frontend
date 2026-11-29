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
  reparacion: "Mantenimiento",
  consulta: "Consulta",
  reclamo: "Reclamo",
  otro: "Otro",
};
export type Solicitud = {
  id: string;
  number: number;
  /** Código único por inmobiliaria: TIPO-AAMM-NNNN (plan 2 §3.4). */
  code: string;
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
  assignee?: string | null;
  created_at?: string;
  requester_id?: string | null;
  unread?: boolean;
  last_message?: { body: string; internal: boolean; kind: string; fromClient: boolean; attachments: number } | null;
};
export type Contacto = { id: string; nombre: string; telefono: string | null; email: string | null };
export type ArchivoSolicitud = {
  id: string;
  nombre: string;
  mime: string;
  size: number;
};
export type Hilo = {
  item: Solicitud;
  /** Solo para el equipo (plan 2 §3.4). */
  contacts?: { tenant: Contacto | null; owner: Contacto | null };
  requesterId?: string | null;
  others?: number;
  files?: (ArchivoSolicitud & { created_at: string; from_client: boolean })[];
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
