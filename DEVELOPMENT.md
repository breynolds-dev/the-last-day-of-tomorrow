# Active roadmap — Eastwick level 5 tabletop conversion

Build on the existing level-5 branch: six registered PCs, 4–6 attending, explicit fixed encounter attendance variants, Temporal Sparks and a single whole-sheet Soul Swap anomaly. No runtime, CI, DEU or new numerical simulator. [Baseline](campaign/level-5.md) · [Sparks](progression/temporal-sparks.md) · [Displacement](rules/temporal-displacement.md) · [Observatory](quests/standalone/sq-11.md) · [Migration readiness](campaign/archivist-migration.md).

The work below records earlier phases and is historical wherever it conflicts with these active decisions.

# Development roadmap — KISS

## Current direction: tabletop simplification

KISS-01 progression clarification: retain the original 18 Temporal Gifts and three discovery milestones as active tabletop progression. Replace the rank ladder with remembered facts and demonstrated routines. No runtime or gift-effect changes; human balance testing remains pending.
Owner instruction: keep this a simple tabletop adventure. **Cancel Phase 8C.4D.10P and further simulation expansion.** Earlier technical phases, candidate routes, regression counts and numeric model are historical compatibility work, not proof of table fun or active rules.

| Pass | Goal | Status |
|---|---|---|
| KISS-01 | Active three-objective finale, qualitative outlets, simple clock, no mastery ranks or checkpoint recipes; Temporal Gifts retained at three milestones, concise DM entry points | Implemented; needs human table feedback |
| KISS-02 | Condense the eight major encounter sheets: hook, motive, telegraph, meaningful preparation, peaceful options, relevant combat stat block and outcomes; reduce special counters/gear combinations | Implemented; needs human table feedback |
| KISS-03 | Simplify artifact cards and optional quest/festival instructions, preserving identity and core clues | Implemented; needs human table feedback |
| KISS-04 | Run human session playtests focusing on enjoyment, pacing, difficulty and DM workload; revise based on observations | First-session and practice guides ready; live player feedback pending |

### KISS-04: ready for the table
[Conventional quick tabletop cards](encounters/conventional/tabletop.md) cover ENC-09–18 with unchanged fixed rosters, existing local effects, peaceful alternatives, clues and DM lines. The earlier numeric release thresholds, mastery and preparation portfolios are not active play. This is a usability pass, not a new balance phase.
[First-session guide](campaign/first-session.md) and [human playtest notes](playtests/tabletop.md) are ready. The 3-hour session outline is a suggestion; isolated 15–40 minute practice scenes are optional and not saved campaign state. Opening route times checked against the public travel graph and actual clue/cutoff timing. No live session has been conducted and no balance or pacing claims are made. Next step: play with people, collect brief feedback and revise only demonstrated friction; no further subsystem expansion.

### Design decisions in KISS-03
36 quick item cards and a separate DM acquisition reference, 30 optional quest hooks, 15 festival activities. Preserve all stable IDs, original source mechanics, clue windows, shared contest/prize identity and actual access/custody. Use ordinary scene time and state; no completion ledger, separate minigame or numerical energy accounting. Full records and machine files remain intact. Summary references are not new item effects or proof of balance; human playtesting remains pending.

### Design decisions in KISS-02
Eight active short encounter sheets under encounters/tabletop/ link to the existing combat blocks, schedules and route detail. Reginald drops courtyard AC and material-unit accounting (actual stone still required); Aurelius retains two thematic audit effects without independent conduit tracking. Later supplemental combat gear/stat modifiers no longer apply by default. Larry retains EX-55 and his six reaction tables; Kevin retains animal-handling behavior, Mortimer restoration, Executioner jurisdiction/return, Archivist jurisdiction, and Malachar anchors. No runtime changes, new CR claims or numerical screening. Test pacing and difficulty at a real table.

### Design decisions in KISS-01
No DEU or substitute resource tracker in active play. One approximate 15-minute discharge scene for any viable outlet, ordinary single Utilize control actions, no hidden numerical collapse threshold. 17:15 overload uses source-connected/open-bays prevention. Preserve the 06:00 reset, 16:00 gate, 18:00 deadline, actual catastrophe and multiple endings. These are table-first design choices, not a claim that the prior numerical fixtures validate new timings. No active runtime requirement; old machine files remain unchanged. Existing specific standard D&D stats, unique artifact effects, geography, critical clue IDs and NPC identity retained. High-complexity encounters/artifacts remain for the next focused passes rather than being silently rewritten.

## Historical development record (the numerical simulation, not the active tabletop design)
Status: Phase 6D conditional route calculations complete; full world and tabletop validation pending.
| Task | Dependencies | Acceptance criteria | Status |
|---|---|---|---|
| F01 Loop rules | none | reset, death, echoes, clock, replay, resources, gifts and mastery defined | design complete; tests pending |
| F02 Divine laws | F01 | luck, antimagic, energy, duplication, artifact and spell interactions defined | design complete; tests pending |
| F03 Timeline | F01 | every event has time, trigger, alternate outcome, affected entities | design complete; scenario playtest pending |
| F04 Knowledge matrix | F02,F03 | every critical fact has 3+ independent reachable sources | design complete; static checks passed; dynamic playtest pending |
| F05 SRD validation | none | verify 2024 endpoints, creature XP, spells, item rules, attribution | partial: pinned data and indexes available; official record audit pending |
| F06 Districts | F03,F04 | travel times, locations, NPC schedules and entrances | design complete; scene feasibility pending |
| F07 Encounters | F02,F05,F06 | stat blocks, telegraphs, 3+ solutions, failure clues, mastery scripts | 8 major and 10 conventional encounters designed; official trait audit and playtest pending |
| F08 Artifacts | F02,F05,F06 | activation, targeting, limits, attunement, acquisition and interactions | 36/36 item placements defined; playtest pending |
| F09 Quests and festival | F04,F06 | 25–35 optional quests, 12–16 attractions, clue redundancy | 30 optional quests and 15 attractions designed; playtest pending |
| F10 Finale | F02,F04,F07,F08 | independent boss and catastrophe objectives, multiple valid endings | 6A–6D design complete; conditional routes checked; tactical/world validation pending |
| F11 DM/player aids | F01–F10 | runnable session guide, trackers, spoiler-free handouts | pending |
| F12 Playtest | F11 | test route timing, party death, artifact exploits, Larry, alternate endings | pending |
Phase 1 references: [loop](rules/time-loop.md), [death](rules/death-and-resurrection.md), [divine laws](rules/divine-laws.md), [artifacts](rules/artifact-interactions.md), [spells](rules/spell-interactions.md), [exceptions](rules/campaign-exceptions.md), [mastery](progression/mastery.md), [gifts](progression/temporal-gifts.md), [checkpoints](checkpoints/mechanics.md), [validation](srd/validation.md), [acceptance cases](playtests/phase-1.md).
Next: F07/F08 encounters and artifacts; F05 official record audit continues incrementally. Scope remains 6–8 sessions, 8–10 districts, 7–9 major encounters, 30–40 artifacts, 45–65 NPCs.

## Phase 1B — SRD data integration
- Pinned source, factual indexes, local sync and lookup tooling: implemented.
- Official record audit: partial (Tarrasque and Archmage baseline fields).
- Full-text redistribution and live REST parity: pending. See [SRD integration](srd/README.md) and [validation](srd/validation.md).


## Phase 2 — Everwick
- 10 districts, 61 named locations, 57 NPC schedules, 67 events, 12 shortcuts/gateways, 18 conditional interventions, 36 artifact placements/candidates.
- Static reference and travel checks passed. Scene timing, access, combat and final route remain pending playtest.
- See [world atlas](world/README.md), [timeline](timeline/master.md), [NPC schedules](npcs/README.md), [clue locations](knowledge/phase-2.md), [placement registry](artifacts/placements.md), [validation](playtests/phase-2.md).

## Phase 3 — Investigation network
- 28 critical facts, 56 optional facts, 100 scenes, 20 false-lead outlines. Original K01–K16 retained.
- Static redundancy and individual baseline route checks passed; dynamic playtest and finale feasibility pending.
- [Guide](knowledge/README.md), [matrix](knowledge/matrix.md), [false leads](quests/false-leads/README.md), [validation](playtests/phase-3.md).

