# Homepage / Landing Page for a Single-Purpose Utility Whose Hero IS the Product Entry Point

Scope note: this covers a homepage where the hero is a username input shaped like a URL ("site/username") plus an "Open" button that opens or creates a personal file page (optional 4-digit PIN, files auto-deleted after 24h, phone upload via QR). The audience is Indonesian students, often on shared print-shop computers. All searches were generic. The product name and domain were never queried. The local Next.js version is **16.4.2**: its bundled docs live in `node_modules/next/dist/docs/` and were read directly.

Research date: 2026-12-18. Older research is marked with its year.

---

## 1. Hero patterns where the primary input is the product (layout, copy, microinteractions, single-field evidence)

### Takeaway
For a narrow single-purpose tool, the strongest pattern is a centered hero with:
- a short, specific headline;
- one dominant input-plus-button as the primary action;
- at most one quieter secondary link.

Studies favour specific CTA labels over generic ones. Single-field forms avoid the main source of form friction (a large number of visible fields). Validation should be gentle, positive and inline, and never shown before the user has finished typing.

### Cited Findings
- **Centered hero is the norm.** In a study of 100+ dev-tool landing pages (Evil Martians, Jul 2025), "the vast majority" used a centered hero composition. Side-by-side text and visual was the exception. Centered layouts with a max-width container were the most common overall. — [Evil Martians, "We studied 100 dev tool landing pages" (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **A live product embed fits narrow tools.** The same study lists six hero-visual options. It calls a "live product embed" realistic only for narrow-scope tools, giving image upscalers as the example. This describes a product whose whole purpose is one input. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **Two CTAs, one specific primary.** The study recommends two CTAs. The primary is bold, with specific wording ("Start building", "Download now") instead of a generic "Get started". The secondary ("View docs") is lighter or outlined so it does not compete. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **"No salesy BS" and "Clever and simple wins"** were the two rules that held across nearly every page studied. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **NN/g's homepage principles (Wang, Mar 2024):**
  - Use a concise tagline that says what the site does, and replace generic "welcome" copy.
  - Communicate unique value in "the users' language", without jargon.
  - Avoid vague CTA labels such as "Click Here", "Explore" and "Learn More".
  - Give top tasks visual weight, because "if everything is emphasized, nothing stands out".
  - Don't animate the logo, tagline or main headline.
  - Avoid popups and splash screens. The only exception is required consent or age gates.
  - Avoid "false floors", meaning a full-bleed hero with no cue that more content sits below.

  — [NN/g, "Homepage Design: 5 Fundamental Principles" (2024)](https://www.nngroup.com/articles/homepage-design-principles/)
- **NN/g on logo placement:** put the logo and name top-left and "avoid centered logos". This refers to the site logo in the header, not the hero content, so it does not conflict with a centered hero. — [NN/g (2024)](https://www.nngroup.com/articles/homepage-design-principles/)
- **A real input-first homepage has moved away from that pattern (2026).** The 2026 homepage of a well-known link-shortener/attribution product (Dub) has **no inline shortening input**. Its hero is the headline "Turn clicks into revenue", a one-line subheadline and two CTAs, "Start for free" and "Get a demo". Below sit a customer-logo strip, a "100,000+ customers" claim, testimonials and a SOC 2 badge. — [dub.co homepage, fetched Dec 2026](https://dub.co/)
- **Form-length evidence (Baymard):**
  - Test participants became intimidated when 10–15+ fields were visible on one checkout page.
  - Most sites could show 20–60% fewer fields by default.
  - These are checkout findings, not single-field studies.

  — [Baymard, form design](https://baymard.com/learn/form-design); [Baymard, inline validation](https://baymard.com/blog/inline-form-validation)
- **Inline validation (Baymard, 2024 benchmark):**
  - 31% of sites don't have inline validation, and 4% implement it wrongly.
  - Guidance: avoid premature validation, remove the error as soon as the field is corrected, and use positive validation.
  - Overly aggressive premature validation tells users they are wrong "before they have had a chance to type it correctly".

  — [Baymard, inline form validation](https://baymard.com/blog/inline-form-validation)
- **Autofocus is acceptable when the field is the page's whole purpose.**
  - Accessibility checklists generally advise against `autofocus`. The accepted exception is where the field is the whole purpose of the page, with Google search as the example. — [Webflow accessibility checklist](https://webflow.com/accessibility/checklist/task/avoid-using-autofocus-attribute)
  - MDN warns that autofocus can "teleport" screen-reader users without warning. — [MDN autofocus](https://developer.mozilla.org/docs/Web/HTML/Global_attributes/autofocus)
  - axe flags it, citing WCAG 1.3.2, 2.4.3 and 3.2.1. — [Deque axe-linter no-autofocus](https://dequeuniversity.com/rules/axe-linter/1.0/no-autofocus)
  - One WebAIM practitioner report says autofocus on the first input of a single-use page was appreciated by a head-mouse user in testing. — [WebAIM list](https://webaim.org/discussion/mail_message?id=28842)

### Inferences
**Do:**
- Keep the URL-shaped input plus "Buka" as the single dominant hero action.
- Render the "site/" prefix as a non-editable visual adornment inside the field (leading addon), so the mental model "this becomes my link" is visible before typing.
- Keep the field large (≥48px tall, ≥16px font so iOS does not zoom).
- Let **Enter** submit, and show a pending state on the button (spinner or "Membuka…").

This follows from Evil Martians' "live product embed" for narrow tools and NN/g's "give top tasks visual weight".

**Do:**
- Use a specific button label. "Buka" is short, but "Buka halaman" or "Buka / Buat" spells out the dual intent. NN/g and Evil Martians both warn against vague labels.
- Add one quiet secondary link under the input, such as "Cara kerjanya ↓" (how it works). It acts as an anchor scroll cue against NN/g's "false floor", which matters because a centered, input-only hero can look like the whole page.
- Write the headline in the problem-solution form recommended for early-stage products (see Section 3). Example: "Ambil file di komputer rental tanpa login WhatsApp" ("Get your files on the print-shop computer without logging into WhatsApp"). Follow it with a one-line subheadline carrying the mechanism and privacy promise, e.g. "Upload dari HP lewat QR · terhapus otomatis 24 jam".
- Use positive, non-premature inline feedback on the username:
  - Normalise it as the user types (lowercase, allowed characters).
  - Show allowed-character hints only after blur or submit.
  - Keep validation messages adjacent to the field (Baymard).

**Do (with caveat):** consider `autoFocus` on the hero input on desktop only. It is defensible because the field is the page's sole purpose (Webflow, WebAIM). On mobile, skip it because the opening keyboard covers the value proposition. This is an inference, not a tested finding.

**Don't:**
- Don't reveal "this username exists / is PIN-locked" before submit, unless you accept username enumeration. Pre-submit existence checks leak which names are in use, which conflicts with a privacy-first positioning. This is an inference; no source found specific to this product type.
- Don't add popups, cookie walls (unless legally required), or a splash or onboarding modal before the input (NN/g 2024).
- Don't animate the headline or tagline (NN/g 2024).

**Note:** Dub dropping its inline input suggests that input-as-hero suits products whose whole value is that single action. Once a product broadens, teams move to "sign up / demo" CTAs. This product is still single-purpose, so the input-first hero remains appropriate.

### Gaps
- The Linktree ("claim your username") and WeTransfer homepages could not be read. WebFetch got only a text summary for Linktree and a "couldn't load" error for WeTransfer, so their 2026 hero copy, input prefix and button labels are **not verified** here. Smash and Bento were not checked. Bento's status is unverified.
- No A/B-test evidence was found isolating "input-in-hero vs button-to-signup" conversion. No public study was found on URL-prefix ("site/____") inputs specifically.
- No controlled study was found on single-field forms in particular. The Baymard evidence is about field count in checkout forms.

---

## 2. Serving returning users (remembering the last username, keyboard-first flow, instant navigation)

### Takeaway
On shared print-shop computers, remembering identity locally is a real privacy risk, and mainstream security guidance tells users to *avoid* "remember me" on shared machines. Remembering should therefore be **opt-in, visible and easy to clear**, never silent. Speed for returning users should come instead from:
- a keyboard-first hero (focus, type, Enter);
- route prefetching;
- returning users bookmarking or typing their URL directly.

### Cited Findings
- **Avoid "remember me" on shared computers.** Consumer security guidance tells people on shared or public computers to uncheck any "remember me" boxes, because doing so "makes it easier for future users of the public computer to access your sensitive accounts". It also notes that closing the browser window does not log you out. — [StaySafeOnline (NCA), public computers](https://staysafeonline.org/resources/public-computers-and-wi-fi/)
- **Sources disagree on what "remember me" stores.** Some institutions say only the user ID is saved, never the password, while others describe saving credentials. The advice to avoid it on shared machines is the same either way. — [NCSECU Remember User ID](https://NCSECU.org/Security/RememberUserID.html); [PCPD Hong Kong booklet](https://pcpd.org.hk/misc/booklets/computer_wisely_e/html/files/assets/basic-html/page-9.html)
- **Private browsing helps but is not a full fix.** A browser's private mode should mean login info and data are not remembered once the window closes. — [Pepperdine IT, shared PC tips](https://community.pepperdine.edu/it/security/tips/sharedpc.htm)
- **`<Link>` prefetch makes navigation feel instant.** Next.js (bundled docs, v16.4.2) automatically prefetches routes linked with `<Link>` when they enter the viewport. Static routes are fully prefetched, and prefetching makes navigation "feel instant". — local `node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md` (public equivalent: [nextjs.org/docs/app/getting-started/linking-and-navigating](https://nextjs.org/docs/app/getting-started/linking-and-navigating))
- **Prefetching typed routes.** `router.prefetch(href, { onInvalidate })` can prefetch a route programmatically, for example a route the user is typing. `onInvalidate` was added in v15.4.0. — local `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md` (public: [nextjs.org/docs/app/api-reference/functions/use-router](https://nextjs.org/docs/app/api-reference/functions/use-router))
- **Simple, predictable URLs.** NN/g: "use a simple, predictable URL" that users can guess. — [NN/g (2024)](https://www.nngroup.com/articles/homepage-design-principles/)

### Inferences
**Do:**
- Treat the personal URL itself as the returning-user fast path. Tell users on the file page: "Simpan/bookmark site/namamu di HP-mu" ("Save or bookmark site/yourname on your phone"). Returning users can then skip the homepage entirely, on their own device.
- Make the hero keyboard-complete: focus the input (desktop), type, press Enter.
- Optionally debounce `router.prefetch('/' + slug)` about 300 ms after typing stops, so the file page opens instantly on Enter. Watch the server cost: dynamic routes only partially prefetch, and each prefetch may hit the database.
- If you add "recently opened" memory, make it an explicit, **default-off** checkbox, e.g. "Ingat nama ini di perangkat ini (jangan centang di komputer umum)" ("Remember this name on this device — don't tick on a public computer"). Store only the username, never the PIN. Show it as a dismissible chip, "Lanjut sebagai @nama ×", with a one-click "Lupakan" (forget).
- Put a prominent "Selesai & keluar" (done and leave) action on the file page. It clears any local state (localStorage, sessionStorage, PIN session) and returns to the homepage. This mirrors the "closing the browser ≠ logging out" warning (StaySafeOnline).

**Consider:** `autoComplete="off"` on the username field, so the browser's form history does not show previous users' names in a dropdown on shared PCs. This is an inference; browser behaviour varies and was not verified in this session.

**Don't:**
- Don't silently write the last username to localStorage. The core context (print-shop computer) is exactly the shared-computer case where security guidance says not to remember identity.
- Don't store or prefill the PIN anywhere client-side.

### Gaps
- No usability study was found that measures "remember last username" on shared computers for no-account tools.
- No data was found on how often Indonesian print-shop computers reset browser profiles. That would change how risky local memory is.
- The exact browser behaviour of `autocomplete="off"` on non-login text inputs in 2026 was not verified.

---

## 3. Explaining a new mental model quickly (how-it-works steps, animated demo vs static vs real UI)

### Takeaway
Use a short, **problem-oriented** narrative and a 3–4-step "how it works" built from **real UI states**:
1. Type a name.
2. Scan the QR on your phone.
3. Upload.
4. Print or download, then it's auto-deleted.

Keep motion minimal and user-controlled. NN/g evidence says front-loaded tutorials don't improve task performance, so the homepage explanation must be glanceable. The product itself should teach in context, for example a just-in-time hint next to the QR.

### Cited Findings
- **Problem-oriented storytelling.** Of five feature-storytelling approaches, the study judges "problem-oriented" (surface a pain point, then show how the product solves it) generally most effective for early-stage products. A plain function list is the weakest. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **A "How it works" section** is recommended as a supporting block when the product involves some "magic". "Step-by-step" is one of nine feature-layout formats observed; others include chess, bento, tabs and video. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **Hero visual trade-offs:** animated product UI is "good for demos, more effort to produce", and static product UI is "fast to implement". — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **NN/g on motion and imagery (2024):**
  - Minimize motion.
  - Avoid autoplay video, or give it pause/stop controls.
  - Avoid parallax, scrolljacking and auto-forwarding carousels.
  - Offer a way to reduce interaction-triggered motion.
  - Imagery must serve a purpose. Avoid generic stock.
  - "Reveal content through examples": show specific, real samples, not abstractions.

  — [NN/g (2024)](https://www.nngroup.com/articles/homepage-design-principles/)
- **NN/g on tutorials:** research on deck-of-cards tutorials found they did not improve task performance, so NN/g recommends avoiding app onboarding where possible and improving the UI instead. Walkthroughs are overused and frequently skipped. Pull-based, contextual help (tooltip or overlay on demand) is preferred. — [NN/g, onboarding tutorials](https://www.nngroup.com/articles/onboarding-tutorials/); [NN/g, mobile app onboarding](https://www.nngroup.com/articles/mobile-app-onboarding/)

### Inferences
**Do:**
- Order the page as: Hero (input) → 3–4 numbered steps → privacy model → FAQ → footer.
- Write each step as a verb-first, ≤8-word caption plus one real, cropped UI state of the product (not illustrations): the URL input, the QR modal, the phone upload screen, the file list with its countdown.
- Use the problem-solution frame explicitly in the first step or the subheadline: "Tanpa login WhatsApp Web di komputer rental" ("no WhatsApp Web login on the rental computer").
- If you add motion, make it a short looping demo of the QR-to-file-appears moment, which is the "magic" step. It should be muted, paused under `prefers-reduced-motion`, have a visible pause control, and not autoplay with sound (NN/g 2024).
- Put the explanation of QR upload **in context on the file page**: a one-line hint next to the QR ("Scan pakai kamera HP → pilih file → otomatis muncul di sini", i.e. "Scan with your phone camera → pick a file → it appears here automatically"). Don't rely on users remembering a homepage tutorial, given NN/g's finding that tutorials don't improve performance.

**Don't:**
- Don't use carousels or scroll-triggered step animations (NN/g 2024).
- Don't use stock photos of students (NN/g 2024).
- Don't build a multi-screen onboarding before first use (NN/g onboarding research).

### Gaps
- No controlled study was found comparing animated product demos with static screenshots for *comprehension* on landing pages. This is a genuine evidence gap. The recommendation above relies on NN/g's motion guidance and Evil Martians' observational study, not on an experiment.
- No research specific to explaining QR-based cross-device handoff was found.

---

## 4. Trust and privacy signals for a no-account, no-password product (what to show, how not to overclaim)

### Takeaway
Trust comes from:
- design quality;
- **up-front disclosure** (exactly what's stored, for how long, who can see it);
- current, complete content;
- verifiable connection to the outside world.

Privacy claims must be literally true. Regulators have penalised companies for overstating encryption ("end-to-end") and deletion. For a solo/early product, a few concrete, verifiable facts beat badges.

### Cited Findings
- **NN/g's four credibility factors:** design quality, up-front disclosure, comprehensive and current content, and connection to the rest of the web. First listed in 1999; a later NN/g study found "these very same factors continue to influence users" regardless of location and culture. — [NN/g, "Trustworthiness in Web Design: 4 Credibility Factors" (2016; original 1999)](https://www.nngroup.com/articles/trustworthy-design/)
- **Trust block right after the hero (Evil Martians):**
  - Products for individual users tend to use **big numbers** (usage stats, stars, awards).
  - Products without recognisable clients use a short testimonial with a photo.
  - For early-stage products, "one sentence from a first client, teammate, or friend is enough".
  - Nearly all pages use manually curated testimonials.

  — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **FTC case on encryption claims.** An FTC complaint (Zoom) alleged that despite claims of end-to-end and 256-bit encryption, the company did not use end-to-end encryption and stored recordings unencrypted for up to 60 days. This is reported via a secondary source; the date was not verified. — [Polsinelli, "Tell Me Lies…"](https://www.polsinelli.com/publications/tell-me-lies-the-legal-risks-associated-with-misrepresenting-data-security-and-privacy)
- **FTC case on deletion claims.** The FTC said 1Health.io deceived consumers about their ability to get their data deleted. — [FTC, 1Health.io final order (2023)](https://ftc.gov/news-events/news/press-releases/2023/09/ftc-finalizes-order-1healthio-over-charges-it-failed-protect-privacy-security-dna-data-unfairly)
- **Common misrepresentation types** listed by a law-firm analysis include claiming end-to-end encryption while failing to provide it "in certain instances", and "retaining voice recordings after advising consumers that they had been deleted". — [Polsinelli](https://www.polsinelli.com/publications/tell-me-lies-the-legal-risks-associated-with-misrepresenting-data-security-and-privacy)
- **Privacy notices (UK ICO guidance):**
  - Layered approach: a short notice with key facts, with detail one click away.
  - Just-in-time notices: a brief message at the moment someone is about to give a piece of information.
  - A "blended approach … is often the most effective".

  — [ICO, methods for providing privacy information](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-methods-can-we-use-to-provide-privacy-information/)
- **Badges in a real 2026 example:** the Dub homepage shows a SOC 2 Type II badge, review-site links (G2, Product Hunt, Trustpilot) and a status-page link in the footer. — [dub.co (Dec 2026)](https://dub.co/)

### Inferences
**Do:** right under the hero input, add a 3-item privacy strip with icons and plain words. Each item must be literally accurate:
- "Tanpa akun & tanpa nomor HP" ("no account, no phone number");
- "File terhapus otomatis 24 jam setelah diunggah" ("files auto-delete 24h after upload"). State exactly what the 24h counts from.
- "Kunci opsional dengan PIN 4 digit" ("optional 4-digit PIN lock").

This applies NN/g's "up-front disclosure" and the ICO's layered short notice.

**Do:**
- Show the live countdown ("terhapus dalam 23 j 41 m", "deleted in 23h 41m") on every file in the file page. A visible, verifiable timer is stronger proof than a homepage claim.
- Add just-in-time notices: under the PIN field ("Tanpa PIN, siapa pun yang tahu nama ini bisa membuka halamanmu", i.e. "Without a PIN, anyone who knows this name can open your page") and near the upload area (24h deletion). This is the ICO just-in-time pattern, and it states the real risk honestly.
- Use only a social-proof number that is true and current, e.g. "X file dibagikan minggu ini" ("X files shared this week") or a real student testimonial (Evil Martians: one sentence is enough early on). Omit social proof rather than fabricate it.

**Don't:**
- Don't claim "end-to-end encrypted", "100% aman", "tidak bisa dibobol" (unbreakable) or "terenkripsi militer" (military-grade) unless the implementation literally provides it. If only HTTPS/TLS plus provider at-rest encryption is in place, say "dikirim lewat koneksi terenkripsi (HTTPS)" ("sent over an encrypted HTTPS connection").
- Don't claim "dihapus permanen" (permanently deleted) unless storage objects, database rows, CDN caches and backups are actually purged within the stated window. If the username or page record persists after files are deleted, say so (FTC deletion cases).
- Don't use a 4-digit PIN as a "secure" claim. It is a light lock against casual access, and copy should frame it that way. This is an inference: a 4-digit PIN has only 10,000 combinations, so rate limiting matters. That is an engineering point outside this research.

### Gaps
- Indonesia-specific law (UU PDP No. 27/2022, the Personal Data Protection Law) and how it affects privacy-notice wording were **not researched** here. A specialist source is needed.
- No study was found measuring the trust or conversion effect of auto-delete timers or "no account" messaging specifically.
- The FTC Zoom details come from a secondary law-firm summary. The primary complaint was not fetched.

---

## 5. Information architecture of supporting pages (help/FAQ, privacy, terms, footer)

### Takeaway
Keep the homepage FAQ to the 5–7 questions that block first use, in an accessible accordion near the bottom, and link to a full help page. Within accordions:
- the whole header is clickable;
- caret or plus icons;
- several items can be open at once;
- no critical info hidden inside.

Privacy should be layered: a plain-language summary at the top of the privacy page (and in the homepage strip), with full detail below. The footer is the standard home for Privacy, Terms, Help and Contact.

### Cited Findings
- **NN/g on accordions (Wang, Jul 2023):**
  - **Use them** when users need only a few pieces of information, or when sections are independent and rarely needed together. FAQs are named as a fit.
  - **Avoid them** when users need most of the content, when there is little content (pages look empty), or for continuous reading.
  - **Design:** caret and plus icons work best; make both heading and icon clickable; provide Expand/Collapse All; allow several sections open at once (don't auto-collapse); headings act as buttons for keyboard users; screen readers announce state; collapsed content is hidden programmatically; expand for print; "don't hide essential content".

  — [NN/g, "Accordions on Desktop" (2023)](https://www.nngroup.com/articles/accordions-on-desktop/)
- **NN/g on FAQ pages (Farrell, 2015 — older):**
  - Good FAQs need readable typography, chunking, spacing and easy navigation to individual questions.
  - Content should reflect users' *current* questions and be updated as incoming questions change.
  - Jump links or closed accordions are both valid.
  - Bold the questions to separate them from answers.
  - Clear, factual, casual language conveys credibility.

  — [NN/g, "An FAQ's User Experience Deconstructed" (2015)](https://www.nngroup.com/articles/faq-ux-deconstructed/)
- **NN/g FAQ report:** NN/g's "Strategic Design for FAQs" report reviewed FAQs at 23 organisations and contains 94 guidelines. The report is paid and was not read. — [NN/g report](https://www.nngroup.com/reports/strategic-design-faqs/)
- **FAQ placement on landing pages.** In the 100-page landing study, the FAQ is a common accordion block "near the end". Typical questions covered trials, **data storage**, and **use without login**, which maps directly onto this product's open questions. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **Closing CTA.** The study's final CTA pattern is a full-width block with a distinct background, a short message and one single-goal button. — [Evil Martians (2025)](https://evilmartians.com/chronicles/we-studied-100-devtool-landing-pages-here-is-what-actually-works-in-2025)
- **Home link.** Link to the homepage from every page, via both the logo and an explicit label. The homepage is the "safe fallback". — [NN/g (2024)](https://www.nngroup.com/articles/homepage-design-principles/)
- **Layered privacy notice.** Put the short notice first with key facts and detail behind it; a prominent link works well online. — [ICO](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/the-right-to-be-informed/what-methods-can-we-use-to-provide-privacy-information/)
- **Footer example (Dub, 2026):**
  - logo and social links;
  - link columns (Product, Solutions, Resources incl. Docs and Help Center, Company incl. Privacy and Legal, Compare);
  - status-page link;
  - copyright line.

  — [dub.co (Dec 2026)](https://dub.co/)

### Inferences
**Do:** homepage FAQ of 5–7 items in plain Indonesian, covering the real blockers:
- "Apakah perlu daftar?" (Do I need to sign up?)
- "Berapa lama file disimpan?" (How long are files kept?)
- "Siapa yang bisa melihat halamanku?" (Who can see my page? This is the PIN vs no PIN answer.)
- "Bagaimana upload dari HP?" (How do I upload from my phone?)
- "Batas ukuran/jenis file?" (File size and type limits?)
- "Apa yang terjadi kalau lupa PIN?" (What if I forget my PIN?)
- "Gratis?" (Is it free?)

Then a "Lihat semua bantuan →" link (see all help).

**Do (accordion build):**
- Use native `<details>/<summary>` or a button with `aria-expanded`.
- Make the whole row clickable, with a plus or caret icon.
- Allow multiple items open.
- Give each item an `id` so it can be deep-linked from in-app hints, e.g. `/bantuan#pin`.

Deep-linking is an inference; NN/g's article does not address it.

**Do:**
- **Help page:** group questions by task (Mulai, Upload dari HP, PIN & keamanan, Cetak/unduh, Masalah umum — Getting started, Uploading from phone, PIN & security, Print/download, Common problems). Add a client-side filter box if there are more than about 15 questions. Bold the questions (NN/g 2015).
- **Privacy page:** open with a 4–6-bullet "Ringkasnya" (in short) box: what is collected, retention (24h), who can access, cookies or analytics, contact. Then give the full policy. Show a "Terakhir diperbarui" (last updated) date (NN/g's "current content").
- **Terms page:** same structure, with a plain-language summary first, then full terms with numbered sections and anchor links.
- **Footer:** keep it lean for a single-purpose tool. Include the logo (linking home), a one-line description, Bantuan (Help), Privasi (Privacy), Ketentuan (Terms), Kontak/Laporkan penyalahgunaan (Contact / report abuse), and an optional status or changelog link. Also add the closing CTA block "Buka halamanmu sekarang" (open your page now) above the footer with the same input, so users who scrolled to the end can act without scrolling back up (Evil Martians' final CTA).

**Don't:**
- Don't put essential privacy facts *only* inside a collapsed FAQ item (NN/g 2023). The 24h deletion and PIN-optional facts belong in visible text.
- Don't auto-collapse other items when one opens (NN/g 2023).

### Gaps
- The paid NN/g FAQ report (94 guidelines) was not accessible. Answer-length guidance and FAQ search guidance from it are missing.
- No source was found on footer content norms specific to small single-purpose utilities. Dub is a larger SaaS example.
- No research was found on the abuse-report flows that file-hosting tools need, such as for illegal content. This may be a legal or operational requirement worth a separate check.

---

## 6. Landing-page performance and SEO for the Next.js App Router (LCP, fonts, metadata, OG)

### Takeaway
The best LCP for this hero comes from making it **text and a form, not an image**:
- render it as a Server Component;
- use `next/font` (self-hosted, no layout shift) with a variable font and limited subsets;
- keep client JS to the input island.

Set static `metadata` and a static `opengraph-image` at the root, because the homepage is static. If a hero image is unavoidable, in Next 16 use `fetchPriority="high"` or `loading="eager"`; `priority` is deprecated, and the LCP image must never be lazy.

### Cited Findings
- **`next/font`** "automatically optimizes your fonts and removes external network requests for improved privacy and performance". It has built-in self-hosting "with no layout shift". Next.js recommends variable fonts for best performance; for non-variable fonts, specify weights. Examples use `subsets: ['latin']`. — local `node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md` (public: [nextjs.org/docs/app/getting-started/fonts](https://nextjs.org/docs/app/getting-started/fonts))
- **Metadata is server-only.** The `metadata` object and `generateMetadata` are supported only in Server Components. Static metadata is exported from `layout.js`/`page.js`. — local `.../01-getting-started/14-metadata-and-og-images.md` (public: [nextjs.org/docs/app/getting-started/metadata-and-og-images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images))
- **Streaming metadata.** For dynamically rendered pages, Next.js streams metadata separately without blocking UI. It is **disabled for bots** like Twitterbot, Slackbot and Bingbot, which expect it in `<head>`. Prerendered pages resolve metadata at build time. — local `.../14-metadata-and-og-images.md` (public: same link)
- **OG images.** Add a static OG image with `opengraph-image.jpg` in the root of `app/`, or per route. Generate one programmatically with `opengraph-image.tsx` and `ImageResponse` from `next/og`. — local `.../14-metadata-and-og-images.md` (public: same link)
- **Image `priority` is deprecated in Next.js 16** in favour of `preload`, and the docs say "In most cases, you should use `loading="eager"` or `fetchPriority="high"` instead of `preload`." — local `node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md` (public: [nextjs.org/docs/app/api-reference/components/image](https://nextjs.org/docs/app/api-reference/components/image))
- **LCP image rules (Chrome docs):**
  - Add `fetchpriority="high"` to the LCP image.
  - "Never use `loading="lazy"` on the LCP image."
  - CSS background heroes are discovered late and need a preload.

  — [Chrome for Developers, "Optimize image priority"](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/optimize-image-priority)
- **Fetch Priority example:** boosting the hero image gave a **0.7 s LCP decrease** in a cited example. — [web.dev, Fetch Priority API](https://web.dev/articles/fetch-priority)
- **NN/g:** keep load times short for immediate access to content. — [NN/g (2024)](https://www.nngroup.com/articles/homepage-design-principles/)

### Inferences
**Do:**
- Make the hero headline and input the LCP element: large text, no hero image. Text LCP depends mostly on HTML, CSS and font delivery, all of which `next/font` and a statically prerendered page handle well.
- Keep `app/page.tsx` a Server Component and isolate the input as a small `"use client"` component.
- Render the step screenshots below the fold with `next/image` at default lazy loading and explicit `width`/`height` to avoid CLS.
- Export static `metadata` from the root layout or page:
  - `title` (with a `template` for subpages);
  - an Indonesian `description` that states the value: "Kirim file dari HP ke komputer rental tanpa login WhatsApp…" ("Send files from your phone to a rental computer without logging into WhatsApp…");
  - `openGraph`;
  - `alternates.canonical`;
  - `metadataBase`.

  Add a 1200×630 `app/opengraph-image.png` (or `.tsx`) showing the URL-input visual and the one-line value prop, since the homepage link is likely shared in WhatsApp groups. WhatsApp's preview behaviour was not verified here.
- Give personal file pages `robots: { index: false }` in their metadata so user pages never appear in search results. This is a privacy inference and fits "auto-delete" positioning.
- Use one variable font (or a system font stack) with `display: swap` (the `next/font` default behaviour was not re-verified in this session) and only the needed subsets.

**Don't:**
- Don't use a full-bleed hero image or video as the first paint (LCP cost, plus NN/g's false-floor and motion concerns).
- Don't load fonts from a third-party CDN `<link>` (`next/font` self-hosts them).
- Don't use the deprecated `priority` prop in Next 16.

### Gaps
- No web.dev source on text-LCP and font-display trade-offs was fetched in this session. The `next/font` default `display` value was not re-checked in the local docs.
- How WhatsApp's link preview treats OG image sizes and formats in 2026 was not verified. It matters because WhatsApp is the main sharing channel for this audience.
- No field data on mobile network conditions for Indonesian student users (to set performance budgets) was researched.
