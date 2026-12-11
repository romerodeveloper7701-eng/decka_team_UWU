# Trackback Sound

MVP de plataforma social, editorial y marketplace musical (feed comunitario, noticias, perfil sonoro, *Sound Market* y rankings/letras).

- **Estado actual:** UI completa e interactiva con estado local en memoria + esqueleto REST en NestJS alineado al mismo contrato de tipos, listo para conectar persistencia en PostgreSQL.
- **Stack:** `React 19` · `Vite 6` · `Tailwind CSS v4` · `React Router 7` · `NestJS 11` · `TypeORM` · `PostgreSQL 16` (`npm workspaces`, Node `>= 20`).

---

## Cómo correrlo en local

### 1. Frontend (MVP visual — `http://localhost:5173`)
No requiere base de datos ni backend encendido:

```bash
npm install
npm run dev:web
```

### 2. Backend + PostgreSQL (opcional — `http://127.0.0.1:3001/api`)
La API arranca en modo mock (`DB_ENABLED=false`) por defecto. Para levantar también PostgreSQL 16 en `127.0.0.1:5432`:

```bash
cp apps/api/.env.example apps/api/.env
npm run db:up
npm run dev:api
```

> Para conectar TypeORM a PostgreSQL, cambia `DB_ENABLED=true` en `apps/api/.env` (soporta `DATABASE_URL` o variables `DB_*`; `DB_SYNCHRONIZE=false` por defecto).  
> El dev server de Vite ya proxyea `/api` hacia `http://localhost:3001`.

### Scripts raíz
`dev:web` · `dev:api` · `build` (`build:web` / `build:api`) · `typecheck` (`typecheck:web` / `typecheck:api`) · `db:up` · `db:down`

---

## Estructura del monorepo

```text
.
├── apps/
│   ├── web/
│   │   ├── public/assets/       # 46 PNGs locales extraídos de Figma
│   │   └── src/
│   │       ├── App.tsx          # Router principal (7 rutas desktop/móvil)
│   │       ├── context/         # Estado global React (TrackbackContext)
│   │       ├── pages/           # Home, News, Profile, Community, ProductDetail, Highlights, LyricDetail
│   │       ├── components/      # Layout, PostCard, CreatePostModal, ProductCard, Icons, etc.
│   │       ├── data/            # Seed mock tipado (mockData.ts)
│   │       ├── types/           # Contratos TS compartidos en UI (trackback.ts)
│   │       └── utils/           # Sanitización de URLs de imagen (sanitizeImageSrc.ts)
│   └── api/
│       ├── .env.example         # Plantilla de entorno local
│       └── src/
│           ├── main.ts          # Prefijo /api, CORS loopback, ValidationPipe estricto
│           ├── app.module.ts    # Configuración global + módulos de dominio
│           ├── database/        # DatabaseModule async (TypeORM condicional + DATABASE_URL/DB_*)
│           ├── health/          # GET /api/health
│           ├── posts/           # GET/POST /api/posts + DTO + PostEntity TypeORM
│           ├── profile/         # GET /api/profile
│           ├── community/       # GET /api/community (?q=)
│           ├── market/          # GET /api/market/products(/:id)
│           └── highlights/      # GET /api/highlights/albums & /lyrics(/:id)
├── docker-compose.yml           # PostgreSQL 16-alpine (127.0.0.1:5432, volumen trackback_pgdata)
└── package.json                 # npm workspaces ("apps/*")
```

---

## Rutas UI y API

- **Frontend (`apps/web`):** `/` (Home), `/news`, `/profile`, `/community` (`Comunity Artists` / `Sound Market`), `/community/product/:id`, `/highlights` (`Album Of The Year` / `Genius`), `/highlights/lyrics/:id`.
- **API (`apps/api`, prefijo `/api`):** `GET /health`, `GET|POST /posts`, `GET /profile`, `GET /community`, `GET /market/products`, `GET /market/products/:id`, `GET /highlights/albums`, `GET /highlights/lyrics`, `GET /highlights/lyrics/:id`.

---

## Siguiente fase (lógica y producción)
1. Sustituir los datos en memoria de `apps/api/src/*/*.service.ts` por repositorios TypeORM y migraciones versionadas.
2. Añadir autenticación/autorización, `@nestjs/throttler` y `helmet` en `apps/api`.
3. Conectar las acciones de `TrackbackContext` en `apps/web` contra `/api`.
