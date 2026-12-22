# PassUK launch checklist

Status as of 2026-12-22. Tick each item only when it is done and checked on the live site.

## Done in the code
- [x] Accounts: sign-up, login, one device at a time, device-change code by email, password reset, export, delete.
- [x] Login codes: asking again does not reset the wrong-guess counter.
- [x] Per-email limit: 15 tries per 15 minutes on login, forgot and reset.
- [x] Pass button: signed-out visitors go to sign-up first.
- [x] Stripe webhook checks the signature; refunds take the pass back.
- [x] Paid questions stored encrypted (`server/bank.enc`).
- [x] Legal pages: privacy, terms, refunds. Disclaimer: not connected to DVSA, Home Office or any test provider.
- [x] Free questions: 14 theory, 24 Life in the UK, 5 English.
- [x] Life in the UK: one page per chapter; history eras with timeline and practice questions.
- [x] Tests: 9 passing against Postgres 16.

## You need to do (settings and accounts)
- [ ] Postgres on Render. Check the plan: free Postgres databases expire, so use a paid plan for real customers.
- [ ] `BANK_KEY`, the same key that opens `server/bank.enc`. Without it, no paid content.
- [ ] `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (webhook URL: `/api/stripe/webhook`; events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`).
- [ ] `BUSINESS_NAME`, `BUSINESS_ADDRESS`, `CONTACT_EMAIL`. Sales stay off until all are set.
- [ ] `RESEND_API_KEY`, `MAIL_FROM`. Without email, password reset does not work, and the device-change check is skipped.
- [ ] `SITE_URL` (your domain) and `LAUNCHED=1` only when you are ready for search engines.
- [ ] Test the full payment in Stripe test mode before live keys.

## You need to check (content and law)
- [ ] Privacy, terms and refunds text: have a lawyer or a consumer adviser read them. The 14-day cancellation wording must match UK consumer rules. This is not legal advice.
- [ ] Practice questions and history facts: check against the official handbook and a second reader.
- [ ] Hazard perception: the site has 3 practice clips. The official test has 14. Make sure no page promises 14 practice clips.
- [ ] VAT: confirm the threshold position when sales grow.

## Known gaps (not blocking, but do soon)
- [ ] Email is required for the device-change check. Without it, anyone with the password can switch devices (limited to 3 switches in 30 days).
- [ ] Sign-up says "email already exists". This reveals which emails have accounts.
- [ ] No "sign out other devices" button, no two-factor login.
- [ ] Accessibility not tested with a screen reader or on a real phone.
- [x] Bangla: history era titles and chapter labels. Dates and facts are still English.
- [ ] Video clips and more pictures are not made yet.
