# Campaign development handoff — December 28, 2026

**DM only — spoilers.** Repository: [breynolds-dev/the-last-day-of-tomorrow](https://github.com/breynolds-dev/the-last-day-of-tomorrow). Active branch: `main`. This is a resume checkpoint for the next chat/agent, not a new gameplay rule. The [active production roadmap](module-expansion-roadmap.md) supersedes older development plans for the tabletop module. Always reread the current main branch before editing; this snapshot may become stale.

## Where to resume

**Start MOD-02 — Timeline: Morning (06:00–08:59).** Do not restart the migration or redo completed pilot material. The next task is expanding the 14 remaining morning events into individually runnable scenes; reuse the five already developed event entries. Then proceed to MOD-03 and MOD-04, followed by the other phases in the roadmap. The user often says “continue” or “carry on”; this means move to the next actual phase, not merely report a plan. Complete a coherent phase, verify, commit/merge and synchronize Eastwick as authorized.

### Current verified checkpoint

| Work | Status |
|---|---|
| Level-5 tabletop conversion | Completed. Older level-11 runtime, numerical balance, DEU and engineering material retained as historical; not the active play mode. |
| Archivist initial five-phase import | Completed in existing Eastwick campaign; private DM folders/journals with spoiler boundaries, player-facing character/location summaries where safe. Do not reimport or duplicate campaign. |
| MOD-00 — Module blueprint | Complete; [inventory](module-expansion-inventory.md), [editorial standard](module-writing-standard.md), [Academy pilot chapter](academy-demonstration.md), [DM map](maps/academy-lab-dm.svg), [player map](maps/academy-lab-player.svg). Owner approved richer adventure-module style. |
| MOD-01 — Opening and DM onboarding | Complete: [DM briefing](README.md), [first-session / Session 0](first-session.md), [opening, inn and resets](opening-and-resets.md), [SES-01](sessions/ses-01.md). [PR #106](https://github.com/breynolds-dev/the-last-day-of-tomorrow/pull/106) merged. 44 file-link targets checked, none missing. Six existing private Archivist journals updated/read back; no change to public records or actual sessions. |
| MOD-14 — Video standard and pilot | Complete; owner confirmed the 8:35 Academy video works and approved it as the format. [Video catalog](video-index.md), [script](videos/p00-academy-transcript.md). Private Library MP4/transcript/captions linked in the existing FEST-11 Archivist journal, not public Git binaries. Technical decode tested; caption timing approximate, independent narration listening not available. |
| MOD-02–13 / MOD-15–18 | Pending except portions reused from completed chapters. Live human playtesting is outstanding; no claim that static tests prove encounter balance. |

Last substantive canonical commit before this handoff: `25e5012b6014682208d682fc4022e8f10de109b4` (verified MOD-01 / MOD-14 Archivist synchronization). Opening merge: `154ddd4c4d1638ade4d122e1477def14cd9e19d8`. Main is authoritative; don't base later work on these older commits if main has moved.

## Next-phase worklist — MOD-02

Morning coverage is **19 scheduled events**, of which 5 already have a detailed owning chapter. Do not duplicate shared physical scenes: add short entry points and links to the owning detailed scene, explaining overlap. Check actual event names, NPC presence, schedules, clue handling, items, access, travel and conditions in the current sources.

| Time | Event | Action |
|---|---|---|
| 06:00 | EVT-01 Breakfast burns | Reuse opening/inn chapter |
| 06:05 | EVT-16 Cabbage spill | Expand |
| 06:15 | EVT-17 Daily prophecy | Expand |
| 06:20 | EVT-18 Bakery opens | Expand |
| 06:30 | EVT-19 Laundry dispatch | Expand |
| 06:40 | EVT-20 Academy pamphlets | Reuse Academy chapter |
| 07:00 | EVT-02 Academy demonstration | Reuse Academy chapter |
| 07:00 | EVT-21 Carnival opens | Expand |
| 07:05 | EVT-22 Sandwich prepared | Expand |
| 07:10 | EVT-23 Regulator sparks | Reuse Academy chapter |
| 07:15 | EVT-03 Laboratory accident | Reuse Academy chapter |
| 07:30 | EVT-24 Toy delivery error | Expand |
| 07:45 | EVT-25 Familiar exhibition | Expand |
| 08:00 | EVT-04 Festival competitions begin | Expand |
| 08:10 | EVT-26 Lottery opens | Expand |
| 08:20 | EVT-29 First failed ambush | Expand |
| 08:30 | EVT-30 Antiquities auction | Expand |
| 08:40 | EVT-31 Records desk opens | Expand |
| 08:50 | EVT-32 Guard inspection notice | Expand |

Suggested work: first fetch timeline/master.md, timeline event and intervention records, local quest/festival entries, actual clue and item records, schedules and active encounter overrides. Read [inventory](module-expansion-inventory.md) for owner assignments. Use the 14-event worklist, not a new quest chain. Make multiple sub-batches if needed, but mark the phase complete only after coverage and sync verification. Later phases own the full Larry encounter, optional quests etc.; include enough local details at the morning event to run it without deciphering IDs, without prematurely claiming whole overlapping encounter/quest chapters complete. Ensure 5 reused entries are indexed appropriately.

## Design guardrails (owner preferences)

- The Last Day of Tomorrow is an original D&D **2024 / SRD 5.2.1**, Eastwick (old Everwick spelling is alias), Festival of Divine Appreciation, heroes begin in the Rusty Hourglass Inn guest rooms at **06:00**. Six registered **level 5** PCs; four to six can attend. Optional levels 6–7 at existing milestones only, not mandated. Keep character creation and public handouts unchanged unless owner asks.
- Starting package: standard class/background equipment, 750 GP in addition, one Common + one Uncommon magic item with DM approval, two Potions of Healing; usual attunement and multiclassing. No free Rare items. Confirm active baseline for exact shopping. Older level-11 Discord guide is obsolete.
- Tone: character-driven light fantasy comedy, dry witty institutional absurdity with sincere stakes; no slapstick except Larry's bounded approved luck manifestations. Sir Reginald is stern, duty-first, muscular athletic rather than chunky or suave; dramatically removes armored overcoat and poses. Larry is a respectable lucky fantasy man, not a modern college bro. Kevin is a tarrasque-inspired cosmic pet (owner-selected portrait direction).
- **KISS.** No DEU, runtime simulation, new subsystems, mastery ranks, or generated gameplay ledger. Shared approximate clock and actual locations, discoveries, major outcomes, item custody, normal D&D resources and three finale objectives. Use existing time, permissions, roster and mechanical definitions. No gratuitous checks for core evidence; uncertain ordinary actions can use D&D 2024 tests. No force-spawned fight, mandatory unique item, level above 5, or inevitable first failure. Major encounters dangerous without preparation but multiple meaningful tricks and peaceful options; ordinary combat should be manageable.
- Time reset at 18:00 normally (18:30 if valid Hourglass extension), actual total active PC death, unanimous voluntary reset, actual destruction of bounded reality. Individual death creates an Echo, not an automatic reset. Reset restores morning world/resources/sheets; preserve knowledge and explicit persistent exceptions. Summarize reliable routines with actual access, time and costs. Split groups share one clock. Completed actions before scheduled event, deadline exception per TL-02. Do not invent casualty counts, item copies, or teleporting NPCs. 
- Temporal Desynchronization: absent heroes suspended; no actions, resources, damage, or death, safe return, equal party Sparks and Gifts. Select attendance variant for unestablished encounters; never midfight rescale. Fewer than four: agree side scene or postpone.
- Temporal Sparks: personal balances awarded equally to registered PCs for distinct first achievements only; Tock introduces at first actual reset, credit prior achievements then. Shop upgrades optional; feats, attribute/item purchases under actual catalog and snapshot rules; ordinary loot not persistent. Three Temporal Gift milestones: first reliable route, understand divine depletion, understand real victory condition. No ranks.
- Temporal Identity Displacement: optional Observatory of Unchosen Lives, **basic whole-sheet Soul Swap**, identities/personality/memory follow soul, stats/features/gear remain with physical body/sheet. Three existing puzzle layers; wrong committed answer/premature shutdown activates machine, initial eligible swap at safe boundary. Machine persists until solved; after ordinary dawn restoration active machine rolls d4 once (1 no swap, 2–4 swap = 75%), no re-roll; permanently shut down ends future swaps. Consent/no-penalty opt-out. No new alternate class system, puzzle mechanics or mandatory premise.
- Malachar's misguided ascension drains divinity. Festival mishaps have independent causes. Three finale objectives: stop ritual, safely handle stored power, consent to release Tock's safeguard. No mandatory boss kill or specific artifact; actual final state persists. No forced last reset.

## Module writing standard and acceptance

The owner supplied four official adventure PDFs as structural examples. Use their broad organization and DM usability lessons only; do not borrow proprietary text, artwork, maps or protected encounter content. The existing [module-writing-standard.md](module-writing-standard.md) documents that review; no need to obtain the PDFs again.

Write a professional, self-contained original adventure module, not a bare ID index. Each scene should include when/where, at-table summary, sensory approach, player-safe first encounter read-aloud, local cast (appearance, goal, knowledge limits, sample dialogue), actual trigger, unopposed witnessed text, investigation/negotiation/combat/prevention alternatives, method-neutral success read-aloud, partial/failure/late arrival, item/clue exact access and rules, consequences and ripples (independent events still occur), reset/reuse, and actual rewards. A tactical encounter needs real 5-ft playable geometry, map or schematic when meaningful, active 4/5/6 level-5 rosters/stat profiles where relevant and peaceful offramps. Minor scenes need no excessive filler or mandatory battlemap. Prose must explain readable names at point of use, with stable IDs secondary. Avoid unnecessary cross-reference just to decode what an NPC, reward or action means.

The Academy chapter is the best reviewed template. The opening guide is the second template. Maintain one owning detailed chapter for overlapping records, preserve short at-table references, and make concrete causal consequences reflect actual state. No new reward or timing rules just to flesh out scenes; flag genuinely necessary balance or story changes for owner review. Don't create duplicate item instances/rewards when event, contest and quest overlap.

## Canonical reading order / tools

1. [AGENTS.md](../AGENTS.md) (owner workflow, do not trigger GitHub Actions).
2. [Module expansion roadmap](module-expansion-roadmap.md), [inventory](module-expansion-inventory.md), [writing standard](module-writing-standard.md), [video index](video-index.md).
3. [Active level-5 baseline](level-5.md), [DM campaign guide](README.md), [first session](first-session.md), [quick reference](../dm/quick-reference.md).
4. [Timeline](../timeline/master.md), [world atlas](../world/README.md), [travel](../world/travel.md), [NPC registry](../npcs/README.md), [clues](../knowledge/README.md), [quest hooks](../quests/tabletop.md), [festival activities](../festival/tabletop.md), [item cards](../artifacts/tabletop-cards.md), [acquisition](../artifacts/tabletop-acquisition.md).
5. [Major encounter profiles](../encounters/level-5-major.md), [conventional cards](../encounters/conventional/tabletop.md), [time loop](../rules/time-loop.md), [death](../rules/death-and-resurrection.md), [Soul Swap/attendance](../rules/temporal-displacement.md), [Sparks](../progression/temporal-sparks.md), [shop](../progression/temporal-shop.md), [Gifts](../progression/temporal-gifts.md), [finale](../finale/tabletop.md).

Use connected GitHub and Archivist AI services if available; verify repository and existing Eastwick campaign before writes. Source material in GitHub is authoritative. Do not use stale recollection over a newer file. Existing public repository contains DM-only source, but any private media links, campaign/journal IDs, real PC records or personal information remain out of the public repository. Resolve private campaign/journal IDs using authorized connector; if access missing, report exactly what is blocked. No duplicate campaign, character, journal or actual session just to continue development.

## GitHub / Archivist production workflow

- Make small coherent feature branch/PR and static review of relevant links, canon, timing, item custody, scene mechanics, spoiler boundary. No GitHub Actions (owner minutes constraint). For text-only changes, do not claim runtime or human tests. Do not modify historical runtime. If machine behavior genuinely changes follow AGENTS.md and owner review first.
- Merge approved ongoing module work after verifying the PR head/mergeability; keep canonical main current. If permissions or owner approval required, pause with precise next step rather than claim merge.
- For Eastwick, list existing private journals and read full content with links before edit. Update matching journal IDs, preserve folder/status/draft/private, relevant editor content and links; retain public spoiler-safe character/location entries unless owner requests safe update. Use markdown with properly resolved GitHub links, or preserve existing rich editor structure when appending a link. Read back to verify material, links and visibility. Never publish DM content or record imagined play as sessions. If tool/confirmation blocks a write, state what awaits. Initial five import phases are DONE; not the current module phases.
- Update roadmap/inventory with actual completed scopes and any remaining assets or human tests. Report actual PR/commit, verified journals and outstanding limitations, next phase. User prefers “continue” rather than repetitive planning.

## Companion video track

The approved pilot is **Eastwick-P00-Academy-Refresher.mp4** (8:35, 1600x900, narration, twelve lightly animated sections, canonical DM map highlights, chapter markers, optional captions). The transcript and SRT are saved with it in private Library. The existing private FEST-11 Academy journal contains direct owner-only playback, transcript and caption links; no need to regenerate it. Find those by title if needed. Do not claim embedding or public hosting.

Use shorter focused videos after stable written chapters, usually 2–5 minutes for simple events, about 5–10 for complex scenes; split when useful. Consistent narration, light restrained motion, readable quick cards, map highlights, approved existing portraits, no overwhelming animation. Include scene/set-up/cast, exact clock, example read-aloud, unopposed/prevention/noncombat/combat choices, 4/5/6 scaling, outcomes/rewards/ripples/reset and reference chapter. Provide chapter markers, transcript + captions and private playable MP4. Use the established Sound narration and visual rendering workflow if available; technical validation plus actual listening/viewing where possible; record limitations. The approved pilot transcript contains an editorial clarification about the regulator label (CL-34), distinct from elixir retrieval; written chapter governs. Nine earlier broad DM prep videos exist as prior material; audit before duplicating. Written chapter remains authoritative. MOD-15 major scheduled event videos, MOD-16 major encounters, MOD-17 mechanics/optional/finale, MOD-18 catalog final QA/sync. Do not spend time making videos for trivial scenes or delay MOD-02–04 waiting for videos.

## Copy/paste resume request

> Continue development of The Last Day of Tomorrow / Eastwick using the latest main branch of breynolds-dev/the-last-day-of-tomorrow. Read campaign/handoff.md, campaign/module-expansion-roadmap.md, campaign/module-writing-standard.md, campaign/module-expansion-inventory.md and AGENTS.md. Resume at MOD-02 (14 remaining morning events; reuse breakfast and four Academy event entries). Follow the completed Academy and opening chapters as examples. Expand into self-contained original DM-ready scenes, preserve active level-5/4–6-PC KISS rules, verify and merge the work, synchronize existing private Eastwick Archivist journals without spoilers or duplication, update the roadmap and report completion or blockers. Continue with the next phase when I say carry on. The approved Academy video pilot is registered and should not be recreated.

**End of checkpoint.** Update this handoff when advancing to a new conversation, not as a separate gameplay document.
