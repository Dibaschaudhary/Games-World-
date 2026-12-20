# Games World — Production Deployment Guide (Stage 9)

Both options below keep uploaded HTML5 games on a **separate domain (`games.mysite.com`)** so game code can never read portal cookies or accounts. Replace `mysite.com` with your real domain everywhere.

---

## DNS Setup (Required for Both Options)

Create these 5 records at your DNS provider (Cloudflare recommended):

| Subdomain | Purpose |
| --- | --- |
| `play.mysite.com` | Player Portal (`@gamesworld/player-portal`) |
| `dev.mysite.com` | Developer Portal (`@gamesworld/developer-portal`) |
| `admin.mysite.com` | Admin Panel (`@gamesworld/admin-panel`) |
| `api.mysite.com` | Shared Express API (`@gamesworld/server`) |
| `games.mysite.com` | Hosted HTML5 builds & thumbnails (R2/S3/MinIO) |

---

## Option A: Single VPS + Docker Compose + Nginx + SSL

Recommended for predictable monthly cost (e.g., 2 vCPU / 4 GB RAM Ubuntu 24.04 server).

### 1. Install Docker, Nginx, Certbot & UFW

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y ca-certificates curl nginx certbot python3-certbot-nginx ufw
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

### 2. Allow only SSH, HTTP, and HTTPS

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable
```

### 3. Clone repo and create `.env.docker`

```bash
git clone <your-repo-url> gamesworld
cd gamesworld
cp .env.docker.example .env.docker
```

Generate 3 unique secrets and paste them into `.env.docker`:

```bash
openssl rand -hex 32   # GAMESWORLD_JWT_SECRET
openssl rand -hex 32   # GAMESWORLD_JWT_REFRESH_SECRET
openssl rand -hex 32   # GAMESWORLD_ENCRYPTION_KEY
```

Update these production URLs inside `.env.docker`:

```env
NODE_ENV="production"
GAMESWORLD_PLAYER_URL="https://play.mysite.com"
GAMESWORLD_DEV_URL="https://dev.mysite.com"
GAMESWORLD_ADMIN_URL="https://admin.mysite.com"
GAMESWORLD_API_URL="https://api.mysite.com"
GAMESWORLD_CDN_ORIGIN="https://games.mysite.com"
GAMESWORLD_CDN_URL="https://games.mysite.com"
GAMESWORLD_COOKIE_DOMAIN=".mysite.com"
```

Also replace `POSTGRES_PASSWORD`, `S3_SECRET_ACCESS_KEY`, and SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).

### 4. Start the stack and migrate the database

```bash
docker compose --env-file .env.docker up --build -d
docker compose exec api sh -c "cd /app/database && npx prisma migrate deploy"
# Optional: seed initial categories, tags, and admin user (change password right after!)
docker compose exec api sh -c "cd /app/database && npm run db:seed"
```

### 5. Enable Nginx reverse proxy & free SSL

```bash
sudo cp infra/nginx/gamesworld-prod.conf /etc/nginx/sites-available/gamesworld.conf
sudo sed -i 's/mysite.com/YOURDOMAIN.com/g' /etc/nginx/sites-available/gamesworld.conf
sudo ln -sf /etc/nginx/sites-available/gamesworld.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

sudo certbot --nginx \
  -d play.YOURDOMAIN.com \
  -d dev.YOURDOMAIN.com \
  -d admin.YOURDOMAIN.com \
  -d api.YOURDOMAIN.com \
  -d games.YOURDOMAIN.com
```

### 6. Automated updates & nightly database backup

```bash
# Deploy latest code
git pull && docker compose --env-file .env.docker up --build -d
docker compose exec api sh -c "cd /app/database && npx prisma migrate deploy"

