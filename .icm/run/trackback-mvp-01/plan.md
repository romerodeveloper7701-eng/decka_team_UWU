# Gate A & Gate B Plan — Trackback Sound Monorepo MVP

- **Run ID:** `trackback-mvp-01`
- **Tier:** `T3` (Large — full monorepo MVP scaffold + 4 desktop & 3 mobile Figma screens + design system)
- **Profile:** `personal-profile`
- **Workspace:** `/home/sebastian/Documents/programming/Self-projects/UwU`

## Approved Scope & Decisions (Human Principal)
1. **Desktop Navigation:** Faithful to original Figma design frames (`APP_HOME`, `APP_PROFILE`, `APP_COMUNITY`, `APP_HIGHLIGHTS`) — centered top header (`Trackback Sound` + right-aligned profile avatar) + centered horizontal pill navbar (`+ Post`, `Home`, `Comunity`, `Highlights`, `News`). Mobile (`<md`) uses top bar (lightning logo left, avatar right) + fixed 5-icon bottom bar matching `MB_Home`, `MB_Community`, `MB_Profile`.
2. **Monorepo Architecture:** Full monorepo with:
   - `apps/web`: React 19 + TypeScript + Vite + Tailwind CSS v4 (complete interactive visual MVP with mock state/data).
   - `apps/api`: NestJS 11 + TypeScript + TypeORM/PostgreSQL skeleton (health endpoint + domain module stubs ready for Phase 2 business logic).
   - `docker-compose.yml`: PostgreSQL 16 local development database.
3. **Figma Assets:** Extract real images and exact SVGs/CSS tokens from Figma into `apps/web/public/assets/`.
4. **Approval Scope (`approval_scope`):**
   - `exact_operation`: Create project manifests (`package.json` at root, `apps/web/package.json`, `apps/api/package.json`).
   - `target_resource`: `/home/sebastian/Documents/programming/Self-projects/UwU/package.json`, `apps/web/package.json`, `apps/api/package.json`.
   - `parameters`: React + Vite + Tailwind CSS v4 + NestJS + PostgreSQL monorepo skeleton.
   - `scope`: `trackback-mvp-01`
   - `requester`: `orchestrator`
   - `validity`: Single-task (`trackback-mvp-01`), executed at human-interactive orchestrator point.
   - **Note on `EXTERNAL` network installs:** Delegated subagents MUST NOT execute `npm install` against remote registries. Local dependency installation is either performed by the user on launch or explicitly authorized separately.

## Interface Contract (Frozen for Slice Implementation)
- **Routes in `apps/web`:**
  - `/` (`Home`) — Feed (`WawasSimp69`, `Rolling Stone` with `New Notice` badge), vertical action rail (`Charge`, `Comment`, `Bookmark`, `Share`), interactive comment drawer/panel, `+ Post` modal composer.
  - `/news` (`News`) — Filtered news feed view featuring `New Notice` articles & composer support.
  - `/profile` (`Profile`) — Avatar, `@WawasSimp69_TopSex`, `Top Genders`, `Top Artists`, bio, `Top Songs` & `Top Albums` (2-column desktop / 3-column mobile) + `Ver Mas` expand toggle, `Posts` feed.
  - `/community` (`Comunity`) — Search input + sub-tabs `Comunity Artists` (`Your Contacts`, `Hit like U`, `PAQUETE PEPEVASOS` banner, `Community contributions`) and `Sound Market` (4 product shelves: `Items u could like`, `Cause U Like This Songs`, `Popular Items`, `The newest`).
  - `/community/product/:id` (`Product Detail`) — Gallery + thumbnails, title, price, interactive size selector (`CH`, `L`, `XL`, `XXL`), `Buy` CTA with feedback modal/toast, description, `U May Also Like` 4-card grid.
  - `/highlights` (`Highlights`) — Search input + sub-tabs `Album Of The Year` (glowing featured hero album + 4x2 grid with dual percentage bars) and `Genius` (vertical song rows + banner).
  - `/highlights/lyrics/:id` (`Lyric Detail`) — Red-to-dark gradient header card + lyrics body (`Desktop - 3`).
- **API Skeleton in `apps/api`:**
  - Port `3001` (CORS enabled for `http://localhost:5173`).
  - Global prefix `/api`.
  - Endpoints: `GET /api/health` plus stub controllers/services for `posts`, `profile`, `community`, `market`, `highlights` mirroring the exact frontend TypeScript data models.
  - PostgreSQL config via `DATABASE_URL` / `DB_*` env vars (`.env.example` only — never commit real secrets).

## Work Decomposition (Sequential `shared-exclusive` Mode)
1. **Task 1 (`browser` — `inherited-read-only`):** Extract SVG icons, `index.css` tokens, and high-res zoomed screenshots from Figma into `.figma_inspection/assets_zoom/`.
2. **Orchestrator (`human-interactive`):** Author directly-approved `package.json` manifests (root, `apps/web`, `apps/api`).
3. **Task 2 (`software-engineer` — `shared-exclusive`):**
   - Crop/extract real local `.png` and `.svg` assets into `apps/web/public/assets/` from `.figma_inspection/` and extracted SVGs.
   - Implement `apps/web` (Vite + React + Tailwind v4 + all Figma desktop & mobile screens + components + mock data + accessible interactive states).
   - Implement `apps/api` (NestJS 11 + TypeORM/PostgreSQL skeleton + module stubs + `.env.example`), `docker-compose.yml`, `.gitignore`, and root `README.md`.
   - `write_set`: `apps/web/index.html`, `apps/web/vite.config.ts`, `apps/web/tsconfig*.json`, `apps/web/public/**`, `apps/web/src/**`, `apps/api/nest-cli.json`, `apps/api/tsconfig*.json`, `apps/api/.env.example`, `apps/api/src/**`, `docker-compose.yml`, `.gitignore`, `README.md`.
   - `excluded_paths`: `package.json`, `apps/web/package.json`, `apps/api/package.json`, `package-lock.json`, `.env`, `.icm/**`, `.figma_inspection/**`.
4. **Gate D (`independent-validator` + `security-analyst` — `inherited-read-only`, fresh context):**
   - `independent-validator`: Audit `write_set` compliance, inspect all source files & assets, verify static consistency, accessibility, Figma parity, and evidence freshness.
   - `security-analyst`: Mandatory Gate D security trigger (manifests `package.json` authored + backend API/DB skeleton + Docker config) — check dependencies, secrets hygiene, CORS/input validation, XSS/injection vectors, and Docker security defaults.
5. **Gate E (`orchestrator`):** Synthesize verified results, exact evidence records (all 6 canonical fields), and local deployment steps for the user.
