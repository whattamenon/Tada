# Changelog

All notable changes to Tadá. Newest first. Dates are UTC.
Format loosely follows [Keep a Changelog](https://keepachangelog.com); versions follow [SemVer](https://semver.org) while in 0.x (minor = features, patch = fixes).
When you release: add an entry here, bump `VERSION` in `sw.js` and `APP_VERSION` in `js/main.js`.

## [Unreleased]

## [0.7.0] - 2026-12-11

### Changed
- Play screen redesigned to three things: the heading ("Ready when you are"), the current pack card and the Play button.
- "This week" is now a small header ("This week" with "3 days · 60 cards") with seven small tomato bars beside it, Monday first. A taller bar means more cards that day; days without a round show a short grey stub. On phones narrower than 360px the header text is a little smaller so both fit on one line. Still fresh every Monday, no streak.
- The pack card is white with the pack name, "8 / 50 strong" and a thin ink progress bar. It now sits above the Play button.

### Removed
- The "New this round" peek card.
- The round preview (the "5 new · 10 to refresh" legend and the coloured strip).

### Fixed
- Updates show up sooner: the service worker now checks GitHub Pages for a changed file every time, instead of using the browser's cached copy for up to 10 minutes.

### Added
- Each round's card count is saved per day (last 60 days) for the week bars. Days played before 0.7.0 have no count, so they show a mid-height bar.

## [0.6.0] - 2026-12-09

### Added
- Play screen: "This week" row with seven day dots (Monday first) that light up on days you played, plus a line like "3 days this week". It starts fresh every Monday and never counts a streak or marks a missed day.

### Fixed (contrast check, WCAG AA)
- Example-sentence translations, credit lines and plural notes on coloured cards went from 75% to 90% opacity: 4.0 to 5.0 on tomato, 4.0 to 5.1 on cobalt, 4.4 to 5.7 on pink. All now pass 4.5:1.
- The "Tap the words you know" placement button was ink at 40% opacity (3.6:1). It's now soft ink on tint (6.0:1).
- Focus rings were cobalt everywhere, which disappeared on cobalt cards and the unlock screen (1:1) and was faint on the tomato end screen (1.9:1). They're now ink on tomato, sun, pink and jade and paper on cobalt (5.5:1 or more).
- Toggles: the off track was light grey (1.5:1). It's now soft ink with a white knob (7.2:1), and on is jade with an ink knob (7.1:1).
- Segmented controls (New words a day, Words filters): the selected pill was white on beige (1.2:1). It's now ink with paper text.
- Small phones (under 700px tall) hide the peek card so the Play button stays on screen.

## [0.5.0] - 2026-12-09

### Added
- Italian: First 100 everyday words (no grammar words, no conjugation notes), each checked against the wordfreq top 10,000 and woven by word type like Spanish and German. Italy flag and a grave-accent card pattern. Audio uses the phone's Italian voice (no human clips yet). Translations and sentences are drafts that need a native check.
- Play screen: a peek card for a word from your next round (tap to flip, speaker to hear it). It shows the round's first new word, or the next new word coming up, or a word you know well. Below it, a preview of the round as 20 squares with a legend (to refresh, new words, to practise). The Play button starts exactly the round you previewed.
- All caught up now says when to come back, for example "Come back tomorrow for 15 new words and 6 to refresh."
- Flag a mistake straight from the back of a card (small flag icon). The round waits while the sheet is open.
- Word packs that unlock one by one: the next pack opens once you've met every word in the current one, with a "New pack unlocked" screen. First pack after First 100: Food and drink (50 words each in Spanish, German and Italian, drafts that need a native check). Topic packs allow words up to the wordfreq top 25,000, because everyday topic words like fork or lemon are rarer in text than in life.
- Words tab lists your packs, newest first, plus the locked next pack and how many words are left to meet.

### Changed
- Answer labels are now Knew it, Almost and Not yet (were Got it, Barely, Missed), on buttons, swipe hints, stamps, the end screen and keyboard help.
- The end screen is tomato, the same as the splash flood (was pink).
- Elided Italian articles display without a space (l’acqua).

## [0.4.0] - 2026-12-08

Third round of tester feedback.

### Changed
- End screen: the numbers and the colour quilt now sit in one white card on the pink screen, instead of see-through tiles. Each number has a small dot in its verdict colour; unanswered squares are pale grey. The "Almost yours" word chips are solid white.
- Fullscreen fit: the phone-width frame with rounded corners now only appears on computers with a mouse. Phones and tablets always get the full screen, with no dark edges. Page background is paper, and older browsers get a 100vh fallback.
- Small phones (under 360px wide): the Missed / Barely / Got it keys get a little more room so labels never clip. Short screens get less space above the end-screen title.
- Installed app status bar matches the paper background.

### Added
- Settings > Your data > Reset Tadá: clears everything on this browser after a confirmation that says what will go and offers "Save a backup first".
- Restoring a backup when you already have progress now asks first, showing the backup's date and both word counts.
- UX audit report in `reviews/audit-as-ux-eng.md` with the next features list.

## [0.3.0] - 2026-12-08

Second round of tester feedback.

### Changed
- Audio: a plain speaker icon now sits right next to the word and next to the example sentence, on the card and in the word sheet. The "Hear it" / "Word" / "Sentence" pills and "Tap the sentence to hear it" are gone.
- Missed / Barely / Got it buttons redesigned: solid ink keys with a bold icon in the verdict colour and an Unbounded label, replacing the white pills with coloured dots. Icon-only mode uses the same keys as round buttons. (Design-system log updated.)
- Copy pass across the app (playful-magician voice, shorter, consistent terms): "Here's the trick" intro, "New · take a guess", "Almost yours:" on the end screen, "Every answer is saved", "Shake up · 10 cards", "Skip 3 words ahead" in placement, clearer empty states in Words, "Sound and feel" in Settings, variant descriptions without grammar terms, and a paused-words hint that says how to turn them back on.
- Words tab uses one set of labels: New, Learning, Strong.

## [0.2.0] - 2026-12-08

Changes from the first tester feedback.

### Changed
- Flip is now a 3D turn of the card only. The card's back carries the colour and the language's accent pattern; the screen no longer floods. (Design-system log updated: replaces Color Flood flip and Motion A flood.)
- Starter decks rebuilt from everyday words: grammar words (ser, estar, sein, werden and similar) and verb-conjugation notes are gone. Words are still chosen and ranked with wordfreq (the build checks each is in its top 10,000) and woven so a round mixes things, actions, greetings and describing words.
- Spanish (Latin America) gets its own words where they differ, starting with carro for coche.
- The example sentence is plain text. Word and sentence audio now sit in two small buttons ("Word", "Sentence"), so swiping over the sentence no longer plays it.
- Swipes can start anywhere on the card, including on the audio buttons; a tap on a button stays a tap.
- Settings: "Replay swipe hints" is now "Show how it works again".

### Added
- One-time "How it works" card before the very first card: tap to flip, swipe right / up / left, or use the buttons.
- Idle help: if a card sits unflipped for 5 seconds it gives a small wiggle and "Tap to flip" pulses; if the answer sits for 6 seconds the swipe hints appear.

## [0.1.0] - 2026-12-08

First playable build.

### Added
- Static web app, ready for GitHub Pages (no build step, ES modules, relative paths).
- Animated splash (letters pop, spark lands, tomato flood), skippable with a tap.
- First run: Welcome, pick a language, pick Spain or Latin America (Spanish only), straight into the first round. "Been here before? Restore a backup" on Welcome.
- Rounds of 20 cards: colour-flood flip in a rotating palette with a diacritic pattern per language, swipe right / up / left or press Got it / Barely / Missed, swipe "tick" at the commit point, missed cards return once, new words marked "New · have a guess", swipe hints on the first 3 cards ever, buttons shrink to icons after 3 rounds.
- Scheduling: overdue reviews first, then new words (recognise card, then a recall card two cards later), topped up with the shakiest words. A word turns strong when recalled right on two different days.
- End screen: "Tadá!" with gold chips for words that turned strong (otherwise "Good round" with the closest words), got it / barely / missed tiles, 20-square colour quilt, Done and One more round. Quitting early shows a short end screen and keeps progress.
- "Know some already?" placement after the first round.
- Milestones at 10, 25, 50, 100 and 250 strong words.
- Play tab with language chip and sheet (switch or add a language), drill of the 10 wobbliest words when nothing is due.
- Words tab: search (accent-insensitive, Spanish/German or English), filters, word sheet with audio, sentence, last 5 answers, I already know this, Don't show this word, Flag a mistake.
- Me tab: words you can say, can-say vs recognise bar, list quilt, per-language rows.
- Settings: new words a day (5/10/15/20/Pause, default 15), sounds, vibration (Android only), replay swipe hints, Spanish variant, flagged words, save / restore backup file, install steps, about and open data credits.
- Content: First 100 Spanish and First 100 German words ranked by wordfreq; glosses, notes and sentences drafted with AI help, pending native review.
- Audio: Lingua Libre human recordings where available (credited on the card), then the device's own voice for the chosen variant, then Piper fallback clips.
- Sound pack A (paper and marimba, rising notes on a streak, no sound on a miss) and haptics map A on Android.
- Keyboard: Space flips, arrows answer, S plays the word, Esc ends the round.
- Desktop: phone-width app centred on an ink field.
- Offline: service worker caches the app; audio is cached as it plays.
- Accessibility: reduced-motion variants (cross-fade instead of flood), screen-reader labels and live announcements, focus-trapped sheets, 48px targets; axe-core check with 0 violations.
