---
name: tests
base: tests
---

Run the checks CI runs (`.github/workflows/ci.yml`), from the repository's root: `node --test scripts/*.test.mjs` and `claude plugin validate .`. There is no `package.json`, linter or typecheck.

- Where a test belongs: `scripts/<name>.test.mjs`, with `node:test` and `node:assert/strict` and no dependency. A rule that lives in a workflow, `.tick-it/config.json` or the README is tested by reading that file, as `scripts/pin.test.mjs` and `scripts/config.test.mjs` do.
- A test of `scripts/pin.mjs` works on its own text or a temporary file (`MARKETPLACE_FILE`), never on the pins in `.claude-plugin/marketplace.json`: they move with every release.
- `pin.yml` cannot be run from a branch without moving a real pin: do not dispatch it, and do not ask for a run of it as evidence.

- Fetch the base branch (`origin/main`) before judging the diff. A defect another reviewer owns is raised once, by that reviewer.

- Accepted findings are not raised again. When your prompt lists findings of the ticket a person decided accepted (with their ids), do not raise one again, not as BLOCKING or OPTIONAL and not with a verdict of open: Tick-it drops a verdict of open on an accepted finding when the run is recorded and leaves it out of your blocking count. A new finding with different text is still raised.
