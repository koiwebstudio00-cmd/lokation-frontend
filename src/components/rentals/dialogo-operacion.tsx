"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";
export function DialogoOperacion({
  titulo,
  descripcion,
  children,
  confirmar = false,
}: {
  titulo: string;
  descripcion: string;
  children: React.ReactNode;
  confirmar?: boolean;
}) {
  if (confirmar)
    return (
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">{titulo}</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{titulo}</AlertDialogTitle>
            <AlertDialogDescription>{descripcion}</AlertDialogDescription>
          </AlertDialogHeader>
          {children}
          <AlertDialogCancel>Volver</AlertDialogCancel>
        </AlertDialogContent>
      </AlertDialog>
    );
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">{titulo}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
