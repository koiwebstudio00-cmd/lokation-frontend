import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { NewTask } from "@/components/tasks/task-editor";
import { apiFetch, getCurrentUser } from "@/lib/api";
import type { Miembro } from "@/lib/tareas";

export const metadata = { title: "Nueva tarea — Cubiko AI" };

export default async function NuevaTareaPage() {
  const me = await getCurrentUser();
  if (me?.rol !== "admin") redirect("/tareas");
  const { data } = await apiFetch<{ data: Miembro[] }>("/v1/users", { query: { estado: "activo" } });
  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 space-y-5">
      <Link href="/tareas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ChevronLeft className="size-4" /> Tareas</Link>
      <h1 className="text-2xl font-semibold tracking-tight">Nueva tarea</h1>
      <NewTask me={me.id} volver="/tareas" members={data.map(({ id, nombre, rol }) => ({ id, nombre, rol }))} />
    </div>
  );
}
