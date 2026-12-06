# SRD validation — partial, 2026-12-06
Canonical source: SRD 5.2.1 https://www.dndbeyond.com/srd (published May 1 2025). API documentation https://docs.dnd5eapi.co/2024/introduction explicitly documents SRD 5.2 and https://www.dnd5eapi.co/api/2024 ; it does not establish exact 5.2.1 data parity. No authentication required for documented GETs. Attempted raw /monsters/tarrasque; browsing tool could not access it. No successful JSON record retrieved, no schema or data cache asserted. F05 remains open.
## Verified published 2024 references
- https://www.dndbeyond.com/sources/dnd/br-2024/dms-toolbox : level 11 Low/Moderate/High budgets 1900/2900/4100 per PC; four PCs 7600/11600/16400. Sum monster XP, no legacy multipliers.
- https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary/ : glossary includes Magic, Short Rest, Heroic Inspiration, conditions and D20 Test terminology.
- https://www.dndbeyond.com/sources/dnd/br-2024/spells/ : slot expenditure restriction per turn.
- https://www.dndbeyond.com/sources/dnd/br-2024/spell-descriptions : spell rules reference.
- https://www.dndbeyond.com/sources/dnd/br-2024/character-classes : class reference.
Basic Rules are verification references, not a license to redistribute all their contents. Use only SRD content for imported records.
## Remaining acceptance checklist
Retrieve edition-specific resource indexes and individual records; validate status, JSON schema, identifiers, fields and edition; compare each required creature AC/HP/XP/traits, spells, magic items and classes against pinned official SRD; record retrieval date, URL and checksum; reject mismatches and legacy fallback; include attribution before caching SRD text. Do not mark verified based on docs alone. Prior encounter tables remain provisional.
## Reproducible local smoke test
From a network-enabled environment: curl --fail --show-error --location 'https://www.dnd5eapi.co/api/2024/monsters/tarrasque' . Confirm JSON object and compare to official SRD; a 200 alone is not validation. Repeat via documented indexes rather than guessing resource names.