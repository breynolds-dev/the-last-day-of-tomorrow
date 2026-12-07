# Phase 8A — regression gate
Status: runner and inactive CI template added. Original Node 22 CI run #1 completed successfully; Node 24 configuration is not executed. Direct checkout in the development container failed DNS resolution for github.com. GitHub connector can read/write repository files but does not provide a local shell checkout. Do not interpret historical fixture results as a successful standalone run.

Run from repository root:
```sh
node playtests/run-all.mjs
```
Node 24 and Python 3.12 are CI targets. No npm install required. Runner discovers all test-*.mjs files in playtests, invokes each separately, then Python SRD unittest discovery. It continues after failures, prints suite-level outcomes and exits nonzero if any failed. It does not automatically download upstream SRD datasets or run tabletop cases. CI is intentionally inactive: the workflow template lives outside .github/workflows and has a .disabled suffix. Do not enable repository Actions or install the template without owner approval. When explicitly authorized, copy it to .github/workflows/regression.yml to enable pull-request/main-push triggers. Until then run locally.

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
Record actual local test output (or CI run URL if owner later enables Actions), head SHA, each suite result and failing stack traces. Fix genuine defects, never remove assertions merely to obtain green status. Re-run after fixes. Phase8A is not complete until full suite passes on a verified revision. Subsequent audits remain separate: content semantics, official SRD parity, full-world simulation, model evaluation and tabletop validation.

Owner directive: preserve CI setup but do not run GitHub Actions because available minutes are exhausted. Node 24 is the target. Historical Node 22 run: https://github.com/breynolds-dev/the-last-day-of-tomorrow/actions/runs/47933652360 (success, head 2238277bb428a3cd828cb0f6d5a10ea1a2599109). No additional CI run requested.

## Local regression evidence — 2026-12-07
The owner supplied successful aggregate local output: all eight suites exit 0, including 22 ending cases, 518 canonical rows/36 aliases, route checks, real runtime, persistence, checkpoint and AI adapter integration, and six Python tests. See [local results](phase-8a-local-results.json). Exact tested SHA and interpreter versions were not included; main at report was 5ee4c7236dc3475643bd5614aaaac11bf45ee409. Local regression gate passed as owner-reported; Node 24-specific certification remains unverified. GitHub Actions stays inactive. Proceed to content consistency audit (8B), not release certification.
