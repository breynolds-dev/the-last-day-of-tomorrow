# Phase 8C.4D.2 — offensive workload screening
Executed 5760 pure JS rows and 2880 paired monotonic comparisons against canonical records at f0c58ea023a70bd979bcca35d03953687fa6f961. No Node aggregate execution. Base attack tuples are count, bonus, mean on hit (unrounded dice means), extra critical dice mean. Selected ordinary attack sequences from Wizards of the Coast 2024 Basic Rules creature stat blocks (https://www.dndbeyond.com/sources/dnd/br-2024/creature-stat-blocks); cross-edition fallback prohibited. SRD 5.2.1 full action parity not re-audited in this batch. Profiles transcribed from preparation text. Model assumes all attackers active, legal range/targets, independent normal rolls, no advantage or disadvantage; mimic uses ungrappled Bite. Wraith excluded from weapon-only rehearsal bonus. Sentinel uses melee attacks and one ranged response. Once-per-turn extra damage triggers on first hit, including conditional critical probability. No spell, save, aura, corrosion, ongoing damage, control, resistances, healing, initiative, attrition or actual focus-fire modeled. Party HP proxy 8*level+8 per PC, depleted half; illustrative not class-specific. Damage/HP is pressure indicator, not survival probability. No prediction of rounds to death.

Standard variant, AC18, four level11 fresh PCs (384 assumed combined HP):

| Encounter | All offensive boosts active | Offensive boosts removed | Reduction |
|---|---:|---:|---:|
| ENC-09 | 136.8 | 50.4 | 63.2% |
| ENC-10 | 63.2 | 39.8 | 37.0% |
| ENC-11 | 74.8 | 38.8 | 48.1% |
| ENC-12 | 74.4 | 42.0 | 43.5% |
| ENC-13 | 121.9 | 86.3 | 29.2% |
| ENC-14 | 81.5 | 60.6 | 25.7% |
| ENC-15 | 104.9 | 76.5 | 27.1% |
| ENC-16 | 83.9 | 60.4 | 28.0% |
| ENC-17 | 74.1 | 48.9 | 34.0% |
| ENC-18 | 115.0 | 76.7 | 33.3% |

This deliberately does not combine defensive equivalent rounds with offensive output to invent a victory probability. The strongest omitted mechanics include fire aura/burning, ooze splitting/corrosion, Vrock stun, undead HP reduction, mage area spells, golem breath/Slow, elemental restraint and grapple. Next major boss analysis and encounter-specific remediation. No difficulty certification.
