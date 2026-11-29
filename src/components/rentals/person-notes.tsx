"use client";

/**
 * Notas internas de una persona (plan 2 §3.5): las escribe el equipo, las ve
 * quien ve a la persona y no llegan al portal. Las edita o elimina quien las
 * escribió o el Admin; todo queda en la actividad.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { NotebookPen, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addPersonNote, deletePersonNote, editPersonNote, type PersonNote } from "@/actions/rental-people";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatDayTime } from "@/lib/rental-labels";

function NoteForm({ initial = "", label, submitLabel, onSubmit, onCancel }: {
  initial?: string; label: string; submitLabel: string; onSubmit: (body: string) => Promise<{ error?: string }>; onCancel?: () => void;
}) {
  const [body, setBody] = useState(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form className="space-y-2" onSubmit={(event) => {
      event.preventDefault();
      start(async () => {
        const result = await onSubmit(body);
        if (result.error) setError(result.error);
        else { setError(""); if (!initial) setBody(""); }
      });
    }}>
      <Field data-invalid={Boolean(error) || undefined}>
        <FieldLabel htmlFor={`nota-${initial ? "editar" : "nueva"}`} className="sr-only">{label}</FieldLabel>
        <Textarea id={`nota-${initial ? "editar" : "nueva"}`} rows={3} maxLength={4000} value={body} placeholder="Escribí una nota para el equipo…"
          onChange={(e) => setBody(e.target.value)} />
        {error && <FieldError>{error}</FieldError>}
      </Field>
      <div className="flex justify-end gap-2">
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>Cancelar</Button>}
        <Button type="submit" disabled={pending || !body.trim()}>{pending && <Spinner />}{submitLabel}</Button>
      </div>
    </form>
  );
}

export function PersonNotes({ personId, notes, meId, admin, readOnly }: {
  personId: string; notes: PersonNote[]; meId: string | undefined; admin: boolean; readOnly?: boolean;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Notas internas</CardTitle>
        <CardDescription>Las ve el equipo, no la persona. Quedan en la actividad.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!readOnly && (
          <NoteForm label="Nueva nota" submitLabel="Agregar nota" onSubmit={async (body) => {
            const result = await addPersonNote(personId, body);
            if (!result.error) { toast.success("Nota agregada"); router.refresh(); }
            return result;
          }} />
        )}
        {notes.length === 0 ? (
          <Empty className="border border-dashed py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon"><NotebookPen /></EmptyMedia>
              <EmptyTitle>Sin notas</EmptyTitle>
              <EmptyDescription>Anotá preferencias, acuerdos o lo que el equipo tenga que saber.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="rounded-lg border">
            {notes.map((note, i) => {
              const mine = admin || note.authorId === meId;
              return (
                <div key={note.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="items-start">
                    <ItemContent className="min-w-0 gap-1">
                      {editing === note.id ? (
                        <NoteForm initial={note.body} label="Editar nota" submitLabel="Guardar" onCancel={() => setEditing(null)} onSubmit={async (body) => {
                          const result = await editPersonNote(personId, note.id, body);
                          if (!result.error) { toast.success("Nota actualizada"); setEditing(null); router.refresh(); }
                          return result;
                        }} />
                      ) : (
                        <p className="text-sm whitespace-pre-wrap break-words">{note.body}</p>
                      )}
                      <ItemDescription className="tabular-nums">
                        {note.author} · {formatDayTime(note.createdAt)}
                        {note.updatedAt !== note.createdAt && " · editada"}
                      </ItemDescription>
                    </ItemContent>
                    {mine && !readOnly && editing !== note.id && (
                      <ItemActions className="gap-1">
                        <Button variant="ghost" size="icon" className="size-11 md:size-8" aria-label="Editar la nota" onClick={() => setEditing(note.id)}>
                          <Pencil />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-11 md:size-8" aria-label="Eliminar la nota"><Trash2 /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>¿Eliminar la nota?</AlertDialogTitle>
                              <AlertDialogDescription>Deja de verse en la ficha. Queda en la actividad.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
                              <Button variant="destructive" disabled={pending} onClick={() => start(async () => {
                                const result = await deletePersonNote(personId, note.id);
                                if (result.error) toast.error(result.error);
                                else { toast.success("Nota eliminada"); router.refresh(); }
                              })}>{pending && <Spinner />}Eliminar</Button>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </ItemActions>
                    )}
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  );
}
