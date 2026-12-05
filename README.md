# Målarboken med Kotten – måla, fyll och lär dig färgerna

A Skolappar app for förskolan (3–5 years): a colouring book with Kotten. Plain HTML, CSS and
JavaScript, no build step, no packages, no server. Built on Skolappar's "grund" starter (`app.js` keeps
its engine – progress on the device, sounds made in the browser, recorded lines, rounds with feedback
and rising difficulty, a reward – and adds the colouring; the content is `tasks.js`).

## What the child does
The start screen shows ten line-art pictures, "Kotten vill ha …" and "Mina bilder". Nothing to read.

- **Paint a picture** – a fish, a car, a house, a cat, a teddy bear, a butterfly, Kotten's forest, a
  flower, a snowman and a dinosaur. A **tap** fills a region with the chosen colour; a **drag** paints
  with a thick brush that stays inside the region where it started (so a small hand cannot paint over
  the lines). Ten big colour blobs (each spoken when chosen: "Röd!"), an eraser, undo, and **✓ (klar)**:
  Kotten cheers and the picture is saved in "Mina bilder". Leaving with 🏠 keeps the painting too.
- **Mina bilder** – the paintings on this device (at most 30, the oldest goes): tap one to see it big,
  paint on (🖌️) or delete it (🗑️ twice).
- **Kotten vill ha …** – a round of five wishes ("Kotten vill ha en blå fisk. Måla fisken blå!").
  The picture comes coloured except the part Kotten means, which blinks. The child picks the colour
  among 2–4 blobs and taps the blinking part. A wrong colour: a soft sound, the blob gets ✗, Kotten
  says it again; after two tries Kotten shows the colour and paints it. A tap elsewhere: "Måla där det
  blinkar." Then Kotten cheers and asks "en gång till?". Level 1–3 = 1–3 extra colours; up after three
  right on the first try in a row, down when Kotten had to show. Eleven wishes, each round picks five
  with a new picture and a new colour each time.

Every instruction is a recorded line (Kotten says it; the speech bubble shows the text for the adult;
🗣️ or a tap on Kotten repeats it). No timer, nothing to lose, works with touch and with a mouse.

## Lpfö 18 (förskolan's curriculum – no centralt innehåll, so `curriculum.json` is `[]`)
- Förskolan ska ge varje barn förutsättningar att utveckla sin förmåga att skapa och uttrycka sig i
  bild och form – using colour and form, and the joy of making something (skapande, bild, färg och form).
- … sin motorik (finmotorik: tapping a region, painting inside a line with a finger).
- … sin förmåga att uttrycka och använda begrepp – the names of the colours, heard and used in
  "Kotten vill ha …".

## For the adult ("För vuxna" on the start screen)
What the child practises, three tips for talking about it together, an "I dag" summary from the device
(pictures painted, rounds of wishes, the colours used) and "Gratis – ingen reklam, inga köp, inget sparas
utanför enheten". A button removes everything the app saved on the device.

## Files
- `tasks.js` – the pictures, the colours and Kotten's wishes · `app.js` – the engine · `style.css`
- `bilder/` – the colouring pages. Eight are Shipholm `draw` pictures from other Skolappar apps (car,
  house, cat, teddy bear, butterfly, snowman, forest, flower); the fish and the dinosaur are drawn by
  hand in the same style (`src/`; `draw` did not answer the day the app was made). `tools/lineart.py`
  turns a coloured picture into a colouring page: every outlined shape becomes a white region
  (`class="r"`, `data-r`, its original colour kept in `data-c`), dark details stay, a thick coloured
  stroke (a stem, a tail) becomes a region coloured by its stroke (`class="r s"`).
- `ljud/` – 39 recorded lines (Shipholm `speak`, voice `omni`), texts in `ljud/lines.json`
- `kotten/` – Skolappar's official Kotten pictures (skolappar.org/kotten/<mood>.svg)

How the painting works: each region gets a paint layer right after it, clipped to its shape (brush
strokes go there), and a copy of its outline on top, so paint never covers a line and later shapes
still cover earlier ones. A saved painting is the SVG itself, kept in `localStorage`.

## Play data
Through Skolappar's snippet (`window.skolappar?.event`): `round_start` when a picture is opened or a
round of wishes starts; `round_done` 100 when a picture is finished with ✓, or the percent of wishes
right on the first try; `hint` for every wrong colour; `level` (1–3) for the wishes; `sound_off`.

Nothing leaves the device. Saved in `localStorage`: the paintings, the chosen colour, the level, the best
stars, the sound setting and today's summary. The voice `omni` needs its attribution line (it is in
"För vuxna" and under it).
