"use client";

/**
 * An inline script that runs during HTML parsing (before first paint) on a full page
 * load, without React's development warning about rendering <script> tags.
 * On the server it is a real script; on the client it becomes inert text, and
 * suppressHydrationWarning accepts the type difference.
 * Pattern from node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md.
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
