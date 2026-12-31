# Pixel Type

**Does your video just need a title, and an hour later you're still hunting for a pixel font?
Tired of animating letters one at a time, then fighting to get the background off?**

Pixel Type is an app for making animated pixel-art titles, and it runs on your own computer.
Type your words, pick a look, and save a clip with a see-through background that drops straight onto your video.

![A six-panel comic. Someone's video is almost done and just needs a title. They scroll through thousands of pixel fonts, animate the title one letter at a time, and then the background will not come off. Then they get Pixel Type: they type the words, pick a look, and it is done. The title drops onto the video with the background already gone, and now they want nine more titles.](docs/images/comic.png)

## <img src="docs/images/icons/clip.svg" width="32" align="absmiddle" alt=""> Makes a title you can drop onto a video

Type the words and they appear as pixel art, already moving. Save the clip and it comes
out with a see-through background, so there is nothing to cut out in your editor.

![The editor showing the title Space Cadet over a pixel planet scene, with the text boxes and fonts beside it](docs/images/editor.png)

- **MOV** keeps the background see-through. **MP4** comes out on green, for green screen.
- 24 fonts, 16 styles and 24 colour sets, plus 3D and isometric depth.
- Each title animates in, holds and animates out. You choose how, and for how long.
- A scene can sit behind the words: 30 skies, 20 kinds of scenery and 22 moving effects.

## <img src="docs/images/icons/gallery.svg" width="32" align="absmiddle" alt=""> Shows your words in every look at once

The gallery opens with 90 ready-made looks. Press **Your text**, type your own words, and
every card shows them, so you pick with your eyes instead of guessing.

![The gallery with the word Subscribe typed in, shown in a different pixel look on every card](docs/images/your-text.png)

- The cartridges at the top are a carousel. Press the arrows to flip through looks.
- **Refresh** shuffles the gallery and mixes in new looks that Pixel Type makes up.
- The heart on a card saves it. **Saved** shows your hearts.
- Click any card to open it in the editor and change anything about it.

## <img src="docs/images/icons/drawn.svg" width="32" align="absmiddle" alt=""> Comes with its own fonts and 311 icons

Every font, icon and scene was drawn for Pixel Type. There is nothing to download, and
no font files to install.

![The icon page: rows of pixel icons such as a heart, star, trophy and gamepad, in different colours](docs/images/icons.png)

- 311 icons: arrows, game items, faces, food, animals, weather and more.
- Each icon comes plain, in two or three tones, with a shadow, or on a tile.
- Put one beside your title, or scatter up to eight around it.

## One click away

![The gallery: a carousel of game cartridges at the top, then a wall of pixel title cards](docs/images/gallery.png)

| Button | What it's for | How it helps |
| :-: | --- | --- |
| <img src="docs/images/icons/text.svg" width="40" alt=""> | **Your text** | Shows your own words in every look in the gallery. |
| <img src="docs/images/icons/export.svg" width="40" alt=""> | **Output** | Saves the clip as MOV (see-through), MP4 or PNG frames. |
| <img src="docs/images/icons/drawn.svg" width="40" alt=""> | **Icons** | Opens all 311 icons, with filters for colours, shadows and tiles. |
| <img src="docs/images/icons/refresh.svg" width="40" alt=""> | **Refresh** | Shuffles the gallery and adds freshly made looks. |
| <img src="docs/images/icons/saved.svg" width="40" alt=""> | **Saved** | Shows the looks you gave a heart. |
| <img src="docs/images/icons/editor.svg" width="40" alt=""> | **Editor** | Changes the words, font, style, colours, scene and motion of one title. |
| <img src="docs/images/icons/presets.svg" width="40" alt=""> | **Presets** | Keeps a title's settings under a name, to reuse with new words. |
| <img src="docs/images/icons/play.svg" width="40" alt=""> | **Play** | Lets you push the title's pixels around with your pointer, in 17 ways. |

![The playground: the title Game Over blown apart from the middle, with the list of play modes beside it](docs/images/play.png)

### Also in Pixel Type

- A small line above and below the title, in the same font and colours
- Twelve multi-colour pixel pictures, such as a rocket and a treasure chest
- A command line, for making titles without opening the app (see below)

## Installing

There is no download yet. You run Pixel Type from its code, which takes a few minutes.
It has only been run on a Mac so far.

1. Install [Node.js](https://nodejs.org) (the version marked LTS).
2. Install [ffmpeg](https://ffmpeg.org), which Pixel Type uses to save clips. On a Mac with
   [Homebrew](https://brew.sh), that is `brew install ffmpeg`.
3. Get the code and start it:

```bash
git clone https://github.com/salmonroe17/pixel-type.git
cd pixel-type
npm install
npm start
```

4. Open http://localhost:5211 in your browser.

Saved clips go in the `exports` folder inside `pixel-type`.

## Make titles without opening the app

Everything the app does also works from the Terminal, from inside the `pixel-type` folder:

```bash
node render.js --options
node render.js --look "Tower defence" still "My words"
node render.js --random 7 gif "My words"
node render.js '{"text":"GAME\nOVER","font":"brick","palette":"lava"}' mov
```

- `--options` lists every font, style, colour set, scene, icon and look.
- The formats are `mov`, `mp4`, `gif`, `png` (a folder of frames) and `still` (one picture).
- Add `--out <folder>` to choose where the file goes.

## Good to know

- Pixel Type runs only on your computer. Nothing is uploaded, and it uses no paid services.
- Most fonts have capitals, numbers and common punctuation. Several have no small letters.
- `gif` and `still` are only on the command line for now. The app saves MOV, MP4 and PNG frames.
- Your hearts and your typed text are kept by your browser. Clearing the browser's data for
  `localhost` removes them.
- It makes titles, icons and drawn scenes. It does not turn a photo or video into pixel art.
- Tested on a Mac with Node.js 24 and ffmpeg 6. Windows and Linux are untried.

## Uninstall

Delete the `pixel-type` folder. Nothing is installed anywhere else.