## Phase 4A — benchmark batch
ENC-01 Reginald and ENC-02 Larry complete at playable design level; remaining six major encounters pending. Custom CR/XP unvalidated, imported SRD baseline numbers not independently audited here. Added explicit timing/guard corrections and acceptance scenarios. Next batch Kevin, Aurelius, Mortimer; then Executioner, Archivist, Malachar. Phase 4B item mechanics and Phase 4C conventional combat remain pending.

## Phase 4A — batch 2
ENC-03 Kevin, ENC-04 Aurelius, ENC-05 Mortimer designed; custom CR and playtest pending. Pinned upstream records retrieved for all three; official trait audit still pending. Timeline guards and intervention semantics clarified. Next: Executioner, Archivist, Malachar. Finale energy capacity intentionally deferred to Phase 6.

## Phase 4A — celestial batch
ENC-06 Executioner, ENC-07 Archivist, ENC-08 Malachar designed. All eight major encounters have custom mechanics, alternative solutions and mastery. Official Solar/Sphinx trait audit and balance pending. Anchor mechanics specified; Phase6 numeric catastrophe ledger and ending scripts remain open. Next Phase4B artifacts (36 existing placements), then Phase4C conventional combat.

## Phase 4B.1 — core artifacts
ART-01–11 fully specified in individual JSON and Markdown; player cards, acquisition costs, explicit effects, exceptions and acceptance cases. Static references passed. New Chair HP precedence and victory expiry, scoped Shears/Bell/Quill and Phoenix rules are provisional homebrew decisions. Phase4B.2 remaining20 homebrew candidates, Phase4B.3 five standard items; official SRD audit and tabletop pending.

## Phase 4B.2 — additional artifacts
ART-12–31 specified in individual JSON and Markdown with original PLACE aliases preserved, player cards and acceptance scenarios. Static references passed; custom balance and tabletop pending. Next Phase4B.3 five standard SRD items with official verification, then conventional combat Phase4C. Energy ledger remains Phase6.

## Phase 4B.3 — standard items
All five standard SRD items defined, official entries audited and names/rarities matched pinned index. All36 placements now defined; standard charges preserved, explicit bounded planar displacement rule recorded. Static references passed. Full upstream parity, creature trait audit, dynamic simulation and tabletop pending. Next Phase4C conventional combat and encounter budgets.

## Phase 4C — conventional combat
Ten optional encounters ENC-09–18, 30 fixed roster variants; event hooks, tactical scenes, alternatives and consequences. Pinned XP and references checked, official trait audit and tabletop pending. Phase4 design complete. Next Phase5 quests and festival (25–35 quests,12–16 attractions), then Phase6 finale.

## Phase 5A — mysteries and rabbit holes
All20 FL outlines expanded into individual JSON and Markdown quest designs with hooks, dialogue, existing timed clue beats, concrete resolution, failure, rewards and replay. Static references and original reward coverage checked; actual multi-scene routes and tabletop pending. Next Phase5B additional standalone quests, then Phase5C festival attractions.

## Phase 5B — standalone quests
Ten SQ-01–10 playable designs, 30 local steps, existing clues and items, actual actor/access conditions, alternative resolutions, failure, rewards and replay. No new critical gates or artifact instances. Static references passed; route timing and tabletop pending. Next Phase5C festival attractions, then Phase6 story and finale.

## Provenance review — before Phase 5C
Added [creative attribution register](ATTRIBUTION.md) for documented inspirations, reference adventure, SRD and pinned data, and campaign-specific NPC/quest/item inventory. Retrospective and not an exhaustive originality or rights audit. Future source additions must update register in same PR. Phase5C unchanged/pending.

## Phase 5C — festival attractions
15 FEST-01–15 designs, shared activity ledger, spoiler-light visitor program, participation costs, rewards and actual timeline constraints. Static references checked; tabletop and route timing pending. Creative provenance updated. Phase5 design complete. Next Phase6 main story and finale: quantitative catastrophe ledger, viable routes, endings, session pacing and safeguard disengagement.

## Phase 6A — catastrophe mechanics
Four finite outlets, quantitative inlet/ledger, primary and fallback controls, conditional overload and hard-capacity destruction, safeguard release. Fifteen numerical scenarios executed, no claim of route or tabletop feasibility. No mandatory artifact or boss kill. Attribution updated. Next 6B endings, 6C narrative, 6D full-day routes/checkpoint validation.

## Phase 6B — alternate endings
Eight END modules, scoped divine authority/negotiation procedure, deterministic narrative classifier with 22 executed selection cases, actual final-state consequence modules and regression runner. No new victory condition or mandatory item. Attribution updated. Full route, tactical and tabletop testing pending. Next Phase6C campaign narrative, then 6D optimized routes/checkpoints.

## Phase 6C — campaign narrative
Six flexible session guides, seven revelation themes, opening/reset/ending motifs, Tock dialogue, table procedure and spoiler-light player introduction. Static references checked, 15 manual acceptance cases pending. No new mandatory narrative gates. Attribution updated. Next Phase6D full-day routes/checkpoint validation.

## Phase 6D — conditional route validation
Eight schedules checked against travel graph, clue windows and integer energy ledger; four sensitivity calculations. Corrected Kevin arrival timing. No certified deterministic checkpoint, full world-state simulation or tabletop proof. Next Phase7 DM tools and trackers, then Phase8 playtesting and remediation. Attribution updated.

## Phase 7A — DM references
Read-only Node CLI and quick reference implemented; local index/directory generator and regression runner provided. Complete standalone execution pending. Next 7B runtime state, 7C checkpoints, 7D AI retrieval integration.

## Phase 7B.1 — runtime foundation
Shared clock, guarded event notices, simultaneous task completion, integer energy ledger, explicit DM-approved controls, reset and victory lifecycle. 12 development fixture checks executed; standalone runner and full world simulation pending. Next 7B.2 actual custody/NPC/resource operations and durable save validation before 7C.

## Phase 7B.2 — world state and persistence
Transactional world edits, canonical NPC/item records, named PC resource pools, effect markers, frozen baseline, integrity-checked saves and local CLI. Nine pure JS fixture tests executed; standalone Node integration/persistence tests pending. No autonomous NPC schedule or combat simulation. Next Phase7C checkpoint management.

## Phase 7C — checkpoint management
Versioned DM-attested recipe recording, prerequisite checks, parallel batches, conservative atomic replay, manual boundaries and cursor invalidation. Twelve stub-adapter tests executed; actual runtime integration and full route/tabletop validation pending. Next Phase7D AI-assisted DM integration.

## Phase 7D — AI-assisted DM interface
Model-agnostic private retrieval, compact state, player allowlist, structured proposal/approval adapter, prompt and examples. Eleven synthetic fixture tests passed; real runtime, model and full repository tests pending. Phase7 implementation complete at design/prototype level. Next Phase8 regression execution, consistency remediation and tabletop validation.

## Phase 8A — regression gate (initial batch)
Added aggregate Node/Python runner and GitHub Actions workflow. Direct local clone blocked by DNS; full suite execution not verified. Review CI results and remediate before declaring Phase8A complete.

Phase8A update: owner requested inactive CI, Node 24. Workflow moved outside active workflow directory; no repository Actions settings changed. Original Node 22 run #1 reported success; Node 24 execution pending local testing. Do not activate Actions without explicit owner approval.

## Phase 8A — local regression evidence
Owner reported all eight aggregate local regression suites passed, 518 canonical records and 36 placement aliases validated, six Python tests passed. Exact tested revision and Node version not printed. See playtests/phase-8a-local-results.json. Local regression milestone accepted; Node24-specific evidence pending. No Actions activation. Next Phase8B semantic campaign consistency audit.

## Phase 8B.1 — evidence consistency
Reviewed core schedules and clue/fact records; clarified 22 clue evidence entries and synchronized 26 district paragraphs. All non-evidence scene fields unchanged. Identified Mortimer and Reginald timing conflicts, Cluckington exception requires explicit verification; tracked in playtests/phase-8b1.md. Phase8B remains incomplete. No Actions execution; local regression pending.

## Phase 8B.2 — coordinated NPC timing
Corrected B-01–03 actual walking and handover times; also king and Executioner timing. Static results recorded in playtests/phase-8b2-results.json. Updated identified artifact/scene/event references. Full availability and textual consistency audit pending 8B.3/4. No Actions execution.

