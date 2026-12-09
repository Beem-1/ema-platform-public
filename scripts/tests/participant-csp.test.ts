import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCsp, inlineScripts } from '../../mobile-app/scripts/write-security-headers.mjs';

test('only inline scripts without src are hashed', () => {
  const html = '<script type="module">globalThis.__EXPO_ROUTER_HYDRATE__=true;</script><script src="/a.js" defer></script>';
  assert.deepEqual(inlineScripts(html), ['globalThis.__EXPO_ROUTER_HYDRATE__=true;']);
});

test('end tags with spaces or other case are recognised', () => {
  assert.deepEqual(inlineScripts('<SCRIPT>a()</script >b<script>c()</SCRIPT\n>'), ['a()', 'c()']);
  assert.deepEqual(inlineScripts('<script>d()</script\t\n bar>'), ['d()']);
});

test('the CSP allows the build\'s inline script by hash and only the configured Supabase', () => {
  const csp = buildCsp('https://api.ema.example.fi', ['globalThis.__EXPO_ROUTER_HYDRATE__=true;']);
  assert.match(csp, /script-src 'self' 'sha256-67fhrP0\+BkBqmgGGXTtgiVO\/9EQs3QruYNU\/7fnRkI8='(;|$)/);
  assert.match(csp, /connect-src 'self' https:\/\/api\.ema\.example\.fi wss:\/\/api\.ema\.example\.fi;/);
  assert.match(csp, /upgrade-insecure-requests$/);
  assert.doesNotMatch(csp, /unsafe-eval|\*/);
});

test('a local http Supabase gets ws and no HTTPS upgrade', () => {
  const csp = buildCsp('http://127.0.0.1:54321', []);
  assert.match(csp, /connect-src 'self' http:\/\/127\.0\.0\.1:54321 ws:\/\/127\.0\.0\.1:54321;/);
  assert.doesNotMatch(csp, /upgrade-insecure-requests/);
});
