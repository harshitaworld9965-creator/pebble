# Verification — Supabase / Vercel conversion

## Completed
- Production Vite build succeeds.
- 19 inherited domain tests cover real-data activity, first achievements, task undo/recheck, exact résumé references, application-date/outcome corrections, source deletion, idempotency, Rest/energy rules, role exclusions and timezone/calendar validation.
- Additional server tests execute the real Supabase JavaScript client through an isolated HTTP transport: verified-user authentication, owner-scoped PostgREST requests, competing revision writes, duplicate retries, private upload finalization, signed URLs, wrong-owner paths, file signature rejection, forged file references and cross-origin requests.
- File validation checks size limits, content signatures and résumé/screenshot type restrictions.

## Not yet claimed
- A real user's sign-in, email confirmation/reset delivery, real Storage transfers and two-device sync require the chosen Supabase project and a user session.
- Live Vercel deployment, Android installation and the physical tablet keyboard are not proven by a local build or mocked SDK tests.
- Existing ChatGPT Sites/Cloudflare records are not migrated automatically.

The approved layout code and assets are retained from the previously inspected tablet/phone version. Platform-specific authentication and file paths have been replaced. No sample records or private documents are included.

## Conversion UI and runtime checks
The missing-configuration screen was checked in the browser. The new Supabase sign-in form was visually inspected at tablet portrait and phone sizes, and checked for horizontal overflow at 800×1280, 1280×800, 390×844 and 360×800 using a local UI-only configuration. No account was created and no credentials were submitted. The Vercel Node adapter was tested with parsed JSON and streamed local requests, including method and request-size rejection. All 32 automated tests pass. The UI-only configuration and viewport harness are excluded from the deliverable.

## PostgreSQL ownership-policy checks
The exact setup.sql was executed twice in an isolated embedded PostgreSQL engine with test-only Supabase-compatible auth/storage schema fixtures. Four tests confirmed repeatable setup, private bucket limits, workspace owner-only reads/writes, blocked owner reassignment, anonymous denial, file ownership with an intentionally broad competing Storage policy, and immutable Pebble files without changing other buckets. These tests use a real PostgreSQL policy engine; they do not simulate a hosted Supabase Auth or Storage service. No real Supabase project was modified.

## Daily counter and Response Tracker — 12 December 2026

- 48 automated tests pass, including real embedded PostgreSQL backfill/RLS tests,
  owner-scoped Supabase SDK transport tests, simultaneous increments, conflicting
  manual edits, retries after lost responses, durable deduplication beyond 40
  saves, IST date boundaries and independent application/response analytics.
- The data migration is tested for parity with the runtime upgrade, preservation
  of original records, and repeatability without resetting already edited counts.
- Local production build passes. The existing bundle-size advisory remains.
- Isolated browser checks use synthetic workspace data and mocked API transport;
  no test clicks modify production. Checked at 360, 390, 768, 1024 and 1440 pixels
  with light and dark themes, no horizontal page overflow or JavaScript errors.
- Browser flows cover +1/+5/+10, decrement, inline manual counts, earlier-day
  editing, response creation without an extra application, separate rejection and
  earlier-application tabs, Progress, a committed save with a lost response and
  idempotent retry, and rollover while the page remains open at midnight IST.
- Hosted authenticated write behaviour is verified by the API tests, not by
  creating disposable records in the user's production workspace.
