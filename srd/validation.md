# SRD validation — Phase 1B, 2026-12-06
Status: pinned GitHub source retrieval and factual index generation complete for 10 datasets. Live REST still unverified. Source commit a2a71c47850b401b1b125c3fddae12aa1e83e4f9. All committed indexes were generated from successfully parsed upstream arrays with unique IDs and no top-level legacy URL. Full dataset parity with SRD 5.2.1 is not certified.
## Verified against official SRD 5.2.1
Official PDF: https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf
| Record | Fields checked | Result |
|---|---|---|
| tarrasque | AC 25, HP 697, CR 30, XP 155000 | matches official p.331 |
| archmage | AC 17, HP 170, CR 12, XP 8000 | matches official p.305 |
Other records are imported, not independently audited. No creature trait or spell text is certified by numeric agreement. Official Tarrasque Reflective Carapace covers Magic Missile and ranged attack-roll spells (not line spells); Kevin's override must use this updated scope. Archmage uses limited monster spellcasting, not player spell slots.
## Remaining work
- Audit all encounter-specific monster traits, item mechanics and spell wording against official SRD, record page and verified fields.
- Confirm upstream license notices for 2024 database separately from legacy OGL references; do not publish full upstream prose before reconciliation.
- Rules and Rule-Sections candidate JSON paths returned 404. Use official SRD for rules until a verified source is located.
- Check API REST parity separately if network access becomes available. No 2014 fallback.
- Run local sync/validate --full and Python tests in network-enabled environment; not executed in this chat. GitHub JSON parsing and duplicate/count checks were executed during integration.
## Prior encounter budgeting
Official 2024 Basic Rules DM toolbox: https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox . Level 11 per PC budgets Low 1900, Moderate 2900, High 4100; four PCs 7600/11600/16400. No monster-count multiplier. Verify encounter rosters with index XP before publishing.

## Phase 4B.3 — five item entries audited (2026-12-06)
Official SRD PDF inspected directly; printed page numbers below. Names and rarity matched existing pinned factual index; selected mechanics checked against official entries, not full upstream record parity. Full standard spell text and other item records remain unaudited.

| Item | Official pages | Verified fields |
|---|---|---|
| Immovable Rod | 227 | category, rarity, attunement, activation, load, movement DC and distance |
| Staff of the Magi | 246–247 | category, rarity, class attunement, 50 charges, attack bonuses, save Advantage, absorption trigger, spell charge table, dawn and last-charge recovery, retributive strike |
| Decanter of Endless Water | 217 | category, rarity, activation, water modes and amounts, flow duration, line dimensions, save/damage/condition, object mass limit |
| Portable Hole | 234–235 | category, rarity, activation, dimensions, escape action/DC/distance, air, nested-space destruction and gate range |
| Gem of Seeing | 223 | category, rarity, attunement, charges, activation, range, duration, dawn recharge |

[Campaign records](../artifacts/standard/README.md) separate official mechanics from acquisition, snapshot, planar boundary and overflow adjudication. Gem of Seeing dawn recovery is 1d3; Portable Hole air is one hour divided by breathing occupants (not legacy ten minutes). Staff last-charge recovery on natural20 does not imply destruction on natural1. Existing attribution retained. Live REST parity remains unverified.

## Phase 4C conventional rosters
Pinned 2024 monster index names, CR, AC, HP and XP used for ENC-09–18; sums checked for all30 roster variants. Not an independent official stat-block audit. Use official SRD for complete mechanics; remaining trait verification pending. Encounter XP classification uses existing 2024 per-PC budget, no multiplier.

See [major creature audit](creature-audit.md) for five official base comparisons, initiative and legendary uses. Full monster dataset parity remains unverified.

## Phase 8C.1B
[Conventional creature audit](conventional-creature-audit.md): 17 distinct bases, 30 variants, 47 roster entries; official AC, HP, CR and XP matched. Selected trait interactions checked, not full upstream parity.

See [standard rules foundations audit](standard-rules-audit.md) for targeted spellcasting and combat comparisons. Complete spell dataset parity not certified.
