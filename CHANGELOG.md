# Changelog

All notable changes to Tadá. Newest first. Dates are UTC.
Format loosely follows [Keep a Changelog](https://keepachangelog.com); versions follow [SemVer](https://semver.org) while in 0.x (minor = features, patch = fixes).
When you release: add an entry here, bump `VERSION` in `sw.js` and `APP_VERSION` in `js/main.js`.

## [Unreleased]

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
