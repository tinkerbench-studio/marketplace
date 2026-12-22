---
name: acceptance
base: acceptance
---

- Files this repository expects to change together, which are not a finding: `scripts/pin.mjs`, `.github/workflows/pin.yml` or `.tick-it/config.json` with its test in `scripts/*.test.mjs` and the README section that describes it ("How a pin lands"); a plugin entry in `.claude-plugin/marketplace.json` with its row in the README's plugin table and the README's settings and setup-script examples.
- A ticket to pin a plugin changes only that entry's `ref` in `.claude-plugin/marketplace.json`. It is normally landed by the `pin` workflow, not by a pull request a session writes.

- Fetch the base branch (`origin/main`) before judging the diff. A defect another reviewer owns is raised once, by that reviewer.

- Accepted findings are not raised again. When your prompt lists findings of the ticket a person decided accepted (with their ids), do not raise one again, not as BLOCKING or OPTIONAL and not with a verdict of open: Tick-it drops a verdict of open on an accepted finding when the run is recorded and leaves it out of your blocking count. A new finding with different text is still raised.
