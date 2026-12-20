-- Games World Initial Migration (25 models, 14 enums)
-- Generated to match /database/prisma/schema.prisma

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PLAYER', 'DEVELOPER', 'ADMIN');
CREATE TYPE "AuthProvider" AS ENUM ('EMAIL', 'GOOGLE');
CREATE TYPE "AuthTokenType" AS ENUM ('EMAIL_VERIFY', 'PASSWORD_RESET', 'REFRESH_SESSION');
CREATE TYPE "GameStatus" AS ENUM ('DRAFT', 'PENDING', 'APPROVED', 'REJECTED', 'UNPUBLISHED');
CREATE TYPE "GameOrientation" AS ENUM ('LANDSCAPE', 'PORTRAIT', 'ANY');
CREATE TYPE "GameFileKind" AS ENUM ('ZIP_ARCHIVE', 'INDEX_HTML', 'THUMBNAIL', 'COVER_IMAGE', 'SCREENSHOT', 'GAME_ASSET');
CREATE TYPE "VoteType" AS ENUM ('LIKE', 'DISLIKE');
CREATE TYPE "CommentStatus" AS ENUM ('VISIBLE', 'HIDDEN', 'DELETED');
CREATE TYPE "ReportTargetType" AS ENUM ('GAME', 'COMMENT', 'USER');
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED');
CREATE TYPE "AdSlotPlacement" AS ENUM ('HOMEPAGE_BANNER', 'GAME_TOP_BANNER', 'GAME_SIDEBAR', 'GAME_BOTTOM_BANNER', 'PRE_ROLL', 'REWARDED_INTERSTITIAL');
CREATE TYPE "RevenueEventType" AS ENUM ('AD_IMPRESSION', 'AD_CLICK', 'PRE_ROLL_COMPLETE', 'REWARDED_AD_COMPLETE', 'SPONSORSHIP');
CREATE TYPE "PayoutStatus" AS ENUM ('PENDING', 'APPROVED', 'PAID', 'REJECTED');
CREATE TYPE "NotificationType" AS ENUM ('GAME_APPROVED', 'GAME_REJECTED', 'GAME_UNPUBLISHED', 'NEW_COMMENT', 'NEW_REPORT', 'PAYOUT_APPROVED', 'PAYOUT_PAID', 'PAYOUT_REJECTED', 'SYSTEM_ANNOUNCEMENT');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "display_name" TEXT,
    "password_hash" TEXT,
    "avatar_url" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'PLAYER',
    "auth_provider" "AuthProvider" NOT NULL DEFAULT 'EMAIL',
    "google_id" TEXT,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "email_verified_at" TIMESTAMP(3),
    "is_banned" BOOLEAN NOT NULL DEFAULT false,
    "ban_reason" TEXT,
    "banned_at" TIMESTAMP(3),
    "country" VARCHAR(2),
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "auth_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "AuthTokenType" NOT NULL,
    "token_hash" TEXT NOT NULL,
    "user_agent" TEXT,
    "ip_address" TEXT,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "auth_tokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "developer_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "studio_name" TEXT NOT NULL,
    "studio_slug" TEXT NOT NULL,
    "bio" TEXT,
    "website_url" TEXT,
    "support_email" TEXT,
    "twitter_url" TEXT,
    "discord_url" TEXT,
    "revenue_share_percent" INTEGER NOT NULL DEFAULT 70,
    "payout_method" TEXT,
    "payout_details" TEXT,
    "is_verified" BOOLEAN NOT NULL DEFAULT false,
    "total_earnings_cents" BIGINT NOT NULL DEFAULT 0,
    "total_paid_cents" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "developer_profiles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "icon_name" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tags" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "games" (
    "id" TEXT NOT NULL,
    "developer_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "short_description" VARCHAR(200),
    "description" TEXT NOT NULL,
    "controls_text" TEXT,
    "thumbnail_url" TEXT NOT NULL,
    "cover_image_url" TEXT,
    "status" "GameStatus" NOT NULL DEFAULT 'DRAFT',
    "rejection_reason" TEXT,
    "version" TEXT NOT NULL DEFAULT '1.0.0',
    "active_version_id" TEXT,
    "game_url" TEXT,
    "width" INTEGER NOT NULL DEFAULT 1280,
    "height" INTEGER NOT NULL DEFAULT 720,
    "orientation" "GameOrientation" NOT NULL DEFAULT 'LANDSCAPE',
    "mobile_supported" BOOLEAN NOT NULL DEFAULT false,
    "multiplayer" BOOLEAN NOT NULL DEFAULT false,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "featured_order" INTEGER NOT NULL DEFAULT 0,
    "uses_sdk" BOOLEAN NOT NULL DEFAULT false,
    "sdk_token_hash" TEXT,
    "plays_count" INTEGER NOT NULL DEFAULT 0,
    "likes_count" INTEGER NOT NULL DEFAULT 0,
    "dislikes_count" INTEGER NOT NULL DEFAULT 0,
    "favorites_count" INTEGER NOT NULL DEFAULT 0,
    "avg_rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "avg_duration_sec" INTEGER NOT NULL DEFAULT 0,
    "reviewed_by_id" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "game_tags" (
    "game_id" TEXT NOT NULL,
    "tag_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_tags_pkey" PRIMARY KEY ("game_id","tag_id")
);

CREATE TABLE "game_screenshots" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "image_url" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "caption" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_screenshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "game_versions" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "version_number" TEXT NOT NULL,
    "storage_prefix" TEXT NOT NULL,
    "entry_url" TEXT NOT NULL,
    "zip_size_bytes" INTEGER NOT NULL,
    "file_count" INTEGER NOT NULL,
    "changelog" TEXT,
    "checksum" TEXT,
    "uploaded_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_versions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "game_files" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "version_id" TEXT,
    "kind" "GameFileKind" NOT NULL DEFAULT 'GAME_ASSET',
    "path" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "public_url" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "sha256" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_files_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "plays" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT,
    "session_id" TEXT NOT NULL,
    "duration_sec" INTEGER NOT NULL DEFAULT 0,
    "country" VARCHAR(2),
    "device_type" TEXT,
    "referrer" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    CONSTRAINT "plays_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ratings" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "vote" "VoteType" NOT NULL,
    "stars" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ratings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "comments" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "parent_id" TEXT,
    "content" TEXT NOT NULL,
    "status" "CommentStatus" NOT NULL DEFAULT 'VISIBLE',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "favorites" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "favorites_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "game_saves" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "save_key" TEXT NOT NULL DEFAULT 'default',
    "data" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "game_saves_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "leaderboard_entries" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "user_id" TEXT,
    "player_name" TEXT NOT NULL,
    "board_name" TEXT NOT NULL DEFAULT 'default',
    "score" INTEGER NOT NULL,
    "metadata" JSONB,
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "leaderboard_entries_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ad_slots" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "placement" "AdSlotPlacement" NOT NULL,
    "provider" TEXT NOT NULL,
    "ad_unit_code" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "cpm_cents" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ad_slots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "revenue_events" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "developer_profile_id" TEXT NOT NULL,
    "ad_slot_id" TEXT,
    "event_type" "RevenueEventType" NOT NULL,
    "gross_amount_cents" INTEGER NOT NULL,
    "developer_share_cents" INTEGER NOT NULL,
    "platform_share_cents" INTEGER NOT NULL,
    "share_percent_applied" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
    "country" VARCHAR(2),
    "session_id" TEXT,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "revenue_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "payouts" (
    "id" TEXT NOT NULL,
    "developer_profile_id" TEXT NOT NULL,
    "amount_cents" INTEGER NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'USD',
    "status" "PayoutStatus" NOT NULL DEFAULT 'PENDING',
    "method" TEXT NOT NULL,
    "destination_summary" TEXT NOT NULL,
    "transaction_ref" TEXT,
    "rejection_reason" TEXT,
    "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMP(3),
    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "daily_game_stats" (
    "id" TEXT NOT NULL,
    "game_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "plays" INTEGER NOT NULL DEFAULT 0,
    "unique_players" INTEGER NOT NULL DEFAULT 0,
    "total_duration_sec" INTEGER NOT NULL DEFAULT 0,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "revenue_cents" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "daily_game_stats_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "daily_developer_earnings" (
    "id" TEXT NOT NULL,
    "developer_profile_id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "gross_cents" BIGINT NOT NULL DEFAULT 0,
    "developer_share_cents" BIGINT NOT NULL DEFAULT 0,
    "platform_share_cents" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "daily_developer_earnings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "reporter_id" TEXT,
    "target_type" "ReportTargetType" NOT NULL,
    "target_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution_note" TEXT,
    "resolved_by_id" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link_url" TEXT,
    "metadata" JSONB,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "platform_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT,
    "details" JSONB,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- Indexes & Unique Constraints
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_google_id_key" ON "users"("google_id");
CREATE INDEX "users_role_idx" ON "users"("role");
CREATE INDEX "users_is_banned_idx" ON "users"("is_banned");
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

CREATE UNIQUE INDEX "auth_tokens_token_hash_key" ON "auth_tokens"("token_hash");
CREATE INDEX "auth_tokens_user_id_type_idx" ON "auth_tokens"("user_id", "type");
CREATE INDEX "auth_tokens_expires_at_idx" ON "auth_tokens"("expires_at");

CREATE UNIQUE INDEX "developer_profiles_user_id_key" ON "developer_profiles"("user_id");
CREATE UNIQUE INDEX "developer_profiles_studio_slug_key" ON "developer_profiles"("studio_slug");
CREATE INDEX "developer_profiles_studio_slug_idx" ON "developer_profiles"("studio_slug");
CREATE INDEX "developer_profiles_is_verified_idx" ON "developer_profiles"("is_verified");

CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");
CREATE INDEX "categories_is_active_sort_order_idx" ON "categories"("is_active", "sort_order");

CREATE UNIQUE INDEX "tags_name_key" ON "tags"("name");
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

CREATE UNIQUE INDEX "games_slug_key" ON "games"("slug");
CREATE UNIQUE INDEX "games_active_version_id_key" ON "games"("active_version_id");
CREATE UNIQUE INDEX "games_sdk_token_hash_key" ON "games"("sdk_token_hash");
CREATE INDEX "games_status_is_featured_featured_order_idx" ON "games"("status", "is_featured", "featured_order");
CREATE INDEX "games_status_plays_count_idx" ON "games"("status", "plays_count");
CREATE INDEX "games_status_published_at_idx" ON "games"("status", "published_at");
CREATE INDEX "games_category_id_status_idx" ON "games"("category_id", "status");
CREATE INDEX "games_developer_id_status_idx" ON "games"("developer_id", "status");
CREATE INDEX "games_mobile_supported_multiplayer_status_idx" ON "games"("mobile_supported", "multiplayer", "status");

CREATE INDEX "game_tags_tag_id_idx" ON "game_tags"("tag_id");
CREATE INDEX "game_screenshots_game_id_sort_order_idx" ON "game_screenshots"("game_id", "sort_order");

CREATE UNIQUE INDEX "game_versions_game_id_version_number_key" ON "game_versions"("game_id", "version_number");
CREATE INDEX "game_versions_game_id_created_at_idx" ON "game_versions"("game_id", "created_at");

CREATE UNIQUE INDEX "game_files_storage_key_key" ON "game_files"("storage_key");
CREATE INDEX "game_files_game_id_kind_idx" ON "game_files"("game_id", "kind");
CREATE INDEX "game_files_version_id_idx" ON "game_files"("version_id");

CREATE INDEX "plays_game_id_started_at_idx" ON "plays"("game_id", "started_at");
CREATE INDEX "plays_user_id_started_at_idx" ON "plays"("user_id", "started_at");
CREATE INDEX "plays_session_id_idx" ON "plays"("session_id");
CREATE INDEX "plays_country_started_at_idx" ON "plays"("country", "started_at");

CREATE UNIQUE INDEX "ratings_game_id_user_id_key" ON "ratings"("game_id", "user_id");
CREATE INDEX "ratings_game_id_vote_idx" ON "ratings"("game_id", "vote");

CREATE INDEX "comments_game_id_status_created_at_idx" ON "comments"("game_id", "status", "created_at");
CREATE INDEX "comments_user_id_idx" ON "comments"("user_id");
CREATE INDEX "comments_parent_id_idx" ON "comments"("parent_id");

CREATE UNIQUE INDEX "favorites_game_id_user_id_key" ON "favorites"("game_id", "user_id");
CREATE INDEX "favorites_user_id_created_at_idx" ON "favorites"("user_id", "created_at");

CREATE UNIQUE INDEX "game_saves_game_id_user_id_save_key_key" ON "game_saves"("game_id", "user_id", "save_key");
CREATE INDEX "game_saves_user_id_idx" ON "game_saves"("user_id");

CREATE INDEX "leaderboard_entries_game_id_board_name_score_idx" ON "leaderboard_entries"("game_id", "board_name", "score" DESC);
CREATE INDEX "leaderboard_entries_user_id_idx" ON "leaderboard_entries"("user_id");

CREATE UNIQUE INDEX "ad_slots_name_key" ON "ad_slots"("name");
CREATE INDEX "ad_slots_placement_is_enabled_idx" ON "ad_slots"("placement", "is_enabled");

CREATE INDEX "revenue_events_developer_profile_id_occurred_at_idx" ON "revenue_events"("developer_profile_id", "occurred_at");
CREATE INDEX "revenue_events_game_id_occurred_at_idx" ON "revenue_events"("game_id", "occurred_at");
CREATE INDEX "revenue_events_event_type_occurred_at_idx" ON "revenue_events"("event_type", "occurred_at");

CREATE INDEX "payouts_developer_profile_id_status_idx" ON "payouts"("developer_profile_id", "status");
CREATE INDEX "payouts_status_requested_at_idx" ON "payouts"("status", "requested_at");

CREATE UNIQUE INDEX "daily_game_stats_game_id_date_key" ON "daily_game_stats"("game_id", "date");
CREATE INDEX "daily_game_stats_date_idx" ON "daily_game_stats"("date");

CREATE UNIQUE INDEX "daily_developer_earnings_developer_profile_id_date_key" ON "daily_developer_earnings"("developer_profile_id", "date");
CREATE INDEX "daily_developer_earnings_date_idx" ON "daily_developer_earnings"("date");

CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");
CREATE INDEX "reports_target_type_target_id_idx" ON "reports"("target_type", "target_id");

CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");

CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");
CREATE INDEX "audit_logs_entity_type_entity_id_idx" ON "audit_logs"("entity_type", "entity_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- Foreign Keys
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "developer_profiles" ADD CONSTRAINT "developer_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "games" ADD CONSTRAINT "games_developer_id_fkey" FOREIGN KEY ("developer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "games" ADD CONSTRAINT "games_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "games" ADD CONSTRAINT "games_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "games" ADD CONSTRAINT "games_active_version_id_fkey" FOREIGN KEY ("active_version_id") REFERENCES "game_versions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "game_tags" ADD CONSTRAINT "game_tags_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_tags" ADD CONSTRAINT "game_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_screenshots" ADD CONSTRAINT "game_screenshots_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_versions" ADD CONSTRAINT "game_versions_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_versions" ADD CONSTRAINT "game_versions_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "game_files" ADD CONSTRAINT "game_files_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_files" ADD CONSTRAINT "game_files_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "game_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "plays" ADD CONSTRAINT "plays_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "plays" ADD CONSTRAINT "plays_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ratings" ADD CONSTRAINT "ratings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comments" ADD CONSTRAINT "comments_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "comments" ADD CONSTRAINT "comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "comments"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_saves" ADD CONSTRAINT "game_saves_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "game_saves" ADD CONSTRAINT "game_saves_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "leaderboard_entries_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "leaderboard_entries" ADD CONSTRAINT "leaderboard_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "revenue_events" ADD CONSTRAINT "revenue_events_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "revenue_events" ADD CONSTRAINT "revenue_events_developer_profile_id_fkey" FOREIGN KEY ("developer_profile_id") REFERENCES "developer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "revenue_events" ADD CONSTRAINT "revenue_events_ad_slot_id_fkey" FOREIGN KEY ("ad_slot_id") REFERENCES "ad_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_developer_profile_id_fkey" FOREIGN KEY ("developer_profile_id") REFERENCES "developer_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "daily_game_stats" ADD CONSTRAINT "daily_game_stats_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "daily_developer_earnings" ADD CONSTRAINT "daily_developer_earnings_developer_profile_id_fkey" FOREIGN KEY ("developer_profile_id") REFERENCES "developer_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_id_fkey" FOREIGN KEY ("resolved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
