import type { Metadata } from "next";

// Personal file pages must never show up in search results.
export const metadata: Metadata = {
  title: "File tugasmu",
  robots: { index: false, follow: false, nocache: true },
};

export default function UserLayout({ children }: { children: React.ReactNode }) {
  return children;
}
