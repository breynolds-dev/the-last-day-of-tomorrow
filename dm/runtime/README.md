# Phase 7B.1 — runtime foundation

> **Optional historical simulation tools.** The active tabletop adventure uses [the KISS finale](../../finale/tabletop.md), not the DEU runtime, and needs no software.

Dependency-free JavaScript module; no LLM required. Current scope is deterministic shared clock, pending completion queue, event guard notices, integer-tenth energy accounting, explicit DM-approved operations and reset lifecycle. Not an autonomous DM or full world simulator.

## Integration
```js
import {createRuntime, advance, schedule, acknowledge, reset, seconds} from './state.mjs';
// Load canonical energy-config.json, timeline/events.json and world/travel.json.flags.
const ctx = {config, events, allowedFlags};
const state = createRuntime({...ctx, baseline});
// baseline.pcs: actual 3–6 records with unique id, hp, maxHp, dead and other sheet data.
// baseline.npcs/items/resources are caller-supplied snapshots, not fabricated by engine.
// Resolve EVT-01 notice, then schedule or advance.
acknowledge(state, 'EVT-01', 'DM recorded actual breakfast outcome');
advance(state, seconds('06:05'), ctx);
```

Time is seconds since midnight on six-second grid; energy values integer tenths of DEU. Clock pauses at outstanding event notices. DM must resolve textual event consequences (damage, custody, actor movement) before acknowledgment. Notice acknowledgment alone does not perform those changes. Events apply explicit flag guards/set/clear, not free-text outcomes. Same timestamp events are processed in canonical array order; their notices are presented together. Do not acknowledge a notice until all actual consequences are adjudicated; this foundation does not model additional guard dependencies between simultaneous notices. EVT-63 sets overload marker only on actual source/balance/open-bay predicate, not creature placement.

## Supported action API
schedule(state, {id,actor,type,seconds,dmApproved:true,evidence,...}, ctx) validates a live available PC and duration; advance integrates each six-second interval, resolves completions, then events. Source-off/on, outlet, stop-outlet, release, extension, flags and note are supported. Control actions serialized conservatively in this version. DM must verify actual position, travel, access, action economy, item charges, prerequisites, consent, warning and duration (outside initiative source-off/release each60s; combat two/one Utilize actions). Extension needs itemVerified=true; actual consumption is external. Flags cannot directly set victory, deadline, source or gate. No generic untrusted JSON patch.

adjudicate supports explicit PC HP/death, outlet enable/capacity, bay state, durability and confirmed fact ID syntax. It does not validate fact existence or automate item/actor/resource changes. Simultaneous death/damage must be adjudicated by DM after full effect resolution; submit individual changes only after determining final outcome. Phase 10O adds trusted individual containment-cell breach/safety-return accounting below; other filled-sink breaches and arbitrary energy edits remain unsupported. Reconnection is DM-approved; engine does not implement anchor status. No automatic Echo creation or expiry, permanent baseline advancement, item custody/charge enforcement, or post-victory simulation yet.

Reset is a boundary, not automatic advance into next loop. reset(state,ctx) restores copied baseline, clears temporary state and archives the old log; persistent facts/notes/mastery/gifts/levels/recipes retained. Never mutate baseline directly; caller must protect its saved copy. Voluntary reset checks unanimity and end-of-turn attestation. Victory prevents reset. Hard capacity breach precedes completed actions; safe release completing at deadline succeeds. Actual reality destruction other than hard capacity requires future explicit integration.

## Validation
12 executed fixture checks in development. Node regression runner included, standalone execution not yet verified. See ../../playtests/phase-7b1-results.json.
Next 7B.2: transactional state operations, actual item custody, NPC positions/overrides, full adjudication queue, immutable snapshot/save validation, resource deltas and state CLI. Phase7C checkpoint replay and 7D AI interface follow. No new mechanics or content introduced.

[Phase7B.2 world state and persistence](world-state.md) adds transaction and save APIs, frozen baseline and explicit resource/custody tracking. The limitations of event adjudication and contextual action verification remain.

