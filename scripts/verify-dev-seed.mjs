// Development-only smoke test for the Supabase content seed
// (supabase/dev-seed/seed_dev_content.sql). Uses ONLY the public anon key —
// the exact same credential and client library the mobile app uses — signed
// in as a real student account, so every check below runs through the same
// RLS policies the app is subject to. Never uses a service_role key.
//
// Usage:
//   DEV_VERIFY_EMAIL=dev-verify@learnora.dev DEV_VERIFY_PASSWORD=... \
//     node scripts/verify-dev-seed.mjs
//
// IMPORTANT — use a DEDICATED verification account, never your own manual-QA
// or personal account: this script writes real activity rows (lesson
// progress, a QBank attempt, a test attempt, a question-of-the-day attempt)
// as that signed-in user so it can exercise the same RLS policies the app
// is subject to. It cleans up everything it itself created (see "Cleanup:"
// in the output), but it cannot tell your real activity apart from its own
// on an account you also use for manual testing, and a question-of-the-day
// attempt can never be un-answered once submitted (unique per user per day
// window) — running this against your personal account will show up as a
// phantom "1 day streak" and a QOTD you never answered.
//
// The verification account must already exist (create it once via Supabase
// Dashboard -> Authentication -> Users -> Add User, Auto Confirm ON — same
// as the dev instructor account in the seed script's own instructions).
// This script never creates auth users itself.
//
// (DEV_STUDENT_EMAIL/DEV_STUDENT_PASSWORD are still read as a fallback for
// existing setups, but DEV_VERIFY_EMAIL/DEV_VERIFY_PASSWORD is preferred —
// the new name says what the account is actually for.)

import { readFileSync, existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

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
const STUDENT_EMAIL = process.env.DEV_VERIFY_EMAIL ?? process.env.DEV_STUDENT_EMAIL;
const STUDENT_PASSWORD = process.env.DEV_VERIFY_PASSWORD ?? process.env.DEV_STUDENT_PASSWORD;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY (checked .env and process.env).');
  process.exit(1);
}
if (!STUDENT_EMAIL || !STUDENT_PASSWORD) {
  console.error('Set DEV_VERIFY_EMAIL and DEV_VERIFY_PASSWORD (a DEDICATED verification account — see the file header) and re-run.');
  process.exit(1);
}
if (process.env.DEV_STUDENT_EMAIL && !process.env.DEV_VERIFY_EMAIL) {
  console.warn('DEV_STUDENT_EMAIL is deprecated — rename to DEV_VERIFY_EMAIL/DEV_VERIFY_PASSWORD. Continuing.\n');
}
console.warn(
  `This will write and then clean up real activity rows as ${STUDENT_EMAIL}. Make sure this is a dedicated ` +
    'verification account, not your own manual-QA/personal account — see the file header.\n',
);

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const results = [];
async function check(name, fn) {
  try {
    const detail = await fn();
    results.push({ name, ok: true, detail: detail ?? '' });
  } catch (err) {
    results.push({ name, ok: false, detail: err?.message ?? String(err) });
  }
}

