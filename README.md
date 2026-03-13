# Indoor Navigation Monorepo

## Quick Start

```bash
npm install
npm run dev
```

`npm run dev` runs Turbo in parallel and starts only workspaces that define a `dev` script.

Current behavior:

- `apps/web` runs `vite`
- `apps/backend` runs `node --watch dist/index.js`
- `apps/mobile`, `packages/map-types`, and `packages/algorithms` do not run under root `dev` because they do not define a `dev` script