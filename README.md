# MOM TO BEE!

Honey bee themed ceremony page: a 3D flight into a hive, then four short steps for guests. Cloudflare Pages (free plan) and one D1 database.

- Guests: `/`. Family page: `/family`, opened with a private link; only the hash of its key is in this code (`family-key.sha256`).
- Names, date, place and guests' answers are only in the database.
- Every push to the `honeybee-invite` branch goes online (`.github/workflows/deploy.yml`, repository secret `CLOUDFLARE_API_TOKEN`).
- Build: `npm ci && node build.mjs`.

## Sounds

- `src/bee.mp3`: looped and filtered from "bee fly" by soundmary, https://freesound.org/people/soundmary/sounds/194932/ (CC BY), by way of the ESC-50 dataset.
- Everything else is generated in `src/sound.js`. The family page can replace the music and the bee with uploaded files (kept in the database).
