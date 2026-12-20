# Stage 1 — Games World Monorepo Folder Structure

Every app lives inside one single Git repository (a **monorepo**). That makes it much easier to manage from a phone because all code, database rules, and shared types stay in one place.

```text
gamesworld/
├── apps/
│   ├── player-portal/                  # Public site (play.mysite.com)
│   │   ├── public/
│   │   │   ├── manifest.json           # PWA app name, icons & theme
│   │   │   ├── sw.js                   # Service worker for fast repeat loads
│   │   │   └── robots.txt              # Tells Google which pages to index
│   │   ├── src/
│   │   │   ├── api/                    # Fetch wrappers to talk to /server
│   │   │   ├── components/
│   │   │   │   ├── layout/             # Header, Footer, MobileDrawer
│   │   │   │   ├── game/               # GameCard, GameRow, SandboxedPlayer
│   │   │   │   ├── ads/                # BannerAd, SidebarAd, PreRollSlot
│   │   │   │   └── common/             # SearchBar, ThemeToggle, Skeleton
│   │   │   ├── hooks/                  # useAuth, useTheme, useGameBridge
│   │   │   ├── pages/
│   │   │   │   ├── HomePage.tsx
│   │   │   │   ├── CategoryPage.tsx
│   │   │   │   ├── TagPage.tsx
│   │   │   │   ├── SearchPage.tsx
│   │   │   │   ├── GamePage.tsx
│   │   │   │   ├── ProfilePage.tsx     # Favorites & play history
│   │   │   │   └── LoginPage.tsx
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json                # @gamesworld/player-portal
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   ├── developer-portal/               # Studio site (dev.mysite.com)
│   │   ├── src/
│   │   │   ├── api/
│   │   │   ├── components/
│   │   │   │   ├── layout/             # Sidebar, TopBar, NotificationBell
│   │   │   │   ├── upload/             # ZipDropzone, ImageCropper, MetaForm
│   │   │   │   └── charts/             # PlaysChart, CountryChart, RevenueChart
│   │   │   ├── pages/
│   │   │   │   ├── AuthPage.tsx        # Register, login, verify email
│   │   │   │   ├── DashboardPage.tsx   # Stats + Recharts graphs
│   │   │   │   ├── GamesListPage.tsx   # Draft / Pending / Live status
│   │   │   │   ├── UploadGamePage.tsx  # ZIP + thumbnail + screenshots
│   │   │   │   ├── GameDetailPage.tsx  # Edit game, upload new version, rollback
│   │   │   │   ├── EarningsPage.tsx    # 70% share + payout requests
│   │   │   │   ├── ProfilePage.tsx     # Studio info & encrypted payout method
│   │   │   │   └── SdkDocsPage.tsx     # Copy-paste guide for games-world-sdk.js
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json                # @gamesworld/developer-portal
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   │
│   └── admin-panel/                    # Owner control room (admin.mysite.com)
│       ├── src/
│       │   ├── api/
│       │   ├── components/
│       │   │   ├── layout/
│       │   │   └── review/             # LiveSandboxPreview, RejectModal
│       │   ├── pages/
│       │   │   ├── AdminLoginPage.tsx
│       │   │   ├── OverviewPage.tsx    # Site-wide analytics
│       │   │   ├── ReviewQueuePage.tsx # Preview, approve or reject games
│       │   │   ├── UsersPage.tsx       # Players, developers, ban/unban
│       │   │   ├── CategoriesPage.tsx  # Categories & tags CRUD
│       │   │   ├── FeaturedPage.tsx    # Pin games to homepage
│       │   │   ├── ModerationPage.tsx  # Reports & comments queue
│       │   │   ├── AdsRevenuePage.tsx  # Ad slots & global revenue split
│       │   │   ├── PayoutsPage.tsx     # Approve & mark developer payouts paid
│       │   │   └── AuditLogsPage.tsx   # Every admin action logged
│       │   ├── App.tsx
│       │   ├── index.css
│       │   └── main.tsx
│       ├── index.html
│       ├── package.json                # @gamesworld/admin-panel
│       ├── tsconfig.json
│       └── vite.config.ts
│
├── server/                             # Single Node.js + Express API (@gamesworld/server)
│   ├── src/
│   │   ├── config/                     # env, prisma, storage (R2/S3/MinIO), cors, logger
│   │   ├── utils/                      # errors, crypto (AES-256-GCM), slug, cookies, pagination
│   │   ├── middleware/                 # auth, requireRole, csrf, rateLimit, validate, errorHandler
│   │   ├── services/                   # token, email, zipValidator, imageValidator, revenue, rollup, targetVerifier, audit, notification
│   │   ├── modules/                    # auth, games, player, plays, developer, sdk, ads, notifications, admin
│   │   ├── docs/                       # OpenAPI / Swagger spec
│   │   ├── app.ts                      # Express setup (Helmet, CSP, CORS, routes)
│   │   └── index.ts                    # Server entry point + cron scheduler
│   ├── tests/                          # Vitest + Supertest (auth, upload, workflow, revenue)
│   ├── package.json
│   └── tsconfig.json
│
├── database/                           # Shared PostgreSQL schema & migrations (@gamesworld/database)
│   ├── prisma/
│   │   ├── schema.prisma               # All 25 models + 14 enums
│   │   ├── migrations/
│   │   │   ├── migration_lock.toml
│   │   │   └── 20261220000000_init/
│   │   │       └── migration.sql
│   │   └── seed.ts                     # Categories, tags, admin, developer, 3 sample games, ads, settings
│   ├── src/index.ts
│   ├── package.json
│   └── README.md
│
├── packages/
│   └── sdk/                            # games-world-sdk.js + GamesWorld global object
│       ├── src/games-world-sdk.ts
│       ├── dist/games-world-sdk.js
│       └── package.json
│
├── docker/
│   ├── Dockerfile.server
│   ├── Dockerfile.portal
│   └── nginx.conf
│
├── docs/
│   ├── stage-1-folder-structure.md
│   └── api-reference.md
│
├── .env.example
├── docker-compose.yml
└── package.json
```

## Why 4 separate domains matter

| Site | Example Domain | Purpose |
| --- | --- | --- |
| Player Portal | `play.mysite.com` | Public catalog and player accounts |
| Developer Portal | `dev.mysite.com` | Game upload and studio dashboard |
| Admin Panel | `admin.mysite.com` | Moderation, ads, payouts, and revenue settings |
| Game Files CDN | `games.mysite.com` | **Separate origin** so uploaded HTML5 games can NEVER read your login cookies or hijack user accounts |
