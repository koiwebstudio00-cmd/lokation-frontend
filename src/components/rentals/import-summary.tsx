import { Banknote, CalendarDays, Clock3, MapPin, Sparkles, TrendingUp, TriangleAlert, Users } from "lucide-react";
import { readingNotes, type ImportDetail } from "@/lib/importar-contrato";
import { adjustmentLabels, formatDay, formatMoney } from "@/lib/rental-labels";

/** «Datos detectados»: lo que dice el PDF, sin los cambios que haga quien revisa. */
export function ImportSummary({ detail }: { detail: ImportDetail }) {
  const r = detail.reading;
  if (!r) return null;
  const { metodo, frecuencia_meses: months } = r.actualizacion;
  const people = r.personas.length;
  const fields = [
    [MapPin, "Inmueble", [r.propiedad.direccion, r.propiedad.unidad, r.propiedad.localidad].filter(Boolean).join(", "), "text-blue-600 dark:text-blue-400"],
    [Banknote, "Alquiler inicial del PDF", r.alquiler.importe ? formatMoney(r.alquiler.moneda ?? "ARS", r.alquiler.importe) : "", "text-emerald-600 dark:text-emerald-400"],
    [CalendarDays, "Vigencia", r.inicio || r.fin ? `${r.inicio ? formatDay(r.inicio) : "—"} al ${r.fin ? formatDay(r.fin) : "—"}` : "", "text-violet-600 dark:text-violet-400"],
    [Clock3, "Vencimiento", r.vencimiento_dia ? `Día ${r.vencimiento_dia}` : "", "text-orange-600 dark:text-orange-400"],
    [TrendingUp, "Ajuste", metodo ? `${adjustmentLabels[metodo] ?? metodo}${months ? ` · cada ${months} ${months === 1 ? "mes" : "meses"}` : ""}` : "", "text-cyan-600 dark:text-cyan-400"],
    [Users, "Participantes", people ? `${people} ${people === 1 ? "detectado" : "detectados"}` : "", "text-pink-600 dark:text-pink-400"],
  ] as const;
  const notes = readingNotes(detail);
  return (
    <section aria-label="Datos detectados" className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Datos detectados</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium"><Sparkles className="size-4" aria-hidden /> Leído con IA</span>
      </div>
      <dl className="grid gap-2 sm:grid-cols-2">
        {fields.map(([Icon, label, value, color]) => (
          <div key={label} className="min-w-0 rounded-lg bg-muted p-3">
            <dt className="flex items-center gap-2 text-xs text-muted-foreground"><Icon className={`size-4 ${color}`} aria-hidden /> {label}</dt>
            <dd className="mt-1 font-medium break-words">{value || <span className="text-status-warning-fg">A verificar</span>}</dd>
          </div>
        ))}
      </dl>
      {r.adendas.length > 0 && (
        <div className="grid min-w-0 gap-3 rounded-lg border border-violet-500/30 bg-violet-500/5 p-4 text-sm">
          <h3 className="font-semibold text-violet-700 dark:text-violet-300">Adendas detectadas · {r.adendas.length}</h3>
          {r.adendas.map((a, i) => (
            <div key={i} className="grid gap-1 border-t border-violet-500/20 pt-3 break-words">
              <strong className="font-medium">{a.fecha ? `Adenda del ${a.fecha}` : `Adenda ${i + 1}`}</strong>
              <p>{a.cambio}</p>
            </div>
          ))}
        </div>
      )}
      {notes.length > 0 && (
        <div className="rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg">
          <strong className="flex items-center gap-2"><TriangleAlert className="size-4 shrink-0" aria-hidden /> Para revisar</strong>
          <ul className="mt-1 list-disc space-y-1 pl-5 break-words">{notes.map((note, i) => <li key={i}>{note}</li>)}</ul>
        </div>
      )}
    </section>
  );
}
