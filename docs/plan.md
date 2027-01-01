# Pixel Type: plan

**Status:** 2026-12-31. 24 fonts, 162 recommended looks plus endless generated ones, 30 skies, 92 kinds of scenery, 24 effects, 311 icons in coloured versions and 12 pictures built. The gallery has a cartridge hero, favourites, refresh, view more and your-own-text. 2 questions open.

## Summary

Pixel Type is its own app for making animated pixel-art text and icons, built for fun. You type some words, pick a pixel font, a colour palette, a style (shadow, outline, 3D block and so on), an optional icon, and an animation for how it comes in, sits on screen and leaves. Then you export a clip with a see-through background, on a colour, or on green. Later it will turn a picture into an animated pixel clip.

Everything is drawn fresh. The reference images set the range of styles; no font or artwork is copied from them, and no outside font file is used.

A clip is separate choices stacked together, so every choice works with every other one.

| Layer | What it is | Built so far |
|---|---|---|
| Font | The letter shapes | 24 (11 hand-placed, 1 leaned from Brick, 12 pen-drawn) |
| Style | How the letters are filled and decorated | 16 |
| Palette | The colours | 24 |
| 3D and angle | Depth 0 to 8 in five directions; flat or isometric | Built |
| Icon | A one-colour pixel icon left, right or above the text, or scattered in the scene | 104 |
| Picture | A multi-colour pixel picture scattered in the scene; keeps its own colours | 12 |
| Scene | What sits behind the text: a sky, scenery, moving effects, a pattern, scattered icons | 15 skies, 10 kinds of scenery, 11 effects (up to 3 at once), 7 patterns, up to 8 icons |
| Small lines | One small line above the text and one below, same font and colours, half the size | 2 |
| Animation | In, on screen, out | 16 in and out, 7 on screen |
| Preset | A saved look, text included | Built, plus 76 recommended looks |

## Open questions

| # | Question | My pick | Why, and what it costs |
|---|---|---|---|
| Q12 | Which of the 12 pen-drawn fonts still need redrawing by hand? | **None until you have used them** | 11 fonts are hand-drawn now. The pen-drawn ones (Vogue, Press, Anvil, Fizz, Turbo, Deco, Saloon, Lores and the thin scripts) hold up at normal sizes. Each redraw is about a session of work |
| Q13 | Should picking a font also switch the animation to its best fit? | **No: show the fits first in the lists, and let you click them** | Switching by itself would overwrite an animation you had chosen on purpose |

## Decided

