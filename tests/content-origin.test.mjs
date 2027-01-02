import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { contentOrigin } from '../scripts/content-origins.cjs';

test('a preview targets the production host, never the build that is still running', () => {
  const env = { VERCEL_URL: 'preview.example.test', VERCEL_PROJECT_PRODUCTION_URL: 'live.example.test' };
  assert.equal(contentOrigin(env), 'https://live.example.test');
  env.JLPT_CONTENT_HOST = 'ci.example.test';
  assert.equal(contentOrigin(env), 'https://ci.example.test');
  env.JLPT_CONTENT_ORIGIN = ' http://127.0.0.1:3128/ ';
  assert.equal(contentOrigin(env), 'http://127.0.0.1:3128');
});

test('only remote operations require an origin and a private local file can supply it', t => {
  const dir = mkdtempSync(join(tmpdir(), 'jlpt-origin-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const file = join(dir, 'content-origin');
  assert.throws(() => contentOrigin({VERCEL_URL:'preview.example.test'}, file), /JLPT_CONTENT_ORIGIN/);
  writeFileSync(file, 'https://local.example.test/\n');
  assert.equal(contentOrigin({}, file), 'https://local.example.test');
  assert.equal(contentOrigin({JLPT_CONTENT_HOST:'ci.example.test'}, file), 'https://ci.example.test');
});

test('reject invalid origins without including their values in errors', () => {
  for (const value of ['http://remote.example.test', 'file:///data', 'https://user@example.test',
      'https://example.test/path', 'https://example.test/?key', 'https://example.test#fragment',
      'https://example.test:invalid', 'https://example.test\\path']) {
    assert.throws(() => contentOrigin({JLPT_CONTENT_ORIGIN:value}),
      e => /JLPT_CONTENT_ORIGIN/.test(e.message) && !e.message.includes('example.test') && !e.cause);
  }
});
