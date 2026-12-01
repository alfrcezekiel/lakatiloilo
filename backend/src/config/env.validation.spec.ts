import { afterEach, describe, expect, it } from '@jest/globals';
import { validateEnv } from './env.validation';

// The backend's settings: how many requests one caller may make per minute
// to each route (team decision 2026-12-01). Pretend values only.
const LOCAL = {
  APP_ENV: 'local',
  PORT: '5000',
  DATABASE_URL: 'postgresql://pretend:pretend@127.0.0.1:54322/postgres',
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_ANON_KEY: 'pretend-publishable-key',
  CORS_ORIGINS: '',
};
const before = { ...process.env };
const local = (extra: Record<string, unknown> = {}) => {
  delete process.env.VERCEL;
  delete process.env.APP_ENV;
  return validateEnv({ ...LOCAL, ...extra }).RATE_LIMIT_PER_MINUTE;
};
afterEach(() => {
  process.env = { ...before };
});

describe('RATE_LIMIT_PER_MINUTE', () => {
  it('is 1000 when it is not set', () => {
    expect(local()).toBe('1000');
  });

  it('can be set to another whole number', () => {
    expect(local({ RATE_LIMIT_PER_MINUTE: ' 5000 ' })).toBe('5000');
  });

  it.each(['0', '-1', '12.5', 'lots', ''])('refuses %j, so the limit is never switched off by mistake', (value) => {
    expect(() => local({ RATE_LIMIT_PER_MINUTE: value })).toThrow(/RATE_LIMIT_PER_MINUTE must be a whole number of at least 1/);
  });
});