## Phase 8B.3 — targeted artifact and quest dependency remediation
36 placements and 45 index entries checked; no dangling listed item/clue/event/actor/location references. Fifteen shared item reference groups mapped. Corrected shared grappling window and award, archery reward, acquisition tie priority and loan distinction. Six static checks passed. Individual quest-body/embedded scene reconciliation and dynamic resource simulation pending. See artifacts/acquisition-audit.md. Local regression pending; Actions inactive.

## Phase 8B.4 — finale consistency
Synchronized nine stale route clues and custody projections; static route checks recorded in playtests/phase-8b4-results.json. No certified checkpoint or simulated victory. Remaining embedded scene reconciliation and dynamic tests tracked; next Phase8C rules audit after resolving any static failures. Actions inactive.

## Phase 8C.1 — major creature base audit
Five official SRD stat blocks checked against printed pages. Initiative, legendary uses and selected omitted details corrected; explicit homebrew retained. Conventional creature audit pending. No Actions execution; no local aggregate regression run.

## Phase 8C.1B — conventional creature audit
All 17 roster bases checked against official SRD; 30 variants/47 entries matched numeric fields and XP sums. Updated selected trait interactions and campaign boundary guidance, preserved rosters. Local aggregate regression pending. Actions inactive. Next Phase8C.2.

## Phase 8C.2A — standard rules foundations
Official SRD pp.105–106,120,182,190 checked; clarified spell economy, longer casting, Counterspell, overlap and grappling. Remaining spell/item/restoration verification in 8C.2B. No Actions or local aggregate execution.

## Phase 8C.2B — revival and selected high-impact rules
Official SRD pages 102,109,157,159,175,180 inspected. Clarified death/attunement, Revivify/Raise Dead, Phoenix exhaustion exception, Wish and Antimagic Field. Remaining spell-specific details and homebrew interactions tracked for follow-up. No Actions execution or local aggregate run.

## Phase 8C.2C — additional named spells
Clarified Banishment, Dispel Magic, Gentle Repose, True Resurrection, Clone, Simulacrum and Prayer of Healing. Online official 2024 Basic Rules used; no full dataset parity claim. Banishment boundary exception explicit. Next 8C.3. No Actions execution.

## Phase 8C.3A — soul and concentration exceptions
Resolved two tracked ambiguities through explicit DE-04 and EX-29/30. Eleven manual acceptance cases authored, not executed. Remaining homebrew combinations and runtime integration open. Actions inactive.

## Phase 8C.3B — combined artifact precedence
Clarified Crown/Chair/Phoenix death, expiry and HP precedence; Sword/Sandwich/Bell/Shears execution and restoration distinctions. Eight manual cases authored, not executed. Owner reported 11/11 aggregate suites passing before this batch (commit and Node version not supplied). Actions inactive. Next: activation/suppression and duplicate/resource interactions.

## Phase 8C.3C — suppression and resource provenance
Documented activation versus persistent effects, clarified ART-24 suppression lifecycle and resource provenance. Ten manual acceptance cases authored, not executed. Actions inactive. Next: encounter balance and outstanding homebrew review.

## Phase 8C.4A — conventional encounter budgets
Recomputed all 30 roster XP sums and 360 budget bands across levels 11–13 and sizes 3–6. No roster changes. Official 2024 online Basic Rules budget table consulted. Static arithmetic checked; no combat simulation or local aggregate run. Actions inactive. Next 8C.4B major boss analysis.

## Phase 8C.4 — owner-directed balance revision
Unprepared hostile encounters ENC-01–18 target Above High or effectively Impossible; multiple discoverable preparation levers progressively reduce threat. Existing 8C.4A matrix retained as baseline diagnostic, not target. Added normative preparation design and acceptance requirements; no encounter stat changes or combat validation yet. Next 8C.4B major boss audit and remediation, then conventional redesign and combination validation. Actions inactive.

## Phase 8C.4B.1 — Reginald and Larry preparation redesign
Added three independent local Reginald harness relays with physical cutoffs, explicit overlap and illustrative damage screening; expanded Larry's existing causal inventory into concrete preparation tasks. Candidate portfolios and manual tests documented. Local scene state remains DM-adjudicated; no new global flags or automatic simulation. No certified Above High/Impossible classification or combat wins. Next Kevin/Aurelius. Actions inactive.

## Phase 8C.4B.2 — Kevin and Aurelius preparation redesign
Added Kevin's appetite ration, voluntary halter and acoustic baffles; Aurelius's four audit conduit cutoffs and independent lair seal. Existing peaceful routes, artifact custody, event guards and energy ledger preserved. Illustrative damage screening and candidate portfolios, not certified wins. Manual cases unexecuted; local aggregate pending. Next Mortimer/Executioner. Actions inactive.

Owner direction update: genuine peaceful solutions for all encounters wherever feasible, treated as first-class objective wins; character-driven light comedy, dry wit and sincere motivations rather than slapstick. Added to agent instructions and encounter acceptance template, with Kevin/Aurelius peaceful beats. Remaining encounters require individual review.

## Phase 8C.4B.3 — Mortimer and Executioner preparation redesign
Added three independent office fixtures and three NPC-specific equipment fittings; preserved six restoration contingencies, mandate and existing peaceful wins. Added character beats and screening calculations, candidate portfolios and manual acceptance cases; no certified combat wins, local aggregate or full-loop execution. Next Archivist/Malachar. Actions inactive.

## Phase 8C.4B.4 — Archivist and Malachar preparation redesign
Added three independent archive security controls; documented Malachar preparation portfolios around existing four anchors, actual recruitment, legal/negotiated shutdown and independent energy resolution. Character-driven peaceful beats included. Eight major encounters now revised at design level; combat viability and peaceful full-loop feasibility remain unverified. Manual cases unexecuted; local aggregate pending. Next conventional redesign 8C.4C. Actions inactive.

## Phase 8C.4C.1 — Laundry, Cheese and Fire Drill
Added three independently disableable support systems per encounter, synchronized JSON/Markdown and clue evidence, preserved existing roster/event guards and peaceful solutions. Static roster equality checked for all three; no custom CR, certified difficulty or executed combat cases. Next ENC-12–14. Actions inactive.

## Phase 8C.4C.2 — Mimics, undead and celestial visitors
Added five preparation levers per encounter, including individual feeding, performance contract fulfillment and bounded receiving annex. Synchronized canonical JSON/Markdown and clues; all three roster arrays unchanged. No certified difficulty, combat or route execution. Next ENC-15–18. Actions inactive.

## Phase 8C.4C.3 — Final conventional preparation redesign
Added five preparation categories each to ENC-15–18, covering security maintenance, evacuation mediation, sentinel responses and auxiliary weather controls. Synchronized JSON/Markdown and clue evidence; four roster arrays unchanged. All 18 encounters now revised at design level. No combat or peaceful route validation claimed; next 8C.4D coverage, combination analysis and remediation before full-loop simulation. Actions inactive.

## Phase 8C.4D.1 — defensive screening
Executed pure JS conventional defensive workload screening against pinned repository records: 5760 rows, 8640 monotonic comparisons. Added repeatable Node regression (not executed here). Not combat simulation, no certified difficulty; major bosses and offensive/route validation remain pending. Actions inactive.

## Phase 8C.4D.2 — offensive screening
Executed 5760 attack-output rows and 2880 monotonic comparisons using fetched canonical rosters. Added Node regression (not executed here). No actual combat or win probabilities, major bosses pending. Actions inactive.

## Phase 8C.4D.3 — major boss screening
Executed 1344 pure JS rows and 672 paired comparisons across seven numeric bosses; Larry qualitative causal analysis. Documented limitations, distinct restoration/immunity/control risks and targeted remediation priorities. Node regression not executed here; no combat or route certification. Next 8C.4D.4. Actions inactive.

## Phase 8C.4D.4A — Reginald rewrite
Replaced armor/greatsword/relays with layered unarmored defense, two independent gauntlets, seven hereditary forms, finite stone, separate oath, ceremonial scored contest and optional emergency recruitment. Added NPC roleplay library with 51 reactive one-liners and pose guidance. Synchronized affected clues, artifact records, handouts, rules and historical test expectations. Original IDs and schedule retained. New manual cases unexecuted; mathematical layer checks executed in development JS, Node aggregate not run; Actions inactive. Next Kevin and other balance remediation.

