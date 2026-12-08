# Changelog

All notable changes to Tadá. Newest first. Dates are UTC.
Format loosely follows [Keep a Changelog](https://keepachangelog.com); versions follow [SemVer](https://semver.org) while in 0.x (minor = features, patch = fixes).
When you release: add an entry here, bump `VERSION` in `sw.js` and `APP_VERSION` in `js/main.js`.

## [Unreleased]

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
