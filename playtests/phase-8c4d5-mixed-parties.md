# Phase 8C.4D.5 — selected level-11 mixed-party combat sensitivity

**Status:** conditional round-by-round simulation; not a full tactical encounter simulator, actual character-sheet playtest, access proof, or CR certification. No canon changes.

## Party profiles and policy

Three four-character parties, all level 11:
- Balanced: Fighter, Paladin, Cleric, Wizard.
- Martial: Fighter, Fighter, Paladin, Cleric.
- Caster: Fighter, Cleric, Wizard, Wizard.

| Role | HP | AC | Main attack / DC | Selected legal resources |
|---|---:|---:|---|---|
| Fighter | 103 | 19 | +9 greatsword, 2d6+5 | Three attacks, one Action Surge, four Second Winds (1d10+11), Defense style, Graze |
| Paladin | 103 | 20 | +9 longsword, 1d8+7 +1d8 radiant | Two attacks, Dueling style, Sap, Divine Smite once per turn on hit (one free cast or one actual slot), 55 Lay on Hands, +3 aura to front group |
| Cleric | 91 | 18 | +9 spell attacks / DC17 | Sacred Flame 3d8+5, Guiding Bolt, Healing Word, Heal, Spirit Guardians, one Divine Intervention (5th-level Spirit Guardians, no slot) |
| Wizard | 68 | 15 | +9 spell attacks / DC17 | Mage Armor (precombat level-1 slot paid), Lightning Bolt, Chain Lightning, Magic Missile, Ray of Frost, Acid Splash, Shield reaction |

Max HP uses fixed post-first-level averages; Constitution +3 for the first three roles, +2 Wizard. Spell abilities +5 for cleric/wizard; Paladin Strength +5, Charisma +3. Cleric chain and shield assumed. Full spell slots by level: 4/3/3/3/2/1, Paladin 4/3/3. Depleted: half HP and floor-half slots before Mage Armor, no Action Surge or free Smite/Intervention, two Winds per Fighter and 27 Lay on Hands. This is a finite hypothetical starting state, not a rule about resting. Subclasses, feats, most features (e.g. Indomitable), items and allies omitted.

Boss initiative fixed at its listed score 28/26, PCs roll actual d20 plus modest Dexterity; deterministic tie-break. Boss targets lowest remaining HP+temp HP among conscious available PCs. Main action, bonus action and response policy are explicit; heal downed front allies with actual Lay on Hands, cast Heal/Healing Word according to missing HP, revive on natural 20 death save, track failures/successes and concentration. Cleric cannot spend slots on both Healing Word and a leveled action spell on one turn; Paladin chooses Smite or Lay on Hands. Wizard Shield is a reaction on a hit that the +5 AC can stop; expires at next own turn, no refresh without action cost. Guiding Bolt advantage consumed by the next attack against the boss; Sap disadvantages its next attack before the Paladin's next turn. No hidden resource refresh. Spirit Guardians uses one boss-end-turn trigger only with hypothesized occupancy; no movement-based double triggers. Frightened, Weakening Breath, Banish, temporary HP and separate damage types modeled in selected pressure policy; death saves are tracked but intentionally no enemy focus on downed targets.

Wizard uses high-level lightning save spells and then lower-slot Magic Missile / Ray of Frost if appetite allows, or Acid Splash if not. Cleric uses save cantrip or Spirit Guardians when appetite active; an explicit unaware test policy lets ranged spells feed Kevin once per casting at canonical rate. Magic Resistance grants save advantage; Legendary Resistance spent on selected level-4+ failed damage saves only. Both are fixed policy, not optimal adaptation. Resistance is per damage type; seals apply only to modeled direct boss damage. No Fire damage dealt by PCs.

## Encounter assumptions

Mask bits: 1 = K-P10 treatment / A-P13 prism; 2 = K-P11 beacon / A-P14 interlock; 4 = K-P12 / A-P15 protection seals. A window is the common effective coverage duration (3 or 10 rounds); no real device movement/activation simulation. All four seals assumed actually issued where selected; no refill. Prior=true assumes Kevin ration, halter, foreboots, or Aurelius actual reserve cutoff and lair seal; prior=false restores those baseline traits, four dragon legendary actions and five LRs in the treasury. Independent audit conduits aren't modeled even in prior=false. The no-prior, no-mask scenario therefore is a partial unprepared baseline, not a proof of difficulty. Kevin removes halter then foreboots in early boss turns, not harness preemptively. Aurelius with reserve active consumes one actual token per start turn (three maximum, 45 temp HP nonstacking).

