# Phase 8C.4D.10B — Citadel spatial combat and shared finale clock

## Scope
Conditional starts at 17:00 with actual prior entry, label knowledge, intact apparatus and specified preparations; no claim that a whole-day route supplies them. Uses ENC-08 room dimensions, housing/console coordinates, ART-08 and the real Phase6 runtime. All participants share one six-second round boundary regardless of scene. No instantaneous passage between rooms: interlocation travel is outside this fixture and still governed by the world graph. No production or canonical changes.

Selected 5-ft center-cell geometry: Chebyshev grid distance, 30-ft PC speed, boss flying movement 120 ft, 20-ft sampled ceiling, clear line segment from eye to eye. Pillars, plinths and throne are sampled 5-ft-square solid obstructions, 15/10-ft high respectively; these heights and creature footprints are hypotheses, not canonical dimensions. Cone uses axial length 60 ft, width equal to axial distance, center membership, straight-line total-cover exclusion. Local teleport uses actual visible vacant cell; movement rejects unresolved reach exits (Disengage available), rather than auto-adjudicating opportunity attacks. No half-cover sampling, friendly-creature cover, full Large footprint, dynamic throne screens, bay-valve geometry, Meteor collateral, all spells, reactions, or complete PC character builds. Bell follows holder to death point with visibility and grid-distance sampling; restoration returns to a preselected legal gallery cell or rejects pending adjudication. No arbitrary relocation, artifact acquisition or authority grant.

## Directed integration
- Gallery pillar occludes target; legal aerial repositioning restores sight. Crossscene attacks/travel and occluded movement reject atomically; same-scene teleport succeeds, crossscene teleport rejects. Cone saves must match derived membership, not caller-selected subsets.
- Real runtime source-off queued at first actual Utilize turn; second actual adjacent action completes at next shared boundary. Remote living operator cannot be targeted by boss in another scene. Primary throne selector also succeeds; Power heals once before isolation and no longer after while the local anchor remains connected.
- Actual combat HP/death is adjudicated into runtime. Dead operator cancels its pending operation; backup starts a distinct two-action sequence. Source stays connected until the second operator actually finishes. Nonfatal misses reject the round before unearned completion. Runtime has no general pause/resume API; interrupted nonfatal work requires separate adjudication and is not certified here. Canon preserves outlet setup progress when interrupted; this fixture tests uninterrupted setup only.
- Conditional actual Sword body defeat does not stop inlet. Two source actions at 17:00:12 isolate with 9008 integer tenths of DEU remaining (900.8 DEU). Premature release rejected by runtime. Exactly 100 console setup actions activate CONTAIN, then automatic transfer runs at 40 DEU/min, no dedicated operator required. Separate authorized release only after zero stored and durable disposition, at 17:33:00; all 9008 tenths contained, conservation checked. No victory from boss defeat or isolation alone.
- Actual Bell movement away from death point restores Life eligibility; next scheduled boss turn restores at selected gallery cell. No new item charge.

## Seeded policy
Eight deterministic seeds per policy and HP condition (full or half starting HP, not full resource depletion). Four selected PC roles use ordinary attack proxy; local-cut policy prioritizes assigned housing; split policy has two gallery PCs with prior Life/Form cuts and two energy operators. Boss uses actual movement, limited PWK/Disintegrate, derived Catastrophe and Scepter/Rebuke. No PC healing/spell tactics in seeded run; these policies are deliberately narrow, not exhaustive optimization. Stop at no local standing combatants (split continues until source isolated or no eligible operator), actual runtime reset, body defeat or 20-round cap. No extrapolation to probabilities, encounter balance, ultimate survival or full campaign victory.

| Policy | Full HP: source off /8 | Half HP: source off /8 | Full HP actual HP damage summed | Half HP actual HP damage summed | Cut count summed full/half |
|---|---:|---:|---:|---:|---:|
| Raw | 0 | 0 | 0 | 0 | 0/0 |
| Local cut | 0 | 0 | 0 | 0 | 16/16 |
| Prior Life/Form/Power cut | 0 | 0 | 69 | 79 | 24/24 |
| Split, prior Life/Form cut | 8 | 8 | 49 | 0 | 16/16 |

No body defeats; five actual all-dead reset stops among 48 nonsplit runs; other stops no local standing, not proof of subsequent death. All split runs isolate despite losing local standing. Split does not test eventual escape, access, or uninterrupted long-term control if Malachar pursues via actual travel. A directed post-body-defeat setup is independent of seeded outcomes.

## Sources
Campaign-local ENC-08, ART-08, finale/energy-mechanics.md, finale/energy-config.json, dm/runtime/state.mjs, world/travel.json. 2024 Basic Rules glossary (https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary), cone, area of effect and cover factual mechanics rechecked 2026-12-17. Original conditional test code; no reproduced external rules prose or assets.

Next: general interrupted control operation semantics, actual complete route and resource carryover validation before declaring the finale end-to-end verified.
