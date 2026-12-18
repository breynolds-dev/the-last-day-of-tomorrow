# Phase 8C.4D.10O — Energy failure recovery

Run `node playtests/test-phase-8c4d10o-energy-recovery.mjs`. Production runtime, trusted CLI and save validation directly implement the existing Phase6A finite storage rules (no external standard D&D mechanics or canon changes).

| Directed full-day case | Actual result | DEU disposition |
|---|---|---|
| Abandoned incomplete RETURN, changed component at unchanged rating, active CONTAIN unaffected by abandoning another setup | 16:52:48 END-05 | 822 contained |
| First cell breaches after second cell sealed damage | 17:19:06 END-08 | 40 contained, 782 returned to owners |
| Filled second cell and failed line, interlock rejects, verified line restored | 17:15:18 END-08 | 472 contained, 350 returned to owners |
| Alternative actual uncontrolled release with failed line | reset-required, unsafe-containment-release | unresolved 822 remains accounted at collapse |
| Extended loop, 80 DEU safety return exceeds 1250 DEU hard ceiling at 18:29 | immediate hard-capacity reset | 1256 stored, no new energy drawn |

The original partial-switch blocker is reproduced and resolved with explicit abandonment, not a false capacity change. Temporary disablement preserves completed incremental progress; permanent change at unchanged capacity can invalidate matching work; a different active transfer remains untouched. Timed work cancellation, stale/mismatched/unsupported requests, repeated breach or recovery, no restoration by arbitrary capacity edit, and accurate cell order/limits tested. Actual default bank fills [400,350,72] DEU from 822; damaged sealed cells maintain their balance with no invented leakage. Actual safety-return transfers precisely the measured existing balance; a blocked line leaves trapped unsafe energy accounted and rejects normal release despite a zero vessel, and explicit external uncontrolled release alone requests collapse. Hard-capacity priority enforced at the same clock.

Save roundtrips for partial/damaged/recovered/trapped/reset states, corrupted cell records rejected, legacy aggregate remains readable and adopts only a verified exact partition, reset restores original bank. Actual temporary CLI save exercises containment, status, sink, work and abandonment including stale unchanged-save rejection. Private AI summary exposes controlled values; player projection does not; new trusted mutations rejected as AI proposals. No automatic physical repair, actual attack/damage or line work time simulation, filled non-containment sink breaches, arbitrary old aggregate reconciliation or tactical placement. Existing canonical timings for positive routes preserved.
