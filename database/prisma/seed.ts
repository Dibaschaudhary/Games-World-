import crypto from 'node:crypto';
import argon2 from 'argon2';
import {
  AdSlotPlacement,
  GameOrientation,
  GameStatus,
  PrismaClient,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Action', slug: 'action', description: 'Fast-paced reflex and combat browser games.', iconName: 'Swords', sortOrder: 1 },
  { name: 'Racing', slug: 'racing', description: 'Drifting, street sprints, and time-trial tracks.', iconName: 'Car', sortOrder: 2 },
  { name: 'Puzzle', slug: 'puzzle', description: 'Logic, match, and spatial thinking games.', iconName: 'Puzzle', sortOrder: 3 },
  { name: 'Arcade', slug: 'arcade', description: 'Instant high-score classics built for quick sessions.', iconName: 'Gamepad2', sortOrder: 4 },
  { name: 'Sports', slug: 'sports', description: 'Soccer, basketball, and competitive athletics.', iconName: 'Trophy', sortOrder: 5 },
  { name: 'Strategy', slug: 'strategy', description: 'Tower defense, resource building, and tactics.', iconName: 'ChessKnight', sortOrder: 6 },
  { name: 'Multiplayer', slug: 'multiplayer', description: 'Live rooms and competitive head-to-head play.', iconName: 'Users', sortOrder: 7 },
  { name: 'Casual', slug: 'casual', description: 'Relaxing one-tap games for desktop and mobile.', iconName: 'Smile', sortOrder: 8 },
];

const TAGS = [
  { name: '2D', slug: '2d' },
  { name: '3D', slug: '3d' },
  { name: 'Mobile Friendly', slug: 'mobile-friendly' },
  { name: 'High Score', slug: 'high-score' },
  { name: 'Drifting', slug: 'drifting' },
  { name: 'Platformer', slug: 'platformer' },
  { name: 'Endless Runner', slug: 'endless-runner' },
  { name: 'Logic', slug: 'logic' },
  { name: 'Co-op', slug: 'co-op' },
  { name: 'Retro', slug: 'retro' },
  { name: 'Single Player', slug: 'single-player' },
  { name: 'Physics', slug: 'physics' },
];

const AD_SLOTS = [
  {
    name: 'homepage_top_banner',
    placement: AdSlotPlacement.HOMEPAGE_BANNER,
    provider: 'adsense',
    adUnitCode: '<!-- Configure Google AdSense or AdinPlay unit ID in Admin Panel -->',
    width: 728,
    height: 90,
    isEnabled: true,
    cpmCents: 220,
  },
  {
    name: 'game_sidebar_rect',
    placement: AdSlotPlacement.GAME_SIDEBAR,
    provider: 'adsense',
    adUnitCode: '<!-- Configure 300x250 sidebar ad unit in Admin Panel -->',
    width: 300,
    height: 250,
    isEnabled: true,
    cpmCents: 310,
  },
  {
    name: 'game_bottom_banner',
    placement: AdSlotPlacement.GAME_BOTTOM_BANNER,
    provider: 'adsense',
    adUnitCode: '<!-- Configure bottom banner ad unit in Admin Panel -->',
    width: 728,
    height: 90,
    isEnabled: true,
    cpmCents: 180,
  },
  {
    name: 'game_preroll_video',
    placement: AdSlotPlacement.PRE_ROLL,
    provider: 'adinplay',
    adUnitCode: '<!-- Configure pre-roll video placement ID in Admin Panel -->',
    width: 640,
    height: 360,
    isEnabled: true,
    cpmCents: 540,
  },
];

const PLATFORM_SETTINGS = [
  {
    key: 'default_revenue_share_percent',
    value: 70,
    description: 'Default percentage of gross ad revenue credited to developers.',
  },
  {
    key: 'min_payout_cents',
    value: 5000,
    description: 'Minimum available balance required before a developer can request a payout ($50.00).',
  },
  {
    key: 'max_zip_upload_bytes',
    value: 52428800,
    description: 'Maximum uploaded ZIP archive size in bytes (50 MB).',
  },
  {
    key: 'max_uncompressed_bytes',
    value: 157286400,
    description: 'Maximum total uncompressed game size in bytes (150 MB).',
  },
  {
    key: 'max_zip_file_count',
    value: 500,
    description: 'Maximum number of files allowed inside a single game ZIP archive.',
  },
  {
    key: 'site_name',
    value: 'Games World',
    description: 'Public brand name displayed in headers, emails, and metadata.',
  },
];

