[README.md](https://github.com/user-attachments/files/35720656/README.md)
# Big-Brother-25

Custom Big Brother 25 season simulator. Structure follows the BB25 (US) page on the Big Brother Wiki:
https://bigbrother.fandom.com/wiki/Big_Brother_25_(US)

## Season structure (14 weeks, no Week 15)
- **Week 1** – Houseguests 1–16 play four premiere nomination competitions (2 all-female + 2 all-male groups by default). The **17th houseguest (cast slot 17)** is revealed only after those competitions, then plays the first HOH. HOH saves two of four nominees → Veto → **one of the original 16 is expelled** (never the 17th, the HOH or a nominee) → live eviction.
- **Weeks 2–14** follow the wiki's competition table (Nether Region in Week 2, Power of Invincibility Week 4, Humili-Week 6, Scary Week Double Eviction + Zombies Weeks 7–8, Comic-Week 11, double eviction Week 12, Final 4 Week 14 + 3-part Final HOH).
- HOH tie-break votes are **counted** (a 1–1 tie becomes "2-1").

## Config switches (`data/bb25-config.js`)
- `premiereGroupMode`: `"gender-split"` (default) or `"mixed"` (the real premiere groups were mixed).
- `invincibilityMustBeUsed`: `true` keeps the season at exactly 14 weeks; `false` lets the power expire (season then ends a week early).
- `netherRegionWeeks`: `[2]`.

Competition descriptions marked `verified:true` come from the wiki notes / episode recaps; others are intentionally short.
