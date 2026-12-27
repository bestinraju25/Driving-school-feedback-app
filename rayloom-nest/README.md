# Rayloom Nest

Online shop with a 3D storefront, checkout, order tracking and an owner panel. Runs on the Cloudflare free plan: one Worker (`src/worker.js`) and one D1 database. Every push to the `rayloom-nest` branch goes online through GitHub Actions, which needs the repository secret `CLOUDFLARE_API_TOKEN`.

- Shop: `/`, order pages: `/order/<token>`, owner panel: `/admin`
- Items, prices, stock, photos, payment keys and delivery charge are all set in the owner panel and kept in the database, not in this code.
- Payments: Razorpay (confirmed by the server with Razorpay), UPI to the owner's ID (checked by the owner), cash on delivery.
- The owner creates the first password at `/admin` with the setup code (its hash is in `src/worker.js`). If it is lost: in the D1 console run `DELETE FROM settings WHERE key='password'; DELETE FROM sessions;` and open `/admin` with the setup code.
- Run locally: `npm install`, `npm run dev`.
