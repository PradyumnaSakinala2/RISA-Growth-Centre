import type { Metadata } from "next";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "MERIDIAN | Sponsorship Growth & Operations",
  description: "MERIDIAN — Geographic alumni outreach, regional team allocation, and sponsorship growth operating system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-bg-main text-text-primary font-sans antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
