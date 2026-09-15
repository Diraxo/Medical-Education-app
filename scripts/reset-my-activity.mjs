// One-off self-service cleanup for a real student account that got
// contaminated by running scripts/verify-dev-seed.mjs against it before that
// script tracked/cleaned up its own writes (see ITEM 4 fix). Signs in as
// YOUR OWN account with the public anon key — the exact same credential and
// client library the mobile app uses — so every delete below runs through
// the same owner-only RLS policies the app is subject to. Never uses a
// service_role key, and never touches any row that doesn't belong to the
// signed-in user (RLS enforces this even if a bug tried to).
//
// Deletes ONLY: your own lesson_progress, qbank_attempts (cascades to
// qbank_attempt_questions), test_attempts, and question_of_day_attempts
// rows. Never touches courses, questions, tests, profiles, or any other
// user's data — RLS only lets you delete `user_id = auth.uid()` rows in the
// first place.
//
// Usage (dry run first — shows counts, deletes nothing):
//   RESET_ACCOUNT_EMAIL=you@example.com RESET_ACCOUNT_PASSWORD=... \
//     node scripts/reset-my-activity.mjs
//
// Usage (actually delete):
//   RESET_ACCOUNT_EMAIL=you@example.com RESET_ACCOUNT_PASSWORD=... \
//     node scripts/reset-my-activity.mjs --confirm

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

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const EMAIL = process.env.RESET_ACCOUNT_EMAIL;
const PASSWORD = process.env.RESET_ACCOUNT_PASSWORD;
const CONFIRM = process.argv.includes('--confirm');

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY (checked .env and process.env).');
  process.exit(1);
}
if (!EMAIL || !PASSWORD) {
  console.error('Set RESET_ACCOUNT_EMAIL and RESET_ACCOUNT_PASSWORD (your own account) and re-run.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const TABLES = [
  { name: 'question_of_day_attempts', filter: (q) => q },
  { name: 'test_attempts', filter: (q) => q },
  { name: 'qbank_attempts', filter: (q) => q }, // cascades to qbank_attempt_questions
  { name: 'lesson_progress', filter: (q) => q },
];

async function main() {
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: EMAIL.trim().toLowerCase(),
    password: PASSWORD,
  });
  if (signInError || !signInData.user) {
    console.error('Sign-in failed:', signInError?.message ?? 'no user returned');
    process.exit(1);
  }
  const userId = signInData.user.id;
  console.log(`Signed in as ${EMAIL} (${userId})`);
  console.log(CONFIRM ? 'Mode: DELETE (--confirm passed)\n' : 'Mode: DRY RUN (pass --confirm to actually delete)\n');

  for (const table of TABLES) {
    const { count, error: countError } = await supabase
      .from(table.name)
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);
    if (countError) {
      console.log(`${table.name}: FAILED to count — ${countError.message}`);
      continue;
    }
    console.log(`${table.name}: ${count ?? 0} row(s) belonging to you`);

    if (CONFIRM && (count ?? 0) > 0) {
      const { error: deleteError } = await supabase.from(table.name).delete().eq('user_id', userId);
      if (deleteError) {
        console.log(`  -> FAILED to delete: ${deleteError.message}`);
      } else {
        console.log(`  -> deleted`);
      }
    }
  }

  console.log('\nVerification:\n');
  for (const table of TABLES) {
    const { count, error } = await supabase
      .from(table.name)
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);
    if (error) {
      console.log(`${table.name}: FAILED to verify — ${error.message}`);
      continue;
    }
    console.log(`${table.name}: ${count ?? 0} row(s) remaining`);
  }

  const { data: activityRows, error: activityError } = await supabase.from('user_activity_dates').select('activity_at');
  if (activityError) {
    console.log(`user_activity_dates: FAILED to verify — ${activityError.message}`);
  } else {
    console.log(`user_activity_dates (drives streak): ${activityRows?.length ?? 0} row(s) remaining — streak should show 0 if this is 0`);
  }

  if (!CONFIRM) {
    console.log('\nThis was a dry run — nothing was deleted. Re-run with --confirm to actually delete the rows listed above.');
  }
}

main().catch((err) => {
  console.error('Unexpected failure:', err);
  process.exit(1);
});
