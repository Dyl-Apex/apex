# Apex Command Centre

A responsive React and TypeScript assessment prototype for Apex Trailer Group. Employees can open Apex Shop, Rail, OTR and AI from one shared workspace and carry a fictional roadside incident through a linked Shop handoff. Records stay in this browser; no account, API key or environment variables are required.

## Assessment requirements and where to find them

The original assessment brief is retained locally in `docs/ASSESSMENT_BRIEF.md` and is excluded from Git. The table below maps its requirements to this implementation. Local persistence, expanded workflow features and detailed chart/input-device rules are implementation choices and later project requests.

| Original requirement | Demonstration or explanation |
| --- | --- |
| 3A: unified dashboard with four identifiable apps | Overview (`#/`) contains Shop, Rail, OTR and AI entry cards in one shared shell; Applications (`#/applications`) provides another entry list. |
| 3B: enter each app and return to the dashboard | Use the shared app links and **Overview** from each screen; phone **More** opens the full navigation drawer. Mock Rail/AI screens are explicitly identified. |
| 3C: at least one practical, working employee workflow | Follow the OTR-to-Shop demonstration below: create an incident, locate it in the queue, review/update it and create a linked mock Shop order. This implements the brief's example without claiming full OTR or Shop scope. |
| 3D: three improvement ideas and their employee benefits | See **Three improvements** below: shared navigation, exception links and a linked handoff. |
| 4: React, TypeScript, modern responsive UI and maintainable code | Resize Overview and the workflow to phone/tablet widths. `src/app` owns navigation, feature folders own screens, and `src/operations/model.ts` owns shared workflow rules. shadcn primitives are a chosen library in `src/components/ui`, rather than a brief requirement. |
| 4: identify simulated functionality; backend/authentication not required | See **Functional and simulated boundaries** below. This is a fictional browser-local prototype with labelled sample services and no production backend or authentication. |

## Run locally

Use Node.js 22.19.0 and npm, the runtime documented for this project.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. To serve a production build locally, run `npm run build`, then `npm run preview`.

## Demonstrate the workflow

1. Open **Apex OTR**, then **New incident**. Enter a unique fictional unit ID and location, choose **Urgent** and create the incident.
2. Change its status to **Dispatched**. Return to the queue and find it in **All**, **Active** and **Urgent**. Search its unit/location and try date or priority sorting. The detail screen shows its creation time and expandable full reference; edit its notes to demonstrate a persisted correction.
3. Open the incident and choose **Transfer to Apex Shop**. Follow its work-order link to the Shop detail screen.
4. On the work-order detail screen, change **Queued** to **In progress**, then **Completed**. Shop status is independent of roadside status; it can return to an earlier state for correction. Use **View source incident**, confirm the existing order link replaces another transfer, and reload to check persistence.
5. Return to **Overview**. Creating this active urgent incident adds one open call and one urgent contribution to the summary; its transfer adds one work order and one unfinished Shop job. Completing the order removes that unfinished-job contribution; the total Work Orders measure still includes it. The **Attention Items** measure combines sample exceptions with active urgent incidents; it does not calculate overdue ETAs. Baseline sample counts are separate from the editable queues.
6. Open **Activity** to see the recorded creation, edit, status and transfer actions. Inspect a fixed sample reefer in Rail; generate a deterministic, linked handover in AI. Repeat the navigation on a phone-sized viewport; compact widgets expand to reveal their content.

Use an isolated browser profile or origin for a clean demonstration; existing records are preserved in local storage. Do not enter real customer or employee data.

## Functional and simulated boundaries

