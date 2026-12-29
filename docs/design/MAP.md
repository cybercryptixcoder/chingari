# Chingari on the real map: Bombay, about 1984–1992

How the design language maps onto real neighbourhoods, which landmarks to build, and what places
were called then. Code: `src/design/districts.js` (`styleForName(osmName)`, `districtAt(lat, lon)`)
and the district styles in `src/design/palettes.js` (`DISTRICTS`). Marked *(verify)* where it's from
memory rather than a source.

## 1. Neighbourhood → design style

| Style key | Neighbourhoods | Buildings | Boards and scripts | Typical shops | Street life |
| --- | --- | --- | --- | --- | --- |
| `fort` | Fort, Kala Ghoda, Ballard Estate, Flora Fountain, Hornby Road | Victorian Gothic and Indo-Saracenic stone (buff basalt, yellow Kurla stone), arcaded ground floors (the colonnades of Hornby Road), Edwardian office blocks | English first, maroon/black/gold "old firm" boards, brass plates, painted arcade pillars | booksellers on the pavement, opticians, watchmakers, banks, Irani cafés, typing institutes, stationers | office crowds in white shirts, BEST buses, taxis, pavement booksellers under the arcades |
| `colaba` | Colaba Causeway, Cuffe Parade edge | 3–4 storey early-1900s blocks with arcades, cast-iron balconies | English, Irani café fascias, tourist boards | Irani cafés, handicraft stalls, cheap hotels, cloth shops | stalls under the Causeway arcade, tourists, taxis |
| `marine` | Marine Drive, Churchgate, Marine Lines, Malabar Hill | **Art Deco** apartment rows (curved corners, eyebrow sunshades, ship-railing balconies, pastel washes: here pastel is right), bungalows on the hill | Few boards; chrome and neon names on Art Deco buildings and cinemas | restaurants, cinemas, clubs | the promenade, the sea wall, evening crowds, sodium "Queen's Necklace" at night |
| `kalbadevi` | Kalbadevi, Bhuleshwar, Zaveri Bazaar, Mumbadevi, Crawford Market edge | dense 4–5 storey timber-balconied buildings, carved wooden brackets, very narrow lanes | Gujarati + Devanagari + English, yellow/red/blue boards stacked, brass and cloth merchants | cloth, jewellers, grain, utensils, sweets, temple shops | handcarts, porters (hamals) with loads on heads, temples |
| `girgaon` | Girgaum, Chowpatty, Thakurdwar, Khetwadi | chawls with long galleries and wooden railings, Mangalore-tile roofs on the older ones, small Marathi shops | Devanagari on top, saffron/sky-blue/ivory | khanavals, sweet marts, book depots, Udupi restaurants, barber saloons | Ganpati pandals in season, Chowpatty bhel stalls |
| `lamington` | Grant Road, Lamington Road, Tardeo, Opera House edge | mixed: chawls with single-screen cinemas between | loud: film hoardings, neon, perspex lightboxes (late 80s), English + Devanagari | radios, transistors, electronics, cinemas, hotels, photo studios | dense crowd, cinema queues, hawkers |
| `bhendi` | Bhendi Bazaar, Mohammed Ali Road, Dongri, Byculla, Mahim | 4–5 storey buildings with deep balconies and arches, mosques with minarets | Urdu Nastaliq + English + Devanagari, greens and peacock | attar, cloth, meat and kebab stalls, hotels, hardware, Chor Bazaar junk | night food stalls (especially in Ramzan), handcarts, horse carriages near Byculla *(verify)* |
| `parel` | Parel, Lalbaug, Worli, Mahalaxmi, Currey Road | **mill compounds**: long grey stone walls, sawtooth sheds, tall brick chimneys; workers' chawls (BDD chawls in Worli), mill gates with company names | Devanagari, union posters and painted slogans (generic, no real party), khanaval boards | khanavals, tea stalls, small kirana shops | shift crowds at the gates; after the 1982–83 strike many mills stood idle, so use quiet gates and some broken windows |
| `dadar` | Dadar, Shivaji Park, Prabhadevi, Matunga | 1930s–50s Art Deco and plain RCC buildings, Hindu Colony bungalows | Devanagari dominant, Marathi middle-class shops | sweet shops, book shops, saree shops, flower market near the station, Udupi restaurants | Dadar TT (tram terminus) bus hub, cricket on Shivaji Park |
| `bandra` | Bandra (Hill Road, Pali, Chapel Road villages) | East Indian / Catholic village cottages with tiled roofs and porches, wayside crosses, 1960s–70s apartment blocks | English, some Devanagari; cream/blue/green | bakeries, tailors, cold drink houses, record shops | church feasts, the Mount Mary fair (September) *(verify)* |

Blend: `districtAt()` gives a `nextWeight` (0–0.5) near borders, so a building in Kalbadevi near
Girgaum sometimes wears Girgaum colours. Real streets don't change style at a line.

## 2. Landmarks worth building procedurally

Each is one "set piece" the street generator places when the map passes it. Key traits only.

