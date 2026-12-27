import { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolPage } from "@/components/tools/ToolPage";
import { TOOL_TASKS, getTool, isHere } from "@/lib/tools/registry";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// One static page per tool that runs on wert; other addresses are 404
export const dynamicParams = false;

export function generateStaticParams() {
  return TOOL_TASKS.filter(isHere).map((t) => ({ slug: t.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const tool = getTool((await params).slug)!;
  return {
    title: `${tool.title} gratis, tanpa unggah`,
    description: `${tool.description} Langsung di browser, tanpa daftar, dan file tidak diunggah ke mana pun.`,
    alternates: { canonical: `/alat/${tool.id}` },
  };
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar rememberUser />
      <main className="flex-1">
        <Suspense fallback={<div className="h-96" />}>
          <ToolPage key={slug} slug={slug} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
