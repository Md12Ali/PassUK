# PassUK

Practice for the UK driving theory test, the Life in the UK test and English B1/B2, explained in English, Bangla, Polish, Romanian, Urdu, Arabic and Turkish.

- `public/` the site: plain HTML, CSS and JavaScript, no build step. `content.js` holds the free questions, `i18n/` the translations, `world.js` the 3D scenes, `pictures.js` the road signs, moving road scenes, maps, timelines and listening clips used in questions.
- `server/` Express: accounts, the 90-day pass, saved progress, language pages, legal pages.
- `server/bank.enc` the paid questions, encrypted. The key and the readable files are not in this repository.

- `server/guides.js` the guides and course pages in English and Bangla (`/guides`, `/courses/...`, `/contact`). Update the "checked" date when you check the facts again.
- `public/sw.js` and `manifest.webmanifest` let people put the site on their phone's home screen.

## Run it

    npm install
    npm start          # http://localhost:3000

With no settings, the free site works and accounts and sales stay closed. Each part opens when its settings exist:

| Setting | Opens |
| --- | --- |
| `DATABASE_URL` | accounts and saved progress (any Postgres) |
| `BANK_KEY` | the paid questions |
| `FREE_ACCESS_EMAILS` | full access without paying, comma separated, for testers |
| `RESEND_API_KEY`, `MAIL_FROM` | password reset and the code when a device changes |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `BUSINESS_NAME`, `BUSINESS_ADDRESS`, `CONTACT_EMAIL` | sales, only when all are set along with the database and bank key |
| `PASS_PRICE_PENCE`, `PASS_DAYS` | price and length, 1999 and 90 by default |
| `SITE_URL` | your own domain, for example `https://example.co.uk` |
| `LAUNCHED=1` | lets search engines list the site. Leave it unset until you are ready |

Stripe webhook address: `/api/stripe/webhook`. Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`.

## Deploy on Render

New, Blueprint, choose this repository. `render.yaml` sets up one free web service.

## Test

    TEST_DATABASE_URL=postgres://localhost/empty_test_db npm test

## Change the paid questions

Edit the private files (`tr/` holds the translations, one line per question), and `facts/` (tables that `server/make-questions.js` turns into several questions each; add new lines at the end of a table only), then `BANK_KEY=... node server/build-bank.js <folder>` and commit `server/bank.enc`.
