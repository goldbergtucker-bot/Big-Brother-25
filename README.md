[README.md](https://github.com/user-attachments/files/35775229/README.md)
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

## Strategic nominations (optional, never automatic)
- **Backdoors:** a strategic HOH occasionally nominates two pawns hoping the Veto is used so a real target (competition threat, opposing strategic player, or rival) goes up as the replacement. The more strategic the HOH, the likelier; low-strategy HOHs almost never try it. It only works if the Veto is used and the target isn't the Veto winner.
- **Obvious duos:** a strategic HOH may nominate a showmance / bromance / best-friends pair to split them. Only pairs that are actually tightly bonded qualify, and the HOH must not be allied with them.
- Most weeks use the normal nomination logic. Not used in Week 1, double-eviction rounds or the Final 4 week.

## Prizes
Winner $750,000 · Runner-up $75,000 · America's Favorite Player $50,000
