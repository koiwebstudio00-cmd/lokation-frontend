export const clientRoles = ["inquilino", "propietario", "comprador", "garante", "contacto"] as const;
export type ClientRole = typeof clientRoles[number];
export const clientRoleLabels: Record<ClientRole, string> = { inquilino: "Inquilino", propietario: "Propietario", comprador: "Comprador", garante: "Garante", contacto: "Contacto" };
/** De la URL de la pantalla a la API. */
export const filtrosPersonas = ({ rol, q }: { rol?: string; q?: string }) => ({
  role: rol && [...clientRoles, "alquiler"].includes(rol) ? rol : undefined, estado: rol === "eliminadas" ? rol : undefined, q
});
export type Client = { id: string; nombre: string; email: string | null; telefono: string | null; roles: ClientRole[] };
export type ClientContract = { id: string; status: string; startDate: string; endDate: string; monthlyRent: string; currency: string; property: { id: string; titulo: string } };
export type ClientDetail = Client & { ownedContracts: ClientContract[]; occupiedContracts: ClientContract[];
  commercialLinks: { leadId: string; createdAt: string; lead: { id: string; nombre: string; estado: string; createdAt: string; property: { id: string; titulo: string } | null } }[] };
