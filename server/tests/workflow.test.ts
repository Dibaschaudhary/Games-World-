import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('Workflow guards, SDK auth & OpenAPI docs', () => {
  const app = createApp();

  it('serves the OpenAPI 3.0 spec branded for Games World', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.info.title).toBe('Games World API');
    expect(res.body.paths['/api/games/home']).toBeDefined();
    expect(res.body.paths['/api/developer/games/{gameId}/rollback']).toBeDefined();
  });

  it('blocks unauthenticated access to developer and admin routes', async () => {
    const devRes = await request(app).get('/api/developer/games');
    expect(devRes.status).toBe(401);

    const adminRes = await request(app).get('/api/admin/review-queue');
    expect(adminRes.status).toBe(401);
  });

  it('blocks SDK requests missing X-Game-Token header', async () => {
    const res = await request(app).get('/api/sdk/leaderboard/default');
    expect(res.status).toBe(401);
  });

  it('returns structured JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
