# Tor Monorepo — Project Context for AI Agents

## Overview
Nx monorepo — multi-application platform with a shared Express backend and multiple Next.js frontends.

## Tech Stack
- **Monorepo**: Nx `^22` with npm workspaces
- **Backend**: Express + TypeScript + Mongoose (MongoDB) + JWT auth (`apps/backend`)
- **Frontends**: Next.js 16 + React 19 + Tailwind CSS
  - `apps/web` — main web app
  - `apps/admin` — admin panel
  - `apps/super-admin` — super admin panel
  - `apps/public` — public-facing site
- **Shared**: `libs/shared/` and `apps/shared/` for cross-app utilities and types
- **Language**: TypeScript `^5.3` throughout

## Project Structure
```
tor/
├── apps/
│   ├── backend/src/
│   │   ├── db/          # Mongoose connection
│   │   ├── middleware/  # Express middleware (auth, etc.)
│   │   ├── models/      # Mongoose models
│   │   ├── routes/      # Express route handlers
│   │   └── main.ts      # Entry point
│   ├── web/             # Next.js main app
│   ├── admin/           # Next.js admin app
│   ├── super-admin/     # Next.js super-admin app
│   ├── public/          # Next.js public app
│   └── shared/          # Shared app-level code
├── libs/shared/         # Shared library (types, utils)
├── nx.json
├── tsconfig.base.json
└── package.json
```

## Development Commands
```bash
npm run backend        # Start Express backend (ts-node)
npm run web            # Start main Next.js app
npm run admin          # Start admin app
npm run super-admin    # Start super-admin app
npm run public         # Start public app
npm run dev            # Start backend + web concurrently
npm run build          # Build all apps
npm run dep-graph      # Visualize Nx dependency graph
```

## Architecture Notes
- Backend uses CommonJS module format (`ts-node -O '{"module":"commonjs"}'`)
- Auth: JWT (`jsonwebtoken`) + `bcryptjs` for password hashing
- Database: MongoDB via Mongoose
- Cross-app path aliases configured in `tsconfig.base.json`
- Each frontend app has its own `package.json` and build config

## Coding Standards
- TypeScript strict mode — avoid `any`
- Backend: route handlers in `apps/backend/src/routes/`, models in `apps/backend/src/models/`
- Keep shared types in `libs/shared/` so all apps can import them
- No hardcoded credentials — use environment variables via `dotenv`
- Follow existing file/folder naming conventions (camelCase for files)

## Testing
- Jest configured per-app via Nx
- Run tests: `cd apps/<app> && npx jest` (or via Nx: `npx nx test <app>`)

## Git Workflow
- Feature branches from `main`
- Commit messages: conventional prefix (feat:, fix:, chore:, refactor:)
- No ticket prefix unless branch name contains one
