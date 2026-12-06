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
