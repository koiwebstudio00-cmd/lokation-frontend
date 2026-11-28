"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";

/**
 * «Editar» de una tarjeta de lectura (plan §6.3, «Ver primero, editar
 * después»): abre un panel lateral (drawer en celular) solo con los campos de
 * esa tarjeta. Con `param`, también se abre desde la URL (?editar=<param>).
 */
export function CardEditor({
  title,
  description,
  param,
  children,
}: {
  title: string;
  description?: string;
  param?: string;
  children: React.ReactNode;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(Boolean(param && params.get("editar") === param));
  function change(next: boolean) {
    setOpen(next);
    if (!next && param && params.get("editar") === param) {
      const query = new URLSearchParams(params);
      query.delete("editar");
      router.replace(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false });
    }
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={change} desktop="sheet">
      <ResponsiveDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="-my-1 h-11 shrink-0 md:h-8">
          <Pencil />
          Editar
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          {description && <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
