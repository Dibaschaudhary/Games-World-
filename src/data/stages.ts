export type StageStatus = 'completed' | 'next' | 'upcoming';

export interface BuildStage {
  number: number;
  title: string;
  shortDesc: string;
  status: StageStatus;
}

export const BUILD_STAGES: BuildStage[] = [
  {
    number: 1,
    title: 'Folder structure',
    shortDesc: 'One monorepo holding all 3 portals, shared API, database, SDK, and Docker setup.',
    status: 'completed',
  },
  {
    number: 2,
    title: 'Prisma database schema',
    shortDesc: '25 PostgreSQL models and 14 enums shared by players, developers, and admins.',
    status: 'completed',
  },
  {
    number: 3,
    title: 'Backend API (@gamesworld/server)',
    shortDesc: 'Argon2 auth, CSRF, encrypted payoutDetails, ZIP/sharp uploads, revenue split, roll-ups, SDK, Swagger, and Vitest tests.',
    status: 'completed',
  },
  {
    number: 4,
    title: 'Player portal (@gamesworld/player-portal)',
    shortDesc: 'Homepage rows, search autocomplete, filters, sandboxed game player, favorites, comments, PWA, SEO, and legal pages.',
    status: 'completed',
  },
  {
    number: 5,
    title: 'Developer portal (@gamesworld/developer-portal)',
    shortDesc: 'Game uploader with 512x512 cropper, version rollback, Recharts analytics, 70/30 earnings, encrypted payouts, and GamesWorld SDK docs.',
    status: 'completed',
  },
  {
    number: 6,
    title: 'Admin panel (@gamesworld/admin-panel)',
    shortDesc: 'Review queue with sandboxed preview, approve/reject reasons, user bans, reports, comments, ad slots, payouts, settings, and audit logs.',
    status: 'completed',
  },
  {
    number: 7,
    title: 'JavaScript game SDK (@gamesworld/sdk)',
    shortDesc: 'Zero-dependency games-world-sdk.js exposing global GamesWorld, TypeScript typings, and playable Pulse Catcher demo.',
    status: 'completed',
  },
  {
    number: 8,
    title: 'Docker Compose & .env',
    shortDesc: 'Postgres, MinIO + bucket init, Mailpit, API, and 3 portals with Dockerfiles, Nginx configs, and unified .env.docker.example.',
    status: 'completed',
  },
  {
    number: 9,
    title: 'Deployment guide',
    shortDesc: 'VPS + Docker + Nginx + SSL and Vercel + Railway + Cloudflare R2 with vercel.json SPA configs.',
    status: 'completed',
  },
  {
    number: 10,
    title: 'Testing, security & roadmap',
    shortDesc: 'End-to-end flow check, security & performance checklists, legal readiness, future roadmap, and final status table.',
    status: 'completed',
  },
];
