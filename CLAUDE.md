# Pixel Type

An app for making animated pixel-art text (later icons, and picture-to-pixel video), built for fun. Clips export with a see-through background or on green. Its own app, not a game.

## Where things live

- `src/engine.js`: draws one frame of a clip into a small pixel grid. Shared by the app preview and the exporter; keep it free of browser and Node APIs.
- `src/fonts/`: `brick`, `quill`, `wire`, `gummy`, `bubble`, `diner` (and `scroll`, its upright cut), `gothic`, `melody`, `groovy`, `doodle` are hand-placed text grids (`#` is a pixel). The rest are drawn by `stroke.js` from the letter strokes in `skeleton.js`; their pen settings and each font's best-fit animations are in `index.js`. Joined handwriting strokes are in `script.js`. `slant.js` leans a hand-placed font.
- `src/icons.js`: our own pixel icons, 12x12 text grids drawn in one colour. `iconArt` makes the coloured versions (tones, shadow, tile); a version is written `heart@3sq@ff4d6d`. Newer icons are in `src/icon-sets/`, one file per theme; `node scripts/icon-sheet.js out.png [first] [count]` draws them on a sheet. `src/pictures.js`: multi-colour pictures, 16x16.
- `src/scenes.js`: what sits behind the text. Skies, scenery and moving effects, all drawn by code.
- `src/characters.js`: code-drawn people and robots. `drawBody` poses a faceless figure from a small skeleton (moves in `pose`) in a side, front or back view; the fight moves (guard, flip, knockdown, tired and so on) are in `pose` but not in `MOVES`, so only Pixel Cinema uses them; `drawFace` draws a portrait with a reaction, and `pickReaction` chooses one from a line of speech. Shown in the Illustration view's Characters and Dialogue tabs; not yet part of clips or exports.
- `src/gif.js`: reads a GIF, redraws it as pixel art (fewer pixels, one shared palette) and writes it back as a GIF. No outside library. It can also crop to a shape from `GIF_SHAPES` (circle, square, wide, tall, heart, star, hexagon) with a zoom, see-through outside the shape. `GIF_TINTS` redraws a GIF in shades of one colour. The gallery's Filters panel (colours, shape, tint, kept in local storage, shape circle by default) applies to every gallery GIF. Used by the Pixel Gif view, which is reached only from the footer link and has its own top bar (its name, and Gallery, Convert a GIF and Saved GIFs in place of the main views). Saved GIFs are kept in the browser's IndexedDB (`pixel-type`, store `gifs`): a link and settings, or the file itself when it came from a file. The Convert tab also loads a GIF from a link and has a Giphy search window; the Giphy key is the user's own, typed into the app and kept in the browser's local storage, never in the code.
- `src/giphy.js`: our own list of well-known Giphy ids. `GIPHY_HOME` (30) is put into Saved GIFs once per browser and, with `GIPHY_MORE`, is what the gallery and search window show when no Giphy key is saved. With a key the gallery shows Giphy's trending GIFs, 30 at a time. Only ids and names are kept here; the GIFs load from Giphy in the browser and are never saved into the project. `src/loops.js` holds 27 code-drawn reaction loops that are no longer shown anywhere.
- `src/cinema.js`, `src/cinema-rain.js`: Pixel Cinema, wide film-style shots drawn in layers with a lighting pass on top. `drawShot(t, settings)` is the flower field and `drawRain(t, settings)` the rain fight (fighters from `characters.js` at double size, a half-minute fight written as the `BEATS` list: moves, positions and blows; lightning). Every light, shadow and effect amount is a setting in the shot's defaults. The Pixel Cinema view (footer link, own top bar with one icon button per shot) lists the shots in `CINE_SHOTS` in `app.js` and puts a slider on each setting; settings are kept in local storage per shot. Not yet part of exports.
- `src/ui.js`, `src/ui-kit.js` and the piece files (`ui-steps.js`, `ui-graphs.js`, `ui-graphs2.js`, `ui-parts.js`, `ui-more.js`, `ui-extra.js`, `ui-extra2.js`): Pixel UI, a pixel design system for video (footer link, own logo). Every piece is `piece(name, draw(canvas, frame, theme))`, drawn by code into a small grid (240 by 128 unless it says otherwise) at `UI_FPS` steps a second. `ui-kit.js` has the canvas (`Cv`: rect, line, disc, wedge, text in our fonts, our icons), the themes (`UI_THEMES`: colours, two fonts, a border, a shadow) and the tokens (`SPACE`, `BORDERS`, `SHADOWS`, `EASES`, drawn through `box`). `ui.js` holds the foundations and tokens pages and `UI_NAV`, the list of pages; to add a piece, add it to a list in one of the piece files. `ui-more.js` also exports the shared helpers (`big` sizes a headline to fit its space, `chip`, `win`, `arrow`). A look (`lookTheme`) is a theme with its fonts, border, shadow or lead colour swapped; every string a piece draws passes through `Cv.say`, which is how `uiLabels` lists a piece's words and `renderUi`'s fourth argument swaps them. The view in `app.js` (`buildUi`) opens on the gallery, a mixed wall of every component, each in a look of its own, with filters by kind; clicking a card opens the detail view, where that piece's look and words are edited (kept in local storage, `pixel-type-ui-edits`). The second top-bar tab is the design system with its sidebar, which puts the theme's colours on `.ui-view` as the app's colour variables. The detail view also exports the piece: `src/ui-export.js` (`uiClip`) turns a piece, its look and words into frames of one full loop, with the theme's background colour made see-through or green, and `exportUi` in `export-node.js` (or the web copy's worker) hands them to ffmpeg; the app asks for it by posting `ui` in place of `spec` to `/api/export`.
- `src/icon-topics.js`: what each icon is about (space, weapons, food and so on), for Pixel Icons' topic filters. Every icon needs exactly one topic; add new icons here too.
- `src/treatments.js`, `src/palettes.js`, `src/animations.js`: the style, colour and animation libraries.
- `src/looks.js`: the recommended looks shown in the gallery, and `mixLook`, which generates new ones.
- `src/export-node.js`: renders frames and pipes them to ffmpeg. `render.js` is the command-line way in.
- `app/`: the screen (plain HTML, CSS and JS, no build step). Pixel Type has four main views (icon buttons in the top bar): gallery, editor, illustrations (the pictures and every scene as a library), saved (the gallery showing favourites: looks, icons and illustrations, with its own filters). The footer switches between five tools, each with its own logo and top bar: Pixel Type, Pixel Gif, Pixel Cinema, Pixel UI, Pixel Icons. Pixel Icons is the icon library (view `icons`: style and topic filters with counts, details, colouring, hearts; its top bar has All icons and Saved icons). The playground is the editor's Play tab and a tab in icon details. Favourites, your-own-text and the refresh seed live in the browser's local storage. Every label is drawn in our Gummy font by the pixel text code in `app.js`, so write labels as plain text and use only letters Gummy has. `server.js` serves it and runs exports.
- `presets/`: saved looks, one JSON file each (`src/presets-node.js`). Shared by the app's Presets tab and the command line.
- `exports/`: finished clips. Not tracked.
- `docs/plan.md`: the plan, decisions and open questions.

## Run and check

- Start: `npm start`, then http://localhost:5211 (also the `pixel-type` entry in `../.claude/launch.json`).
- Check fonts, icons, pictures, icon topics and every Pixel UI piece: `npm run check`. Add a folder path to also write a specimen image of each font there.
- Compare many settings in one image: `node scripts/sheet.js out.png '[{"text":"A"},{"text":"B","font":"vogue"}]'`.
- Presets from the command line: `node render.js --list`, `--preset <name> [format] ["New text"]`, `--all [format]`.
- Looks from the command line: `node render.js --look "<name>" [format] ["New text"]`, `--random [seed] ...`, `--options` (lists every id), `--out <folder>`, `--layers` (background, illustrations and text as separate files; `renderFrame`'s third argument draws one layer). The `pixel-type` skill in `~/.claude/skills` drives these from any chat, so keep them working.
- README pictures: `node scripts/comic.js` then `node scripts/shots.js` (needs Google Chrome and the app running). The app opens on a view or look with `?view=icons` or `?look=<name>`.
- Render without the app: `node render.js '{"text":"HELLO","font":"quill"}' mov`. Formats: `mov` (ProRes 4444), `mp4`, `gif`, `png` (frames), `still` (one PNG). `bg` is `transparent` (default), `green` or a hex colour; a see-through `mp4` comes out on green. All settings are listed in `DEFAULTS` in `src/engine.js`.

- Web copy, live at https://www.dezc.ca/apps/pixel-type/: `node scripts/build-web.js`, then copy `dist-web/` into the portfolio's `public/apps/pixel-type/`. It has no server: `app/web.js` answers the `/api/` calls in the browser and exports run ffmpeg there. It does not update by itself.

## After each change

1. Run `npm run check` after touching any font, icon or Pixel UI piece.
2. Restart the server after changing anything in `src/` (exports keep the old code until then).
3. Look at the result: specimen images for fonts, the running app for anything on screen.
4. Update the step's status in `docs/plan.md`.

## Rules

- Every font, icon and artwork is drawn fresh. Reference images set the style only; never copy one, and never bring in an outside font file.
- The one exception to drawing everything fresh is Pixel Gif, which shows other people's GIFs from Giphy. Keep it to loading by id: never commit a GIF file or a converted copy.
- No devil, demon or occult imagery in icons or art.
- App buttons use Phosphor icons and custom dropdowns, never the browser's default dropdown.
- Motion moves in steps (`stepRate`), and everything stays on the pixel grid. No smoothing or blur.
- No paid services are used. ffmpeg must be installed.
