import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Bricolage_Grotesque } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import { InlineScript } from "@/components/InlineScript";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

// A localhost address left in the deployment's settings must never become the canonical one
const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;
const isLocal = !configuredUrl || /\/\/(localhost|127\.0\.0\.1)/.test(configuredUrl);
const siteUrl = isLocal && process.env.NODE_ENV === "production" ? "https://wert.web.id" : configuredUrl || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "wert.web.id — Cetak tugas di fotokopian tanpa WhatsApp",
    template: "%s · wert.web.id",
  },
  description:
    "Simpan file tugas sementara, buka dari komputer fotokopian dengan nama halamanmu, lalu langsung cetak. Tanpa login WhatsApp, file terhapus otomatis dalam 24 jam.",
  applicationName: "wert.web.id",
  openGraph: {
    title: "wert.web.id — Cetak tugas di fotokopian tanpa WhatsApp",
    description: "Ketik nama halamanmu di komputer fotokopian, buka file, lalu cetak. File terhapus otomatis dalam 24 jam.",
    siteName: "wert.web.id",
    locale: "id_ID",
    type: "website",
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6faf7" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1612" },
  ],
};

// Applies the saved theme (or the system preference) before first paint to avoid a flash.
const themeScript = `(function(){try{var t=localStorage.getItem("wert-theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${bricolage.variable} h-full antialiased`}
    >
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans" suppressHydrationWarning>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
