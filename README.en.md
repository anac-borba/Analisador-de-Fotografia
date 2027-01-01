# Cinematography analyzer

[![Tests](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml/badge.svg)](https://github.com/anac-borba/Analisador-de-Fotografia/actions/workflows/testes.yml)

*Leia em português: [README.md](README.md)*

**Status:** stable and complete. From here on, fixes only.

A tool for studying film cinematography. Upload a still or a short clip and it shows the aspect ratio, composition, palette, exposure and light direction. For video, it also splits the shots at the cuts.

Everything runs in the browser: the file never leaves your computer and there is no server.

**[Open the analyzer](https://anac-borba.github.io/Analisador-de-Fotografia/)**

<img src="docs/print.png" alt="Analysis of a frame from The Phantom Carriage: subject on the left and light coming from the right" width="100%">


Part of **[The Lumière project](https://anac-borba.github.io/en/projeto-lumiere/)**: the four tools share a `.lumiere` project file and the [cor-cinema](https://github.com/anac-borba/Gerador-de-LUT/tree/main/pacote) color library. Portuguese and English interface, light and dark mode, works offline. Written in TypeScript.

## Which lens was used

Put two lines on parallel edges of the set and two more on edges at a right angle to them, such as the sides of a table. The tool works out the focal length on Full Frame and Super 35, with the range it may be in. In 200 random scenes with up to 1 pixel of error at each end, the median error was 1.2%. A test repeats it on a table rendered in Blender with a known lens. Real films are harder: frames may be cropped, lenses distort and anamorphics stretch the image.

## New in 2.10

- **Camera movement** for each shot in the video: static, pan, tilt, push-in or handheld.
- **Import `.otio`.** Your timeline’s cuts replace the detected ones.
- **Compare two frames** side by side, with every measurement.
- **Composition.** Symmetry, vanishing lines and visual weight over the frame.
- Palette harmony, and similar frames among those you have saved.
- **Tension curve** for the clip, built from cutting pace, sound and movement.
- **Director’s signature** and **film sheet as a PDF** in the Notebook.
- Videos up to 30 minutes, instead of 3.

## New in 2.9

- **Rebuild in Previs.** Takes the frame, without the black bars, next to the Previs set, with the estimated lens and aspect ratio already applied.

## New in 2.3

- False color and Ansel Adams zones over the frame, with the zone histogram, contrast and the share of crushed blacks and clipped whites.
- In the Notebook, comparison by cinematographer, country, decade or director, with each group's palette, rhythm, silence, contrast, zones and shot sizes.
- Suggestions of films known for their cinematography, from many countries and eras, to start comparing.

## New in 2.2

- Editing rhythm: average and median shot length, the longest shot and a chart with each shot's duration. The rhythm can be compared with other clips saved to the project.
- Sound and silence: the clip's audio is read in the browser, silences show up in a strip under the timeline and each shot shows how much of it is silent.
- Faces and shot size: a face detector (face-api with the Tiny Face Detector model, loaded only when you ask) estimates each shot's size from the largest face, from extreme close-up to wide.
- Cinema notebook (`caderno.html`): the films you study, with the frames, palettes, rhythm, silence and shot sizes saved in the tools, plus notes. You can also add photos from the film right on the page. Exports to Markdown and prints.

## New in 2.0

- **Color script.** The average color of each shot in the clip, at its length, exportable as PNG.
- **Lumière project.** Saves the frame and the analysis (palette, light, aspect ratio, cuts and color script) to the project; the LUT Generator uses the frame as a reference.
- **Synthetic benchmark.** On 400 frames generated with known values: aspect ratio, subject, key and background above 99%, light side 86% ([`eval/sintetico.md`](eval/sintetico.md), `npm run sintetico`). The benchmark exposed a background bug (67%), now fixed.

## Why I built it

I study film cinematography on my own and wanted a quick way to analyze a shot: how much contrast it uses, where the light comes from, what the palette is. This is the first module of a bigger project that goes from studying references to previewing the scene in 3D.

## What it measures

```mermaid
flowchart LR
  in["Frame or video clip"] --> canvas["Pixels on a canvas"]
  canvas --> prop["Aspect ratio"]
  canvas --> sal["Saliency in Lab"] --> comp["Subject and composition"] --> luz["Light direction"]
  canvas --> pal["Palette<br/>k-means in Lab"]
  canvas --> exp["Exposure and tone"]
  canvas --> cortes["Cuts in the video"]
```

| Item | How it is computed |
|---|---|
| Aspect ratio | Looks for uniform, symmetric black bars at the edges and rounds to the nearest cinema format, such as 1.85 or 2.39 |
| Subject and composition | Saliency map from center-surround differences in Lab, at two scales; the largest salient region sets rule of thirds, centered or free |
| Palette | k-means with 5 clusters in Lab space, which separates colors the way the eye does |
| Exposure | Luminance histogram, low/mid/high key from the median, stops used between the 2nd and 98th percentiles, crushed and clipped areas |
| Light | Compares brightness on both sides of the subject, using only pixels that differ from the background, and the surrounding background to spot backlight |
| Tone | Mean midtone color converted to an equivalent temperature (McCamy's formula) |
| Cuts in video | Color histogram and pixel-by-pixel difference per sample; a cut is a jump far larger than the variation between neighbouring frames, so motion is not mistaken for cuts |

## Decisions

| Decision | Reason | Cost |
|---|---|---|
| Classic algorithms instead of a neural network | Run in milliseconds in the browser, no model download, and every number is explainable | More errors on busy scenes where a trained model would find the subject |
| Everything in the browser | Privacy and zero server cost | Long videos are slow, hence the 30-minute limit |
| Analysis on a 320 px version of the frame | Fast enough to analyze every shot of a video | Small details disappear |
| No framework | A single screen that loads instantly | With more screens I would move to React |

## Known limits

- Subject detection can fail on busy scenes or detailed backgrounds.
- Light from above or below is the least reliable measure, because body shape fools the comparison.
- The temperature comes from the image's average color after grading, not from the light used on set.
- A night scene with real black bars and a fully black sky can confuse the aspect ratio.
- Shot size comes from the face size, so it fails when no face is visible. The lens is only estimated when the set has straight edges to mark.

## Measuring with real films

Synthetic images show that the math is right, not that it works on cinema. The [labeling page](https://anac-borba.github.io/Analisador-de-Fotografia/rotular.html) (in Portuguese) covers that: you answer what you see in each frame, without seeing what the analyzer measured, and it computes the accuracy of every measure.

- Frames from the same film always stay in the same group. About 40% of the films go to the **test** group, which is never used to tune the algorithm.
- Each accuracy comes with its 95% interval and with the score of always guessing the most common answer.
- Only the labels go into the repository (`eval/rotulos.json`). The frames belong to the films and are not published.

Result on the test group (24 frames from 8 films, out of 51 frames from 17 films). "Before" is the first measurement, without the face detector:

| Measure | Frames | Before | With faces | 95% interval | Always guessing the most common |
|---|---|---|---|---|---|
| Subject | 23 | 39% | **57%** | 37% to 74% | - |
| Light: side | 9 | 22% | **56%** | 27% to 81% | 44% |
| Light: height | 9 | 33% | **33%** | 12% to 65% | 56% |
| Background | 19 | 47% | **63%** | 41% to 81% | 53% |
| Key | 24 | 75% | **75%** | 55% to 88% | 63% |
| Tone | 24 | 71% | **71%** | 51% to 85% | 42% |

- **Reference set first:** the 51 answers were recorded before the analyzer ran and did not change after seeing the result.
- **Separate test group:** each film's group comes from a calculation on its name, not from choice. The table shows only films that were not used for tuning.
- **Doubt is left out:** when nothing certain could be said about a frame, the answer was left blank and did not count.
- **Reproducible:** the answers and the analyzer's measurements are in `eval/rotulos.json`, and `npm run eval` recomputes the table.
- **Limit of the reference:** it comes from a single rater, a multimodal model (Claude). The next step is to compare it with independent human raters.
- **Human review:** I reviewed 15 randomly drawn frames, starting from the model's answers. I kept the ones it gave and filled in the light direction in 11 frames it had left blank. It is in `eval/revisao.json` and does not count in the table, because it was done after the measurement.
- **Frames:** three per film, almost all picked by fixed position in the [Screenmusings](https://screenmusings.org/movie/) galleries.
- **What changed:** most errors came from looking at the wrong part of the frame. Now, when there is a face, the person is the subject. Subject and background improved without touching any of their thresholds. The change was chosen using only the tuning films (subject from 14 to 20 hits out of 25, background from 10 to 15 out of 23).
- **What is usable:** tone is well above guessing. Key and background are slightly above it.
- **What is not reliable yet:** light height is below guessing, so the tool does not show it. It stays in the evaluation for anyone who wants to improve it. Light side went up, but on only 9 frames, and it did not change on the tuning films. Treat it as a hint.
- **Read with care:** this is the second time the test group is measured, and the intervals are wide. Stronger claims need new films.
- Aspect ratio is not in the table: the label would come from the file itself, so a match would prove nothing.

## Tests and run

```bash
npm test      # synthetic images with known results: letterbox, subject on a third, side light, backlight, cuts
npm run dev   # http://localhost:8000 (needs Python 3 only to serve the files)
```

MIT license.