async function main() {
  const cdnBase = (process.env.GAMESWORLD_CDN_URL || 'http://localhost:9000/gamesworld-games').replace(/\/+$/, '');
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@gamesworld.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe_Admin123!';
  const devEmail = process.env.SEED_DEV_EMAIL || 'studio@gamesworld.local';
  const devPassword = process.env.SEED_DEV_PASSWORD || 'ChangeMe_Dev123!';

  console.log('Seeding Games World database...');

  // 1. Categories
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        iconName: cat.iconName,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 2. Tags
  const tagMap = new Map<string, string>();
  for (const tag of TAGS) {
    const record = await prisma.tag.upsert({
      where: { slug: tag.slug },
      update: { name: tag.name },
      create: tag,
    });
    tagMap.set(tag.slug, record.id);
  }

  // 3. Admin user
  const adminHash = await argon2.hash(adminPassword, { type: argon2.argon2id });
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: UserRole.ADMIN, emailVerified: true },
    create: {
      email: adminEmail,
      username: 'gamesworld_admin',
      displayName: 'Games World Admin',
      passwordHash: adminHash,
      role: UserRole.ADMIN,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      country: 'US',
    },
  });

  // 4. Sample Developer + Studio Profile
  const devHash = await argon2.hash(devPassword, { type: argon2.argon2id });
  const devUser = await prisma.user.upsert({
    where: { email: devEmail },
    update: { role: UserRole.DEVELOPER, emailVerified: true },
    create: {
      email: devEmail,
      username: 'sunbeam_studio',
      displayName: 'Sunbeam Interactive',
      passwordHash: devHash,
      role: UserRole.DEVELOPER,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      country: 'US',
    },
  });

  await prisma.developerProfile.upsert({
    where: { userId: devUser.id },
    update: { isVerified: true, revenueSharePercent: 70 },
    create: {
      userId: devUser.id,
      studioName: 'Sunbeam Interactive',
      studioSlug: 'sunbeam-interactive',
      bio: 'Independent browser game studio crafting fast, mobile-friendly HTML5 arcade titles for Games World.',
      websiteUrl: 'https://gamesworld.local',
      supportEmail: devEmail,
      revenueSharePercent: 70,
      isVerified: true,
    },
  });

  // 5. Three approved sample games with active GameVersion rows
  const sampleGames = [
    {
      title: 'Skyline Drift',
      slug: 'skyline-drift',
      categorySlug: 'racing',
      shortDescription: 'Master tight rooftop hairpins and beat your best lap time.',
      description:
        'Skyline Drift puts you behind the wheel on sunlit rooftop circuits. Chain clean drifts around sharp corners to build your boost meter and climb the Games World leaderboard.',
      controlsText: 'Arrow keys or A/D to steer, W to accelerate, Space to handbrake drift. Touch buttons supported on mobile.',
      width: 1280,
      height: 720,
      orientation: GameOrientation.LANDSCAPE,
      mobileSupported: true,
      multiplayer: false,
      isFeatured: true,
      featuredOrder: 1,
      usesSdk: true,
      playsCount: 1420,
      likesCount: 128,
      dislikesCount: 6,
      favoritesCount: 74,
      avgRating: 4.8,
      avgDurationSec: 265,
      tags: ['3d', 'drifting', 'mobile-friendly', 'high-score'],
    },
    {
      title: 'Tile Mosaic',
      slug: 'tile-mosaic',
      categorySlug: 'puzzle',
      shortDescription: 'Swap and align colored ceramic tiles in calm timed puzzles.',
      description:
        'Rotate and slide geometric tiles to complete clean patterns before the timer runs out. Designed to feel effortless on both phone screens and desktop browsers.',
      controlsText: 'Click or tap tiles to rotate. Drag or use arrow keys to shift rows.',
      width: 720,
      height: 960,
      orientation: GameOrientation.PORTRAIT,
      mobileSupported: true,
      multiplayer: false,
      isFeatured: true,
      featuredOrder: 2,
      usesSdk: true,
      playsCount: 980,
      likesCount: 92,
      dislikesCount: 4,
      favoritesCount: 63,
      avgRating: 4.7,
      avgDurationSec: 340,
      tags: ['2d', 'logic', 'mobile-friendly', 'single-player'],
    },
    {
      title: 'Orbit Hopper',
      slug: 'orbit-hopper',
      categorySlug: 'arcade',
      shortDescription: 'Launch from planet to planet in a one-tap gravity challenge.',
      description:
        'Time your jump just right to hop between spinning moons without drifting into deep space. Collect fuel cells to unlock faster belts and share your top distance.',
      controlsText: 'Click, tap, or press Space to launch toward the next orbit.',
      width: 1280,
      height: 720,
      orientation: GameOrientation.ANY,
      mobileSupported: true,
      multiplayer: false,
      isFeatured: true,
      featuredOrder: 3,
      usesSdk: true,
      playsCount: 2150,
      likesCount: 204,
      dislikesCount: 11,
      favoritesCount: 119,
      avgRating: 4.9,
      avgDurationSec: 195,
      tags: ['2d', 'endless-runner', 'physics', 'high-score', 'mobile-friendly'],
    },
  ];

  const today = new Date();
  const utcDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

  for (const sample of sampleGames) {
    const categoryId = categoryMap.get(sample.categorySlug);
    if (!categoryId) continue;

    const existing = await prisma.game.findUnique({ where: { slug: sample.slug } });
    const entryUrl = `${cdnBase}/games/${sample.slug}/1.0.0/index.html`;
    const thumbnailUrl = `${cdnBase}/games/${sample.slug}/assets/thumbnail.webp`;
    const coverImageUrl = `${cdnBase}/games/${sample.slug}/assets/cover.webp`;

    let gameId: string;
    if (!existing) {
      const created = await prisma.game.create({
        data: {
          developerId: devUser.id,
          categoryId,
          title: sample.title,
          slug: sample.slug,
          shortDescription: sample.shortDescription,
          description: sample.description,
          controlsText: sample.controlsText,
          thumbnailUrl,
          coverImageUrl,
          status: GameStatus.APPROVED,
          version: '1.0.0',
          gameUrl: entryUrl,
          width: sample.width,
          height: sample.height,
          orientation: sample.orientation,
          mobileSupported: sample.mobileSupported,
          multiplayer: sample.multiplayer,
          isFeatured: sample.isFeatured,
          featuredOrder: sample.featuredOrder,
          usesSdk: sample.usesSdk,
          sdkTokenHash: crypto.createHash('sha256').update(`seed-sdk-token-${sample.slug}`).digest('hex'),
          playsCount: sample.playsCount,
          likesCount: sample.likesCount,
          dislikesCount: sample.dislikesCount,
          favoritesCount: sample.favoritesCount,
          avgRating: sample.avgRating,
          avgDurationSec: sample.avgDurationSec,
          reviewedById: adminUser.id,
          reviewedAt: new Date(),
          publishedAt: new Date(),
        },
      });
      gameId = created.id;

      const version = await prisma.gameVersion.create({
        data: {
          gameId: created.id,
          versionNumber: '1.0.0',
          storagePrefix: `games/${sample.slug}/1.0.0`,
          entryUrl,
          zipSizeBytes: 512000,
          fileCount: 4,
          changelog: 'Initial Games World launch build.',
          checksum: crypto.createHash('sha256').update(`seed-zip-${sample.slug}-1.0.0`).digest('hex'),
          uploadedById: devUser.id,
        },
      });

      await prisma.game.update({
        where: { id: created.id },
        data: { activeVersionId: version.id },
      });

      await prisma.dailyGameStats.upsert({
        where: { gameId_date: { gameId: created.id, date: utcDate } },
        update: {},
        create: {
          gameId: created.id,
          date: utcDate,
          plays: Math.floor(sample.playsCount * 0.1),
          uniquePlayers: Math.floor(sample.playsCount * 0.07),
          totalDurationSec: Math.floor(sample.playsCount * 0.1) * sample.avgDurationSec,
          impressions: Math.floor(sample.playsCount * 0.2),
          revenueCents: BigInt(450),
        },
      });
    } else {
      gameId = existing.id;
    }

    for (const tagSlug of sample.tags) {
      const tagId = tagMap.get(tagSlug);
      if (!tagId) continue;
      await prisma.gameTag.upsert({
        where: { gameId_tagId: { gameId, tagId } },
        update: {},
        create: { gameId, tagId },
      });
    }
  }

  // 6. Ad Slots
  for (const slot of AD_SLOTS) {
    await prisma.adSlot.upsert({
      where: { name: slot.name },
      update: {
        placement: slot.placement,
        provider: slot.provider,
        width: slot.width,
        height: slot.height,
        cpmCents: slot.cpmCents,
      },
      create: slot,
    });
  }

  // 7. Platform Settings
  for (const setting of PLATFORM_SETTINGS) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: { description: setting.description },
      create: setting,
    });
  }

  console.log('Seed completed successfully.');
  console.log(`Admin login:     ${adminEmail}`);
  console.log(`Developer login: ${devEmail}`);
  console.log('Remember to override SEED_ADMIN_PASSWORD and SEED_DEV_PASSWORD in production!');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
