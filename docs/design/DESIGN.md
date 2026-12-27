# Design decision record: ai-doc-to-sheet-demo

The decisions in force for the product's one screen. History lives in the commits that touch this file.

**Build target:** hub artifact `b399979a-38b3-4e5e-834b-ee52d824f200`, frame "A: Audit ledger (side by side)" (`9250f165-b988-440f-846d-62875fd2c770`), approved at version 7. Option B in the same artifact was not chosen and is not a build target.

## Product and user

- **User:** a non-technical business owner (an Upwork client) who skims the public demo in about 15 seconds, mostly through a README GIF recorded from this screen.
- **Goal the screen serves:** "messy invoice in, clean, checked spreadsheet row out" is obvious at a glance.
- **Mode:** productive (a tool, not a marketing page). One screen with states. No accounts, history or settings.

## Features

Exactly these:

- Upload a PDF or paste text.
- Schema pick: Invoice / Receipt / Lead email.
- Provider pick: Mock (default, free, no key) / OpenAI / Anthropic.
- The AI extracts fields. Invalid or low-confidence fields are flagged yellow for review.
- Download CSV.
- Example cost per document.
- A "Use a sample invoice" link in the empty state and in the file-error state.

Behaviour that goes with them:

- **No API-key field.** OpenAI and Anthropic use keys set on the server. When a provider fails, the screen offers "Switch to Mock".
- **Flagged fields still export.** The CSV adds a `needs_review` column naming them (for example `due_date; total`). Download stays enabled while flags remain.
- **One document, one CSV row.** No batch and no history.
- **Invoice fields:** vendor, invoice_number, invoice_date, due_date, bill_to, currency, subtotal, vat, total. Receipt and lead-email field sets use the same layout.
- **Cost figures are computed, not hard-coded.** The figures in the mockup (Mock $0.00, OpenAI ≈ $0.0004, Anthropic ≈ $0.003) are placeholders. The build computes them from current list prices for the configured models and a typical token count.
- **Mockup content is placeholder:** the Brightline Plumbing invoice and its amounts are invented. Screen text is working copy.

## Concept and distinctive element

- **Concept:** an auditor's working paper. The document sits on the left, the ledger of checked values on the right, with tick marks on what passed and yellow highlighter on what didn't.
- **Distinctive element: the highlighter link.** The same yellow marks the doubtful words on the source document, the matching field in the ledger, and the CSV cell. Keep these three in step.
- **References:** auditors' tick marks and working papers; double-entry ledger paper; a fluorescent highlighter on a paper document.

## Layout

- **Top bar:** sticky, 56 px. Brand "Doc → Sheet" with a "Demo" tag, "AI provider" select, "Theme" button.
- **Intro:** the H1 and a 3-step legend (Add a document · Say what it is · Check the yellow fields, export).
- **Work area:**
  - Below 1024 px: the IN panel, the OUT panel and the CSV strip stack in that order.
  - From 1024 px: IN (`minmax(380px,1fr)`) | → (40 px) | OUT (`minmax(460px,1.25fr)`).
  - The CSV strip runs full width below at every width.
- **IN panel:** schema segmented control, Upload PDF / Paste text tabs, then the drop zone or the document preview, then the panel action, then the example-cost line.
- **OUT panel:** a header with the counts ("✓ 7 look right", "⚠ 2 need your check") and Download CSV. Below it the field ledger: Field | Value | Read from | Check.
  - The **Read from** column (the source words quoted) appears when the OUT panel is at least 900 px wide. It uses a container query on the OUT panel, not on the viewport.
- **CSV strip:** a header and a 1-row table that scrolls sideways inside its own container. Flagged cells are yellow with ⚠. A footer note, then Download CSV.
- **Phone (below 640 px):**
  - Ledger rows become label + check on one line, with the value full width under them.
  - A sticky bottom bar (64 px, 48 px button) carries the state's main action.
  - Desktop panel actions are hidden.
  - Controls are 44–48 px tall.
- **No max-width** on the page (it is a data screen). Spacing and type scale fluidly between breakpoints.

## States

| State           | What shows                                                                                                                                                 | Main action                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Empty           | Drop zone, sample link, the fields that will appear as ghost rows, CSV headers with "No row yet"                                                           | Extract fields (enabled; with nothing added it says "Add a PDF or paste text first" beside the drop zone) |
| Extracting      | Named steps: Read the PDF ✓ → Extracting 9 invoice fields with {provider}… → Checking totals and dates. Skeleton values, a time hint, Stop                 | Stop                                                                                                      |
| Results + flags | Ticks, yellow flags with plain-word reasons, an "Edited by you · Revert to AI value" line on edited fields, the AI label, Extract again                    | Download CSV (OUT header and CSV footer)                                                                  |
| Error: file     | Red panel "No text found in {file}" with the reason and three ways forward: paste text, sample invoice, another PDF. The OUT panel shows the empty message | Extract fields                                                                                            |
| Error: provider | Red panel "{Provider} didn't answer in 30 seconds"; the document stays loaded; the provider select shows the failed provider                               | Switch to Mock (primary), Try again (secondary)                                                           |

