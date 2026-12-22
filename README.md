# PassUK

Learn for UK tests in one place: driving theory, Life in the UK, and English B1/B2.
Languages: English, Bangla, Polish, Romanian, Urdu, Arabic, Turkish. Urdu and Arabic run right to left.

## Run it
Serve the folder, for example `python3 -m http.server`, then open the address it prints. There is no build step.

- `index.html`: page and styles
- `content.js`: all English study content (topics, questions, signs, notes)
- `i18n/*.js`: one file per language, same ids as `content.js`. Missing text falls back to English
- `app.js`: language switch, practice, mock tests, hazard scoring, stopping distances
- `world.js`: the 3D journey, hazard clips and junction lesson, modelled in code
- `vendor/`: three.js 0.160.0 (MIT). `fonts/`: Anek Bangla and Vazirmatn (SIL Open Font License)

If a device cannot show 3D, the page falls back to a plain version by itself.

## Add a language
Copy an `i18n` file, translate the values, and add the code to `langs` in `content.js` (and to `rtl` if needed).

## What works
- 43 practice questions with explanations: 14 theory (6 with road signs), 24 Life in the UK, 5 English
- Timed mock tests: Life in the UK (24 questions, 45 minutes) and a short theory test (14 questions, 16 minutes)
- 3 hazard perception clips scored 0 to 5, with a zero for constant clicking
- Stopping distances, key fact for all 14 theory topics and 5 handbook chapters, 3D junction lesson

## Not built yet
- Accounts, one-device sign-in and Stripe payments. The Subscribe button only shows a message
- Full lessons and a larger question bank

Do not put paid content in these files: anyone can read them. Serve it only after a server has checked the subscription.
Every translation needs a check by a fluent speaker before launch, and the study facts need a check against the official books.
