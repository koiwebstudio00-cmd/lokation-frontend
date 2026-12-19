import Link from "next/link";
import { ListTodo } from "lucide-react";
import { apiFetch } from "@/lib/api";
import type { LeadDetalle } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TaskEditor, type Task, type TeamMember } from "./task-manager";

export async function TareasConsulta({ lead, admin }: { lead: LeadDetalle; admin: boolean }) {
  const { crmLectura } = await apiFetch<{crmLectura: boolean}>("/v1/leads/capacidades");
  if (!crmLectura) return null;
  const [tareas, equipo] = await Promise.all([
    apiFetch<{data: Task[]; meta: {total: number}}>("/v1/tasks", { query: { leadId: lead.id, sort: "due" } }),
    admin ? apiFetch<{data: TeamMember[]}>("/v1/users", { query: { estado: "activo" } }) : { data: [] }
  ]);
  const miembros = equipo.data.filter(m => m.rol === "admin" || (m.rol === "agente" && m.id === lead.assigned_to))
    .map(({id,nombre}) => ({id,nombre})).sort((a,b) => Number(b.id === lead.assigned_to) - Number(a.id === lead.assigned_to));
  if (!admin && !tareas.meta.total) return null;
  const href = "/tareas?leadId=" + lead.id;
  return <Card>
    <CardHeader className="flex-row flex-wrap items-center gap-2 space-y-0 py-3">
      <ListTodo className="size-4 text-primary" />
      <CardTitle className="mr-auto text-sm">Tareas · {tareas.meta.total}</CardTitle>
      {admin && <TaskEditor leadId={lead.id} members={miembros} />}
    </CardHeader>
    <CardContent className="space-y-3 text-sm">
      {tareas.data.slice(0,3).map(t => <div key={t.id} className="space-y-1">
        <p className="font-medium">{t.title}</p>
        <p className="text-xs text-muted-foreground">{t.assignedTo.nombre} · <span className="capitalize">{t.status.replace("_"," ")}</span>
          {t.dueDate && " · " + t.dueDate.slice(0,10).split("-").reverse().join("/")}</p>
      </div>)}
      {tareas.meta.total ? <Button asChild size="sm" variant="outline" className="w-full">
        <Link href={href} prefetch={false}>Ver tareas de la consulta</Link>
      </Button> : <p className="text-muted-foreground">Sin tareas vinculadas.</p>}
    </CardContent>
  </Card>;
}
