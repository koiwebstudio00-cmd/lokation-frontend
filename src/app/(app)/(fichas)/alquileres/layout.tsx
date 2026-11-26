import { RentalsNav } from "@/components/rentals/rentals-nav";

export default function RentalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-6">
      <RentalsNav />
      {children}
    </section>
  );
}
