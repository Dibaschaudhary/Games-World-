# Database Package (`@gamesworld/database`)

This folder holds the **single shared PostgreSQL database schema** used by all Games World apps:

- **Player Portal** (`play.mysite.com`)
- **Developer Portal** (`dev.mysite.com`)
- **Admin Panel** (`admin.mysite.com`)
- **Backend API** (`api.mysite.com`)

**Totals:** 25 models and 14 enums.

## Quick Commands (Phone-Friendly)

Run these from inside `/database` after PostgreSQL is running (see Docker Compose in Stage 8 or your local Postgres):

```bash
# 1. Check that schema.prisma has zero errors
npm run db:validate

# 2. Generate the TypeScript Prisma Client
npm run db:generate

# 3. Run the initial migration to create all 25 tables
npm run db:migrate -- --name init

# 4. Seed starter categories, tags, admin, developer, 3 games, ad slots, and settings
npm run db:seed

# 5. Open a visual table viewer in your browser
npm run db:studio
```

## For production deployments

```bash
npm run db:migrate:deploy
npm run db:seed
```

## Key Design Decisions

1. **Money is stored in integer cents (`BigInt` for lifetime/daily totals)** so revenue splitting (`70%` developer / `30%` platform) never hits decimal rounding bugs or 32-bit overflow.
2. **One source of truth for live builds**: `Game.activeVersionId` points directly to the active `GameVersion` row (we removed the duplicate `GameVersion.isActive` column so two builds can never accidentally both be marked active).
3. **Encrypted payout details**: `DeveloperProfile.payoutDetails` stores AES-256-GCM encrypted ciphertext created by `@gamesworld/server` before saving.
4. **Daily roll-up tables**: `DailyGameStats` and `DailyDeveloperEarnings` power fast Recharts analytics without scanning millions of raw `Play` rows.
5. **Per-game SDK tokens**: `Game.sdkTokenHash` stores a SHA-256 hash of each game's `GamesWorld` SDK key for cloud saves and leaderboards.
6. **Verified polymorphic reports**: `Report.targetId` has no database foreign key, so the API explicitly checks that the target `Game`, `Comment`, or `User` exists before inserting a report.
