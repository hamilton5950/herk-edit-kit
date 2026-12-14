# H+A brand identities

Every video made with this kit belongs to one of these brands. Each has its own folder:

| Brand | Folder | Status |
|---|---|---|
| VISION | `brands/VISION/` | Filled in (from the VISION Brand Guideline and 2027 Theme Guide) |
| MWACA | `brands/MWACA/` | Filled in (from the MWACA Brand Guideline, July 2026); logo files still needed |
| ACA | `brands/ACA/` | Needs filling in |
| NACAT | `brands/NACAT/` | Needs filling in |
| AEC | `brands/AEC/` | Needs filling in |
| BIMRS | `brands/BIMRS/` | Needs filling in |
| EuroTrain | `brands/EuroTrain/` | Needs filling in |

Each folder holds:

- `BRAND.md`: the brand identity (copy of `TEMPLATE.md`, filled in). Claude reads this before every step.
- `logos/`: logo files and theme artwork, exactly as supplied. Never recreate a logo.
- `fonts/`: font files the brand uses, when the licence allows sharing.
- `broll-library.md` (optional): notes on where the best B-roll is, written after a footage review.

## Rules

- **Private links never go in these files.** B-roll share links live only in each person's `.env`
  as `<BRAND>_BROLL_URL` (for example `VISION_BROLL_URL`, `EUROTRAIN_BROLL_URL`). This repository is public.
- Only Sheri (or someone she names) edits `BRAND.md` files. Changes reach the team when they run `git pull`.
- A newer official guideline from the client overrides the file. Update the file when that happens.
