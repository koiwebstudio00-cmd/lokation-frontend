"use client";

/**
 * Diálogo responsive de Alquileres (plan §3.3 y §4.2).
 *
 * Compone solo piezas de `ui/`:
 * - Celular (< 768 px, `useIsMobile`): `drawer` desde abajo. El contenido
 *   desplaza y el pie (botón de guardar) queda fijo al fondo del drawer.
 * - Tableta y escritorio: `dialog` (formularios cortos, por defecto) o `sheet`
 *   a la derecha (`desktop="sheet"`, formularios largos).
 *
 * Uso con formulario: envolver cuerpo y pie en `<form className="contents">`
 * para que el botón de envío del pie quede dentro del formulario.
 *
 *   <ResponsiveDialog open={open} onOpenChange={setOpen}>
 *     <ResponsiveDialogTrigger asChild><Button>Abrir</Button></ResponsiveDialogTrigger>
 *     <ResponsiveDialogContent>
 *       <ResponsiveDialogHeader>
 *         <ResponsiveDialogTitle>Título</ResponsiveDialogTitle>
 *         <ResponsiveDialogDescription>Descripción</ResponsiveDialogDescription>
 *       </ResponsiveDialogHeader>
 *       <form className="contents" action={...}>
 *         <ResponsiveDialogBody>…campos…</ResponsiveDialogBody>
 *         <ResponsiveDialogFooter>…botones…</ResponsiveDialogFooter>
 *       </form>
 *     </ResponsiveDialogContent>
 *   </ResponsiveDialog>
 */

import * as React from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type Mode = "drawer" | "dialog" | "sheet";

const ModeContext = React.createContext<Mode>("dialog");

function useMode() {
  return React.useContext(ModeContext);
}

type RootProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Contenedor en tableta y escritorio. En celular siempre es `drawer`. */
  desktop?: "dialog" | "sheet";
  children: React.ReactNode;
};

function ResponsiveDialog({ desktop = "dialog", ...props }: RootProps) {
  const isMobile = useIsMobile();
  const mode: Mode = isMobile ? "drawer" : desktop;
  const Root = mode === "drawer" ? Drawer : mode === "sheet" ? Sheet : Dialog;
  return (
    <ModeContext.Provider value={mode}>
      <Root {...props} />
    </ModeContext.Provider>
  );
}

function ResponsiveDialogTrigger(
  props: React.ComponentProps<typeof DialogTrigger>,
) {
  const mode = useMode();
  if (mode === "drawer") return <DrawerTrigger {...props} />;
  if (mode === "sheet") return <SheetTrigger {...props} />;
  return <DialogTrigger {...props} />;
}

function ResponsiveDialogClose(props: React.ComponentProps<typeof DialogClose>) {
  const mode = useMode();
  if (mode === "drawer") return <DrawerClose {...props} />;
  if (mode === "sheet") return <SheetClose {...props} />;
  return <DialogClose {...props} />;
}

function ResponsiveDialogContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const mode = useMode();
  if (mode === "drawer") {
    return (
      <DrawerContent className={cn("max-h-[90dvh]", className)}>
        {children}
      </DrawerContent>
    );
  }
  if (mode === "sheet") {
    return (
      <SheetContent className={cn("w-full gap-0 sm:max-w-lg", className)}>
        {children}
      </SheetContent>
    );
  }
  return (
    <DialogContent
      className={cn("flex flex-col gap-0 overflow-hidden p-0", className)}
    >
      {children}
    </DialogContent>
  );
}

function ResponsiveDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const mode = useMode();
  if (mode === "drawer") {
    return <DrawerHeader className={className} {...props} />;
  }
  if (mode === "sheet") {
    return <SheetHeader className={cn("border-b", className)} {...props} />;
  }
  return <DialogHeader className={cn("p-6 pr-12", className)} {...props} />;
}

function ResponsiveDialogTitle(props: React.ComponentProps<typeof DialogTitle>) {
  const mode = useMode();
  if (mode === "drawer") return <DrawerTitle {...props} />;
  if (mode === "sheet") return <SheetTitle {...props} />;
  return <DialogTitle {...props} />;
}

function ResponsiveDialogDescription(
  props: React.ComponentProps<typeof DialogDescription>,
) {
  const mode = useMode();
  if (mode === "drawer") return <DrawerDescription {...props} />;
  if (mode === "sheet") return <SheetDescription {...props} />;
  return <DialogDescription {...props} />;
}

/** Zona que desplaza. El encabezado y el pie quedan siempre a la vista. */
function ResponsiveDialogBody({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const mode = useMode();
  return (
    <div
      data-slot="responsive-dialog-body"
      className={cn(
        "min-h-0 flex-1 overflow-y-auto",
        mode === "dialog" ? "px-6 pb-6" : "p-4",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Pie con las acciones. Orden en el DOM: secundario primero, principal último.
 * En celular quedan a todo el ancho (44 px) con el principal arriba; en
 * escritorio, alineados a la derecha con el principal al final.
 */
function ResponsiveDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const mode = useMode();
  if (mode === "drawer") {
    return (
      <DrawerFooter
        className={cn(
          "flex-col-reverse border-t pb-[max(1rem,env(safe-area-inset-bottom))] *:h-11",
          className,
        )}
        {...props}
      />
    );
  }
  if (mode === "sheet") {
    return (
      <SheetFooter
        className={cn("border-t sm:flex-row sm:justify-end", className)}
        {...props}
      />
    );
  }
  return (
    <DialogFooter
      className={cn("border-t bg-muted/30 px-6 py-4", className)}
      {...props}
    />
  );
}

export {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
};
