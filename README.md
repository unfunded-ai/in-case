<p align="center"><img src="docs/computer-home.webp" alt="In Case on a computer: twelve parts filled and the Something happened? button" width="820"></p>

<h1 align="center">In Case</h1>

<p align="center"><b>If something happens to you, everything your family needs is here.</b></p>

<p align="center"><a href="https://unfunded.ai/in-case/"><b>unfunded.ai/in-case</b></a> · <a href="https://unfunded.ai/in-case/try/">Try it with a made-up family</a> · <a href="https://unfunded.ai/in-case/setup/">How to use it</a> · Any phone, tablet or computer</p>

---

If you end up in the hospital, or you die, the people closest to you face a hundred questions on the worst day of their lives. Where is the will? Who is the doctor? Which bills come out by themselves? Who feeds the dog tonight?

**In Case keeps the answers in one private place, in your own words,** with a list of what to do first. When something happens, your family opens it, picks **In the hospital** or **Has died**, and gets a short list: what to do today, this week and this month.

No account. Nothing to install. Nothing you write is ever sent to unfunded.ai.

<table><tr><td align="center" width="25%"><img src="docs/home.webp" alt="Your In Case" width="200"><br><sub>Your In Case</sub></td><td align="center" width="25%"><img src="docs/something-happened.webp" alt="What happened?" width="200"><br><sub>Something happened?</sub></td><td align="center" width="25%"><img src="docs/hospital.webp" alt="While they are in the hospital" width="200"><br><sub>Today's steps</sub></td></tr></table>

## What it keeps

Twelve parts: money, insurance, home, cars, bills that keep coming, people to call, digital life, papers, health, pets, wishes, and letters for each person in your own words. Type what you know, or take a photo of a paper and check what In Case read. Print the handbook, so it is on paper too.

## Share one thing

You are in the hospital and the neighbor is feeding the dog. Open the dog's page, press **Share** and send just that page by text message, email or any app on your phone. You see the exact words before they go. Passwords and account numbers are left out unless you tick them. It goes straight from your device to theirs, never through unfunded.ai.

## How it works

1. **Start by** pressing **Start In Case** at [unfunded.ai/in-case](https://unfunded.ai/in-case/). A blank In Case opens in your browser, like a blank form.
2. **Write down** on paper the six words it shows. They are the only key. Then type them once to check.
3. **Save by** pressing **Save my In Case**. One locked file, called In Case, lands on your computer. That file is yours. Keep it in iCloud Drive, Dropbox or on a USB stick.
4. **Next time,** double-click the In Case file. It opens right there, with no internet and without unfunded.ai. On a phone, open unfunded.ai/in-case/open and choose it.

Every step, in plain words: [unfunded.ai/in-case/setup](https://unfunded.ai/in-case/setup/)

**Who keeps it?** You do. The file holds the whole app, locked with your six words (Argon2id and AES-GCM). unfunded.ai only hands out the blank In Case and never sees what you write. Anyone with the file and all six words can open everything, which is the point: your family needs it when you can't answer.

## For people who read code

- `src/` is the app: `app.js` (the screens), `lock.js` (locking with the six words), `read.js` (reading photos of papers, on the device), `words.js` (the word list).
- `build.mjs` makes `dist/public/home.html`, the one file that holds the whole app and is what unfunded.ai/in-case/open serves, plus `index.html`, an online version.
- `worker/` is an optional online version for your own free Cloudflare account (`wrangler.toml`). Most people never need it.

Build: `npm ci --include=dev`, then `npm run build`. The page at unfunded.ai/in-case/open is the file `dist/public/home.html` this makes, byte for byte. Download the page, build it yourself and compare. Credits for the parts it uses: [THIRD-PARTY.md](THIRD-PARTY.md).

---

<p align="center"><a href="https://unfunded.ai/in-case/"><b>unfunded.ai/in-case</b></a> · <a href="https://unfunded.ai/apps/">All the apps</a> · <a href="https://unfunded.ai/journal/">Journal</a> · <a href="LICENSE">License</a></p>

<p align="center">Free for personal use (PolyForm Noncommercial 1.0.0): read it, change it, share it, just don't sell it.<br>Made at <a href="https://unfunded.ai"><b>unfunded.ai</b></a>. Real software by one person. AI writes the code: <a href="https://unfunded.ai/about/">how it is made</a>.</p>
