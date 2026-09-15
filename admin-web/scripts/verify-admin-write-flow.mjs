// Development-only end-to-end integration test for the Admin Web <-> real
// Supabase <-> mobile-repository content-management chain. Exercises the
// exact "ADMIN Web -> Supabase -> mobile repositories" checklist from the
// build brief: create category -> subcategory -> course -> module -> lesson,
// subject -> chapter -> topic, exam category, question, test + test
// questions, question-of-the-day, promotion, bundle — each written as a
// signed-in ADMIN (same anon key + RLS boundary the Admin Web itself uses,
// never service_role), then read back the way the mobile app's Supabase
// repositories would read it (published/public-catalog visibility, RLS
// intact). Cleans up every row it creates, in dependency order, whether or
// not the run succeeded.
//
// Requires a REAL admin (or super_admin) test account — this script never
// creates one. Bootstrap it once via:
//   1. Supabase Dashboard -> Authentication -> Users -> Add User
//      (Auto Confirm ON), e.g. admin-verify@learnora.dev
//   2. In the SQL Editor, run:
//      update profiles set role = 'admin' where email = 'admin-verify@learnora.dev';
//   (Same bootstrap shape as supabase/dev-seed/seed_dev_content.sql's dev
//   instructor account — this is the only manual, privileged step, and it
//   never touches this repo or any service_role key.)
//
// Usage:
//   ADMIN_VERIFY_EMAIL=admin-verify@learnora.dev ADMIN_VERIFY_PASSWORD=... \
//     node admin-web/scripts/verify-admin-write-flow.mjs
//
// Safe to re-run — every row it creates is prefixed "[verify]" and deleted
// at the end (best-effort, even on failure). Never touches the dev student
// account or the dev-seed content described in
// supabase/dev-seed/seed_dev_content.sql.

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
const ADMIN_EMAIL = process.env.ADMIN_VERIFY_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_VERIFY_PASSWORD;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (checked admin-web/.env).');
  process.exit(1);
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    'Missing ADMIN_VERIFY_EMAIL / ADMIN_VERIFY_PASSWORD. See this file\'s header comment for the one-time bootstrap steps.',
  );
  process.exit(1);
}

const admin = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const created = { ids: {} };
let failures = 0;

function ok(label, extra = '') {
  console.log(`OK    ${label}${extra ? ' — ' + extra : ''}`);
}
function fail(label, err) {
  failures++;
  console.error(`FAIL  ${label}: ${err?.message ?? err}`);
}