- **Not drawn, because they don't apply:** offline banner, no-permission, filters, undo toast, streaming.
- **Validation:** value fields are checked on blur. The error sits beside the field and keeps the input, for example "February has no 31st. Enter a real date as YYYY-MM-DD, for example 2025-02-28." The document input is checked on Extract.
- **Yellow is not red.** Yellow means the AI isn't sure, or the numbers don't agree. Red means a typed value can't be saved.

## AI interface

- Label output "✦ Filled in by AI ({provider})" with a "How this works" link.
- State uncertainty in plain words ("Not sure. The invoice says "end of month", so I guessed 31 March."), never as a percentage.
- Each value has its source quote (the "Read from" column at wide widths).
- Flags offer a direct fix where one exists, for example "Use 1,108.00".
- Edit means clicking any value. Undo is "Revert to AI value". Retry is "Extract again". Stop is available during extraction.

## Colour

One accent. Yellow is reserved for "check this" and is never decoration. Every flag also carries ⚠ and words.

| Role                         | Light   | Dark    |
| ---------------------------- | ------- | ------- |
| bg                           | #F4F6F7 | #101417 |
| surface                      | #FFFFFF | #182026 |
| surface-2                    | #EEF1F3 | #212B33 |
| border (decorative)          | #D5DBE0 | #34414B |
| border-strong (inputs, ≥3:1) | #7A8691 | #74838F |
| text                         | #15202B | #E8EDF1 |
| text-2                       | #4A5763 | #AEB9C2 |
| text-3                       | #5E6A75 | #929EA8 |
| accent                       | #0B5F6E | #4FB8C9 |
| accent-hover                 | #084B57 | #6CC7D6 |
| on-accent                    | #FFFFFF | #06262C |
| accent-soft                  | #E3F1F3 | #16343A |
| warn-bg (flag)               | #FFF1B8 | #3D3200 |
| warn-ink                     | #5C4300 | #FFE07A |
| warn-mark (flag border/bar)  | #B88A00 | #E0B000 |
| danger                       | #B42318 | #FF9C8F |
| danger-bg                    | #FDECEA | #3A1C19 |
| success                      | #1E7A46 | #6FD39A |
| focus                        | #145DCC | #8DBBFF |
| paper (source document)      | #FFFFFF | #E9E9E4 |

- **Accent reason:** a deep teal ink reads as pen on paper and sits far from the yellow flag hue.
- **Themes:** light and dark both ship. The default follows the system setting, and the Theme button overrides it. The source document stays paper-coloured in dark, because it is a picture of a document.
- **Contrast:** every text pair is at least 4.5:1 and every non-text mark at least 3:1. The ratios are listed in the approved frame's legend and Notes.

## Type, space, shape

- **Fonts:**
  - UI: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Liberation Sans", sans-serif`, with tabular figures. No web font is loaded.
  - Values and CSV: `ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, "Liberation Mono", monospace`.
  - Source document: `Georgia, "Times New Roman", serif`.
  - `system-ui` is left out (tested: a bare Linux renderer resolves it to a monospace face).
- **Type scale:** xs 12, sm 13, base clamp(14→16), md clamp(15→17), lg clamp(17→20), xl clamp(20→28) px.
- **Space:** 4 / 8 / 12 / 16 / 24 / 32 / 48 px. Page padding clamp(16px, 2.2vw, 48px). Gap clamp(16px, 1.6vw, 32px).
- **Radius:** 4 px for controls, 8 px for panels. No shadows except the source document's 1 px edge.
- **Focus:** a 2 px ring in the focus colour, 2 px offset, on every interactive element.
- **Buttons:** 44 px tall (small buttons 32 px on desktop, 44 px on phone). One solid accent action per region.

## Motion

| Element                                   | Spec                                                                                          |
| ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| Extracting step spinner                   | 900 ms linear infinite rotation; static under `prefers-reduced-motion`                        |
| Skeleton values                           | 1.4 s linear shimmer; static under `prefers-reduced-motion`; removed as soon as values arrive |
| Results arriving, state and theme changes | instant, no animation                                                                         |