# Manual Postgres backup
docker exec gamesworld-postgres pg_dump -U gamesworld gamesworld | gzip > ~/gamesworld-$(date +%F).sql.gz
```

---

## Option B: Vercel + Railway + Cloudflare R2

Best if you do not want to manage servers or SSL certificates.

### 1. Cloudflare R2 (Game Hosting on `games.mysite.com`)
1. Create an R2 bucket named **`gamesworld-games`**.
2. Connect custom domain **`games.mysite.com`** to that bucket in R2 settings.
3. Upload `/packages/sdk/games-world-sdk.js` to `sdk/games-world-sdk.js` so developers can load `https://games.mysite.com/sdk/games-world-sdk.js`.
4. Add a bucket CORS policy allowing `GET` / `HEAD` from `https://play.mysite.com`, `https://dev.mysite.com`, and `https://admin.mysite.com`.
5. Create an R2 API token (Object Read & Write scoped to `gamesworld-games`) and note:
   - `S3_ENDPOINT`: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`
   - `S3_REGION`: `auto`
   - `S3_FORCE_PATH_STYLE`: `false`

### 2. Railway (PostgreSQL + Express API)
1. Create a new Railway project and add **PostgreSQL**.
2. Add a service from your repo using `infra/docker/server.Dockerfile` (root build context `/`).
3. Set all environment variables from `/server/.env.example`:
   - `DATABASE_URL`: reference Railway Postgres URL
   - `NODE_ENV=production`
   - `GAMESWORLD_PLAYER_URL=https://play.mysite.com`
   - `GAMESWORLD_DEV_URL=https://dev.mysite.com`
   - `GAMESWORLD_ADMIN_URL=https://admin.mysite.com`
   - `GAMESWORLD_API_URL=https://api.mysite.com`
   - `GAMESWORLD_CDN_URL=https://games.mysite.com`
   - `GAMESWORLD_COOKIE_DOMAIN=.mysite.com`
   - `GAMESWORLD_JWT_SECRET`, `GAMESWORLD_JWT_REFRESH_SECRET`, `GAMESWORLD_ENCRYPTION_KEY` (generated via `openssl rand -hex 32`)
   - R2 variables (`S3_ENDPOINT`, `S3_REGION=auto`, `S3_BUCKET=gamesworld-games`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE=false`)
   - Production SMTP variables (Resend, AWS SES, or Postmark)
4. Attach custom domain `api.mysite.com`.
5. Run migrations once via Railway CLI or shell:
   ```bash
   cd database && npx prisma migrate deploy
   ```

### 3. Vercel (Three Separate Projects from One Repo)

Import the same repo three times in Vercel — each app already includes its own `vercel.json` for SPA deep-link routing:

| Vercel Project | Root Directory | Custom Domain | Build Env Vars |
| --- | --- | --- | --- |
| Games World Player | `apps/player-portal` | `play.mysite.com` | `VITE_API_URL=https://api.mysite.com`, `VITE_GAMES_CDN_ORIGIN=https://games.mysite.com` |
| Games World Studio | `apps/developer-portal` | `dev.mysite.com` | `VITE_API_URL=https://api.mysite.com` |
| Games World Admin | `apps/admin-panel` | `admin.mysite.com` | `VITE_API_URL=https://api.mysite.com`, `VITE_PLAYER_PORTAL_URL=https://play.mysite.com` |

Build command for all three: `npm run build` | Output directory: `dist`.

---

## Post-Deploy Verification

1. `curl -sf https://api.mysite.com/api/health` returns JSON with `status: "ok"`.
2. Open `https://play.mysite.com`, `https://dev.mysite.com`, and `https://admin.mysite.com` — confirm valid HTTPS padlock and zero console CORS errors.
3. Verify `https://games.mysite.com/sdk/games-world-sdk.js` loads directly.
4. Change the default seeded admin password immediately after your first sign-in.
5. Add PNG icons (`pwa-192x192.png`, `pwa-512x512.png`, `pwa-maskable-512x512.png`, `apple-touch-icon.png`) into `apps/player-portal/public/` before Lighthouse / app-store submission.
