# Document Tools Hub (Conversion Center) and Saved-Link Management in a File Dashboard: UX Patterns

Research scope: how to organize, present, and navigate a large set of third-party document tools (iLovePDF + PDF24 Tools), how to surface contextual actions on file cards, how to hand users off to external providers, how to display mixed files + links, and whether the hub should be an overlay or a route. Research date: December 2026. Tool budget was ~15 calls, so several of the suggested products (Adobe Acrobat online, Sejda, CloudConvert, TinyWow, Padlet, Linktree, Microsoft Loop, Google Drive shortcuts) were NOT examined. They are listed under Gaps.

Method note: competitor pages were read with a text-only fetcher. Text, labels, counts, and structure are reliable. Visual details (icon colors, card styling) were NOT captured and are not claimed below. Findings marked "(search snippet)" come from search-result summaries, not full-page reads, and are lower confidence.

---

## Q1. How do the big PDF tool sites organize dozens of tools?

### Takeaway
The three sites checked each use a different model. iLovePDF uses category filter tabs over a single card grid, plus a grouped mega menu. Smallpdf's tools page is one flat, uncategorized grid. PDF24 uses long sectioned lists topped by personalized "Favorites / Last used / Frequently used" rows, plus search. For roughly 40–60 tools from two providers, the most useful combination is iLovePDF's few verb-based category chips plus PDF24's search and personalization rows.

