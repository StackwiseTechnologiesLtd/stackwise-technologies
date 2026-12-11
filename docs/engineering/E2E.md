# End-to-end tests (Playwright)

## Commands

```bash
npm run build                    # required before e2e (production server)
npm run test:e2e:install         # once per machine / CI
npm run test:e2e                 # Playwright on http://127.0.0.1:3099
```

Vitest unit/integration tests: `npm test` (includes growth bridge, company pulse, Marc intents, promote + outreach chain mocks).

Autonomy API suite (`e2e/autonomy-api.spec.ts`) covers pulse, integrations, Marc intents (work plan, triage, promote batch, promote-and-draft `follow`, Instagram status).

## Environment

| Variable | Purpose |
| -------- | ------- |
| `ADMIN_SESSION_SECRET` | Signs `sw_admin_session` cookie (default: local dev secret in e2e) |
| `DATABASE_URL` | When set, runs full autonomy API + admin home pulse specs |
| `E2E_PORT` | Server port (default `3099`) |

Without `DATABASE_URL`, specs tagged with `test.skip(!hasE2eDatabase())` are skipped; auth guard tests still run.

Optional browser UI check (client-rendered Marc home):

```bash
npm run test:e2e:install
E2E_BROWSER=1 npm run test:e2e -- e2e/admin-home-ui.spec.ts
```

## CI

The `e2e` job runs after `ci` (lint, unit tests, build). Add repository secret `DATABASE_URL` (Neon) for full coverage on GitHub Actions.