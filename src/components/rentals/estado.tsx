import { StatusBadge } from "@/components/ui/status-badge";
import { etiquetas } from "@/lib/rental-labels";
export function Estado({ value }: { value?: string | null }) {
  const [label, tone] = etiquetas[value ?? ""] ?? ["Sin cargo", "neutral"];
  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}
