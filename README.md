# Tadá

Words that pop. Two minutes at a time.

A playful flashcard web app for everyday Spanish (Spain and Latin America) German and Italian words. Static site: no build step, no account, no server. Progress lives in the browser; Settings has backup and restore.

**Live:** https://whattamenon.github.io/Tada/

## Run it locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Layout

- `index.html`, `css/`, `js/`: the app (ES modules). `css/tokens.css` is the design-system token set; `css/app.css` uses only those tokens.
- `data/es.js`, `data/de.js`: generated word lists. Edit `content/es.tsv` / `content/de.tsv`, then run `python3 tools/build-content.py` (needs `pip install wordfreq`).
- `audio/ll/`: human recordings from Lingua Libre. `audio/tts/`: Piper fallback clips.
- `sw.js`: offline cache. Bump `VERSION` on every release.

## Changes

See [CHANGELOG.md](CHANGELOG.md).

## Content status

Translations and example sentences are drafts written with AI help and still need a native speaker's review.

## Credits

- Word choice: [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer, CC BY-SA 4.0.
- Word recordings: [Lingua Libre](https://lingualibre.org) speakers via Wikimedia Commons (CC BY-SA 4.0, CC BY 4.0, CC0). Per-file credits in `content/ll-credits.json` and in the app's About screen.
- Fallback voices: Piper (carlfm, public domain; Thorsten, CC0).
- Fonts: Unbounded and Inter, SIL Open Font License.
