# Agent instructions
Use D&D 2024 and SRD 5.2.1 exclusively for standard mechanics. Verify records against official SRD and edition-specific API; do not silently import 2014 content. Label every homebrew exception and untested statistic. Preserve established narrative: celebrated level 11 heroes, Everwick festival, Malachar's misguided ascension, Tock's second chances, genuine stakes beneath absurdity. Knowledge is the primary progression; never require replay of a mastered reliable route. Critical clues have at least three independent sources, preferably four, and no single check gates progress. False leads can be genuinely unrelated but should reward knowledge or utility. Do not force combat or a single finale solution. Larry's luck allows bounded spontaneous comedic manifestations under EX-55 and quick d20 tables, plus actual causal hazards; never invent escape routes to invalidate a good plan. Use stable IDs (NPC-, LOC-, EVT-, K-, ART-, ENC-, CP-), relative links and one entity per file when expanding. Read only relevant files and their dependencies. Update timeline, clue matrix and roadmap together when dependencies change. Do not reproduce commercial sourcebook or adventure text. Never publish personal information or credentials. Mark drafts and verification gaps. Prefer small commits and feature branches after initialization.

SRD lookup: read srd/manifest.json and use the compact indexes or pinned upstream exact records; see srd/README.md. Never confuse imported records with official-verified fields. Prefer lookup by stable ID and only load relevant record. Raw upstream files are gitignored pending license reconciliation.

World canon: world/districts.json, world/locations.json, world/travel.json; timeline/events.json and interventions.json; npcs/schedules.json; knowledge/location-sources.json; artifacts/placements.json. Use stable IDs and read only relevant district and events. JSON is canonical for geographic/schedule data, Markdown explanatory. Update both when changing data; validate references and routes. Never assume a location's access permission from a travel path.

Investigation canon: knowledge/facts.json, scenes.json and source-index.json; K01–K28/O01–O56, CL-01–CL-100, FL-01–FL-20. Core clues require no successful check, unique artifact or mandatory combat. Update indices and validation when changing scenes. Public copies intentional, restricted access separate. Do not expose undiscovered knowledge to players.

Major encounter convention: encounters/benchmark-template.md; ENC-01/02 are benchmarks. Use explicit physical inventory, real NPC travel and item/authorization distinction. No custom CR assertion until balance validation. If changing timeline guards, update master summary and scene dependencies.

Core item canon: artifacts/core/art-XX.json, matching Markdown, compact index. Read only relevant item records; update both forms and placements when changing mechanics. Player cards are DM distribution copies, never reveal unacquired item powers. Preserve one instance/charge, actual custody and timers. Do not infer mechanics for PLACE candidates.

Additional item canon: artifacts/additional/art-XX.json and matching Markdown, compact index. ART-12–31 resolve from original PLACE-12–31; do not change those placement IDs or count them twice. Keep actual charge/holder and effect state; update item records and placement registry together. Standard PLACE-32–36 still candidates until verified.

Standard item canon: artifacts/standard/item-XX.json and matching Markdown, ITEM-32–36 resolve original PLACE aliases. Use official SRD pages and preserve normal charge mechanics; explicitly label campaign overrides. Do not treat all standard items as once-per-loop artifacts.

Conventional encounter canon: encounters/conventional/enc-XX.json and Markdown (ENC-09–18), fixed roster variant selected before first loop. Use pinned SRD references and official rules, no hidden reinforcement or mandatory combat. Track actual event and encounter state; maintain independent clue paths. Budget XP is not repeatable advancement.

Quest canon: quests/false-leads/fl-XX.json and matching Markdown; index is compact. Follow actual Phase3 scene and Phase4 encounter/item records rather than granting rewards by quest completion. No duplicate costs, invented evidence or actor teleport. Preserve original FL IDs.

Standalone quest canon: quests/standalone/sq-XX.json and matching Markdown (SQ-01–10). Local optional hooks, no forced events or duplicate artifacts. Keep quest rewards separate from existing CL handling and actual access; avoid double charging overlapping actions. Festival attractions should reuse existing contest/prize state.

