import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Secciones de una pantalla, cada una con su dirección. */
export function SectionTabs({ label, items }: { label: string; items: { title: string; href: string; icon: LucideIcon; active: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex gap-4 overflow-x-auto border-b sm:gap-6">
      {items.map(({ title, href, icon: Icon, active }) => (
        <Link key={href} href={href} prefetch={false} aria-current={active ? "page" : undefined}
          className={cn("flex shrink-0 items-center gap-2 border-b-2 pt-1 pb-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
            active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
          <Icon aria-hidden className="hidden size-4 @sm:block" />
          {title}
        </Link>
      ))}
    </nav>
  );
}
