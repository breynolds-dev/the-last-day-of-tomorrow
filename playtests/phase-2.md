# Phase 2 verification and acceptance
Static validation executed during authoring: [results](phase-2-results.json). Checks unique IDs, district hubs, location references, NPC references, event references, flag references, positive edge costs, chronological arrivals, mortal graph connectivity, academy deadline route and gated citadel route. Does not prove NPC access, full travel schedule feasibility or playability. 
## Candidate route timing (walking, excludes scene actions and permissions)
| From | To | Flags | Minutes |
|---|---|---|---:|
| LOC-IN-01 | LOC-AC-02 | none | 45 |
| LOC-IN-01 | LOC-MK-03 | none | 25 |
| LOC-AC-07 | LOC-SA-02 | none | 35 |
| LOC-AC-07 | LOC-SA-02 | delivery-route | 20 |
| LOC-IN-01 | LOC-CR-04 | none | 40 |
| LOC-TE-07 | LOC-AR-02 | archive-permit | 15 |
| LOC-TE-07 | LOC-CI-04 | none | no path |
| LOC-TE-07 | LOC-CI-04 | citadel-open | 15 |
| LOC-TR-06 | LOC-AR-03 | outhouse-portal | 20 |
## Tabletop scenarios pending
- Split from inn: one group reaches lab before 07:15, other collects coin/carnival prize; reunite with actual travel costs.
- Save ambassador before 10:00, validate alternative credentials if dead.
- Prevent fireworks versus return toy versus rescue after escape; no duplicate Kevin.
- Divert Larry before ambush, verify no invented hazards.
- Enter archives early with permit or hidden portal, no premature access to citadel.
- Lunch break bypass does not grant automatic treasury permission.
- Mastered route changes earlier item holder, revalidate downstream steps.
- Extend deadline to 18:30; ordinary 18:00 reset skipped only if extension active.
- Verify every critical clue has independent reachable sources (Phase 3).
- Verify final optimized route, artifact acquisition and energy capacity (Phase 4–6).