| # | Decision | Date |
|---|---|---|
| D1 | This is its own app, not part of a game | 2026-12-31 |
| D2 | Inspired by the reference images, nothing copied from them | 2026-12-31 |
| D3 | Q1: lives in `Abandoned games/pixel-type/` for now | 2026-12-31 |
| D4 | Q2: runs on the Mac and opens in the browser | 2026-12-31 |
| D5 | Q3: you edit with Claude, so every clip can also be rendered from the command line (`render.js`). Exports: `.mov` (ProRes 4444), `.mp4`, PNG frames | 2026-12-31 |
| D6 | Q4: 1920x1080 at 30 frames a second; motion in steps, 12 a second, adjustable | 2026-12-31 |
| D7 | Q5: original fonts first; dropping in your own font file is still to build (stage 2) | 2026-12-31 |
| D8 | Q6, changed: the pen-drawn fonts get lowercase for free, so 6 of 12 fonts have it (plus Fizz, which uses small capitals) | 2026-12-31 |
| D9 | Q7, changed: you asked for at least three times the colours, so 24 palettes. Saving your own is still to build | 2026-12-31 |
| D10 | Q8: our own pixel icon library, drawn by hand on a 12x12 grid | 2026-12-31 |
| D11 | Q9: one clip at a time | 2026-12-31 |
| D12 | Q10: picture-to-pixel-video stays stage 5 | 2026-12-31 |
| D13 | Q11: thin slice first, then the reference fonts straight after | 2026-12-31 |
| D14 | Background is see-through by default and can be set to any colour or green | 2026-12-31 |
| D15 | Text can be given 3D depth and an isometric angle | 2026-12-31 |
| D16 | Each font lists the animations that suit it, with the reason | 2026-12-31 |
| D18 | The gallery is the first screen: recommended looks, every font, style, colour set and animation, and your saved presets. Clicking one opens the editor | 2026-12-31 |
| D19 | The app's own labels are drawn in our Gummy pixel font; typed text boxes stay in a normal font | 2026-12-31 |
| D20 | A playground view lets you push the pixels of the current text around with the pointer | 2026-12-31 |
| D21 | Q16: Diner redrawn by hand, upright, then leaned by code so the lean steps like real pixel script | 2026-12-31 |
| D22 | Q17: Diner's capitals have a hand-drawn curl. The pen-drawn scripts keep their plain capitals | 2026-12-31 |
| D23 | Looks can be scenes: a background pattern plus scattered icons, built from our own one-colour icons tinted by the palette | 2026-12-31 |
| D24 | Q18: Gothic redrawn by hand as blackletter, Melody redrawn by hand as fat flared capitals | 2026-12-31 |
| D25 | Scenes are built from a sky, scenery, up to 3 moving effects, a pattern and scattered icons. Sky, scenery and patterns need a colour background; effects also draw on see-through clips | 2026-12-31 |
| D26 | Small lines above and below the title use the same font and colours at half the size | 2026-12-31 |
| D27 | Q19: 12 hand-drawn multi-colour pictures, placed with the scattered icons | 2026-12-31 |
| D28 | Nearly every recommended look is a scene, and their wording is short funny game sayings | 2026-12-31 |
| D29 | An Icons page (top right) shows the whole pack. Clicking an icon puts it beside the text; clicking a picture scatters it in the scene | 2026-12-31 |
| D30 | A look with small lines opens at pixel size 3 when its title would otherwise be at size 1, so the small lines come out smaller | 2026-12-31 |
| D31 | Q20: Groovy redrawn by hand as a chunky bell-bottom face. Scroll is now the upright cut of the hand-drawn Diner script, so the two are one family | 2026-12-31 |
| D32 | Q21: the three thin scripts (Ribbon, Brush, Marker) have looped calligraphy capitals, drawn as pen strokes so all three share them | 2026-12-31 |
| D33 | Q22: Doodle, a wobbly hand-drawn font with its own numbers and symbols (including @ $ & %) | 2026-12-31 |
| D34 | Q14: icons stay one colour so they take every style and palette. Colour comes from the separate pictures | 2026-12-31 |
| D35 | Gallery: a heart on every card saves it to Saved (top bar); Refresh reshuffles and generates new looks; View more loads 24 more; Your text shows your own words on every card | 2026-12-31 |
| D36 | Icons come in versions: one, two or three tones of a colour, with a shadow, with a square or round tile behind. Filters on the Icons page; clicking an icon opens its details | 2026-12-31 |
| D37 | The playground left the top bar. It is the Play tab in the editor (for text) and the Playground tab in icon details (for an icon) | 2026-12-31 |
| D38 | Backgrounds and effects doubled: 30 skies, 20 kinds of scenery, 22 effects. 14 tower and isometric looks added | 2026-12-31 |
| D39 | Icon pack grown from 104 to 311 drawings, in themed sets: social and creator gear, game items, emotes, food, nature and animals, shapes and everyday things | 2026-12-31 |
| D40 | Gallery hero: 16 scene looks as game cartridges, one large in the middle and a smaller faded one each side, over a slowly moving backdrop. Arrows, arrow keys or a click on a side cartridge move along; the middle one opens in the editor | 2026-12-31 |
| D41 | Hero cartridges slide between places in steps, and the middle one is over twice its first size (label 540 by 340) | 2026-12-31 |
| D42 | Playground has 17 play modes (push, magnet, swirl, black hole, jelly, wind, scatter, melt, drop, explode, wave, stretch, lens, shake, glitch, paint, glow), picked in the editor's Play tab or an icon's Playground tab | 2026-12-31 |
| D43 | Command line gained `gif` and `still` formats and `--look`, `--random`, `--options`, `--out`; a `pixel-type` skill uses them to make titles from any chat | 2026-12-31 |
| D44 | README written with a code-drawn comic and real screenshots (`scripts/comic.js`, `scripts/shots.js`) | 2026-12-31 |
| D45 | Layered export: background (sky, scenery, pattern, effects), illustrations (scattered icons and pictures) and text (words, small lines, the icon beside them) as separate full-size clips in one folder. Blank layers are left out. In the Output tab and `--layers` | 2026-12-31 |
| D46 | Scenery without clouds: 33 new kinds (8 mountains, grass and sunsets; 16 space; 4 water; 5 castles and old stones) and 2 effects (stars flying by, meteor shower). 33 new looks use them, and the 5 cloud looks moved to other scenery. Cloud banks stays as one choice in the editor | 2026-12-31 |
| D47 | 14 more space scenes (30 in all): rocket launch, spacewalk, eclipse, constellations, pulsar, binary star, gas giant, red planet, mothership, sunrise from orbit, shattered planet, radio telescopes, crescent moon, hyperspace. One look each | 2026-12-31 |
| D48 | 25 more scenes for nature (autumn woods, bamboo, cherry blossom, sunflowers, wheat, jungle, river, lily pond, snowy woods, mushrooms, northern lights), water (pier, reef, sea stacks, sailboats, surf, lagoon huts, kelp, moonlit beach, whale) and city (neon street, bridge, rooftops, waterfront, funfair), each with a look. The striped lawn moves and the mothership was redrawn | 2026-12-31 |
| D49 | Generated looks must be readable: `readability` in the engine scores the words against what is behind them (0 to 100, not WCAG), and `mixLook` recolours a look that scores under the gallery's Contrast slider (default 50) | 2026-12-31 |
| D50 | The Scenes and Colours views get a second row of filters: scenes by kind, colours by kind | 2026-12-31 |
| D51 | 60 hand-made looks that scored under 50 for readability were recoloured; every recommended look now scores 50 or more | 2026-12-31 |
| D52 | An Illustration view beside Icons and Saved: the 12 pictures and 92 scenes as one library with filters by kind. A scene card rises in and plays under the pointer and opens in the editor | 2026-12-31 |
| D53 | Icons, pictures and scenes can be saved with a heart; Saved has filters for looks, icons and illustrations | 2026-12-31 |
| D54 | Scenery can arrive and leave with the text (`sceneIn`: rise, dissolve or wipe; an Entrance control in the Scene tab). Icon and picture cards build up row by row under the pointer | 2026-12-31 |
| D55 | Parked by the user: a 3D or isometric version of every icon and illustration, and a rule requiring one. Not built | 2026-12-31 |
| D56 | Scenes keep moving after they arrive. Shared motion layers in `LIFE` (`src/scenes.js`: drifting land, wind sway, birds, shooting stars, dust, fireflies, flickering windows, a tiny battle at the castle) cover the 35 scenes that stood still; Big surf redrawn without its lip; water in Lagoon huts and Icebergs rolls; lily pads drift; Binary star orbits; the neon street rushes at you | 2026-12-31 |
| D57 | The Illustration view plays each scene's own loop with no entrance by default; an Entrance choice at the top turns one on. New entrance: Grow | 2026-12-31 |
| D58 | Characters, first version (`src/characters.js`): 12 faceless body characters (men, women, robots; 9 hair styles, 7 outfits, colours) with 10 moves, and 10 face portraits with 9 reactions chosen from the line of speech. Two new tabs inside Illustration: Characters and Dialogue. Not built yet: exporting them, putting them in clips, battle scenes, speech bubbles | 2026-12-31 |
| D59 | Characters and Dialogue show the result on the left and every control in a sidebar, on one screen. Body characters have side, front and back views for every move; bodies and faces got a detail pass (outline, shading, clothing details, coloured eyes, noses, hair shine) | 2026-12-31 |
| D60 | The page has a footer bar (app name, a plain "Pixel Gif" text link, GitHub link). Pixel Gif is a hidden view that turns any GIF into pixel art in the browser: pixels across and number of colours, saved as a GIF (`src/gif.js`). A gallery of famous meme GIFs is not built: bundling them would copy other people's footage, against the rule that all art is drawn fresh; the user chose original loops instead (D61). | 2026-12-31 |
| D61 | Pixel Gif opens on a gallery of 27 original reaction loops (`src/loops.js`): 14 face reactions and 13 full-body scenes, each with a caption, drawn from the app's own characters. Clicking one opens it large with Save GIF. Converting your own GIF is the second tab. | 2026-12-31 |
| D62 | The Convert tab loads a GIF from a pasted link (Giphy page links are turned into the GIF file) and has a Giphy search window (trending, search, More). The Giphy key is pasted in by the user and kept in the browser only; the window carries "Powered by GIPHY" as Giphy's terms ask. Giphy clips are for the user's own conversions and are not shipped with the app. | 2027-01-01 |
| D63 | The user replaced the original loops (D61) with real Giphy GIFs: the Pixel Gif gallery shows 30 well-known ones, loaded from Giphy by id when the page opens and redrawn as pixel art in the browser (`src/giphy.js`). No GIF file is stored in the project. The search window now works without a key: it opens on a random set from a built-in list of 84 and searches that list by name; searching all of Giphy still needs the user's key. `src/loops.js` is kept but unused. | 2027-01-01 |
| D64 | Giphy search retries a phrase that finds nothing with its main words, then its longest word. | 2027-01-01 |
| D65 | Pixel Gif has a Saved GIFs tab: Save (a heart) on the Convert tab keeps a GIF with its pixel and colour settings in this browser; Download GIF is the export. Saved ones reopen with their settings and can be removed. | 2027-01-01 |
| D66 | Pixel Gif has its own top bar: "PIXEL GIF" at the top left and Gallery, Convert a GIF, Saved GIFs at the top right. The footer is shared; its "Pixel Type" text leads back to the main app. | 2027-01-01 |
| D67 | The Pixel Gif gallery has one Colours slider (2 to 64) with an Apply button that redraws every gallery GIF with that many colours, and a heart on each card that saves it to Saved GIFs as it looks there (or takes it out again). | 2027-01-01 |
| D68 | Gallery and saved cards show the name with the heart (or bin) on the right of the same row, like Pixel Type's cards. | 2027-01-01 |
| D69 | The 30 hand-picked GIFs are put into Saved GIFs once per browser. The gallery now shows what is trending on Giphy, 30 at a time with a More button; it needs the Giphy key and falls back to our own list of 84 without one. | 2027-01-01 |
| D70 | The gallery page has a search bar: a search fills the gallery with Giphy results (More loads the next 30), and an empty search brings back trending. Without a key it searches our own list by name. | 2027-01-01 |
| D71 | The tabs at the top right of Pixel Type and Pixel Gif are icon-only buttons; the name shows on hover. | 2027-01-01 |
| D72 | Pixel Cinema, a third app behind a footer link: a first test shot in the style of pixel-art films, drawn in 2D layers with a lighting pass (time of day, sun position, glow, rim light, rays, cast and cloud shadows, haze, wind, grain, colour fringe, cinema bars, colour count), each on a slider. One shot only; no export yet. | 2027-01-01 |
| D73 | The three app names at the top left share one build: 12-pixel capitals, an icon on the left, the raised arcade style, a gentle loop, and the same position in the bar. Pixel Type is turquoise Bubble with a keyboard, Pixel Gif pink Doodle with a play arrow, Pixel Cinema gold Quill with a clapperboard. Pixel Cinema has no top-right tabs while it holds a single shot. | 2027-01-01 |
| D74 | Pixel Cinema's second shot: a fight in the rain at night. Two characters trade blows on a loop in a back lot lit by strip lamps, with wet-ground reflections, three depths of rain, splashes, mist and lightning that turns the fighters into silhouettes. Own sliders (lamps, lightning, flash, rain, wind, splashes, mist, puddles, pace, camera shake) and four colour grades. The top right of Pixel Cinema now has one icon button per shot. | 2027-01-01 |
| D75 | The rain fight is a full half-minute scene, not a few punches. Thirteen fight moves were added to the characters (guard, block, dodge, uppercut, high kick, forward and back flip, knockdown, lying, getting up, stagger, tired, kneeling); flips and falls turn the whole figure about its hip. The fight is a list of 31 beats with three acts: testing each other, a fast exchange ending in a knockdown, and a worn-out finish with a last flip kick. Blows have weight (light, heavy, blocked): the one hit goes white for two frames and slides back, with sparks, spray and camera shake sized to the blow; heavy blows call lightning; bodies landing throw up water. Fighters slump more as it goes on and breathe mist when winded. The new moves are not shown in the Characters tab. |
| D76 | Pixel Gif crops. Convert a GIF has a Shape row (full, circle, square, wide 16:9, tall 9:16, heart, star, hexagon) and a Zoom slider (100 to 300). The crop is taken from the middle of the GIF; outside a shape is see-through, also in the downloaded GIF. Shape and zoom are saved with a saved GIF. The gallery has a Refresh button that restarts the current search or trending list from another place in it. |
| D77 | Gallery filters and tints. The gallery's top row has a Filters button that shows or hides a panel with Colours, Shape and Tint and an Apply button; the settings and whether the panel is open are kept between visits, and every gallery GIF is drawn with them. Shape defaults to circle, in the gallery and in Convert a GIF. A tint redraws a GIF in shades of one colour (grey, sepia, green, teal, blue, purple, pink, red, gold); Convert a GIF has the same Tint row, and a saved GIF keeps its tint. Opening or saving a GIF from the gallery carries the gallery's shape and tint. The same Filters panel is on Saved GIFs, where Apply writes the colours, shape and tint into every saved GIF. |
| D78 | Pixel Gif's out-of-calls page. When Giphy refuses a request because the key has used up its calls for the hour, the gallery shows a page in place of the grid: a GIF in a circle, and how many minutes to wait (counted as an hour from the first refusal, since Giphy does not say). The search window shows the same message. It clears by itself on the next request that works. |
| D79 | Pixel UI, a fourth tool behind a footer link with its own logo: a pixel design system whose pieces are made to be dropped into videos, so looks come before usability. Its top bar has two tabs: a gallery of every piece, and the design system, where a left sidebar lists Foundations (colours, type), Tokens (spacing, borders, shadows, motion) and Components and holds the theme switch. A theme is colours, two fonts, a border and a shadow, and everything on the screen follows it, sidebar included. Every piece is drawn by code into a small pixel grid at 12 steps a second (`src/ui-kit.js` and the `ui-*.js` files), never with HTML and CSS, so it stays on the grid and can be exported later. Components in the user's order: steppers, bullet lists, timelines, graphs (bars, lines, pies, more), cards with our own icons, then stats, counters, progress bars, callouts, speech bubbles, badges, ratings, tables, and buttons last. | 2027-01-01 |
| D80 | Pixel Icons, a fifth tool. The whole icon library (browser, details, colouring, playground, hearts) moved out of Pixel Type's top bar into its own footer link, logo and top bar (All icons, Saved icons). Saved icons still also show in Pixel Type's Saved view, and an icon's details still send it to the editor. The footer reads Pixel Type, Pixel Gif, Pixel Cinema, Pixel UI, Pixel Icons. | 2027-01-01 |
| D81 | Icon counts and topics. Every icon filter shows how many it holds (All 323 is 311 icons and 12 pictures). A second row filters by what the icon is about: interface, shapes and arrows, media, tech, games, weapons and armour, medieval, space, weather, nature, animals, food and drink, faces and feelings, tools and things. Each icon has exactly one topic (`src/icon-topics.js`) and `npm run check` fails if one is missing. | 2027-01-01 |
| D82 | Pixel UI opens on its gallery, a mixed wall of every component (not grouped by kind), each card in its own theme, fonts, border and shadow so the range shows at a glance; filters above it narrow it to one kind. Clicking a card opens a detail view to edit that one piece: theme, big font, heading font, border, shadow, lead colour and its words. Edits are kept per piece in the browser. Numbers and made-up data are not editable yet | 2027-01-01 |
| D83 | Pixel UI grown from 159 to 298 pieces. Five new kinds (diagrams, comparisons, title cards, windows, game HUD) and a second set for every kind that was there, graphs most of all (lollipops, waterfall, candlesticks, rank swap, sunburst, treemap, calendar, flow and more). Pieces that show a headline size it to fit, so a long word typed in shrinks instead of spilling | 2027-01-01 |
| D84 | Pixel UI pieces export from the detail view, as edited: MOV, MP4, GIF, PNG frames or one still PNG, at 4, 6 or 8 screen pixels per grid pixel. The background is see-through (wherever the theme's background colour shows), the theme colour, or green; a see-through MP4 goes out on green, as clips do. The clip is one full loop, found by drawing the piece until it repeats, so it loops without a jump | 2027-01-01 |
| D85 | Pixel UI has a Saved tab (heart button, third in its top bar). Every gallery card has a heart; Saved is the gallery showing only hearted pieces, with the same kind filters. Kept in the browser | 2027-01-01 |
| D86 | Pixel Illustration is the sixth tool (footer link, own logo). The Illustration tab left Pixel Type. It opens on a mixed wall of every scene, sky, effect, character and face, with filters by kind; a card plays under the pointer and opens a detail view. Scenes, skies and effects go to Pixel Type from there; characters and faces open their editors. The 16 by 16 pictures stay in Pixel Icons | 2027-01-01 |
| D87 | What was made for Pixel Cinema is in Pixel Illustration too: the flower field at its four times of day and the rainy street in its four grades, each without people, and the street fight alone on a see-through frame. Each opens its shot in Pixel Cinema. They are not yet usable as Pixel Type backgrounds: the sizes differ | 2027-01-01 |
| D88 | One flow for every tool: a gallery home with filters, cards with the name and a heart to its right, a detail view on click with the heart in its head, and Saved as the last top-bar button. Pixel Cinema gained a gallery of its shots, hearts and Saved; Pixel Icons' hearts moved beside the name; Pixel UI's detail view gained a heart. Each tool's Saved holds only its own things, so Pixel Type's Saved is looks only |  2027-01-01 |
| D89 | Tools link to each other: the editor's Text and Scene tabs open Pixel Icons and Pixel Illustration; a Pixel UI piece's icons can be swapped for any icon in Pixel Icons, and exports follow the swap. Pixel Type backgrounds made of Pixel UI pieces, and Pixel Cinema built from the library, are later work | 2027-01-01 |
| D90 | A new, more detailed way of drawing illustrations (`src/art.js`, painter in `src/art-kit.js`): one light from the upper left, colour ramps, dithered shading, outlines, ground shadows, and a lighting pass for rooms. First five pieces as a sample of the quality bar: Desk at night, Treasure chest, Old computer, Campfire, Slime. Proposed size of the full library: about 220 more pieces (60 backdrops, 100 objects, 40 characters and creatures, 24 effects), drawn in batches of 12 to 20; not yet agreed | 2027-01-01 |
| D91 | The 220-piece library is agreed, to be drawn after the style is settled. The first samples read as too smooth, so a middle style is under test: three tones and a highlight per material, flat bands, no dither on objects, deliberate marks, about 40 pixels, held frames. Four test pieces: Treasure chest and Old computer redrawn simpler, Hilltop castle and Ruins redrawn with banded light, cast shadows and depth layers. Waiting on the user's verdict | 2027-01-01 |
| D92 | Gallery filters fold behind one button in Pixel Type, Pixel Illustration, Pixel Icons and Pixel UI, as Pixel Gif already did. Footer links turn yellow under the pointer and preview their tool's logo in the top bar | 2027-01-01 |
| D93 | The middle style is approved and the 220 pieces are under way. Batch one, 12 objects: Coffee mug, Floppy disk, Game controller, Arcade cabinet, Light bulb, Handheld console, Coin, Potion, Sword, Key, Shield, Bomb (14 of about 100 objects done). The footer logo preview moved into the footer link itself; the top logo never changes | 2027-01-01 |
| D94 | The library is drawn: 226 pieces in `ART` (101 objects, 29 creatures, 12 people, 31 rooms and stages, 29 worlds, 24 effects), taking Pixel Illustration to 403. Drawn in six parallel jobs to one brief, then checked on sheets. Held back: the platformer level (too close to a known game). Known weak pieces to redraw: robot vacuum, VR headset, sticky notes, dragon, walking and thinking people, windmill, watchtower, rocket porthole, pickup truck, neon corner, flat studio lamp, foreground blobs in bedroom, kitchen and shelf wall, rain splash, magic swirl, confetti. Seven older scenes redrawn (Block towers, Mountain lake, Earthrise, Space station, Binary star, Lighthouse, Sea stacks) | 2027-01-01 |
| D95 | Every gallery has a search box with suggestions and typeahead and a Refresh button; Pixel Type's search sits on the left. Pixel Type's search covers only the looks loaded on the wall | 2027-01-01 |
| D96 | Pixel Illustration's first page opens with a carousel of the worlds. The goal for the tool, stated by the user: finished scenes like the worlds, built from the library's own pieces on background, midground and foreground layers, with every element in a world (barn, windmill, clouds, islands, water, bus, houses, snowy pines, station, train) also available on its own | 2027-01-01 |
| D97 | The 30 worlds are split into 615 separate pieces on layers, each world also kept as a list of pieces that stacks back into the same picture (`src/art-parts.js`). Pieces show under their own filter in Pixel Illustration. Known limits: cast shadows carry their world's ground colour; skylines are one piece each; the bus has no back half. The weak pieces were redrawn and the platformer level redrawn as an original canyon world. Next: the same split for the 30 rooms, then a scene builder with background, midground and foreground | 2027-01-01 |
| D98 | The 30 rooms are split the same way (453 pieces, `art-parts-f.js` to `-j.js`), so all 60 backdrops are in pieces. Standing rule from the user: every backdrop is always also split into pieces on layers, without asking. Known limit: furniture carries a shadow in its own room's wall colour. | 2027-01-01 |
| D99 | Green-screen sets: 20 scenes drawn as pieces from the start for a real person to stand, sit or lean in (cafe, restaurant, diner, bakery, juice bar, throne room, banquet hall, tavern, study, forge, factory, workshop, garage, lab, warehouse, cooking-show kitchen, news desk, podcast room, classroom, couch), 338 pieces (`art-sets-k.js` to `-n.js`). Each has `spots` for the person and foreground pieces that go over them. Shown under a Sets filter. Not built yet: placing the person inside the app. | 2027-01-01 |
| D100 | A set exports as two clips in one folder, `1-background` and `2-foreground` (see-through), with `spots.json` saying where the person goes: a button in the set's detail view, and `node render.js --set <name>`. `stack` now blends part see-through pieces (glows, light shafts) over what is under them. | 2027-01-01 |
| D101 | The library can be used from a Claude artifact: `src/library.js` is the one entry file, `src/catalog.json` the list, and `npm run library` makes a folder to publish. The drawing code travels inside the artifact, because an artifact cannot load from other sites or from this Mac, so it is a snapshot until published again. | 2027-01-01 |
| D17 | Q15: presets and "export all" first, then icons to 100 | 2026-12-31 |

## The plan

### Stage 1: thin slice (done)

Engine, three hand-placed fonts (Brick, Quill, Wire), live preview, export to `.mov`, `.mp4` and PNG frames, command-line render, project `CLAUDE.md`.

### Stage 2: fonts and styles (in progress)

- Done: nine pen-drawn fonts in the style of the references. Vogue and Vogue Italic (fine serif), Press (bold serif), Anvil (slab), Gummy (soft bold), Bubble (rounded heavy capitals), Turbo (wide techno), Fizz (playful small capitals), Deco (thin geometric). Brick with the Arcade 3D and Bevel styles covers the two arcade references.
- Done: 14 styles, 24 palettes, 3D depth and direction, isometric view.
- Done: Gummy and Bubble redrawn by hand, pixel by pixel. Gummy keeps both cases; Bubble is heavy capitals.
- Done: eight more pen-drawn fonts. Joined scripts from a new set of handwriting strokes: Ribbon (thin), Brush, Marker, Diner (fat retro), Scroll (upright). Display: Gothic (pointed), Saloon (wide poster slab), Groovy (fat seventies slab).
- Done: an Outline only style, for hollow letters.
- Done: Diner redrawn by hand with curled capitals. New fonts: Lores (square low-res), Dash (Brick leaned over), Melody (flared title capitals).
- Done: a Gradient style.
- Done: Gothic and Melody redrawn by hand.
- Done: Groovy and Scroll redrawn by hand.
- Done: looped calligraphy capitals for Ribbon, Brush and Marker.
- Done: Doodle, the wobbly hand-drawn font.
- Not started: drop in your own font file and have it turned into pixels.
- Not started: save your own palette.

**Done when:** you have looked through every font and style in the app and none is marked for a redraw.

### Stage 3: animation library (in progress)

- Done: 16 entrances, each also usable as an exit: cut, typewriter, pixel dissolve, drop and bounce, scanline wipe, glitch, scramble, pop, slide, rise, stamp, zoom, wipe across, build up, blinds, flicker on.
- Done: 7 on-screen loops: still, wave, bob, float, pulse, jitter, shimmer.
- Done: per-font fits, shown first in the lists and as quick picks.
- Done: presets. Save a look under a name, load it, delete it, and export every preset in one go, from the Presets tab or the command line. A preset keeps its text, and the command line can reuse a preset's look with new words.
- Done: 76 recommended looks, 67 of them scenes, worded as funny game sayings (`src/looks.js`), shown in the gallery and usable from the command line by name.
- Not started: more entrances (pixel rain, mosaic, spin flip, sparkle) and exits (explode, fall away).

**Done when:** the extra entrances and exits are in and each is listed against the fonts it suits.

### Stage 4: pixel icon library (in progress)

- Done: scenes. Skies, scenery, moving effects, patterns and scattered icons, set in the editor's Scene tab and browsable under Scenes in the gallery.
- Done: small lines above and below the title.
- Done: 104 one-colour icons, 12 colour pictures and the Icons page.
- Icons take the text's colours, style and animation, placed left, right or above.
- Not started: grow to 100 icons; icons with their own 2 to 4 frame animation; icon alone with no text.

**Done when:** 100 icons, each animated, searchable in the picker.

### Stage 5: picture to pixel video (not started)

Drop in an image, reduce it to a pixel grid and a limited palette, then animate it with the same library.

**Done when:** a photo becomes a pixel clip with a see-through or green background.

### Pixel UI and Pixel Icons (first version built)

- Done: Pixel UI with 8 themes and 298 pieces on 28 pages (17 steppers, 14 bullet lists, 11 timelines, 59 graphs, 18 cards, 9 diagrams, 7 comparisons, 8 title cards, 9 windows, 8 game HUD pieces and the rest). It opens on a gallery wall that mixes every component in different themes and fonts, with filters by kind; a second tab is the design system with its sidebar.
- Done: a detail view for one piece, where its theme, fonts, border, shadow, lead colour and words can be changed (kept in the browser). `npm run check` draws every piece in every theme.
- Done: Pixel Icons as its own tool, with counts and topic filters.
- Done: exporting a piece from the detail view (MOV, MP4, GIF, PNG frames, still), see-through, on the theme colour or on green.
- Not started: typing your own numbers and data into a piece; using Pixel UI pieces inside Pixel Type clips; exporting a piece from the command line.

**Done when:** a piece can be given your own text and exported for a video.

### Later: Pixel World (idea, not started)

Raised 2027-01-01, for the future, nothing decided. Pixel Cinema could grow from one shot into whole scenes and films, including scenes built from reference photos. A project system would then tie Pixel Type, Pixel Gif and Pixel Cinema together in one app, possibly named Pixel World.

## Not doing

- **Copying fonts or using outside font files.** Every letter shape is my own.
- **Sound effects.** Not asked for; easy to add in the edit.
- **A built-in multi-clip timeline.** The edit is the timeline.
- **AI image generation for fonts or icons.** Hand-placed pixels stay crisp and cost nothing.