- **Functional:** shared navigation; combined OTR search, All/Active/Urgent filters and date/priority sorting; incident creation, editing, references and status changes; one linked Shop work order per incident; dashboard updates; confirmed demo reset in Settings; validated browser-local persistence.
- **Shop lifecycle:** Queued, In progress and Completed are reversible states for local review/correction. They do not change roadside status. Resolved incidents may transfer once and may reopen. Estimates, inventory, invoicing and external dispatch are outside this prototype.
- **Shop queue:** desktop columns show Unit, Work-order reference, Created, Status and Action. At widths up to 1100px, the same records follow Rail's two-column rows: unit/reference/creation time on the left, status and review/source actions on the right, without horizontal scrolling. Long references have a compact preview, expandable full text and a Copy control with failure feedback. Creation times include the browser timezone; review/source links preserve record identity.
- **Record details:** incident and work-order screens share a full-width summary with creation time/timezone, a compact reference and expandable exact reference, and clearly separated notes. One shared surface uses spacing and subtle dividers rather than separate cards. Incident details place status and handoff actions beside the notes on desktop and stack them on tablet/phone, with secondary explanations under collapsed Workflow details. Work-order details use a compact Shop follow-up header with an accessibly labelled status selector, inline metadata and Source incident / Workflow details tabs; Source incident opens first and smaller screens reflow the header and metadata. The local simulation label stays visible. Incident editing keeps its validation and focus return; a linked incident offers its existing order instead of another transfer. Work-order repair status remains independent of roadside status, and source/destination links retain their exact record IDs.
- **Recorded history:** incident creation, edits, status changes and Shop transfers/status updates append local events in the same domain operation. Activity and Recent Activity show these events in operation order, newest first. Activity counts actions over seven UTC calendar days through the day the page opened; displayed event times use the browser timezone. These counts are not historical job snapshots. Events remain until reset; migrated records receive no invented past events.
- **Fixed samples:** Rail readings, fleet totals, incoming schedules and workload-chart history. Their links may open a source application rather than a matching record. KPI sparklines combine six fictional prior-day values with the current total; they are not recorded history.
- **Mixed summaries:** Work Orders adds 127 samples to all local orders; Shop jobs adds a separate 17 samples to unfinished local orders. Open Calls adds 10 samples to active local incidents; Attention Items adds five sample exceptions to active urgent local incidents. Editable queues show local records only. Overview's sample-period text does not filter records; Activity's seven-day UTC table has its own explicit boundaries.
- **Simulated services:** connection checks make no network calls. Rail inspection explains fixed sample alerts without contacting a provider or authorising release. Apex AI uses a deterministic template to list current active urgent incidents and unfinished orders with source links, empty states and a stale-snapshot warning; no AI provider is connected. The fictional owner profile provides no access control.
- **Rail inspection:** one always-visible Rail alerts list contains both Check required and Rail hold samples. The header places the title/count on the left and the shared Overview `WidgetSelect` filter on the right, with no list collapse control. The filter offers All, Check required and Rail hold, with an accessible label and counts derived from matching samples. It lives in the URL and survives reload; unknown values safely show All. Above 1100px, Inspect opens a modal headed **Viewing RF-…**, using the former inspection title's typography/colour and Workload's 400ms zoom/fade opening/closing motion. It traps focus, closes with Close/Escape/outside click and returns focus to Inspect; closing content is inert and hidden from assistive technology. At widths up to 1100px, Inspect toggles inline details instead, initially closed and one unit at a time. The active inspection carries across breakpoint changes, returning focus to the compact trigger when leaving desktop. Filtering closes details; reload or leaving Rail resets them. Temperature/fuel use the same fictional values and hold-only units show confirmation notes without invented readings. No acknowledgement, dispatch or release occurs. The handover link opens the existing OTR/Shop template screen.
- **Persistence and concurrency:** state belongs to one browser profile and origin. A Web Lock permits one editing tab; other tabs are read-only and must reload after the writer closes to take over. Browsers without Web Locks are read-only. Valid v1 snapshots migrate to v2 with Queued orders and empty event history. Invalid snapshots show starter data and a warning. Save failures preserve in-tab changes, but unsaved changes cannot survive reload; an unexpected saved-state conflict blocks further edits. Settings reset requires confirmation, affects only this prototype's records/history, and reports persistence warnings.

## Verification

Run the local gates after changes:

```sh
npm run lint
npm test
npm run build
npm run typecheck:tooling
npm run typecheck:browser
git diff --check
```

`npm run check` runs lint, unit tests and the build together. `npm run typecheck` runs the complete referenced TypeScript graph without bundling; the two explicit checks above allow tooling and browser-test results to be reported separately. The build strictly type-checks application code, Vite/Vitest configuration, Playwright configuration and any local `e2e/**/*.ts` files. The `e2e/`, `docs/` and `TODO.md` paths are intentionally local-only and excluded from Git. A clean clone can run lint, unit tests and build, but needs the local browser-test files to execute the browser suite; an empty suite fails rather than silently passing.

With those local tests present, install the test browsers, then run the browser suite:

```sh
npx playwright install chromium firefox webkit
npm run test:e2e
```

To measure a production build, first run `npm run build`, then keep a preview running in one terminal:

```sh
npm run preview -- --host 127.0.0.1 --port 4173
```

In another terminal run `npm run measure:performance`. The script uses isolated Chromium contexts for fresh desktop/phone loads and fictional 500-incident fixtures. It reports resource sizes, lab LCP observations, chart/queue overflow and compact-to-desktop sparkline loading. Local unthrottled measurements do not establish field performance.

