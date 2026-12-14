# VISION B-roll library

Library: Zoho WorkDrive share "VISION 2026" (Kansas City, March 5–8, 2026). Link: `VISION_BROLL_URL` in your `.env` only.

## The saved footage log (read this first)
The share's `_Footage-Review` folder holds a log of every clip, reviewed November 2026:

- `VISION-2026-footage-log.md` / `.json`: all 697 clips with tags, description, quality (★–★★★),
  vertical fit and horizontal focus, brand-rule flags and best moments (with timecodes).
- `<folder> - contact sheets.pdf`: one page of frames per clip.
- `VISION-used-shots.json` / `.md`: shots used by delivered videos. Prefer shots no other video used.

Get the log with `npm run broll -- log VISION`, then pick clips from it by tag and quality.
Never re-review clips the log already covers. Folders added after November 2026 may be missing from the log.

## Where the good material is
| Story beat | Best sources |
|---|---|
| Arrival / energy | Expo Welcome (ribbon cutting + doors opening DSC_0833, crowd at VISION arch DSC_0834); General B-Roll Thu (crowds leaving ballroom FX60534/36, Full Throttle wall wrap, "Welcome to Kansas City" signs); Onsite team 20260305_063031 (crowd through the arch) |
| Scale / general session | Opening General Session Thu (packed ballroom wides, standing for Setema Gali Jr. FX60468, standing ovation FX60527, hands up FX60524, high-fives FX60515) |
| Training (classroom) | Classes Thu (Bill Haas "Speed of Service": full room + hands raised FX60594/FX60582, laughing FX60597); Classes Fri (packed ballroom hands raised C8008, Q&A C7998/99); Videographer Day 1 (safety class, instructor reactions) |
| Hands-on | Scarce. Classes Thu AM__5451–5458 (Bosch EV drive-unit cutaway + Prius in a shop bay); Classes Fri C8027 multimeter; otherwise expo booth demos |
| Expo / tech | Expo General Sat (elevated packed-floor wides C9244, C9250–65; prize-drawing crowd C9273–75; demos: ADAS rig C9202, VR headset C9191/95, tool demos C9125/C9134/C9207) |
| Connections / events | Food (full lunch ballroom, fist-pump with checkered flag C9177); Final Night Party (go-karts, arcade, racers high-fiving); Power Summit (luncheon standing and cheering 20260306_123553); Harvest Awards Breakfast (team fills stage, scholarship check) |

## Quirks
- Harvest = long vendor session captures (1–4 h), mostly slides. Use Awards Breakfast feeds and ISO 2 wide-room cameras.
- Low-res duplicates (476×848) exist in Final Night Party, Onsite team and Saturday classes; the log names the full-res copy.
- Power Summit has 8 sideways clips (flagged `sideways` in the log); rotate them 90°.
- Ignore junk files: `Harvest/Ballroom A/Thursday/delete*.mp4` and `._*` files.
