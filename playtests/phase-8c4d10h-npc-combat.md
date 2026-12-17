# Phase 8C.4D.10H — Selected finite NPC combat support ledger

Runtime implementation of existing F-P13 scope and ENC-01, ENC-03–08. Selected numeric maxima and spells from existing campaign records; five standard creature HP values independently compared to the pinned 2024 SRD index and prior official SRD 5.2.1 printed-page audit in [creature-audit](../srd/creature-audit.md). Reginald and Malachar HP and Archivist/Malachar spell overrides are existing labeled homebrew. No new standard mechanics, canon, attack, spell effect, automatic support grant, or encounter balance change.

See [runtime API](../dm/runtime/README.md). Actual once-per-loop NPC health/condition and remaining selected use snapshot; no arbitrary reinitialization or positive resource edit. Actual external expenditure can only subtract. Tracked downed/incapacitated NPC cannot operate controls or support; Kevin downing stops feed. Actual restoration and movement are separate adjudications; no resource refill. Scope/consent/authority/coverage/access remain mandatory. Selected ordinary protective actions and finite spell use debit one real main/bonus/reaction category in a shared six-second interval; control work uses same main-action category even if interrupted. This is conservative accounting, not complete initiative or spell targeting. Actual outcome operations can be committed atomically with actual approved action; invalid outcome leaves state and resource unchanged. New privileged mutations not exposed as AI proposals.

Directed suite: `node playtests/test-phase-8c4d10h-npc-combat.mjs`.

- Seven existing NPC HP maxima; five numeric SRD parity checks, invalid reinitialization, stale approval and out-of-scope rejection.
- Mortimer Fly two uses, shared Shield/Counterspell three uses; selected Misty Step bonus action; no double control/main or duplicate same category; interrupted action spent. Actual casting alone never teleports.
- Executioner's three shared Divine Aid uses; actual heal applied in atomic transaction, invalid outcome rejects without debit. Explicit death and body return preserve expenditure, actual role reapproval.
- Mortimer conditional depleted earlier snapshot (41 HP; one protective use), actual stun/downing during source isolation, retained partial work; actual healing to20 HP, renewed authority, source-off and 100 CONTAIN actions; real runtime safe release 17:33:06. Prior exhaustion/HP persist; no NPC-only safeguard.
- Aurelius, Archivist, Reginald and Malachar scoped selected actions, actual travel invalidation, over-max/forged save guards, private projection, reset.
- Kevin actual downing while feeding stops future transfer, 5 DEU stays consumed, no death assumed.

## Limits

No automatic attack, range, hit/damage, spell effect, NPC initiative, legendary action/resistance, recharge, full stat block, resistance/immunity, NPC healing formula, special body-return timer, rest or corridor pursuit simulation. The DM records actual outcomes and must continue tracking other canonical abilities. No assumption of prior consent or travel. Fixture staging conditionally attests actual legal access and recruitment; not whole-day feasibility or a combat probability. Next: actual transit interception and broader shared-clock hostile/peaceful finale routes, richer NPC turn accounting as warranted.
