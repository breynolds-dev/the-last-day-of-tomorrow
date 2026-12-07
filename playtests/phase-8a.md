# Phase 8A — regression gate
Status: runner and CI configuration added; actual full suite execution not yet verified. Direct checkout in the development container failed DNS resolution for github.com. GitHub connector can read/write repository files but does not provide a local shell checkout. Do not interpret historical fixture results as a successful standalone run.

Run from repository root:
```sh
node playtests/run-all.mjs
```
Node 22 and Python 3.12 are CI targets. No npm install required. Runner discovers all test-*.mjs files in playtests, invokes each separately, then Python SRD unittest discovery. It continues after failures, prints suite-level outcomes and exits nonzero if any failed. It does not automatically download upstream SRD datasets or run tabletop cases. CI triggers on pull requests and main pushes, with read-only permissions.

## Initial suite inventory
- test-phase-6b.mjs: ending classifier
- test-phase-6d.mjs: route arithmetic and travel
- test-phase-7a.mjs: canonical reference generation
- test-phase-7b1.mjs: clock/energy/reset
- test-phase-7b2.mjs: world transaction and save integrity
- test-phase-7c.mjs: checkpoint integration
- test-phase-7d.mjs: AI adapter integration
- srd/scripts/test_srd.py: SRD unit tests

## Acceptance gate
Record actual CI run URL, head SHA, each suite result and failing stack traces. Fix genuine defects, never remove assertions merely to obtain green status. Re-run after fixes. Phase8A is not complete until full suite passes on a verified revision. Subsequent audits remain separate: content semantics, official SRD parity, full-world simulation, model evaluation and tabletop validation.