### Cited Findings
**iLovePDF (homepage, live Dec 2026)**
- The homepage grid has category filter tabs named exactly "All", "Workflows", "Organize PDF", "Optimize PDF", "Convert PDF", "Edit PDF", "PDF Security", and "PDF Intelligence" — [iLovePDF](https://www.ilovepdf.com/)
- The main grid has 31 tool cards plus 2 workflow cards. Each card is a link with a bold title and a one- or two-sentence description — [iLovePDF](https://www.ilovepdf.com/)
- "New!" badges appear on four cards: PDF Forms, AI Summarizer, Translate PDF, and PDF to Markdown. No "Popular" badge was found — [iLovePDF](https://www.ilovepdf.com/)
- The homepage content has no tool search box — [iLovePDF](https://www.ilovepdf.com/)
- The top bar shows the three most common tools directly (Merge PDF, Split PDF, Compress PDF). After them comes a "Convert PDF" menu with "Convert to PDF" and "Convert from PDF" submenus — [iLovePDF](https://www.ilovepdf.com/)
- The "All PDF tools" mega menu groups tools as "Organize PDF", "Optimize PDF", "Convert to PDF", "Convert from PDF", "Edit PDF", "PDF security", and "PDF Intelligence" — [iLovePDF](https://www.ilovepdf.com/)
- A "Create a workflow" card leads to a builder where users chain their preferred tools into reusable workflows. This is a Premium feature ("Connect tools and create custom workflows") — [iLovePDF](https://www.ilovepdf.com/); see also [iLovePDF blog: Automate repetitive PDF tasks with Workflows](https://www.ilovepdf.com/blog/automate-pdf-tasks-with-ilovepdf-workflows) (search snippet)

**Smallpdf ("All Smallpdf Tools" page)**
- The page is one flat list of 48 tool cards under the heading "All Smallpdf Tools", with no category groupings, no search field, and no "Popular" or "New" labels. Each card is a tool name plus a one-line benefit description, for example "Compress PDF" with "Reduce the size of your PDF without losing quality" — [Smallpdf tools](https://smallpdf.com/pdf-tools)
- Grouping happens only in the top-nav "Tools" menu, with entries such as Compress, Convert, Merge, Edit, Sign, and AI PDF — [Smallpdf tools](https://smallpdf.com/pdf-tools)

**PDF24 Tools ("All tools" page)**
- The page opens with three personalized rows: "Favorites", "Last used", and "Frequently used". The "Frequently used" row showed 9 tools, including Merge, Split, and Compress — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)
- Category sections and approximate counts are "Create" (11), "Invoices" (6), "Edit" (12), "Organize" (15), "Optimize & repair" (11), "Security & privacy" (7), "View & check" (6), "Convert to PDF" (31), "Convert from PDF" (21), "Convert images" (9), and "Desktop" (3). That is about 130 listings, and some tools appear in several categories — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)
- The page has search, with the empty-state text "No result was found for your search. Try a different keyword." — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)
- Some tool descriptions advertise privacy-preserving local processing. "Compare PDFs" works "without uploading", and the password generator creates passwords "on your device" — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)

### Inferences
- **Three proven models:** (a) filter tabs over one grid (iLovePDF), (b) flat grid with nav-menu grouping (Smallpdf), (c) sectioned long list with personal rows and search (PDF24). Model (c) scales best past about 50 tools. Model (a) is the fastest to scan when there are fewer than about 40 tools.
- All three split "Convert to PDF" from "Convert from PDF". That direction-based split matches how users think ("I have a Word file and need a PDF"), so it is worth copying.
- All three use the same card anatomy: a verb-plus-object title ("Compress PDF") and a one-line benefit description. None of them uses icon-only tiles.
- Both iLovePDF and PDF24 surface the top 3 tools (Merge, Split, Compress) ahead of everything else. A student print app should do the same, probably with Word→PDF, Compress PDF, Merge PDF, and Image→PDF, since print shops usually want one PDF.
- **Do:** Use 5–7 verb-based category chips: All · Convert to PDF · Convert from PDF · Organize (merge/split/rotate/reorder) · Optimize (compress/OCR/repair) · Edit & Sign · Security. Add "Favorites" and "Recently used" rows at the top, stored in localStorage, following PDF24's pattern.
- **Do:** Deduplicate across providers. Show one "Compress PDF" card with a small provider switch, not two cards (one per provider). PDF24 already repeats tools across categories, and repeating them across providers too would make the grid noisy.
- **Do:** Use "New" badges sparingly, as iLovePDF does with only 4 of 31. Don't badge every tool.
- **Don't:** Ship a flat list of 40+ tools with no grouping or search, the way Smallpdf's tools page does, unless search is strong.

### Gaps
- Adobe Acrobat online, Sejda, CloudConvert, and TinyWow were not examined within the tool budget, so I have no verified data on their categories or menus.
- Icon colors were not captured by the text fetcher, including whether iLovePDF color-codes by category. I make no claim about color systems.
- I found no published user criticism, usability tests, or reviews of these tool-hub layouts. Statements about "what works" are inferences.

---

## Q2. Search and navigation for large tool sets (command palette, filters vs tabs vs chips, keyboard, empty states)

### Takeaway
For a hub of about 50 tools, the best fit is a search-first screen: an auto-focused search field with synonym and fuzzy matching, single-select category chips, and keyboard navigation through results. A global Ctrl/⌘+K palette can sit on top as an accelerator, but core navigation must not depend on it. No-results states should suggest a next step, not just "no results".

### Cited Findings
- Command palette principles: the palette should be reachable everywhere with one shortcut that also closes it. It should be "the one place where users can find every command" and use fuzzy, typo-tolerant, case-insensitive matching. It should match synonyms and aliases while showing the preferred title. It should rank by relevance, boost commands relevant to the current context, hide only "fully irrelevant" ones, and give each command its own icon (Superhuman, Oct 12 2021) — [Superhuman: How to build a remarkable command palette](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/)
- The same article suggests usage-based ordering (recently used) as an idea but gives no detailed method, and it does not cover no-results handling — [Superhuman](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/)
- NN/g: accelerators such as keyboard shortcuts should be enhancements layered on the core interface. Discovering them should not be critical to using the product (search snippet) — [NN/g: UI Accelerators](https://www.nngroup.com/articles/ui-accelerators/)
- Use a palette for long-tail actions, show the matching keyboard shortcuts in the results list, and introduce new users to critical shortcuts sparingly (search snippet) — [Dynatrace Developer: Plan keyboard shortcuts](https://developer.dynatrace.com/develop/keyboard-shortcuts/plan-keyboard-shortcuts/)
- Palette search lets users find features "in just a few keystrokes" without memorizing shortcuts (search snippet) — [Mobbin glossary: Command palette](https://mobbin.com/glossary/command-palette)
- VS Code publishes UX guidelines for its command palette, an established reference implementation. The page was not read in this session — [VS Code UX guidelines: Command Palette](https://code.visualstudio.com/api/ux-guidelines/command-palette)
- PDF24 pairs search with sectioned categories, and its no-results message is only "No result was found for your search. Try a different keyword." — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)
- iLovePDF relies on category tabs and has no on-page search — [iLovePDF](https://www.ilovepdf.com/)

### Inferences
- **Do:** Auto-focus the search field when the hub opens and give it a visible shortcut hint ("/" or Ctrl+K). Filter live as the user types, across the title, description, and an alias list.
- **Do:** Add bilingual aliases for Indonesian-speaking students, for example compress = "kompres/perkecil/kecilkan ukuran", merge = "gabung/satukan", split = "pisah/potong", Word→PDF = "docx ke pdf/ubah word", and OCR = "scan ke teks". This applies Superhuman's synonyms principle.
- **Do:** Make category chips single-select and horizontally scrollable on mobile, with "All" as the default. Combine them with search using AND logic, and show the result count ("12 alat").
- **Do:** Support the keyboard: ↑/↓ or arrow keys move through the grid, Enter opens the tool, Esc clears the query first and closes the hub on a second press. Highlight the active result and announce the result count through an `aria-live` region.
- **Do:** Make the no-results state actionable. Echo the query, offer "Clear filters" if a chip is active, show "Search all categories/providers", suggest 3 popular tools, and handle typos with fuzzy matching. PDF24's plain message is the minimum baseline, not the target.
- **Do:** Keep the query, chip, and provider in the URL (`?q=&cat=&provider=`) so that Back, refresh, and sharing keep state. See Q6.
- **Chips vs tabs vs faceted filters:** with about 50 tools in one dimension (category), chips or tabs are enough. Faceted multi-filters (category × provider × input format) would be over-engineering here. Provider is better handled as a per-card toggle or a global preference than as a filter. This is an inference, and no source tested it directly.
- **Don't:** Make the Ctrl+K palette the only way to find tools. Per NN/g, accelerators are a layer on top of the core UI.

### Gaps
- I found no dedicated NN/g article on command palettes, and no quantitative study comparing chips, tabs, and filters for tool catalogs.
- The full VS Code, Dynatrace, and Mobbin pages were not read. Their claims above come from search snippets.

---

## Q3. Contextual actions on file cards: inline vs menu, chaining, progressive disclosure

### Takeaway
Show at most one or two type-specific next actions directly on each file card, for example "Compress" on a PDF or "To PDF" on a DOCX. Put the remaining secondary actions in a clearly labelled, always-visible kebab menu placed on the card. Smallpdf's "Connected Workflows" (choose another tool on the result page without downloading) shows that chaining next actions is an established pattern.

### Cited Findings
- NN/g's 10 contextual-menu guidelines (Kate Kaplan, Nov 28 2025) — [NN/g: Designing Effective Contextual Menus: 10 Guidelines](https://www.nngroup.com/articles/contextual-menus-guidelines/):
  1. Reserve menus for secondary actions, and keep frequent or critical actions visible.
  2. Place the trigger within or beside the object it controls.
  3. Make the icon prominent, with adequate size and contrast, and avoid hover-only triggers.
  4. Group related actions, and show a few related action icons before the overflow icon to hint at its contents.
  5. Use the same icon consistently, and don't repurpose it for expanding content or panels.
  6. Label the icon with a specific label or tooltip such as "Post Actions", not "Options".
  7. Use the icon only for actions, not for "Read more" or expand.
  8. Don't hide one or two actions in a menu. Show them directly.
  9. Don't use the hamburger icon for contextual menus.
  10. Support keyboard and screen readers.
- Kebab (⋮) and meatball (⋯) icons are both recognized as "more options", but they have low information scent because users can't predict what is inside — [NN/g](https://www.nngroup.com/articles/contextual-menus-guidelines/)
- Smallpdf "Connected Workflows": after a task, a results page lets users download or share the file and open other tools. An "Export As" menu lists tools to continue with, such as compress, edit, organize, password-protect, or eSign, without downloading first (search snippet) — [Smallpdf blog: How to move between Smallpdf tools](https://web.smallpdf.com/blog/how-to-move-between-smallpdf-tools); [Smallpdf starter guide](https://smallpdf.com/starter-guide-to-smallpdf)
- iLovePDF goes further and lets users save tool chains as reusable "Workflows" (Premium) — [iLovePDF](https://www.ilovepdf.com/)
- Command palettes should boost commands that are relevant to the current context and hide only those that are fully irrelevant — [Superhuman](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/)
- Apple HIG has a dedicated context-menus page. It was not read in this session — [Apple HIG: Context menus](https://developer.apple.com/design/human-interface-guidelines/context-menus)

### Inferences
- **Do:** Map MIME type or extension to at most 2 suggested actions shown inline as small text buttons or chips on the card:
  - PDF → "Kompres" and "Gabung"
  - DOCX/DOC → "Ubah ke PDF"
  - PPTX → "Ubah ke PDF"
  - JPG/PNG → "Ubah ke PDF"
  - Scanned PDF → "OCR"

  The card's own primary action (Print/Download/Open) stays the most prominent.
- **Do:** Add a final menu item "Semua alat untuk file ini…" that opens the tools hub pre-filtered to tools accepting that input type, for example `/tools?input=pdf`. This is progressive disclosure: two inline suggestions, then a menu, then the full hub.
- **Do:** Make the kebab always visible, not hover-only, which matters on touch devices. Place it on the card and give it an accessible label such as `aria-label="Aksi untuk {filename}"` (NN/g #2, #3, #6, #10).
- **Do:** Group menu items with separators: Open/Print/Download | Convert & tools | Rename/Copy link | Delete (destructive, last, red).
- **Don't:** Show more than 2 suggestion chips per card, or show the same suggestions on every card. Suggestions that ignore context turn into visual noise.
- **Don't:** Put the only action in a menu (NN/g #8). If a link card has only "Open" and "Delete", show "Open ↗" inline and keep Delete in the menu.
- **Consider:** After a user returns from an external tool, a lightweight "Upload hasilnya" (upload the result) prompt would close the loop, the way Smallpdf's results page continues to the next tool. This is an inference, and no source covers third-party round-trips.

### Gaps
- Google Drive and Dropbox "Open with" and suggested-action patterns, and Material Design 3 menu guidance, were not researched within budget.
- I found no data on the click-through rate of inline suggestions versus menu items.

---

## Q4. Third-party handoff: signaling external sites, new tabs, trust and privacy, provider choice

### Takeaway
Opening the external tool in a new tab is justified here. NN/g's guidance names the "launching pad" case: users go back to the original tab after the task in the new one. It must be signaled before the click with an icon and text. Trust copy should be short and factual: which site opens, that the file is processed there, and whether it must be re-uploaded. Use a sensible default provider per tool, with an optional switch.

### Cited Findings
- NN/g (Nielsen & Kaley, Sep 27 2020): links should generally open in the same tab. A new tab is appropriate when the original page "serves as a launching pad" that users return to, or when users reference content in one window while working in another — [NN/g: Opening Links in New Browser Windows and Tabs](https://www.nngroup.com/articles/new-browser-windows-and-tabs/)
- New tabs are discouraged in multistep workflows, because users prefer Back between steps. They are also discouraged when users already have many tabs open, and on mobile, where the previous screen is not visible — [NN/g](https://www.nngroup.com/articles/new-browser-windows-and-tabs/)
- NN/g recommends warning users before the click with "contextual messaging and perhaps even an icon", applied consistently — [NN/g](https://www.nngroup.com/articles/new-browser-windows-and-tabs/)
- NN/g on PDFs: on desktop, opening PDFs in new tabs is usually reasonable. On mobile, open them in the same tab or avoid them — [NN/g](https://www.nngroup.com/articles/new-browser-windows-and-tabs/)
- PDF24 builds trust through specific, tool-level privacy claims such as "without uploading" and "created on your device", not only generic badges — [PDF24 all tools](https://tools.pdf24.org/en/all-tools)
- Smallpdf's tools page makes no file-deletion or encryption claims and only links a Privacy Notice in the footer. Privacy messaging is therefore not always on the tool index page — [Smallpdf tools](https://smallpdf.com/pdf-tools)

### Inferences
- **Do:** Label every tool card that leaves the app, for example "Buka di iLovePDF ↗" or a small provider logo plus an external-link icon. Add screen-reader text "(membuka tab baru)", or `aria-label` text that ends with "opens in new tab". Use `target="_blank" rel="noopener noreferrer"`.
- **Do:** Open in a new tab on desktop, because the app is the launching pad and the user returns to it to upload the converted file for printing. On mobile, consider the same tab or a short interstitial explaining "Kamu akan pindah ke situs lain", since NN/g cautions against new tabs on mobile.
- **Do:** Use a one-line trust note per provider in the hub header or provider switch, for example "Alat ini milik pihak ketiga (iLovePDF / PDF24). File kamu diunggah ke situs mereka, bukan disimpan oleh kami." Link to each provider's privacy page. Don't invent deletion times. Quote them only from the provider's own policy.
- **Do (likely needed):** Tell users plainly that they must download the file from the app and upload it on the provider site, unless a file-passing integration exists. Add a "Unduh file dulu" step or a button next to the external link when launched from a file card.
- **Provider choice:** Default to one provider per tool, the one that is free, supports the needed tool, and has the fewest limits. Show a small segmented switch "iLovePDF | PDF24" only where both offer the tool, and remember the user's last choice. Forcing a provider decision before every tool adds a decision with little value. This is an inference from the "sensible defaults" principle, and no source in this session tested provider pickers.
- **Don't:** Mix internal and external actions without visual distinction. Internal actions such as "Print" or "Download" should look different from outbound links.

### Gaps
- I found no source on UX for choosing between equivalent third-party providers, whether to use a default or a picker.
- Provider file-retention policies (iLovePDF, PDF24, Smallpdf) were not captured by the fetches. Check them on each provider's privacy or security page before quoting any deletion time.
- The WAI/WCAG guidance on announcing new windows (technique G201) was not fetched.

---

## Q5. Mixed content dashboards: files and saved links together

### Takeaway
Use one unified list or grid with type filter chips ("Semua · File · Tautan", optionally per-service) and a shared card anatomy. Distinguish link cards by favicon or service icon, title, domain, and an external-link affordance. Treat rich previews as optional, because unfurl and embed often fail. Notion's three tiers (inline mention, bookmark card, full embed) and Raindrop's switchable views are the reference patterns.

### Cited Findings
- Notion offers three representations of a pasted link. "Paste as mention" is inline like text and less prominent. "Paste as bookmark" is a block showing title, description, and URL. An embed shows the live content and is resizable — [Notion Help: Embed and connect other apps](https://www.notion.com/help/embed-and-connect-other-apps)
- In Notion, some sites block embedding, and those show a "Failed to Load" error. Google Docs and Sheets are embedded via `/drive` or "Browse Google Drive". Zoom links get a special "Paste as preview" after authentication — [Notion Help](https://www.notion.com/help/embed-and-connect-other-apps)
- Raindrop.io lets users switch view modes. The homepage lists Grid, Headlines, Masonry, and List — [Raindrop.io](https://www.raindrop.io). A user forum lists 'List', 'Headlines', 'Cards', and 'Moodboard', so naming has varied over time — [Raindrop feedback forum](https://better.raindrop.io/feature-requests/p/more-use-for-descriptions-a-new-list-look) (search snippet)
- Raindrop 5.0 lets each view mode be configured separately (for example, covers only in Moodboard), with a configurable thumbnail position (search snippet) — [Raindrop.io 5.0 release notes](https://blog.raindrop.io/raindrop-io-5-0)
- Fast Company describes Raindrop showing links as a list, as cards in a gallery, or as a visual moodboard (search snippet) — [Fast Company](https://www.fastcompany.com/91171714/raindrop-is-a-great-tool-for-organizing-bookmarks)
- Visual bookmark managers turn saved links into image-rich cards using page thumbnails or custom covers (third-party roundup, search snippet) — [Viasocket roundup](https://viasocket.com/discovery/blog/5a0nqr/7-visual-bookmark-managers-for-designers-that-shine)

### Inferences
- **Do:** Show a unified grid or list sorted by recent, with filter chips "Semua", "File", and "Tautan", plus optional service chips that appear only when present (Drive, Docs, Canva, Figma, Lainnya). A student looks for "my material for printing" regardless of whether it is a file or a link, so unified beats separate sections. A small "Tautan" section header is acceptable when the user has few links.
- **Do:** Give every item a shared card anatomy:
  - Leading visual: file-type icon or thumbnail for files, service logo or favicon for links.
  - Title.
  - Meta line: "PDF · 1,2 MB · 2 jam lagi" for files, "docs.google.com" for links.
  - One primary action: Print/Download for files, "Buka ↗" for links.
  - Kebab menu.

  The external-link icon plus the domain is the key difference cue, matching Notion's bookmark card (title, description, URL).
- **Do:** Detect the service by hostname, for example `drive.google.com`, `docs.google.com/document|presentation|spreadsheets`, `canva.com`, and `figma.com`. Show a branded chip or icon and a sensible default title such as "Google Docs", editable by the user. Fall back to the favicon (for example via the site's `/favicon.ico` or a favicon service) and then to a generic link icon.
- **Do:** Treat link previews (OG image, description) as progressive enhancement. Fetch them server-side, cache them, and show a skeleton, then the favicon card, if the fetch fails. Many sites block embeds (Notion's "Failed to Load"), and Google Drive/Docs links to private files usually return no useful preview. Don't block card rendering on the unfurl.
- **Do:** Offer a compact List view and a visual Grid view toggle, following Raindrop's per-view configuration. Use List as the default on mobile.
- **Don't:** Live-embed Canva, Figma, or Docs content inside dashboard cards. It is heavy, often blocked, and has privacy implications. Keep embeds behind an explicit "Pratinjau" action, if offered at all.
- **Do (print context):** Links can't be printed directly. Show a hint on link cards such as "Untuk mencetak, unduh sebagai PDF dari Google Docs/Canva", or a contextual action that opens the service's export page.

### Gaps
- Google Drive shortcuts, Padlet, Linktree, and Microsoft Loop link presentation were not researched within budget.
- Raindrop's handling of favicons was not confirmed by any source found.
- I found no usability data comparing a unified list of files and links against separate sections.

---

## Q6. Full-screen overlay vs dedicated route for the tools hub

### Takeaway
A browse-search-filter-launch hub with about 50 tools is a substantial, multi-step browsing task. NN/g reserves modals for short, focused tasks, so the hub should be a real route with URL state. In Next.js it can still be shown as an overlay over the dashboard with intercepting plus parallel routes. That keeps deep-linking, refresh, Back-to-close, and Forward-to-reopen, which a pure client-state full-screen modal loses.

### Cited Findings
- NN/g (Fessenden, Apr 23 2017): modals interrupt and impose task-switching cost, and they can hide content the user needs. They suit short, focused tasks that don't require consulting other content. Flows with multiple steps or substantial input warrant a full page — [NN/g: Modal & Nonmodal Dialogs](https://www.nngroup.com/articles/modal-nonmodal-dialog/)
- NN/g: in multistep workflows users prefer the Back button to move between steps — [NN/g: New browser windows and tabs](https://www.nngroup.com/articles/new-browser-windows-and-tabs/)
- Next.js docs (lastUpdated 2026-10-14): Intercepting Routes combined with Parallel Routes build modals that are "shareable through a URL", preserve context on refresh "instead of closing the modal", close on backwards navigation, and reopen on forwards navigation — [Next.js: Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes)
- In that pattern, soft (client) navigation from the feed shows the overlay. A hard navigation (shared URL or refresh) renders the full standalone page instead — [Next.js: Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes)
- The matcher conventions are `(.)` for the same level, `(..)` for one level up, `(..)(..)` for two levels up, and `(...)` for the app root. The `(..)` convention counts route segments, not `@slot` folders — [Next.js: Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes)
- The docs give login modals and side-sheet carts as other examples of this pattern, and point to a reference gallery repo — [Next.js: Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes); [nextgram example](https://github.com/nextjs/nextgram)

### Inferences
- **Do:** Create `/tools` as a real page with query state `?q=&cat=&provider=&input=`. Optionally intercept it from the dashboard (`@modal/(.)tools`) so it opens as a full-screen sheet over the dashboard, while a direct visit or refresh shows the standalone page. Contextual shortcuts on file cards can deep-link to `/tools?input=pdf&cat=optimize`.
- **Do:** Make Back and Esc both close the overlay. The close button should call `router.back()` when the overlay was opened via soft navigation, and navigate to the dashboard otherwise.
- **Do (a11y, standard practice):** For the overlay, use `role="dialog"` with `aria-modal="true"` and a labelled heading. Move focus to the search input on open and return it to the triggering button on close. Trap focus inside, and make the background inert or non-scrollable. Render it through a portal, which matches the current implementation's portal-based modal. These follow the WAI-ARIA APG dialog pattern, which was not fetched in this session: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/
- **Don't:** Keep hub state only in React state inside a modal. Refresh loses the search and filter, Back leaves the dashboard instead of closing the hub, and links to a specific category can't be shared.
- **Implementation caveat:** The project's AGENTS.md warns that its Next.js version has breaking changes and says to consult `node_modules/next/dist/docs/`. That folder did not exist in this checkout when checked (path not found), so the implementer should confirm the intercepting and parallel route conventions against the installed version's docs or nextjs.org before building.

### Gaps
- The WAI-ARIA APG dialog pattern and WCAG guidance were not fetched. The a11y points above are standard practice but uncited in this session.
- I found no source directly comparing full-screen overlay hubs with dedicated pages in usability tests.
- NN/g's mega-menu and progressive-disclosure articles were not fetched within budget.
