# DM reference tools — Phase 7A

> **For the adventure:** begin with [the at-table quick reference](quick-reference.md). The historical read-only lookup and runtime tools below are optional; any older numerical record is superseded by [KISS tabletop rules](../finale/tabletop.md).

DM-only; contains spoilers. Read-only lookup over canonical source records, with optional local index and directory generation. No external dependencies beyond Node.js.

```sh
node dm/reference.mjs find "Kevin"
node dm/reference.mjs find "" --kind clue --location LOC-TE-04
node dm/reference.mjs show ART-04
node dm/reference.mjs show PLACE-36
node dm/reference.mjs show ENC-08
node dm/reference.mjs build
node playtests/test-phase-7a.mjs
```

Find returns compact matches (default20, max100). Show returns one canonical record, or an individual major encounter Markdown file. Build writes a local reference-index.json and nine Markdown directories; generated output is not committed in this batch. Lookup rebuilds from source in memory each invocation to avoid stale metadata. It reads local indexes/registries, not full individual encounter or item files until show. Exact IDs and placement aliases resolve case-insensitively. Name search is substring matching, not semantic retrieval. Major encounter starting locations are explicitly mapped. No current NPC position, access, guard, combat or resource simulation; use actual state and canonical overrides. Do not provide raw DM results to players.

[At-table quick reference](quick-reference.md). Phase7B live state and Phase7C checkpoint management remain pending.

Validation: repository schema samples inspected, standalone Node execution and complete record verification pending.

[Runtime foundation](runtime/README.md) (Phase 7B.1): shared clock, event notices, energy and reset.

[AI-assisted DM integration](ai/README.md): private retrieval, compact state, trusted-host approval and player projection.
