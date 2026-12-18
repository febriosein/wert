# Visual Direction & Design-System Foundations for a 2026 Student Utility Web App

Scope: the visual direction and token-level foundations for redesigning a student utility web app (temporary file storage, preview, print at photocopy shops, plus a document-conversion tools hub and saved links). The current look is neo-brutalist. The stack is Next.js 16.4.2, React 19.3.0, Tailwind CSS v4 and lucide-react, with versions checked in the local `package.json` / `node_modules`. Research date: 2026-12-18.

**What the codebase has today** (read from `C:\Users\Renno\Desktop\Proyek Coding & Video\wert\src\app\globals.css`, lines 1–177). This is local evidence, not web research.
- Tokens are defined three times: once in `@theme` (`--color-ink`, `--color-brand`, ...), again as plain `:root` variables (`--ink`, `--brand`, ...), and a third time as hand-written utility classes that hard-code hex values with `!important` (`.bg-bg`, `.text-ink`, `.bg-brand`, `.shadow-sticker`, and others; the comment there reads "Explicit Utility Classes to guarantee 100% reliable rendering").
- `color-scheme: light !important` is set on `:root`, `html` and `body`, so dark mode is locked out completely.
- `--font-display: var(--font-bricolage)` sits in a plain `@theme` block, not `@theme inline`. There is also a `.font-display { ... !important }` override. This is very likely why `!important` was needed (see Q6).
- Motion uses `transition: all 0.15s` on `.btn-tactile`, plus an overshooting curve `cubic-bezier(0.34, 1.56, 0.64, 1)` on `.paper-sheet`.
- Shadows are hard `4px 4px 0 #10241B` "sticker" shadows (sm/md/lg), plus one soft green-tinted shadow (`--shadow-soft`).

---

## Q1. Which visual styles define best-in-class productivity and utility apps in 2025–2026, and is neo-brutalism still effective or now dated?

### Takeaway
The leading utility and productivity products have moved toward calm, neutral, high-contrast systems: perceptually uniform (LCH/OKLCH) color, one font family, dimmed chrome, hairline borders and soft elevation. Brand and expressive moments are kept for a few key actions. Neo-brutalism is still a recognized style, but credible sources treat it as a brand or marketing aesthetic with real usability and accessibility risks. None recommend it for dense, task-focused tools. Apple's Liquid Glass (2025) was widely criticized for legibility, and the products that adopted it (for example Linear) built toned-down, more opaque versions.

