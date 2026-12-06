# Everwick — Phase 2 world atlas
Canonical machine-readable geography: [districts](districts.json), [locations](locations.json), [travel](travel.json). All locations are within the loop, including the Archives and Citadel. Phase 2 defines geography and scheduling; detailed battle maps and quest scripts remain Phase 3–5.
## City layout
North: Academy Hill and Crown Quarter. East: Temple District and celestial embassy. Southeast: Menagerie Ward. South/west: Trades and Riverside, Old Town. Center: Festival Market; Hourglass Ward southwest of market. Archives are extradimensional via embassy or plumbing; Citadel is inaccessible by ordinary routes before 16:00.
```mermaid
graph TD
 IN[Hourglass Ward] --- MK[Festival Market]
 IN --- OL[Old Town]
 IN --- TR[Trades and Riverside]
 MK --- CR[Crown Quarter]
 MK --- AC[Academy Hill]
 MK --- SA[Menagerie Ward]
 MK --- TE[Temple District]
 MK --- OL
 CR --- TE
 CR --- AC
 AC --- SA
 AC --- TR
 SA --- TR
 TR --- OL
 TE --- OL
 TE -. permit .-> AR[Celestial Archives]
 TR -. hidden plumbing .-> AR
 TE -. 16:00 gateway .-> CI[Celestial Citadel]
 AR -. 16:00 service bridge .-> CI
```
Travel is abstracted in minutes, not a measured street map. Local hub-to-location 10, direct between non-hub locations 15; interdistrict links 15–20. Specific edges and spell movement override TL-03 defaults. Gate access is separate from travel; reaching a restricted doorway does not grant entry. Public paths connect every mortal location. Secret shortcuts require discovered route and any current-world authorization. See [travel](travel.md).
## District quick reference
- [Hourglass Ward](districts/dist-in.md) — Residential lanes and breakfast chaos
- [Festival Market](districts/dist-mk.md) — Games, cabbage carts, prizes and public rumors
- [Crown Quarter](districts/dist-cr.md) — Royal ceremony, regulations and treasury
- [Academy Hill](districts/dist-ac.md) — Experiments, resurrection and magical demonstrations
- [Menagerie Ward](districts/dist-sa.md) — Kevin, animal exhibits and fireworks
- [Temple District](districts/dist-te.md) — Divine contracts and weakening gods
- [Trades and Riverside](districts/dist-tr.md) — Laundry guild, tailor and energy research
- [Old Town](districts/dist-ol.md) — Clockmaker, gallery, retired heroes and false prophets
- [Celestial Archives](districts/dist-ar.md) — Extradimensional bureaucracy, within the loop
- [Celestial Citadel](districts/dist-ci.md) — Malachar and the ritual, within the loop