Pressure=false uses only selected attack actions and legendary attacks. Pressure=true adds actual rolled recharge, Bellow/Fire Breath targeting two conscious exposed PCs (assumed cone), Weakening Breath replaces one Rend, Banish at most once per dragon turn cycle, and limited condition effects. No grappling/swallowing, Tail prone, World-Shaking Movement, dragon Guiding Light or custom audit effects, actual movement/reach, terrain, fire shutters, spell friendly fire, range, attack opportunities, object targeting, or adaptive device destruction modeled. Front-group proximity to Paladin aura and touch targets is assumed; cleric in Spirit Guardians mode stays in range of boss at boss end-turn. Mage Armor is assumed active (within duration). All effect durations are coarse round windows; the damage penalty from Weakening Breath is applied once per damage event (not individual component). No falling damage on banishment return. Stop when boss drops, all PCs down, or 20 rounds. Win = boss HP zero and at least one conscious PC; not safe rescue or casualty-free win.

## Results

1,536 matrix profiles × 20 seeds = 30,720 trials. Separate representative 100-seed slices below (not independently randomized from matrix); 8,400 directed sensitivity trials, 600 finite-resource checks. All four PC roles use finite selected rules. Full ten-round effective coverage; fresh party, earlier preparations completed, pressure enabled.

| Encounter, party | None added | Exposure + interrupt | Exposure + seals | Interrupt + seals | All three |
|---|---:|---:|---:|---:|---:|
| Kevin balanced | 0 | 47 | 76 | 0 | 100 |
| Kevin martial | 0 | 81 | 95 | 0 | 100 |
| Kevin caster | 0 | 1 | 0 | 0 | 99 |
| Aurelius balanced | 0 | 16 | 24 | 84 | 100 |
| Aurelius martial | 0 | 64 | 59 | 99 | 100 |
| Aurelius caster | 0 | 0 | 0 | 83 | 97 |

| Encounter, party | No prior / no additions | All three, three rounds | All three, depleted | All three, no Spirit Guardians |
|---|---:|---:|---:|---:|
| Kevin balanced | 0 | 0 | 67 | 100 |
| Kevin martial | 0 | 0 | 100 | 100 |
| Kevin caster | 0 | 0 | 0 | 88 |
| Aurelius balanced | 0 | 5 | 90 | 100 |
| Aurelius martial | 0 | 14 | 100 | 100 |
| Aurelius caster | 0 | 0 | 0 | 87 |

All values are wins out of 100 conditional trials; not campaign or tabletop probabilities. Kevin's two-lever success is composition-sensitive, especially against Bellow and without a Paladin aura. Aurelius interrupt+seals is robust in this selected slice, but other pairs depend on composition. Depleted caster safety is especially poor for both. Preserve these findings, do not weaken canon solely to make every composition achieve a target win rate. Further real-sheet cases should include alternate caster tactics, preparation arrival and activation, actual positioning, enemy movement, grapple/swallow or audit pressure, legitimate peaceful objectives and withdrawals. No mandatory unique artifact or route.

## Sources
Official SRD 5.2.1 (https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf), official 2024 Basic Rules character classes and spell descriptions (https://www.dndbeyond.com/sources/dnd/br-2024/character-classes and https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions), 2024 creature records for Tarrasque and Ancient Gold Dragon (https://www.dndbeyond.com/monsters/5195232-tarrasque and https://www.dndbeyond.com/monsters/5194885-ancient-gold-dragon). Pinned 2024 API class and spell records checked at commit a2a71c47850b401b1b125c3fddae12aa1e83e4f9 as in srd/manifest.json (class hit dice/save proficiencies and selected spell levels/damage/casting times). No external text reproduced; sources verify selected factual mechanics, not character builds, campaign rules, AI or simulation outcomes.
