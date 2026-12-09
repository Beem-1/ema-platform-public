// Writes dist/_headers with the participant app's Content-Security-Policy,
// after `expo export`. Netlify serves it alongside the headers in
// netlify.toml. Built here rather than written by hand because it depends on
//   - EXPO_PUBLIC_SUPABASE_URL: the only server the app talks to (it may be
//     self-hosted or on a custom domain, not only *.supabase.co), and
//   - the inline scripts Expo puts in the HTML: each is allowed by its hash,
//     so an Expo upgrade that changes them needs no manual update.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Inline <script> bodies (without a src attribute) in an HTML page. */
export function inlineScripts(html) {
  const found = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)) {
    if (!/\bsrc\s*=/i.test(m[1]) && m[2].length > 0) found.push(m[2]);
  }
  return found;
}

export function buildCsp(supabaseUrl, scripts) {
  const url = new URL(supabaseUrl);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`Unsupported Supabase URL: ${supabaseUrl}`);
  const secure = url.protocol === 'https:';
  const hashes = [...new Set(scripts.map((s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`))];
  return [
    "default-src 'self'",
    ['script-src', "'self'", ...hashes].join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self' data:",
    `connect-src 'self' ${url.origin} ${secure ? 'wss' : 'ws'}://${url.host}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dist = process.argv[2] || 'dist';
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
  const scripts = htmlFiles(dist).flatMap((file) => inlineScripts(readFileSync(file, 'utf8')));
  const csp = buildCsp(supabaseUrl, scripts);
  writeFileSync(join(dist, '_headers'), `/*\n  Content-Security-Policy: ${csp}\n`);
  console.log(`Wrote ${join(dist, '_headers')} (${new Set(scripts).size} inline script hash(es), connects to ${new URL(supabaseUrl).origin})`);
}
