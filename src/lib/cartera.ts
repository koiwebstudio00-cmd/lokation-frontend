export type ResumenPropiedad = {
  rental_fee_category_id?: string | null;
  id: string;
  titulo: string;
  direccion: string | null;
  owner_name: string | null;
  owners: number;
  tenant_name: string | null;
  contract_id: string | null;
  end_date: string | null;
  occupancy: string;
  balance: string | null;
  currency: string | null;
  overdue: boolean;
  requests: number;
};
export type FichaAlquiler = {
  fee: string | null;
  currentRent: string | null;
  payer: string | null;
  guarantors: { id: string; nombre: string }[];
  payouts: import("@/components/rentals/financials").RentalSettlement[];
  property: {
    id: string;
    titulo: string;
    direccion: string | null;
    managed: boolean;
  };
  summary: ResumenPropiedad | null;
  owners: {
    person_id: string;
    nombre: string;
    capacity: string;
    percentage: string;
    contact: boolean;
    modalidad: string | null;
  }[];
  assignment: {
    user_id: string;
    nombre: string;
    created_at: string;
    reason: string;
  }[];
  contracts: {
    id: string;
    owner: string;
    renter: string;
    start_date: string;
    end_date: string;
    monthly_rent: string;
    currency: string;
    status: string;
  }[];
  periods: {
    id: string;
    contract_id: string;
    period: string;
    concept: string;
    currency: string;
    amount: string;
    balance: string;
    status: string;
  }[];
  services: import("@/components/rentals/service-account-form").RentalServiceAccount[];
  documents: { subject?:string|null;
    id: string;
    title: string;
    kind: string;
    visibility: string;
    createdAt: string;
  }[];
};
export type PeriodoCartera = {
  id: string;
  contract_id: string;
  titulo: string;
  period: string;
  concept: string;
  due_date: string;
  amount: string;
  currency: string;
  paid: string;
  balance: string;
  status: string;
};
export type Resultado<T> = {
  data: T[];
  meta: { total: number; page: number; limit: number };
};
