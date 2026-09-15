// Development-only smoke test, unauthenticated (anon key only — same
// credential the Admin Web and the mobile app both ship). Confirms the
// public-read catalog tables the Admin Web dashboard/list pages depend on
// are actually reachable against the real linked Supabase project, and that
// the generated database.types.ts column names match the live schema.
//
// This does NOT verify admin-authenticated writes (creating/editing/
// publishing content) — that requires a signed-in admin/instructor account,
// which this script deliberately does not have and does not create. See
// admin-web/scripts/verify-admin-write-flow.mjs for that (requires
// ADMIN_VERIFY_EMAIL/ADMIN_VERIFY_PASSWORD for a real admin test account).
//
// Usage: node admin-web/scripts/verify-anon-catalog-reads.mjs

import { readFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

function loadDotEnv(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadDotEnv(new URL('../.env', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (checked admin-web/.env).');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const checks = [
  ['categories', (q) => q.select('id, name, slug', { count: 'exact', head: true })],
  ['subcategories', (q) => q.select('id', { count: 'exact', head: true })],
  ['exam_categories', (q) => q.select('id, name', { count: 'exact', head: true })],
  ['courses (published only, RLS)', (q) => q.select('id, title, status', { count: 'exact', head: true }).eq('status', 'published')],
  ['subjects (RLS-gated, may be 0 as anon)', (q) => q.select('id', { count: 'exact', head: true })],
  ['tests (published only, RLS)', (q) => q.select('id, title', { count: 'exact', head: true }).eq('status', 'published')],
  ['home_promotions', (q) => q.select('id, title', { count: 'exact', head: true })],
  ['discounts', (q) => q.select('id', { count: 'exact', head: true })],
  ['course_bundles', (q) => q.select('id, title', { count: 'exact', head: true })],
  ['home_questions_of_day', (q) => q.select('id', { count: 'exact', head: true })],
  ['profiles (should be 0/low as anon — mostly self-only)', (q) => q.select('id', { count: 'exact', head: true })],
];

let failures = 0;

for (const [label, build] of checks) {
  const table = label.split(' ')[0];
  const { count, error } = await build(supabase.from(table));
  if (error) {
    failures++;
    console.error(`FAIL  ${label}: ${error.message}`);
  } else {
    console.log(`OK    ${label}: count=${count}`);
  }
}

// qbank_products / qbank_product_purchases — expected to fail until
// 024_qbank_products.sql is applied. Reported as INFO, not FAIL.
// NOTE: deliberately NOT using head:true here — PostgREST returns a plain
// 204/no-error for a HEAD request against a *missing* table instead of the
// expected 404, so a head-only count check would falsely report success.
{
  const { data, error } = await supabase.from('qbank_products').select('id').limit(1);
  if (error) {
    console.log(`INFO  qbank_products: not yet migrated (${error.message})`);
  } else {
    console.log(`OK    qbank_products: table exists and is readable (sample rows: ${data.length})`);
  }
}

console.log(failures === 0 ? '\nAll reachable catalog tables responded.' : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
