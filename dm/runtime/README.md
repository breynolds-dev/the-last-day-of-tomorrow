# Phase 7B.1 — runtime foundation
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

adjudicate supports explicit PC HP/death, outlet enable/capacity, bay state, durability and confirmed fact ID syntax. It does not validate fact existence or automate item/actor/resource changes. Simultaneous death/damage must be adjudicated by DM after full effect resolution; submit individual changes only after determining final outcome. Filled-cell breach and return-line balance changes are intentionally unsupported: stop and resolve by canonical energy rules before proceeding. Reconnection is DM-approved; engine does not implement anchor status. No automatic Echo creation or expiry, permanent baseline advancement, item custody/charge enforcement, or post-victory simulation yet.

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
Each call queues only one interval; completion after the six-second boundary credits exactly one action. Source isolation uses operation `source-off`, control `primary` or `fallback`, no sink; the two steps are tracked separately at each location and never pooled across devices. A completed isolation clears both partial isolation records. Outlet setup uses `outlet` at the fallback console, one active incomplete outlet project, 100 intervals (RETURN/CONTAIN/GROUND) or 50 (KEVIN). Changing to a different unfinished outlet requires actual component-change adjudication; it does not automatically destroy prior work. Previous active transfer continues during preparation. DM must verify control adjacency, knowledge, intact components, available actions, permission and continuing outlet prerequisites (including Kevin's consent/compatibility). The runtime checks PC location, positive HP, living status and explicitly recorded incapacitating conditions; it does not derive conditions from arbitrary effects or adjudicate all tactical restrictions.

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
Requirements and specific assignments still follow the source encounters (R9, M-G, F4, A8, E8, C9, K-G); the booleans are trusted DM attestations, not automated recruitment, checks or proofs of availability. Selected ordinary-control operators are Reginald, Mortimer and voluntarily cooperating Malachar under F4. Other named roles can be recorded but do not automatically get control actions, bonus turns, spell effects, custody, capacity or access. Margaret and Kevin's participation records do not establish the special feed prerequisites; NPC incremental work does not select KEVIN in this version. Existing PC/DM-adjudicated KEVIN procedure remains unchanged. F5 or other valid cooperation and additional eligible ordinary operators are still externally adjudicated; this selected API is not an exhaustive list of canonical solutions.

Each NPC action must be explicitly approved and is serialized with PC control work. Actual NPC location, applicable support role and ready/consenting/authorized/covered/access status must match. Movement/death invalidates readiness and cancels pending work; renewed presence requires fresh support adjudication. Incapacitation or withdrawal not otherwise represented in the NPC world record must be recorded by setting `ready:false` (and `consent:false` if withdrawn) with current evidence. Prior completed component work stays unless actual invalidation occurs. No automatic NPC health/slot/condition model, NPC movement scheduler, negotiation or pursuit. Track actual NPC resources and combat externally; ordinary Utilize action consumes one real interval, not a spell slot. No generic timed NPC action or PC-only safeguard release, flags, extension, reset consent, source-on, or stop-outlet through this API. NPC support is per-loop, excluded from morning baseline and cleared by reset. CLI `support SAVE APPROVAL.json` and existing `work` commands; private projection includes nearby support status. New mutation remains trusted-host only, not a model proposal tool.
