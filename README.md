# Målarboken med Kotten

En målarbok för förskolan: tryck för att fylla med färg eller måla med fingret. Kotten säger färgerna, önskar sig en blå fisk och sparar dina bilder.

![Målarboken med Kotten](https://www.skolappar.org/images/ea96645eff6acb5380ad30d620b0f70b.png)

**Spela:** https://malarboken.skolappar.org · **På Skolappar:** [skolappar.org/app/malarboken](https://www.skolappar.org/app/malarboken) · öppen källkod (MIT)

## Om appen

Tio målarbilder – fisk, bil, hus, katt, nalle, fjäril, Kottens skog, blomma, snögubbe och dinosaurie. Ett tryck fyller en yta med färg, och att dra med fingret eller musen målar med en tjock pensel som stannar innanför linjerna. Tio stora färgklickar säger sitt namn när barnet väljer dem, och det finns suddgummi, ångra och en bock för klar – då jublar Kotten och bilden sparas i Mina bilder på enheten. I leken Kotten vill ha … önskar sig Kotten fem saker ("en blå fisk") och barnet väljer färg och målar där det blinkar. Inget kräver läsning, och det finns ingen tid och inget att förlora. Gratis, ingen reklam och inga köp.

## Läroplanen

Målarboken med Kotten är gjord för förskolan och utgår från förskolans läroplan, Lpfö 18.

- Förskolan ska ge varje barn förutsättningar att utveckla sin förmåga att skapa och uttrycka sig i
  bild och form – using colour and form, and the joy of making something (skapande, bild, färg och form).
- … sin motorik (finmotorik: tapping a region, painting inside a line with a finger).
- … sin förmåga att uttrycka och använda begrepp – the names of the colours, heard and used in
  "Kotten vill ha …".

## Om Skolappar

Målarboken med Kotten är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lpfö 18 för förskolan, Lgr22 för grundskolan), är gratis att använda och är öppen källkod. Målarboken med Kotten körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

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

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).
