# Phase 7D — model-agnostic DM integration

> **Optional technical adapter documentation.** For tabletop advice follow [KISS](../../AGENTS.md) and [the active finale](../../finale/tabletop.md); do not require the runtime ledger.

An adapter library and prompt contract, not a deployed agent or MCP server. No model credentials, external packages, or network calls. Existing reference.mjs and runtime state/world modules remain authoritative.

## Host integration
1. Load private save with runtime persistence; build reference index once per campaign revision.
2. Give DM assistant system-prompt.md and compactState(state,{actorIds,limit}). Use actual state, not baseline NPC schedule as current position.
3. Use reference lookup privately, then retrieve(rows,ids,record,{maxRecords:4,maxChars:18000}). Exact IDs/aliases only; whole records omitted if over budget. Read relevant sections manually if needed. Budget measures characters, not tokens.
4. Model proposes a structured object: id, loop, expectedRevision, kind, reason, refs, payload. Call prepareProposal for structural checking. Does not mutate state or prove physical legality.
5. Human DM reviews canonical evidence, actual costs, access, dice and complete normalized proposal. Trusted host separately creates approval containing dmApproved, proposalId, expectedRevision, loop, reviewedProposal (exact normalized proposal), evidence, and where applicable consent/warned/itemVerified. Never allow model to generate trusted approval or directly call executeApproved. Host is the trust boundary; booleans are not authentication.
6. ExecuteApproved with state, proposal, approval, context, registry, and runtime adapter {schedule,advance,acknowledge,applyWorldTransaction}. Scratch copy prevents partial mutation on exceptions. Save through existing single-writer persistence. Advance may stop early at actual event notices. Do not narrate intended success until receipt and actual state confirm completion.
7. Produce playerState(state,actorId,visibleFacts) only with explicit DM-approved fact allowlist. This does not contain hidden flags, event queue, energy, NPC or item placement, baseline or history. PC resources/conditions may still be private to that player. Separate model context for player narration; human review required. Never expose raw DM retrieval.

## Proposal examples
See examples.json. schedule queues a supported action, not immediate completion. transaction records already adjudicated world effects, not an attack simulator. advance targets seconds since midnight on six-second grid, no event skipping. acknowledge records actual DM resolution, not automatic effects. Reset, checkpoint recording/replay, arbitrary adjudication and permanent progression are intentionally outside agent proposal API; human DM invokes existing runtime modules directly.

## Session continuity
Load validated save; use current revision and fresh summary. Preserve checkpoint cursor separately. Do not send full history or baseline unless needed for a specific private investigation. Archive real decisions in runtime log. Re-query exact facts and canonical rules on demand. Avoid storing personal information or campaign saves in public repository.

## Validation and limitations
11 pure JS fixtures executed with synthetic records and stub adapters. Actual Node integration, whole repository reference generator validation, model behavior, token savings and tabletop execution not verified. Existing runtime limitations (NPC movement/manual effects, same-time event ordering, physical legality, item activation and checkpoint boundaries) remain. Player projection is data minimization, not full authorization or a spoiler-proof model. No external AI provider or Foundry integration implemented. Phase8 must execute regression suite and remediate failures.
