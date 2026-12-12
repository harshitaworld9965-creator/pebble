# Pebble
Count the effort. Track the opportunities.

A private, tablet-first career workspace with Today, My Work, Job Hunt and Progress. Start with **START_HERE.md** for the exact local, Supabase, GitHub and Vercel setup.

## Stack
React 19, Vite, plain JavaScript/CSS, Supabase Auth + Postgres + private Storage, and Node-based Vercel API functions. Dependencies are pinned and the lockfile is included. No paid AI provider or scraping service is needed.

## Structure
- `src/PebbleApp.jsx` and `src/styles.css`: the approved four-screen UI, forms, task controls, analytics and responsive layouts.
- `src/AuthScreen.jsx`, `src/main.jsx`, `src/supabase.js`: email/password sign-in, account creation, reset flow, session updates, API authentication and direct private uploads.
- `lib/domain.js`: pure deterministic source-record rules, suggestions, activity projection and analytics.
- `api/`: Vercel endpoints for workspace saves and file finalization.
- `server/`: authenticated Supabase access, revision-based atomic writes, file validation and the Node request adapter. Uses a per-request publishable-key client with the user's verified JWT; it never uses a service-role key.
- `supabase/setup.sql`: the Pebble table, owner RLS, private bucket, ownership guards and immutable-upload policies.
- `public/`: character vectors, fonts/license, PWA icons, service worker and offline page.
- `tests/`: pure domain tests, request/file tests and SDK integration tests using an isolated fake Supabase transport. Additional tests run the exact setup SQL and ownership policies in an isolated embedded PostgreSQL engine with auth/storage fixtures. They do not contact production or claim to prove hosted Auth/Storage behaviour.

## Data
One owner-scoped workspace document stores authoritative records. Project/task updates, application timeline changes and related facts commit together with a revision check. Stale forms keep their original revision, preventing background refresh from hiding conflicting edits. Activity and milestones are derived; no generic activity-event table or duplicate counters are maintained.

Each résumé version has its own immutable Storage path. Direct uploads avoid sending large file bodies through Vercel functions. The finalization endpoint downloads the uploaded private object with the user's authorization, checks its contents and expected path, then links it to a source record. Responses provide signed preview/download links valid for ten minutes; normal foreground refresh renews them. A referenced résumé family cannot be deleted by the app.

Server-side upload validation can reject an already transferred object. Abandoned or rejected uploads can remain as unreferenced private objects; they do not enter analytics. This version does not run an automatic orphan-cleanup job. Removing a source file through the app removes the corresponding object after the revision-checked save succeeds. Storage failures during deletion do not roll back the already saved record.

Other apps can share the same Supabase project. Pebble uses its own table, bucket and auth storage key, and its restrictive bucket guards preserve isolation even when another app has broad permissive Storage policies. Auth accounts are still project-wide, so an existing account can be reused. No other app's schema, records or authentication settings are changed automatically.

## Application counts and responses

Today opens with an IST daily application counter: +1 / +5 / +10, subtract one,
and inline manual edits for today or any earlier date. Counts start at zero on
new days without deleting history. Week totals use Monday–Sunday; months use
calendar months in IST. No company, role or résumé is required to count effort.

Individual opportunities now belong to the Response Tracker. It supports
recruiter replies, assessments, interviews, offers, rejection and withdrawal.
Rejected records have a separate tab; existing unresponded applications are in
Earlier applications, and saved jobs remain available. Original fields, exact
résumé versions, files, timeline history and record IDs are retained. Creating,
editing or removing response records never adjusts application counts.

`dailyApplications` and durable `counterRequests` live in the existing
owner-protected workspace JSON. Counter additions retry revision conflicts
against the latest workspace; retries keep their original request ID. Manual
replacements compare the original daily count, preserving concurrent edits.
All other workspace saves keep their existing revision conflict protection.

The repeatable data migration in `supabase/migrations/` backfills one application
per existing non-empty `application_date`, grouped by date. It adds fields without
rewriting original records. The server also upgrades legacy documents on read,
and saves the upgraded document with the next mutation. Existing workspace RLS,
Storage policies, bucket and Supabase project remain unchanged. No background
midnight job is needed: the current day is derived from IST, including while the
app stays open overnight and when it resumes from the background.

Application analytics use daily counts across all roles. Response, interview and
offer totals use their respective event dates; active opportunities exclude
rejected, withdrawn, accepted and no-response records. Period ratios compare
period event totals with period application effort, so replies can relate to older
applications. The dashboard response rate uses lifetime totals. Unknown submission
dates remain unknown and no submissions are inferred from responses.
