"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ComboboxOption } from "./combobox";

/** Opciones remotas para un combobox: primera página al abrir y búsqueda con espera. `load` tiene que ser estable. */
export function useRemoteOptions(load: (q: string) => Promise<ComboboxOption[]>) {
  const [options, setOptions] = useState<ComboboxOption[]>([]);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useCallback((q: string) => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(async () => {
      setOptions(await load(q));
      setLoading(false);
    }, q ? 300 : 0);
  }, [load]);
  useEffect(() => {
    let active = true;
    load("").then((result) => {
      if (!active) return;
      setOptions(result);
      setLoading(false);
    });
    return () => {
      active = false;
      clearTimeout(timer.current);
    };
  }, [load]);
  return { options, loading, search };
}
