export type PerfilFiscal = {
  dni: string | null;
  cuit: string | null;
  whatsapp: string | null;
  same_phone: boolean;
  modalidad: "transferencia" | "efectivo" | null;
  entidad: string | null;
  titular: string | null;
  cuenta: string | null;
};
export type FichaAdministrativa = {
  profile: PerfilFiscal | null;
  relations: { id: string; titulo: string; caracter: string }[];
  documents: {
    id: string;
    nombre: string;
    tipo: string;
    relation_id: string | null;
  }[];
  contracts: {
    id: string;
    titulo: string;
    propietario: boolean;
    inquilino: boolean;
    pagador: boolean;
    garante: boolean; currency: string; saldo: string|null; pagado: string|null; start_date:string; end_date:string; status:string;
  }[];
};
export type Pagador = {
  id: string;
  person_id: string;
  nombre: string;
  ended_at: string | null;
  motivo: string | null;
};
