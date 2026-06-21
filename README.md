# RISE — No Second Life. No Second Chance.

A cinematic, dark-luxury motivational quotes site. Vanilla HTML/CSS/JS, no
build step, no dependencies beyond two Google Fonts.

## Running it

Just open `index.html` in a browser. For best results (so the particle
canvas and fonts behave identically to production), serve it locally instead
of using `file://`:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Folder structure

```
rise/
├── index.html        Markup only — structure and content
├── css/
│   └── style.css      All styling, animations, responsive rules
├── js/
│   ├── quotes.js       ← THE ONLY FILE YOU NEED TO TOUCH TO ADD QUOTES
│   └── script.js       App logic (rendering, animation, audio, particles)
└── README.md
```

## Adding your own quotes

Open `js/quotes.js`. It's a single array of plain objects:

```js
const QUOTES = [
  { text: "Discipline is choosing between what you want now and what you want most.", author: "" },
  { text: "Sleep when you're dead. Until then, work.", author: "Some Author" },
  // add as many as you like, in any order
];
```

- `text` — the quote itself. Keep it under ~25 words for the best visual
  rhythm (the typography is huge by design); longer quotes will still work
  but render smaller.
- `author` — optional. Leave it as an empty string `""` for unattributed
  lines; the UI will show nothing extra. If provided, it renders as
  `— Author Name`.

Save the file and refresh — no build step, no restart needed.

## Notes on the included quote set

The starter set mixes well-known, safely-attributable historical quotes
(Aristotle, Marcus Aurelius, Churchill, etc.) with original lines written
specifically for this project's voice. Feel free to delete any of them —
the array is yours to edit freely.

## Features

- Random quote on load, no consecutive repeats
- Spacebar → next quote
- Copy / Share / Favorite (saved in `localStorage`) / ambient sound toggle
- Word-by-word reveal animation, length-aware typography sizing
- Mouse-follow glow, parallax light beams, floating particle field, fog
- Live local-time + session-focus-timer HUD
- Fully respects `prefers-reduced-motion`
