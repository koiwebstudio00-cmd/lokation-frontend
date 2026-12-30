import { PlanFeature } from "@/components/account/plan-feature";

export default function RentalLayout({ children }: { children: React.ReactNode }) {
  return <section className="min-w-0 space-y-6"><PlanFeature funcion="alquileres">{children}</PlanFeature></section>;
}