### Cited Findings
**Neo-brutalism: what the authorities say**
- NN/g defines neobrutalism as a "visual-design trend" with high contrast, blocky layouts, bold colors, thick borders, "unpolished" elements and stark single-color drop shadows ("a black shadow offset by 4px"). Its examples are mostly brand-led (Figma, Gumroad, landing pages). Source: Hayat Sheikh, NN/g, 2025-04-11. — [NN/g: Neobrutalism – Definition and Best Practices](https://www.nngroup.com/articles/neobrutalism/)
- NN/g warns the style must be balanced against usability to avoid an interface that is "overwhelming or confusing". It also warns that bold pairings (for example yellow with cyan) can fail contrast, that decorative or condensed type is a poor fit for body text, that interactive elements can lose recognizability without clear state feedback, and that hierarchy can flatten. — [NN/g](https://www.nngroup.com/articles/neobrutalism/)
- NN/g's mitigations: limit the palette to 2–3 bold colors, pair expressive headlines with neutral body fonts, use 24–32px padding to offset dense borders and shapes, and test interactive states and contrast. The article makes no recommendation for or against neobrutalism in productivity tools. — [NN/g](https://www.nngroup.com/articles/neobrutalism/)
- LogRocket says web brutalism "has been accused of inverting the concept of design" by putting aesthetics ahead of usability, which can hurt accessibility. HubSpot notes it "can be tricky" to make neo-brutalist UI meet accessibility standards. Both are search-snippet level and vendor blogs. — [LogRocket: web brutalism](https://blog.logrocket.com/ux-design/web-brutalism/); [HubSpot: Neo Brutalism](https://blog.hubspot.com/website/neo-brutalism)
- The daisyUI 2026 trend catalogue still lists Neubrutalism, framed positively ("Bold borders and direct color create memorable hierarchy without hiding controls behind polish"), next to "Data-Dense Utilitarian UI", "Type-First Design", and a calmer glassmorphism. The page has no date or author and is a vendor trend list, not research. — [daisyUI: 18 UI design trends for 2026](https://trends.daisyui.com/ui-design-trends-2026/)
- One search summary mentioned a "September 2026" article arguing that neo-brutalism lasts mainly **as an accent** (for example one hard-shadowed CTA in an otherwise softer layout) and not as a full-page look. **I could not identify or verify the source**, so treat this as unverified. — (search result summary only; see Gaps)

**What the reference products actually do**
- **Linear (desktop redesign, 2024-03-28):** rebuilt theme generation on **LCH** instead of HSL because it is perceptually uniform. Each theme was reduced from **98 hand-set variables to 3 inputs: base color, accent color, contrast**. The contrast input allows high-contrast accessibility themes. LCH also derives **elevation** (background, panel, dialog, modal). Linear "limited blue (chrome)" for a "more neutral, timeless" look, darkened text and neutral icons in light mode (and lightened them in dark mode), used **Inter Display for headings and Inter for everything else**, and tuned sidebar, tabs and headers for hierarchy and density with Apple standards as reference. Principle: "evolution, not a teardown". This is older material (2024) but still the reference point. — [Linear: How we redesigned the Linear UI](https://linear.app/blog/how-we-redesigned-the-linear-ui)
- **Linear (mobile, 2025-10-16):** new visual system with a **custom frosted-glass material**. Linear deliberately did not reproduce Liquid Glass refraction. **Linear (2026-03-12 refresh):** commenting made lighter and navigation sidebars "slightly dimmer". Both come from search snippets of Linear's changelog and blog; the pages were not fetched. — [Linear changelog 2025-10-16](https://linear.app/changelog/2025-10-16-mobile-app-redesign); [Linear: A Linear spin on Liquid Glass](https://linear.app/blog/linear-liquid-glass); [Linear changelog 2026-03-12](https://linear.app/changelog/2026-03-12-ui-refresh)
- **Vercel Geist:** describes itself as "a high contrast, accessible color system". It ships 10 scales (backgrounds, gray, gray-alpha, blue, red, amber, green, teal, purple, pink), each with 10 functional steps (100 default background → 1000 primary text), uses P3 colors on supporting displays, and typesets in Geist Sans and Geist Mono. — [Vercel Geist: Colors](https://vercel.com/geist/colors); [Vercel Geist](https://vercel.com/geist)
- **shadcn/ui (the de facto React default):** semantic background/foreground token pairs in **OKLCH**. The default neutral theme is essentially achromatic (`--primary: oklch(0.205 0 0)`), with a single `--radius: 0.625rem` that derives the radius scale, and dark mode by swapping variables. — [shadcn/ui: Theming](https://ui.shadcn.com/docs/theming)
- **Material 3 Expressive (Google, 2025):** Google reports **46 studies and 18,000+ participants**. Expressive designs were preferred across all age groups, most strongly by **18–24-year-olds (up to 87%)**. In eye-tracking across 10 apps, key elements were spotted **"up to four times faster"**, and users 45+ found key elements as fast as younger users. Google also reports that "a strong minority" preferred calmer designs, that breaking standard patterns (unstructured layouts, removing text labels) hurt usability, and that "core functionality should not be sacrificed" for visuals. This is Google's own research and has not been independently replicated. — [design.google: Expressive Material Design research](https://design.google/library/expressive-material-design-google-research); [Google Research publication: "Usability hasn't peaked"](https://research.google/pubs/usability-hasnt-peaked-exploring-how-expressive-design-overcomes-the-usability-plateau/); [Dezeen, 2025-05-28](https://dezeen.com/2025/05/28/google-ushers-in-age-of-expressive-interfaces-with-material-design-update/)

**Liquid Glass (Apple, iOS 26, 2025)**
- Infinum's accessibility team reported that some iOS 26 beta screens fell "well below WCAG minimum contrast". Critics argue that Reduced Transparency is an opt-out patch rather than a built-in foundation. Gizmodo said legibility improved during the beta but was "still not accessible". Most of this criticism dates from the mid-2025 beta. — [Infinum](https://infinum.com/blog/apples-ios-26-liquid-glass-sleek-shiny-and-questionably-accessible/); [UX Collective](https://uxdesign.cc/did-apple-abandoned-its-own-design-heuristics-accessibility-principles-2d616ed7ace5); [Gizmodo](https://gizmodo.com/ios-26-might-be-apples-riskiest-redesign-yet-2000613526)
- daisyUI's 2026 list describes glassmorphism as "becoming calmer and more selective, with opaque reading zones protecting contrast". — [daisyUI trends 2026](https://trends.daisyui.com/ui-design-trends-2026/)

**Bento layouts**
- 2026 trend roundups list bento grids, "modular, asymmetric, yet balanced blocks", among established web trends and describe minimalism as evolving into a more expressive "neo-minimalism". These are agency and vendor blogs (opinion, not data). — [Bubble: Web design trends](https://bubble.io/blog/web-design-trends/); [Line25: Web design trends 2026](https://line25.com/articles/web-design-trends-2026/)

### Inferences
- The best-in-class pattern for 2025–26 utility software is a **"calm core + expressive moments"** system. Working surfaces stay neutral and dense; color, size, shape and display type are reserved for the one primary action per screen. This combines Linear and Geist (calm, neutral, LCH/OKLCH-derived) with M3 Expressive (emphasis by size, color and containment on key actions).
- Neo-brutalism is **not obsolete as an accent**, but as a whole-app system for a utility tool it is high-risk. Hard 4px offset shadows on every card add constant visual noise and compete with focus rings and status colors. They also do not translate to dark mode, where a black offset shadow disappears on dark surfaces. Thick black outlines on every element flatten hierarchy, which is NN/g's specific warning.
- Liquid Glass should **not** be copied for core reading surfaces such as file lists and previews. At most, use an opaque-fallback frosted sticky header or bottom bar, as Linear did.

### Gaps
- No NN/g or academic study specifically measures neo-brutalism performance in task-heavy utility apps. The evidence against it is expert judgment and accessibility reasoning, not controlled data.
- The "neo-brutalism as accent only (Sept 2026)" claim could not be traced to a verifiable source.
- Linear's 2025 mobile and 2026 refresh details come from search snippets; the posts were not fetched.
- I did not find Figma Config 2025/2026 trend reports in this pass.

---

## Q2. Which direction best fits a fast, trustworthy, friendly tool for students on shared desktops and phones? (2–3 candidates with pros and cons)

### Takeaway
Recommended: **Direction B, "Friendly Calm"**. It is a calm, neutral, OKLCH-based system (Linear/Geist/shadcn foundations) with the green brand kept for primary actions and confirmations, one sparingly used yellow highlight, a friendly display face for headings only, and expressive emphasis (size and containment) on the single key action per screen. It keeps the brand's warmth for students while gaining the trust, legibility and dark-mode capability a file and print tool needs. Direction A (pure neutral minimal) is the safe fallback. Direction C ("soft-brutal", evolving the current look) is the low-cost option but carries the most long-term risk.

### Cited Findings
- Younger users show the strongest preference for expressive UI (18–24: up to 87%), and key actions can be found up to 4x faster when emphasized by size, color and containment. A "strong minority" prefers calmer designs, and breaking familiar patterns hurts usability. — [design.google](https://design.google/library/expressive-material-design-google-research)
- Larger buttons and high-contrast containment improved usability for users with varying motor and visual abilities in Google's testing. — [design.google](https://design.google/library/expressive-material-design-google-research)
- Linear's approach (neutral chrome, limited hue in neutrals, contrast as a tunable input, evolution not teardown) is the established model for trustworthy, dense productivity UI. — [Linear](https://linear.app/blog/how-we-redesigned-the-linear-ui)
- NN/g: with neobrutalism, limit the palette to 2–3 bold colors, use neutral body fonts, and check contrast and states. — [NN/g](https://www.nngroup.com/articles/neobrutalism/)
- WCAG 2.2 adds **Target Size (Minimum) 2.5.8 (AA): at least 24×24 CSS px** (with spacing exceptions) and **Focus Not Obscured 2.4.11 (AA)**: a focused element must not be "entirely hidden due to author-created content", which matters for sticky headers and bottom bars on phones. — [W3C: What's new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

### Inferences (candidate directions)

**Direction A: "Neutral Precision" (Geist / Linear / shadcn default style)**
- Look: near-white surfaces, green-tinted neutral grays, 1px hairline borders, soft low shadows, 8–10px radius, Geist Sans or Inter everywhere, brand green only on primary buttons and success states.
- Pros: maximum trust and legibility. Ages well. Easy to build with shadcn/Radix primitives and existing OKLCH token sets. Dark mode is trivial. Works on a dusty shop monitor and a phone alike.
- Cons: risks looking like every other shadcn template ("generic SaaS"). Loses the playful student personality and brand recognition built by the current style. May feel "corporate" to students.

**Direction B (recommended): "Friendly Calm" (calm core, expressive moments)**
- Look: Direction A's foundations, plus:
  - (a) brand green **containment** for the one primary action per screen (big pill or rounded button, as in M3 Expressive);
  - (b) the existing yellow `#FFE45C` kept only as a "highlighter" accent (keyword marks, "new" badges, a print-code highlight);
  - (c) a friendly display face (keep Bricolage Grotesque, or switch to Geist/Inter Display) for H1/H2, hero and empty states only;
  - (d) larger radius (12–16px cards, full-pill primary CTAs);
  - (e) soft layered shadows instead of sticker shadows;
  - (f) one restrained celebratory micro-moment (upload complete, print code ready).
- Pros: keeps brand equity (green, yellow, friendliness) while removing the noise. Matches student preference data for expressive UI without sacrificing scannability. Supports dark mode. Big, high-contrast primary actions suit shared shop desktops (a user glances, acts, leaves) and thumbs on phones.
- Cons: needs discipline (a written "one expressive element per screen" rule) or it drifts back to noise. More custom design work than a stock shadcn theme.

**Direction C: "Soft-Brutal" (evolve the current style)**
- Look: keep a 1px (not 1.5px) border, use neutral-300 instead of black for most borders, keep the hard offset shadow **only** on the primary CTA and hero card, keep Bricolage and Jakarta.
- Pros: lowest migration cost and strong brand continuity. Still distinctive.
- Cons: still reads as a 2022–24 trend. Hard shadows do not translate to dark mode. Dense lists (files, links, tools grid) stay visually busy. Accessibility work is harder (NN/g's warnings about contrast, flattened hierarchy and state recognizability).

**Context-specific needs that favor B**
- Shared photocopy-shop desktops: assume light mode, bright ambient light, possibly low-quality monitors and a non-owner user at the keyboard. Use large type for codes and filenames, avoid hover-only affordances, and show clear status, expiry and privacy cues ("file deleted in 23h"). Strong neutral text contrast matters more than brand saturation.
- Phones: bottom-anchored primary action, 44px+ touch targets (above WCAG's 24px minimum), sheets instead of centered modals, and sticky bars that never cover focused fields (WCAG 2.4.11).

### Gaps
- No direct user research on this app's student audience or the photocopy-shop operator persona was available. The direction choice should be validated with a quick preference and first-click test (A vs B vs C mockups).
- No Indonesia-specific (or student-specific) visual-preference research was found.

---

## Q3. Token foundations: color (OKLCH scales, semantic tokens, accessible status colors, dark mode), type and fonts, spacing/radius/elevation, icons

### Takeaway
Build two layers. First, **primitive OKLCH scales**: a green-tinted neutral (hue about 160, chroma 0.004–0.016) and a brand green (hue about 158, from the existing `#19C37D`), plus red, amber and blue status scales. Second, **semantic tokens** in shadcn's background/foreground-pair convention, with step roles borrowed from Radix and Geist. **White text on the brand green `#19C37D` is only 2.30:1 and fails WCAG.** Use dark ink text on the bright green (6.8–7.1:1) or a deeper green (`#087443` / `#0D7D4E`) under white text (5.2–5.9:1). Use one variable sans family (or Jakarta body plus a display face for headings only), a 4px spacing base, a single base radius that derives the scale, soft layered shadows in light mode, and lightness-stepped surfaces in dark mode.

### Cited Findings
**Why OKLCH, and how to build scales**
- OKLCH's L is perceptual lightness, so the same L looks equally light across hues. It is better than HSL for palette generation and avoids LCH's blue-to-purple hue shift. Keeping L fixed controls contrast ("All backgrounds with L≥87% have good contrast with black text"). Relative color syntax derives states, e.g. `oklch(from var(--accent) calc(l - 0.1) c h)`. Switch themes by changing custom properties, not by adding `@media` rules inside components. Still verify contrast with APCA. — [Evil Martians: OKLCH in CSS](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- Caveat: some L/C/H combinations fall outside sRGB or P3, and "Chrome and Safari use the fast, but inaccurate, clipping method", which can shift hue. Provide sRGB values with P3 overrides in `@media (color-gamut: p3)` and use `stylelint-gamut`. All browsers support `oklch()` and relative colors. The article's own dates are inconsistent (2024 vs 2025), so re-verify. — [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)
- **Radix 12-step semantics:** 1–2 app and subtle backgrounds; 3/4/5 component background normal/hover/pressed; 6 non-interactive borders; 7 interactive borders; 8 strong borders and **focus rings**; 9 solid (highest chroma); 10 solid hover; 11 low-contrast text; 12 high-contrast text. Steps 11 and 12 are "guaranteed to Lc 60 and Lc 90 APCA" on step 2. Most step-9 colors take white text, but **Mint, Lime, Yellow, Amber and Sky take dark text**. — [Radix Colors: Understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- **Geist 10-step semantics:** 100 "Default background", 200 "Hover background", 300 "Active background", 400 "Default border", 500 "Hover border", 600 "Active border", 700 "High contrast background", 800 "Hover high contrast background", 900 "Secondary text and icons", 1000 "Primary text and icons". Gray-alpha is used for overlays and shadows. — [Vercel Geist: Colors](https://vercel.com/geist/colors)
- **shadcn/ui semantic tokens:** `background/foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent` (each with `-foreground`), `destructive`, `border`, `input`, `ring`, `chart-1..5`, `sidebar-*`, `radius`. Default light values include `--foreground: oklch(0.145 0 0)`, `--muted-foreground: oklch(0.556 0 0)`, `--border: oklch(0.922 0 0)`, `--ring: oklch(0.708 0 0)`, `--destructive: oklch(0.577 0.245 27.325)`. Dark values include `--background: oklch(0.145 0 0)`, `--card: oklch(0.205 0 0)`, `--border: oklch(1 0 0 / 10%)`, `--input: oklch(1 0 0 / 15%)`, `--destructive: oklch(0.704 0.191 22.216)`. — [shadcn/ui: Theming](https://ui.shadcn.com/docs/theming)
- Linear reduced each theme to **base + accent + contrast** inputs (LCH-generated). Elevation is produced by surface lightness steps, and contrast is a user-tunable input for accessibility. — [Linear](https://linear.app/blog/how-we-redesigned-the-linear-ui)

**Radius**
- shadcn derives every radius from one base `--radius: 0.625rem`: sm ×0.6, md ×0.8, lg ×1, xl ×1.4, 2xl ×1.8, 3xl ×2.2, 4xl ×2.6. — [shadcn/ui: Theming](https://ui.shadcn.com/docs/theming)

**Fonts**
- **Geist Sans and Geist Mono are on Google Fonts** and load via `next/font/google`. They are licensed under SIL OFL 1.1. Geist Serif is "coming soon" to Google Fonts (npm only for now). Source is Vercel's own page; not confirmed on fonts.google.com. — [Vercel: Geist font](https://vercel.com/font/geist); [Geist npm README](https://cdn.jsdelivr.net/npm/geist@1.9.2/README.md)
- Linear uses Inter Display for headings and Inter for body. — [Linear](https://linear.app/blog/how-we-redesigned-the-linear-ui)
- Unofficial Geist reproductions report display sizes with tight negative tracking (about −2.4 to −2.9px at large sizes) and 16px/24px body. These are third-party, not official. — [Vercel design.md (search result)](https://vercel.com/design.md)
- NN/g: pair expressive headlines with neutral body fonts, and avoid decorative or condensed faces for body text. — [NN/g](https://www.nngroup.com/articles/neobrutalism/)

**Accessibility thresholds used to check tokens**
- WCAG 2.2 Focus Appearance 2.4.13 (AAA): the indicator area must be at least a **2 CSS px perimeter** with **3:1** contrast between focused and unfocused states. Target Size 2.5.8 (AA): **24×24 CSS px** minimum. — [W3C WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

**Computed contrast for the current palette and the proposal** (my own calculation with the standard sRGB→OKLab formulas and the WCAG 2.x relative-luminance formula. Script: `C:\Users\Renno\AppData\Local\Temp\claude\s\304120833422\scratchpad\ok3.js`.)

| Color | OKLCH | vs white | vs ink `#10241B` |
|---|---|---|---|
| bg `#F4FBF7` | 0.982 0.009 161.4 | — | 15.49 |
| ink `#10241B` | 0.240 0.032 163.4 | 16.28 | — |
| muted `#587063` | 0.522 0.035 161.2 | 5.37 (5.11 on bg) | — |
| line `#D5EADF` | 0.918 0.027 163.2 | 1.26 (too faint for input borders; 3:1 needed for UI component boundaries) | — |
| brand `#19C37D` | 0.722 0.164 158.2 | **2.30 (fails as white-text bg)** | **7.09 (passes)** |
| brand-deep `#087443` | 0.492 0.118 155.6 | **5.85 (passes)** | 2.78 |
| highlight `#FFE45C` | 0.917 0.155 98.0 | 1.27 | 12.79 |
| danger `#D92D3A` | 0.579 0.206 23.2 | 4.79 (passes AA text) | 3.40 |

### Inferences: proposed token values (all hex values computed from the OKLCH values; in sRGB gamut unless noted)

**Brand green scale (hue 158; 500 = current brand, 800 ≈ current brand-deep)**

| step | OKLCH | hex | white text | role |
|---|---|---|---|---|
| 50 | 0.985 0.014 158 | `#F3FDF7` | — | tinted app bg option |
| 100 | 0.965 0.030 158 | `#E4FAEC` | — | subtle success / selected bg |
| 200 | 0.925 0.060 158 | `#C6F3D7` | — | hover of subtle |
| 300 | 0.870 0.105 158 | `#97EABA` | — | borders on brand surfaces |
| 400 | 0.800 0.150 158 | `#58DA98` | — | dark-mode primary candidate |
| 500 | 0.722 0.164 158 | `#1AC37C` (= `#19C37D`) | 2.30 ✗ | **primary bg with dark text** (`#072918` → 6.83:1) |
| 600 | 0.620 0.140 158 | `#169F65` | 3.41 (large text / icons only) | focus ring, accents |
| 700 | 0.520 0.118 158 | `#0D7D4E` | 5.19 ✓ | **primary bg with white text**, link text |
| 800 | 0.430 0.095 158 | `#0D5F3B` | 7.73 ✓ | hover of 700, success text |
| 900 | 0.340 0.075 158 | `#074328` | 11.36 | text on green-100 |
| 950 | 0.250 0.050 158 | `#072918` | 15.73 | "on-primary" ink |

**Neutral scale, green-tinted (hue 160, very low chroma). Replaces pure grays so surfaces stay on-brand.**

| step | OKLCH | hex | notes |
|---|---|---|---|
| 0 | 1 0 0 | `#FFFFFF` | card / surface |
| 50 | 0.985 0.004 160 | `#F8FBF9` | app background (calmer than current `#F4FBF7`) |
| 100 | 0.967 0.006 160 | `#F1F5F3` | muted surface, hover |
| 200 | 0.928 0.008 160 | `#E3E9E5` | default border / divider |
| 300 | 0.870 0.010 160 | `#CFD6D2` | stronger border (1.48:1 on white; decorative only) |
| 400 | 0.710 0.014 160 | `#9AA49E` | placeholder icons, disabled. For **input borders** that must reach 3:1, darken to about L 0.62. |
| 500 | 0.560 0.016 160 | `#6D7771` | 4.45:1 on `#F8FBF9`, **just below AA**, so use for large or secondary icons only |
| 600 | 0.460 0.016 160 | `#515B55` | **muted text** (6.77:1 on bg) |
| 800 | 0.280 0.013 160 | `#242B27` | body text alt |
| 900 | 0.210 0.012 160 | `#141A16` | primary text (≈ current ink) |

**Status colors**
- Danger: `#D92D3A` (oklch 0.579 0.206 23), 4.79:1 on white; subtle bg `#FEF2F1`.
- Warning: amber `#F49F1E` (oklch 0.769 0.16 70) as bg with dark text; `#A26200` for warning text (4.88:1, marginally outside sRGB, so ship the hex).
- Info: blue `#006DDB` (oklch 0.546 0.19 255, about 5.0:1, ship the hex).
- Success: brand-700/800.
- Always pair status color with an icon and a text label, not color alone.

**Accent**
- Keep `#FFE45C` as `--highlight` (ink on it is 12.79:1). Use it only for marker-style highlights and small badges. Never use it as a large background next to green (NN/g's 2–3-color rule).

**Dark mode (computed)**

| token | OKLCH | hex | contrast |
|---|---|---|---|
| bg | 0.19 0.013 160 | `#0F1612` | — |
| surface | 0.22 0.014 160 | `#151D18` | — |
| surface-2 | 0.26 0.015 160 | `#1E2621` | — |
| border | `oklch(1 0 0 / 10%)` | — | shadcn pattern |
| foreground | 0.93 0.008 160 | `#E4EAE6` | 15.05:1 on bg |
| muted-fg | 0.72 0.015 160 | `#9DA8A1` | 7.47:1 on bg |
| primary | 0.76 0.165 158 | `#30D088` | — |
| on-primary | — | `#072918` | 7.84:1 on primary |

In dark mode, convey elevation with lighter surfaces plus 1px translucent borders, not shadows (Linear's approach).

**Typography options (variable fonts, all loadable via `next/font/google`)**
1. **Geist Sans + Geist Mono.** Neutral, technical, with a mono face for file codes and print PINs. Risk: strong association with Vercel and many shadcn sites.
2. **Inter (body) + Inter Display / Inter at tighter tracking (headings).** This is Linear's pairing and the most proven for dense UI. Risk: very common.
3. **Keep Plus Jakarta Sans (body) + Bricolage Grotesque (display only, ≥24px).** Preserves brand voice. Restrict Bricolage to H1/H2, hero and empty-state titles; never use it in buttons, tables or inputs. Lowest disruption.
- Other friendly Google-Fonts grotesques worth testing: Figtree, Onest, Manrope, Instrument Sans, Hanken Grotesk (availability not verified this session).
- Recommendation for Direction B: option 3 (continuity) or option 1/2 for maximum neutrality. Use a mono (Geist Mono / JetBrains Mono) for print codes, file sizes and PINs.
- Suggested scale (rem/px, line-height): 12/16, 13/18, 14/20 (dense UI), **16/24 body and all inputs** (16px avoids mobile auto-zoom on focus; widely documented iOS behavior, not verified this session), 18/28, 20/28, 24/32, 30/36, 36/40, 48/52.
- Weights 400/500/600 for UI and 700 only for display. Tracking −0.01em at 20–30px and −0.02 to −0.03em at ≥36px.

**Spacing, radius, elevation, icons**
- Spacing: keep Tailwind's 4px base (`--spacing: 0.25rem`). Use a rhythm of 4/8/12/16/24/32/48/64. Card padding 16 on mobile and 20–24 on desktop (NN/g suggests 24–32px around dense shapes).
- Radius: base `--radius: 0.75rem` (12px). Then sm 7px for chips, md 10px for inputs and buttons, lg 12px for cards, xl 17px for sheets and dialogs, and full pill for the primary CTA and tags. Derive with shadcn's multipliers.
- Elevation (light; green-tinted ink shadow color, replacing sticker shadows):
  - `--shadow-xs: 0 1px 2px oklch(0.24 0.03 163 / 0.06)`
  - `--shadow-sm: 0 1px 2px oklch(0.24 0.03 163 / 0.06), 0 2px 6px oklch(0.24 0.03 163 / 0.06)`
  - `--shadow-md: 0 2px 4px oklch(0.24 0.03 163 / 0.05), 0 8px 24px oklch(0.24 0.03 163 / 0.08)` (≈ current `--shadow-soft`)
  - `--shadow-lg: 0 8px 16px oklch(0.24 0.03 163 / 0.08), 0 24px 48px oklch(0.24 0.03 163 / 0.12)` for dialogs and popovers
  - Use only 3–4 levels.
- Icons: lucide-react on its 24px outline grid. In UI, use 16px (dense lists), 20px (buttons and inputs) and 24px (nav). Keep one stroke width app-wide, 1.75–2; consider `absoluteStrokeWidth` so small icons don't look heavier. Use icons in neutral-600/900 and brand color only for state. Lucide prop defaults were not re-verified this session.

### Gaps
- APCA (Lc) values were not computed; only WCAG 2.x ratios were. Evil Martians and Radix recommend APCA checks as well.
- Font metadata (variable axes such as Bricolage's `opsz`/`wdth` and Inter's `opsz`) and Google Fonts availability for the alternative faces were not verified this session. Check fonts.google.com before committing.
- Exact official Geist type-scale values were not retrieved; only unofficial reproductions were found.
- Amber and blue values at high chroma sit marginally outside sRGB. Ship the hex fallbacks listed, or reduce chroma by about 0.01.

---

## Q4. Motion: micro-interaction guidelines, reduced motion, View Transitions in Next.js 16 / React 19

### Takeaway
Use short, ease-out motion (most UI under 300ms; modals and drawers 200–500ms), animate only `transform` and `opacity`, give press feedback with `scale(0.97)`, use springs only for gestures and playful moments, and don't animate high-frequency actions. On the installed stack (**Next 16.4.2 + React 19.3.0**), `<ViewTransition>` works in the App Router **with no configuration** and is imported from `react`. `<Link transitionTypes>` (added in v16.2.0) enables directional navigation. Respect `prefers-reduced-motion` by removing movement while keeping fades.

### Cited Findings
**Durations and easing (Emil Kowalski, design engineer; primary source)**
- Easing:
  - `ease-out` for enter/exit, `ease-in-out` for on-screen movement, `ease` for hover and color, `linear` for constant motion. Avoid `ease-in` on UI.
  - Custom curves: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
  - Source: [Emil Kowalski: review-animations STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- Durations:
  - Button press 100–160ms; tooltips and small popovers 125–200ms; dropdowns and selects 150–250ms; modals and drawers 200–500ms.
  - General UI stays under 300ms. Toasts use Sonner's 400ms `ease`.
  - Source: [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md); [emilkowal.ski: great animations](https://emilkowal.ski/ui/great-animations)
- Press feedback is `transform: scale(0.97)` on `:active` with `transition: transform 160ms var(--ease-out)`, staying within 0.95–0.98. Never animate from `scale(0)`; start at 0.9–0.97 with opacity 0. Popovers scale from their trigger (`transform-origin: var(--transform-origin)`); modals stay centered. — [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- What not to animate: actions done 100+ times a day (shortcuts, command palette) get no animation. Hover and list navigation get reduced animation. Modals, drawers and toasts get standard animation. Onboarding and celebrations may get more delight. — [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- Springs: `{ type: "spring", duration: 0.5, bounce: 0.2 }`, with bounce 0.1–0.3, reserved for drag-to-dismiss and playful interactions. Springs keep velocity when interrupted. — [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- Properties: animate `transform` and `opacity`, never width/height/top/left/margin/padding (exceptions: `clip-path` and measured accordion height). Use CSS transitions, not keyframes, for rapidly re-triggered UI because transitions retarget. Stagger group entrances by 30–80ms. — [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- Reduced motion means "fewer animations, not none": keep opacity and color changes, remove transform movement. Gate hover transforms behind `@media (hover: hover) and (pointer: fine)`. — [STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- web.dev gives a looser 200–500ms range for ease-outs and 800–1200ms for bounces. Emil's sub-300ms rule is stricter for UI. — [web.dev: Choosing the right easing](https://web.dev/articles/choosing-the-right-easing)

**View Transitions in Next.js 16 / React 19.3**
- Official guide (lastUpdated 2026-11-16, and identical in the locally bundled `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md` for v16.4.2): "View transitions work in the App Router with no configuration. React 19.3 includes the `<ViewTransition>` component and `addTransitionType` API." Import with `import { ViewTransition } from 'react'`. — [Next.js: View transitions guide](https://nextjs.org/docs/app/guides/view-transitions)
- What triggers them: Transitions, `<Suspense>` and `useDeferredValue`, but not plain `setState`. `<Link>`, `router.push()` and `router.replace()` are transitions. **Browser Back/Forward (popstate) does not animate.** — [Next.js guide](https://nextjs.org/docs/app/guides/view-transitions)
- Patterns and timings from the guide:
  - Shared-element morph via matching `name`. Use `share="morph"` with `default="none"`; morph duration 400ms with a 3px blur keyframe.
  - Suspense reveal: exit 150ms, enter 210ms (delayed by the exit), move 400ms, 10px translateY.
  - Directional nav via `<Link transitionTypes={['nav-forward']}>` with a 60px slide (150ms fade-out, 210ms fade-in delayed 150ms, 400ms ease-in-out slide).
  - Same-route crossfade via `key` + `share="auto"`.
  - Anchor the header with `viewTransitionName` and `animation: none`.
  - Set `::view-transition { pointer-events: none; }` to keep the page clickable.
  - Put wrappers in `page.tsx`, not `layout.tsx`.
  - Source: [Next.js guide](https://nextjs.org/docs/app/guides/view-transitions)
- Reduced motion: the guide's simplest approach sets `animation-duration: 0s !important` on `::view-transition-old/new/group(*)` inside `@media (prefers-reduced-motion: reduce)`. It notes that a refined approach keeps crossfades and removes positional movement. — [Next.js guide](https://nextjs.org/docs/app/guides/view-transitions)
- Browser support: React's integration needs transition types and `view-transition-class` (Chromium 125+ and recent Safari and Firefox). "Some animations may behave differently in Safari". Without support, the app works and simply doesn't animate. — [Next.js guide](https://nextjs.org/docs/app/guides/view-transitions); [React: ViewTransition](https://react.dev/reference/react/ViewTransition)
- **Conflict resolved:** older docs (Next 15.x and early 16) required an experimental `viewTransition` flag in `next.config` and called the feature "not recommended for production". That config page is absent from the locally installed v16.4.2 docs. The bundled `link.md` changelog lists "`v16.2.0` Add `transitionTypes` prop". — [Next.js 15 viewTransition config (older)](https://nextjs.org/docs/15/app/api-reference/config/next-config-js/viewTransition); local `node_modules/next/dist/docs/01-app/03-api-reference/02-components/link.md`

### Inferences
- Suggested motion tokens:
  - `--duration-instant: 100ms` (press)
  - `--duration-fast: 150ms` (hover, color, exits)
  - `--duration-base: 200ms` (popovers, dropdowns)
  - `--duration-slow: 300ms` (dialogs)
  - `--duration-sheet: 400ms` (mobile sheets, toasts)
  - Easings: Emil's `ease-out`, `ease-in-out` and drawer curves. Replace the current overshoot `cubic-bezier(0.34, 1.56, 0.64, 1)` and `transition: all`.
- Where view transitions fit this app:
  - (1) Morph a file card thumbnail into the preview hero (shared element).
  - (2) Suspense reveal for the file list and preview loading.
  - (3) Crossfade between tool categories in the tools hub (same-route `key`).
  - (4) Directional slides only for the upload → preview → print-code flow.
- Celebration: one restrained success moment (checkmark draw plus a subtle scale-in of the print code, under 500ms, a spring with bounce ≤0.2). It is skipped under reduced motion.

### Gaps
- No official Material 3 Expressive motion-token values (spring stiffness and damping) were retrieved. The design.google page only says motion is "a core aspect".
- I did not verify current Safari/Firefox version numbers for `view-transition-class` support beyond the Next.js note.

---

## Q5. Component patterns: how shadcn/ui, Radix, Geist and M3 Expressive structure buttons, inputs, cards, dialogs/sheets, toasts, menus and empty states, and what makes them feel polished

### Takeaway
Polish comes from **systematic states**, not decoration. Each interactive component maps to fixed scale steps: background normal/hover/pressed, border default/hover/active, text primary/secondary. Add visible 2px focus rings at 3:1 contrast, consistent heights per density, popovers that scale from their trigger, sheets on mobile, and short ease-out motion. Emphasis goes to one primary action per view, made larger, filled and in brand color (M3 Expressive), while everything else stays quiet.

### Cited Findings
- **State mapping (Radix):** component bg 3 normal, 4 hover, 5 pressed/selected; border 6 non-interactive (cards and separators), 7 interactive, 8 strong plus **focus rings**; 9 solid, 10 solid hover; 11 and 12 text. — [Radix Colors](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale)
- **State mapping (Geist):** 100/200/300 bg default/hover/active; 400/500/600 border default/hover/active; 700/800 high-contrast bg and its hover (primary buttons); 900/1000 secondary/primary text. Prefer solid gray borders, and use gray-alpha only when a border must blend. — [Geist Colors](https://vercel.com/geist/colors)
- **Token pairing (shadcn):** every surface token has a `-foreground` partner (`card`, `popover`, `primary`, `secondary`, `muted`, `accent`). Inputs get their own `--input` border token, and focus uses `--ring`. — [shadcn/ui Theming](https://ui.shadcn.com/docs/theming)
- **Emphasis (M3 Expressive):** key actions use larger size, a secondary/brand color and high-contrast containment (for example the enlarged Send button). Removing text labels from actions **reduced usability**. Unstructured layouts scored lower. — [design.google](https://design.google/library/expressive-material-design-google-research)
- **Focus (WCAG 2.2):** 2.4.13 (AAA) asks for a ≥2px perimeter and 3:1 change. 2.4.11 (AA) says focused elements must not be fully hidden by sticky content. Target size is ≥24×24px (AA). — [W3C WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- **Overlay motion:** popovers and menus scale from their trigger origin, modals stay centered, toasts use 400ms ease (Sonner), dropdowns 150–250ms, modals and drawers 200–500ms, and `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for sheets. Never start from `scale(0)`. — [Emil Kowalski STANDARDS.md](https://raw.githubusercontent.com/emilkowalski/skills/main/skills/review-animations/STANDARDS.md)
- **Interactive state feedback is essential** where styles are bold. NN/g notes that elements can lose recognizability without clear hover and active cues. — [NN/g](https://www.nngroup.com/articles/neobrutalism/)
- **Liquid Glass lesson:** a translucent chrome over content needs "opaque reading zones", and default legibility shouldn't depend on users enabling Reduce Transparency. — [daisyUI trends 2026](https://trends.daisyui.com/ui-design-trends-2026/); [UX Collective](https://uxdesign.cc/did-apple-abandoned-its-own-design-heuristics-accessibility-principles-2d616ed7ace5)

### Inferences (component spec for Direction B)
- **Buttons.** Heights 32 (sm, desktop dense), 40 (default), 48 (lg / mobile primary). Variants:
  - `primary`: brand-500 bg with ink-950 text, or brand-700 with white.
  - `secondary`: neutral-100 bg with neutral-900 text and a 1px neutral-200 border.
  - `ghost`: transparent, neutral-100 hover.
  - `destructive`
  - `link`
  - All variants get `:active` scale 0.97 and `focus-visible` with a 2px ring in brand-600 at a 2px offset (`outline` / `ring-2 ring-offset-2`).
  - Disabled at 50% opacity with `cursor-not-allowed`; a loading state keeps the width and shows a spinner.
  - Keep text labels on all primary actions (M3 finding).
  - shadcn's own default sizes are roughly h-8/h-9/h-10 (from memory; verify in ui.shadcn.com/docs/components/button).
- **Inputs.** 40–44px tall with **16px text**, a 1px border of about 3:1 against the surface (darker than neutral-300), focus border plus ring in brand-600, an always-visible label (not placeholder-only), helper and error text below with an icon, and danger color for errors.
- **Cards.** White surface, 1px neutral-200 border, `shadow-xs` or none at rest, `shadow-md` plus border-strong on hover (only on `hover: hover` devices), 12–16px radius, and 16–24px padding. Make the **whole card clickable** with one primary link and a separate overflow menu button.
- **Dialogs and sheets.** Desktop: centered dialog, `shadow-lg`, 16px radius, 200–300ms ease-out scale 0.96→1 plus fade. Mobile (<640px): bottom sheet with a drag handle, about 400ms `--ease-drawer`, and spring drag-to-dismiss (Vaul-style). Trap focus, close on Esc, and return focus to the trigger (Radix Dialog behavior).
- **Toasts.** Bottom-center on mobile (above the bottom nav, never covering focused inputs), bottom-right on desktop, 400ms ease, icon plus text for status, and an "Undo" action for destructive operations instead of confirm dialogs where possible (Sonner-style).
- **Menus and popovers.** Scale from the trigger origin, 150–200ms; item height 32–36px desktop and 44px touch; keyboard navigable (Radix primitives).
- **Empty states.** Friendly illustration or lucide icon in a brand-100 circle, a Bricolage/Display heading, one sentence, and **one** primary CTA ("Upload a file"). This is the right place for expressive personality.
- **Focus ring token.** `--ring: brand-600 #169F65` (3.41:1 vs white, which satisfies the 3:1 non-text contrast). Never remove outlines.
- **Density.** Two densities: comfortable for mobile and first-run, compact for desktop lists (32px rows). Express them through tokens, not ad-hoc classes.

### Gaps
- I did not fetch component-level docs (shadcn Button/Dialog/Sheet/Sonner pages, Radix Dialog accessibility notes, Geist component specs, M3 button specs). The heights and behaviors in Inferences above draw on general knowledge and should be checked against ui.shadcn.com, radix-ui.com/primitives and m3.material.io.
- No source was retrieved on empty-state best practices (for example NN/g's empty-state article).

---

## Q6. Tailwind v4 implementation best practices: @theme tokens, CSS variables, avoiding !important, dark mode via @custom-variant, container queries

### Takeaway
Define **runtime semantic variables in `:root` / `.dark`**, then **map them to utilities with `@theme inline`**. Put static scales (fonts, radius, shadows, easings, breakpoints) in `@theme`. Optionally reset unwanted default palettes with `--color-*: initial`. Enable class- or attribute-based dark mode with `@custom-variant`. This removes every hand-written `.bg-*` / `.text-*` `!important` class in the current `globals.css`; those classes duplicate what `@theme` already generates. The likely root cause of the "unreliable rendering" that prompted `!important` is referencing `next/font` variables (`var(--font-bricolage)`) inside plain `@theme` instead of `@theme inline`.

### Cited Findings
- "Use `@theme` when you want a design token to map directly to a utility class, and use `:root` for defining regular CSS variables that shouldn't have corresponding utility classes." Theme variables must be top-level, not nested under selectors or media queries. — [Tailwind: Theme variables](https://tailwindcss.com/docs/theme)
- Namespaces generate utilities: `--color-*`, `--font-*`, `--text-*`, `--font-weight-*`, `--tracking-*`, `--leading-*`, `--breakpoint-*`, **`--container-*` (container query variants like `@sm:*` and `max-w-*`)**, `--spacing-*`, `--radius-*`, `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*`, `--blur-*`, `--ease-*`, `--animate-*`, `--aspect-*`. — [Tailwind: Theme](https://tailwindcss.com/docs/theme)
- `@theme inline` is for variables that reference other variables (e.g. `--font-sans: var(--font-inter)`). Without `inline`, "`var(--font-sans)` is resolved where `--font-sans` is defined", so the next/font variable may not be set yet and text falls back to `sans-serif`. — [Tailwind: Theme](https://tailwindcss.com/docs/theme)
- Reset a namespace with `--color-*: initial;` (removes `bg-red-500` etc.) or the whole theme with `--*: initial;`. `@theme static` always emits all variables. Tokens can live in a separate imported CSS file. — [Tailwind: Theme](https://tailwindcss.com/docs/theme)
- Dark mode: by default `dark:` uses `prefers-color-scheme`. For manual toggling, use `@custom-variant dark (&:where(.dark, .dark *));` or `@custom-variant dark (&:where([data-theme=dark], [data-theme=dark] *));`. Apply the class with an inline `<head>` script reading `localStorage` + `matchMedia` to avoid FOUC (three-way light/dark/system), or render it server-side. — [Tailwind: Dark mode](https://tailwindcss.com/docs/dark-mode)
- shadcn uses `@custom-variant dark (&:is(.dark *));` plus `@theme inline { --color-background: var(--background); ... }` to map its `:root`/`.dark` OKLCH variables. Unlike Tailwind's documented `:where(...)` form, `:is()` keeps specificity and does not match the `.dark` element itself. — [shadcn/ui Theming](https://ui.shadcn.com/docs/theming); [Tailwind: Dark mode](https://tailwindcss.com/docs/dark-mode)
- Evil Martians: components should reference colors only via `var()`; switch themes by redefining custom properties. — [Evil Martians](https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl)

### Inferences: recommended `globals.css` skeleton (illustrative; values from Q3)
```css
@import "tailwindcss";
@custom-variant dark (&:where(.dark, .dark *));

/* 1) Runtime semantic tokens (swap per theme) */
:root {
  color-scheme: light;
  --background: oklch(0.985 0.004 160);      /* #F8FBF9 */
  --foreground: oklch(0.21 0.012 160);       /* #141A16 */
  --surface: oklch(1 0 0);
  --surface-muted: oklch(0.967 0.006 160);   /* #F1F5F3 */
  --border: oklch(0.928 0.008 160);          /* #E3E9E5 */
  --border-strong: oklch(0.62 0.014 160);    /* ~3:1 for inputs */
  --muted-foreground: oklch(0.46 0.016 160); /* #515B55, 6.8:1 */
  --primary: oklch(0.722 0.164 158);         /* #19C37D brand */
  --primary-foreground: oklch(0.25 0.05 158);/* #072918, 6.8:1 */
  --primary-strong: oklch(0.52 0.118 158);   /* #0D7D4E, white text 5.2:1 */
  --ring: oklch(0.62 0.14 158);              /* #169F65 */
  --highlight: oklch(0.917 0.155 98);        /* #FFE45C */
  --danger: oklch(0.579 0.206 23.2);         /* #D92D3A */
  --danger-subtle: oklch(0.971 0.013 25);
  --success-subtle: oklch(0.965 0.03 158);
  --shadow-color: oklch(0.24 0.03 163);
}
.dark {
  color-scheme: dark;
  --background: oklch(0.19 0.013 160);       /* #0F1612 */
  --foreground: oklch(0.93 0.008 160);       /* #E4EAE6 */
  --surface: oklch(0.22 0.014 160);
  --surface-muted: oklch(0.26 0.015 160);
  --border: oklch(1 0 0 / 10%);
  --border-strong: oklch(1 0 0 / 22%);
  --muted-foreground: oklch(0.72 0.015 160); /* 7.5:1 */
  --primary: oklch(0.76 0.165 158);          /* #30D088 */
  --primary-foreground: oklch(0.25 0.05 158);
  --ring: oklch(0.76 0.165 158);
  /* ...status tokens lightened... */
}

/* 2) Map runtime vars -> utilities (inline because they reference vars) */
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-surface: var(--surface);
  --color-surface-muted: var(--surface-muted);
  --color-border: var(--border);
  --color-border-strong: var(--border-strong);
  --color-muted-foreground: var(--muted-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-strong: var(--primary-strong);
  --color-ring: var(--ring);
  --color-highlight: var(--highlight);
  --color-danger: var(--danger);
  --font-sans: var(--font-jakarta), ui-sans-serif, system-ui, sans-serif;
  --font-display: var(--font-bricolage), var(--font-jakarta), sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
  --shadow-xs: 0 1px 2px oklch(from var(--shadow-color) l c h / 0.06);
  --shadow-md: 0 2px 4px oklch(from var(--shadow-color) l c h / 0.05),
               0 8px 24px oklch(from var(--shadow-color) l c h / 0.08);
}

/* 3) Static scales */
@theme {
  --radius-sm: 0.45rem; --radius-md: 0.6rem; --radius-lg: 0.75rem;
  --radius-xl: 1.05rem; --radius-2xl: 1.35rem;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-old(*), ::view-transition-new(*), ::view-transition-group(*) {
    animation-duration: 0s !important; animation-delay: 0s !important; /* per Next.js guide */
  }
}
```
- Migration notes:
  - Delete the `:root` duplicate tokens and the hand-written utility classes with `!important` (globals.css lines 58–138). Delete `color-scheme: light !important`.
  - Move font variables to `@theme inline`.
  - Rename tokens to semantic names (`bg-background`, `text-muted-foreground`, `border-border`, `bg-primary text-primary-foreground`) so dark mode works without touching components.
  - Keep the only `!important` in the reduced-motion override.
- Optional: `--color-*: initial;` to remove Tailwind's default palette and stop off-system colors (`bg-red-500`) creeping into components. The trade-off is losing quick prototyping colors.
- Container queries: use `@container` on cards and grid sections (file grid, tools hub bento) with `@sm:` / `@md:` variants, so components adapt to their slot (sidebar vs main) rather than the viewport. The `--container-*` namespace customizes the breakpoints.
- Theme toggle: three-way (light/dark/system) with an inline head script (Tailwind's documented pattern) or a cookie read server-side in the root layout to avoid flash. Default to **system**. On shared shop desktops, the light default will usually apply.

### Gaps
- I did not fetch Tailwind's container-query docs page directly; container behavior is inferred from the theme namespace table.
- `oklch(from var(...))` relative color inside `@theme inline` shadow values was not tested in this repo's build. If Lightning CSS rejects it, fall back to literal OKLCH with alpha.
- I did not check whether `next-themes` (a common helper) supports React 19.3 / Next 16.4. The Tailwind-documented inline-script approach avoids the dependency.
