"use client";
import { Progress as Primitive } from "radix-ui";
import { cn } from "@/lib/utils";
export function Progress({
  value = 0,
  className,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  const percent = Math.min(100, Math.max(0, value ?? 0));
  return (
    <Primitive.Root
      data-slot="progress"
      value={percent}
      className={cn(
        "relative h-2 w-full overflow-hidden rounded-full bg-primary/20",
        className,
      )}
      {...props}
    >
      <Primitive.Indicator
        data-slot="progress-indicator"
        className="h-full w-full flex-1 bg-primary transition-all"
        style={{ transform: `translateX(-${100 - percent}%)` }}
      />
    </Primitive.Root>
  );
}
