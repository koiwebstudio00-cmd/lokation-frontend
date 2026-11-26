import Link from "next/link";
import { Button } from "./button";

export type PageTab = { href: string; label: string };

export function PageTabs({
  tabs,
  active,
  label,
}: {
  tabs: PageTab[];
  active: string;
  label: string;
}) {
  return (
    <nav
      aria-label={label}
      className="flex max-w-full gap-1 overflow-x-auto border-b pb-2"
    >
      {tabs.map((tab) => (
        <Button
          key={tab.href}
          asChild
          size="sm"
          variant={active === tab.href ? "secondary" : "ghost"}
          className="min-h-11 shrink-0"
        >
          <Link
            href={tab.href}
            aria-current={tab.href === active ? "page" : undefined}
          >
            {tab.label}
          </Link>
        </Button>
      ))}
    </nav>
  );
}