The publication checks passed lint, 42 unit tests, the strict TypeScript/Vite build and the complete browser suite (86 passed, one explicit Windows-WebKit full keyboard-link traversal skip). Browser execution required running outside this workstation's process sandbox after Firefox failed during page creation. The matrix uses Chromium 147, Firefox 148 and WebKit 26.4. Real screen-reader speech, physical touch/pen, native browser zoom and comprehensive gradient/status contrast remain manual checks. See [CHANGELOG.md](CHANGELOG.md) for exact commands/results; the local-only `TODO.md` records remaining acceptance work. Earlier performance observations were not repeated for publication. No remote CI or deployment was performed.

## Three improvements

- **Shared navigation:** employees have a consistent route home and to the other apps instead of learning a different navigation pattern in each one.
- **Exception links:** attention rows lead to the relevant source app or pending incident, and the urgent queue narrows the local records requiring review. Sample exceptions are identified separately from editable records.
- **Linked handoff:** one transfer creates one Shop work order with links in both directions, avoiding duplicate entry and making the source easy to trace.

## Source and stylesheet ownership

`src/App.tsx` composes routes and wires the shared operations hook. Applications, Incoming Units, Activity and Settings have their own feature-local page files. Overview embeds the public `ApplicationsPanel`, `IncomingUnits` and `EventRow` components; it does not import another feature's route page. Activity owns event history/link presentation and its tests; dashboard priorities and their filtering remain in the dashboard feature.

`src/operations/model.ts` owns atomic transitions and runtime predicates; `selectors.ts` owns the shared active/unfinished definitions and local summary selection. Screens add explicitly labelled fictional baselines. `src/data/storage.ts` validates/migrates snapshots using those domain predicates, while `src/app/use-operations.ts` coordinates persistence and the single-editor lock.

Styles load explicitly in `src/main.tsx`: `index.css` (tokens, resets, shared status/focus rules), `workspace.css` (shell/navigation and shared workflow layout), `components/widget-panel.css`, then feature styles for applications, dashboard composition/charts, incoming arrivals and activity. Keep conditional rules beside their owner, preserve selector specificity, and check cross-owner selector lists before changing this order. The 1100px boundary, hover-capability fallback, reduced motion and forced colours are preserved. CSS refactoring is checked against computed styles/geometry and rendered desktop/phone screens, separately from compilation.

Shop imports its feature-owned queue styles from `src/features/shop/shop.css`; the table and Copy control reuse existing shadcn primitives. The queue deliberately disables their enclosing hover fills, retaining accent-text keyboard focus.

`src/features/otr/incident-details-page.tsx` and `src/features/shop/work-order-details-page.tsx` own the two routed detail screens; `App.tsx` keeps the same URLs and shared operations wiring. OTR's creation/editing fields and FormData adapter live in `incident-fields.tsx` and `incident-form-data.ts`. The incident page uses `src/components/record-details.tsx` for metadata; both detail pages load the scoped shared presentation in `record-details.css`; the compact Shop detail surface is owned by `features/shop/work-order-details.css` and uses the local Radix-backed `components/ui/tabs.tsx` primitive. Queues and incident creation keep their existing style owners. Domain transitions and persistence remain in operations/the application hook, never in metadata UI.

`src/features/rail/rail-page.tsx` owns the independently routed Rail screen, URL filter, active unit and desktop/compact inspection modes; `rail.css` owns its list, header controls, modal/inline appearance and responsive variants. The local Radix-backed Dialog primitive in `src/components/ui/dialog.tsx` owns the reusable portal, overlay and viewport sizing. `src/components/popup-motion.ts` shares Workload's unchanged zoom/fade classes with the Rail desktop modal; both retain reduced-motion fallbacks. Rail no longer shares its private page implementation with the AI screen in `simulated.tsx`. Fictional Rail fixtures remain in `src/data/demo.ts`, shared with Applications for its sample alert count.

At widths up to 1100px, Rail's header filter uses a 44px icon-only trigger. Its accessible label and selected value remain available to assistive technology; the icon uses the action colour when filtering, and keyboard focus exposes an accent/italic label. Desktop retains the full shared text filter. Both presentations open the same All/Check required/Rail hold menu and preserve the URL filter behavior.

All pages follow Overview's theme. Shared dark tokens in `src/index.css` own the charcoal panel surface (`--surface-panel`), pink action text (`--action-text`), red primary actions and neutral form/menu colours. Panels, application cards and KPI cards consume the same surface token; feature styles do not introduce their own page palette. Semantic status, warning and chart colours retain their meanings.

At widths up to 1100px, Shop follows Rail's existing two-column row layout: record details on the left, with status and review/source actions aligned on the right. Review work order sits beside the bottom of the full-reference area; View source incident aligns with creation time, including when the full reference is expanded. Its copy button becomes a labelled 32px icon beside the reference preview; desktop retains Copy text. Compact links use 32px targets, the disclosure uses 28px, and 2px row gaps keep the reference/time area close together. Keyboard focus accents the associated reference and icon. Reference controls and creation time stay with the record. Rail retains its existing icon-only filter, initially closed inline inspections and desktop modal.