[Checkpoint manager](../../checkpoints/runtime.md) supports versioned recipes, preflight and restricted batch replay.

## Incremental finale control work (Phase 8C.4D.10C)

For interrupted activity in initiative, the trusted DM host can use:
```js
import {queueControlWork, interruptControlWork, invalidateControlWork, advance} from './state.mjs';
// Current revision, actual adjacent console, known procedure and eligible PC.
queueControlWork(state, {
  id: 'unique-work-action-id', actor: 'PC1', operation: 'outlet',
  control: 'fallback', sink: 'contain', expectedRevision: state.revision,
  dmApproved: true, evidence: 'Actual Utilize turn at intact console'
}, ctx);
advance(state, state.clock + 6, ctx);
```
Each call queues only one interval; completion after the six-second boundary credits exactly one action. Source isolation uses operation `source-off`, control `primary` or `fallback`, no sink; the two steps are tracked separately at each location and never pooled across devices. A completed isolation clears both partial isolation records. Outlet setup uses `outlet` at the fallback console, one active incomplete outlet project, 100 intervals (RETURN/CONTAIN/GROUND) or 50 (KEVIN). Changing to a different unfinished outlet requires actual component-change adjudication or explicit trusted abandonment (Phase 10O); a temporary interruption does not automatically destroy prior work. Previous active transfer continues during preparation. DM must verify control adjacency, knowledge, intact components, available actions, permission and continuing outlet prerequisites (Kevin's additional verified feed record is described below). The runtime checks PC location, positive HP, living status and explicitly recorded incapacitating conditions; it does not derive conditions from arbitrary effects or adjudicate all tactical restrictions.

No new queued interval means progress pauses naturally. A move out of the control location, zero HP, death or recorded incapacitating condition cancels in-flight work before completion; prior completed work stays. For interruption not represented in world state (e.g. leaving console reach within same scene), call `interruptControlWork(state, {id, expectedRevision, dmApproved:true, evidence})`. A different eligible operator at the same component can then work. Actual component changes require `invalidateControlWork(state, {component:'primary'|'fallback'|'outlet', componentChanged:true, expectedRevision, dmApproved:true, evidence})`; sink capacity changes also invalidate affected setup, while temporary disablement cancels only in-flight work and retains accumulated actions. Interrupt/invalidate are allowed while an event notice is unresolved; queueing new work is not. A completed interval is not retroactively removed by interruption. In-flight intervals are conservatively cancelled if operator leaves or becomes unavailable before the shared boundary.

Legacy uninterrupted `schedule` remains supported but does not infer partial work; timed controls now cancel on loss of operator eligibility or recorded location change. Do not mix a timed outlet setup with unfinished incremental setup. Source restart, release, stop-outlet, manual valve locations, non-PC operators and full path/action adjudication remain external or use existing approved controls; no new automatic authority. Reset/victory clear unfinished work. The private DM projection includes progress, but the AI proposal interface does not expose these new trusted mutation functions.

## Authorized NPC support (Phase 8C.4D.10E)

NPCs are not PCs and cannot release Tock's safeguard. The trusted DM host may record actual assistance after the respective canon requirements have been fulfilled, using `adjudicateNpcSupport(state, payload)`:
```js
adjudicateNpcSupport(state, {
  actor: 'NPC-mortimer', ref: 'M-G', role: 'operator',
  location: 'LOC-CI-05', access: true, authority: true, consent: true,
  coverage: true, ready: true,
  expectedRevision: state.revision, dmApproved: true,
  evidence: 'Actual consultation/agreement, duty coverage, travel, reachable console'
});
queueControlWork(state, {
  id: 'unique-npc-utilize-action', actor: 'NPC-mortimer', operatorKind: 'npc',
  npcAction: true, operation: 'outlet', control: 'fallback', sink: 'contain',
  expectedRevision: state.revision, dmApproved: true,
  evidence: 'Actual NPC turn at console; actual Utilize action'
}, ctx);
advance(state, state.clock + 6, ctx);
```
Requirements and specific assignments still follow the source encounters (R9, M-G, F4, A8, E8, C9, K-G); the booleans are trusted DM attestations, not automated recruitment, checks or proofs of availability. Selected ordinary-control operators are Reginald, Mortimer and voluntarily cooperating Malachar under F4. Other named roles can be recorded but do not automatically get control actions, bonus turns, spell effects, custody, capacity or access. Margaret and Kevin's participation records do not establish the special feed prerequisites; the subsequent KEVIN feed API below governs selection by eligible PC and NPC operators. F5 or other valid cooperation and additional eligible ordinary operators are still externally adjudicated; this selected API is not an exhaustive list of canonical solutions.

Each NPC action must be explicitly approved and is serialized with PC control work. Actual NPC location, applicable support role and ready/consenting/authorized/covered/access status must match. Movement/death invalidates readiness and cancels pending work; renewed presence requires fresh support adjudication. Incapacitation or withdrawal not otherwise represented in the NPC world record must be recorded by setting `ready:false` (and `consent:false` if withdrawn) with current evidence. Prior completed component work stays unless actual invalidation occurs. No automatic NPC health/slot/condition model, NPC movement scheduler, negotiation or pursuit. Track actual NPC resources and combat externally; ordinary Utilize action consumes one real interval, not a spell slot. No generic timed NPC action or PC-only safeguard release, flags, extension, reset consent, source-on, or stop-outlet through this API. NPC support is per-loop, excluded from morning baseline and cleared by reset. CLI `support SAVE APPROVAL.json` and existing `work` commands; private projection includes nearby support status. New mutation remains trusted-host only, not a model proposal tool.

## Kevin feed coordination (Phase 8C.4D.10F)

In addition to actual K-G participation, verify the prior compatible-residue demonstration, actual post-16:00 gate access (including the extra minute of gate operation), physical arrival of Kevin and his handler at the CI-01 exterior apron, intact connected feed line, and working communication with the CI-05 console team. None of these is granted by recording the following approval. Two actual current K-G support records are needed for Kevin and Margaret; a trained, conscious PC physically at the apron can replace Margaret. Example:
```js
adjudicateKevinFeed(state, {
  handler: 'NPC-margaret', handlerKind: 'npc',
  compatibility: 'prior-demo', calm: true, willing: true,
  connected: true, communication: true, access: true, trained: true,
  ready: true, expectedRevision: state.revision, dmApproved: true,
  evidence: 'Actual prior residue test; Kevin and Margaret at apron after gate passage; connected line and signal verified'
});
```
An eligible console PC or existing scoped NPC operator can now perform 50 individual outlet intervals for `sink:'kevin'`; the legacy uninterrupted PC five-minute schedule also requires this record and actual console location. The handler and Kevin are separate participants, not console operators. The transfer remains passive after selection, at the existing 50 DEU/minute and finite per-loop capacity. It does not require the selecting operator to remain.

Stop or pause by recording the real changed requirement with `ready:false` and actual evidence. Withdrawal, calm/communication loss, actual movement/death, handler incapacity, and sink disablement cancel pending Kevin work and stop further transfer at the next interval boundary, preserving prior accepted energy. A cut/disconnected line invalidates unfinished setup; other interruptions preserve completed actions. Fresh approval is needed after availability loss; completed selection that stopped does not auto-restart (perform new setup). Other active outlets can continue during unfinished Kevin setup. No consumed energy is granted as a spell, HP or renewable capacity. Use CLI `kevin-feed SAVE APPROVAL.json`; status/private projection expose feed state, not a model mutation tool.

The original prior-demonstration branch is unchanged; the subsequent metered-sample API below also implements the alternate canonical procedure. Do not substitute an invented prior demonstration. Legacy saves without a record remain readable if no Kevin selection or pending setup is active; active/pending old-format Kevin operations fail closed in validation and require reviewed recovery using the previous runtime (stop/cancel, preserve consumed ledger, then re-save before upgrade). Partial work without a record is retained but cannot resume until actual prerequisites are verified. No automatic movement, recruitment, initiative for the handler, consent negotiation, or route proof.

## Kevin metered sample (Phase 8C.4D.10G)

If the feeding card is actually read at the port and no prior compatible demonstration is available, use the same verified apron/handler/consent/access/communication record with `compatibility:'sample-pending'`. This permits the 50 individual setup intervals (or uninterrupted five-minute PC schedule), **not** passive transfer. At completed setup the manifold switches away from any previous outlet and opens a same-clock sample adjudication window. The runtime stops even a long advance at this boundary; further time advancement requires explicit resolution or cancellation. The sample is part of completed setup, not an extra action.

```js
adjudicateKevinSample(state, {
  expectedRevision: state.revision, dmApproved: true, accepted: true,
  evidence: 'Actual metered 1 DEU taken through the nozzle; calm willing Kevin accepted the sample, compatibility observed'
});
```

Only the trusted host can report an actual accepted sample; there must be at least 10 integer tenths stored and 10 tenths remaining capacity. Success immediately moves 10 tenths from stored to consumed, records `testedAt`, changes the feed record to `metered-sample`, and enables passive transfer if capacity remains. The next six-second interval has a 40-tenth maximum rather than the ordinary 50, so the first interval's combined total is at most 50. All subsequent intervals use the normal rate. If consent or other prerequisites are lost after the sample but before the first interval, the accepted 10 stay consumed and the unused first-interval allowance expires; they are not refunded or debited again. A newly approved record may cite `metered-sample` in the same loop after the actual recorded test, followed by ordinary new setup if selection stopped. The proof does not survive reset. Manual approval cannot set `metered-sample` without the real recorded sample, nor repeat the sample in that loop.

If no energy was accepted, the DM can report `accepted:false` with actual evidence; the window closes without a debit, compatibility remains unproven, and a new setup is needed to attempt again. Do not use this branch for an accepted or partially metered but uncertain outcome; only the canonical exact 1-DEU accepted sample or no acceptance is currently supported. Actual withdrawal, handler loss, component invalidation, or sink disablement before sample adjudication closes the window without automatic debit; DM must record the outcome at the physical setup boundary before advancing or changing state. The same ledger and readiness constraints apply to both compatibility paths. CLI `kevin-sample SAVE OUTCOME.json`; `advance` returns the earlier clock and window if stopped. Save validity covers the current window, unique sample log, and first-interval credit; prior-demo saves from Phase 8C.4D.10F remain readable without sample fields. Neither sample adjudication nor feed approval is an AI proposal type. Actual recruitment, card reading, sample observation, approach, and all NPC combat tactics remain external DM adjudication.

## Selected finite NPC combat support (Phase 8C.4D.10H)

This is a trusted action/resource ledger, **not** an automatic NPC combat simulator. Use supported NPC IDs from ENC-01 and ENC-03–08. Before tracking an NPC's combat assistance, initialize a single actual per-loop snapshot via world transaction, even if partially depleted by an earlier encounter. HP maxima and selected finite use ceilings derive from the existing encounter records, not invented NPC slots. Supply actual HP, conditions and every selected pool's remaining uses, not guessed defaults. Example Mortimer:
```js
applyWorldTransaction(state, {
  expectedRevision: state.revision, dmApproved: true,
  evidence:'Actual current body HP and prior expenditure verified',
  operations:[{type:'npc-combat-init', id:'NPC-mortimer', hp:41,
    conditions:[], resources:{fly:1,teleport:1,mistyStep:2,protectiveMagic:1}}]
}, registry);
```
Selected resources (remaining-use counters, maximum in parentheses):

| NPC | Max HP | Selected finite use pools |
|---|---:|---|
| Reginald | 285 | None in this increment |
| Kevin | 697 | None; health gates feed |
| Aurelius | 546 | flameStrike (1), wordOfRecall (1) |
| Mortimer | 170 | fly (2), teleport (1), mistyStep (3), protectiveMagic (3 shared Shield/Counterspell) |
| Executioner | 297 | divineAid (3 shared Cure Wounds/Lesser Restoration/Remove Curse), dispelEvilAndGood (1) |
| Archivist | 199 | dispelMagic (1), greaterRestoration (1), counterspell (3) |
| Malachar | 450 | dispelMagic (3), counterspell (3) |

All named spell-use counts come from current campaign records; the Archivist's Counterspell/Malachar's innate spells are existing campaign overrides. No general spell-slot pool, new action, or extra damage is created. Further abilities (legendary actions/resistance, recharge, Reginald material inventories, full spellcasting and special restoration) are external and must still be accounted for by the DM.

After actual recruitment/consent/authority/coverage, trusted host can record an actual selected support action:
```js
adjudicateNpcCombatAction(state, {
  actor:'NPC-mortimer', location:'LOC-CI-05', ability:'counterspell', npcAction:true,
  expectedRevision:state.revision, dmApproved:true,
  evidence:'Actual legal reaction trigger, casting rules and scoped defensive duty; outcome adjudicated'
}, registry);
```
`guard` denotes an independently adjudicated ordinary protective action, not a new ability; it is available to Reginald, Aurelius, Executioner and Archivist only with protect/escort scope. `readOpening` and `flameStrike` also require protective scope; existing authorized operators/advisors may use only selected supported spells consistent with their actual assignment. Kevin's participant role is not a combat assignment. Names for spells correspond to the lower-camel-case pool names; Mortimer's `shield` and `counterspell` share protectiveMagic, Executioner's `cureWounds`, `lesserRestoration` and `removeCurse` share divineAid. Actual reactions, actions, bonus actions, targets, ranges, components, durations and outcomes still need DM adjudication. One action-category use per six-second interval is a conservative shared-clock limit, not exact initiative simulation. Main actions and incremental NPC control work share that limit even if control is interrupted; no refund. Actual NPC action approval does not grant a turn or advance clock.

Optional `operations` on action adjudication commits supported actual health, condition, movement and PC effect outcomes atomically with spending; pass registry. These are explicit outcomes, not automatic spells or attack resolution. An invalid outcome rolls back the spend. `npc-health` sets actual HP/death (zero HP alone need not mean death), `npc-conditions` sets actual conditions, and `npc-resource-spent` with positive `count` and known `key` records actual external expenditure not otherwise captured (no action grant, no refill; do not double-count). Only use `npc-resource-spent` for actual independently adjudicated expenditure. NPC death, downing, blocking conditions or movement invalidate readiness and cancel pending work; fresh actual support approval needed. A tracked death cannot be undone by a bare NPC movement/state update; actual restoration must explicitly set health and legal location. No automatic resurrection or refresh; retained resources persist through body return. Kevin's tracked incapacitation also stops feed. NPCs without combat snapshots retain legacy support behavior until initialized.

CLI `npc-combat-action SAVE ACTION.json` and ordinary trusted transaction command. Private projection includes nearby actual combat state. New NPC combat operations and action adjudication are not AI proposal types. Prior saves remain readable without snapshots; snapshots are excluded from morning baseline and cleared on reset. Actual per-loop recovery such as Long Rest, full initiative/legendary/recharge timing and NPC effects are not automated in this increment.

### Trusted direct-leg travel (Phase 8C.4D.10J)

`travel SAVE ACTION.json` calls `adjudicateTravel(s,a)` (trusted DM only, not an AI proposal type). Every operation requires `actor`, `kind: "pc"|"npc"`, `operation`, current `expectedRevision`, `dmApproved: true`, and actual evidence. For example, a departure from the gallery:

```json
{"actor":"pc-1","kind":"pc","operation":"depart","from":"LOC-CI-03","to":"LOC-CI-05","expectedRevision":42,"dmApproved":true,"evidence":"DM verified the actual open passage, actor and destination access","access":true,"passageVerified":true}
```

- One direct edge per actor; canonical explicit edges override same-district hub/non-hub defaults. Graph flags never establish permissions. DM verifies actual passage, timing restrictions, local combat, access and obstacles.
- Moving accrues six seconds per completed shared-clock interval; `pause` records an actual interruption, and `resume` requires fresh access and passage verification. Downed/incapacitated, grappled/restrained and guarded-route loss pause progress; recovery alone does not resume it.
- Completion is `awaiting-arrival`, not physical arrival. `arrive` requires the recorded destination, actual `arrivalVerified:true` and `access:true`. Others may continue to act or advance time while an arrival awaits approval.
- World location is the last recorded location until arrival; it is not usable as current room presence. Use `inTransit` / the private projection. Travelers cannot schedule room work, ready NPC support, operate controls, perform selected room-scoped NPC actions, or direct-move via transactions. Actual health/resource/custody outcomes can still be recorded by the trusted DM; NPC departure invalidates readiness, and Kevin feed loses absent participants/handlers.
- Saves validate the actual ledger and canonical direct duration; legacy saves without a travel ledger load unchanged. Reset clears active travel and restores the baseline. No changes to campaign graph or save format/hash inputs.
- Deliberately limited: existing direct moves for actors *not* in the ledger remain supported for explicit DM-adjudicated movement and legacy workflows. Route planning, spells, corridor combat geometry, initiative, pace changes and access checks are not automatically solved. Phase 10K below adds verified reversal, origin abandonment, carrying and contact adjudication. This is not whole-day dynamic validation.

### Trusted corridor contact and transport (Phase 8C.4D.10K)

The same trusted `travel SAVE ACTION.json` command accepts these operations, using current revision, actual evidence, actor and kind as above. Runtime API: `adjudicateTravel(s,a,reg)`; the registry is required for actual contact outcome transactions.

- **watch**: `other:<actor ID>, pursuitVerified:true`, two independently tracked travelers on the same equal-duration direct edge. One watch per actor; pair must be actually selected by the DM. Ordinary co-travel and different routes do not create an encounter. `cancel-watch` cancels an uncontacted watch. Crossing is checked continuously along a normalized equal-pace walking leg (including a stationary traveler); it is not a distance, detection, hostility or initiative rule.
- On a crossing, both stop at their actual shared progress; the interval's remainder is stationary. Other actors complete that interval, and the shared clock stops at its six-second boundary for adjudication. `travelWatches` privately exposes the candidate, crossing offset and position. An already co-located watched pair creates a candidate at the current boundary. No combat, damage or consent is inferred.
- **confirm-contact**: `contactVerified:true` confirms actual interaction; both stay paused while time and actions elsewhere can run. **contact-outcome** (confirmed contact only): `operations:[...]` records actual PC/NPC HP, conditions, finite resources or PC effects atomically, limited to the involved pair and attached passengers. Uses normal world transaction validation; no spell result, initiative, damage roll or action economy automatically inferred. **resolve-contact**: `resolutionVerified:true, outcome:"peaceful"|"hostile"|"withdrawal"|"no-contact"`; an unconfirmed candidate can only resolve as no-contact. Clears the watch, not the actors' pauses. Resume or reverse requires fresh verified passage.
- **reverse**: `access:true, passageVerified:true`; keeps progress measured from the original endpoint and flips direction only if a canonical reverse edge exists with the same duration and current flags. **abandon**: `to:<original room>, access:true, arrivalVerified:true` only when at original progress zero and without a passenger. Mid-leg abandonment requires an actual return or another supported adjudicated route, never room teleportation.
- **depart** can specify `passenger:{id,kind}, transportVerified:true` for an actual co-located unavailable actor/body, without pending work. **attach** uses the same passenger object and verification for a paused co-located in-transit unavailable traveler. One passenger per carrier; no nested transport; the carrier must be mobile and stopped for attachment. Matching actual edge and position are required, including opposite orientations. **detach** requires stopped carrier and verified transport; passenger remains paused at the same coordinate. Carrier shares movement and reversal with passenger; carrier incapacity or a route guard blocks progress, and resumption/reversal with a passenger requires fresh `transportVerified:true`. Joint arrival requires `passengerArrivalVerified:true` in addition to the normal arrival approval. HP, conditions, death and finite resource state are unchanged by transport.
- DM verifies actual carrying capability, permission, load, speed and geometry; the ledger only supports an explicitly verified canonical walking pace and one linked passenger. No grapple rule, carrying-capacity calculation, initiative, spell, body restoration, chase checks or different-pace pursuit are simulated. Contact damage is externally resolved and the trusted outcome API does not infer a legal turn. Explicit local world transactions outside contact remain DM authority. No new automatic action, forced fight or victory criterion.
- Version 1 saves with no watches/direction/link fields remain valid. New ledgers validate pair/phase, shared position and passenger linkage, no room actions in transit, and clear on loop reset. Partial contact progress can be fractional while the campaign clock stays on its six-second grid.

## Phase 8C.4D.10O — Outlet abandonment and physical storage failures

- Trusted `abandonOutletWork(s,{dmApproved:true,expectedRevision:s.revision,evidence,sink,abandoned:true},ctx)` records a real decision to abandon only the named unfinished setup (timed or incremental, including a pending Kevin sample). Completed intervals are lost, pending intervals canceled without refund, and unrelated already-selected transfer continues. This is bookkeeping after actual DM-adjudicated manipulation/abandonment, not an extra combat action or free setup.
- Ordinary `adjudicate(s,{sink:{id,enabled,capacity},...},ctx)` still distinguishes temporary disablement (retains completed incremental setup, stops active transfer, cancels pending work) from permanent change. For a verified changed component even at unchanged capacity supply `componentChanged:true` and current `expectedRevision`. Matching incomplete work and any active selection are invalidated, not arbitrarily changing capacity. Timed setup cannot begin on an unavailable outlet. CLI `sink SAVE APPROVAL.json` is scoped to an actual trusted sink edit; `abandon-outlet SAVE APPROVAL.json` is separate.
- New loops record `containment.cells` in the canonical 400/350/250 DEU fill order, named `cell-1`, `cell-2`, `cell-3`, in integer tenths. Actual sealed damage retains its exact balance and conservatively retires unfilled headroom; a breached cell retains no headroom. Effective bank capacity includes both occupied balance and remaining intact-cell headroom. Actual component change stops selected CONTAIN and discards only its incomplete setup, requiring new verified setup. Existing aggregate capacity shrink is restricted to a uniquely identified subset of empty intact cells, with no invented filled-cell debit or reinstatement.
- Trusted `adjudicateContainment(s,a,ctx)` requires current revision, DM approval, evidence and a named cell for physical changes. Operations: `damage` + `sealedVerified:true`; `breach` + actual boolean `returnLineAvailable`; `recover` + `returnLineAvailable:true` for a still-held breached balance and verified restored path. With an available line, move exactly that cell's existing balance from contained back to stored, never draw or return to a deity again. A failed line retains the unresolved balance in the accounting cell, marks the disposition unsafe (even if the vessel is empty) and prevents normal release. No leakage or automatic collapse inferred merely from damage. An actual uncontrolled release with no safety line can separately be recorded by `operation:"unsafe-release",releaseVerified:true`, and triggers reset; the ordinary interlock will not perform it. Any returned balance above hard vessel capacity immediately triggers canonical hard-capacity reset before further action. Log field `returned` in this operation means safety return to the vessel, not the divine RETURN outlet.
- The normal three victory conditions are unchanged; containment safety is part of durable energy disposition. Breached-cell balance remains accounted until recovered or actual collapse; no invented environmental energy sink. No autonomous engineering repair, refill of destroyed cells, damage simulation, or time/cost assumptions. Actual repair of line and recovery are externally adjudicated, and the clock must include actual player actions. Other sink failures remain scoped to the existing enabled/capacity model.
- Legacy aggregate saves remain readable without changing the campaign hash. To use named-cell operations on an old aggregate, first `operation:"adopt",cells:[...],returnLineAvailable:<verified boolean>` with actual evidence for named intact/empty destroyed cells, individual balances and exact aggregate agreement (otherwise reject; no inferred allocation). Older arbitrary noncanonical aggregate capacities need actual reconciliation before adoption. Save validation checks cell state, rating, balance conservation and effective capacity; reset restores all original cells. CLI `containment SAVE APPROVAL.json` and private DM projection expose records; new mutations are not AI proposals and player projection does not expose the cell ledger.
