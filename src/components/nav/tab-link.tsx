"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";

/** En el celular las secciones no entran todas: la abierta queda a la vista. */
export function TabLink({ active, ...props }: { active: boolean; href: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => { if (active) ref.current?.scrollIntoView({ inline: "center", block: "nearest" }); }, [active]);
  return <Link ref={ref} prefetch={false} aria-current={active ? "page" : undefined} {...props} />;
}
