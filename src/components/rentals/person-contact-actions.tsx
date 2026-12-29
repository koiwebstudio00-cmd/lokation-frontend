import { Mail, Phone } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Button } from "@/components/ui/button";
import { waLink } from "@/lib/utils";
import { ItemActions } from "@/components/ui/item";

export type PersonContact = { email: string | null; telefono: string | null; whatsapp: string | null };

export function PersonContactActions({ name, contact }: { name: string; contact?: PersonContact }) {
  const dial = contact?.telefono?.replace(/[^\d+]/g, "");
  const phone = dial && /^\+?\d+$/.test(dial) ? dial : null;
  const whatsapp = contact?.whatsapp && /\d/.test(contact.whatsapp) ? waLink(contact.whatsapp) : null;
  const email = contact?.email?.trim();
  if (!email && !phone && !whatsapp) return null;

  return (
    <ItemActions className="flex-wrap gap-2">
      {whatsapp && <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${name}`}>
          <WhatsappIcon /> WhatsApp
        </a>
      </Button>}
      {phone && <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
        <a href={`tel:${phone}`} aria-label={`Llamar a ${name}`}><Phone /> Llamar</a>
      </Button>}
      {email && <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
        <a href={`mailto:${email}`} aria-label={`Enviar email a ${name}`}><Mail /> Enviar email</a>
      </Button>}
    </ItemActions>
  );
}
