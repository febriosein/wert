# Core-flow UX: "send a file now, open & print it on another computer" (entry → PIN → upload → QR handoff → file list → preview/print → speed)

Scope note: all searches were generic (no product name/domain). Research was done Dec 2026. Sources dated 2023–2026 are preferred; older "classics" are flagged as such. Items marked "search snippet" were seen only in search-result summaries, not fetched in full — treat them as weaker evidence.

## 1. Entry / identification (single "type your name/code to open" input)

### Takeaway
Short-code access products (Send Anywhere, PairDrop) succeed by making the code tiny, single-purpose and time-boxed, with a QR alternative to typing; for the input itself, Baymard's 2024 testing says validate fixed-length fields as soon as they reach the right length, otherwise on blur, and clear errors the instant they are fixed. On a shared print-shop computer, privacy (not convenience) should decide whether "recent usernames" are shown at all.

### Cited Findings
- Send Anywhere's receive flow uses a 6-digit key that is single-use and valid for about 10 minutes; recipients can type the key or scan a QR code instead (secondary sources; one also claims a 24-hour option that could not be confirmed) — [Make Tech Easier](https://www.maketecheasier.com/transfer-files-securely-different-devices-sendanywhere/); [SendGB guide](https://www.sendgb.com/en/blog/send-anywhere-guide-sendgb-comparison). Shareable links are a separate feature, listed as valid 48 hours — [App Store listing](https://apps.apple.com/us/app/send-anywhere-file-transfer/id596642855?at=11lJWL).
- PairDrop (Snapdrop fork) uses two code types: a "6-digit code or a QR-Code" for persistent device pairing, and a "5-letter code or a QR-code" for temporary public rooms; "Public rooms are temporary. Closing PairDrop leaves all rooms." — [PairDrop README (GitHub)](https://github.com/schlagmichdoch/PairDrop)
- Baymard (Jan 9, 2024): 31% of benchmarked sites have no inline validation; premature validation (erroring before the user finished typing) frustrated testers; validate most fields on blur, but fixed-length fields (ZIP, phone, card) once they reach the correct length; once a field is in an error state, re-check on every keystroke and remove the error the moment input becomes valid; positive validation (checkmark/green border) reassured users they hadn't mistyped; inline validation does not replace submit-time error handling — [Baymard Institute](https://baymard.com/blog/inline-form-validation)
- NN/g response-time limits (classic, 1993; restated for web apps 2014): 0.1 s feels instantaneous, 1 s keeps flow of thought uninterrupted, 10 s is the limit of attention — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- GOV.UK file-upload guidance explicitly says to "consider shared devices before previewing or downloading files" — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)

