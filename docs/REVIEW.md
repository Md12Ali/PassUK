# PassUK review from five points of view

Reviewed 2026-12-22 on `main`. Tests: 9 passing against Postgres 16.

## 1. Customer
- Good: free questions open with no account; the pass price and the 90-day length are shown; a disclaimer says PassUK is not DVSA or the Home Office.
- Gap: a customer must sign up before the pass button goes further. The reason (one device at a time) is not explained on the pricing block. Add one sentence there.
- Gap: the refund and cancellation rules must be readable before payment. The consent tick text should link to the refunds page.
- Gap: free users cannot see what the full pass has in each section. The pricing block gives counts; add a short sample question per course.

## 2. Software engineer
- Good: no build step; server and tests exist; payment is verified with Stripe signatures; paid content is encrypted; tests use a real database.
- Done now: CI workflow runs the tests on every push and pull request.
- Gap: the front-end script is one long file (`public/app.js`, about 230 long lines). Split it into modules before adding more features.
- Gap: no browser tests. A small Playwright run would catch broken buttons on phones.
- Gap: login codes and the device check depend on email. Make email a hard requirement in production.

## 3. Life in the UK advisor
- Good: five chapters match the official handbook names; each chapter has a page; history has nine eras with dates.
- Gap: the history dates were written from memory. Each date needs a check against the handbook before launch.
- Gap: the other four chapters have one paragraph each. They need the same depth as history.
- Gap: Bangla text for chapter pages is English. Customers who prefer Bangla will see English headings.

## 4. DVSA theory test officer (government view)
- The theory test is run by DVSA (not DVLA). The site uses DVSA correctly.
- Good: the disclaimer says the site is independent of DVSA, the Home Office and any test provider.
- Gap: the hazard practice has 3 clips. The official test has 14 clips with 15 hazards. No page should say the practice matches the real test.
- Gap: the copy quotes pass marks (43/50 theory, 44/75 hazard, 18/24 Life in the UK). Check each figure against the official page before launch.
- Gap: practice material must not copy DVSA clips or the official question bank.

## 5. English B1 tutor
- Good: English B1 and B2 questions, speaking tasks with a timer, and reading lessons with quizzes.
- Gap: the English free set has 5 questions for 9 topics. Add one per topic.
- Gap: speaking tasks need a sample answer for each one, so a learner can compare.
- Gap: listening clips are text-to-speech only. Check the voice quality and the speed control on phones.
