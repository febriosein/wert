"use client";

import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FocusEntryButton() {
  return (
    <Button
      variant="primary"
      size="xl"
      onClick={() => {
        const input = document.getElementById("room-input") as HTMLInputElement | null;
        input?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => input?.focus({ preventScroll: true }), 350);
      }}
    >
      Buat halamanku
      <ArrowUp aria-hidden />
    </Button>
  );
}
