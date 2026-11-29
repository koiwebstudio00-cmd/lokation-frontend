import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ff5a00" };

export const metadata: Metadata = {
  title: "Cubiko AI",
  description: "Plataforma de gestión inmobiliaria",
  icons: {
    icon: "/icon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
  // App instalada en iPhone (PWA): nombre bajo el ícono y barra de estado. El
  // manifiesto lo arma src/app/manifest.ts.
  appleWebApp: {
    capable: true,
    title: "Cubiko",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
