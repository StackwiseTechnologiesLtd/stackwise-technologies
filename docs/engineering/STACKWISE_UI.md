# Stackwise UI (admin inputs)

Shell layout, panels, and nav: **[ADMIN_UI_STYLE_GUIDE.md](./ADMIN_UI_STYLE_GUIDE.md)** (always use `AdminShell` + `--admin-*` tokens).

Shared pickers and lists for the admin shell. **Prefer `@/components/stackwise` over native `<select>`, `<input type="file">`, and one-off popovers.**

## Catalog

| Component | Use for |
|-----------|---------|
| `StackwiseDatePicker` | ISO date (`YYYY-MM-DD`) |
| `StackwiseTimePicker` | 24h time / flip clock |
| `StackwiseColorPicker` | Hex accent (3-tier chrome + swatches + custom) |
| `StackwiseFilePicker` | Attachments: drop zone, list rows, image gallery, quick view |
| `StackwiseSelect` | Single choice dropdown (optional search, icons, descriptions) |
| `StackwiseMultiSelect` | Multi choice with tags, avatars, checkboxes |
| `StackwiseCalendar` | Month/week content grid (calendar feature) |
| `AdminPanelPagination` | Audit-style footer: `1-4 of 6` + « page nums » (`TablePagination` re-exports this) |
| `SystemStatusCard` | Uptime card with 60-day status bars (operational / degraded / maintenance) |
| `MetricKpiCard` / `MetricKpiCardGrid` | KPI tile with tick progress bar and delta vs prior period |
| `ConditionStatusRow` | Query filter row — field, operator, multi status values with dots |
| `ExecutionStatusCard` | Execution summary — rate, mix bar, legend, recent run grid |
| `AddCardModal` / `PaymentCardPreview` | Add payment method dialog with card preview |
| `SignInPage` | Sign-in + two-step verification auth layout |
| `RunCreditsCard` | Run credits usage — donut, balance, actions, agent breakdown |
| `UserProfileMenu` | Account popover — profile header, settings list, theme toggle, log out |
| User avatars (Inkfolk) | `userAvatarUrl` / `userAvatarUrlForProfile` — **folk** style, seed = display **name**, optional **gender** trait; `/api/v1/{style}/svg` |
| `TranscriptDiffDrawer` | Eval regression drawer — version transcript diff, prompt diff, diverging runs |
| `LiveConsoleDrawer` | Security scan live console — steps, streaming log, findings, run controls |
| `RepoScanDrawer` | Repo security drawer — history chart, branches, findings, scan settings |
| `LiveEvalDrawer` | Live eval simulation — transcript, judges, tool calls, run progress |
| `AlertsByDayCard` | Alert volume chart — stacked bars, day/week range, bar tooltips |

## Import

```tsx
import {
  StackwiseDatePicker,
  StackwiseTimePicker,
  StackwiseColorPicker,
  StackwiseFilePicker,
  StackwiseSelect,
  StackwiseMultiSelect,
} from "@/components/stackwise";
```

`@/components/calendar` re-exports calendar-related pieces for backward compatibility; new code should import from `stackwise`.

## Dropdown reference UX

- **StackwiseSelect** — trigger + panel; checkmark on selected row; optional search (country/phone-style lists). Use `compact` on dense cards; `portaled` inside scroll/overflow regions (e.g. CRM kanban).
- **StackwiseMultiSelect** — pills in trigger (`+N more` overflow); checkbox rows with avatar + handle + optional badge.

Styles: `stackwise-dropdown.css` (focus ring uses `--admin-focus`).

## File attachments

See [CONTENT_CALENDAR.md](./CONTENT_CALENDAR.md#ui) for attachment list vs gallery rules.

## Buttons

Use `ADMIN_BTN_PRIMARY` / `ADMIN_BTN_SECONDARY` / `ADMIN_BTN_GHOST` (or `AdminActionButton`) inside `/admin` — not `BTN_*` from `@/lib/ui/buttons` (public/pay pages). `PrintButton` accepts `admin` for contract review.

## Adding a new admin form field

1. Pick the closest Stackwise component from the table above.
2. If nothing fits, extend an existing component or add a sibling under `src/components/stackwise/` with the same CSS prefix (`sw-dd-*` or existing picker CSS).
3. Document it in this file.
4. Register in `src/lib/admin/stackwise-component-catalog.ts` and wire thumbnail + playground in `src/components/admin/brand/stackwise-previews.tsx` for `/admin/brand/components`.

## Component gallery

| Piece | Path |
|-------|------|
| Catalog | `src/lib/admin/stackwise-component-catalog.ts` |
| Thumbnail + playground | `src/components/admin/brand/stackwise-previews.tsx` |
| Modal shell | `src/components/admin/brand/ComponentLibraryPlaygroundModal.tsx` |
| Modal size per slug | `src/lib/admin/stackwise-playground-layout.ts` |