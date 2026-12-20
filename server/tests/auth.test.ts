import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { decryptJson, encryptJson, sha256Hex, timingSafeEqualStr } from '../src/utils/crypto';
import { signAccessToken, verifyAccessToken } from '../src/services/tokenService';

describe('Auth, JWT & Encryption safeguards', () => {
  const app = createApp();

  it('encrypts and decrypts payoutDetails with AES-256-GCM', () => {
    const raw = { accountHolder: 'Sunbeam Studio', accountIdentifier: 'studio@example.com' };
    const cipher = encryptJson(raw);

    expect(cipher.split(':')).toHaveLength(3);
    expect(cipher).not.toContain('studio@example.com');
    expect(decryptJson(cipher)).toEqual(raw);
  });

  it('signs and verifies access JWTs cleanly', () => {
    const token = signAccessToken({ sub: 'user_123', role: 'DEVELOPER', email: 'dev@gamesworld.local' });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('user_123');
    expect(decoded.role).toBe('DEVELOPER');
    expect(() => verifyAccessToken(`${token}tampered`)).toThrow();
  });

  it('produces deterministic SHA-256 hashes and constant-time equality checks', () => {
    const a = sha256Hex('games-world-secret');
    expect(a).toHaveLength(64);
    expect(timingSafeEqualStr(a, sha256Hex('games-world-secret'))).toBe(true);
    expect(timingSafeEqualStr(a, sha256Hex('other'))).toBe(false);
  });

  it('rejects invalid registration input with 400 validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      username: 'a',
      password: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects requests from disallowed CORS origins', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(res.status).toBe(403);
  });
});
