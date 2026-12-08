# UX Audit: Tadá v0.4 web app

**Perspective**: UX Engineer
**Date**: 2026-12-08
**Scope**: the built app in this repo (js/main.js, js/session.js, js/store.js, css/app.css), walked through in headless Chrome at 320×568, 390×844 and desktop.

## Summary
Tadá lets someone pick Spanish or German, play 20-card rounds (tap to flip, swipe or press got it / barely / missed), see a result screen, browse their words and see how many they can say. No account; progress lives in the browser, with a backup file.

## User journey map
| # | Step | Status |
|---|------|--------|
| 1 | Splash, Welcome, "Show me" (or restore a backup) | OK |
| 2 | Pick language, then Spanish variant | OK |
| 3 | First card: "Here's the trick" intro, idle wiggle and swipe hints | OK |
| 4 | Flip, hear the word or sentence, answer | OK |
| 5 | Mis-swipe (wrong direction) | FAIL: no undo, the wrong answer is saved and shapes scheduling |
| 6 | End round early (X / Esc) | OK: ends gently, answers kept |
| 7 | Result screen, then Done or One more round | OK (white result card in v0.4) |
| 8 | After round 1: "Know some already?" placement | OK |
| 9 | Play tab between rounds | WARN: one heading and one button; nothing to look at or learn from |
| 10 | Play tab when caught up | WARN: says "All caught up" but not when new words arrive |
| 11 | Spot a wrong translation during a round | WARN: can only flag later, from Words |
| 12 | Finish all 100 words | FAIL: no next deck; "Next up: First 100" stays forever |
| 13 | Restore a backup over existing progress | FIXED in v0.4: now asks first, naming the date and word counts |
| 14 | Reset app | OK (added in v0.4, confirms and offers a backup first) |
| 15 | Safari clears site data after 7 days away | WARN: backup is the only safety net and nothing prompts it (decided: no nudges) |

## Verdict: APPROVE WITH CHANGES

## Critical issues
| # | Issue | Step | Impact | Fix |
|---|-------|------|--------|-----|
| 1 | No undo after an answer | 5 | Swipes are easy to fire by mistake; a wrong "missed" or "got it" quietly changes when the word returns, and the user knows it | 4-second "Undo" toast after each answer (also Z / Backspace on desktop) |
| 2 | Content ends at 100 words | 12 | A daily user exhausts new words in about a week at 15 a day; the app then only reviews | Add the next decks (Next 100, then themed sets) before sharing widely |
| 3 | Restore overwrote progress without asking | 13 | One wrong file pick wiped current progress | Fixed in v0.4 |

## Recommendations
| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| 1 | Home (Play) is sparse | Little reason to open it besides the button; no preview of what is coming | See the home ideas card in the thread |
| 2 | "All caught up" has no "when" | User does not know if coming back later helps | Add "New words tomorrow" or "5 words to refresh tomorrow" |
| 3 | Flag only from Words | Mistakes are noticed on the card, then forgotten | Small flag button on the card back |
| 4 | "Next up: First 100" on Play links to Words | Reads like a button to start the next deck | Rename to the deck's progress ("First 100 · 4 strong") or make it open the deck |
| 5 | Hidden words have no list | Hard to bring one back | "Hidden words" row in Settings, like Flagged words |
| 6 | Safari 7-day wipe | Silent data loss for iPhone users who do not install | Call navigator.storage.persist() silently (no nudge, so it keeps decision Q1-B) |

## Nice-to-haves
| # | Suggestion | Rationale |
|---|------------|-----------|
| 1 | Auto-play the word on flip (setting) | Hearing it without reaching for the speaker builds pronunciation |
| 2 | Typed answer for recall cards (optional) | Makes "can say" stricter for people who want it |
| 3 | Practise a chosen set from Words (e.g. only Learning) | Power users want targeted drills |
| 4 | Phrase deck (short everyday sentences) | Natural step after single words |
| 5 | Dark mode | Already planned for the next version |
| 6 | French and Italian | Content-only add; structure is ready |
| 7 | Native wrapper | iPhone haptics and real reminders need it |

## Interaction consistency check
Sheets, rows and toasts behave the same everywhere. Destructive actions (Reset, Restore over progress) now both confirm with named consequences and action-labelled buttons. Settings rows all open something; toggles act at once. One deviation: the Play tab's "Next up" row looks like the Words tab's deck row but navigates instead.

## Verdict details
- Discoverability: PASS (intro + idle hints cover swipes)
- Flow completeness: CONCERNS (deck end, caught-up state)
- Error recovery: CONCERNS (no undo for answers)
- Feedback and status: PASS
- Consistency: PASS
