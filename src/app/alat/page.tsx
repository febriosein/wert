import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolsHub } from "@/components/ToolsHub";

export const metadata: Metadata = {
  title: "Alat PDF — gabung, kompres, ubah Word ke PDF",
  description:
    "Alat gratis untuk merapikan file tugas sebelum dicetak: gabung, pisah, kompres, foto ke PDF, nomor halaman, dan lainnya. Banyak yang bekerja langsung di perangkatmu.",
};

export default function ToolsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar rememberUser />
      <main className="flex-1">
        <Suspense fallback={<div className="mx-auto h-96 w-full max-w-[1120px]" />}>
          <ToolsHub />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
