# Learnora Admin Web

A production-oriented content-management console for the Learnora mobile app, built as a
standalone Vite + React + TypeScript single-page app. It talks to the **same Supabase
project** the mobile app uses, through the **same public anon key**, and is authorized by the
**same Postgres RLS policies** — there is no separate backend, no service_role key anywhere in
this app, and no parallel content model. A course, question, or promotion created here is the
exact row the mobile app's repositories read.

## Setup

```bash
cd admin-web
npm install
cp .env.example .env   # fill in the same Supabase URL/anon key the mobile app uses
npm run dev
```

Sign in with an existing `instructor`, `admin`, or `super_admin` account (see **Bootstrapping
the first admin account** below — this app cannot create one itself).

## Architecture

- **Auth/authorization** (`src/lib/auth.tsx`, `src/components/RequireAuth.tsx`): Supabase Auth
  session + the caller's `profiles.role`. The client-side route guard is UX only — the real
  boundary is Postgres RLS (`is_admin()` / `is_instructor()` / `is_instructor_of_course()`,
  defined in the mobile app's own migrations). A student who bypasses the UI guard gets empty
  tables and permission-denied writes everywhere, not real access.
- **Data access**: every page calls `supabase` (`src/lib/supabase.ts`) directly with the
  generated `Database` type (`src/lib/database.types.ts`, produced by
  `supabase gen types typescript --linked`) — there is no repository abstraction layer here
  the way the mobile app has one, because there's only ever one implementation (Supabase) to
  route to. Shared cross-page concerns (paginated lists, dropdown option fetchers, the
  question picker) are factored into `src/lib/usePagedList.ts`, `src/lib/options.ts`, and
  `src/components/QuestionPicker.tsx`.
- **Pagination**: every list backed by a potentially large table uses server-side
  `.range()` + `count: 'exact'` (`usePagedList`), never loads a full table into the browser.
- **Design**: hand-written CSS design tokens in `src/index.css` — no UI kit dependency, kept
  intentionally restrained (a CMS, not a marketing site).

## What's fully wired today

Categories, subcategories, courses (with modules/lessons/resources/video sources), the
Subject → Chapter → Topic medical-taxonomy tree, the unified Question model (with answer
choices, exam-category tagging, topic linking), exam categories, tests (with question
assignment and the catalog-safe `test_question_count` RPC), Question of the Day, promotions,
discounts, course bundles, instructor management (including promoting an existing student
account to instructor), and student/enrollment/purchase visibility. All of it reads and writes
the same 23 already-applied migrations (`supabase/migrations/001`–`023`) — no schema changes
were needed for any of this.

## QBank Products — pending migration

The task asked for an admin-managed, **purchasable QBank product** (a named question pool with
its own price, distinct from a Test's fixed question list and from a student's own
CustomModule). No such entity existed in the schema, so two new migrations were authored:

- `supabase/migrations/024_qbank_products.sql` — `qbank_products` (selection rules: exam
  category / subjects / chapters / topics / difficulty, never one row per question) +
  `qbank_product_purchases` (mirrors `bundle_purchases`: owner-read only, no client insert
  policy — a real payment flow writes it later, same boundary as every other purchase table)
  + `get_qbank_session_questions(product_id, session_size)`, a `SECURITY DEFINER` RPC that
  prefers questions the caller has never seen in `qbank_attempt_questions` and only repeats
  once the eligible pool is exhausted, gated by a new `has_qbank_product_access()` helper.
- `supabase/migrations/025_custom_module_attempts.sql` — closes a pre-existing gap where
  `customModuleRepository.submitCustomModuleAttempt` always threw in Supabase mode (no table
  existed to write to). Mirrors `qbank_attempts`/`qbank_attempt_questions` exactly.

**Neither migration has been applied to the live project yet** — applying schema changes to
the shared Supabase project is a privileged, hard-to-reverse action this build environment is
intentionally not allowed to take unattended. Run them yourself with:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

or paste each file into the Supabase Dashboard's SQL Editor. Until then, **QBank Products** in
the sidebar shows a clear "migration pending" banner instead of silently failing — it does not
pretend to be live. `admin-web/src/lib/supabaseUntyped.ts` is a deliberately temporary,
untyped Supabase client used only by that one page (since the generated `database.types.ts`
predates these tables); once you apply the migration, regenerate types
(`npx supabase gen types typescript --linked`) and delete it.

## Cloudflare (video/resource storage)

Not connected — no Cloudflare credentials exist anywhere in this environment. The
architecture is ready for it: `video_sources.provider` already supports `cloudflare_stream`
(alongside the existing mock providers) end-to-end in the schema, and the lesson/topic editors
in this app let you pick that provider and paste a Stream video UID today. What's **not**
built is the actual upload pipeline (Cloudflare Stream direct-creator-upload / R2 presigned
PUT). When credentials are available, add a small server boundary (an Edge Function — never
the browser) that mints upload URLs using the Cloudflare API token, and wire the lesson/topic
editors to call it instead of asking the admin to paste a UID by hand. Do not put a Cloudflare
API token in this app's `.env` — it is a browser bundle.

## Bootstrapping the first admin account

This app cannot create a Supabase Auth user or grant the first admin role — both require
Dashboard access or a service_role key, neither of which this environment has (by design: a
service_role key must never reach a browser bundle). One-time, same shape as the existing
`dev-instructor@learnora.dev` bootstrap in `supabase/dev-seed/seed_dev_content.sql`:

1. Supabase Dashboard → Authentication → Users → Add User (Auto Confirm ON).
2. SQL Editor: `update profiles set role = 'admin' where email = '<that email>';`

After that, every further promotion (student → instructor, or another admin → admin) can be
done from inside this app by an existing admin.

## Verification scripts

- `scripts/verify-anon-catalog-reads.mjs` — read-only, no credentials beyond the public anon
  key. Confirms every public-catalog table this app's dashboard/list pages depend on is
  reachable against the real linked project.
- `scripts/verify-admin-write-flow.mjs` — full write-path integration test (needs a real admin
  test account; see the file header). Creates one of every content type through the exact
  admin-authenticated path this app uses, confirms each is visible the way the mobile app's
  Supabase repositories would see it (published-catalog / anon-readable), then deletes
  everything it created.

## Known gaps / deliberately out of scope this pass

- Bulk CSV question import was not implemented — the question editor supports fast one-at-a-
  time authoring with duplicate-choice/answer validation, but no import pipeline yet.
  `answer_choices` writes go through a "replace the whole set" strategy (delete + reinsert) on
  edit, which is simple and correct for small per-question choice counts but is not the
  approach a bulk importer should reuse verbatim (it should insert in a single transaction/RPC
  and report row-level validation errors instead).
- Topic-level resource linking (`topic_resources`) has no UI yet — a Topic's video/article
  content and question links are fully editable, but attaching an existing Lesson resource to
  a Topic must be done via SQL/Dashboard for now. Lower priority since it only affects
  course-linked subjects (a QBank-only subject has no lessons/resources to link in the first
  place).
- No admin-facing attempt review/analytics screens (e.g. per-test score distributions) beyond
  the per-student attempt counts on the Student detail page — the schema supports building
  this later without a migration (`test_attempts`/`qbank_attempts` are already admin-readable).
- The production bundle is a single ~617 kB (163 kB gzipped) JS chunk — fine for an internal
  admin tool's first release, but worth route-level code-splitting if the page count keeps
  growing.