## Phase 8C.4D.4B — Kevin remediation
Expanded independent rescue halter, boot pairs, grounding mats, trained retreat and actual staff teams. Preserved peaceful toy/cancellation/recruitment, standard baseline and 1400 DEU/50 per minute outlet. Added 13 character reactions and explicit hostile containment objective distinct from killing. Updated clue mirrors, exception registry and historical test expectations; numerical screening and manual cases in phase-8c4d4b.md. No actual combat or route certification, Node aggregate pending. Actions inactive. Next Aurelius and remaining major-boss adjustments.

## Phase 8C.4D.4C — Aurelius remediation
Added finite collateral reserve and independent legal/physical cutoff, actual fire shutters, learned warning, voluntary dispute demonstration and optional emergency cooperation. Preserved correction/exemption and inquiry routes, no energy or authority change. Added 25 reactive lines. Mathematical screening and manual acceptance cases in phase-8c4d4c.md; no combat/route certification or Node aggregate execution. Actions inactive. Next Mortimer, Executioner, Archivist and Malachar.

## Phase 8C.4D.4D — Mortimer remediation
Expanded academic personality with 30 reactive lines, optional composed chess puzzle, published attack counterexample, voluntary calibration and research pause, three-device diagnostic challenge and optional finale research cooperation. Six restoration contingencies and actual travel retained. Clarified capacitor suppression. Mathematical checks and manual cases in phase-8c4d4d.md; Node aggregate and actual routes pending. Actions inactive. Next Executioner.

## Phase 8C.4D.4E — Executioner remediation
Added scoped method review, actual shelter screens, learned warning, triage coordination, verified identity appeal, optional lawful guardian assignment and 32 reactive dialogue entries. Preserved named title/immunity, separate gear and restoration, no new divine authority. Mathematical screen and manual cases in phase-8c4d4e.md; actual combat/route and Node aggregate pending. Actions inactive. Next Archivist.

## Phase 8C.4D.4F — Archivist remediation
Added acoustic screens, learned Roar warning, physical aisle routing, voluntary preservation undertaking, scoped rescue work, optional specialist assistance, catalog/repair exercises and 32 Archivist plus five Clerk 47 reactive lines. Initial permit routes independent; Library Jurisdiction and artifact loan scope unchanged. Mathematical screen and manual cases in phase-8c4d4f.md; actual combat/route and Node aggregate pending. Actions inactive. Next Malachar and Larry.

## Phase 8C.4D.4G — Malachar remediation
Expanded theatrical ambition and 36 reactive lines, learned warning, actual ceremonial cover, explicit optional scepter surrender and operator/ally coordination. Peaceful F4/F5, four anchors and three finale objectives unchanged. Mathematical and manual cases in phase-8c4d4g.md; no combat or route certification, Node aggregate pending. Actions inactive. Next Lucky Larry causal validation and conventional remediation.

## Phase 8C.4D.4H — Lucky Larry causal validation
Expanded explicit finite causal selection procedure, actual hazard and custody preparation, optional rehearsal/friendship and 32 reactive lines. Added causal-state model and directed scenarios in phase-8c4d4h.md; mathematical/state checks are not geometry or actual route tests. Node aggregate pending. Actions inactive. Next conventional remediation and full-loop validation.

## Owner revision — Larry quick-roll luck tables
Six d20 tables (120 entries), spontaneous transient luck constructs, shared six-spark budget and per-round limit; replaces causal-only unlimited protection. Preserves physical hazard preparation, independent peaceful routes and safe containment. EX-55/DL-02 updated. Historical causal screen remains applicable only to physical H incidents. New table validation pending aggregate Node run; Actions inactive.

## Phase 8C.4D.4I.1 — Laundry, cheese and fire drill
Added three preparation levers and eight reactive lines each, actual capacity/custody and suppression clarifications; paired JSON/MD and clue mirrors updated. Candidate routes remain untested. Next ENC-12–14. Actions inactive; Node aggregate pending.

## Phase 8C.4D.4I.2 — remaining conventional encounters
Completed ENC-12–18 preparation and character expansion in one batch: three additional levers and eight reactive lines each, physical limits and peaceful adjudication, paired JSON/MD and clue mirrors. All 18 encounter revisions implemented; actual combat balance and timed peaceful paths remain unvalidated. Next preparation portfolio and full-loop validation. Actions inactive; Node aggregate pending.

## Phase 8C.4D.5 — regression repair
Owner supplied Node v24.23.0 aggregate output: 22 of 24 suites passed; route snapshot and conventional preparation parity failures. Refreshed eight stale clue notes across seven route JSON/Markdown pairs without changing schedules, grants or energy. Section-aware preparation regression checks eight lever IDs, original controls, appended physical limits, original peaceful text and all eight reactive dialogue lines. Executed equivalent development JS checks: 8 routes, 141 steps, 17 clues, 50 travel steps, no errors; 210 structural assertions; 5760 defensive rows and 8640 monotonic comparisons. Aggregate Node rerun pending; exact owner baseline SHA not supplied. Actions inactive. Combat and full-loop validation remain pending.

## Phase 8C.4D.5 — conventional attrition screening
Owner confirmed 24/24 aggregate suites passed after PR63; exact tested SHA not independently supplied. Added seeded round-by-round attack-only model, 10,800 profiles and 216,000 abstract trials executed in development JS. Cheese and fire drill unprepared outcomes flag insufficient pressure in selected assumptions. No canon balance changes pending verified action profiles and class-specific tests. Node new suite not executed; Actions inactive. Major bosses, peaceful routes and actual preparation access/timing remain pending.

## Phase 8C.4D.5 — ooze/fire trait sensitivity
Verified selected attack tuples and relevant traits for Black Pudding, Ochre Jelly and Fire Elemental against official 2024 Basic Rules creature entries; 4,608 profiles and 92,160 seeded sensitivity trials executed. ENC-10 remains too easy in selected force/bludgeoning profiles; ENC-11 pressure materially increases with fire exposure. No canon balance change yet. Geometry, gear corrosion, actual spell resources, finite water use and character-specific scenarios remain pending. New Node suite not executed; Actions inactive. Next major boss verification and prepared portfolio tests.

## Phase 8C.4D.5 — Kevin and Aurelius attrition sensitivity
Executed 1,152 abstract profiles, 23,040 seeded trials and 360 hypothetical defense sensitivity trials. In selected four fresh level11 mixed-party boss-first cases, existing preparations improve damage dealt but neither boss defeated in 20 trials. Even hypothetical AC/HP reductions alone did not yield wins in this conservative proxy. Prioritize action-economy and actual character-resource validation before canon adjustments. No canon changes; Node new suite pending, Actions inactive.

## Phase 8C.4D.5 — emergency preparation remediation
EX-58/59 add three independent optional preparations per boss, with original unprepared statistics and peaceful routes retained. 4,608 conditional profiles and 92,160 seeded attack-only trials executed. Representative Aurelius pair combinations yielded 20/20 and 14/20 wins, all three 20/20; Kevin all three still 0/20 with equipment removal. No actual lethal-win certification; early coverage loss substantially reduces effectiveness. Route clue snapshots scanned, no changes needed. Node new suite and actual acquisition/geometry pending. Actions inactive. Next Kevin specific remediation with independent action economy and actual character resources.

## Phase 8C.4D.5 — Kevin targeted follow-up
Revised EX-58 only: one-minute AC15/no ordinary B/P/S resistance treatment persists after harness removal; local beacon additionally reduces Multiattack to Bite + one limb attack, with normal Bellow/Swallow, movement, destruction and timed counters retained. Seal stock and benefit unchanged; explicit individual timestamps. Updated the three independent clue mirrors and provenance; route templates do not use CL-12/14/31. Retained all peaceful outcomes, unprepared baseline, and energy capacity/rate. New 6,144-profile screen (122,880 seeded matrix trials plus 2,200 directed/resource trials); representative four fresh level-11 Fighter proxy without Sword achieves 100/100 and 92/100 attack-only wins with harness+beacon and harness+seals, respectively (37/100 and 93/100 in Bellow stress), all three 100/100. Full early coverage loss: 0/100 mixed attack-only. These are conditional numerical outcomes, not actual route/combat proof; see playtests/phase-8c4d5-kevin-followup.md. Node v24.24.0 aggregate 28/28 passed on reconstructed main 7b70eefb5d582bc5354a05986861e9af8a4216ca plus this patch; no GitHub Actions. Next actual character-specific and timed encounter trials, then remaining major-boss portfolio and full-loop validation.

