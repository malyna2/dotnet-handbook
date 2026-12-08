# .NET Handbook — offline reader website

A self-contained, responsive website for the handbook. No build step, no server, no external dependencies.

## How to open

**Just double-click `index.html`** — it opens in your default browser and works from the local file.

> If your browser is strict about local files, run a tiny local server instead:
> ```bash
> cd site
> python3 -m http.server 8000
> # then open http://localhost:8000
> ```

## Features

- **Responsive** layout — sidebar collapses to a ☰ menu on phones/tablets.
- **Navigation** — full chapter list grouped by Part, plus a per-page section outline (right rail on desktop) and Prev/Next pager.
- **Search** — type in the top bar to search titles and full text.
- **Code blocks** — syntax highlighting for C#/bash/YAML, with a Copy button.
- **Reading settings** — the **Aa** button (top right) sets the theme (Auto, Light, Paper, Dark), the text size (85–160%) and the font (Sans, Wide = Verdana, Serif = Georgia). Choices are remembered in `localStorage` (`theme`, `text_size`, `font`).
- **Readable defaults** — 19px article text (18px on tablets, 17px on phones), lines of 65–70 characters, a dark grey dark theme with light grey text instead of near-black and near-white, and 5% larger text in the dark theme. Code blocks and tables can grow wider than the prose to fit their longest line, up to about 100 columns. On screens wider than 1920px, the chapter list, page and outline stay together in the middle.
- **Reading progress bar** and scroll-spy outline.
- **Bookmark arrow** — a red arrow in the left margin that points at the first line of the last block of text (paragraph, list, code block, table…) that is fully on screen and glides down with the bottom of the screen as you scroll. Drag it (or focus it and press ↑ / ↓) to rest it on another block: it then stays with that block until the bottom of the screen meets it again, after which it follows downwards once more. Scrolling up never pulls it up. One bookmark per chapter, saved in `localStorage` as `bm:<slug>` (the block's index, so it survives other window widths, text sizes and the other language); *Reset progress* removes it. It travels with the cross-device sync.
- **Cross-device progress sync** (optional) — when `sync-config.js` names a Supabase project, the **Aa** panel can sync reading progress between devices by nickname, with no password (`sync_nick` in `localStorage`). Setup and design: [`../supabase/README.md`](../supabase/README.md).

## English / Ukrainian editions

- The **EN / УКР** switch changes the entire site: chapter prose, navigation, search, buttons, reading-time labels and release notes.
- The first visit follows the browser's language (Ukrainian for `uk*`, English otherwise). The reader remembers your choice in `localStorage` under `site_lang`.
- Both editions ship with the site. English readers never download the Ukrainian bundle: `content.uk.js` loads only when that edition is chosen. Switching makes no translation API requests.
- Chapter URLs, section anchors, reading progress and release read marks are shared between languages. Your open chapter and reading position are preserved when switching.

### Updating translations
English source chapters live in `../chapters/`; complete Ukrainian translations use the same filenames in `../chapters/uk/`. Add and update both editions together, preserving heading structure, code samples and link destinations.

The build rejects missing translations, altered examples or heading structure, and source changes without a translation update. `../chapters/uk/_sources.json` is generated freshness metadata; do not edit it by hand.

## Regenerating the content

If you edit the chapters in `../chapters/`, rebuild the bundle:
```bash
python3 ../build_site.py
```
This regenerates `content.js`, `content.uk.js`, `../main.md` and `../main.uk.md`. From the repository root, also run `python3 verify/check_links.py`, `python3 verify/site/build_test.py` and `node --test verify/site/*.test.cjs`.

## Files
- `index.html` — the shell
- `style.css` — all styling (responsive, theming)
- `app.js` — Markdown renderer, highlighter, navigation, search, language switching
- `content.js` — the book content (generated from `../chapters/*.md`)
- `content.uk.js` — Ukrainian content with the same routes and heading IDs (loaded on demand)
