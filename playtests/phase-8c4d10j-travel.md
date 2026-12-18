# Phase 8C.4D.10J — Production direct-leg travel

Run `node playtests/test-phase-8c4d10j-travel.mjs`. Conditional actual starting locations, permissions, NPC recruitment, health and resource records; no assumed route success.

| Directed scenario | Verified result |
|---|---|
| Gallery → energy, two concurrent travelers | 900-second canonical leg each; progress 252 seconds during 2 primary actions and 40 containment actions |
| Actual incapacitation of PC and NPC, 120-second interruption | Neither journey advances; actual healing and fresh resumption required; Mortimer retains actual spent protection resource |
| Completed travel, arrival not yet approved | Waits at 900 seconds, original room remains unavailable, early/obstructed arrival and direct transaction movement denied |
| Actual arrivals and re-authorized NPC | PC/NPC finish remaining 60 containment actions; actual PC release at 17:45:48, 900.8 DEU conserved |
| Gate before/after 16:00 | Guarded celestial gateway denied before open; actual verified passage afterward; explicit pause/resume |
| Save and reset | Exact mid-transit round trip, invalid phase/edge/progress/actor records rejected, morning locations restored, legacy save without travel loads |
| Kevin caretaker departs | Feed stops immediately; no extra DEU consumed after departure |

All explicit canonical graph edges checked for duration and guard parity. Nearby projection excludes travelers and their old room presence; actual player location remains unknown while in transit. No new canon, balance claims or external rules introduced.

The fixture from 10I still owns encounter-specific corridor crossing and combat geometry. 10J provides the durable trusted travel ledger, not automatic interceptions, spell/pace changes, forced movement, resurrection transport, reversal or whole-day route validation. Existing non-transit explicitly adjudicated movement remains legal.