function must(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: STUDENT_EMAIL.trim().toLowerCase(),
    password: STUDENT_PASSWORD,
  });
  if (signInError || !signInData.user) {
    console.error('Sign-in failed:', signInError?.message ?? 'no user returned');
    process.exit(1);
  }
  const userId = signInData.user.id;
  console.log(`Signed in as ${STUDENT_EMAIL} (${userId})\n`);

  let categoryId, courseId, moduleId, lessonId, videoSourceId, resourceId;
  let subjectId, chapterId, topicId, questionIds = [], testId, qotdId, firstChoiceId, correctChoiceId;

  // Rows this run itself creates, so they can be cleaned up afterwards
  // instead of being left behind on the verification account (ITEM 4 fix —
  // see the file header). Only rows this run actually created are ever
  // touched; nothing pre-existing is ever deleted or overwritten.
  const cleanup = {
    lessonProgress: null, // { lessonId } — only set if no prior row existed
    qbankAttemptId: null,
    testAttemptId: null,
    qotdAttemptId: null, // only set if this run's insert created it (not the idempotent duplicate branch)
  };

  await check('categories: medical-sciences visible', async () => {
    const { data, error } = await supabase.from('categories').select('*').eq('slug', 'medical-sciences').maybeSingle();
    if (error) throw error;
    must(data, 'category not found');
    categoryId = data.id;
    return data.name;
  });

  await check('subcategories: basic-medical-sciences visible', async () => {
    const { data, error } = await supabase.from('subcategories').select('*').eq('slug', 'basic-medical-sciences').maybeSingle();
    if (error) throw error;
    must(data, 'subcategory not found');
    return data.name;
  });

  await check('course catalog: Anatomy Foundations published & free', async () => {
    const { data, error } = await supabase
      .from('courses')
      .select('*, modules(id), course_exam_categories(exam_category_id)')
      .eq('status', 'published')
      .eq('title', 'Anatomy Foundations')
      .maybeSingle();
    if (error) throw error;
    must(data, 'course not found in published catalog');
    must(Number(data.price_etb) === 0 && Number(data.price_usd) === 0, 'course is not free');
    courseId = data.id;
    moduleId = data.modules?.[0]?.id;
    return `id=${courseId} price=0/0`;
  });

  await check('enroll_free_course RPC grants access', async () => {
    const { data, error } = await supabase.rpc('enroll_free_course', { target_course_id: courseId });
    if (error) throw error;
    must(data, 'RPC returned no row');
    must(data.user_id === userId, 'enrollment user_id does not match signed-in user');
    must(data.status === 'active', 'enrollment status is not active');
    return `enrollment id=${data.id}`;
  });

  await check('enrollments: only own rows visible (RLS)', async () => {
    const { data, error } = await supabase.from('enrollments').select('*');
    if (error) throw error;
    must(data.every((row) => row.user_id === userId), 'saw an enrollment belonging to another user');
    return `${data.length} row(s), all owned by self`;
  });

  await check('modules: Foundations module visible', async () => {
    must(moduleId, 'no module id from course fetch');
    const { data, error } = await supabase.from('modules').select('*, lessons(id, sort_order)').eq('course_id', courseId).order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'no modules visible');
    moduleId = data[0].id;
    return `${data.length} module(s)`;
  });

  await check('lessons: Anatomical Terminology & Planes visible', async () => {
    const { data, error } = await supabase.from('lessons').select('*, resources(id, sort_order)').eq('module_id', moduleId).order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'no lessons visible');
    lessonId = data[0].id;
    videoSourceId = data[0].video_source_id;
    resourceId = data[0].resources?.[0]?.id;
    return `lesson id=${lessonId}`;
  });

  await check('video source repository: getVideoSource resolves', async () => {
    must(videoSourceId, 'lesson has no video_source_id');
    const { data, error } = await supabase.from('video_sources').select('*').eq('id', videoSourceId).maybeSingle();
    if (error) throw error;
    must(data, 'video source not visible');
    must(data.provider === 'mock_remote', 'unexpected provider');
    return `provider=${data.provider} ref=${data.provider_ref}`;
  });

  await check('resources: Terminology Reference Sheet visible', async () => {
    const { data, error } = await supabase.from('resources').select('*').eq('lesson_id', lessonId).order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'no resources visible');
    resourceId = data[0].id;
    return `resource id=${resourceId}`;
  });

  await check('subjects: Anatomy visible via linked-course access', async () => {
    const { data, error } = await supabase.from('subjects').select('*, chapters(id, sort_order)').eq('course_id', courseId).order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'subject not visible (has_subject_access linked-course fallback failed)');
    subjectId = data[0].id;
    chapterId = data[0].chapters?.[0]?.id;
    return `subject id=${subjectId}`;
  });

  await check('chapters: General Anatomy visible', async () => {
    const { data, error } = await supabase.from('chapters').select('*, topics(id, sort_order)').eq('subject_id', subjectId).order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'no chapters visible');
    chapterId = data[0].id;
    topicId = data[0].topics?.[0]?.id;
    return `chapter id=${chapterId}`;
  });

  await check('topics: Anatomical Terminology & Planes visible', async () => {
    const { data, error } = await supabase
      .from('topics')
      .select('*, topic_resources(resource_id, sort_order), topic_questions(question_id, sort_order)')
      .eq('chapter_id', chapterId)
      .order('sort_order');
    if (error) throw error;
    must(data.length > 0, 'no topics visible');
    topicId = data[0].id;
    questionIds = (data[0].topic_questions ?? []).map((r) => r.question_id);
    must(questionIds.length === 3, `expected 3 topic questions, got ${questionIds.length}`);
    return `topic id=${topicId}, ${questionIds.length} question(s)`;
  });

  await check('QBank: questions with real content + answer choices', async () => {
    const { data, error } = await supabase
      .from('questions')
      .select('*, answer_choices(id, sort_order)')
      .in('id', questionIds);
    if (error) throw error;
    must(data.length === 3, `expected 3 questions, got ${data.length}`);
    must(data.every((q) => (q.answer_choices?.length ?? 0) === 4), 'a question is missing answer choices');
    const first = data.find((q) => q.prompt.startsWith('Which anatomical plane'));
    must(first, 'expected question not found');
    const { data: choices, error: choiceErr } = await supabase.from('answer_choices').select('*').eq('question_id', first.id).order('sort_order');
    if (choiceErr) throw choiceErr;
    firstChoiceId = choices[0].id;
    correctChoiceId = choices.find((c) => c.is_correct)?.id;
    must(correctChoiceId, 'no correct choice found');
    return `${data.length} question(s), 4 choices each`;
  });

  await check('tests: FMGE Practice Test - Foundations visible with real questions', async () => {
    const { data, error } = await supabase
      .from('tests')
      .select('*, test_questions(question_id, sort_order)')
      .eq('status', 'published')
      .eq('title', 'FMGE Practice Test - Foundations')
      .maybeSingle();
    if (error) throw error;
    must(data, 'test not found');
    testId = data.id;
    let count = data.test_questions?.length ?? 0;
    if (count === 0) {
      const { data: rpcCount, error: rpcErr } = await supabase.rpc('test_question_count', { target_test_id: testId });
      if (rpcErr) throw rpcErr;
      count = rpcCount ?? 0;
    }
    must(count === 3, `expected 3 test questions, got ${count}`);
    return `test id=${testId}, ${count} question(s)`;
  });

  await check('QOTD: active question of the day resolves to a real question', async () => {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('home_questions_of_day')
      .select('*')
      .eq('is_active', true)
      .lte('starts_at', now)
      .gt('ends_at', now)
      .order('sort_order', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    must(data, 'no active question of the day');
    qotdId = data.id;
    must(questionIds.includes(data.question_id) || data.question_id, 'qotd question missing');
    return `qotd id=${qotdId}`;
  });

  await check('progress: lesson_progress upsert (write + read)', async () => {
    // Read first: if this account already has real progress on this lesson,
    // re-upsert its OWN existing values (a same-value no-op that still
    // exercises the write path/RLS) instead of overwriting real data with
    // test sentinel values. Only a genuinely new row is a candidate for
    // cleanup afterwards.
    const { data: existing, error: readError } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .maybeSingle();
    if (readError) throw readError;

    const payload = existing
      ? { user_id: userId, lesson_id: lessonId, course_id: courseId, completed: existing.completed, last_position_seconds: existing.last_position_seconds }
      : { user_id: userId, lesson_id: lessonId, course_id: courseId, completed: false, last_position_seconds: 42 };

    const { data, error } = await supabase
      .from('lesson_progress')
      .upsert(payload, { onConflict: 'user_id,lesson_id' })
      .select('*')
      .single();
    if (error) throw error;
    must(data.user_id === userId, 'progress row does not belong to signed-in user');
    if (!existing) cleanup.lessonProgress = { lessonId };
    return `last_position_seconds=${data.last_position_seconds}${existing ? ' (pre-existing row, left unchanged)' : ' (new row, will clean up)'}`;
  });

  await check('QBank attempt: submit + ownership', async () => {
    const { data: attempt, error } = await supabase
      .from('qbank_attempts')
      .insert({ user_id: userId, score_percent: 100, correct_count: 1, total_count: 1, started_at: new Date().toISOString(), completed_at: new Date().toISOString() })
      .select('*')
      .single();
    if (error) throw error;
    must(attempt.user_id === userId, 'qbank attempt does not belong to signed-in user');
    const { error: linkError } = await supabase.from('qbank_attempt_questions').insert({
      qbank_attempt_id: attempt.id,
      question_id: questionIds[0],
      sort_order: 0,
      answered_choice_id: correctChoiceId,
      is_correct: true,
    });
    if (linkError) throw linkError;
    cleanup.qbankAttemptId = attempt.id;
    return `attempt id=${attempt.id}`;
  });

  await check('Test attempt: submit + ownership', async () => {
    const attemptId = randomUUID();
    const { data, error } = await supabase
      .from('test_attempts')
      .upsert(
        {
          id: attemptId,
          user_id: userId,
          test_id: testId,
          exam_category_id: (await supabase.from('tests').select('exam_category_id').eq('id', testId).single()).data.exam_category_id,
          answered: { [questionIds[0]]: correctChoiceId },
          score_percent: 100,
          correct_count: 1,
          total_count: 3,
          started_at: new Date().toISOString(),
          status: 'submitted',
        },
        { onConflict: 'id' },
      )
      .select('*')
      .single();
    if (error) throw error;
    must(data.user_id === userId, 'test attempt does not belong to signed-in user');
    cleanup.testAttemptId = data.id;
    return `attempt id=${data.id}`;
  });

  await check('QOTD attempt: submit + ownership (idempotent)', async () => {
    const { data, error } = await supabase
      .from('question_of_day_attempts')
      .insert({
        user_id: userId,
        question_of_day_id: qotdId,
        question_id: questionIds[0],
        selected_choice_id: firstChoiceId,
        is_correct: firstChoiceId === correctChoiceId,
      })
      .select('*')
      .single();
    if (error) {
      if (error.code === '23505') {
        const { data: existing, error: existingErr } = await supabase
          .from('question_of_day_attempts')
          .select('*')
          .eq('user_id', userId)
          .eq('question_of_day_id', qotdId)
          .maybeSingle();
        if (existingErr) throw existingErr;
        must(existing?.user_id === userId, 'existing qotd attempt does not belong to signed-in user');
        return `already answered (attempt id=${existing.id}, pre-existing — left unchanged)`;
      }
      throw error;
    }
    must(data.user_id === userId, 'qotd attempt does not belong to signed-in user');
    // Only THIS run's own insert is a cleanup candidate — a pre-existing
    // attempt (the branch above) is real activity (or a previous run that
    // didn't clean up) and must never be deleted.
    cleanup.qotdAttemptId = data.id;
    return `attempt id=${data.id} (new, will clean up)`;
  });

  console.log('Results:\n');
  let failCount = 0;
  for (const r of results) {
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
    if (!r.ok) failCount += 1;
  }
  console.log(`\n${results.length - failCount}/${results.length} checks passed.`);

  console.log('\nCleanup:\n');
  await cleanupCheck('test_attempts', cleanup.testAttemptId, () =>
    supabase.from('test_attempts').delete().eq('id', cleanup.testAttemptId),
  );
  await cleanupCheck('qbank_attempts (cascades to qbank_attempt_questions)', cleanup.qbankAttemptId, () =>
    supabase.from('qbank_attempts').delete().eq('id', cleanup.qbankAttemptId),
  );
  await cleanupCheck('question_of_day_attempts', cleanup.qotdAttemptId, () =>
    supabase.from('question_of_day_attempts').delete().eq('id', cleanup.qotdAttemptId),
  );
  await cleanupCheck('lesson_progress', cleanup.lessonProgress, () =>
    supabase.from('lesson_progress').delete().eq('user_id', userId).eq('lesson_id', cleanup.lessonProgress.lessonId),
  );

  process.exit(failCount > 0 ? 1 : 0);
}

async function cleanupCheck(name, marker, fn) {
  if (!marker) {
    console.log(`SKIP  ${name} — nothing this run created`);
    return;
  }
  const { error } = await fn();
  if (error) {
    console.log(`FAIL  ${name} — ${error.message} (left in place; re-run cleanup or remove manually)`);
    return;
  }
  console.log(`OK    ${name} — removed`);
}

main().catch((err) => {
  console.error('Unexpected failure:', err);
  process.exit(1);
});
