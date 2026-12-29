import Link from "next/link";
import { ListTodo } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { todayAR } from "@/lib/rental-labels";
import type { ListaTareas, Miembro, PropiedadTarea } from "@/lib/tareas";
import { TaskEditor } from "./task-editor";
import { TaskList } from "./task-list";

/** Tareas de una consulta o de una propiedad, dentro de su ficha. */
export async function TareasVinculadas({ leadId, property, admin, me, filtrar = () => true }: {
  leadId?: string; property?: PropiedadTarea; admin: boolean; me?: string; filtrar?: (m: Miembro) => boolean;
}) {
  const filtro = leadId ? { leadId } : { propertyId: property!.id };
  const [{ data, meta }, equipo] = await Promise.all([
    apiFetch<ListaTareas>("/v1/tasks", { query: { ...filtro, limit: 3 } }),
    admin ? apiFetch<{ data: Miembro[] }>("/v1/users", { query: { estado: "activo" } }) : { data: [] }
  ]);
  if (!admin && !meta.total) return null;
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center gap-2 space-y-0 py-3">
        <ListTodo className="size-4 text-primary" aria-hidden />
        <CardTitle className="mr-auto text-sm">Tareas · {meta.total}</CardTitle>
        {admin && <TaskEditor leadId={leadId} property={property} me={me} members={equipo.data.filter(filtrar).map(({ id, nombre, rol }) => ({ id, nombre, rol }))} />}
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {data.length ? <TaskList enFicha tareas={data} hoy={todayAR()} equipo={equipo.data.length > 1} /> : <p className="text-muted-foreground">Sin tareas vinculadas.</p>}
        {meta.total > data.length && (
          <Button asChild variant="outline" className="h-11 w-full md:h-8">
            <Link href={`/tareas?estado=todas&${leadId ? `leadId=${leadId}` : `propiedad=${property!.id}`}`} prefetch={false}>Ver las {meta.total}</Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
