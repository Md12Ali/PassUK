# PassUK

Learn for UK tests in one place: driving theory, Life in the UK, and English B1/B2.
Site languages: English, Bangla, Turkish.

## Run it
Serve the folder, for example `python3 -m http.server`, then open the address it prints. There is no build step.

- `index.html`: page, text, translations, quiz
- `world.js`: the 3D journey and the 3D junction lesson, modelled in code
- `vendor/`: three.js 0.160.0 (MIT)
- `fonts/`: Anek Bangla (SIL Open Font License)

If a device cannot show 3D, the page falls back to a plain version by itself.

## What works
- Language switch, with translations under each English question
- 18 free practice questions with explanations
- A 3D journey that drives as you scroll
- One 3D theory lesson (turning left at a junction) with three camera views, including the driver's seat
- One free lesson in each course

## Not built yet
- Accounts, one-device sign-in and Stripe subscriptions. The Subscribe button only shows a message.
- Locked lessons, mock tests and further videos

Do not put paid lessons in `index.html`: anyone can read them there. Serve them only after a server has checked the subscription.
Bangla and Turkish text needs a check by a fluent speaker before launch.
