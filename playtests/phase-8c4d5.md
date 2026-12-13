# Phase 8C.4D.5 — conventional attack attrition stress test
Owner reports all 24 suites passed after PR63 (SHA not independently provided). Executed 10800 profiles, 216000 seeded abstract trials in development JS. Node runner not executed. Reuses historical selected attack tuples, not independently reverified full SRD stat blocks. No canon changes. Each side takes a grouped turn, enemies refresh temporary HP on individual turns, dead combatants cease attacks; PCs focus lowest remaining pool, enemies focus lowest HP. PC HP, AC18, attack bonus and fixed average damage are illustrative, not actual character builds. All attacks assumed legal and in range; no healing, death saves, initiative granularity, spell slots, control, base regeneration, immunities, resistances except local field, or special monster actions. Area opening is a generic four-target damage proxy, not a spell or rules claim. Response modeled on sentinel turn not initiative20. No probability of actual victory; 20 seeds per profile are a coarse sensitivity sample. Mask bits: 1 AC cutoff, 2 attack resistance cutoff, 4 temp HP cutoff, 8 offensive cutoff. All cutoffs assumed completed beforehand; no time/access validation. Initial temporary HP zero until first enemy turn, consistent with start-turn triggers. 
Standard roster, four fresh level11 PCs, party first, attack-only: wins out of 20.
| Encounter | None | AC+temp | Offense | AC+temp+offense | All |
|---|---:|---:|---:|---:|---:|
| ENC-09 | 0 | 5 | 0 | 20 | 20 |
| ENC-10 | 19 | 20 | 20 | 20 | 20 |
| ENC-11 | 8 | 20 | 19 | 20 | 20 |
| ENC-12 | 1 | 11 | 11 | 20 | 20 |
| ENC-13 | 0 | 4 | 0 | 18 | 18 |
| ENC-14 | 0 | 18 | 0 | 20 | 20 |
| ENC-15 | 0 | 0 | 0 | 1 | 19 |
| ENC-16 | 0 | 14 | 0 | 20 | 20 |
| ENC-17 | 0 | 17 | 0 | 20 | 20 |
| ENC-18 | 0 | 18 | 0 | 20 | 20 |
These are stress-test outcomes, not difficulty certifications. Prepared losses identify possible remaining balance issues; unprepared successes flag possible insufficient pressure. Full stat verification and class-specific combat scenarios remain required. No peaceful route validation or major boss simulation in this batch.