## Phase 8C.4D.5 — selected mixed-party combat sensitivity
Added conditional level-11 Fighter/Paladin/Cleric/Wizard party models (balanced, martial-heavy, caster-heavy), actual finite slots, healing, Action Surge, Smite, Lay on Hands, Shield, concentration, death saves, Magic/Legendary Resistance, selected breath and Banish. 1,536 profiles × 20 trials plus 8,400 directed sensitivity trials and 600 finite-resource checks. In pressure-enabled fresh representative cases with prior preparations, all three rescue levers yield 97–100/100 wins across both bosses and three compositions; two-lever portfolios markedly composition-sensitive (Kevin caster-heavy 0–1/100; Aurelius interrupt+seals 83–99/100). Full no-prior/no-mask proxy 0/100 across slices. Early loss of coverage and depleted caster profiles remain severe. No canon adjustment, no lethal route certification. See playtests/phase-8c4d5-mixed-parties.md for detailed assumptions and limitations. Next actual preparation access/timing and legal positioning, then remaining major bosses and full-loop tests. Actions inactive.
Local Node v24.24.0 aggregate 29/29 passed (28 JS suites plus six Python tests), reconstructed main 25358f07c928bb68276bdf803811ff32b4148e08 plus this patch; no Actions triggered.

## Phase 8C.4D.5 — preparation timing and action-cost validation
Conditional legal-access day ledger: Kevin hardware ready 08:48, ration 10:57–11:07, fixed conditional 11:00 fireworks; Aurelius hardware ready 09:45, no scheduled hostile trigger. Canonical scene/NPC windows, distinct permission guards, one-minute individual timers, finite cabinet stock and local grid staging tested. 576 timing profiles, 7,800 combat replays and 100 unavailable-operator trials. Four PCs at 30 ft with staged seals have nine overlapping boss-turn samples, not ten; seal issuance in initiative costs first-round actions, activation costs subsequent actions, and incapacitated operators cannot activate. All-three replay fresh, pressure enabled: Kevin 90–100/100 pre-issue vs 24–100/100 in initiative; Aurelius 61–95/100 pre-issue vs 0–11/100 in initiative. Two-lever outcomes notably weaker; do not certify or force combat. Clarified existing timing, no new homebrew stats or authority. Actual movement/positioning, legal attack targets, adaptive counters, and real authorization/hostile triggers remain unverified; see playtests/phase-8c4d5-preparation-timing.md. Next real turn-level spatial cases and existing counterplay, then remaining major bosses/full-loop testing. Actions inactive.
Local Node v24.24.0 aggregate 30/30 passed (29 JS suites plus six Python tests) on reconstructed main 0e52e9f0af26e06c57056cc7021b81a51c7028a4 plus this patch; no Actions triggered.

## Phase 8C.4D.5 — directed spatial rule verification
Added selected local-grid rule/state checker, 428 footprint-distance cases plus directed movement, action/reaction, cover, device, grapple/swallow, inside damage/ejection/death/release, shockwave/Bellow and treasury audit/Banish/conduit checks. Canon prism coordinate overlaps one plausible initial dragon footprint; documented actual operating clearance/movement requirement as an unresolved map ambiguity, no relocation or new immunity. Clarified Bellow condition expiry to affected target's next turn. No new balance mechanic; previous numerical screens retained as conditional proxies. Spatial verifier does not run full party combat, grant access or prove actual legal maps. Next connect validated spatial legality to finite-resource party policies and remaining boss ability coverage. See playtests/phase-8c4d5-spatial-combat.md. Actions inactive.
Local Node v24.24.0 aggregate 31/31 passed (30 JS suites plus six Python tests) on reconstructed main 186dc5f207166ec1536c1f0c8f143b971d1ea5eb plus this patch; no Actions triggered.

## Phase 8C.4D.5 — finite-resource spatial opening
Connected selected finite Fighter/Paladin/Cleric/Wizard actions, actual route search, movement costs, cabinet stock/issue actions, harness/beacon/prism/interlock activations, legal attacks, Swallow/ejection, local audit and limited legendary actions. 240 three-round seeded openings plus directed path, seal and spell checks. With all three additions, Kevin both controls activated only 0–2/4 per selected composition/issue mode; Aurelius 0/4 in each, showing the need for alternate staging and reassignment rather than assuming prepared coverage. Pre-issued seals reduce early action burden in these selected starts. Not full character/combat simulation or victory/difficulty certification; no canon changes. See playtests/phase-8c4d5-spatial-party.md. Next alternative lawful staging/reassignment and more complete boss abilities, followed by remaining major bosses and full-loop work. Actions inactive.
Local Node v24.24.0 aggregate 32/32 passed (31 JS suites plus six Python tests), reconstructed main 5ab20f9e4c5d4b4654fc03805c189df12ee43cc0 plus this patch; no Actions triggered.

## Phase 8C.4D.5 — conditional staging and adaptive operators
192 seeded three-round openings plus directed timing, prism clearance, stock and overlap checks. Actual bounded approach and remaining-turn reassignment, either already-prepared Kevin beacon (one charge per trial), and two sequential six-second calm/authorized post-seal walks without resetting timers. On default boards with pre-issued seals, both controls activated Kevin 3/12 fixed vs 12/12 adaptive and staged; Aurelius 0/12 fixed vs 5/12 adaptive and 0/12 staged. Live boss-turn overlap tracked separately. Aurelius alternate south-position hypothesis achieved 12/12 in all selected policies; this is conditional actual presence, not canon or authority. North hypothesis can lose clearance on first boss movement. No balance change, peaceful route change, full-fight or access certification. See playtests/phase-8c4d5-spatial-staging.md. Next expanded boss options and longer tactical runs, then remaining boss and full-loop tests. Actions inactive.
Local Node v24.24.0 aggregate 33/33 passed (32 JS suites plus six Python tests) on reconstructed main 1b7bcd73e63e6e57cb8080b93b070d710748b45d plus this patch; no Actions triggered.

## Phase 8C.4D.5 — selected spatial boss pressure
162 deterministic three-round openings and directed cone, recharge, object/seal, boot/harness, legendary movement and Banish return checks. Adds actual ground-plane Bellow/Fire Breath inclusion, Bellow fixture damage, World-Shaking Movement/Onslaught/Pounce movement, Banish absence/return, and actual reachable-control attack policy. In all-additions adaptive pre-issued starts, Kevin live exposure+interrupt samples 9 baseline / 7 abilities / 4 counterplay across nine runs each despite 9/9 activations; Aurelius default 3 / 1 / 0 and conditional south 17 / 15 / 15. Counterplay uses actions on fixtures instead of direct attacks; immediate downed counts need not increase. No balance, access, peaceful route or canon changes. Weakening Breath, Guiding Light and remaining character resources/geometry still incomplete; next complete selected mechanics and longer tactical runs, then remaining major bosses/full-loop tests. See playtests/phase-8c4d5-spatial-pressure.md. Actions inactive.
Local Node v24.24.0 aggregate 34/34 passed (33 JS suites plus six Python tests), reconstructed main 1dae08cb06266f3e9dc0637f8ec2d15f2611c19a plus this patch; revised directed seal/return cases independently rerun. No Actions triggered.

## Phase 8C.4D.5 — selected Aurelius dragon magic
144 deterministic three-round openings and directed action, weakening duration/repeat-save, once-per-damage-roll penalty, guiding advantage/expiry and daily spell resource regressions. Weakening Breath or level-four Guiding Bolt replace one Rend, Guiding Light consumes one real legendary option and respects interlock, level-six Flame Strike uses one daily action with actual sampled cylinder targets. In prior/all-additions adaptive pre-issued starts, default live-overlap samples abilities 1→0 and counterplay 0→0, conditional south 15→15 and 15→13 across nine starts each when magic enabled. Action choice changes pressure; no lethal victory or difficulty certification and no canon/peaceful route/access changes. Remaining narrative spells and full 3D map/character feature adjudication not automated. See playtests/phase-8c4d5-spatial-dragon-magic.md. Next longer finite-resource tactical runs, then remaining major bosses and full-loop testing. Actions inactive.
Local Node v24.24.0 aggregate 35/35 passed (34 JS suites plus six Python tests), reconstructed main 16bf889bcc482fccabbd99099bbdded651e9ed7b plus this patch. No Actions triggered.

