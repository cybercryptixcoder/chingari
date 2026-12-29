# The Chingari design language

Chingari's street is painted by one imaginary guild of Bombay sign painters working from the
1950s to the early 1990s, before flex printing. Everything you read in the game (boards,
hoardings, shutters, walls, trucks, buses, the HUD) follows these rules. Code lives in
`src/design/`; previews in `docs/design/previews/`; research in `RESEARCH.md`.

## 1. Principles
1. **Loud on purpose.** A board competes with fifty others and a moving bus. Three saturated
   enamels that fight, held together by black or white. Never pastel, never grey on grey.
2. **Painted, not printed.** Flat enamel colour, brush wobble, letters that are built up in coats
   (shade, keyline, face, shine). No smooth gradients except the poster painters' "split" fill.
3. **Many scripts, one board.** Marathi Devanagari on top (Maharashtra rule), English beneath,
   Gujarati in the trading streets, Urdu Nastaliq around Mohammed Ali Road.
4. **The trade is pictured.** Every board can carry an emblem of what is sold.
5. **The city wears it.** Sun bleaches reds first, soot settles on top edges, monsoon streaks run
   down, bolts bleed rust, chips show the older coat underneath.
6. **Original, never copied.** Shops, films, brands, cinemas and faces are invented; no real
   brand names even in small print. Real photos are reference only.
7. **Readable at 15 m.** The main line carries the board (40–50% of its height); second lines
   21–24%; anything smaller is texture.

## 2. Colour (`palettes.js`)
22 named enamels (`ENAMEL`), with what each is for:

| Enamel | Hex | Use |
| --- | --- | --- |
| signalRed | #D7261E | names, borders, Horn OK Please |
| postRed | #B3191B | post boxes, BEST buses |
| maroon | #7A1F2B | old firms, jewellers |
| kesari | #F3731F | saffron: sweets, temples, Marathi boards |
| marigold | #F7A823 | flower stalls, film titles |
| chromeYellow | #FFD21F | grounds that must read from a bus |
| lemon | #F4E44A | highlights |
| raniPink | #E5197A | film posters, sari shops, trucks |
| peacock | #007C8C | Irani cafés, trucks |
| skyBlue | #4FA9DE | shutters, chawl walls |
| ultramarine | #1F3FA6 | deep grounds, Gujarati firms |
| prussian | #14285C | shades and keylines |
| parrot | #3DAA3A | vegetables, Bhendi Bazaar |
| bottle | #0E5A36 | chemists, dark grounds |
| leaf | #7BC043 | accents |
| violet | #6A2C91 | posters |
| chocolate | #5A3218 | wooden boards |
| ivory | #FFF4D6 | old white grounds (never pure white) |
| white | #FFFFFF | fresh lettering, shine |
| lampBlack | #16120F | outlines, taxi black |
| aluminium | #B9BDBF | silver-painted shutters, rails |
| gold | #C9962B | gold paint |

**Board schemes** (`BOARD_SCHEMES`): ground, letter, shade, key, accent. Twelve named schemes (Haldi,
Lal Pila, Neela, Hara, Kala, Safed, Maroon Firm, Kesari, Aasmani, Peacock, Rani, Patel Bros).

**Districts** (`DISTRICTS`) weight the schemes and scripts:
- Kalbadevi / Bhuleshwar: Gujarati trade. Yellow, red, ultramarine, white. Scripts gu, deva, en.
- Girgaon / Dadar: Marathi chawls. Saffron, sky blue, ivory. deva, en.
- Mohammed Ali Road / Bhendi Bazaar: bottle green, peacock, black. ur, en, deva.
- Fort / Kala Ghoda: maroon and gold, black, ivory. en, deva.
- Lamington Rd / Grant Rd: cinemas and radios. Rani pink, black, red. en, deva.

