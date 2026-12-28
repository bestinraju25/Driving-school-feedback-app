# MOM TO BEE!

Honey bee themed ceremony page: a 3D flight into a hive, then four short steps for guests. Cloudflare Pages (free plan) and one D1 database.

- Guests: `/`. Family page: `/family`, opened with a private link; only the hash of its key is in this code (`family-key.sha256`).
- Names, date, place and guests' answers are only in the database.
- Every push to the `honeybee-invite` branch goes online (`.github/workflows/deploy.yml`, repository secret `CLOUDFLARE_API_TOKEN`).
- Build: `npm ci && node build.mjs`.
