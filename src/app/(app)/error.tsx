"use client";

import { RefreshCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

/** Si una pantalla falla, el menú sigue disponible. */
export default function ErrorDePantalla({ retry }: { retry: () => void }) {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><TriangleAlert /></EmptyMedia>
        <EmptyTitle>No pudimos cargar esta pantalla</EmptyTitle>
        <EmptyDescription>Probá de nuevo en unos segundos. Si sigue igual, avisanos desde Feedback.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent><Button className="h-11 md:h-9" onClick={() => retry()}><RefreshCw />Reintentar</Button></EmptyContent>
    </Empty>
  );
}
