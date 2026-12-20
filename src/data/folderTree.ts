export interface TreeNode {
  id: string;
  name: string;
  type: 'folder' | 'file';
  tag?: 'player' | 'developer' | 'admin' | 'server' | 'database' | 'shared';
  purpose: string;
  children?: TreeNode[];
}

export const MONOREPO_TREE: TreeNode[] = [
  {
    id: 'root',
    name: 'gamesworld/',
    type: 'folder',
    purpose: 'One single Git folder containing the entire platform so everything stays synced.',
    children: [
      {
        id: 'apps',
        name: 'apps/',
        type: 'folder',
        purpose: 'Holds the three separate React + Vite + Tailwind websites.',
        children: [
          {
            id: 'player-portal',
            name: 'player-portal/',
            type: 'folder',
            tag: 'player',
            purpose: 'Public site where players browse and play games (play.mysite.com).',
            children: [
              {
                id: 'pp-public',
                name: 'public/',
                type: 'folder',
                tag: 'player',
                purpose: 'Static files served as-is: manifest.json (PWA), sw.js (offline cache), robots.txt.',
              },
              {
                id: 'pp-api',
                name: 'src/api/',
                type: 'folder',
                tag: 'player',
                purpose: 'Small helper functions that send requests to the shared /server backend.',
              },
              {
                id: 'pp-components',
                name: 'src/components/',
                type: 'folder',
                tag: 'player',
                purpose: 'Reusable UI: Header, GameCard, SandboxedPlayer iframe, Ad slots, SearchBar, ThemeToggle.',
              },
              {
                id: 'pp-hooks',
                name: 'src/hooks/',
                type: 'folder',
                tag: 'player',
                purpose: 'Shared logic like useAuth, useTheme, and useGameBridge (postMessage listener for the SDK).',
              },
              {
                id: 'pp-pages',
                name: 'src/pages/',
                type: 'folder',
                tag: 'player',
                purpose: 'HomePage, CategoryPage, TagPage, SearchPage, GamePage, ProfilePage, LoginPage.',
              },
              {
                id: 'pp-config',
                name: 'index.html, package.json, vite.config.ts',
                type: 'file',
                tag: 'player',
                purpose: 'SEO meta tags, dependencies, and build config for the player site.',
              },
            ],
          },
          {
            id: 'developer-portal',
            name: 'developer-portal/',
            type: 'folder',
            tag: 'developer',
            purpose: 'Separate studio site where creators upload games and view revenue (dev.mysite.com).',
            children: [
              {
                id: 'dp-components',
                name: 'src/components/',
                type: 'folder',
                tag: 'developer',
                purpose: 'ZipDropzone uploader, image previewer, Recharts graphs, notification list.',
              },
              {
                id: 'dp-pages-auth',
                name: 'src/pages/AuthPage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: 'Developer sign-up, login, and email verification screen.',
              },
              {
                id: 'dp-pages-dash',
                name: 'src/pages/DashboardPage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: 'Plays, unique players, average play time, rating, revenue share, and country charts.',
              },
              {
                id: 'dp-pages-upload',
                name: 'src/pages/UploadGamePage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: 'Upload ZIP build, 512x512 thumbnail, cover image, screenshots, controls, and tags.',
              },
              {
                id: 'dp-pages-detail',
                name: 'src/pages/GameDetailPage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: 'Track status (draft, pending, rejected, live), upload new versions, and roll back.',
              },
              {
                id: 'dp-pages-earnings',
                name: 'src/pages/EarningsPage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: '70% creator revenue breakdown and payout request history.',
              },
              {
                id: 'dp-pages-sdk',
                name: 'src/pages/SdkDocsPage.tsx',
                type: 'file',
                tag: 'developer',
                purpose: 'Beginner-friendly copy-paste guide for integrating games-world-sdk.js (GamesWorld).',
              },
            ],
          },
          {
            id: 'admin-panel',
            name: 'admin-panel/',
            type: 'folder',
            tag: 'admin',
            purpose: 'Private site for you (the owner) to approve games, ban accounts, and manage ads (admin.mysite.com).',
            children: [
              {
                id: 'ap-review',
                name: 'src/pages/ReviewQueuePage.tsx',
                type: 'file',
                tag: 'admin',
                purpose: 'Preview pending HTML5 games in a sandbox before approving or rejecting with a reason.',
              },
              {
                id: 'ap-users',
                name: 'src/pages/UsersPage.tsx',
                type: 'file',
                tag: 'admin',
                purpose: 'Search players and developers, verify studios, or ban/unban abusive accounts.',
              },
              {
                id: 'ap-catalog',
                name: 'src/pages/CategoriesPage.tsx & FeaturedPage.tsx',
                type: 'file',
                tag: 'admin',
                purpose: 'Edit categories/tags and choose which games appear in the homepage featured slider.',
              },
              {
                id: 'ap-mod',
                name: 'src/pages/ModerationPage.tsx',
                type: 'file',
                tag: 'admin',
                purpose: 'Handle player reports and hide spam comments.',
              },
              {
                id: 'ap-money',
                name: 'src/pages/AdsRevenuePage.tsx & PayoutsPage.tsx',
                type: 'file',
                tag: 'admin',
                purpose: 'Configure AdSense/AdinPlay slots, revenue share %, and approve developer payouts.',
              },
            ],
          },
        ],
      },
      {
        id: 'server',
        name: 'server/',
        type: 'folder',
        tag: 'server',
        purpose: 'Single Node.js + Express (TypeScript) REST API used by all three websites.',
        children: [
          {
            id: 'srv-config',
            name: 'src/config/',
            type: 'folder',
            tag: 'server',
            purpose: 'env.ts (Zod validation), storage.ts (Cloudflare R2 / AWS S3), cors.ts (allowed domains).',
          },
          {
            id: 'srv-mw',
            name: 'src/middleware/',
            type: 'folder',
            tag: 'server',
            purpose: 'auth (httpOnly JWT), requireRole, rateLimit, csrf, validate (Zod), and errorHandler.',
          },
          {
            id: 'srv-modules',
            name: 'src/modules/',
            type: 'folder',
            tag: 'server',
            purpose: 'Feature folders: auth, games, developer, player, plays, sdk, ads, admin, notifications.',
          },
          {
            id: 'srv-services',
            name: 'src/services/',
            type: 'folder',
            tag: 'server',
            purpose: 'zipValidator (blocks unsafe files & checks index.html), fileUploader, emailService, tokenService.',
          },
          {
            id: 'srv-entry',
            name: 'src/app.ts & src/index.ts',
            type: 'file',
            tag: 'server',
            purpose: 'Sets up security headers (CSP, Helmet), wires every route, and starts the server.',
          },
        ],
      },
      {
        id: 'database',
        name: 'database/',
        type: 'folder',
        tag: 'database',
        purpose: 'Shared PostgreSQL database definition using Prisma ORM.',
        children: [
          {
            id: 'db-schema',
            name: 'prisma/schema.prisma',
            type: 'file',
            tag: 'database',
            purpose: 'Complete blueprint for all 25 models and 14 enums (upgraded in Step 0).',
          },
          {
            id: 'db-migrations',
            name: 'prisma/migrations/',
            type: 'folder',
            tag: 'database',
            purpose: 'History of SQL changes so you can safely update production without losing data.',
          },
          {
            id: 'db-seed',
            name: 'prisma/seed.ts',
            type: 'file',
            tag: 'database',
            purpose: 'Adds starter categories (Action, Puzzle, Racing) and your first admin user.',
          },
        ],
      },
      {
        id: 'packages',
        name: 'packages/',
        type: 'folder',
        tag: 'shared',
        purpose: 'Small reusable code shared across the server, portals, and uploaded games.',
        children: [
          {
            id: 'pkg-sdk',
            name: 'sdk/src/games-world-sdk.ts',
            type: 'file',
            tag: 'shared',
            purpose: 'Compiles to games-world-sdk.js exposing the global GamesWorld object.',
          },
          {
            id: 'pkg-shared',
            name: 'shared/src/',
            type: 'folder',
            tag: 'shared',
            purpose: 'Shared TypeScript types and upload limits (max ZIP size, allowed file extensions).',
          },
        ],
      },
      {
        id: 'docker',
        name: 'docker/ & docker-compose.yml',
        type: 'file',
        tag: 'shared',
        purpose: 'Starts PostgreSQL, the API, and all 3 portals on your computer with one command.',
      },
      {
        id: 'env',
        name: '.env.example',
        type: 'file',
        tag: 'shared',
        purpose: 'Safe list of required environment variables (never store real passwords in Git).',
      },
      {
        id: 'root-pkg',
        name: 'package.json',
        type: 'file',
        tag: 'shared',
        purpose: 'Root npm workspaces config that links apps/, server/, database/, and packages/ together.',
      },
    ],
  },
];

