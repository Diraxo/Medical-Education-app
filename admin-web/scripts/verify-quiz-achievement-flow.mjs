// Development-only end-to-end integration test for the new Quiz authoring
// and Achievement catalog Admin Web surfaces (see admin-web/src/pages/quizzes,
// admin-web/src/pages/achievements). Same shape and credentials as
// verify-admin-write-flow.mjs: signed in as a real admin (anon key + RLS,
// never service_role), reads back the way the mobile app's repositories
// would (src/services/supabase/repositories/quizRepository.ts,
// notificationRepository.ts's achievement read). Cleans up every row it
// creates, in dependency order, whether or not the run succeeded.
//
// Also specifically exercises the fix in
// supabase/migrations/026_quiz_question_visibility.sql: a question added to
// a quiz only via the quiz_questions join table (not the question's own
// direct quiz_id FK) must inherit that quiz's course-access gate — visible
// when the course is free, hidden when it isn't and the viewer has no
// access. Before 026 is applied, the "hidden" half of that check fails,
// which is expected and tells you the migration still needs applying.
//
// Usage:
//   ADMIN_VERIFY_EMAIL=... ADMIN_VERIFY_PASSWORD=... \
//     node admin-web/scripts/verify-quiz-achievement-flow.mjs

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
  console.error('Missing ADMIN_VERIFY_EMAIL / ADMIN_VERIFY_PASSWORD.');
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
  const { error: signInErr } = await admin.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (signInErr) {
    fail('sign in as admin test account', signInErr);
    return report();
  }
  ok('signed in as admin test account');

  // ---- Fixtures: category -> free published course -> module -> lesson ----
  const { data: instructor } = await admin.from('profiles').select('id').eq('role', 'instructor').limit(1).maybeSingle();
  if (!instructor) {
    fail('find an instructor account to assign', new Error('no instructor profile exists'));
    return report();
  }
  const { data: category, error: catErr } = await admin
    .from('categories')
    .insert({ name: '[verify-quiz] Category', slug: `verify-quiz-cat-${Date.now()}`, icon: 'flask-outline' })
    .select('id')
    .single();
  if (catErr) return fail('create category', catErr), report();
  created.ids.category = category.id;

  const { data: freeCourse, error: freeCourseErr } = await admin
    .from('courses')
    .insert({ title: '[verify-quiz] Free Course', instructor_id: instructor.id, category_id: category.id, status: 'published' })
    .select('id')
    .single();
  if (freeCourseErr) return fail('create free published course', freeCourseErr), report();
  created.ids.freeCourse = freeCourse.id;

  const { data: paidCourse, error: paidCourseErr } = await admin
    .from('courses')
    .insert({
      title: '[verify-quiz] Paid Course',
      instructor_id: instructor.id,
      category_id: category.id,
      status: 'published',
      price_etb: 500,
      price_usd: 10,
    })
    .select('id')
    .single();
  if (paidCourseErr) return fail('create paid published course', paidCourseErr), report();
  created.ids.paidCourse = paidCourse.id;

  const { data: mod, error: modErr } = await admin.from('modules').insert({ course_id: freeCourse.id, title: '[verify-quiz] Module' }).select('id').single();
  if (modErr) return fail('create module', modErr), report();
  created.ids.module = mod.id;

  const { data: lesson, error: lessonErr } = await admin
    .from('lessons')
    .insert({ module_id: mod.id, course_id: freeCourse.id, title: '[verify-quiz] Lesson', kind: 'article', article_body: 'verify', is_preview: false })
    .select('id')
    .single();
  if (lessonErr) return fail('create lesson', lessonErr), report();
  created.ids.lesson = lesson.id;

  // ---- Quiz 1: lesson-scoped on the free course, exactly the Admin Web flow ----
  const { data: quiz, error: quizErr } = await admin
    .from('quizzes')
    .insert({
      title: '[verify-quiz] Lesson Quiz',
      course_id: freeCourse.id,
      scope: 'lesson',
      lesson_id: lesson.id,
      kind: 'lesson_check',
      passing_score_percent: 70,
    })
    .select('id')
    .single();
  if (quizErr) return fail('create lesson-scoped quiz', quizErr), report();
  created.ids.quiz = quiz.id;
  ok('create lesson-scoped quiz');

  // Admin Web's QuizEditorPage syncs lessons.quiz_id on save — replicate that
  // write here since this script talks to Supabase directly, not through the UI.
  const { error: linkErr } = await admin.from('lessons').update({ quiz_id: quiz.id }).eq('id', lesson.id);
  if (linkErr) fail('link quiz to lesson (lessons.quiz_id)', linkErr);
  else ok('link quiz to lesson (lessons.quiz_id)');

  const { data: lessonCheck } = await admin.from('lessons').select('quiz_id').eq('id', lesson.id).single();
  lessonCheck?.quiz_id === quiz.id
    ? ok('lessons.quiz_id round-trips — the field mobile Lesson.quizId actually reads')
    : fail('lessons.quiz_id round-trips', new Error(`expected ${quiz.id}, got ${lessonCheck?.quiz_id}`));

  // Standalone, unattached question (no subject/topic/quiz_id) — added to the
  // quiz purely via quiz_questions, the "add existing question" admin flow.
  const { data: question, error: qErr } = await admin
    .from('questions')
    .insert({ prompt: '[verify-quiz] 2+2?', explanation: 'Arithmetic.' })
    .select('id')
    .single();
  if (qErr) return fail('create question', qErr), report();
  created.ids.question = question.id;
  const { data: choices, error: choiceErr } = await admin
    .from('answer_choices')
    .insert([
      { question_id: question.id, text: '4', is_correct: true, sort_order: 0 },
      { question_id: question.id, text: '5', is_correct: false, sort_order: 1 },
    ])
    .select('id');
  if (choiceErr) return fail('create answer choices', choiceErr), report();
  created.ids.choiceIds = choices.map((c) => c.id);

  const { error: qqErr } = await admin.from('quiz_questions').insert({ quiz_id: quiz.id, question_id: question.id, sort_order: 0 });
  if (qqErr) return fail('add existing question to quiz (quiz_questions)', qqErr), report();
  ok('add existing question to quiz (quiz_questions)');

  // ---- Read back exactly how mobile quizRepository.ts does ----
  const QUIZ_QUESTIONS_SELECT = 'sort_order, questions(*, answer_choices(id, sort_order))';
  const { data: mobileLesson } = await anon.from('lessons').select('id, quiz_id').eq('id', lesson.id).maybeSingle();
  mobileLesson?.quiz_id === quiz.id
    ? ok('anon (mobile, free course) reads lesson.quizId')
    : fail('anon reads lesson.quizId', new Error(`got ${JSON.stringify(mobileLesson)}`));

  const { data: mobileQuiz } = await anon.from('quizzes').select('*').eq('id', quiz.id).maybeSingle();
  mobileQuiz ? ok('anon (mobile) reads the quiz row (has_course_access via free course)') : fail('anon reads quiz row', new Error('not visible'));

  const { data: mobileQuestions, error: mobileQErr } = await anon.from('quiz_questions').select(QUIZ_QUESTIONS_SELECT).eq('quiz_id', quiz.id).order('sort_order');
  if (mobileQErr) fail('anon reads quiz_questions', mobileQErr);
  else {
    const resolved = (mobileQuestions ?? []).map((r) => r.questions).filter(Boolean);
    resolved.length === 1 && resolved[0].id === question.id
      ? ok('anon (mobile quizRepository.listQuestions shape) reads the added question through quiz_questions')
      : fail(
          'anon reads added question through quiz_questions',
          new Error(`expected 1 resolved question, got ${resolved.length} — migration 026 may not be applied yet`),
        );
  }

  // ---- Quiz 2: module-scoped on the PAID course, to prove the visibility fix cuts both ways ----
  const { data: paidMod, error: paidModErr } = await admin.from('modules').insert({ course_id: paidCourse.id, title: '[verify-quiz] Paid Module' }).select('id').single();
  if (paidModErr) fail('create module on paid course', paidModErr);
  else {
    created.ids.paidModule = paidMod.id;
    const { data: paidQuiz, error: paidQuizErr } = await admin
      .from('quizzes')
      .insert({ title: '[verify-quiz] Paid Module Quiz', course_id: paidCourse.id, scope: 'module', module_id: paidMod.id, kind: 'practice_test', passing_score_percent: 60 })
      .select('id')
      .single();
    if (paidQuizErr) fail('create module-scoped quiz on paid course', paidQuizErr);
    else {
      created.ids.paidQuiz = paidQuiz.id;
      const { data: paidQuestion, error: paidQErr } = await admin.from('questions').insert({ prompt: '[verify-quiz] paid-course-only question' }).select('id').single();
      if (paidQErr) fail('create question for paid quiz', paidQErr);
      else {
        created.ids.paidQuestion = paidQuestion.id;
        await admin.from('quiz_questions').insert({ quiz_id: paidQuiz.id, question_id: paidQuestion.id, sort_order: 0 });

        const { data: anonPaidQuiz } = await anon.from('quizzes').select('id').eq('id', paidQuiz.id).maybeSingle();
        !anonPaidQuiz ? ok('anon cannot read a quiz on a paid course they have no access to') : fail('anon should not read paid-course quiz', new Error('was visible'));

        const { data: anonPaidQuestion } = await anon.from('questions').select('id').eq('id', paidQuestion.id).maybeSingle();
        !anonPaidQuestion
          ? ok('026 fix confirmed: quiz_questions-only question on a paid course is hidden from anon (not leaked as "unattached")')
          : fail(
              '026 fix: paid-course quiz_questions-only question should be hidden from anon',
              new Error('was visible — migration 026_quiz_question_visibility.sql is not applied yet'),
            );
      }
    }
  }

  // ---- Achievement catalog ----
  const { data: achievement, error: achErr } = await admin
    .from('achievements')
    .insert({ title: '[verify-quiz] 7-Day Streak', description: 'Study 7 days in a row.', icon: 'flame-outline', kind: 'streak_milestone' })
    .select('id')
    .single();
  if (achErr) fail('create achievement', achErr);
  else {
    created.ids.achievement = achievement.id;
    ok('create achievement');
    const { data: anonAchievement } = await anon.from('achievements').select('id, title, kind').eq('id', achievement.id).maybeSingle();
    anonAchievement ? ok('anon (mobile achievement catalog read) sees the achievement') : fail('anon reads achievement', new Error('not visible'));

    const { error: updErr } = await admin.from('achievements').update({ description: 'Study 7 days in a row, updated.' }).eq('id', achievement.id);
    updErr ? fail('edit achievement', updErr) : ok('edit achievement');
  }

  await report();
}

