# Pebble — Supabase + Vercel edition

This is the complete React 19 + Vite + JavaScript project. It uses Supabase email/password authentication, Postgres and a private Storage bucket, with two Vercel API functions. It has no ChatGPT Sites, Cloudflare, Wrangler, D1, R2, Next.js or TypeScript dependency.

## 1. Connect Supabase once

Use an existing Supabase project or create your own. This app creates only its own `pebble_workspaces` table and `pebble-files` bucket; it can share a project with another app.

1. In your project's **SQL Editor**, paste and run `supabase/setup.sql`.
2. Find your **Project URL** and **publishable API key** (a legacy `anon` key also works).
3. Copy `.env.example` to `.env.local` and replace the two placeholder values.
4. In **Authentication → URL Configuration**, add `http://127.0.0.1:5173` and `http://localhost:5173` to the allowed redirect URLs before testing confirmation or password-reset links. If the project is shared with another app, keep that app’s existing Site URL.

Never use a secret key or `service_role` key in these values. Pebble needs only the public project URL and publishable key; owner policies protect the records and files.

## 2. Open locally

Use Node 22.13 or later (Node 24 also works). Open this folder in VS Code, then run:

```powershell
npm ci
npm run dev
```

Open the address printed in the terminal, normally http://127.0.0.1:5173. This local address is normal. Create an account or sign in with your Supabase email/password. If email confirmation is enabled, confirm the email first. When using the same Supabase project and account, your local app and deployed app share the same records.

There is no local SQLite database or local migration command.

## 3. Commit to GitHub

From this project folder:

```powershell
git init
git add .
git commit -m "Build Pebble with Supabase and Vercel"
```

Create an empty repository in your GitHub account, then use GitHub's shown commands to add the remote and push. `.gitignore` excludes dependencies, builds, local credentials and Vercel account settings. Keep `package-lock.json`, `vercel.json`, `api/`, `server/` and `supabase/setup.sql` committed.

## 4. Deploy on Vercel

1. In Vercel, choose **Add New → Project** and import this GitHub repository.
2. Use framework **Vite**, build command **npm run build**, and output directory **dist**. `vercel.json` supplies the configuration for the API functions.
3. Add both environment variables with the same values from `.env.local`:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable / legacy anon key |

4. Deploy. The same values are available to the browser build and the Vercel API functions. No server secret is required.
5. In Supabase **Authentication → URL Configuration**, add your final Vercel URL to the allowed redirect URLs. For a dedicated Pebble project you can also set Site URL to that URL. For a shared project, keep the existing Site URL; Pebble explicitly supplies its own return URL for confirmation and password reset.
6. Open your Vercel URL and sign in with the same account on laptop/tablet/phone. You can install the PWA from your browser's install menu when available.

After future pushes, Vercel builds your latest code automatically. Changing either environment variable requires a new Vercel deployment and a local dev-server restart.

## Important details

- Uploads go directly to Supabase Storage, then the API validates the file and links the exact immutable version. Vercel functions receive only small metadata, not the file upload body. Supported files are up to 10 MB.
- Data is private to the authenticated owner. API requests verify the access token through Supabase Auth; no development sign-in bypass exists.
- Records from the older ChatGPT-hosted or SQLite edition are not automatically imported. This package does not include your private records, passwords or uploaded documents. The older hosted app is left intact.
- Do not deploy only the `dist` folder to static hosting: the `api` and `server` source folders must be present in the GitHub repository for Vercel to build the serverless functions.
- Full offline editing is not promised. Private records require a connection; the service worker only caches non-private artwork and an offline page.

## Verify

```powershell
npm test
npm run build
```

Read `VERIFICATION.md` for which checks have actually been performed.
