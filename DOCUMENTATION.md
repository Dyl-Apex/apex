# Apex Command Centre — Project documentation

This document describes the current assessment prototype and its source ownership. It covers application behaviour, the OTR-to-Shop workflow, local data handling and maintenance. For dependency installation and local startup, see [README.md](README.md).

## Contents

- [Purpose and scope](#purpose-and-scope)
- [Screens and routes](#screens-and-routes)
- [OTR-to-Shop workflow](#otr-to-shop-workflow)
- [Dashboard data](#dashboard-data)
- [Reports](#reports)
- [Local assistant and handover](#local-assistant-and-handover)
- [Architecture and source ownership](#architecture-and-source-ownership)
- [Domain model and rules](#domain-model-and-rules)
- [Persistence and failure handling](#persistence-and-failure-handling)
- [Responsive and accessible interactions](#responsive-and-accessible-interactions)
- [Verification and maintenance](#verification-and-maintenance)
- [Limitations and production considerations](#limitations-and-production-considerations)

## Purpose and scope

Apex Command Centre is a responsive React and TypeScript prototype that brings Apex Shop, Rail, OTR and AI into one workspace. Its main working journey lets an employee record a fictional roadside incident, update it and create a linked Shop work order without re-entering the source details.

The application runs in the browser. It has no production backend, authentication, account permissions, live telemetry or connected AI provider. Use fictional data only.

| Area | Implemented behaviour | Data boundary |
| --- | --- | --- |
| OTR | Create and edit incidents, update status, search/filter/sort the queue, transfer once to Shop | Editable browser-local records |
| Shop | Review linked work orders, change work-order status, return to source incidents | Same local operations state as OTR |
| Overview | Application entry points, operational priorities, recent activity, totals and charts | Local records combined with explicit fixed samples |
| Rail | Filter fictional alerts and inspect sample reefer readings | Fixed samples; inspection is local screen state |
| AI | Answer supported operational questions and generate a shift handover | Deterministic rules/templates over local records |
| Reports | Filter records/actions and export record CSV | Local records, including editable starter records |
| Incoming Units | View sample arrivals | Fictional sample data |

## Screens and routes

Routing uses `HashRouter`. Paths below follow the origin, for example `http://localhost:5173/#/otr`. Hash routes preserve navigation on a static host without server-side route rewriting.

| URL fragment | Screen |
| --- | --- |
| `#/` | Command Centre overview |
| `#/applications` | Application directory |
| `#/otr` | OTR incident queue |
| `#/otr/new` | Create an incident |
| `#/otr/:id` | Incident details and editing |
| `#/shop` | Shop work-order queue |
| `#/shop/:id` | Work-order details |
| `#/rail` | Rail sample alerts and inspection |
| `#/ai` | Local assistant and shift handover |
| `#/reports` | Operational reports |
| `#/incoming` | Sample incoming units |
| `#/activity` | Recorded local actions |

`:id` represents an existing record reference. Unknown routes show a page-unavailable message with a return link. Shared navigation provides access to Overview and the applications; the phone layout exposes additional destinations through **More**.

## OTR-to-Shop workflow

### Create and find an incident

1. Open **Apex OTR** and choose **New incident**.
2. Enter a fictional unit ID and location, choose Standard or Urgent priority, and optionally enter notes.
3. Choose **Create incident**. The new record opens with status **Open** and a generated reference.
4. Return to the queue and find the record by unit or location. **Active** includes Open and Dispatched incidents; **Urgent** includes only active urgent incidents.
5. Use newest, oldest or priority sorting. Search, filter and sort controls are represented in the URL so the queue view can survive reload.

| Input | Validation |
| --- | --- |
| Unit ID | Required; 1–32 characters after trimming |
| Location | Required; 1–120 characters after trimming |
| Notes | Optional; at most 600 characters |
| Priority | Standard or Urgent |

Invalid input keeps the form available for correction. The create screen uses a modal above 1100px and a full page at 1100px and below. In-progress fields survive switching between these layouts but are not saved drafts after a reload.

### Update and hand off

1. On the incident, change **Status** to **Dispatched**. Use **Edit incident** to correct its unit, location, priority or notes.
2. Choose **Transfer to Apex Shop**. This creates one **Queued** work order linked to the incident and records the transfer action.
3. Follow the linked work order and change its status to **In progress**, then **Completed**.
4. Choose **View source incident** to return. The incident now exposes its existing work-order link instead of offering a second transfer.
5. Reload and confirm that the changes remain when browser storage is available.
6. Open **Activity** to review the recorded creation, edits, status changes and transfer.

Incident status and work-order status are independent. A transfer preserves the incident's status; completing a Shop order does not resolve the roadside incident. Resolved incidents may also transfer, and either record may return to an earlier status for correction. A no-change edit or status selection does not append an event.

Above 1100px, incident editing opens a modal over the record; smaller screens use an inline editor. Closing or cancelling discards unsaved edits. Desktop dialogs support Escape and outside-click dismissal and restore focus to the opener.

## Dashboard data

Dashboard totals and editable queues intentionally have different scopes. [The demo data](src/data/demo.ts) defines fixed baselines separately from incidents and work orders.

| Overview measure | Calculation |
| --- | --- |
| Work Orders | Fixed baseline of 127 + all local work orders, including completed orders |
| Open Calls | Fixed baseline of 10 + local incidents whose status is not Resolved |
| Attention Items | Fixed baseline of 5 + active urgent local incidents |
| Units In Service | Fixed sample value of 348 |

The Shop application summary also combines its fixed baseline with unfinished local work orders. Attention Items does not calculate overdue ETAs. Dashboard history and workload/fleet charts are fictional samples, not a reconstruction of local operations history. KPI sparklines combine sample prior-day values with the current displayed total.

Operational priorities derive from current incidents and unfinished Shop orders. Recent Activity derives from recorded local actions. Starter records have no reconstructed activity history, so existing queue records can appear before any activity is recorded.

## Reports

Open `#/reports` to select All dates, Last 7 UTC days or Last 30 UTC days, and OTR, Shop or both. URL parameters are `period=7|30` and `app=otr|shop`; omitted or unknown values fall back to all dates/applications.

- Date windows include whole UTC calendar days through the reporting day. **Refresh report** or reopening the page advances that day.
- Record totals filter by creation date and display each record's current status. They do not reconstruct historical queue sizes or historical statuses.
- Recorded actions use their own timestamps. Transfers and work-order status changes count as Shop actions. The page shows the latest ten matching actions in operation order.
- Reports include editable starter records and exclude fixed dashboard baselines and Rail samples.
- **Export records CSV** downloads the filtered record list, including UTC creation times and source incident references. Cells are quoted and formula-like text is prefixed for spreadsheet safety. Export is disabled for an empty list; export failure leaves records unchanged.

No report is uploaded. Reporting does not calculate completion duration, financial performance or live service metrics.

## Local assistant and handover

Apex AI uses an explicit question grammar in [assistant.ts](src/features/ai/assistant.ts), not a language model. Supported examples include:

- `Give me an operations summary`
- `What needs attention?`
- `Show unfinished Shop orders`
- `Which incidents need a Shop handoff?`
- `Find TRL-482` or `Find Calgary`
- `Show completed orders`

Answers use local OTR/Shop records and exclude fixed dashboard baselines. Matching lists display at most 20 records and link to their sources. Each question stands on its own; there is no conversational memory. Questions and answers are transient and are not sent to a provider or saved after leaving the page.

The assistant rejects mutation requests and unsupported questions. It cannot dispatch a provider, edit records, query live services or assess repair safety. Pending handoffs identify active incidents without work orders; they do not imply that every incident requires Shop work.

**Generate sample brief** produces a fixed-template shift handover from current urgent incidents and unfinished orders, oldest first within each group. Answers and briefs are snapshots. Regenerate or refresh after records change; copying a stale assistant answer is disabled.

## Architecture and source ownership

The stack uses React, TypeScript, Vite, React Router, Recharts, Tailwind CSS and local shadcn UI primitives with Radix/Base UI dependencies. Exact dependency versions are recorded in [package-lock.json](package-lock.json); adapted third-party code and assets are documented in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

```mermaid
flowchart TD
    Pages[Feature screens] --> Update[useOperations update]
    Update --> Domain[operationsReducer]
    Domain --> Snapshot[Next operations snapshot and events]
    Snapshot --> Save[Storage adapter: validate load and save snapshots]
    Save --> Browser[Browser localStorage]
    Update --> State[Shared application state]
    State --> Pages
    State --> Views[Selectors, dashboard, reports and assistant]
```

The diagram shows responsibility and data flow. A failed save can still leave the next state available in the current tab; see failure handling below.

| Source | Responsibility |
| --- | --- |
| [src/main.tsx](src/main.tsx) | React entry point and shared stylesheet import order |
| [src/App.tsx](src/App.tsx) | Route composition and shared operations wiring |
| [src/app](src/app) | Navigation/shell, application catalog, editing session and shared notifications |
| [src/operations/model.ts](src/operations/model.ts) | Domain types, input validation and immutable transitions |
| [src/operations/selectors.ts](src/operations/selectors.ts) | Shared active/urgent/unfinished definitions |
| [src/data/storage.ts](src/data/storage.ts) | Runtime snapshot validation, migration, load/save and conflict detection |
| [src/data/demo.ts](src/data/demo.ts) | Fictional starter records, fixed baselines and samples |
| [src/features](src/features) | Feature pages, local interactions, selectors, styles and tests |
| [src/components](src/components) | Reused record, status and widget presentation |
| [src/components/ui](src/components/ui) | Shared UI primitives |
| [src/index.css](src/index.css) | Tokens, resets and platform-wide interaction/accessibility styles |
| [src/workspace.css](src/workspace.css) | Shared shell and layout rules |

Feature-local styles own feature presentation. Inspect their imports and responsive rules before changing the cascade. Domain code has no React or browser-storage dependency; feature screens receive shared state and operations rather than writing directly to storage.

## Domain model and rules

| Entity | Main fields |
| --- | --- |
| Incident | `id`, `unit`, `location`, `notes`, `priority`, `status`, `createdAt` |
| Work order | `id`, `incidentId`, `status`, `createdAt` |
| Operation event | `id`, `type`, `recordId`, `createdAt`, `description` |

Incident statuses are **Open**, **Dispatched** and **Resolved**. Work-order statuses are **Queued**, **In progress** and **Completed**. Priorities are **Standard** and **Urgent**.

The reducer handles create, edit, incident status, transfer and work-order status operations. Invalid actions, unavailable records, duplicate identifiers and repeat transfers return unchanged state. A successful operation changes the relevant records and appends its event together in one returned snapshot. Events retain operation order even if timestamps match or the device clock changes.

A work order references an existing incident, and each incident has at most one work order. Event `recordId` references the work order for work-order-status events and the incident for other event types. These are local application invariants, not server-enforced constraints.

## Persistence and failure handling

Operations are stored under localStorage key `apex-command-centre:v1`. The current snapshot schema is version **2**; the original key is retained for migration compatibility.

- Loading validates JSON shape, field limits, status/priority values, identifiers, timestamps, uniqueness and cross-record links at runtime.
- Version 1 snapshots migrate work orders to Queued and start with an empty event history.
- Missing saved data loads fictional starter records. Invalid or unreadable data also falls back to starter records and displays a warning; a subsequent successful edit can replace an invalid snapshot.
- Web Locks allows one tab per origin to hold the editing session. Other tabs are read-only. Close the writer tab and reload another tab to acquire a new session. Browsers without Web Locks remain read-only.
- Saving compares the stored snapshot against the previously read raw value. A mismatch blocks the operation and requires reload to avoid overwriting another change.
- Other storage failures keep changes in the current tab with a warning that they may not survive reload. A successful on-screen action therefore does not always mean it was persisted.

Storage belongs to a browser profile and origin. Changing host, port or browser profile can show a separate dataset. Clearing site data removes saved records; there is no server backup or cross-device synchronization.


## Responsive and accessible interactions

The shared workspace supports desktop, tablet and phone layouts. The principal desktop breakpoint is above **1100px**; compact navigation, dashboard panel expansion and form/inspection layout adapt below it.

- Controls have labels, statuses have meaningful text and keyboard focus remains visible through accent-coloured italic text or an associated label.
- Interaction styling avoids added boxed highlights, enclosing outlines, rings, focus underlines and glow frames. Ordinary component borders, validation feedback and meaningful status/navigation states remain.
- On desktop with a fine hover-capable pointer, charts preview details on hover or keyboard focus; mouse clicks do not pin details.
- Tablet/phone and touch/pen interactions select chart details by tap/click. Compact workload tickets close with the upper-right control or Escape. Fleet readouts update through selection and have no close control.
- Modal focus handling, reduced-motion and forced-colour rules must be retained when changing shared UI.
- The dashboard and Applications launch buttons gently follow a hovering mouse on desktop (above 1100px), then return on leave, cancel or press. Their hit areas stay fixed; keyboard focus, touch/pen and reduced-motion preferences keep the buttons stationary. The effect uses local pointer handlers and CSS without an animation dependency.
- The four dashboard KPI cards have a subtle cursor-following surface spotlight on desktop mouse hover. The light sits behind the content, inset from the existing border, and fades on leave/cancel/press. It is absent for keyboard focus, touch/pen, compact layouts, reduced motion and forced colours; counts, sparklines and links retain their existing behaviour.

These describe implemented interaction conventions; they are not a claim of formal accessibility certification or exhaustive assistive-technology testing.

## Verification and maintenance

For a documentation-only change, review the text, source references and Markdown links, then run `git diff --check`. Application changes use the following existing scripts:

| Command | Purpose |
| --- | --- |
| `npm run lint` | Oxlint checks |
| `npm test` | Vitest unit tests discovered under `src/**/*.test.ts` |
| `npm run typecheck` | Referenced TypeScript projects without the Vite bundle |
| `npm run build` | Referenced TypeScript checks followed by the production Vite build |
| `npm run typecheck:tooling` | Explicit Vite/Vitest configuration type checking |
| `npm run typecheck:browser` | Playwright configuration and available local browser-test type checking |
| `npm run check` | Lint, unit tests and build in sequence |
| `npm run preview` | Serve an existing production build locally |

[tsconfig.json](tsconfig.json) references the application, Node tooling and browser-test projects. Type checking browser tests does not execute browser assertions.

### Browser checks

The repository intentionally ignores `e2e/`; the local test suite is not supplied by a clean clone. `npm run test:e2e` is usable when those local tests are present. Do not interpret missing local tests as passing browser coverage.

For a checkout containing the local suite, install Playwright browsers, build and run:

```sh
npx playwright install
npm run build
npm run test:e2e
```

The existing configuration includes Chromium, Firefox and WebKit and starts a local production preview at `http://127.0.0.1:4173`. `APP_BASE_URL` can target an already-running instance instead. To run only Chromium, use `npm run test:e2e -- --project=chromium`.

For OTR/Shop changes, verify creation, queue discovery, editing/status changes, exactly one transfer, links in both directions and persistence after reload. Check affected layouts above/below 1100px and on phones, keyboard focus, chart input modes, unavailable records, invalid input, storage failure and conflicting editing sessions.

The performance script (`npm run measure:performance`) requires an already-running local production preview and Playwright Chromium. It uses isolated fictional fixtures; it is a local measurement tool, not proof of production performance.

### Change records and delivery

Record changes and exact verification results in [CHANGELOG.md](CHANGELOG.md). Keep third-party notices current when adapting code or adding assets. Distinguish source review, local test execution, remote CI and deployment; commands listed here do not establish that any check has passed.

This documentation update was checked against the current working source. Application tests, browser assertions, remote CI and deployment were not rerun as part of writing it. Local instruction files and the local browser suite are intentionally ignored and are not automatically available to someone cloning the repository.

## Limitations and production considerations

Apex is suitable for demonstrating navigation and the local incident-to-work-order journey. It does not provide real dispatch, repair execution, telemetry freshness, organization permissions, multi-user synchronization or an AI service.

A production version would require authenticated server-side authorization, a durable database, transactional updates for records/events, a unique incident-to-work-order constraint, managed audit history, backup/recovery and monitored integrations. A browser lock and local validation cannot provide those guarantees. Operational and repair decisions must not rely on the fictional readings or rule-based assistant.
