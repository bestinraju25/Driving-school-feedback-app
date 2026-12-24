# ALFA Driving School: student feedback app

Students rate their instructors and the office. Only the owner sees the results.

Runs on the Cloudflare free plan: one Worker and one D1 database. No Supabase, no Vercel, no API keys.

## ഓൺലൈൻ ആക്കാൻ (ഒരു തവണ മാത്രം)

1. [dash.cloudflare.com](https://dash.cloudflare.com)-ൽ free account എടുക്കുക.
2. **Workers & Pages → Create → Import a repository** തുറന്ന് GitHub connect ചെയ്യുക.
3. ഈ repository തിരഞ്ഞെടുക്കുക. Project name `alfa-feedback` എന്നുതന്നെ വേണം. മറ്റൊന്നും മാറ്റാതെ **Deploy** അമർത്തുക. Database തനിയെ ഉണ്ടാകും.
4. **ഉടനെ** കിട്ടിയ link-ന്റെ അവസാനം `/admin` ചേർത്ത് തുറന്ന് owner password ഉണ്ടാക്കുക. ആദ്യം തുറക്കുന്ന ആൾക്കാണ് password ഉണ്ടാക്കാൻ കഴിയുക.
5. **Manage → People and office**-ൽ രണ്ട് two-wheeler instructor-മാരുടെ പേരും എല്ലാവരുടെയും photo-യും ചേർക്കുക.
6. `/admin` ഇല്ലാത്ത link വിദ്യാർത്ഥികൾക്ക് അയക്കുക.

## Deploying (English)

1. Create a free Cloudflare account.
2. Open **Workers & Pages → Create → Import a repository** and connect GitHub.
3. Pick this repository, keep the project name `alfa-feedback`, change nothing else, and deploy. The database and its tables are created automatically.
4. Straight away, open `/admin` on the new address and create the owner password. Whoever opens it first sets the password.
5. Every later push to the main branch redeploys the app. The saved feedback is kept.

## The alfa-feedback.pages.dev address

A Cloudflare Pages project named `alfa-feedback` holds one small file, `pages-link/_worker.js`. It hands every request to the app through a service binding named `APP`, so both addresses always show the same version and the same feedback. It needs no update when the app changes.

## Changing the design

Sign in at `/admin` and open **Manage**: school name, logo, background photo, colour, the words students see (English and Malayalam) and the highlights students can tick. Changes appear at once; nothing needs to be deployed.

## Forgotten password

In Cloudflare, open the D1 database, then **Console**, and run `DELETE FROM settings WHERE key = 'password'`. Open `/admin` at once and create a new one. Feedback is not affected.

## Files

| File | What it does |
|---|---|
| `src/worker.js` | Server: saves feedback, sign-in, results, Excel download, Telegram alerts |
| `public/index.html`, `student.js` | Student page |
| `public/admin.html`, `owner.js` | Owner page |
| `public/results.js` | Results: top instructor, highlights and graphs by week, month or year |
| `public/style.css`, `road*.webp` | The design and its background photograph (AI-generated) |
| `public/anek-*.woff2` | Anek Malayalam typeface (SIL Open Font License, see `FONT-LICENSE.txt`) |
| `public/cutout.js`, `public/cutout/` | Removes the background from instructor photos in the owner's browser (MediaPipe, Apache 2.0) |
| `wrangler.jsonc` | Cloudflare settings |

Run it on a computer with `npm install` and `npm run dev`.
