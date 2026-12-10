# Ingot UI (Loopo) in Stackwise

We vendor the **Loopo** design system from [Ingot UI](https://ingotui.com) (MIT, commercial use allowed). Components are plain React 19 + Tailwind v4 files you own — same source as **Copy React** on ingotui.com.

## Locations

| Path | Purpose |
|------|---------|
| `src/components/ingot/` | Component source (from CLI) |
| `src/styles/ingot/` | `theme.css` + `loopo.css` tokens (`--fu-*`) |
| `/admin/brand/components` | Gallery with live previews + copy |

Global CSS imports in `src/styles/globals.css`:

```css
@import "./ingot/theme.css";
@import "./ingot/loopo.css";
```

Previews use `data-system="loopo"` so Loopo tokens apply without replacing admin `--admin-*` shell tokens.

## Add or update components

```bash
npm run ingot:init          # first time only (tokens + cx + icons)
npm run ingot:add -- kpi-card dialog capsule-bars
npx ingotui list            # all free Loopo slugs
```

`scripts/ingotui-sync.mjs` runs the CLI and moves files from `./components/ingot` into `src/components/ingot`.

Dependency: `@base-ui/react` (select, tabs, dialog, menu).

## Pro components

Free gallery covers Loopo. **Pro** systems from ingotui.com need a paid plan to copy; once added to the repo they appear in the gallery automatically.

## Licence

Loopo: MIT per [Ingot UI docs](https://ingotui.com/docs). Do not redistribute the library as a competing UI kit.