## Phase 8C.4D.5 — conditional full-duration spatial battles
63 seeded actual-turn battles through boss defeat, party death/stable incapacitation or 20-round cap, plus directed life-cycle and resource checks. Added opt-in death saves, damage at zero, massive damage, legal revival, downed occupancy, selected Lay on Hands/Smite/Graze/Heal/Healing Word/Lightning Bolt/Magic Missile, finite tokens and actual preparation expiry, conditional corpse escape. Unprepared 0/18 boss defeats; conditional all-additions 7/45 standing boss defeats, 1/45 all-standing; none reached cap. These are selected bounded policies and tiny deterministic samples, not probabilities, survival certification, encounter balance, or full route proof. Prior unfavorable/optimistic numerical screens remain context; no canon or peaceful changes. See playtests/phase-8c4d5-full-spatial-battle.md. Next improved tactical/resource policy and remaining major-boss spatial+route validation; Actions inactive.
Local Node v24.24.0 aggregate 36/36 passed (35 JS suites plus six Python tests), reconstructed main 37837467f5dc8f2e0c62af339f626e00ea07c528 plus this patch. No Actions triggered.

## Phase 8C.4D.6 — tactical support sensitivity (first increment)
126 paired full-duration trials, selected Shield, Bless/concentration, spatial paladin aura, and reachable downed ally rescue priority. Historical baseline retained; unprepared 0/18→0/18, prepared standing wins 7/45→7/45 and all-standing 1/45→2/45. Prepared revivals 62→118 but deaths 79→81; 1 enhanced round cap. Resource/action tradeoffs and selected tactics, not calibrated probabilities or a monotonic improvement. No canon, access or peaceful changes. See playtests/phase-8c4d6-tactics.md. Remaining boss actual-turn models, alternate tactics and full-loop/mission validation pending. Actions inactive.
Local Node v24.24.0 aggregate 37/37 passed (36 JS suites plus six Python tests), reconstructed main dc53f45dcf25f6a31d1169c326137ffe50352c03 plus this patch. No Actions triggered.

## Phase 8C.4D.7 — Mortimer directed turn verifier (first increment)
4,096 active/spent priority profiles, 64 full synthetic endpoint chains (192 actual returns), and directed local/turn/resource guards. Actual death versus unconscious, next-turn restoration/reselection and endpoint presence, one body/corpse gear, finite shared and separate Shield/Counterspell resources, office fixture cutoffs and suppression, selected Burst/area spells, warning and agreed single-body challenge credit. Prior actual access, distances, external transitions and spell membership are conditional DM inputs; synthetic six observers are not a lawful party route. No new canon, combat victory estimate or peaceful changes. Remaining spatial geometry, full mixed-party battles, calibration/repair, route/full-loop testing and other boss models pending. See playtests/phase-8c4d7-mortimer-turns.md. Actions inactive.
Local Node v24.24.0 aggregate 38/38 passed (37 JS suites plus six Python tests), reconstructed main 52db9d499964828d9f9c507cc074a3ca7e906251 plus this patch. No Actions triggered.

## Phase 8C.4D.7B — Mortimer office battle sensitivity
180 four-PC conditional actual-turn office trials, selected movement/cover/area geometry, real multiattack, Misty Step and finite healing/death saves, calibration timer/reconnect and external repair checks; canonical pursuit lower bounds. Fresh first-body 7/18 unprepared, 14/18 in-fight fixture cutoffs, 17/18 prior fixture cutoffs; no network exhaustion in those groups. With all six devices conditionally disabled, exhaustion 17/18 fresh, 4/18 depleted. Offsite restoration ends local simulation, no pursuit or actual access certification. No canonical changes. See playtests/phase-8c4d7b-mortimer-office.md. Remaining complete travel/endpoint actions, fuller spells/character policies and other major bosses pending. Actions inactive.
Local Node v24.24.0 aggregate 39/39 passed (38 JS suites plus six Python tests), reconstructed main 0f5760aeb05b3d3879f159282ebf65e8f8ed6387 plus this patch. No Actions triggered.

## Phase 8C.4D.8 — Executioner directed turn and finite resource verifier
256 actual Bow threshold profiles, 144 conditional four-PC battles and directed mandate, notice, gear, Ward, warning, legendary, restoration and local-scene checks. No body defeat in any selected static trial; scoped Bow restriction fresh reduced deaths 66→41 and increased cumulative actual HP damage 2568→3213 across 18 prepared trials, no Bow attempts. Charter revocation only affects restoration. Position/range/area/legal authority external, no route, probability or balance certification; no canon changes. See playtests/phase-8c4d8-executioner-turns.md. Next spatial cover/screens/mobile counterplay with richer party tactics, then remaining major bosses and full-loop validation. Actions inactive.
Local Node v24.24.0 aggregate 40/40 passed (39 JS suites plus six Python tests), reconstructed main b8e3a82c741e8167f4c5ac0f83e2444cf01fd34b plus this patch; final extra directed cases independently passed. No Actions triggered.

## Phase 8C.4D.8B — Executioner reception geometry and local withdrawal
160 four-PC policy trials (128 fights, 32 early withdrawals), directed screen deployment/attack, geometry, flight, teleport, reach, resource and atomic rejection checks. All fights ended with no local standing PC, zero boss defeats. Fresh reviewed deaths 17/32 without screen deployment, 24/32 with; method restricted 6/32 and 8/32. All 32 withdrawals reached boundary before hostility; no actual pursuit/refuge proof. Screens reduce teleport opportunities but deployment cost can worsen results; no canon changes or probabilities inferred. See playtests/phase-8c4d8b-executioner-reception.md. Next Archivist and Malachar directed turn/geometry, then remaining full-loop checks. Actions inactive.

Local Node v24.24.0 aggregate 41/41 passed (40 JS suites plus six Python tests), reconstructed main 869f076e32e6409ba19410a8fc57c436b3f8ca2c plus this patch. No Actions triggered.

## Phase 8C.4D.9 — Archivist actual turns and preparation
120 actual-turn conditional static combats, directed three-Roar sequence, warning/repeat, Counterspell slot and use accounting, lair caps, shield, restraint, death saves/healing, authorization and preservation scope. All 120 incapacitated under selected policy, no boss defeats; fresh raw HP damage 1 across 12 trials, shield disconnected 540, isolated 401, screened 852, outside 779. Actual death counts at stop only, no ultimate casualty or probability estimates. Range, legal authority, geometry and travel external; no canon changes or forced combat. See playtests/phase-8c4d9-archivist-turns.md. Next spatial hall and Malachar. Actions inactive.

Local Node v24.24.0 aggregate 42/42 passed (41 JS suites plus six Python tests), reconstructed main 786ddf446062d1b95c780f9c09f4f10373a034a9 plus this patch. No Actions triggered.

## Phase 8C.4D.9B — Archivist spatial hall and boundary withdrawal
80 four-PC trials (64 fights, 16 withdrawal attempts), directed shelf/cover, physical screen and guide, flight, Prowl, fear/reach, actual panel cutoff and geometry-derived Roar/Counterspell/healing checks. All fights incapacitated local party, no boss defeats; fresh raw HP damage0, prior two-panel cutoff225 across eight trials. In-fight cutoff policy achieved only eight total cutoffs per eight trials, no damage. Withdrawal one hero across boundary per trial, not full escape or refuge. Explicit fixture service recess resolves central map overlap; no canon changes or win probabilities. See playtests/phase-8c4d9b-archivist-hall.md. Next Malachar directed turns and final ritual integration. Actions inactive.

Local Node v24.24.0 aggregate 43/43 passed (42 JS suites plus six Python tests), reconstructed main 9653750a4f075e1a0e92a58b64fa5c66ca3e90d4 plus this patch. No Actions triggered.

## Phase 8C.4D.10 — Malachar directed turns and finale boundary
120 conditional actual-turn static four-PC combats; directed independent anchor, repair, artifact, finite spell/legendary, warning, negotiation and body return cases. All 120 incapacitated under policy, no body defeat in seeded fights; fresh raw HP damage0, Form+Power cut351, all cut351, divine+Life+Power371 across 12 trials. Two independent actual runtime boundary cases: conditional body kill then isolation, safe CONTAIN and release, and cooperative intact Life/Form/Rule alive full HP then actual travel/isolation/RETURN/release. No new victory condition or canon change; geometry and actual access/authority conditional, no whole-loop or simultaneous combat/control certification. See playtests/phase-8c4d10-malachar-turns.md. Next spatial split-team finale. Actions inactive.

