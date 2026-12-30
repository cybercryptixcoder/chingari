# The Bombay local (80s Western Railway EMU): references and modelling notes

His ask (Dec 30 2026, 16:15 UTC): "Model the train too". Built in tools/blender/train.py (v2, round 29).
Reference photos are studied only; nothing from them is used in the game. The colours follow his north-star image
(docs/design/NORTH-STAR.jpg), which is the brief.

## Sources read
- IRFCA, Multiple Units FAQ, https://irfca.org/faq/faq-mu.html : Mumbai EMUs from ICF (trailers from 1962, motor coaches from
  1963), Jessop, later ICF with BHEL traction gear; three-coach units, the "B" motor coach carries the traction motors and the
  pantograph, the "C" coaches carry the driving cabs at the train's ends; BEML coaches lower, with a tapered body at the ends.
- IRFCA heritage gallery, BBCIR / Western Railway Suburban System, https://irfca.org/gallery/Heritage/wrlocal : 1928 Cammell
  Laird and Metro Cammell rakes, ICF standard rakes at Bombay Central shed (c. 1970), eight-car rakes on the Vasai bridge (c. 1969).
  (The gallery's images could not be opened from this machine's browser; captions read through a fetch.)
- Wikipedia, Mumbai Suburban Railway (via wikiwand): "known for their open doors and windows"; "Windows also have a wired grill
  on them, to prevent theft and chain snatching"; old BHEL and ICF rakes still in service until recently; no forced ventilation.

## What was modelled, and from where
| Detail | Source |
|---|---|
| Yellow upper body, maroon lower band, thin red line under the roof, grey roof | his image |
| Rounded, raked cab nose with two windscreens and a centre pillar, wipers, headlamp high in the middle, route board, marker and tail lamps low | 80s ICF/BHEL EMU cab layout (common knowledge of the type), softened to match his image's rounded cab |
| Wide doorways always open, lit inside, a steel pole in the middle, commuters standing packed | Wikipedia ("open doors"), his image |
| Windows with rounded corners, louvred shutters let halfway down, faces at the sill, two steel bars across the open part | his image (louvres), Wikipedia (the grill) |
| Rivet rows along the waist, solebar and cantrail, panel seams between windows, rain gutters over windows | riveted steel bodies of the ICF era |
| Diamond pantograph on four post insulators, pan head across the track with curled horns, bus pipe along the roof | motor coach carries the pantograph (IRFCA); diamond pantographs of the period |
| Torpedo roof ventilators in two staggered rows, conduit along the roof | no forced ventilation (Wikipedia); typical ICF roof |
| Bogies with coil springs, axleboxes and brake blocks; traction equipment boxes under the motor coach, air reservoirs and battery boxes under trailers; gangway bellows between coaches; centre coupler and pilot at the cab | IRFCA on motor and trailer coaches; the type |

## Kept fixed so the game still fits
Coach 20 m long, 3.66 m wide, 3.75 m roof; coach_0 is the cab coach with its cab at -x; the pantograph's contact at
(-1.5, 6.35/1.25) in coach_0's frame (the spark); the game scales the rake x1.3. The headlamp moved to (-9.95, 3.54, 0).

## Renders
docs/design/train/v3-sheet.png (front three-quarter, side, cab face, roof and pantograph; v2-sheet.png is the first pass).
