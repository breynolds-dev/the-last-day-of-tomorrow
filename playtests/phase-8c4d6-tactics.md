# Phase 8C.4D.6 — tactical support sensitivity (first increment)

Opt-in `tactics` requires `fullBattle`. Existing baseline policy and canonical statistics unchanged. These are selected four level-11 hypotheses on the existing Kevin/Aurelius boards; not complete character sheets, 3D geometry, actual access, mission success, or statistical win estimates.

- Wizard reserves the final first-level slot for Shield; chosen policy casts only outside own turn, only on a noncritical hit that +5 AC can prevent, using one actual slot and reaction until next own turn. Selected melee and Guiding Bolt attacks check this; not a general reaction spell system. Higher slots are not used for Shield. The policy assumes known attack total.
- Cleric or paladin may spend a first-level slot/action on Bless during the first five rounds if two or more eligible unblessed targets (including a martial) are within 30 ft and visible. Up to three selected targets, preference for martial allies and self, no duplicate active bonus. Actual d4 per attack or covered saving throw, one-minute expiry, concentration lost on incapacitation/death/banishment or failed Constitution save (DC 10 or half damage rounded down, capped at 30; temporary HP still takes damage). Separate deterministic support-RNG stored in state survives transactional clones; it does not promise common random numbers for divergent battles. Selected existing Con modifiers, including +3 for cleric/paladin. Actual action and slot accounting, including rejection of a second slotted spell in the same own turn; cantrip or nonspell bonus still permitted.
- Active paladin grants assumed +3 Charisma aura within 10 ft and actual line, no stacking; suppressed if incapacitated or separated by a swallowed/banished state. Frightened attack disadvantage suppressed in aura (Aura of Courage); underlying timer remains. Covered saving throws include weakening, selected cone, Banish, audit, concentration and death saves, not grapple checks. Natural 1/20 death saves retain their special effects.
- Before routine control assignments, cleric/paladin can spend legal movement to reach a living downed ally, prioritize higher death failures then travel cost, and use actual Healing Word/Heal or Lay on Hands. Does not teleport, retrieve swallowed ally, resurrect or give a second bonus action. If movement reactions interrupt, recheck. No automatic extra post-fight healing.
- This increment does not add all support spells, subclass options, tactical formations/retreat, complete equipment, precise 3D or remaining major boss spatial implementations. Existing class/ability score and control assumptions retained. No new canonical route or encounter triggers.

## Paired fixed-seed matrix

126 battles (63 identical historical baseline cases + 63 enhanced policies), same board, composition, pressure, preparation and start-resource inputs. Counts are observations, not calibrated probabilities. No baseline regression in historical aggregate outcomes.

| Group | Trials per policy | Standing wins baseline/enhanced | All standing baseline/enhanced | Deaths baseline/enhanced | Revivals baseline/enhanced |
|---|---:|---:|---:|---:|---:|
| Unprepared | 18 | 0 / 0 | 0 / 0 | 37 / 29 | 29 / 40 |
| Prepared | 45 | 7 / 7 | 1 / 2 | 79 / 81 | 62 / 118 |

Enhanced used 7 Shield reactions, 84 Bless casts and 172 concentration saves; 471 slots expended vs 352 baseline. One enhanced battle hit the 20-round cap; no baseline did. Prepared Kevin fresh counterplay 1/6→0/6, default Aurelius 0/6→1/6, conditional south 1/6→1/6. Depleted prepared counterplay went 1/18→0/18; fresh abilities-only 4/9→5/9. This policy trades actions, resources and exposure for rescue; some individual outcomes worsen, so do not infer monotonic benefit or balance certification. Keep canonical mechanics; next expand remaining major-boss actual-turn models and test alternate cooperative tactics and objective success, not just boss HP.

Directed regressions: Shield avoids triggering/subsequent attack without another reaction/slot, reset at own turn; duplicate Bless recipients rejected without consumption, one slotted spell per turn, downing loses concentration, temporary HP damage triggers capped DC, actual expiry, aura range/incapacitation. Old full-battle test retained.

Sources: official 2024 Basic Rules character classes (https://www.dndbeyond.com/sources/dnd/br-2024/character-classes), spell descriptions (https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions), SRD 5.2.1 concentration (https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf), pinned 2024 API indexes in srd/manifest.json. Original simulation policy; no imported text or new campaign exception.