Local Node v24.24.0 aggregate 44/44 passed (43 JS suites plus six Python tests), reconstructed main b6736a6a84c5de74b1eea8432b0343cfb69e1454 plus this patch. No Actions triggered.

## Phase 8C.4D.10B — Malachar Citadel geometry and split-party shared clock

64 four-PC conditional seeded actual-turn trials plus directed gallery/throne/energy geometry, local flight/teleport, Bell movement, source isolation, operator death cancellation, Power healing boundary and actual CONTAIN/release. No seeded body defeats; prepared split policy isolated source in 16/16 trials vs 0/48 others, with local combatants incapacitated. Directed full setup required 100 actions and conserved 9008 tenths of DEU to actual safe release at 17:33. No canonical or production changes. Nonfatal interruption fails closed pending separate adjudication; no general pause/resume, full pursuit, route, probability or balance certification. See playtests/phase-8c4d10b-malachar-citadel.md. Next interrupted controls and complete route/resource carryover validation. Actions inactive.

Local Node v24.24.0 aggregate 45/45 passed (44 JS suites plus six Python tests), reconstructed main 52ec392eda82ab9d34e3aefd95a780fe0fa86bb5 plus this patch. No Actions triggered.

## Phase 8C.4D.10C — Incremental controls and interrupted setup

Trusted queueControlWork, interruptControlWork, invalidateControlWork: actual six-second action intervals, preserved partial outlet and same-device isolation progress, interruption on death/downing/conditions/location, explicit component invalidation, save/reset validation, private projection and CLI. Legacy uninterrupted timed controls reject/cancel unavailable operators. Twenty outlet/condition interruption profiles, directed spatial reassignment, real-runtime 37/99-action pauses and safe release at 17:35:24, conditional 15-minute backup travel and 40/100 handoff with release at 17:43:42. Actual HP/death/slot expenditure persists. No canon/balance change; travel is conditional unobstructed DM-adjudicated note/arrival, not pursuit or complete world simulation. See playtests/phase-8c4d10c-control-work.md. Next actual pursuit and full-route validation. Actions inactive.

Local Node v24.24.0 aggregate 46/46 passed (45 JS suites plus six Python tests), reconstructed main 64345760dee4fd52f7b637d628f4d3c5561bffbd plus this patch. No Actions triggered.

## Phase 8C.4D.10D — Citadel transit and concurrent pursuit

Opt-in spatial fixture tracks explicit verified direct journeys, 15-minute graph travel, transit exclusion from room actions, real elapsed note and PC location transaction, arrival-cell occupancy, threatened departure, simultaneous incremental controls and actual pursuit. Four directed scenarios: early pursuit with conditional prior Life/Form/Sword preparation, operator death and body defeat; late selected pursuit with living Malachar and intact anchors; both safe releases 17:32:54 conserving 9008 tenths of DEU. Obstructed arrival waits six seconds; threatened departure requires actual Disengage in selected geometry. No canonical or production changes. Corridor interception/interruption, NPC control operators, full route access and probabilities not modeled. See playtests/phase-8c4d10d-citadel-transit.md. Next authorized support and whole-day route/resource carryover. Actions inactive.

Local Node v24.24.0 aggregate 47/47 passed (46 JS suites plus six Python tests), reconstructed main d309b5fce51df0ab8e0a8ab3583950cc7e1b1b95 plus this patch. No Actions triggered.

## Phase 8C.4D.10E — Authorized NPC control assistance

Trusted support record and one-interval ordinary NPC control operations for conditional R9/M-G/F4, separate scoped advice/escort/handler/participant roles. Explicit evidence, current revision, consent/authority/coverage/access/readiness and actual NPC location; serialized with PCs, no NPC safeguard release. Consent loss, death, movement and handoffs preserve completed work; per-loop save/reset and private projection checks. Directed 100-action handoff safe release 17:33:12 (9012 integer tenths DEU), delayed 15+2-minute conditional NPC backup safe release 17:45:42 (9008 tenths). NPC HP/slot/ability and corridor combat, KEVIN-specific NPC control, actual route/access prerequisites and whole-day carryover remain outside automated validation. No canon changes. See playtests/phase-8c4d10e-npc-support.md. Actions inactive.

Local Node v24.24.0 aggregate 48/48 passed (47 JS suites plus six Python tests), reconstructed main fe5849619d0347377f1a474e032c14e556968bcd plus this patch. No Actions triggered.

## Phase 8C.4D.10F — Kevin feed coordination (prior demonstration)

Trusted per-loop Kevin feed approval, actual apron participant and qualified NPC/PC handler, post-gate access, verified prior compatible residue demo, connected line and communication, separate actual console operator. Enables eligible scoped NPCs to work the 50-interval setup. Both timed and incremental setup fail closed without verified prerequisites. Withdrawal, communication/handler loss, death, movement and disabled sink stop transfer without refund; disconnected line invalidates partial work. Directed safe releases 17:23:24 (900.8 DEU to Kevin) and 17:38:36 (5 DEU to Kevin then CONTAIN); conditional capacity, save/reset, legacy active-save rejection, private trusted boundary. No canon changes. Metered-sample branch, actual recruitment/travel and full NPC combat/route simulation remain unimplemented. See playtests/phase-8c4d10f-kevin-feed.md. Actions inactive.

Local Node v24.24.0 aggregate 49/49 passed (48 JS suites plus six Python tests), reconstructed main 5fab8752582f5f5d77551c2675a7a7a17baa4134 plus this patch; final disconnected-line guard independently rerun in directed suite. No Actions triggered.

## Phase 8C.4D.10G — Kevin metered compatibility sample

Canonical alternate in-console sample with trusted actual outcome at completed 50-action/5-minute setup; long advance pauses at the sample boundary. Exact 1 DEU debit once, remaining first interval at most 4 DEU, later normal 5 DEU/interval; no extra cost/time or free energy. PC/NPC handoff, declined/insufficient sample, withdrawal after debit, component/handler loss, exact finite capacity and per-loop proof; save/reset/CLI/private projection. Actual 900.8-DEU Kevin victory at 17:23:24, same as prior-demo branch. Prior demo unaffected. No canon changes. Partial/uncertain accepted sample, actual recruitment/travel, NPC combat and whole-day validation outside model. See playtests/phase-8c4d10g-kevin-sample.md. Actions inactive.

Local Node v24.24.0 aggregate 50/50 passed (49 JS suites plus six Python tests), reconstructed main 967583c9ceefb5a5360bdb93c165813dbf9df5b6 plus this patch; final sample validation and actual component/insufficient-stored guards independently rerun. No Actions triggered.

## Phase 8C.4D.10H — Selected finite NPC combat support ledger

Actual per-loop health/conditions and selected daily ability-use snapshots for seven existing major NPCs; scope/consent, one shared-clock main/bonus/reaction category, control action consumed on interruption, actual atomic outcome and spend, no refund/reinitialize/body-return refill. Prior expenditure, downed/stunned NPC readiness, Kevin feed cancellation, save/reset/CLI and private trusted boundary. Directed Mortimer depleted/20-HP operator actual safe release 17:33:06; Solar shared Divine Aid and Mortimer Shield/Counterspell counters. No standard mechanics or canon changes. Full initiative, actual damage/geometry, legendary/resistance/recharge, restoration and rest remain external; transit interception and whole-day route validation pending. See playtests/phase-8c4d10h-npc-combat.md. Actions inactive.

Local Node v24.24.0 aggregate 51/51 passed (50 JS suites plus six Python tests), reconstructed main 623dcdf22e5069088b5f4d8e81e3a02ee7bbf80a plus this patch; final actor collision guard independently reran in directed suite. No Actions triggered.

## Phase 8C.4D.10I — Citadel corridor interception and interrupted transit

Opt-in shared-clock fixture tracks actual direct-edge progress, earliest same-edge crossing (partial interval credit), sampled local combat/ceasefire, actual threatened retreat, paused progress, verified resumption and vacant arrival; different corridors/equal-pace delayed pursuit do not magically intercept. Directed hostile encounter at 17:07:30, actual resource use and body defeat, delayed backup arrival 17:15:06 and safe release 17:32:54 (900.8 DEU); peaceful cessation and actual arrivals by 17:15:30; Life restoration clears transit, dead PC no ghost arrival. No production or canon changes. Geometry/detection/pace conditional, no full route/access, dynamic obstacles/rescue or NPC tactical simulation certification. See playtests/phase-8c4d10i-corridor.md. Actions inactive.

