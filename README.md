# ALFA DRIVING SCHOOL — Feedback & Performance Portal

A Vercel-ready version of the original premium navy-and-gold feedback application. The approved student-facing layout and flow are retained; the application branding and CSV export filename are updated to ALFA DRIVING SCHOOL.

## What is included

- Student can review multiple four-wheeler and two-wheeler instructors using the photo-card gallery.
- Each instructor review supports an independent 1–10 rating and written comment.
- **Save & Continue** stores the review in the browser draft and moves to the next selected instructor; it does not submit the whole feedback.
- Students can return and add more instructor feedback, optionally add Office & Admin feedback, review the summary, and submit everything once.
- Admin dashboard with private submitted feedback, staff performance averages, rating counts, leaderboard, office rating summary, instructor add/edit/archive, photo uploads, CSV export, school settings and password change.
- Supabase Postgres for permanent records and Supabase Storage for instructor photos.
- Vercel serverless API; no local JSON file or in-memory session storage.

## 1. Configure Supabase

1. Open your Supabase project.
2. Go to **SQL Editor → New query**.
3. Paste and run `supabase/migrations/001_initial_schema.sql`.
4. The script creates the tables, indexes, restrictive RLS policies, public instructor-photo bucket and starter instructor records.
5. In **Project Settings → API Keys**, copy the Project URL, publishable key, and your newly rotated secret key.

The publishable key is not currently required by the browser because all database operations go through the server API. Keep it available for future client-side Supabase features. **Never put the secret key in frontend code or commit it to Git.**

## 2. Deploy to Vercel

1. Upload/extract this folder into a GitHub repository, or import the project folder using Vercel.
2. In Vercel → Project → **Settings → Environment Variables**, add (the project URL and publishable key are already prefilled in `.env.example`):

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | `https://YOUR_PROJECT_REF.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | Your `sb_publishable_...` key |
   | `SUPABASE_SECRET_KEY` | Your **new** `sb_secret_...` key |
   | `ADMIN_USERNAME` | `admin` |
   | `ADMIN_INITIAL_PASSWORD` | A temporary strong password (recommended); if omitted, the first-time fallback is `2026` |
   | `SESSION_SECRET` | A random secret of at least 32 characters |

3. Deploy. The first successful login creates the initial admin account if the `admin_users` table is empty. Use the configured `ADMIN_USERNAME` and `ADMIN_INITIAL_PASSWORD` (or the fallback `admin` / `2026` if no initial password was configured).
4. Immediately open **Admin → Settings** and change the password to a strong unique password.
5. Test student submission and admin access before sharing the URL.

Generate a session secret locally with `openssl rand -hex 32` or a password manager. Do not use the example values in production.

## 3. Local development

Requires Node.js 20+ and a Vercel account/CLI. Copy `.env.example` to `.env.local`, fill in the environment values, then run:

```bash
npm install
npx vercel dev
```

Open the local URL printed by Vercel.

## Security notes

- The Supabase secret key is used only in the Vercel serverless function.
- Admin sessions are signed, HTTP-only, Secure, SameSite cookies with an eight-hour expiry.
- Passwords are stored as salted scrypt hashes, not plaintext.
- Browser access to the database tables is denied by RLS; the server API uses the secret key.
- Student reviews are private and only returned by the authenticated admin endpoint.
- Set a strong `ADMIN_INITIAL_PASSWORD` and `SESSION_SECRET` before first deployment. Never commit `.env.local`.

## Initial staff list

The original prototype's staff roster is retained as seed data: Jinosh, Sijimon and Anil for four-wheelers, plus two editable two-wheeler placeholders. Update the two-wheeler names and upload actual staff portraits under **Admin → Manage Staff**.

## Notes

The app uses the original approved dark navy / warm gold interface. It does not include a local JSON persistence fallback: Supabase must be configured and the SQL migration must be run before the hosted app can operate.
