import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { FormPlantilla } from "@/components/whatsapp/template-form";
import { getCurrentUser } from "@/lib/api";

export const metadata = { title: "Nueva plantilla — Cubiko AI" };

export default async function NuevaPlantillaPage() {
  const user = await getCurrentUser();
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-5">
      <Link href="/whatsapp/plantillas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ChevronLeft className="size-4" /> Plantillas</Link>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Nueva plantilla</h1>
        <p className="text-sm text-muted-foreground">Escribí el mensaje como lo dirías vos. Meta lo revisa antes de que se pueda usar.</p>
      </div>
      <FormPlantilla inmobiliaria={user?.tenant?.nombre ?? "tu inmobiliaria"} />
    </div>
  );
}