### Inferences
- DO: Make the landing page a single, autofocused, large input ("Your username") + one primary button, with the URL path also accepting the handle (e.g., `/u/name`) so returning users can type it straight into the address bar. (Inference from short-code products minimizing steps.)
- DO: Normalize input as the user types (lowercase, trim spaces, strip "@"), and set `autocapitalize="off" autocorrect="off" spellcheck="false"` so mobile keyboards don't mangle handles. (Inference; no source fetched for these attributes.)
- DO: If you show an availability/existence check, run it debounced after typing pauses or on blur — not per keystroke with red errors (Baymard's premature-validation finding). Show a neutral "Checking…" state < 1 s, then a positive state ("Found — 3 files") to reassure.
- DON'T: Reveal whether a username exists to anonymous visitors if PIN-less pages are possible — on a public computer this aids enumeration. A neutral message ("No page with that name — check spelling or create one") is safer. (Inference; security trade-off not covered by sources.)
- DON'T: Show a "recent usernames" list by default on a shared print-shop machine; at most offer an opt-in "Remember me on this device" that is off by default, since GOV.UK flags shared-device risk. (Inference.)
- DO: Treat the handle like PairDrop's room code: short, easy to read aloud, case-insensitive, avoid ambiguous characters if you ever generate codes (0/O, 1/l). (Inference.)

### Gaps
- No primary source found on "recent usernames / account picker" patterns specifically for shared/kiosk computers.
- No usability data found on username-enumeration messaging trade-offs for handle-based public pages.

## 2. PIN entry UX (4-digit, OTP-style)

### Takeaway
The strongest 2024–2025 guidance (Chrome/web.dev, Cloud Four Nov 2025, Twilio) is: use ONE native `<input type="text" inputmode="numeric">` styled to look segmented, not 4 separate boxes; separate boxes break paste/autofill and complicate screen readers. Auto-submit when the 4th digit arrives is consistent with Baymard's "validate fixed-length fields at full length".

### Cited Findings
- Chrome developer guidance: use a single input with `type="text"`, `inputmode="numeric"`, `autocomplete="one-time-code"`; don't use `type="number"` because codes can have leading zeros; splitting digits across several inputs can break native autofill, hinder pasting and complicate screen-reader use; a segmented look can be achieved with letter-spacing and a monospace font — [Chrome for Developers – SMS OTP form](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/sms-otp-form) (search-snippet level for the multi-box warning); same markup in [web.dev](https://web.dev/articles/sms-otp-form)
- Cloud Four (Tyler Sticka, Nov 11, 2025): a single native input covers all critical OTP features; segmentation is a visual choice, not a functional need; recommended markup `<input type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="\d{6}" required>`; lists "stringing multiple `<input>` elements together" as over-engineering; clear labels and instructive text matter more than visual affordances; custom behaviour should be progressive enhancement — [Cloud Four](https://cloudfour.com/thinks/simple-one-time-passcode-inputs/)
- Twilio: a single field supports paste and autofill more easily, though multiple fields are possible — [Twilio blog](https://www.twilio.com/en-us/blog/developers/best-practices/otp-input-forms-html) (search snippet)
- Counter-examples: Renascent Elements draws cell dividers over ONE native input so assistive tech sees one field; Nord Health renders visible cells over a hidden input holding the value; India's UX4G design system uses separate fields with auto-advance and claims WCAG 2.1 AA (vendor claim, unverified) — [Renascent Elements](https://renascent-elements.github.io/relements/components/otp/); [Nord Design System](https://nordhealth.design/components/otp-field); [UX4G](https://ux4g.gov.in/components/otp-input) (search snippets)
- Baymard (2024): for fixed-length fields, validate once the input reaches the correct length — [Baymard Institute](https://baymard.com/blog/inline-form-validation)
- Session/time-limit accessibility: WCAG 2.2 SC 2.2.1 (Timing Adjustable) requires warning before a timeout and allowing extension — cited via [DWP Design System – Manage a session timeout](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) (search snippet)

### Inferences
- DO: `<label for="pin">4-digit PIN</label><input id="pin" type="text" inputmode="numeric" pattern="\d{4}" maxlength="4" autocomplete="off">` styled as 4 cells (monospace, letter-spacing, or CSS cell backgrounds). For a user-chosen static PIN on a shared computer, `autocomplete="one-time-code"` is semantically wrong (it's not an OTP) and you don't want the browser offering to save it — use `autocomplete="off"` (note browsers may still prompt). (Inference.)
- DO: Auto-submit when 4 digits are entered (and on paste of 4 digits); keep a visible "Open" button for users who expect one and for assistive tech. Strip non-digits from paste. (Inference supported by Baymard fixed-length rule.)
- DO: On wrong PIN: clear the field, keep focus, show one specific message below ("Wrong PIN. 4 attempts left") linked via `aria-describedby`, announced via `role="alert"`/live region; shake animation only with `prefers-reduced-motion` respected. (Inference.)
- DO: Lockout messaging should state the exact wait ("Too many attempts. Try again in 5 minutes") and offer a recovery route (e.g., "Upload from your phone instead"), not a vague "blocked". (Inference; no source fetched on lockout copy.)
- DON'T: Build 4 separate `<input>`s with JS auto-advance — breaks paste, backspace across boxes, screen-reader announcement ("edit text, edit text…"), and password-manager behaviour (Chrome, Cloud Four).
- DON'T: Use `type="number"` (spinner arrows, scroll-to-change, leading zero loss) or `type="password"` that summons alphabetic keyboards on mobile; if masking is wanted, add a "show" toggle. (Inference partly from Chrome guidance on leading zeros.)

### Gaps
- No authoritative source found on optimal lockout thresholds/copy for 4-digit PINs (e.g., attempts before cool-down); NIST-style throttling guidance was not researched in this pass.
- No usability study comparing segmented vs single-box PIN success rates was found.

## 3. Upload UX (dropzone, full-page overlay, multi-file progress, errors, empty state)

### Takeaway
GOV.UK's 2025 redesign of its file-upload component is the best current reference: a bigger, always-visible drop zone with a real button, multiple-file support (v5.13, Oct 2025), and highly specific error messages. Uploads should use determinate progress bars (not skeletons/spinners), validate type/size before uploading, and offer retry/cancel per file.

### Cited Findings
- GOV.UK improved File upload (introduced Mar 2025, Frontend 5.9.0): drop zone is "bigger, always visible, and more visually responsive to interactions"; the button matches the secondary button style; button/"No file chosen" text can be changed but should be kept "as short as possible for accessibility purposes"; `multiple` supported since Oct 2025 (v5.13.0) with text added to the button when multiple files are selected; long filenames wrap; Dragon speech users cannot activate native file inputs with web commands — the enhanced version fixes this; the old version showed no visual drop target while dragging (GitHub issue 3685) — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)
- GOV.UK recommended error wording: "Select a report"; "The selected file must be a CSV or ODS"; "The selected file must be smaller than 2MB"; "The selected file is empty"; "The selected file contains a virus"; "The selected file is password protected"; "The selected file could not be uploaded – try again"; "You can only select up to 10 files at the same time" — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)
- GOV.UK: let users reuse an uploaded file within the same journey unless that raises major security/privacy concerns — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)
- Uploadcare (Nov 18, 2024): support drag-and-drop (faster on desktop); allow simultaneous multi-file uploads; show visible progress bars ("Without a progress indicator, you're left in the dark"); state the specific cause ("File is too big. Max file size is 2MB" vs "Upload Failed"); let users remove/replace a file; show thumbnails so users can confirm the selection; validate type and size before upload, not after — [Uploadcare blog](https://uploadcare.com/blog/file-uploader-ux-best-practices/)
- Industry blogs (search snippets): always pair drag-and-drop with a visible click-to-upload button (some users won't drag, others won't click); change the drop-target colour while files are dragged over it; resumable uploads and smart error handling prevent users from starting over; missing progress, unclear errors, or drag-only areas cause abandonment — [Filestack – 12 file upload UI patterns](https://blog.filestack.com/file-upload-ui-patterns-improve-completion-rates/); [Filestack – drag-and-drop, progress, preview](https://blog.filestack.com/upload-ui-components-drag-drop-progress-preview/). Visa's design system recommends only one file uploader per page — [Visa Design System – File upload](https://design.visa.com/patterns/file-upload/usage/)
- NN/g (June 2023): skeleton screens are for full-page loads, "not for processes like uploads, downloads, or file conversion" — use a progress bar for those — [NN/g – Skeleton Screens 101](https://www.nngroup.com/articles/skeleton-screens/)
- NN/g (classic, 1993 + 2014 web update): operations > 10 s need a percent-done indicator and "a clearly signposted way for the user to interrupt the operation"; if % can't be measured, show absolute work done (e.g., MB transferred) — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- PairDrop: multiple files show an overall progress indicator; it warns the user before closing during a transfer and keeps devices from sleeping during one; "auto-restart on error" — [PairDrop README](https://github.com/schlagmichdoch/PairDrop)

### Inferences
- DO (desktop): A persistent, large dropzone in the empty state with a real `<button>` ("Choose files") and one line of constraints ("PDF, Word, images · up to X MB · deleted after 24h"); PLUS a full-window drag overlay that appears on `dragenter` anywhere on the page ("Drop to upload to <username>") so users don't need to aim. Dismiss on `dragleave` of the window/`drop`/Esc; use a counter for nested dragenter/leave. (Inference; no source covers full-page overlay mechanics.)
- DO: Insert each file into the list immediately (optimistic row) with its own determinate progress bar, % or "2.1 / 8.4 MB", and a Cancel (×); on failure keep the row with a specific GOV.UK-style message and a Retry button. Show an aggregate "Uploading 3 of 5" header for batches (PairDrop pattern).
- DO: Validate type/size client-side before sending; reject per file, not per batch, so one bad file doesn't block the rest. (Uploadcare + GOV.UK.)
- DO: Add a `beforeunload` warning only while uploads are in flight (PairDrop warns before closing during a transfer).
- DO: Empty state that teaches the 3 ways in: "Drag files here", "Choose files", "Upload from phone (QR)", plus "Paste a link" — each a real control. (Inference.)
- DON'T: Use skeletons or indeterminate spinners for uploads (NN/g). DON'T rely on drag-and-drop only (Filestack, GOV.UK Dragon finding). DON'T use generic "Upload failed".
- Resumability: for large files on flaky shop Wi-Fi, chunked/resumable upload (e.g., tus protocol or provider multipart/resumable APIs) is the standard remedy; not deeply researched here. (Inference.)

### Gaps
- No authoritative source found specifically on full-page drop-overlay design (dismissal, accidental triggers).
- Resumable-upload UX (pause/resume controls, recovering after a page reload) not researched in depth.
- No quantified completion-rate data from primary sources; the Filestack "completion rates" piece is vendor content seen only as a snippet.

## 4. Desktop → phone QR handoff (QR modal, phone-side upload page, live sync, token expiry)

### Takeaway
Analogous products pair a QR code with a short typed fallback code and make the code ephemeral (Send Anywhere: single use, ~10 min; PairDrop rooms vanish on close). NN/g's QR guidelines say the code must deep-link straight to the task on a mobile-optimized page and say what can scan it.

### Cited Findings
- NN/g QR-code guidelines: assume scanners visit the destination on a mobile device, so link to mobile-dedicated/responsive pages; clearly indicate which apps/devices can scan the code; deep-link to the specific page or task, not a generic landing page; codes need clear, brief, contextual information (13 guidelines total; only excerpts were visible) — [NN/g – QR code guidelines](https://www.nngroup.com/articles/qr-code-guidelines/) (search snippet; article date not confirmed — likely older than 2023)
- Smashing Magazine (2022): a QR code on a desktop page lets a phone camera handle a step (e.g., app download) that a desktop button handles poorly — [Smashing Magazine](https://smashingmagazine.com/2022/02/qr-codes-business-best-practices-pitfalls) (search snippet)
- Send Anywhere: QR code as alternative to typing the 6-digit key; key single-use, ~10 minutes — [Make Tech Easier](https://www.maketecheasier.com/transfer-files-securely-different-devices-sendanywhere/)
- PairDrop: every code-based connection offers both a QR code and a typed code (6-digit pairing / 5-letter room); temporary rooms end when the app is closed; files transfer "after a request is accepted" and auto-download on completion "if possible"; on mobile, received files can be downloaded/shared/saved to gallery via the Share menu; sending from the OS Share menu is supported — [PairDrop README](https://github.com/schlagmichdoch/PairDrop)
- Timeout warning patterns: warn at least 2 minutes before a session ends (DWP); Home Office example: warning after 25 min inactivity with a 5-minute countdown, in a modal that research found worked well — [DWP Design System](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout); [Home Office Design System](https://design.homeoffice.gov.uk/design-system/patterns/help-users-to/manage-service-timing-out) (search snippets)

### Inferences
- DO (desktop modal): Large QR (≥ ~200 px, high contrast, quiet zone) + one-line instruction ("Scan with your phone camera to upload to <username>") + a short typed fallback (e.g., 4–6 characters, or a short URL) for phones whose camera can't scan a screen + visible expiry ("Expires in 9:41", auto-regenerate silently while the modal is open). Modal should show a live list "Waiting for files…" → per-file "Receiving… 45%" → "Arrived ✓", then auto-close or let the user close and see new rows highlighted. (Inference from Send Anywhere/PairDrop + NN/g deep-link guidance.)
- DO (token): Scope the QR token to "upload to this page only", single session, short TTL (Send Anywhere ~10 min precedent), revoke when the desktop modal closes/logs out. The phone needs no login. (Inference.)
- DO (phone page): Deep-link directly to an upload screen with one giant "Choose files / Take photo" button (`<input type="file" multiple accept="…">`; `capture` optional), recipient shown at top ("Uploading to @name's page"), per-file progress, and a big success screen ("Sent ✓ — open it on the computer") with "Send more". (NN/g mobile-destination + deep-link guidance.)
- DO (live sync): Push events (WebSocket/SSE/realtime subscription) so files appear on desktop within ~1 s of upload completion, with a toast "photo.jpg arrived from phone" and a brief row highlight; announce via `aria-live="polite"`. (Inference; NN/g 1 s flow limit.)
- DON'T: Link the QR to the homepage or require login on the phone; DON'T let an expired QR fail silently — show "This code expired. Scan the new code on the computer." on the phone. (Inference.)

### Gaps
- No primary source found on how specific products (WhatsApp Web, Google Quick Share web, Dropbox Transfer) design QR expiry/refresh or the "file arrived" confirmation; would need product teardowns.
- NN/g QR article publication date and the full list of 13 guidelines were not visible.

## 5. File list design (cards vs list, file-type identity, primary action, sorting, bulk, expiry countdown)

### Takeaway
NN/g: list views are space-efficient and easy to sort; cards are visually engaging but less scannable. For a "find my file and print it" task with few (≤ ~20) items, a list/row layout with thumbnail + type badge and an always-visible primary "Print" action fits best; expiry should be shown plainly because "whichever comes first" expiry models (Firefox Send) surprised users.

### Cited Findings
- NN/g: list view allows easy sorting and is space-efficient; card view is visually engaging and creates effective groupings — [NN/g video – Card View vs. List View](https://www.nngroup.com/videos/card-view-vs-list-view/); card layouts are less scannable than lists — [NN/g – Cards component](https://www.nngroup.com/articles/cards-component/) (search snippets)
- Industry heuristics (secondary): users prefer list view when searching with specific requirements and grid view for exploring; "details in lists, pictures in grids" — [UX Planet – List view and grid view](https://uxplanet.org/mobile-ux-design-list-view-and-grid-view-8f129b56fd5b); [babich.biz](https://babich.biz/blog/mobile-ux-design-list-view-and-grid-view) (search snippets)
- Firefox Send (historical, shut down Sept 17, 2020): by default links expired "after one download or one day"; reviewers criticized coupling download-count and time limits; support threads show users confused by "Link Expired" before the time they set — [Mozilla Support](https://support.mozilla.org/kb/send-files-anyone-securely-firefox-send); [gHacks 2019](https://www.ghacks.net/2019/03/14/firefox-send-file-sharing-service-launches-officially/); [Mozilla Support thread](https://support.mozilla.org/bg/questions/1275752). A PC Gamer piece lists different defaults (7 days) — conflicting — [PC Gamer](https://pcgamer.com/mozilla-makes-securely-sharing-large-files-up-to-25gb-easy-and-free)
- GOV.UK long filenames wrap in the enhanced upload component (v5.13.0) — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)
- WCAG 2.2 SC 2.2.1 Timing Adjustable — warn before time limits and allow extension — cited via [DWP Design System](https://design-system.dwp.gov.uk/patterns/manage-a-session-timeout) (search snippet)

### Inferences
- DO: Default to a list (rows) sorted newest first: [thumbnail or type icon with colour-coded badge PDF/DOCX/PPTX/IMG/LINK] · filename (wrap, don't truncate the extension — show middle-ellipsis if needed) · meta ("12 pages · 2.4 MB · from phone · 3 min ago") · expiry chip · primary buttons "Print" (filled) and "Preview" (secondary) · overflow (⋯) for Download, Rename, Delete. Optional grid toggle for image-heavy pages. (Inference from NN/g list vs card.)
- DO: The newest file (or the file that just arrived) should be visually emphasized as the "likely target" so the returning-user path is: open page → click Print on top row. (Inference supporting the ≤ 20 s goal.)
- DO: Show expiry as relative time ("Deleted in 21 h"), neutral grey > 6 h, amber < 6 h, red only < 1 h, with an icon + text (never colour alone); offer "Keep 24h more" if the product allows extension (WCAG 2.2.1 spirit). Use one simple rule (time only) — avoid Firefox Send-style coupled limits that surprised users. (Inference.)
- DO: Bulk actions via row checkboxes appear only after the first selection ("2 selected · Print · Download · Delete"); Delete should be undoable (toast with Undo) rather than confirm dialogs. (Inference.)
- DO: Links (Drive/Canva/Docs/Figma) get the service favicon + "Open" as primary action (they open in a new tab; print happens in that service) — keep them in a separate "Links" section so the file list stays print-focused. (Inference.)
- DON'T: Hide Print inside an overflow menu; DON'T show a ticking seconds countdown on every row (creates anxiety and noise). (Inference.)

### Gaps
- No research-backed source found on countdown/expiry colour thresholds or "urgency without anxiety" for auto-deleting content.
- No teardown data for WeTransfer/Dropbox Transfer file-list or expiry UI was gathered in this pass.

## 6. Preview & print (in-browser preview, single Print CTA, page count, post-print "Log out now?")

### Takeaway
Keep one dominant "Print" CTA that triggers the browser print dialog directly; preview is secondary. `afterprint` fires when printing starts or the print preview closes — it cannot tell you whether the user actually printed — so a post-print "Done? Log out of this computer" prompt is the right hook, phrased as an offer, paired with an inactivity auto-logout that warns before signing out.

### Cited Findings
- MDN: `afterprint` fires "after the associated document has started printing or the print preview has been closed"; the event is a generic `Event` with no outcome properties; Baseline widely available since Sept 2019; `@media print` CSS is generally preferred for print styling — [MDN – afterprint](https://developer.mozilla.org/en-US/docs/Web/API/Window/afterprint_event)
- GOV.UK: consider shared devices before previewing or downloading files — [GOV.UK Design System – File upload](https://design-system.service.gov.uk/components/file-upload/)
- Session-timeout patterns: PatternFly's warning dialog uses a primary "Continue Session" and secondary "Log Out" button; the Greek government guide lets users stay or select a link to sign out; Home Office uses a modal and, if no action, redirects to a page explaining the timeout — [PatternFly](https://pf3.patternfly.org/v3/pattern-library/communication/session-timeout); [guide.services.gov.gr](https://guide.services.gov.gr/docs/session-timeout-warning); [Home Office Design System](https://design.homeoffice.gov.uk/design-system/patterns/help-users-to/manage-service-timing-out) (search snippets)
- Smashing Magazine (Apr 2026) published "Session Timeouts: The Overlooked Accessibility Barrier In Authentication Design" (title only seen) — [Smashing Magazine](https://shop.smashingmagazine.com/2026/04/session-timeouts-accessibility-barrier-authentication-design/)

### Inferences
- DO: "Print" on a PDF/image should load the file into a hidden same-origin iframe (or object URL) and call `contentWindow.print()` so the user goes straight to the print dialog; for DOCX/PPTX, convert server-side to PDF at upload time so Print is equally one click and the page count is known in advance ("12 pages"). (Inference; technical feasibility not verified in this pass — cross-origin storage URLs block `iframe.print()`, so serve via same origin/proxy or blob.)
- DO: Preview as a full-screen overlay (PDF.js-style pages / image zoom) with a sticky header: filename · page count · [Print] primary · [Download] secondary · Close (Esc). Arrow keys move between files. (Inference.)
- DO: On `afterprint`, show a non-blocking panel: "Finished? Log out of this computer" [Log out] [Keep working] with auto-logout countdown (e.g., 60 s) — phrase as a check, since `afterprint` doesn't mean printing succeeded (MDN). Also run an inactivity auto-logout with ≥ 2 min warning (DWP), and clear any cached file blobs/object URLs on logout. (Inference.)
- DON'T: Force a download before printing on a shared computer (leaves the file in the shop PC's Downloads folder — GOV.UK shared-device caution). DON'T bury Print behind Preview. (Inference.)

### Gaps
- No sources fetched on print-release/kiosk flows (PrinterLogic, PrintNode, mobile print release) — their UX could not be documented here.
- No source verified on in-browser DOCX preview quality or cross-browser behaviour of `iframe.contentWindow.print()` with PDFs (Chrome vs Firefox vs Safari differences are known anecdotally but not cited).
- Whether `afterprint` fires on print-dialog *cancel* in all browsers is not stated by MDN; must be tested.

## 7. Speed perception (skeletons, optimistic UI, prefetching; quantified thresholds)

### Takeaway
Classic thresholds still frame the budget: 0.1 s feels instant, 1 s keeps flow, 10 s loses attention (NN/g, 1993/2014); the Doherty threshold sets 400 ms as the target for feedback (IBM, 1982). NN/g's 2023 guidance: no loading indicator under 1 s, skeleton/spinner for 2–10 s full-page loads, progress bar beyond 10 s.

### Cited Findings
- NN/g limits (classic, 1993; web restatement 2014): 0.1 s "reacting instantaneously"; 1.0 s limit for "user's flow of thought"; 10 s limit for "keeping the user's attention"; > 10 s needs percent-done indicator and a way to interrupt — [NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)
- Doherty threshold (classic, Doherty & Thadani, IBM Systems Journal 1982): productivity soars when response is < 400 ms (replacing the earlier 2 s standard); takeaways: give feedback within 400 ms, use perceived-performance techniques, animation can keep users engaged, progress bars make waits more tolerable even if not precisely accurate — [Laws of UX – Doherty Threshold](https://lawsofux.com/doherty-threshold/)
- NN/g Skeleton Screens 101 (Samhita Tankala, June 4, 2023, reviewed Sept 2026): skeletons for full-page loads under 10 s; no skeleton/spinner under 1 s (flashing makes users "feel like they can't keep up"); spinners for ~2–10 s single-module waits; progress bars "strongly recommended" > 10 s; don't use frame-only skeletons (header/footer only) as progress indicators; skeletons don't replace performance optimization; perceived-speed benefit is the author's claim (only Mejtoft et al. 2018 cited) — [NN/g](https://www.nngroup.com/articles/skeleton-screens/)
- Secondary (UX Design, July 2023): indeterminate indicators for 1–3 s waits, determinate for 3–10 s — not NN/g guidance — [uxdesign.cc](https://uxdesign.cc/what-you-should-know-about-skeleton-screens-a820c45a571a) (search snippet)

### Inferences
- 20-second budget sketch for a returning user (inference): land on page with input already focused (< 1 s) → type handle + Enter (~3–6 s) → optional PIN with auto-submit (~2–3 s) → file page server-rendered with list visible (< 1 s, no skeleton needed if < 1 s per NN/g) → click Print on top row (~2–4 s to find) → print dialog (~1–2 s for PDF in iframe). Leaves ~3–8 s slack; the largest risk is non-PDF conversion and slow file fetch at print time.
- DO: Server-render the user page (Next.js App Router server components) so the list arrives with the HTML; prefetch the user route as soon as the handle is valid (e.g., `router.prefetch` on input debounce) and pre-warm the newest file's PDF (fetch on hover/focus of Print, or eagerly for the top file) so Print → dialog is < 1 s. (Inference; Next.js APIs must be checked against the project's installed Next.js docs per AGENTS.md.)
- DO: Optimistic UI for delete/rename/link-add (instant row update + Undo toast; roll back with an error on failure) to stay under the 400 ms / 0.1 s feel. Uploads: optimistic row + real determinate progress.
- DON'T: Flash skeletons for sub-second loads; DON'T use spinners where a progress bar can be determinate (uploads, conversions > 10 s). (NN/g 2023.)
- DO: Respect `prefers-reduced-motion` for any shimmer/animated feedback. (Inference.)

### Gaps
- No 2023–2026 quantified study found on optimistic UI or prefetching effects on perceived speed; evidence is mostly classic thresholds plus practitioner guidance.
- Mejtoft et al. (2018) skeleton-screen findings were not read directly.
- Google Core Web Vitals thresholds (e.g., INP ≤ 200 ms, LCP ≤ 2.5 s) are relevant but were not fetched in this pass — verify on web.dev before citing.
