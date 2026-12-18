import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pusat bantuan",
  description: "Cara memakai wert.web.id: membuat halaman, mengirim file dari HP, mencetak di fotokopian, PIN, dan hapus otomatis.",
};

export default function BantuanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
