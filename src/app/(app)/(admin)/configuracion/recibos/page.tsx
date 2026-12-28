import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ReceiptSettingsForm, type ReceiptSettings } from "@/components/settings/receipt-settings";
import { apiFetch } from "@/lib/api";

export const metadata = { title: "Recibos de alquiler — Cubiko AI" };

export default async function ReceiptSettingsPage() {
  const { settings } = await apiFetch<{ settings: ReceiptSettings }>("/v1/rental-receipt-settings");
  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <Link href="/configuracion?seccion=mi-inmobiliaria" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
        <ChevronLeft className="size-4" /> Mi inmobiliaria
      </Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Recibos de alquiler</h1>
        <p className="text-sm text-muted-foreground">
          Cada cobro genera su recibo en PDF con el logo, el nombre y los datos de contacto de tu inmobiliaria. Si no cargaste un logo, sale el de Cubiko.
        </p>
      </div>
      <ReceiptSettingsForm settings={settings} />
    </div>
  );
}
