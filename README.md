# Pebble
Little steps. Bigger possibilities.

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
