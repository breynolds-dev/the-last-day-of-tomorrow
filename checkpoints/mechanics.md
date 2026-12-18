# Checkpoint mechanics — normative homebrew v1

> **Optional historical recipe subsystem.** Default tabletop mode uses plain-language notes for mastered reliable routines, actual elapsed time and normal costs; no recipe validator or automatic replay required.

A checkpoint is a recipe for replay from 06:00, not an independent save game or teleport. Persistent recipe, transient resulting snapshot. Name variants; no mandatory linear route. 
## Record schema
ID/version, name, parent recipe (optional), morning baseline version, ordered or parallel actions, actors, starting locations, prerequisites (facts, gear, conditions, event guards), duration in seconds, resource deltas (HP/slots/uses/charges/coins/consumables/attunement), world deltas (NPC location/alive/allegiance, doors, events), ongoing effects with absolute expiry, endpoint time/location and unresolved risk. Every action references an encounter/scene ID. Shared resources identified by unique holder.
## Eligibility and replay
Demonstrate repeatable success or establish deterministic method from known facts. A one-off lucky roll cannot be assumed; record a short unresolved check/scene instead. At reset choose recipe, validate baseline and each step against current world; advance shared clock, process intervening event guards and all costs. At first mismatch stop replay before invalid step; play from last valid state. If prior changes alter downstream assumptions, invalidate affected suffix, never silently patch. Replay grants no additional mastery/gifts for same discovery. No repeating a spent artifact by replaying another checkpoint in same loop. Parallel tasks charge elapsed maximum, not sum; resource ownership must match.
## Example CP-03 (illustrative, not validated route)
06:00 acquire coin by replacement; obtain regulation from known source; use prize contest to redirect Larry (coin unused); obtain authentic inspection order; enter treasury after inspection begins; retrieve Crown. Record exact scene durations and cost once world maps exist. Variant CP-03A uses coin charge instead, retains different Larry location. At later reset do not load both variants. 
## Optimization
When a new shortcut is learned, clone recipe, modify steps, validate all prerequisites and event times; keep old variant until new method proven. Gifts shortening activities change time only when eligible; cannot accelerate scheduled events. A 17:55 discovery remains known next loop, not its acquired physical item; earlier route may target it only if source is then accessible. Record failed replay reason for DM.
Phase6D [candidate route templates](route-templates.md) are timing-checked examples, not demonstrated recipes. Do not promote until actual resource and world deltas and repeatability recorded.

[Runtime checkpoint manager](runtime.md): conservative replay subset with manual event boundaries and explicit DM approval. Candidate routes remain unverified.