Local Node v24.24.0 aggregate 52/52 passed (51 JS suites plus six Python tests), reconstructed main 3e8f6facf2cbdce5a5c41c1187e5c060f5f2f250 plus this patch. No Actions triggered.

## Phase 8C.4D.10J — Production runtime direct-leg travel

Trusted depart/pause/resume/arrive API and CLI; canonical durations and explicit guards, independent passage/access/arrival checks, simultaneous movement on shared clock, actual interruption/health and finite-resource carryover, no room actions while traveling. Save/legacy/reset, checkpoint validation, Kevin handler departure and private/player projections. Directed 40/100 containment handoff with two interrupted travelers, actual fresh NPC support and safe release 17:45:48 (900.8 DEU). No canon changes. Legacy explicit movement outside ledger retained; combat geometry, reversal/abandonment, forced movement/rescue, pace/spells and complete hostile/peaceful routes remain outside automated validation. See playtests/phase-8c4d10j-travel.md. Actions inactive.

Local Node v24.24.0 aggregate 53/53 passed (52 JS suites plus six Python tests), reconstructed main 328e2aa9a1508a9d091b2db71d5150cfbef04a43 plus this patch; final same-district guarded edge loss and fresh resumption independently reran in directed suite. No Actions triggered.

## Phase 8C.4D.10K — Production corridor contact, reversal and rescue

Opt-in same-edge equal-pace crossing with fractional within-interval stop; actual contact confirmation, scoped atomic PC/NPC health/status/resource outcomes, verified peaceful/hostile/withdrawal/no-contact resolution. Other actors continue shared-clock control during confirmed encounter. Reversible equal-duration guarded legs, verified return/abandon at origin, one unavailable passenger per verified mobile carrier, co-location/attachment/detachment, transport interruption, joint arrival, no revival or recharge inferred. Directed hostile crossing 17:07:33 (17:07:36 boundary), actual downed PC rescue and safe release 17:36:18 (901.2 DEU); equal-pace pursuit and peaceful cessation, no unrelated or unwatched contact. Save/reset/checkpoint/CLI/private projection integration, pre-existing v1 travel saves remain readable. No canon changes. Full initiative, geometry/detection, variable pace/load/spells and actual whole-day hostile/peaceful route outcomes remain external. See playtests/phase-8c4d10k-contact.md. Actions inactive.

Local Node v24.24.0 aggregate 54/54 passed (53 JS suites plus six Python tests), reconstructed main 12d3c11bf2ee42d058dda00c08a74217d171eed5 plus this patch. No Actions triggered.

## Phase 8C.4D.10L — Directed full-day production runtime integration

Three selected original routes from actual 06:00 inn baseline, 148 individual PC leg arrivals (no direct PC movement), four canonical clue sources verified where acquired; actual material NPC schedule journeys, selected timed death/item loss/creation and unchanged Kevin/Executioner travel; access guarded by gateway; separate actual control work, release and classifier. ROUTE-01 CONTAIN 16:52:36/822 DEU END-05; ROUTE-06 actual willing Malachar primary shutdown + RETURN 17:24:48/832 DEU END-01 with END-06; ROUTE-05 actual Sword loan/attunement, optional ENC-10 conditional external outcome and slot/HP carryover, selected actual-turn Life/Form cutoff and Sword hit, CONTAIN 17:40:06/924 DEU END-05 with END-07 only on explicit Life/restoration evidence. Exact former conditional ledger parity. Unsafe early release fails and actual deadline restores morning state while retaining knowledge. Actual save roundtrips at selected boundaries. Fixture only, no production or canon changes; job list/tactical context and external DM adjudication not automated or serialized. No universal balance, route survival or replay claim. See playtests/phase-8c4d10l-full-day.md. Actions inactive.

Local Node v24.24.0 aggregate 55/55 passed (54 JS suites plus six Python tests), reconstructed main 1f99a60a1c16868b50813c8e98cef3ac405c01f6 plus this patch. No Actions triggered.

## Phase 8C.4D.10M — Remaining full-day runtime integration

Shared full-day fixture plus ROUTE-02 RETURN 16:59:24/822 DEU; ROUTE-03 actual voluntary Kevin escort and feed 16:45:36/826 DEU; ROUTE-04 authenticated material Rule suspension + RETURN 17:20:48/862 DEU; ROUTE-07 concurrent groups, actual reunion/exchange + DISPERSE 17:13:06/822 DEU; ROUTE-08 actual verified Hourglass charge, overload and late RETURN 18:15:00/1020 DEU. All eight original templates now have directed production-runtime success cases matching existing selected ledger results, with 348 PC leg arrivals and 17 clue interactions across winning cases. No production/canon changes. Conditional external DM outcomes, group knowledge and physical paperwork remain fixture evidence; no route promotion or universal combat/survival certification. See playtests/phase-8c4d10m-full-day.md. Actions inactive.

Local Node v24.24.0 aggregate 56/56 passed (55 JS suites plus six Python tests), reconstructed main 1e5b9cf3d4b5385563cedfaa0834c64a53845e98 plus this patch. No Actions triggered.

## Phase 8C.4D.10N — Directed adversarial full-day integration

Seven conditional disrupted-route scenarios using actual 06:00 baseline and shared fixture: interrupted journey/missed CL-34 with independent CL-33 recovery (16:52:36); incomplete F4 negotiation, refused NPC support and independent CONTAIN (17:18:48); F5 denied without present evidence, Rule stays active, verified alternate passage and RETURN (17:26:06); Kevin withdrawal after 250 DEU then 576 RETURN (17:04:12); destroyed empty cell invalidates partial setup, 750 CONTAIN plus 72 RETURN (17:05:12); broken identity channel after 150 RETURN then 672 CONTAIN (17:03:48); ordinary deadline failure with 420 DEU stored, actual reset and second-loop victory (16:52:36) using retained knowledge and restored baseline. Selected external DM outcomes remain conditional; no production or canon change; no filled-cell breach simulation or universal survival claim. See playtests/phase-8c4d10n-adversarial-day.md. Actions inactive.

Separate local adverse probe found an unfinished-outlet switch blocker when a broken outlet is disabled without changing nominal capacity: one completed RETURN setup interval remains and CONTAIN is rejected. Future runtime work should distinguish recoverable pause from actual abandonment/component change; no workaround or capacity fabrication in this phase.

Local Node v24.24.0 aggregate 57/57 passed (56 JS suites plus six Python tests), reconstructed main 9058c3002bacf2857e09d59b21ecc4c93c57962c plus this patch. No Actions triggered.

## Phase 8C.4D.10O — Production energy failure recovery

Explicit trusted abandonment and actual component-change invalidation at unchanged capacity close the 10N partial setup blocker without destroying paused progress or unrelated passive transfer. Ordered 400/350/250 DEU physical cell accounting, sealed damage preserves exact balance, verified safety return moves existing energy to vessel, failed line blocks safe release until actual recovery or independently verified uncontrolled release reset. Immediate hard-capacity priority, bounded aggregate compatibility, verified legacy adoption, save/reset, trusted CLI and DM-only AI projection. Directed victories 16:52:48 (822 contained), 17:19:06 (40 contained / 782 returned), 17:15:18 (472 contained / 350 returned); actual unsafe release and late 1256-DEU hard-capacity failures. No new canon, automated engineering/combat, or filled non-containment breach support. See playtests/phase-8c4d10o-energy-recovery.md. Actions inactive.

Local Node v24.24.0 aggregate 58/58 passed (57 JS suites plus six Python tests), reconstructed main d85427066c7b47db877ccfb15e1e2f30dfda99d6 plus this patch. Final directed hard-capacity and CLI coverage also reran independently. No Actions triggered.

## KISS-01 verification
Reviewed primary entry-point relative links (17 documents, no unresolved links), tabletop guide and campaign/ending consistency: source isolation alone is not victory; Kevin's refusal or damaged storage allows another credible outlet; a denied ruling leaves independent access/control possible; prevention at 17:15 is honored; uncompleted release at ordinary deadline resets; mixed outcomes may share ending scenes. These are desk walkthroughs, not live playtests. Historical aggregate run on Node v24.24.0: 58/58 passed (57 JS suites plus six Python unit tests), no runtime changes or Actions triggered. Old numerical tests establish historical compatibility only.
