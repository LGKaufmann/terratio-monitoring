import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Terratio Monitoring",
  description: "Monitoreo de plagas en lotes, con y sin conexión.",
  icons: {
    icon: "/icons/terratio-192.png",
    apple: "/icons/terratio-180.png",
  },
  appleWebApp: { capable: true, title: "Terratio" },
};

export const viewport: Viewport = { themeColor: "#163d31" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