Source provenance: maintain root ATTRIBUTION.md in the same PR whenever external inspiration, adapted puzzles/NPCs/items, rules, data or artwork are introduced. Record exact source/creator/edition/page or URL, affected stable IDs, nature of use, changes, license/permission and verification status. Distinguish thematic resemblance from documented influence; unknown origins stay unknown. Do not import commercial PDFs, protected dialogue/maps or unlicensed assets. Preserve licenses/README.md SRD attribution. See ATTRIBUTION.md for historical register.

Festival canon: festival/fest-XX.json and matching Markdown, compact index; shared-state.json links existing contests and unique rewards. Charge actual overlapping action once, preserve stock/custody and per-character title state. Use actual NPC availability and event guards, no mandatory festival participation. Player program is spoiler-light; update ATTRIBUTION.md for new material.

Finale energy canon: finale/energy-config.json and energy-mechanics.md. Track DEU in integer tenths per six-second interval, source and outlet separately, conservation and finite capacity. No boss kill/unique artifact required, no invented sink. Update timeline interventions, clue diagrams, tests and attribution together. Phase6A numeric scenarios are not full-route/tabletop proof.

Ending canon: finale/endings/ individual END-01–08 records, selection-schema and select-ending.mjs. Classify only actual completed victory; contribution tags require actual evidence; unknown Life status cannot certify permanent death. Use actual casualties, energy destinations, custody and NPC availability in epilogue. Maintain authority.md, regression fixtures and attribution. Never add a fourth victory prerequisite.

Narrative orchestration: campaign/README.md, campaign/sessions/ and campaign/revelations.json. Session guides are suggestions, not gating rules. Use actual state, travel, clue grants, actor presence and release; no forced reset or scripted failure. Read only relevant scene records. Maintain spoiler-safe handouts and attribution.

Phase6D route templates are conditional, not guaranteed checkpoints. Graph distance does not prove access, combat survival, custody or consent. Re-run route-engine.mjs with actual control timestamps and verify actual state. Never claim full dynamic validation from conditional ledger tests.

Phase7A: dm/reference.mjs provides local canonical lookup and optional generated directories. Generated data is derived, not live state or player-safe output. Read exact source and overrides; do not treat location lookup as access proof.

Runtime foundation: dm/runtime/state.mjs. Only supported deterministic transitions are automatic. Textual event notices require actual DM adjudication; never mistake acknowledgment for damage/movement/custody effects. Preserve actual access and consent, protect morning baseline, no arbitrary state patch. See runtime README limitations.

Use dm/runtime/world.mjs transactions with actual DM evidence and expected revision for simultaneous effects and custody. Save files are private, single-writer and not authenticated against malicious changes; do not commit them. Never infer verified item existence from placement. See runtime/world-state.md.

Checkpoint API: dm/runtime/checkpoints.mjs and checkpoints/runtime.md. Never auto-unlock candidate routes or replay random success. Require current DM approval and actual resource costs; event-spanning batches are manual. Cursor is separate from save; preserve matching revision. No automatic restoration.

Phase7D: use dm/ai/interface.mjs and system-prompt.md. Model proposes only; trusted human host approves exact current proposal separately. Never expose executeApproved as an agent tool. Player projection requires explicit fact allowlist and separate reviewed narration. Do not treat character budget as measured token savings.

Regression gate: run node playtests/run-all.mjs; do not claim green status from historical fixtures or unexecuted runners. Record verified CI run and head SHA. Fix failures before release.

Owner constraint: do not enable or trigger GitHub Actions; minutes exhausted. Keep CI configuration inactive outside .github/workflows until explicit permission. Target Node 24 and run regression locally where possible.

Owner encounter balance direction: hostile encounters ENC-01–18 should be Above High or effectively Impossible unprepared, with multiple independent discoverable preparation levers and progressively easier meaningful combinations. See encounters/preparation-balance.md. Preserve noncombat solutions, fixed actual world state, clue redundancy and no mandatory unique artifact; no fabricated counters. Historical XP matrix is diagnostic, not the desired baseline.

Owner tone and resolution direction: every encounter should have a genuine peaceful, noncombat objective resolution wherever possible, preferably multiple; treat those as first-class wins, not lesser rewards. Character-driven light comedy, dry wit, earnest eccentricities and institutional absurdity; avoid slapstick except Larry's explicitly approved bounded luck-table absurdity, random gag escalation elsewhere, cruelty as humor or making NPCs incompetent merely for jokes. Maintain real stakes and emotional sincerity. See encounters/preparation-balance.md.
