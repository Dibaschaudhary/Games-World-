# Games World — Docker Quickstart

## 1. Create your Docker environment file

```bash
cp .env.docker.example .env.docker
```

Generate 3 random secrets and paste them into `.env.docker`:

```bash
openssl rand -hex 32   # GAMESWORLD_JWT_SECRET
openssl rand -hex 32   # GAMESWORLD_JWT_REFRESH_SECRET
openssl rand -hex 32   # GAMESWORLD_ENCRYPTION_KEY
```

## 2. Build and start all services

```bash
docker compose --env-file .env.docker up --build -d
```

## 3. Apply database migrations and seed sample data

```bash
docker compose exec api sh -c "cd /app/database && npx prisma migrate deploy && npm run db:seed"
```

## 4. Open your local services

| Service | URL |
| --- | --- |
| Player Portal | `http://localhost:3001` |
| Developer Portal | `http://localhost:3002` |
| Admin Panel | `http://localhost:3003` |
| API Health | `http://localhost:4000/api/health` |
| API Docs (Swagger) | `http://localhost:4000/api/docs` |
| MinIO Console (local S3) | `http://localhost:9001` |
| Mailpit Inbox (local emails) | `http://localhost:8025` |

## Useful commands

```bash
# View live logs
docker compose logs -f api

# Stop everything (keeps data)
docker compose down

# Stop and reset database/storage volumes (destructive)
docker compose down -v
```
