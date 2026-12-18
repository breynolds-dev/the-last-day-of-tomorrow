# Phase 8C.4D.10K — Production corridor contact, reversal and rescue

Run `node playtests/test-phase-8c4d10k-contact.mjs`. All access, actor placement, finite starting resources, carrying capability, actual encounter and actual outcomes conditionally verified by the fixture DM.

| Directed case | Result |
|---|---|
| Opposed watched 900-second legs, second departs six seconds later | Contact at 17:07:33 (17:07:36 boundary), first progress 453 seconds, second 447 seconds; exact shared position, no ghost arrival |
| Actual hostile outcome | Rejects unconfirmed contact, remote target and invalid resource spend atomically; actual PC incapacitation, one PC slot and one Mortimer protection use recorded |
| Concurrent control | Other actors complete 40/100 work before candidate, 60/100 during confirmed contact; travel stays paused |
| Rescue and reverse | Mortimer attaches downed PC on opposite-oriented leg, verified reversal shares coordinate, joint verified arrival, no HP or recharge grant |
| Safe release | 17:36:18; 901.2 DEU conserved to CONTAIN; one actual PC release |
| Equal-pace pursuit and peaceful cessation | No catch at constant separation; catch only after target stops; confirmation, peaceful release, actual separated arrivals, no HP reduction |
| Unwatched crossing/different corridor | No encounter or automatic hostility; invalid cross-edge watch rejected; same-position opt-in candidate can resolve as no-contact |
| Body transport | Verified co-located dead passenger departure, carrier downed pauses both, restored carrier needs actual transport resumption; detached body remains in corridor; verified reversal and joint return, still dead |
| Abandon/reset/save | Only zero-progress actual return, no mid-leg teleport; exact save/load with contact and passenger; reject invalid links/position/candidate; reset restores morning positions and clears watches |

Normalized equal-pace position is a selected campaign model, not a new 2024 movement or combat rule. No automatic detection, initiative, attacks, rescue ability/load, spells, variable pace or broader route simulation. The actual full-day and finale encounter sequence remains to be tested.