async function report() {
  await cleanup();
  console.log(failures === 0 ? '\nAll quiz/achievement integration checks passed.' : `\n${failures} check(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

async function cleanup() {
  const { ids } = created;
  if (ids.achievement) await admin.from('achievements').delete().eq('id', ids.achievement);
  if (ids.paidQuiz) await admin.from('quiz_questions').delete().eq('quiz_id', ids.paidQuiz);
  if (ids.paidQuestion) await admin.from('questions').delete().eq('id', ids.paidQuestion);
  if (ids.paidQuiz) await admin.from('quizzes').delete().eq('id', ids.paidQuiz);
  if (ids.paidModule) await admin.from('modules').delete().eq('id', ids.paidModule);
  if (ids.quiz) await admin.from('quiz_questions').delete().eq('quiz_id', ids.quiz);
  if (ids.choiceIds) await admin.from('answer_choices').delete().in('id', ids.choiceIds);
  if (ids.question) await admin.from('questions').delete().eq('id', ids.question);
  if (ids.quiz) await admin.from('quizzes').delete().eq('id', ids.quiz);
  if (ids.lesson) await admin.from('lessons').delete().eq('id', ids.lesson);
  if (ids.module) await admin.from('modules').delete().eq('id', ids.module);
  if (ids.paidCourse) await admin.from('courses').delete().eq('id', ids.paidCourse);
  if (ids.freeCourse) await admin.from('courses').delete().eq('id', ids.freeCourse);
  if (ids.category) await admin.from('categories').delete().eq('id', ids.category);
  console.log('\nCleanup: removed every row this script created.');
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  cleanup().finally(() => process.exit(1));
});
