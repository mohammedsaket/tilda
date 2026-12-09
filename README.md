# Oversight Console

A clinical-operations workspace for supervising AI teammates that file trial documents into the electronic trial master file (eTMF). A ClinOps lead can see what is waiting, open one escalated document, and approve, correct, reassign, or escalate it. Every decision is written into a local audit trail modeled on a 21 CFR Part 11 reason-for-change.

The intended user is a clinical operations lead (the demo session is Dana Mercer) who owns quality across several studies. They spend most of the day at a desk clearing a review queue, check the same queue on a tablet in a study meeting, and sometimes open a single item on a phone. They are accountable for what the AI files. Speed matters, and so does a written reason when the AI is wrong.

This is a frontend-only demo. Study data, documents, and the eTMF sync are local fixtures behind a small simulated API. Nothing here is real trial data.

## Setup

**Prerequisites:** Node.js 20+ (or [Bun](https://bun.sh)).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 3000 |
| `npm run test` | Vitest unit and interaction tests |
| `npm run lint` | Typecheck with `tsc --noEmit` |
| `npm run build` | Production bundle in `dist/` |
| `npm run preview` | Serve the production build |

No API key or backend is required. Review decisions persist in `localStorage` under `oversight_console_state_v1`. Use **Reset demo** on the Overview footer to restore the original 12 items.

## How to use it

1. **Overview** is the morning scan: items awaiting review, portfolio scale, escalations by reason, and a live activity feed. **Teammates** is a separate page for each AI teammate — acceptance, what it filed, and the documents it handed back. Change the study scope or the 7 / 30 / 90 day range and the numbers follow.
2. **Start reviewing** opens the queue. Search by document, site, or ID. Filter by site, type, confidence, and escalation reason. Sort by urgency, confidence, age, or study. Group by study, confidence tier, or teammate.
3. Select a row to open the **detail** pane (a full-screen detail on tablet and phone): proposed TMF classification, evidence, excerpt, correspondence, and the audit timeline.
4. **Approve**, **Correct**, **Reassign**, escalate to QA, or send a site follow-up. Approve can be undone for a few seconds. A correction requires a reason of at least 15 characters before it saves.
5. On the queue, `j` / `k` move between items, `a` approves, `c` corrects, `r` reassigns, `?` lists shortcuts, and `Esc` closes a dialog.
6. The Overview footer can preview **loading**, **empty**, **sync error**, **queue error**, and a **failed save**. Sync error is read-only until Retry succeeds. These previews exist so the states are reachable without a real network failure.

Static layout references live in `design/`. The running app is `src/`.

## Architecture

```
src/
  main.tsx                 entry
  App.tsx                  shell: skip link, nav, view switch, overlays
  context/OversightContext state, actions, keyboard shortcuts, persistence
  services/oversightApi    simulated eTMF client (latency, sync failure)
  data/mockOversightData   studies, teammates, 12 review items
  utils/queueUtils         filter, sort, group, validation (pure)
  components/              dashboard, queue, detail actions, chrome
  components/ui/           badge, empty state, skeleton, error boundary
  types/oversight.ts       domain types
```

Data flows in one direction:

1. Fixtures load once. If a previous session exists in `localStorage`, that snapshot wins.
2. `OversightProvider` holds the session: items, filters, selection, study scope, system mode, and toasts.
3. Queue views never filter inline. They call `filterAndSortReviewItems` and `groupReviewItems`, which are pure and unit-tested.
4. User actions (`approveItem`, `correctItem`, `reassignItem`, …) update items, append an audit event, push a toast, and move the selection to the next pending item.
5. `oversightApi` is the only place that pretends to talk to an eTMF. The UI asks it to sync; it does not invent latency itself.

React context is the store. The session is one workspace with a handful of actions, so a second state library would sit between the components and the data without earning its place. Search uses `useDeferredValue` so typing stays responsive if the queue grows. Derived lists (`filteredItems`, `groupedItems`, audit rollup) are memoized.

The view is three screens, not a router: Overview (what needs a decision today), Teammates (how each AI teammate is performing and which items it handed back), and Review Queue. Tablet and phone keep a local “detail open” flag so the list and the record can stack. Dialogs (correct, reassign, shortcuts, audit log) live at the shell so they can be opened from keyboard shortcuts and closed with Escape.

## Key technical decisions

- **Domain actions live in the provider, presentation lives in components.** A row does not know how an approval is audited. It calls `approveItem(id)`.
- **The queue pipeline is framework-free.** Filtering, sorting, grouping, bulk-approve eligibility, and the 15-character reason check are plain functions. Tests cover them without rendering React.
- **A simulated API boundary.** `oversightApi.syncWithEtmf` and `persistDecision` model latency and failure. Swapping in a real client means editing the service, not the queue components.
- **System states are explicit.** `normal`, `loading`, `sync_error`, `queue_error`, and `degraded_teammate` are a `SystemMode` the UI branches on. Loading is a skeleton, empty is a dedicated empty state, and a failed queue load is a full-pane error with retry.
- **Audit entries are appended, not overwritten.** Approve, correct, reassign, escalate, and site follow-up each push a timestamped event onto that item. The session audit log is a derived view of those events.
- **High-confidence bulk approve is gated.** Bulk approve only runs when every checked item is still pending and at or above 90% confidence, and the console is not read-only.
- **Charts are inline SVG.** Acceptance over time and escalations by reason are small, labeled charts with a table fallback (`Show as table`). A chart library would be a dependency for two series.

## Libraries

| Choice | Why |
| --- | --- |
| React 19 + TypeScript | Component model matches the shell / queue / detail split. Types keep study IDs, statuses, and filters from drifting. |
| Vite | Fast local dev and a small production build. No server to configure. |
| Tailwind CSS v4 | Design tokens (color, type, spacing) live in `src/index.css` as `@theme` variables, shared by every screen size. |
| lucide-react | One icon set, tree-shaken per import, with `aria-hidden` on decorative icons. |
| Vitest + Testing Library + jsdom | Unit tests for the queue pipeline and interaction tests for search, grouping, approve/undo, correction validation, and the sync-error banner. |

## Assumptions and tradeoffs

- One signed-in lead. There is no login, no roles, and no multi-user locking. The actor on every audit line is Dana Mercer.
- Twelve items are enough to exercise search, filters, sort, and grouping. The list is not virtualized. A real queue of thousands would need paging or windowing in `filterAndSortReviewItems`'s consumer.
- “21 CFR Part 11” here means a required, verbatim reason stored on the item. There is no electronic signature, hash, or server-side immutability.
- Sync and save failures are simulated. **Test failed save** fails the next approve once. **Preview state** forces loading, empty, degraded, and error UI. A production client would map HTTP failures into the same `SystemMode` values.
- Decisions persist in the browser only. Clearing site data, or Reset demo, drops them.
- Study metrics on Overview (documents QC'd, autonomous rate) scale with the selected range and study. They are presentation numbers derived from fixtures, not a second dataset.
- The reference HTML in `design/` is the visual source. The React app is the interactive one; the two are not generated from each other.
- `motion`, Express, dotenv, and the Gemini client from the original AI Studio scaffold are not part of this app. The console does not call a model.

## Accessibility

- Skip link to `#main-workspace`.
- Search, filters, charts, and the queue list expose names to assistive tech (`aria-label`, associated `<label>`s).
- Status changes are announced on an `aria-live="polite"` region (approve, undo, sync).
- Dialogs use `role="dialog"` and close on Escape. Primary actions are real buttons with visible focus rings.
- Touch targets on the phone header and bottom nav are at least 44px.
- Color is paired with text (confidence tier, status badge), not color alone.
- `prefers-reduced-motion` collapses animation and transition duration.

## Testing

```bash
npm run test
```

- `src/utils/queueUtils.test.ts` — study filter, search, sort, grouping, active-filter count, bulk-approve rules, reason length.
- `src/App.test.tsx` — dashboard to queue, search and clear, group by study, approve with undo, correction validation, sync-error alert.

## What I would build next

- Replace `oversightApi` with a real eTMF client and move the audit log to an append-only server record with the signed-in user as the actor.
- Paginate or virtualize the queue, and keep keyboard focus on the selected row when the list window changes.
- Conflict handling when two leads open the same item, using the version already on each review record.
- A document preview that pages the real PDF instead of the excerpt card.
- Playwright coverage for the phone detail flow and the read-only sync-error path.
- Role gates so QA escalation lands in a different person's queue.