export const PLAIN_TREE_TEXT = `gamesworld/
├── apps/
│   ├── player-portal/          # Public site (play.mysite.com)
│   │   ├── public/             # manifest.json, sw.js, robots.txt
│   │   └── src/                # api/, components/, hooks/, pages/
│   ├── developer-portal/       # Creator studio (dev.mysite.com)
│   │   └── src/                # Auth, Dashboard, Upload, Versions, Earnings, SDK Docs
│   └── admin-panel/            # Owner panel (admin.mysite.com)
│       └── src/                # Review Queue, Users, Categories, Moderation, Ads, Payouts
├── server/                     # Single Node.js + Express API (@gamesworld/server)
│   ├── src/
│   │   ├── config/             # env, prisma, storage (R2/S3/MinIO), cors, logger
│   │   ├── utils/              # errors, crypto (AES-256-GCM), slug, cookies, pagination
│   │   ├── middleware/         # auth, requireRole, csrf, rateLimit, validate, errorHandler
│   │   ├── services/           # token, email, zipValidator, imageValidator, revenue, rollup
│   │   ├── modules/            # auth, games, player, plays, developer, sdk, ads, notifications, admin
│   │   ├── docs/               # OpenAPI / Swagger spec
│   │   ├── app.ts
│   │   └── index.ts
│   └── tests/                  # Vitest + Supertest suite
├── database/                   # Shared PostgreSQL + Prisma (@gamesworld/database)
│   ├── prisma/
│   │   ├── schema.prisma       # All 25 models + 14 enums
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/index.ts
│   └── package.json
├── packages/
│   └── sdk/                    # games-world-sdk.js (global GamesWorld)
├── docker/                     # Dockerfiles & nginx.conf
├── docs/                       # Blueprint & REST API docs
├── .env.example
├── docker-compose.yml
└── package.json`;

export const DOMAIN_ISOLATION = [
  {
    domain: 'play.mysite.com',
    app: 'Player Portal',
    role: 'Public website where players discover, favorite, comment on, and play games.',
  },
  {
    domain: 'dev.mysite.com',
    app: 'Developer Portal',
    role: 'Creator workspace for uploading ZIP builds, tracking stats, and requesting payouts.',
  },
  {
    domain: 'admin.mysite.com',
    app: 'Admin Panel',
    role: 'Private moderation desk for approving games, banning accounts, and setting ad slots.',
  },
  {
    domain: 'games.mysite.com',
    app: 'Game Files CDN (R2/S3)',
    role: 'Separate origin strictly for uploaded HTML5 games so game scripts can never steal login cookies.',
  },
];
