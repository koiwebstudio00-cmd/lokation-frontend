"use client";
import { usePathname } from "next/navigation";
import { rentalNavigation } from "@/lib/rental-navigation";
import { PageTabs } from "@/components/ui/page-tabs";

export function RentalsNav() {
  const path = usePathname();
  const active = rentalNavigation.find(
    (tab) =>
      tab.href === path ||
      tab.incluye?.some((prefix) => path.startsWith(prefix)),
  );
  return (
    <PageTabs
      tabs={rentalNavigation}
      active={active?.href ?? ""}
      label="Navegación de alquileres"
    />
  );
}