- **Victoria Terminus (VT)**, 1888: Victorian Gothic, central dome with a statue on top, pointed arches, stone in buff and grey with polychrome banding, stained glass, gargoyles; a huge forecourt of taxis and BEST buses. Called **VT** by everyone.
- **Bombay Municipal Corporation building**, opposite VT: Gothic with a tall tower and dome.
- **Flora Fountain** (officially Hutatma Chowk): a white stone fountain with a statue, on a traffic island where five roads meet; pavement booksellers.
- **Crawford Market**: Norman-Gothic market hall with a clock tower, stone friezes over the entrance; fruit, birds and pets inside; handcarts outside.
- **Gateway of India**: yellow basalt arch on the waterfront at Apollo Bunder; the Taj hotel's red domes beside it; boats and photographers.
- **Rajabai Clock Tower** and the University, seen over the Oval Maidan; **Art Deco rows** along the other side of the Oval.
- **Marine Drive**: a 3 km curve of Art Deco buildings facing the sea wall and tetrapods; sodium lamps make the "Queen's Necklace" at night.
- **Chowpatty Beach**: sand, bhel puri stalls, balloon sellers, Ganpati immersion in season.
- **Haji Ali Dargah**: white mosque on an islet, reached by a causeway that floods at high tide.
- **Mahalaxmi Dhobi Ghat**: rows of open-air concrete wash pens with laundry drying on lines, seen from the bridge.
- **Mill chimneys** of Parel and Lalbaug: tall brick chimneys and sawtooth roofs above long stone walls.
- **Minara Masjid / Mohammed Ali Road** mosques: minarets, green and white, crowded food lanes.
- **Single-screen cinemas**: Art Deco or older halls with big painted hoardings (use `drawCinemaFacade`, invented names).
- **Irani cafés on street corners**: corner buildings with a café on the ground floor (use `drawCafeFascia`).
- **BEST depots and bus stops**, **red pillar post boxes**, **stone pyaaus** (drinking fountains) on old tram routes, **milestones** ("One mile from St Thomas Cathedral").

## 3. Period names (what to show on signs, route boards and the HUD)

The city was **Bombay** until 1995. Use period names everywhere a player reads a place.

| Then (1980s) | Today | Notes |
| --- | --- | --- |
| Bombay | Mumbai | renamed 1995 |
| Victoria Terminus, "VT" | Chhatrapati Shivaji Maharaj Terminus (CST/CSMT) | renamed 1996 *(verify year)* |
| Prince of Wales Museum | CSMVS | renamed 1998 *(verify)* |
| Bombay Central (station) | Mumbai Central | *(verify year)* |
| Flora Fountain | Hutatma Chowk | officially renamed long before, but everyone said Flora Fountain |
| Marine Drive | Netaji Subhash Chandra Bose Road | same: official name unused |
| Hornby Road | Dadabhai Naoroji (D.N.) Road | both in use |
| Sydenham Road (old) | Mohammed Ali Road | already Mohammed Ali Road in the 80s |
| Churchgate Road | Veer Nariman Road | |
| Queen's Road | Maharshi Karve Road | *(verify)* |
| Warden Road | Bhulabhai Desai Road | *(verify)* |
| Lamington Road | Dr. D. B. Marg | *(verify)* |
| Elphinstone Road (station) | Prabhadevi | renamed 2017 |
| Sahar (international) / Santa Cruz (domestic) | Chhatrapati Shivaji Maharaj International Airport | |

Spelling of the era: **Girgaum**, **Colaba Causeway**, **Bombay Central**, **Dadar T.T.**

**Not there yet, so don't build it:** the Bandra–Worli Sea Link (2009), the J.J. flyover on
Mohammed Ali Road (2002), metro and monorail lines, glass towers in Lower Parel (the mills were still
there), mobile-phone ads (1995 on), cable-TV dish clusters (early 90s only, a few). Trams had gone
by 1964. Nariman Point's 1970s office towers (Air India building) are period-correct.

Sources: TIFR "Bombay: renaming" list (https://theory.tifr.res.in/bombay/leisure/trivia/renaming.html)
for Bombay→Mumbai 1995, Flora Fountain, Marine Drive, Sydenham Road, Churchgate Road and VT; the rest
are from memory and marked.

## 4. Colour grade and bloom

The grade should look like **colour film from the period**: warm, slightly faded, humid, with the
painted reds and yellows holding their punch. Suggested settings for the post pass:

- **Lift / gain:** lift shadows toward warm brown #1A120D (blacks never pure black); highlights
  roll off to cream #FFF1DC (no clipped white skies).
- **Contrast:** gentle S-curve (+10%), toe softened.
- **Saturation:** overall 1.05; hue-selective boost of reds, oranges and yellows +12% (the
  enamel family: signalRed, kesari, chromeYellow); blues −8% and nudged toward teal; greens −5%.
- **White balance:** +250 K warm in the day, neutral at dusk, sodium orange carried by the practical
  lights at night (don't warm the whole frame).
- **Haze:** a warm dust haze #E6D6B8 that grows with distance (the street's far end goes milky).
- **Night:** shadows toward blue-violet #1B1D33 (matching `cinema.js`), only emissive things bright.
- **Monsoon:** saturation 0.8 on everything except the enamel reds and yellows (keep those at 1.0
  so boards still pop through the rain), shadows toward cyan-green #22302E, a grey veil #7D8589.
- **Bloom:** emissive-only (neon, bulbs, tube lights, headlights, sodium lamps). Threshold about
  0.9 of luminance, radius medium, strength 0.6 at night, 0.15 in the day, so painted boards in sun
  don't glow.
- **Film touch:** grain 0.03–0.05, a light vignette (0.2), slight halation (red fringe) around
  neon and bulbs at night.