async function main() {
  const { data: signIn, error: signInErr } = await admin.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (signInErr) {
    fail('sign in as admin test account', signInErr);
    return report();
  }
  const { data: profile, error: profileErr } = await admin
    .from('profiles')
    .select('role')
    .eq('id', signIn.user.id)
    .single();
  if (profileErr || !['admin', 'super_admin'].includes(profile?.role)) {
    fail('admin test account role check', profileErr ?? new Error(`role is "${profile?.role}", expected admin/super_admin`));
    return report();
  }
  ok('signed in as admin test account', `role=${profile.role}`);

  // 1. Category -> subcategory
  const { data: category, error: catErr } = await admin
    .from('categories')
    .insert({ name: '[verify] Category', slug: `verify-category-${Date.now()}`, icon: 'flask-outline' })
    .select('id')
    .single();
  if (catErr) return fail('create category', catErr), report();
  created.ids.category = category.id;
  const { data: anonCat } = await anon.from('categories').select('id').eq('id', category.id).maybeSingle();
  anonCat ? ok('category visible to anon (mobile catalog)') : fail('category visible to anon', new Error('not visible'));

  const { data: subcategory, error: subcatErr } = await admin
    .from('subcategories')
    .insert({ category_id: category.id, name: '[verify] Subcategory', slug: `verify-subcat-${Date.now()}` })
    .select('id')
    .single();
  if (subcatErr) fail('create subcategory', subcatErr);
  else {
    created.ids.subcategory = subcategory.id;
    ok('create subcategory');
  }

  // 2. Instructor for the course (reuse the signed-in admin as instructor_id
  //    is only valid if admin also has an instructor_profiles row; simpler
  //    and equally valid: require an existing instructor account for this
  //    check, matching how a real admin would assign one from the picker.)
  const { data: instructor } = await admin.from('profiles').select('id').eq('role', 'instructor').limit(1).maybeSingle();
  if (!instructor) {
    fail('find an instructor account to assign', new Error('no instructor profile exists — create one first (e.g. the dev-instructor seed account)'));
  } else {
    const { data: course, error: courseErr } = await admin
      .from('courses')
      .insert({
        title: '[verify] Course',
        instructor_id: instructor.id,
        category_id: category.id,
        status: 'published',
      })
      .select('id')
      .single();
    if (courseErr) fail('create + publish course', courseErr);
    else {
      created.ids.course = course.id;
      const { data: anonCourse } = await anon.from('courses').select('id').eq('id', course.id).maybeSingle();
      anonCourse ? ok('published course visible to anon (mobile Courses tab)') : fail('published course visible to anon', new Error('not visible'));

      const { data: mod, error: modErr } = await admin
        .from('modules')
        .insert({ course_id: course.id, title: '[verify] Module' })
        .select('id')
        .single();
      if (modErr) fail('create module', modErr);
      else {
        created.ids.module = mod.id;
        const { data: lesson, error: lessonErr } = await admin
          .from('lessons')
          .insert({ module_id: mod.id, course_id: course.id, title: '[verify] Lesson', kind: 'article', article_body: 'verify', is_preview: true })
          .select('id')
          .single();
        if (lessonErr) fail('create lesson', lessonErr);
        else {
          created.ids.lesson = lesson.id;
          const { data: anonLesson } = await anon.from('lessons').select('id').eq('id', lesson.id).maybeSingle();
          anonLesson ? ok('preview lesson visible to anon (mobile curriculum)') : fail('preview lesson visible to anon', new Error('not visible'));
        }
      }
    }
  }

  // 3. Subject -> chapter -> topic
  const { data: subject, error: subjErr } = await admin
    .from('subjects')
    .insert({ category_id: category.id, name: '[verify] Subject', slug: `verify-subject-${Date.now()}`, status: 'published', price_etb: 0, price_usd: 0 })
    .select('id')
    .single();
  if (subjErr) fail('create + publish subject', subjErr);
  else {
    created.ids.subject = subject.id;
    const { data: anonSubject } = await anon.from('subjects').select('id').eq('id', subject.id).maybeSingle();
    anonSubject ? ok('free published subject visible to anon') : fail('free published subject visible to anon', new Error('not visible'));

    const { data: chapter, error: chapErr } = await admin
      .from('chapters')
      .insert({ subject_id: subject.id, title: '[verify] Chapter', status: 'published' })
      .select('id')
      .single();
    if (chapErr) fail('create chapter', chapErr);
    else {
      created.ids.chapter = chapter.id;
      const { data: topic, error: topicErr } = await admin
        .from('topics')
        .insert({ chapter_id: chapter.id, subject_id: subject.id, title: '[verify] Topic', kind: 'article', article_body: 'verify', is_preview: true })
        .select('id')
        .single();
      if (topicErr) fail('create topic', topicErr);
      else {
        created.ids.topic = topic.id;
        ok('create topic under subject/chapter');
      }
    }
  }

  // 4. Exam category
  const { data: examCategory, error: examErr } = await admin
    .from('exam_categories')
    .insert({ name: '[verify] Exam', slug: `verify-exam-${Date.now()}` })
    .select('id')
    .single();
  if (examErr) fail('create exam category', examErr);
  else {
    created.ids.examCategory = examCategory.id;
    const { data: anonExam } = await anon.from('exam_categories').select('id').eq('id', examCategory.id).maybeSingle();
    anonExam ? ok('exam category visible to anon (mobile QBank filters)') : fail('exam category visible to anon', new Error('not visible'));
  }

  // 5. Question + choices
  const { data: question, error: qErr } = await admin
    .from('questions')
    .insert({ prompt: '[verify] What is 2+2?', explanation: 'Basic arithmetic.', subject_id: created.ids.subject ?? null })
    .select('id')
    .single();
  if (qErr) fail('create question', qErr);
  else {
    created.ids.question = question.id;
    const { data: choices, error: choiceErr } = await admin
      .from('answer_choices')
      .insert([
        { question_id: question.id, text: '3', is_correct: false, sort_order: 0 },
        { question_id: question.id, text: '4', is_correct: true, sort_order: 1 },
      ])
      .select('id, is_correct');
    if (choiceErr) fail('create answer choices', choiceErr);
    else {
      created.ids.choiceIds = choices.map((c) => c.id);
      const { data: refreshed } = await admin.from('questions').select('correct_answer_id').eq('id', question.id).single();
      const correctChoiceId = choices.find((c) => c.is_correct).id;
      refreshed?.correct_answer_id === correctChoiceId
        ? ok('correct_answer_id trigger-synced from answer_choices')
        : fail('correct_answer_id trigger-synced', new Error('mismatch'));

      const { data: anonQuestion } = await anon.from('questions').select('id').eq('id', question.id).maybeSingle();
      anonQuestion ? ok('standalone question visible to anon (public QBank content)') : fail('standalone question visible to anon', new Error('not visible'));
    }
  }

  // 6. Test + test_questions
  if (created.ids.examCategory && created.ids.question) {
    const { data: test, error: testErr } = await admin
      .from('tests')
      .insert({ exam_category_id: created.ids.examCategory, title: '[verify] Test', status: 'published', price_etb: 0, price_usd: 0 })
      .select('id')
      .single();
    if (testErr) fail('create + publish test', testErr);
    else {
      created.ids.test = test.id;
      const { error: tqErr } = await admin.from('test_questions').insert({ test_id: test.id, question_id: created.ids.question });
      if (tqErr) fail('assign question to test', tqErr);
      else ok('assign question to test');

      const { data: anonTest } = await anon.from('tests').select('id').eq('id', test.id).maybeSingle();
      anonTest ? ok('published test visible to anon (mobile Tests catalog)') : fail('published test visible to anon', new Error('not visible'));

      // test_question_count is granted to `authenticated` only, not anon —
      // the mobile app never reaches a catalog screen unauthenticated
      // (app/index.tsx redirects straight to /sign-in), so this mirrors real
      // client usage. Verify that boundary from both sides: anon must be
      // refused, and an authenticated caller must get the real count.
      const { data: anonCountResult, error: anonCountErr } = await anon.rpc('test_question_count', { target_test_id: test.id });
      anonCountErr ? ok('test_question_count RPC refuses anon (authenticated-only by design)') : fail('test_question_count RPC should refuse anon', new Error(`expected permission error, got ${anonCountResult}`));

      const { data: countResult, error: countErr } = await admin.rpc('test_question_count', { target_test_id: test.id });
      if (countErr) fail('test_question_count RPC as authenticated', countErr);
      else countResult === 1 ? ok('test_question_count RPC returns correct count') : fail('test_question_count RPC', new Error(`expected 1, got ${countResult}`));
    }
  }

  // 7. Question of the Day
  if (created.ids.question) {
    const now = new Date();
    const { data: qotd, error: qotdErr } = await admin
      .from('home_questions_of_day')
      .insert({
        question_id: created.ids.question,
        starts_at: new Date(now.getTime() - 3600_000).toISOString(),
        ends_at: new Date(now.getTime() + 3600_000).toISOString(),
        is_active: true,
      })
      .select('id')
      .single();
    if (qotdErr) fail('schedule question of the day', qotdErr);
    else {
      created.ids.qotd = qotd.id;
      const { data: anonQotd } = await anon.from('home_questions_of_day').select('id').eq('id', qotd.id).maybeSingle();
      anonQotd ? ok('QOTD schedule visible to anon (mobile Home)') : fail('QOTD schedule visible to anon', new Error('not visible'));
    }
  }

  // 8. Promotion
  const { data: promotion, error: promoErr } = await admin
    .from('home_promotions')
    .insert({
      title: '[verify] Promotion',
      subtitle: 'verify',
      image_url: 'https://example.com/verify.png',
      type: 'announcement',
      target_type: 'none',
      start_date: new Date(Date.now() - 3600_000).toISOString(),
      end_date: new Date(Date.now() + 3600_000).toISOString(),
      is_active: true,
    })
    .select('id')
    .single();
  if (promoErr) fail('create active promotion', promoErr);
  else {
    created.ids.promotion = promotion.id;
    const { data: anonPromo } = await anon.from('home_promotions').select('id').eq('id', promotion.id).maybeSingle();
    anonPromo ? ok('promotion visible to anon (mobile Home carousel)') : fail('promotion visible to anon', new Error('not visible'));
  }

  // 9. Bundle (only if we have 2+ published courses; safe to skip otherwise)
  if (created.ids.course) {
    const { data: otherCourses } = await admin.from('courses').select('id').eq('status', 'published').neq('id', created.ids.course).limit(1);
    if (otherCourses && otherCourses.length > 0) {
      const { data: bundle, error: bundleErr } = await admin
        .from('course_bundles')
        .insert({ title: '[verify] Bundle', mode: 'specific', course_count: 2, bundle_price_etb: 0, bundle_price_usd: 0, is_active: true })
        .select('id')
        .single();
      if (bundleErr) fail('create bundle', bundleErr);
      else {
        created.ids.bundle = bundle.id;
        await admin.from('bundle_courses').insert([
          { bundle_id: bundle.id, course_id: created.ids.course },
          { bundle_id: bundle.id, course_id: otherCourses[0].id },
        ]);
        const { data: anonBundle } = await anon.from('course_bundles').select('id').eq('id', bundle.id).maybeSingle();
        anonBundle ? ok('bundle visible to anon (mobile Courses bundles)') : fail('bundle visible to anon', new Error('not visible'));
      }
    } else {
      console.log('SKIP  bundle check: fewer than 2 published courses available');
    }
  }

  // 10. Publish/unpublish visibility flip
  if (created.ids.course) {
    await admin.from('courses').update({ status: 'draft' }).eq('id', created.ids.course);
    const { data: stillVisible } = await anon.from('courses').select('id').eq('id', created.ids.course).maybeSingle();
    !stillVisible ? ok('unpublishing a course hides it from anon immediately') : fail('unpublish hides course', new Error('still visible'));
  }

  await report();
}

