export type RentalContract = {
  id: string;
  status: "borrador" | "vigente" | "finalizado" | "rescindido";
  startDate: string;
  endDate: string;
  monthlyRent: string;
  terms?: { commissionRate: string; commissionBasis: string; adjustmentMethod: string; frequencyMonths: number | null; fixedPercent: string | null }[];
  outstanding?:string;
  nextDue?:string|null;
  currentRent?: string;
  currentRentSince?: string;
  currency: "ARS" | "USD";
  dueDay: number;
  createdAt: string;
  closedAt: string | null;
  createdById?: string;
  terminationDate?: string | null;
  terminatedBy?: "inquilino" | "propietario" | "mutuo" | null;
  terminationReason?: string | null;
  deletedAt?: string | null;
  deleteReason?: string | null;
  property: { id: string; titulo: string; slug: string; managed?: boolean };
  owner: { id: string; nombre: string; canOpenProfile?: boolean };
  tenantPerson: { id: string; nombre: string; canOpenProfile?: boolean };
};

export function contractDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

export function contractAmount(value: string) {
  const [whole, cents = ""] = value.split(".");
  return `${new Intl.NumberFormat("es-AR").format(BigInt(whole))},${cents.padEnd(2, "0").slice(0, 2)}`;
}
