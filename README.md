# Driving school feedback portal

Students rate their instructors and the office. Each school has its own address, and only its owner sees the results. One portal admin adds and manages the schools.

Runs on the Cloudflare free plan: one Worker and one D1 database. No Supabase, no Vercel, no API keys.

| Address | Who uses it |
|---|---|
| `/alfa` | Students of the school "alfa" |
| `/alfa/admin` | The owner of that school |
| `/portal` | The portal admin: adds schools, sees all of them, makes a new owner password, pauses or deletes a school |

## പുതിയ സ്കൂൾ ചേർക്കാൻ

1. `/portal` തുറന്ന് sign in ചെയ്യുക.
2. **Add a school** അമർത്തി സ്കൂളിന്റെ പേര് നൽകുക. Address തനിയെ വരും, വേണമെങ്കിൽ മാറ്റാം.
3. **Copy the message for the owner** അമർത്തി WhatsApp-ൽ owner-ക്ക് അയക്കുക. എല്ലാ സ്കൂളിന്റെയും ആദ്യ password ഒന്നുതന്നെ. Owner-ക്ക് **Manage → Change password** വഴി മാറ്റാം.
4. Staff-ന്റെ പേര്, photo, logo എന്നിവ owner page-ൽ **Manage** തുറന്ന് ചേർക്കാം.

ആദ്യമായി `/portal` തുറക്കുമ്പോൾ ആദ്യത്തെ സ്കൂളിന്റെ owner password ചോദിക്കും. മറ്റാരും portal കൈവശപ്പെടുത്താതിരിക്കാനാണ് ഇത്.

## Adding a school (English)

1. Open `/portal` and sign in.
2. Press **Add a school** and type its name. The address is suggested and can be edited.
3. Press **Copy the message for the owner** and send it. Every school starts with the same owner password; the owner can change it under **Manage → Change password**.
4. Staff, photos, logo, colours and wording are set on the school's owner page under **Manage**.

The first time `/portal` is opened it asks for the owner password of the oldest school, so that nobody else can claim the portal. On a completely new database there is no school yet, so create the portal password straight after deploying.

## Deploying

Every push to the main branch goes online by itself through GitHub Actions (`.github/workflows/deploy.yml`). It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare token that may edit Workers Scripts, Cloudflare Pages and D1. The database and its tables are created on the first visit. Data from the earlier single-school version becomes the school `alfa`; its old `settings` and `images` tables stay in the database as a backup.

## Addresses

The portal is at `https://driving-feedback.pages.dev`, so ALFA is at `/alfa` there. That address is a small Cloudflare Pages project (`pages-link/`) which hands every request to the app through a service binding named `APP`. On `alfa-feedback.*` the front page still opens ALFA, so links sent out before the portal existed keep working.

## Who sends feedback

A student gives a name and mobile number, or chooses to send without a name. Each number can send one feedback per school; right after the name and number are entered, the app checks whether that number already sent feedback. If it did, the student is asked whether to update it ("Yes, update it") or keep the earlier feedback ("OK"). Updating loads the earlier ratings and comments so the student can edit them; saving replaces the old feedback. The lookup needs only the number, so anyone who knows a number can see that person's earlier feedback. Deleting feedback in the owner's panel also lets the number send again. Numbers are not verified by SMS, so anyone who knows a number could replace that person's feedback. Feedback without a name stores neither name nor number, and is limited to one a day per phone browser. The owner sees both kinds in separate sections.

## Forgotten password

- A school owner: open the school in `/portal` and press **Reset owner password**.
- The portal admin: in Cloudflare, open the D1 database, then **Console**, and run `DELETE FROM portal WHERE key = 'password'`. Open `/portal` and create a new one with the oldest school's owner password.

## Files

| File | What it does |
|---|---|
| `src/worker.js` | Server: schools, feedback, sign-in, results, Excel download, Telegram alerts |
| `public/school.html`, `student.js` | Student page |
| `public/owner.html`, `owner.js` | Owner page |
| `public/portal.html`, `portal.js` | Portal admin page |
| `public/index.html`, `home.js` | Front page |
| `public/common.js`, `staff.js` | Shared code: all pages; owner and portal pages |
| `public/results.js` | Results: top instructor, highlights and graphs by week, month or year |
| `public/style.css`, `road*.webp` | The design and its background photograph (AI-generated) |
| `public/anek-*.woff2` | Anek Malayalam typeface (SIL Open Font License, see `FONT-LICENSE.txt`) |
| `public/cutout.js`, `public/cutout/` | Removes the background from instructor photos in the owner's browser (MediaPipe, Apache 2.0) |
| `wrangler.jsonc` | Cloudflare settings |

Run it on a computer with `npm install` and `npm run dev`.
