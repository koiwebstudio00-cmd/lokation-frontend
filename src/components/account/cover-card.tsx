import { Logo } from "@/components/logo";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Tarjeta de presentación: franja de color y la imagen encima. */
export function CoverCard({ media, title, description, className, children }: { media: React.ReactNode; title: React.ReactNode; description?: React.ReactNode; className?: string; children?: React.ReactNode }) {
  return (
    <Card className={cn("overflow-hidden rounded-2xl", className)}>
      <div aria-hidden className="relative isolate h-24 overflow-hidden bg-[color-mix(in_oklch,var(--primary),black_18%)] dark:bg-[color-mix(in_oklch,var(--primary),black_28%)]">
        <Logo className="absolute top-4 right-4 size-44 text-white/10" />
      </div>
      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="relative -mt-11 w-fit rounded-2xl border-4 border-card bg-card">{media}</div>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight break-words">{title}</h2>
        {description && <div className="mt-1 text-sm break-words text-muted-foreground">{description}</div>}
        {children}
      </div>
    </Card>
  );
}