async function report() {
  await cleanup();
  console.log(failures === 0 ? '\nAll integration checks passed.' : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

async function cleanup() {
  const { ids } = created;
  // Delete in dependency order (children first).
  if (ids.bundle) await admin.from('bundle_courses').delete().eq('bundle_id', ids.bundle);
  if (ids.bundle) await admin.from('course_bundles').delete().eq('id', ids.bundle);
  if (ids.promotion) await admin.from('home_promotions').delete().eq('id', ids.promotion);
  if (ids.qotd) await admin.from('home_questions_of_day').delete().eq('id', ids.qotd);
  if (ids.test) await admin.from('test_questions').delete().eq('test_id', ids.test);
  if (ids.test) await admin.from('tests').delete().eq('id', ids.test);
  if (ids.choiceIds) await admin.from('answer_choices').delete().in('id', ids.choiceIds);
  if (ids.question) await admin.from('questions').delete().eq('id', ids.question);
  if (ids.topic) await admin.from('topics').delete().eq('id', ids.topic);
  if (ids.chapter) await admin.from('chapters').delete().eq('id', ids.chapter);
  if (ids.subject) await admin.from('subjects').delete().eq('id', ids.subject);
  if (ids.lesson) await admin.from('lessons').delete().eq('id', ids.lesson);
  if (ids.module) await admin.from('modules').delete().eq('id', ids.module);
  if (ids.course) await admin.from('courses').delete().eq('id', ids.course);
  if (ids.subcategory) await admin.from('subcategories').delete().eq('id', ids.subcategory);
  if (ids.category) await admin.from('categories').delete().eq('id', ids.category);
  if (ids.examCategory) await admin.from('exam_categories').delete().eq('id', ids.examCategory);
  console.log('\nCleanup: removed every row this script created.');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  cleanup().finally(() => process.exit(1));
});
