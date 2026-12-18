"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { MousePointer2 } from "lucide-react";
import { isImageExt, kindOf, linkUrlOf, cleanExt, type FileItem } from "@/lib/file-types";
import { getLinkPlatformInfo, type LinkPlatform } from "@/lib/links";
import { cn } from "@/lib/utils";

/*
 * Format-shaped file art for the file cards: every file is drawn as the thing it is
 * (a folded PDF page, a Word page, a spreadsheet, a slide deck, a polaroid, a zipped
 * folder, a browser window for links). Decorative only — the card carries the name,
 * type and actions as real text. Each piece reacts to hovering its card (`group`).
 * Paper and ink colours are fixed so documents look like paper in both themes.
 */

const MOVE =
  "transition-[translate,rotate,scale,opacity] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none";
const LIFT = "drop-shadow-[0_6px_10px_rgb(20_36_27/0.18)] dark:drop-shadow-[0_8px_14px_rgb(0_0_0/0.55)]";
const FOLD = 14; // px, dog-ear size on PDF pages

const INK = {
  pdf: "#e5484d",
  doc: "#3b82f6",
  sheet: "#16a34a",
  slide: "#f97316",
  image: "#8b5cf6",
  archive: "#7c8a82",
  link: "#0e9f9a",
};

export function FileArt({ file }: { file: FileItem }) {
  const kind = kindOf(file);
  return (
    // Nudged up a little so the expiry chip in the bottom-left corner never covers the art.
    <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center pb-[15%] pt-[3%]">
      {kind === "pdf" ? (
        <PdfArt />
      ) : kind === "doc" ? (
        <DocArt />
      ) : kind === "sheet" ? (
        <SheetArt />
      ) : kind === "slide" ? (
        <SlideArt />
      ) : kind === "image" && isImageExt(file.ext) ? (
        <ImageArt id={file.id} />
      ) : kind === "archive" ? (
        <ZipArt />
      ) : kind === "link" ? (
        <LinkArt url={linkUrlOf(file)} />
      ) : (
        <OtherArt ext={cleanExt(file.ext) || "file"} />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Building blocks */

/** A sheet of paper. The outer layer casts the shadow, the inner one is clipped (dog-ear). */
function Paper({
  className,
  inner,
  fold,
  style,
  children,
}: {
  className?: string;
  inner?: string;
  fold?: boolean;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className={cn("absolute inset-0", LIFT, MOVE, className)} style={style}>
      <div
        className={cn("relative size-full overflow-hidden rounded-[5px] bg-paper", inner)}
        style={
          fold
            ? { clipPath: `polygon(0 0, calc(100% - ${FOLD}px) 0, 100% ${FOLD}px, 100% 100%, 0 100%)` }
            : undefined
        }
      >
        {children}
        {fold && (
          <span
            className="absolute right-0 top-0 rounded-bl-[3px] bg-[linear-gradient(to_top_right,#d9d2c2_50%,transparent_50%)]"
            style={{ width: FOLD, height: FOLD }}
          />
        )}
      </div>
    </div>
  );
}

function Line({ w, strong, className, style }: { w: string; strong?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span
      className={cn("block h-[3.4%] min-h-[3px] shrink-0 rounded-full", strong ? "bg-paper-ink/55" : "bg-paper-ink/15", className)}
      style={{ width: w, ...style }}
    />
  );
}

function Tag({ color, children, className }: { color: string; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn("inline-block w-fit rounded-[3px] px-1 py-px text-[8px] font-bold leading-none tracking-wide text-white sm:text-[9px]", className)}
      style={{ backgroundColor: color }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* PDF: a page with a folded corner and a second page that slides out on hover */

function PdfArt() {
  return (
    <div className="relative aspect-[1/1.32] h-[94%]">
      <Paper className="rotate-[7deg] group-hover:translate-x-[16%] group-hover:rotate-[13deg]">
        <div className="flex h-full flex-col gap-[5%] p-[12%] pt-[30%]">
          {["70%", "90%", "84%", "60%"].map((w, i) => (
            <Line key={i} w={w} />
          ))}
        </div>
      </Paper>
      <Paper fold className="-rotate-[3deg] group-hover:-translate-y-[5%] group-hover:rotate-0">
        <div className="flex h-full flex-col gap-[5%] p-[12%]">
          <Tag color={INK.pdf}>PDF</Tag>
          <Line w="82%" strong className="mt-[6%]" />
          <Line w="56%" strong />
          <span className="mt-[4%] block h-[22%] w-full shrink-0 rounded-[3px] bg-[#fde2e1]" />
          {["100%", "92%", "96%", "70%"].map((w, i) => (
            <Line key={i} w={w} />
          ))}
        </div>
      </Paper>
    </div>
  );
}

/* Word: a page with a heading band and paragraphs; one line gets highlighted on hover */

function DocArt() {
  return (
    <div className="relative aspect-[1/1.32] h-[94%]">
      <Paper className="-rotate-[2deg] group-hover:-translate-y-[5%] group-hover:rotate-0">
        <span className="block h-[16%] w-full" style={{ backgroundColor: INK.doc }}>
          <span className="ml-[12%] block h-full w-[46%] py-[6%]">
            <span className="block h-full rounded-full bg-white/80" />
          </span>
        </span>
        <div className="flex flex-col gap-[5%] p-[12%] pt-[10%]" style={{ height: "84%" }}>
          <Line w="78%" className="ml-[10%]" />
          <Line w="100%" />
          <span className="relative block h-[3.4%] min-h-[3px] w-[92%] shrink-0">
            <span
              className={cn(
                "absolute -inset-x-[3%] -inset-y-[90%] origin-left scale-x-0 rounded-[2px] bg-[#ffe45c] group-hover:scale-x-100",
                MOVE
              )}
            />
            <span className="relative block h-full rounded-full bg-paper-ink/25" />
          </span>
          <Line w="96%" />
          <Line w="64%" />
          <Line w="72%" className="ml-[10%] mt-[4%]" />
          <Line w="88%" />
          <div className="mt-auto flex justify-end">
            <Tag color={INK.doc}>DOCX</Tag>
          </div>
        </div>
      </Paper>
    </div>
  );
}

/* Excel: a spreadsheet whose selected cell jumps on hover */

function SheetArt() {
  const rows = 7;
  const cols = 4;
  return (
    <div className="relative aspect-[1/1.32] h-[94%]">
      <Paper className="rotate-[2deg] group-hover:-translate-y-[5%] group-hover:rotate-0">
        <div className="flex h-full flex-col p-[9%]">
          <div className="mb-[7%] flex items-center justify-between">
            <Line w="46%" strong />
            <Tag color={INK.sheet}>XLSX</Tag>
          </div>
          <div className="relative grid flex-1 grid-cols-4 grid-rows-7 overflow-hidden rounded-[3px] border border-[#16a34a]/30">
            {Array.from({ length: rows * cols }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  "border-b border-r border-[#16a34a]/15",
                  i < cols && "bg-[#16a34a]/20",
                  i >= cols && i % cols === 0 && "bg-[#16a34a]/8"
                )}
              />
            ))}
            {/* Selected cell: moves two rows down and one column right on hover */}
            <span
              className={cn(
                "absolute left-1/4 top-[calc(100%/7*2)] h-[calc(100%/7)] w-1/4 rounded-[1px] border-2 border-[#16a34a] bg-[#16a34a]/10 group-hover:translate-x-full group-hover:translate-y-[200%]",
                MOVE
              )}
            />
          </div>
        </div>
      </Paper>
    </div>
  );
}

/* PowerPoint: a slide deck that fans out; the chart bars grow on hover */

function SlideArt() {
  return (
    <div className="relative aspect-video h-[78%]">
      <Paper className="-translate-y-[10%] translate-x-[8%] rotate-[4deg] opacity-80 group-hover:-translate-y-[20%] group-hover:translate-x-[16%] group-hover:rotate-[9deg]" />
      <Paper className="-translate-y-[5%] translate-x-[4%] rotate-[2deg] opacity-90 group-hover:-translate-y-[10%] group-hover:translate-x-[8%] group-hover:rotate-[4deg]" />
      <Paper className="group-hover:-translate-y-[3%] group-hover:-rotate-1">
        <div className="flex h-full">
          <span className="h-full w-[5%]" style={{ backgroundColor: INK.slide }} />
          <div className="flex flex-1 flex-col p-[6%]">
            <div className="flex items-center justify-between gap-2">
              <Line w="52%" strong className="h-[7%]" />
              <Tag color={INK.slide}>PPTX</Tag>
            </div>
            <div className="mt-[4%] flex flex-1 items-end gap-[6%]">
              <div className="flex w-[40%] flex-col gap-[10%] self-center">
                <Line w="100%" />
                <Line w="80%" />
                <Line w="90%" />
              </div>
              <div className="flex h-full flex-1 items-end justify-around gap-[8%] border-b-2 border-paper-ink/15 pb-[2%]">
                {[45, 75, 58].map((h, i) => (
                  <span
                    key={i}
                    className={cn("w-full origin-bottom rounded-t-[2px] group-hover:scale-y-[1.25]", MOVE)}
                    style={{ height: `${h}%`, backgroundColor: INK.slide, opacity: 0.55 + i * 0.2, transitionDelay: `${i * 60}ms` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </Paper>
    </div>
  );
}

/* Photo: two polaroids; the front shows the real thumbnail when available */

function Scene({ tone = 0 }: { tone?: number }) {
  // A tiny landscape used when there is no thumbnail.
  const skies = ["from-[#c4b5fd] to-[#fde68a]", "from-[#a5f3fc] to-[#ddd6fe]"];
  return (
    <span className={cn("relative block size-full overflow-hidden bg-gradient-to-b", skies[tone % 2])}>
      <span className="absolute right-[18%] top-[16%] size-[18%] rounded-full bg-white/80" />
      <span className="absolute -bottom-[30%] -left-[10%] h-[70%] w-[75%] rounded-[50%] bg-[#7c3aed]/45" />
      <span className="absolute -bottom-[35%] right-[-15%] h-[75%] w-[80%] rounded-[50%] bg-[#6d28d9]/55" />
    </span>
  );
}

function ImageArt({ id }: { id: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <div className="relative aspect-[1/1.12] h-[92%]">
      <Paper
        className="translate-x-[14%] rotate-[8deg] group-hover:translate-x-[26%] group-hover:rotate-[14deg]"
        inner="bg-white p-[7%] pb-[22%]"
      >
        <span className="block size-full overflow-hidden rounded-[2px]">
          <Scene tone={1} />
        </span>
      </Paper>
      <Paper className="-rotate-[5deg] group-hover:-translate-y-[4%] group-hover:rotate-0" inner="bg-white p-[7%] pb-[22%]">
        <span className="block size-full overflow-hidden rounded-[2px] bg-[#ede9fe]">
          {broken ? (
            <Scene />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/files/${id}/preview`}
              alt=""
              loading="lazy"
              onError={() => setBroken(true)}
              className={cn("size-full object-cover group-hover:scale-110", MOVE)}
            />
          )}
        </span>
      </Paper>
    </div>
  );
}

/* ZIP: a folder with a zipper whose pull slides down on hover */

function ZipArt() {
  return (
    <div className={cn("relative aspect-[1.25/1] h-[90%]", LIFT)}>
      {/* folder tab + back */}
      <span className="absolute left-0 top-0 h-[24%] w-[42%] rounded-t-[6px]" style={{ backgroundColor: "#64736b" }} />
      <span className="absolute inset-x-0 bottom-0 top-[12%] rounded-[6px] rounded-tl-none" style={{ backgroundColor: "#64736b" }} />
      {/* paper peeking out */}
      <span
        className={cn("absolute left-[10%] right-[10%] top-[6%] h-[50%] rounded-[3px] bg-paper group-hover:-translate-y-[22%]", MOVE)}
      />
      {/* front */}
      <span className="absolute inset-x-0 bottom-0 top-[22%] overflow-hidden rounded-[6px]" style={{ backgroundColor: INK.archive }}>
        <span className="absolute inset-y-0 left-1/2 w-[9%] -translate-x-1/2 bg-[repeating-linear-gradient(to_bottom,#e7ece9_0_3px,transparent_3px_6px)]" />
        <span
          className={cn(
            "absolute left-1/2 top-[6%] grid h-[26%] w-[15%] -translate-x-1/2 place-items-center rounded-[3px] bg-[#e7ece9] group-hover:translate-y-[150%]",
            MOVE
          )}
        >
          <span className="h-[40%] w-[30%] rounded-full bg-[#64736b]" />
        </span>
        <span className="absolute bottom-[8%] right-[7%]">
          <Tag color="#3f5448">ZIP</Tag>
        </span>
      </span>
    </div>
  );
}

/* Links: a browser window whose content matches the platform; a cursor drifts in on hover */

const LINK_BODY: Record<LinkPlatform, "doc" | "sheet" | "slide" | "design" | "drive" | "web"> = {
  gdocs: "doc",
  gsheets: "sheet",
  gslides: "slide",
  gdrive: "drive",
  canva: "design",
  figma: "design",
  notion: "doc",
  dropbox: "drive",
  onedrive: "drive",
  web: "web",
};

function LinkArt({ url }: { url: string }) {
  const info = getLinkPlatformInfo(url);
  const body = LINK_BODY[info.platform];
  return (
    <div className="relative aspect-[4/3] h-[96%]">
      <Paper className="group-hover:-translate-y-[4%]" inner="flex flex-col bg-white">
        {/* window bar */}
        <span className="flex h-[16%] shrink-0 items-center gap-[3%] border-b border-black/5 bg-[#eef2ef] px-[5%]">
          <span className="size-[5px] rounded-full bg-[#ff5f57]" />
          <span className="size-[5px] rounded-full bg-[#febc2e]" />
          <span className="size-[5px] rounded-full bg-[#28c840]" />
          <span className="ml-[3%] flex h-[55%] min-w-0 flex-1 items-center rounded-full bg-white px-[4%]">
            <span className="truncate text-[7px] font-semibold leading-none text-[#3f5448] sm:text-[8px]">{info.domain}</span>
          </span>
        </span>
        <span className="relative block flex-1 overflow-hidden">
          {body === "design" ? (
            <span className="absolute inset-[7%] overflow-hidden rounded-[4px] bg-gradient-to-br from-[#7c3aed] via-[#0ea5e9] to-[#14b8a6]">
              <span className={cn("absolute left-[10%] top-[14%] size-[34%] rounded-full bg-[#fde047] group-hover:scale-110", MOVE)} />
              <span className="absolute bottom-[14%] left-[10%] h-[10%] w-[52%] rounded-full bg-white/90" />
              <span className="absolute bottom-[32%] left-[10%] h-[7%] w-[34%] rounded-full bg-white/60" />
              <span className={cn("absolute right-[10%] top-[20%] h-[50%] w-[30%] rotate-12 rounded-[4px] bg-white/30 group-hover:rotate-0", MOVE)} />
            </span>
          ) : body === "sheet" ? (
            <span className="absolute inset-[8%] grid grid-cols-4 grid-rows-4 overflow-hidden rounded-[3px] border border-[#16a34a]/30">
              {Array.from({ length: 16 }).map((_, i) => (
                <span key={i} className={cn("border-b border-r border-[#16a34a]/15", i < 4 && "bg-[#16a34a]/20")} />
              ))}
            </span>
          ) : body === "slide" ? (
            <span className="absolute inset-[10%] flex flex-col justify-center gap-[10%] rounded-[3px] bg-[#fef3c7] p-[8%]">
              <Line w="60%" strong />
              <Line w="40%" />
            </span>
          ) : body === "doc" ? (
            <span className="absolute inset-x-[18%] inset-y-[8%] flex flex-col gap-[7%] rounded-[2px] bg-white p-[7%] shadow-[0_0_0_1px_rgb(0_0_0/0.07)]">
              <span className="block h-[9%] w-[62%] shrink-0 rounded-full bg-[#3b82f6]/70" />
              {["100%", "92%", "100%", "70%", "96%"].map((w, i) => (
                <Line key={i} w={w} className="h-[6%]" />
              ))}
            </span>
          ) : body === "drive" ? (
            <span className="absolute inset-[8%] grid grid-cols-3 grid-rows-2 gap-[8%]">
              {["#fde2e1", "#dbeafe", "#dcfce7", "#ffedd5", "#ede9fe", "#e3f6f5"].map((c) => (
                <span key={c} className="rounded-[3px]" style={{ backgroundColor: c }} />
              ))}
            </span>
          ) : (
            <span className="absolute inset-[8%] flex flex-col gap-[8%]">
              <span className="block h-[36%] w-full rounded-[3px]" style={{ backgroundColor: `${INK.link}33` }} />
              <Line w="80%" strong className="h-[7%]" />
              <Line w="100%" className="h-[6%]" />
              <Line w="70%" className="h-[6%]" />
            </span>
          )}
        </span>
      </Paper>
      <MousePointer2
        className={cn(
          "absolute bottom-[4%] right-[2%] size-[18%] translate-x-[60%] translate-y-[60%] fill-white stroke-[#14201a] opacity-0 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100",
          MOVE
        )}
        strokeWidth={1.75}
      />
    </div>
  );
}

/* Anything else: a plain page with the extension */

function OtherArt({ ext }: { ext: string }) {
  return (
    <div className="relative aspect-[1/1.32] h-[94%]">
      <Paper fold className="-rotate-[2deg] group-hover:-translate-y-[5%] group-hover:rotate-0">
        <div className="flex h-full flex-col gap-[5%] p-[12%]">
          <Tag color="#3f5448">{ext.slice(0, 5).toUpperCase()}</Tag>
          {["80%", "100%", "92%", "60%"].map((w, i) => (
            <Line key={i} w={w} className={i === 0 ? "mt-[8%]" : undefined} />
          ))}
        </div>
      </Paper>
    </div>
  );
}
