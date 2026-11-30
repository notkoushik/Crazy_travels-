# Crazy Tours Travel

Travel storefront and operations console built with React, Express, and PostgreSQL. Customers can browse the catalog, save trips on their device, request a private quote, and track a request using its reference and the full phone number they supplied. Staff publish catalog changes and follow up on quotes, trip inquiries, callbacks, and support tickets.

## Run locally

Use Node 22.12 or later and a running local PostgreSQL server. On PowerShell, use `npm.cmd` in place of `npm` if script execution is restricted.

1. Run `npm ci`.
2. Create a local PostgreSQL database named `crazy_tours_db`, for example with `createdb -h 127.0.0.1 -U postgres crazy_tours_db`. Use your local role and password.
3. Copy `.env.example` to `.env.development.local` and fill in the local database credentials. Generate a unique admin passphrase of at least 16 characters and a separate signing secret of at least 32 characters. Keep this file out of version control. The local scripts read this file explicitly and require `DATABASE_URL` to be unset for setup.
4. Run `npm run setup:local`. This creates the schema and imports the repository catalog, including the 18 brochure packages, destinations, stays, reels, and Storefront Studio defaults. Setup preserves existing catalog edits and creates no sample customer records.
5. In one terminal run `npm run server`. In a second terminal run `npm run dev -- --port 8443 --strictPort` if the preview is not already running. The API listens on `127.0.0.1:5000`. Open [the storefront](http://127.0.0.1:8443/) or [the admin console](http://127.0.0.1:8443/#/admin). Sign in using the admin passphrase from the local environment file.

The portal is available directly at `/#/admin`. If the page loads with fixture catalog entries but submissions fail, verify that [the local API health check](http://127.0.0.1:8443/api/health) returns `{"status":"online"}` and that PostgreSQL and the API are running.

## Operations handoff

| Admin section | Customer effect |
| --- | --- |
| Destinations, Packages, Stays | Published listing edits appear on the corresponding customer pages. Add photos or a brochure before saving. A package can route WhatsApp to its specialist. |
| Offers | Customers see active offers. Use an ISO expiry date such as `2027-12-31` for automatic expiration and `Year-Round` or seasonal terms for recurring offers. Staff can still review expired records. |
| Reels | Published video, poster, review details, and rating appear in the customer reel viewer. |
| Storefront Studio | Edit hero copy and media, trending destinations, customization cards and categories, recommended packages, the editorial feature, featured stays, brand pillars, and milestones. Save each module, then refresh the homepage to preview the result. |
| Bookings & Vouchers | Quote submissions start as Pending and Unpaid. Staff review availability, arrange payment separately, and update booking status. Customers can see the updated status using their reference and full phone number. |
| Custom Trip CRM | Check this queue for trip inquiries, callback requests, and support tickets. Use the stored source and contact details to follow up and update the status. |
| Dashboard and Database Sync | Review the current booking and inquiry counts. Database Sync checks the connection and reloads records. |

The app records requests in PostgreSQL. Staff follow up through the CRM using the published phone or WhatsApp contact. An order reference is a quote receipt. There is no online payment collection or automated email/SMS delivery. Saved trips are stored in the customer's browser.

Photo and PDF uploads accept files up to 4 MB. Reels support MP4 and WebM. Review customer-facing copy, prices, moderation permissions, and approved media before publishing.

## Verification

With the API and frontend running against your dedicated local database:

```bash
npm run typecheck
npm run build
node ./node_modules/playwright/cli.js install chromium
npm run test:local
```

The Playwright suite changes local QA fixtures and restores them afterward. It verifies customer and admin flows in separate browser sessions. For a different local preview port set `CT_TEST_URL`. For an existing Chromium executable set `CT_CHROMIUM_PATH`. Use `npm run test:privacy` for the admin access subset.

## Supabase and production rollout

Prepare a staging database before switching the live connection. Back up existing tables first and apply reviewed, additive migrations, including the Storefront Studio tables and row-level security on customer records. The older `server/supabase_schema_and_seed.sql` rebuilds tables and is intended only for a disposable database.

Set `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `APP_URL`, `SMTP_USER`, and `SMTP_PASS` in the production environment. Admin sign-in uses an email and password. Password reset links are sent through Gmail SMTP and expire after 20 minutes. The initial hash provisions the account once, and password changes persist in PostgreSQL. See `.env.example` for the configuration names. Use a dedicated database role, verify the provider TLS certificate, and verify that Supabase Data API roles have no direct access to booking and inquiry records. Configure production proxy trust and shared rate limiting for login and lookup before publicly exposing them. The build currently disables search indexing through `.figma/make/site.json`. Enable it on the public domain once staging is approved.

On staging, repeat the customer submission, staff update, and customer lookup workflow. Confirm host routing, approved catalogs and contact details, large media on the chosen hosting plan, and backup/restore ownership before cutover.

## License

Private and proprietary. © Crazy Tours Travel.
