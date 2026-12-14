---
name: broll
description: Find, preview and download B-roll clips for an H+A brand (VISION, MWACA, ACA, NACAT, AEC, BIMRS, EuroTrain) from its Zoho WorkDrive footage library, guided by the brand file and the saved footage log. Use whenever a video needs cutaways, event footage, establishing shots or B-roll, or the user says "use VISION B-roll", "add footage from the event", "find a shot of...".
---

# B-roll from a brand library

## H+A brand check (do this first)
1. Confirm the project's brand. It is the `Brand:` line at the top of the project's `DESIGN.md`;
   if missing, ask: "Which brand is this video for: VISION, MWACA, ACA, NACAT, AEC, BIMRS or EuroTrain?" and record it.
2. Read `brands/<BRAND>/BRAND.md`, especially section 9 (B-roll: footage do's and don'ts) and the
   colour, logo and sponsor rules. Read `brands/<BRAND>/broll-library.md` if it exists.
3. If the brand file says NOT FILLED IN YET, tell the user and ask before choosing footage.

## The link is private
Each brand's library link lives only in the user's `.env` as `<BRAND>_BROLL_URL` (e.g. `VISION_BROLL_URL`).
Never print, paste, log or commit it. Always go through `npm run broll`, which reads it for you.

```bash
npm run broll -- check VISION        # is the link set?
```
If it isn't set, tell the user: "Ask Sheri for the VISION B-roll link, then add a line
`VISION_BROLL_URL=<link>` to your .env file (open it with `notepad .env`)." Don't continue without it.

## Workflow
1. **Index the library** (once per project; takes about a minute):
   `npm run broll -- list VISION` → `video-projects/_broll/VISION/listing.json`.
2. **Read the saved footage log first:** `npm run broll -- log VISION` downloads the `_Footage-Review`
   log (`*-footage-log.json/.md`) and the used-shots list into `video-projects/_broll/VISION/log/`.
   Pick candidates from the log by tags, quality (prefer ★★★) and vertical fit. Never re-review clips
   the log already covers. Prefer shots not listed in the used-shots file, especially for openers and hero shots.
3. **Match B-roll to the talking head.** Use the transcript: place B-roll where the speaker describes
   something the audience should see (a full room, a class, the expo floor), not over emotional or key-point
   moments where the face matters. Keep the speaker's audio running underneath; B-roll audio stays muted.
4. **Preview before downloading.** Grab single frames straight from the library without downloading the clip:
   `npm run broll -- frame VISION "<clip path>" <seconds> video-projects/<slug>/review/<name>.jpg`
   Look at every frame you grab. Check it against the brand's footage don'ts (for VISION: no empty seats or
   aisles, no overalls or greasy hands, nothing that reads as low attendance).
5. **Download only the final picks** into the project:
   `npm run broll -- get VISION "<clip path>" video-projects/<slug>/broll`
   Clips are large (4K); download only what the edit uses.
6. **Show the user the plan** before building: a short list of B-roll picks with where each goes
   (transcript phrase + time) and one frame per pick. Wait for a go-ahead.
7. **Build it in.** Place clips as muted, timed video elements per the hyperframes skill. Reframe for the
   output shape (9:16 crop around the action). Hold B-roll 1.5–3 s per shot, cut on phrase boundaries.
8. **Record what you used** in the project's `VERIFY.md` under "B-roll used": clip path + in/out times.
   Tell the user, so Sheri can add them to the brand's used-shots list.

## Rules
- Brand file rules beat this skill's defaults; the user's direct request beats both.
- Never upload, move or delete anything in the library. This skill only reads.
- If WorkDrive won't load (error mentions static.zohocdn.com or a blank list), check the internet
  connection and that Google Chrome is installed, then try again. If the session expires mid-task, run the command again.