**Time of day** (for the build stream's lighting): noon bleaches everything toward dust #E8DCC4;
dusk turns boards orange under sodium light; at night only boards lit by a white tube light (fixed
over the board, slightly greenish #E8FFF4) or a bare bulb read fully, the rest go deep.

## 3. Lettering (`paint.js` → `letter()`)
Coats, painted in this order:
1. **Shade**: a solid block shadow stepping down-right (never a blur), 6–16% of letter height.
2. **Keyline**: a fat outline in a third colour, 5–8%.
3. **Face**: flat enamel; or `split` (vertical 2–3 colour gradient, film titles); or `bevel`
   (lit top-left facet, shaded bottom-right facet, "prismatic"); or `satrangi` (one colour per letter).
4. **Shine**: short white strokes on the upper stems plus a soft light band on the top third.

Fonts (Google Fonts, stand-ins for painters' alphabets): Devanagari Yatra One, Rozha One, Kumar One,
Modak, Khand; Gujarati Mukta Vaani, Baloo 2; Urdu Noto Nastaliq Urdu; English Alfa Slab One, Rye,
Sancreek, Abril Fatface, Bungee, Teko, Ranchers, Shrikhand; handwriting Kalam.
Rules: the name takes 40–46% of board height; second line 15–24%; small print (Prop., Estd., Phone)
9%. Latin letters get ±2° wobble; Indic scripts are shaped whole and never wobbled per glyph.

## 4. Composition
Board layouts (`board.js`): **stack** (name, diamond divider, second script), **emblem** (roundel
with the trade icon on the left), **panel** (colour block holding the trade and an icon),
**ribbon** (services on a painted scroll), **arch** (top line on a shallow arc, old-firm style).
Borders: keyline + optional second line + corner pieces (fan, leaf, step, dot). Fixing bolts at
both ends.

Hoardings (`hoarding.js`): sunburst ground; hero big on the left, heroine mid, villain cool-lit on
the right, montage figures small; title across the lower third in English with Devanagari and Urdu
above it; cast strip on top; black cinema plank at the foot ("Now Showing · Daily 4 Shows 12·3·6·9").
Optional cut-out: the hero's head breaks the top edge.

Faces (`faces.js`): warm lit cheek, hard-edged coloured shadow (blue, green for villains, violet,
crimson), hot rim light, highlights on brow, nose and cheekbone, visible brush strokes. 80s hair
and sideburns, wide collars, sari pallu, gold chains. Types: hero, heroine, villain, elder, comic.

Trucks (`truck.js`): bunting, lotus with OK, HORN / PLEASE in satrangi or bevel, evil eyes, a road
phrase, black band with a Hindi line, number plate, stars.

Shutters (`shutter.js`), wall ads (`wallad.js`, over a ghost of an older ad).

## 5. Wear (`weather()`)
`wear` 0..1: sun veil (stronger at top), soot band, monsoon streaks, rust under bolts, chips in an
older coat, grain. Default spread on a street: most boards 0.3–0.7, a few fresh (new shop, Diwali
repaint), a few near 1 (closed shops). `sunFade(hex, t)` bleaches reds fastest.

## 6. Light at night (`cinema.js` shows the rules)
- Night is not "everything dimmer". It is a dark blue-violet street (multiply ≈ #23264A) with a few
  things that make their own light, at full colour:
  - **Neon tubes**: cinema name fins and a few shop signs. Pink #FF3B6B, cyan #39E6FF, yellow #FFD84A,
    green #7CFF6B, orange #FF8A2B. Three glow passes (wide, mid, tight), the tube itself near-white.
  - **Bulb borders**: warm #FFF2B0 with #FFD36A glow, chasing (every third bulb off, stepping 8×/s).
  - **Floodlit hoardings**: lit from below by 3–4 lamps on brackets; bright at the bottom edge,
    falling off toward the top; pools of light under each lamp.
  - **Tube lights over shop boards**: cool white #E8FFF4, a 1.2 m tube fixed just above the board,
    lighting the board and the first metre of the pavement; slightly flickering ones are fine.
  - **Sodium street lamps**: deep orange pools on the road and the tops of passing vehicles.
  - Unlit boards and walls keep only a hint of their colour.

## 7. Still to design
Bus livery and painted route boards; taxi details; cinema facades with neon tubes; election and
"Stick No Bills" wall layers; Irani café boards with their tile-like lettering; the game's own HUD
and title card in this language.

## 8. People and stalls (`stalls.js`)
Crowds are mostly pale: white, cream and pale-blue shirts over dark trousers. The colour comes from
saris (strong single colours with a contrasting border) and the odd salwar suit. This keeps the
street readable: loud boards, pale crowd, coloured accents. Hawker carts carry small tin boards in
the same loud schemes as shop boards, with the dish in Marathi on top and prices in the footer.
