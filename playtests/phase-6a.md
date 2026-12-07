# Phase6A numerical validation
Executed reference simulation in development: six-second intervals, inlet/outlet limits, stop/setup timestamps, conservation, deadline/hard capacity and release delay. Does not simulate NPC movement, tactical opposition, action access, communication or all control transitions; inputs assume successful actual operations at listed times. Kevin sample counted within normal transfer. Full route validation Phase6D.

| Case | Result | Completion/reset |
|---|---|---|
| A01 Public controls, return network | PASS | 16:59:24 victory |
| A02 Public controls, cold storage | PASS | 16:52:36 victory |
| A03 No artifacts, grounding | PASS | 17:13:06 victory |
| A04 Kevin voluntary feed | PASS | 16:53:54 victory |
| A05 Late shutdown, cold storage insufficient | PASS | 18:00:00 reset |
| A06 Late shutdown with extension and return | PASS | 18:15:00 victory |
| A07 Killing operator alone | PASS | 18:00:00 reset |
| A08 Shutdown alone | PASS | 18:00:00 reset |
| A09 Return while still connected | PASS | 18:00:00 reset |
| A10 Hybrid damaged containment and return | PASS | 17:15:06 victory |
| A11 Overload guard on, actual source connected | PASS | 17:50:36 victory |
| A12 Overload prevented by gates | PASS | 17:50:36 victory |
| A13 Extension without intervention reaches hard capacity | PASS | 18:27:36 reset |
| A14 Destroyed cold storage capacity insufficient | PASS | 18:00:00 reset |
| A15 Safe energy without release before deadline | PASS | 18:00:00 reset |

Additional manual acceptance cases (not executed): restart clears flags; destroyed console manual fallback; dead Echo cannot release; actual party objection pauses; filled containment cell breach returns exact balance; damaged return channel stops transfer; Kevin panic stops feed; insufficient capacity retains energy; release at deadline priority; actual total death resets; no free postvictory restoration. See numeric results JSON.
