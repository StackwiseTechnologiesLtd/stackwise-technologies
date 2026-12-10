# Stackwise Dashboard System (SWDS)

In-repo **dashboard UI library** (`@/components/swds`) — Loopo-grade surfaces, charts, and blocks, implemented and owned by Stackwise. Visual language matches the enterprise dashboard patterns we reference from [Ingot UI](https://ingotui.com) (Loopo / Auton); **source code lives here**, not in `src/components/ingot/`.

| Area | Path |
|------|------|
| Components | `src/components/swds/` |
| Tokens | Shared `--fu-*` utilities via `data-system="loopo"` preview shell (see `src/styles/ingot/loopo.css`) |
| Gallery | `/admin/brand/components` — Ingot-style light grid, **live** previews (hover charts/KPIs), **React** copy pill; sidebar hubs match [ingotui.com](https://ingotui.com/components) |

## vs other UI folders

| Import | Purpose |
|--------|---------|
| `@/components/stackwise` | Admin **form** pickers (date, select, files) |
| `@/components/swds` | **Dashboard** KPIs, charts, tables |
| `@/components/ingot` | Vendored Ingot Loopo reference (MIT); gallery **Ingot** tab |

Do not import `ingot` from `swds`. Rebuild or adapt patterns in SWDS when you need a component for product or client delivery.

## Adding a component

1. Add `src/components/swds/<name>.tsx` (use `"use client"` when using state).
2. Register in `src/lib/admin/swds-catalog.ts`.
3. Wire preview in `src/components/admin/brand/swds-previews.tsx`.
4. Use `SwdsPreviewShell` (`data-system="loopo"`) in previews and in admin dashboards when you want Loopo tokens inside a card.

## Style rules

- Use `rounded-fu-*`, `border-fu-line`, `bg-fu-surface`, `text-fu-ink`, chart kit bar finish from `@/components/swds/chart-kit`.
- Chart colours: `var(--fu-accent)` (Loopo) or system accents (e.g. Auton `#2563eb` on `EventVolumeCard`).
- Keep props data-driven (`series`, `data`, `labels`) — no hard-coded production data in components.