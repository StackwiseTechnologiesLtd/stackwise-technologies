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

**Same source as “Copy React” on ingotui.com (free Loopo):**

```bash
npm run ingot:pull          # fetch https://ingotui.com/r/index.json + all free files
```

Or via CLI:

```bash
npm run ingot:init          # first time only (tokens + cx + icons)
npm run ingot:add -- kpi-card dialog capsule-bars
npx ingotui list            # all free Loopo slugs
```

`scripts/ingotui-sync.mjs` runs the CLI and moves files from `./components/ingot` into `src/components/ingot`.

### Pro components (Auton, Montra, Spendix, …)

Most gallery items are **Pro**. Public `https://ingotui.com/r/{slug}.json` only covers **free Loopo** — Pro slugs (e.g. `auton-event-volume-16940625`) 404 there, but **Copy React** on ingotui.com still works when you are logged in: it uses the same **MCP** backend as `get_component_code`, not the public registry.

Ways to vendor Pro source in this repo:

1. **Browser:** hover the card → **Copy React** → paste into `src/components/ingot/`.
2. **MCP pull (recommended for teams):** create an API key at [ingotui.com/account](https://ingotui.com/account), then:

   ```bash
   INGOT_API_KEY=fu_… npm run ingot:pull:mcp -- auton-event-volume-16940625
   ```

   Files land under `src/components/ingot/` and the slug is added to `ingot-component-extra.ts` for `/admin/brand/components`.

Dependency: `@base-ui/react` (select, tabs, dialog, menu).

## Pro components

Once Pro files are in `src/components/ingot/`, they appear in `/admin/brand/components` via `ingot-component-extra.ts` (MCP pull) or any manual add with a matching catalog entry.

## Licence

Loopo: MIT per [Ingot UI docs](https://ingotui.com/docs). Do not redistribute the library as a competing UI kit.