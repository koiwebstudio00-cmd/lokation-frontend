"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ESTADOS_FEEDBACK, TIPOS_FEEDBACK } from "@/lib/types";

const TODO = "todo";

/** Pestañas por tipo, buscador y filtro por estado. Todo vive en la URL. */
export function FeedbackFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== TODO) params.set(key, value);
    else params.delete(key);
    params.delete("pagina");
    params.delete("publicar");
    router.replace(`${pathname}?${params.toString()}`);
  }

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      if ((searchParams.get("q") ?? "") !== q) setParam("q", q);
    }, 400);
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilters = ["q", "estado"].some((k) => searchParams.get(k));
  const tipoActual = searchParams.get("tipo") ?? TODO;

  return (
    <div className="space-y-3">
      <Tabs value={tipoActual} onValueChange={(v) => setParam("tipo", v)} className="@container">
        <TabsList aria-label="Tipo de publicación" className="grid w-full grid-cols-2 gap-1 group-data-[orientation=horizontal]/tabs:h-auto @min-[20rem]:grid-cols-4">
          {[{ value: TODO, label: "Todo" }, ...TIPOS_FEEDBACK].map((t) => (
            <TabsTrigger key={t.value} value={t.value} className="h-9 after:hidden">
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por título o descripción..."
            className="pl-9"
            aria-label="Buscar"
          />
        </div>
        <NativeSelect
          aria-label="Estado"
          value={searchParams.get("estado") ?? ""}
          onChange={(e) => setParam("estado", e.target.value)}
          className="sm:w-48"
        >
          <NativeSelectOption value="">Todos los estados</NativeSelectOption>
          {ESTADOS_FEEDBACK.map((e) => (
            <NativeSelectOption key={e.value} value={e.value}>
              {e.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {hasFilters && (
          <Button
            variant="ghost"
            onClick={() => {
              setQ("");
              router.replace(tipoActual !== TODO ? `${pathname}?tipo=${tipoActual}` : pathname);
            }}
          >
            <X /> Limpiar
          </Button>
        )}
      </div>
    </div>
  );
}
