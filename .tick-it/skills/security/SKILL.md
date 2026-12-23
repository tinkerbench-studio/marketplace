---
name: security
base: security
---

- What this repository takes in and reaches: the `plugin` and `ref` arguments of `scripts/pin.mjs`, which can write to `main`; and, through `.claude-plugin/marketplace.json`, code that runs in the Claude Code session of every project that installs a plugin from here.
- Where the sensitive parts live: `.github/workflows/` (token permissions), `scripts/pin.mjs` (the check of both arguments, the merge without a person), `.claude-plugin/marketplace.json` (where each plugin's code comes from), `plugins/` (plugin content served from here) and `automations.accepts` in `.tick-it/config.json` (the repositories whose automations may start steps here).
- BLOCKING: a workflow input or other outside text put into a `run:` script with `${{ }}`: it goes through `env` and is quoted.
- BLOCKING: a third-party action not pinned to a full commit SHA, or workflow permissions wider than the job needs (`ci.yml` reads contents only).
- BLOCKING: a plugin entry whose source is outside `tinkerbench-studio`, or one from another repository with no `ref` to a release tag, unless the ticket asks for it.
- BLOCKING: a hook, MCP server or executable added under `plugins/` that the ticket does not ask for, and a repository added to `automations.accepts` that the ticket does not name.
- Already so, and not a finding on a change that leaves it alone: `ci.yml` installs `@anthropic-ai/claude-code` unpinned, and `scripts/pin.mjs` merges its own pull request.

- Fetch the base branch (`origin/main`) before judging the diff. A defect another reviewer owns is raised once, by that reviewer.

- Accepted findings are not raised again. When your prompt lists findings of the ticket a person decided accepted (with their ids), do not raise one again, not as BLOCKING or OPTIONAL and not with a verdict of open: Tick-it drops a verdict of open on an accepted finding when the run is recorded and leaves it out of your blocking count. A new finding with different text is still raised.
