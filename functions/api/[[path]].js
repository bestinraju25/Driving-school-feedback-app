// Lets the same app also run on Cloudflare Pages, whose addresses look like name.pages.dev.
// Bind the same D1 database there, with the variable name DB.
import app from '../../src/worker.js';
export const onRequest = c => app.fetch(c.request, c.env, { waitUntil: p => c.waitUntil(p) });
