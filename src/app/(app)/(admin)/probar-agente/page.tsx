import { ProbarAgente } from "@/components/agente/probar-agente";
import { getConversacionesPrueba } from "@/lib/queries";

export const metadata = { title: "Probar agente — Cubiko AI" };

export default async function ProbarAgentePage() {
  const conversaciones = await getConversacionesPrueba();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Probar agente</h1>
        <p className="text-sm text-muted-foreground">
          Probá las instrucciones de Martina con el catálogo de tu inmobiliaria. El historial queda en el probador y las respuestas se muestran solo acá.
        </p>
      </div>
      <ProbarAgente conversaciones={conversaciones} />
    </div>
  );
}
