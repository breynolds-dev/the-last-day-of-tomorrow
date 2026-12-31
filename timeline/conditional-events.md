# Conditional event chains
Canonical [interventions](interventions.json) and [events](events.json). Set a flag only after the corresponding action succeeds; retain world state until reset. Flag set membership is not a substitute for NPC/item position or scene adjudication.
| Intervention | Window | Set flags | Affected events | Method |
|---|---|---|---|---|
| I-01 Prevent lab accident | before 07:15 | lab-safe | EVT-03 | Disable exposed regulator with staff assistance; known correct switch automatic after discovery. |
| I-02 Recover elixir | before 07:15 or any time after safe demonstration | elixir-acquired | EVT-03 | Obtain permission or remove unclaimed bottle; record holder. |
| I-03 Redirect Larry | 06:00–18:00 | larry-diverted | EVT-04, EVT-29, EVT-35 | Actual reassignment/objective access; coin alone is not diversion; track guard, holder and location. |
| I-04 Return Kevin's toy | before or after 11:00 | toy-returned, kevin-calm | EVT-07, EVT-28 | Retrieve from AC-07 after 07:30; trained cue; after escape locate Kevin and use cue. |
| I-05 Cancel fireworks | before 11:00 | fireworks-cancelled | EVT-07, EVT-28 | Technician or royal authorization; no forced combat. |
| I-06 Save ambassador | before 10:00 | ambassador-safe | EVT-06 | Warn, relocate or stop assailant; update route; papers survive attack even if not saved. |
| I-07 Obtain immunity | 09:45–10:00 or later if ambassador saved | diplomatic-immunity | EVT-08 | Signed credentials; alternative via Hall of Divine Law. |
| I-08 Rewrite orders | from 09:50 | orders-rewritten | EVT-08, EVT-10 | Authenticated lawful order or divine artifact; record exact new target. |
| I-09 Accept hero title | 09:00–09:30 | hero-title | EVT-08 | Optional acceptance, later resignation clears flag; no title means no title-targeting. |
| I-10 Invoke inspection | any time Reginald present | reginald-inspection | EVT-47, EVT-49 | Authenticated order; 10-minute deputy handoff if needed, 15-minute travel each way, 30-minute inspection; clear on return. |
| I-11 Authorize treasury | 06:00–18:00; appointments from 09:20 | treasury-authorized | EVT-34 | Legitimate permission or corrected contract; access and dragon audit distinct. |
| I-12 Stop accumulation | once accessible, or proven remote mechanism | ritual-stopped | EVT-09, EVT-10, EVT-11, EVT-13 | Use labeled source controls, negotiation or credible other method. Stored power remains. |
| I-13 Resolve stored energy | once compatible sink or distribution established | energy-safe | EVT-14, EVT-15, EVT-66, EVT-67 | Use the safe outlets or another credible solution. Release Lathander’s safeguard after both objectives. |
| I-14 Extend deadline | before current deadline, wherever artifact held | deadline-extended | EVT-14, EVT-15, EVT-66, EVT-67 | Procrastination Hourglass once per loop, deadline becomes 18:30; location is initial clue only. |
| I-15 Archive permit | 06:00–18:00 | archive-permit | EVT-45 | Public visitor application; normal research access, not restricted collection. |
| I-16 Discover laundry map | any time workshop accessible | laundry-map | EVT-19 | Resolve missing sock quest or negotiate access. |
| I-17 Discover outhouse portal | any time | outhouse-portal | route only | Inspect planar plumbing; no divine status. |
| I-18 Discover service bridge | any time map accessible | citadel-service-route | EVT-59 | Bridge only opens at 16:00. |
## Other route flags
utility-map from pump attendant or map at IN-05; retired-guard-route from Della at OL-02 or public plans CR-04; delivery-route from mechanic AC-07 or handler SA-03; stack-map from archive assistant or posted staff map AR-05; wizard-contract-route from retired wizards OL-05. These are remembered knowledge flags rehydrated from confirmed facts each reset; archive-permit, treasury-authorized and citadel-open are transient. Laundry map, outhouse portal and citadel-service-route are also knowledge flags. Access permissions still need current-world validation.
## Priority
Completed action at exact time before ordinary event; deadline exception TL-02. Guards evaluate current flags. If Larry diverted, EVT-29/35 do not magically relocate him or assassin; skip ambush unless attacker actually catches up. If artifact already acquired, scheduled destruction/eating does not remove it from holder unless physically affected. If actor dead or relocated, cancel personal component and preserve independent environmental effect. If hero title resigned, clear flag. If both ritual-stopped and energy-safe and safeguard disengages, set victory immediately and end loop. For failed interventions no success flag; normal scene outcomes apply.

See [benchmark overrides](benchmark-overrides.md).


Phase 4A batch 2: [overrides](batch2-overrides.md) supersede older toy-returned automatic prevention wording; actual calm and fireworks state govern. Treasury permission is separate from audit release.


Phase 4A celestial batch: [overrides](celestial-overrides.md) govern individual title/immunity, actual mandate and anchor states. I-12/I-13 remain separate objectives.


Phase 4C: [optional combat hooks](conventional-combat.md) follow actual event conditions; encounter-local resolved state is tracked separately from intervention flags.

Tabletop: [KISS finale](../finale/tabletop.md) governs I-12/I-13 and release. EVT-13 intensifies if source connected; EVT-63 may release its existing roster if source connected and bays open. No numerical threshold or hidden early collapse. Event times unchanged.
