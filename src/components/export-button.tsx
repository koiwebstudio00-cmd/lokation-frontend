import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Descarga la lista que se está viendo, con sus filtros. */
export function ExportButton({ href, query = {}, className }: { href: string; query?: Record<string, string | undefined>; className?: string }) {
  const filtros = new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])));
  return (
    <Button asChild variant="outline" className={cn("h-11 shrink-0 px-3 md:h-9", className)}>
      <a href={filtros.size ? `${href}?${filtros}` : href} download aria-label="Exportar la lista a Excel" title="Exportar a Excel"><Download /><span className="hidden sm:inline">Exportar</span></a>
    </Button>
  );
}