## Technical challenge

A single operations reducer owns incidents, work orders and operational events together, rejects duplicate handoffs and validates incoming actions. They persist in one versioned snapshot. Runtime validation rejects duplicate IDs, duplicate transfers and broken source/event links; v1 migration preserves record identity while introducing order states and empty history. Web Locks and a saved-snapshot comparison protect the supported single-editor policy. Domain and storage tests cover action failures, lifecycle changes, migration, broken links and storage errors. Production would still need authenticated server operations, database transactions and uniqueness constraints, durable concurrency handling and an access-controlled audit trail.

## Interaction styling

Status badges adapt the published Shadcn Studio Dot and Small examples (sources and terms in THIRD_PARTY_NOTICES.md). They use a 20px minimum height, 12px text, 6px dots and tighter spacing; enlarged text can grow naturally. They share one palette across queues, details, dropdown choices, dashboard priorities/arrivals and Rail/AI views: amber for Open/Queued/Delayed/Review, blue for Dispatched/Expected, cyan for In progress, green for Resolved/Completed, red for Urgent, orange for Check required and purple for Rail hold. Standard priorities and sample labels use neutral slate. Each badge retains its text and a matching dot; colour supplements the label. Solid badge foreground/background combinations are browser-checked for at least 4.5:1 text contrast, and forced-colour modes retain readable labels.

Keep interactions free of boxed highlights, enclosing outlines, focus rings and glow frames across navigation, cards, buttons, menus, forms and charts, including future shadcn additions. Keyboard focus uses accent-coloured italic text or labels, including chart labels; it adds no underline, ring, border or shadow. Ordinary link underlines remain link affordances. Preserve ordinary component borders, validation feedback, visible keyboard focus and meaningful navigation/status states.

Desktop chart hover requires at least 1101px and a fine, hover-capable primary pointer. Mouse hover and keyboard focus preview details; desktop mouse clicks do not pin them. At widths up to 1100px, and with touch/pen or desktop devices without hover support, tap/click or Enter/Space selects details. Switching interaction modes clears old selection. Compact workload tickets close with their upper-right 44px control or Escape and return focus to the selected control. Fleet readouts have no close control. Workload legend buttons filter series; hiding all series shows an empty-state prompt. Closing tickets are inert and hidden from assistive technology; motion respects reduced-motion preferences.

Priority Center initially shows three matching items; Show more/Show fewer controls the full list. Filters/sorting apply before the limit, and default priority sorting places local records ahead of sample items. Each concise row opens its exact source record.

All six widgets remain available. Desktop uses balanced rows; tablet and phone widgets begin collapsed. Short screens scroll, the desktop sidebar scrolls internally, and phone bottom navigation reserves content space. Charts measure their available area and reflow for narrow/tall cards. Runtime accessibility, hardware and browser-matrix checks remain subject to the recorded verification limits.

## Attribution and source handoff

The stack uses Vite, React, TypeScript, React Router, Tailwind CSS, shadcn/ui with Radix primitives, Lucide, Recharts, Fontsource, Oxlint, Vitest and Playwright. OpenAI Codex assisted with implementation, tests and documentation. [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) records package versions/licenses, generated shadcn source, locally hosted Barlow fonts, the traced user-supplied Apex artwork and visual references.

The navigation draws on [Linear's sidebar refresh](https://linear.app/now/behind-the-latest-design-refresh); no Linear source or assets were copied. KPI charts use the official shadcn Chart primitive and Recharts; the shadcn.io sparkline kit was not copied. The workload ticket's zoom pattern references Shadcn Studio and uses existing animation utilities. The dashboard is a reconstruction from supplied raster references, without a pixel-identical claim. Original reference assets and their permission history are not included in this checkout.

For a source handoff, review the actual file list. Include the application source, manifests/lockfile, build configuration, README, changelog and third-party notices. Exclude `node_modules`, build outputs, secrets, private knowledge/indexes and local assistant instructions/hooks. An ignored path can still be copied by a folder archive; `.gitignore` alone does not verify a submission package. Packaging, publication, repository sharing and deployment require explicit authorisation.

For the requested local review package, run `pwsh -NoProfile -File scripts/package-source.ps1` in PowerShell 7. It creates an ignored source ZIP and SHA-256 manifest in `artifacts/`, then verifies every archived entry. It does not upload or publish anything.

Earlier UI verification is preserved in [CHANGELOG.md](CHANGELOG.md).
